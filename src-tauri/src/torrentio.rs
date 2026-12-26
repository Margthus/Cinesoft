use std::time::Duration;

use reqwest::Client;
use serde::Deserialize;

use crate::models::{TorrentStream, is_valid_imdb_id};

const TORRENTIO_BASE_URL: &str = "https://torrentio.strem.fun/stream";
const TORRENTSDB_BASE_URL: &str = "https://torrentsdb.com/stream";
const PRIMARY_TIMEOUT_SECS: u64 = 7;
const FALLBACK_TIMEOUT_SECS: u64 = 10;
const MAX_SOURCES_PER_STREAM: usize = 25;

#[derive(Debug, Deserialize)]
struct TorrentioResponse {
    #[serde(default)]
    streams: Vec<RawTorrentioStream>,
}

#[derive(Debug, Deserialize)]
struct RawBehaviorHints {
    #[serde(default)]
    filename: Option<String>,
    #[serde(rename = "videoSize", default)]
    video_size: Option<u64>,
}

#[derive(Debug, Deserialize)]
struct RawTorrentioStream {
    #[serde(default)]
    name: String,
    #[serde(default)]
    title: String,
    #[serde(default)]
    description: String,
    #[serde(rename = "infoHash", default)]
    info_hash: String,
    #[serde(rename = "fileIdx")]
    file_idx: Option<u32>,
    #[serde(default)]
    sources: Vec<String>,
    #[serde(rename = "behaviorHints", default)]
    behavior_hints: Option<RawBehaviorHints>,
}

fn parse_quality(name: &str) -> String {
    let mut lines = name.lines();
    let _first = lines.next();
    let rest: Vec<&str> = lines.map(str::trim).filter(|s| !s.is_empty()).collect();
    if rest.is_empty() {
        let trimmed = name.trim();
        if trimmed.is_empty() {
            "Unknown".to_string()
        } else {
            trimmed.to_string()
        }
    } else {
        rest.join(" ")
    }
}

fn extract_after_marker(text: &str, marker: &str, stop_markers: &[&str]) -> Option<String> {
    let idx = text.find(marker)?;
    let after = &text[idx + marker.len()..];
    let mut end = after.len();
    for stop in stop_markers {
        if let Some(pos) = after.find(stop) {
            if pos < end {
                end = pos;
            }
        }
    }
    if let Some(nl) = after.find('\n') {
        if nl < end {
            end = nl;
        }
    }
    let val = after[..end].trim();
    if val.is_empty() {
        None
    } else {
        Some(val.to_string())
    }
}

fn format_bytes(bytes: u64) -> String {
    const KB: f64 = 1024.0;
    const MB: f64 = KB * 1024.0;
    const GB: f64 = MB * 1024.0;
    const TB: f64 = GB * 1024.0;
    let b = bytes as f64;
    if b >= TB {
        format!("{:.2} TB", b / TB)
    } else if b >= GB {
        format!("{:.2} GB", b / GB)
    } else if b >= MB {
        format!("{:.2} MB", b / MB)
    } else if b >= KB {
        format!("{:.1} KB", b / KB)
    } else {
        format!("{bytes} B")
    }
}

fn extract_matched_filename(raw_title: &str) -> Option<String> {
    let lines: Vec<&str> = raw_title
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .collect();
    if lines.len() < 3 {
        return None;
    }
    lines[1..lines.len() - 1]
        .iter()
        .find(|line| !line.contains('👤') && !line.contains('💾') && !line.contains("⚙️"))
        .map(|s| (*s).to_string())
}

fn normalize_info_hash(raw: &str) -> String {
    let trimmed = raw.trim();
    let stripped = trimmed
        .strip_prefix("urn:btih:")
        .or_else(|| trimmed.strip_prefix("URN:BTIH:"))
        .unwrap_or(trimmed);
    stripped.trim().to_ascii_lowercase()
}

fn parse_stream(raw: RawTorrentioStream, default_provider: &str) -> Option<TorrentStream> {
    let info_hash = normalize_info_hash(&raw.info_hash);
    if info_hash.is_empty() {
        return None;
    }

    let raw_meta = if !raw.title.trim().is_empty() {
        raw.title.as_str()
    } else {
        raw.description.as_str()
    };

    let title = raw_meta
        .lines()
        .next()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("Untitled Release")
        .to_string();

    let quality = parse_quality(&raw.name);

    let seeders = extract_after_marker(raw_meta, "👤", &["💾", "⚙️"])
        .and_then(|s| s.split_whitespace().next().and_then(|n| n.parse::<u32>().ok()))
        .unwrap_or(0);

    let video_size = raw.behavior_hints.as_ref().and_then(|h| h.video_size);

    let size = extract_after_marker(raw_meta, "💾", &["⚙️", "👤"])
        .or_else(|| video_size.map(format_bytes))
        .unwrap_or_else(|| "Unknown".to_string());

    let provider = extract_after_marker(raw_meta, "⚙️", &["👤", "💾"])
        .unwrap_or_else(|| default_provider.to_string());

    let filename = raw
        .behavior_hints
        .as_ref()
        .and_then(|h| h.filename.as_deref())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .or_else(|| extract_matched_filename(raw_meta));

    let mut sources = raw.sources;
    sources.truncate(MAX_SOURCES_PER_STREAM);

    Some(TorrentStream {
        title,
        quality,
        size,
        seeders,
        provider,
        info_hash,
        file_idx: raw.file_idx,
        filename,
        video_size,
        sources,
    })
}

async fn fetch_from_addon(
    client: &Client,
    base_url: &str,
    addon_name: &str,
    path_suffix: &str,
    timeout_secs: u64,
) -> Result<Vec<TorrentStream>, String> {
    let url = format!("{base_url}/{path_suffix}");

    let resp = client
        .get(&url)
        .timeout(Duration::from_secs(timeout_secs))
        .send()
        .await
        .map_err(|e| format!("Network error contacting {addon_name}: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("{addon_name} returned HTTP {}", resp.status()));
    }

    let parsed = resp
        .json::<TorrentioResponse>()
        .await
        .map_err(|e| format!("Failed to parse {addon_name} response: {e}"))?;

    let mut streams: Vec<TorrentStream> = parsed
        .streams
        .into_iter()
        .filter_map(|s| parse_stream(s, addon_name))
        .collect();

    streams.sort_by(|a, b| b.seeders.cmp(&a.seeders));
    streams.truncate(60);

    Ok(streams)
}

pub async fn get_torrents(
    client: &Client,
    imdb_id: String,
    media_type: String,
    season: Option<u32>,
    episode: Option<u32>,
) -> Result<Vec<TorrentStream>, String> {
    let imdb = imdb_id.trim();
    if imdb.is_empty() {
        return Ok(vec![]);
    }
    if !is_valid_imdb_id(imdb) {
        return Err(format!("Invalid IMDb ID: {imdb}"));
    }

    let kind = match media_type.as_str() {
        "movie" => "movie",
        "tv" | "series" | "anime" => "series",
        other => return Err(format!("Unsupported media_type for torrents: {other}")),
    };

    let path_suffix = if kind == "series" {
        let s = season.unwrap_or(1);
        let e = episode.unwrap_or(1);
        format!("series/{imdb}:{s}:{e}.json")
    } else {
        format!("movie/{imdb}.json")
    };

    match fetch_from_addon(
        client,
        TORRENTIO_BASE_URL,
        "Torrentio",
        &path_suffix,
        PRIMARY_TIMEOUT_SECS,
    )
    .await
    {
        Ok(streams) if !streams.is_empty() => Ok(streams),
        primary_outcome => {
            match &primary_outcome {
                Ok(_) => log::info!(
                    "Torrentio returned 0 streams for {path_suffix}; trying TorrentsDB fallback."
                ),
                Err(err) => log::warn!(
                    "Torrentio failed for {path_suffix} ({err}); trying TorrentsDB fallback."
                ),
            }

            match fetch_from_addon(
                client,
                TORRENTSDB_BASE_URL,
                "TorrentsDB",
                &path_suffix,
                FALLBACK_TIMEOUT_SECS,
            )
            .await
            {
                Ok(fallback_streams) if !fallback_streams.is_empty() => {
                    log::info!(
                        "TorrentsDB fallback returned {} streams for {path_suffix}.",
                        fallback_streams.len()
                    );
                    Ok(fallback_streams)
                }
                Ok(_) => Ok(vec![]),
                Err(fallback_err) => {
                    log::warn!("TorrentsDB fallback also failed: {fallback_err}");
                    match primary_outcome {
                        Ok(empty) => Ok(empty),
                        Err(primary_err) => Err(format!(
                            "{primary_err} (Fallback TorrentsDB failed: {fallback_err})"
                        )),
                    }
                }
            }
        }
    }
}
