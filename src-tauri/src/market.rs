use std::sync::Arc;

use irmkclient::{
    types::{AppInfo, DownloadInfo, SearchItem},
    MyketClient,
};
use tokio::sync::RwLock;

use crate::{
    config::{load_config, persist_myket_session},
    dto::{
        AppDetailsDto, AppSearchDto, DownloadLinksDto, MarketErrorDto, MarketName,
        MarketPrediction, ScreenshotDto,
    },
    state::{AppState, MyketState, ANDROID_SDK_VERSION},
};

pub(crate) fn spawn_myket_init(myket: Arc<RwLock<MyketState>>, use_saved_session: bool) {
    tauri::async_runtime::spawn(async move {
        let session = if use_saved_session {
            load_config()
                .ok()
                .and_then(|config| config.myket_session)
                .and_then(|value| serde_json::from_value(value).ok())
        } else {
            None
        };

        let result = MyketClient::new(ANDROID_SDK_VERSION, session).await;
        let mut state = myket.write().await;

        match result {
            Ok(client) => {
                persist_myket_session(&client);
                *state = MyketState::Ready(client);
            }
            Err(_) => {
                *state = MyketState::Error;
            }
        }
    });
}

pub(crate) async fn myket_client(state: &AppState) -> Result<MyketClient, String> {
    let myket = state.myket.read().await;
    match &*myket {
        MyketState::Ready(client) => Ok(client.clone()),
        MyketState::Loading => Err("Myket is still initializing".to_owned()),
        MyketState::Error => Err(myket_failed_message()),
    }
}

pub(crate) fn search_items(
    market: MarketName,
    items: Vec<SearchItem>,
) -> impl Iterator<Item = AppSearchDto> {
    items
        .into_iter()
        .enumerate()
        .map(move |(rank, item)| AppSearchDto {
            market,
            name: item.name,
            package_name: item.package_name,
            icon_url: item.icon.to_string(),
            minimum_sdk_version: item.minimum_sdk_version,
            category: item.category,
            rating: item.rating,
            price: item.price,
            install_count: item.install_count,
            has_ad: item.has_ad,
            version_code: item.version_code,
            file_size: item.file_size,
            rank,
        })
}

pub(crate) fn details_dto(market: MarketName, info: AppInfo) -> AppDetailsDto {
    AppDetailsDto {
        market,
        name: info.name,
        package_name: info.package.package_name,
        homepage_url: info.homepage_url.map(|url| url.to_string()),
        description: info.description,
        rating: info.review_info.average_rate,
        review_count: info.review_info.review_count,
        price: info.price,
        author: info.author,
        category: info.category,
        install_count: info.install_count,
        icon_url: info.icon_url.to_string(),
        screenshots: info
            .screenshots
            .into_iter()
            .map(|screenshot| ScreenshotDto {
                full_size: screenshot.full_size.to_string(),
                thumbnail: screenshot.thumbnail.to_string(),
            })
            .collect(),
        has_ad: info.has_ad,
        file_size: info.package.size,
        version_code: info.package.version_code,
        version_name: info.package.version_name,
        change_log: info.package.change_log,
        last_updated: info.package.last_updated,
        permissions: info.package.permissions,
    }
}

pub(crate) fn market_error(market: MarketName, error: impl std::fmt::Display) -> MarketErrorDto {
    MarketErrorDto {
        market,
        message: if market == MarketName::Myket {
            myket_failed_message()
        } else {
            error.to_string()
        },
    }
}

pub(crate) fn myket_failed_message() -> String {
    "Connecting to Myket failed. Restart the app to try again.".to_owned()
}

pub(crate) fn download_not_found_message() -> String {
    "Download link was not found for this app, ABI, or version.".to_owned()
}

pub(crate) fn download_links_dto(info: DownloadInfo) -> DownloadLinksDto {
    let mut links: Vec<String> = info
        .download_links
        .iter()
        .map(ToString::to_string)
        .collect();

    for split in &info.splits {
        links.extend(split.download_links.iter().map(ToString::to_string));
    }

    DownloadLinksDto {
        links,
        size: info.size,
        installation_size: info.installation_size,
    }
}

pub(crate) fn dedupe_predictions(predictions: &mut Vec<MarketPrediction>) {
    let mut seen = std::collections::HashSet::new();
    predictions.retain(|prediction| {
        seen.insert((prediction.market, prediction.value.trim().to_lowercase()))
    });
}
