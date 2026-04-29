use std::path::PathBuf;

use irmkclient::Abi;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "lowercase")]
pub(crate) enum MarketName {
    Bazaar,
    Myket,
}

#[derive(Debug, Default, Clone, Copy, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub(crate) enum AppLanguage {
    #[default]
    En,
    Fa,
}

#[derive(Debug, Default, Clone, Copy, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub(crate) enum SortMode {
    #[default]
    Relevance,
    Rating,
    Installs,
    Size,
}

#[derive(Debug, Serialize)]
pub(crate) struct MarketReadiness {
    pub(crate) bazaar: Readiness,
    pub(crate) myket: Readiness,
}

#[derive(Debug, Serialize)]
#[serde(tag = "state", rename_all = "lowercase")]
pub(crate) enum Readiness {
    Ready,
    Loading,
    Error { message: String },
}

#[derive(Debug, Deserialize)]
pub(crate) struct SearchRequest {
    pub(crate) query: String,
    pub(crate) markets: Vec<MarketName>,
    pub(crate) offset: Option<usize>,
}

#[derive(Debug, Serialize)]
pub(crate) struct PredictionResponse {
    pub(crate) predictions: Vec<MarketPrediction>,
    pub(crate) errors: Vec<MarketErrorDto>,
}

#[derive(Debug, Serialize)]
pub(crate) struct MarketPrediction {
    pub(crate) market: MarketName,
    pub(crate) value: String,
}

#[derive(Debug, Serialize)]
pub(crate) struct SearchResponse {
    pub(crate) results: Vec<AppSearchDto>,
    pub(crate) errors: Vec<MarketErrorDto>,
}

#[derive(Debug, Serialize)]
pub(crate) struct MarketErrorDto {
    pub(crate) market: MarketName,
    pub(crate) message: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DetailsRequest {
    pub(crate) market: MarketName,
    pub(crate) package_name: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DownloadRequest {
    pub(crate) download_id: String,
    pub(crate) market: MarketName,
    pub(crate) package_name: String,
    pub(crate) abi: Abi,
    pub(crate) version_code: Option<u64>,
    pub(crate) download_dir: PathBuf,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DownloadLinksRequest {
    pub(crate) market: MarketName,
    pub(crate) package_name: String,
    pub(crate) abi: Abi,
    pub(crate) version_code: Option<u64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DownloadLinksDto {
    pub(crate) links: Vec<String>,
    pub(crate) size: u64,
    pub(crate) installation_size: Option<u64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct AppSearchDto {
    pub(crate) market: MarketName,
    pub(crate) name: String,
    pub(crate) package_name: String,
    pub(crate) icon_url: String,
    pub(crate) minimum_sdk_version: Option<u8>,
    pub(crate) category: String,
    pub(crate) rating: f32,
    pub(crate) price: Option<u64>,
    pub(crate) install_count: u64,
    pub(crate) has_ad: Option<bool>,
    pub(crate) version_code: u64,
    pub(crate) file_size: Option<u64>,
    pub(crate) rank: usize,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct AppDetailsDto {
    pub(crate) market: MarketName,
    pub(crate) name: String,
    pub(crate) package_name: String,
    pub(crate) homepage_url: Option<String>,
    pub(crate) description: String,
    pub(crate) rating: f32,
    pub(crate) review_count: u64,
    pub(crate) price: Option<u64>,
    pub(crate) author: String,
    pub(crate) category: String,
    pub(crate) install_count: u64,
    pub(crate) icon_url: String,
    pub(crate) screenshots: Vec<ScreenshotDto>,
    pub(crate) has_ad: Option<bool>,
    pub(crate) file_size: u64,
    pub(crate) version_code: u64,
    pub(crate) version_name: String,
    pub(crate) change_log: Option<String>,
    pub(crate) last_updated: String,
    pub(crate) permissions: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ScreenshotDto {
    pub(crate) full_size: String,
    pub(crate) thumbnail: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DownloadProgress {
    pub(crate) package_name: String,
    pub(crate) artifact: String,
    pub(crate) downloaded: u64,
    pub(crate) total: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DownloadResult {
    pub(crate) output_dir: String,
    pub(crate) files: Vec<DownloadedFile>,
    pub(crate) size: u64,
    pub(crate) installation_size: Option<u64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DownloadedFile {
    pub(crate) name: String,
    pub(crate) path: String,
    pub(crate) size: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct AppConfig {
    pub(crate) language: AppLanguage,
    pub(crate) download_dir: Option<String>,
    pub(crate) abi: Abi,
    pub(crate) markets: Vec<MarketName>,
    pub(crate) sort_mode: SortMode,
    pub(crate) myket_session: Option<serde_json::Value>,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            language: AppLanguage::En,
            download_dir: None,
            abi: Abi::default(),
            markets: vec![MarketName::Bazaar, MarketName::Myket],
            sort_mode: SortMode::Relevance,
            myket_session: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct FrontendConfig {
    pub(crate) language: AppLanguage,
    pub(crate) download_dir: String,
    pub(crate) abi: Abi,
    pub(crate) markets: Vec<MarketName>,
    pub(crate) sort_mode: SortMode,
}
