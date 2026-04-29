use std::{
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
};

use irmkclient::types::DownloadInfo;
use tauri::{AppHandle, Emitter};
use tokio::{fs, io::AsyncWriteExt};

use crate::{
    dto::{DownloadProgress, DownloadRequest, DownloadResult, DownloadedFile, MarketName},
    market::download_not_found_message,
    state::AppState,
};

pub(crate) async fn save_download(
    request: DownloadRequest,
    app: AppHandle,
    state: &AppState,
    cancel_flag: Arc<AtomicBool>,
    info: DownloadInfo,
) -> Result<DownloadResult, String> {
    let output_dir = download_output_dir(&request);

    fs::create_dir_all(&output_dir)
        .await
        .map_err(|error| format!("failed to create download directory: {error}"))?;

    save_download_info(&output_dir, &info).await?;

    let mut files = Vec::new();
    let package_name = safe_file_part(&request.package_name);
    let base_name = format!("{package_name}-base.apk");
    files.push(
        download_artifact(
            &state.http,
            &app,
            &request.package_name,
            "base",
            &base_name,
            &output_dir,
            info.size,
            &info.download_links,
            &cancel_flag,
        )
        .await?,
    );

    for (index, split) in info.splits.iter().enumerate() {
        let split_name = split
            .name
            .as_deref()
            .map(safe_file_part)
            .filter(|name| !name.is_empty())
            .unwrap_or_else(|| format!("{package_name}-split-{}.apk", index + 1));
        let artifact = split
            .split_type
            .clone()
            .unwrap_or_else(|| format!("split {}", index + 1));

        files.push(
            download_artifact(
                &state.http,
                &app,
                &request.package_name,
                &artifact,
                &split_name,
                &output_dir,
                split.size,
                &split.download_links,
                &cancel_flag,
            )
            .await?,
        );
    }

    Ok(DownloadResult {
        output_dir: output_dir.to_string_lossy().into_owned(),
        files,
        size: info.size,
        installation_size: info.installation_size,
    })
}

fn download_output_dir(request: &DownloadRequest) -> PathBuf {
    request
        .download_dir
        .join(safe_file_part(&request.package_name))
        .join(format!(
            "{}-{}-{}",
            market_slug(request.market),
            request
                .version_code
                .map(|code| code.to_string())
                .unwrap_or_else(|| "latest".to_owned()),
            request.abi.as_str()
        ))
}

async fn save_download_info(output_dir: &Path, info: &DownloadInfo) -> Result<(), String> {
    let manifest = output_dir.join("download-info.json");
    let data = serde_json::to_vec_pretty(info)
        .map_err(|error| format!("failed to serialize download info: {error}"))?;
    fs::write(manifest, data)
        .await
        .map_err(|error| format!("failed to save download info: {error}"))
}

#[allow(clippy::too_many_arguments)]
async fn download_artifact(
    http: &reqwest::Client,
    app: &AppHandle,
    package_name: &str,
    artifact: &str,
    file_name: &str,
    output_dir: &Path,
    expected_size: u64,
    links: &[url::Url],
    cancel_flag: &Arc<AtomicBool>,
) -> Result<DownloadedFile, String> {
    if cancel_flag.load(Ordering::Relaxed) {
        return Err("Download canceled.".to_owned());
    }

    let output_path = output_dir.join(file_name);
    let mut last_error = None;

    for link in links {
        match download_from_url(
            http,
            app,
            package_name,
            artifact,
            &output_path,
            expected_size,
            link.as_str(),
            cancel_flag,
        )
        .await
        {
            Ok(size) => {
                return Ok(DownloadedFile {
                    name: file_name.to_owned(),
                    path: output_path.to_string_lossy().into_owned(),
                    size,
                });
            }
            Err(error) => last_error = Some(error),
        }
    }

    Err(last_error.unwrap_or_else(download_not_found_message))
}

#[allow(clippy::too_many_arguments)]
async fn download_from_url(
    http: &reqwest::Client,
    app: &AppHandle,
    package_name: &str,
    artifact: &str,
    output_path: &Path,
    expected_size: u64,
    link: &str,
    cancel_flag: &Arc<AtomicBool>,
) -> Result<u64, String> {
    if cancel_flag.load(Ordering::Relaxed) {
        return Err("Download canceled.".to_owned());
    }

    let mut response = http
        .get(link)
        .send()
        .await
        .map_err(|error| format!("request failed for {artifact}: {error}"))?
        .error_for_status()
        .map_err(|error| format!("server rejected {artifact}: {error}"))?;

    let total = response.content_length().unwrap_or(expected_size);
    let partial_path = output_path.with_extension("part");
    let mut file = fs::File::create(&partial_path)
        .await
        .map_err(|error| format!("failed to create {}: {error}", partial_path.display()))?;
    let mut downloaded = 0;

    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|error| format!("failed while downloading {artifact}: {error}"))?
    {
        if cancel_flag.load(Ordering::Relaxed) {
            let _ = fs::remove_file(&partial_path).await;
            return Err("Download canceled.".to_owned());
        }

        file.write_all(&chunk)
            .await
            .map_err(|error| format!("failed to write {artifact}: {error}"))?;
        downloaded += chunk.len() as u64;
        let _ = app.emit(
            "download-progress",
            DownloadProgress {
                package_name: package_name.to_owned(),
                artifact: artifact.to_owned(),
                downloaded,
                total,
            },
        );
    }

    file.flush()
        .await
        .map_err(|error| format!("failed to flush {artifact}: {error}"))?;
    fs::rename(&partial_path, output_path)
        .await
        .map_err(|error| format!("failed to finalize {artifact}: {error}"))?;

    Ok(downloaded)
}

fn safe_file_part(value: &str) -> String {
    value
        .chars()
        .map(|ch| {
            if ch.is_ascii_alphanumeric() || matches!(ch, '-' | '_' | '.') {
                ch
            } else {
                '_'
            }
        })
        .collect()
}

fn market_slug(market: MarketName) -> &'static str {
    match market {
        MarketName::Bazaar => "bazaar",
        MarketName::Myket => "myket",
    }
}
