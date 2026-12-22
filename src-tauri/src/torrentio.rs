use reqwest::Client;
use serde::Deserialize;

use crate::models::{TorrentStream, is_valid_imdb_id};

const TORRENTIO_BASE_URL: &str = "https://torrentio.strem.fun/stream";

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

fn parse_stream(raw: RawTorrentioStream) -> Option<TorrentStream> {
    if raw.info_hash.trim().is_empty() {
        return None;
    }

    let title = raw
        .title
        .lines()
        .next()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("Untitled Release")
        .to_string();

    let quality = parse_quality(&raw.name);

    let seeders = extract_after_marker(&raw.title, "👤", &["💾", "⚙️"])
        .and_then(|s| s.split_whitespace().next().and_then(|n| n.parse::<u32>().ok()))
        .unwrap_or(0);

    let video_size = raw.behavior_hints.as_ref().and_then(|h| h.video_size);

    let size = extract_after_marker(&raw.title, "💾", &["⚙️", "👤"])
        .or_else(|| video_size.map(format_bytes))
        .unwrap_or_else(|| "Unknown".to_string());

    let provider = extract_after_marker(&raw.title, "⚙️", &["👤", "💾"])
        .unwrap_or_else(|| "Torrentio".to_string());

    let filename = raw
        .behavior_hints
        .as_ref()
        .and_then(|h| h.filename.as_deref())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .or_else(|| extract_matched_filename(&raw.title));

    Some(TorrentStream {
        title,
        quality,
        size,
        seeders,
        provider,
        info_hash: raw.info_hash,
        file_idx: raw.file_idx,
        filename,
        video_size,
        sources: raw.sources,
    })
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

    let url = if kind == "series" {
        let s = season.unwrap_or(1);
        let e = episode.unwrap_or(1);
        format!("{TORRENTIO_BASE_URL}/series/{imdb}:{s}:{e}.json")
    } else {
        format!("{TORRENTIO_BASE_URL}/movie/{imdb}.json")
    };

    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Network error contacting Torrentio: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("Torrentio returned HTTP {}", resp.status()));
    }

    let parsed = resp
        .json::<TorrentioResponse>()
        .await
        .map_err(|e| format!("Failed to parse Torrentio response: {e}"))?;

    let mut streams: Vec<TorrentStream> = parsed
        .streams
        .into_iter()
        .filter_map(parse_stream)
        .collect();

    streams.sort_by(|a, b| b.seeders.cmp(&a.seeders));
    streams.truncate(60);

    Ok(streams)
}
