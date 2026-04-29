use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};

use irmkclient::{Abi, GetDownloadLinkOptions, Market};
use tauri::{AppHandle, Manager, State};

mod config;
mod download;
mod dto;
mod market;
mod state;

use config::{default_download_dir_value, frontend_config, load_config, store_config};
use download::save_download;
use dto::{
    AppDetailsDto, DownloadLinksDto, DownloadLinksRequest, DownloadRequest, DownloadResult,
    FrontendConfig, MarketErrorDto, MarketName, MarketPrediction, MarketReadiness,
    PredictionResponse, Readiness, SearchRequest, SearchResponse,
};
use market::{
    dedupe_predictions, details_dto, download_links_dto, download_not_found_message, market_error,
    myket_client, myket_failed_message, search_items, spawn_myket_init,
};
use state::{AppState, MyketState};

#[tauri::command]
async fn market_status(state: State<'_, AppState>) -> Result<MarketReadiness, String> {
    let myket = state.myket.read().await;

    Ok(MarketReadiness {
        bazaar: Readiness::Ready,
        myket: match &*myket {
            MyketState::Loading => Readiness::Loading,
            MyketState::Ready(_) => Readiness::Ready,
            MyketState::Error => Readiness::Error {
                message: myket_failed_message(),
            },
        },
    })
}

#[tauri::command]
async fn available_abis() -> Vec<Abi> {
    Abi::ALL.to_vec()
}

#[tauri::command]
async fn default_download_dir(app: AppHandle) -> String {
    default_download_dir_value(&app)
}

#[tauri::command]
async fn load_app_config(app: AppHandle) -> Result<FrontendConfig, String> {
    Ok(frontend_config(load_config()?, &app))
}

#[tauri::command]
async fn save_app_config(config: FrontendConfig) -> Result<(), String> {
    let mut stored = load_config()?;
    stored.language = config.language;
    stored.download_dir = Some(config.download_dir);
    stored.abi = config.abi;
    stored.markets = config.markets;
    stored.sort_mode = config.sort_mode;
    store_config(&stored)
}

#[tauri::command]
async fn regenerate_myket_auth(state: State<'_, AppState>) -> Result<(), String> {
    let mut config = load_config()?;
    config.myket_session = None;
    store_config(&config)?;

    {
        let mut myket = state.myket.write().await;
        *myket = MyketState::Loading;
    }

    spawn_myket_init(state.myket.clone(), false);
    Ok(())
}

#[tauri::command]
async fn choose_download_dir() -> Option<String> {
    tokio::task::spawn_blocking(|| {
        rfd::FileDialog::new()
            .set_title("Choose download directory")
            .pick_folder()
            .map(|path| path.to_string_lossy().into_owned())
    })
    .await
    .ok()
    .flatten()
}

#[tauri::command]
async fn search_predictions(
    request: SearchRequest,
    state: State<'_, AppState>,
) -> Result<PredictionResponse, String> {
    let query = request.query.trim().to_owned();
    if query.is_empty() {
        return Ok(PredictionResponse {
            predictions: Vec::new(),
            errors: Vec::new(),
        });
    }

    let mut predictions = Vec::new();
    let mut errors = Vec::new();

    for market in request.markets {
        collect_predictions(market, &query, &state, &mut predictions, &mut errors).await;
    }

    dedupe_predictions(&mut predictions);
    Ok(PredictionResponse {
        predictions,
        errors,
    })
}

#[tauri::command]
async fn search_apps(
    request: SearchRequest,
    state: State<'_, AppState>,
) -> Result<SearchResponse, String> {
    let query = request.query.trim().to_owned();
    let offset = request.offset.unwrap_or_default();
    if query.is_empty() {
        return Ok(SearchResponse {
            results: Vec::new(),
            errors: Vec::new(),
        });
    }

    let mut results = Vec::new();
    let mut errors = Vec::new();

    for market in request.markets {
        match market {
            MarketName::Bazaar => match state.bazaar.search(&query, offset).await {
                Ok(items) => results.extend(search_items(market, items)),
                Err(error) => errors.push(market_error(market, error)),
            },
            MarketName::Myket => match myket_client(&state).await {
                Ok(client) => match client.search(&query, offset).await {
                    Ok(items) => results.extend(search_items(market, items)),
                    Err(error) => errors.push(market_error(market, error)),
                },
                Err(message) => errors.push(MarketErrorDto { market, message }),
            },
        }
    }

    Ok(SearchResponse { results, errors })
}

#[tauri::command]
async fn get_app_details(
    request: dto::DetailsRequest,
    state: State<'_, AppState>,
) -> Result<Option<AppDetailsDto>, String> {
    match request.market {
        MarketName::Bazaar => state
            .bazaar
            .get_app_info(&request.package_name)
            .await
            .map(|info| info.map(|info| details_dto(request.market, info)))
            .map_err(|error| error.to_string()),
        MarketName::Myket => {
            let client = myket_client(&state).await?;
            client
                .get_app_info(&request.package_name)
                .await
                .map(|info| info.map(|info| details_dto(request.market, info)))
                .map_err(|error| error.to_string())
        }
    }
}

#[tauri::command]
async fn download_app(
    request: DownloadRequest,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<DownloadResult, String> {
    let cancel_flag = Arc::new(AtomicBool::new(false));
    state
        .downloads
        .lock()
        .await
        .insert(request.download_id.clone(), cancel_flag.clone());

    let download_id = request.download_id.clone();
    let result = download_app_inner(request, app, &state, cancel_flag).await;
    state.downloads.lock().await.remove(&download_id);

    result
}

#[tauri::command]
async fn cancel_download(download_id: String, state: State<'_, AppState>) -> Result<bool, String> {
    let downloads = state.downloads.lock().await;
    let Some(cancel_flag) = downloads.get(&download_id) else {
        return Ok(false);
    };

    cancel_flag.store(true, Ordering::Relaxed);
    Ok(true)
}

#[tauri::command]
async fn get_download_links(
    request: DownloadLinksRequest,
    state: State<'_, AppState>,
) -> Result<DownloadLinksDto, String> {
    let info = resolve_download_info(
        request.market,
        &request.package_name,
        request.abi,
        request.version_code,
        &state,
    )
    .await?;

    Ok(download_links_dto(info))
}

async fn collect_predictions(
    market: MarketName,
    query: &str,
    state: &AppState,
    predictions: &mut Vec<MarketPrediction>,
    errors: &mut Vec<MarketErrorDto>,
) {
    match market {
        MarketName::Bazaar => match state.bazaar.search_prediction(query).await {
            Ok(items) => predictions.extend(
                items
                    .into_iter()
                    .map(|value| MarketPrediction { market, value }),
            ),
            Err(error) => errors.push(market_error(market, error)),
        },
        MarketName::Myket => match myket_client(state).await {
            Ok(client) => match client.search_prediction(query).await {
                Ok(items) => predictions.extend(
                    items
                        .into_iter()
                        .map(|value| MarketPrediction { market, value }),
                ),
                Err(error) => errors.push(market_error(market, error)),
            },
            Err(message) => errors.push(MarketErrorDto { market, message }),
        },
    }
}

async fn download_app_inner(
    request: DownloadRequest,
    app: AppHandle,
    state: &AppState,
    cancel_flag: Arc<AtomicBool>,
) -> Result<DownloadResult, String> {
    let info = resolve_download_info(
        request.market,
        &request.package_name,
        request.abi,
        request.version_code,
        state,
    )
    .await?;

    save_download(request, app, state, cancel_flag, info).await
}

async fn resolve_download_info(
    market: MarketName,
    package_name: &str,
    abi: Abi,
    version_code: Option<u64>,
    state: &AppState,
) -> Result<irmkclient::types::DownloadInfo, String> {
    let info = match market {
        MarketName::Bazaar => state
            .bazaar
            .get_download_link(package_name, GetDownloadLinkOptions { abi, version_code })
            .await
            .map_err(|error| error.to_string())?,
        MarketName::Myket => {
            let client = myket_client(state).await?;
            client
                .get_download_link(package_name, GetDownloadLinkOptions { abi, version_code })
                .await
                .map_err(|error| error.to_string())?
        }
    }
    .ok_or_else(download_not_found_message)?;

    if info.download_links.is_empty() {
        return Err(download_not_found_message());
    }

    Ok(info)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let state = AppState::new();
            app.manage(state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            market_status,
            available_abis,
            default_download_dir,
            load_app_config,
            save_app_config,
            regenerate_myket_auth,
            choose_download_dir,
            search_predictions,
            search_apps,
            get_app_details,
            download_app,
            cancel_download,
            get_download_links,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
