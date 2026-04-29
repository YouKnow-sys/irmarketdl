use std::path::PathBuf;

use irmkclient::MyketClient;
use tauri::{AppHandle, Manager};

use crate::dto::{AppConfig, FrontendConfig, MarketName};

pub(crate) fn load_config() -> Result<AppConfig, String> {
    confy::load("irmarketdl", None).map_err(|error| error.to_string())
}

pub(crate) fn store_config(config: &AppConfig) -> Result<(), String> {
    confy::store("irmarketdl", None, config).map_err(|error| error.to_string())
}

pub(crate) fn frontend_config(config: AppConfig, app: &AppHandle) -> FrontendConfig {
    FrontendConfig {
        language: config.language,
        download_dir: config
            .download_dir
            .filter(|path| !path.trim().is_empty())
            .unwrap_or_else(|| default_download_dir_value(app)),
        abi: config.abi,
        markets: if config.markets.is_empty() {
            vec![MarketName::Bazaar]
        } else {
            config.markets
        },
        sort_mode: config.sort_mode,
    }
}

pub(crate) fn persist_myket_session(client: &MyketClient) {
    let Ok(mut config) = load_config() else {
        return;
    };

    let Ok(session) = serde_json::to_value(client.session()) else {
        return;
    };

    config.myket_session = Some(session);
    let _ = store_config(&config);
}

pub(crate) fn default_download_dir_value(app: &AppHandle) -> String {
    app.path()
        .download_dir()
        .ok()
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_else(|_| PathBuf::from(".")))
        .join("irmarket")
        .to_string_lossy()
        .into_owned()
}
