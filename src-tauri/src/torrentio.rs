use std::collections::HashMap;
use std::sync::{Mutex as StdMutex, OnceLock};
use std::time::Duration;

use reqwest::Client;
use serde::{Deserialize, Serialize};

use crate::models::{TorrentStream, is_valid_imdb_id};
use crate::torrent::TorrentEngine;

const TORRENTIO_BASE_URL: &str = "https://torrentio.strem.fun/stream";
const TORRENTSDB_BASE_URL: &str = "https://torrentsdb.com/stream";
const PRIMARY_TIMEOUT_SECS: u64 = 7;
const FALLBACK_TIMEOUT_SECS: u64 = 10;
const MAX_SOURCES_PER_STREAM: usize = 25;
const TORRENT_CACHE_HTTP_TIMEOUT_SECS: u64 = 4;
const TORRENT_MAGNET_SIZE_TIMEOUT_SECS: u64 = 8;
const MAX_CACHED_TORRENT_BYTES: usize = 8 * 1024 * 1024;
const MAX_BENCODE_DEPTH: usize = 32;

#[derive(Debug, Clone, Serialize)]
pub struct TorrentTotalSize {
    pub info_hash: String,
    pub total_bytes: u64,
    pub file_count: usize,
    pub formatted: String,
}

static TORRENT_SIZE_CACHE: OnceLock<StdMutex<HashMap<String, TorrentTotalSize>>> = OnceLock::new();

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

struct BencodeCursor<'a> {
    data: &'a [u8],
    pos: usize,
}

impl<'a> BencodeCursor<'a> {
    fn new(data: &'a [u8]) -> Self {
        Self { data, pos: 0 }
    }

    fn peek(&self) -> Option<u8> {
        self.data.get(self.pos).copied()
    }

    fn read_bytes(&mut self) -> Option<&'a [u8]> {
        let start = self.pos;
        let colon_rel = self.data[start..].iter().position(|&b| b == b':')?;
        let len_str = std::str::from_utf8(&self.data[start..start + colon_rel]).ok()?;
        let len: usize = len_str.parse().ok()?;
        let content_start = start + colon_rel + 1;
        let content_end = content_start.checked_add(len)?;
        if content_end > self.data.len() {
            return None;
        }
        self.pos = content_end;
        Some(&self.data[content_start..content_end])
    }

    fn read_int(&mut self) -> Option<i64> {
        if self.peek()? != b'i' {
            return None;
        }
        self.pos += 1;
        let start = self.pos;
        let end_rel = self.data[start..].iter().position(|&b| b == b'e')?;
        let num_str = std::str::from_utf8(&self.data[start..start + end_rel]).ok()?;
        let val: i64 = num_str.parse().ok()?;
        self.pos = start + end_rel + 1;
        Some(val)
    }

    fn skip_value(&mut self, depth: usize) -> Option<()> {
        if depth > MAX_BENCODE_DEPTH {
            return None;
        }
        match self.peek()? {
            b'i' => {
                self.read_int()?;
                Some(())
            }
            b'l' => {
                self.pos += 1;
                while self.peek()? != b'e' {
                    self.skip_value(depth + 1)?;
                }
                self.pos += 1;
                Some(())
            }
            b'd' => {
                self.pos += 1;
                while self.peek()? != b'e' {
                    self.read_bytes()?;
                    self.skip_value(depth + 1)?;
                }
                self.pos += 1;
                Some(())
            }
            b'0'..=b'9' => {
                self.read_bytes()?;
                Some(())
            }
            _ => None,
        }
    }

    fn parse_files_list(&mut self) -> Option<(u64, usize)> {
        if self.peek()? != b'l' {
            return None;
        }
        self.pos += 1;
        let mut total_bytes: u64 = 0;
        let mut file_count: usize = 0;
        while self.peek()? != b'e' {
            if self.peek()? != b'd' {
                return None;
            }
            self.pos += 1;
            let mut file_len: Option<u64> = None;
            while self.peek()? != b'e' {
                let key = self.read_bytes()?;
                if key == b"length" {
                    let v = self.read_int()?;
                    if v >= 0 {
                        file_len = Some(v as u64);
                    }
                } else {
                    self.skip_value(1)?;
                }
            }
            self.pos += 1; // end of file dict
            if let Some(len) = file_len {
                total_bytes = total_bytes.saturating_add(len);
                file_count += 1;
            }
        }
        self.pos += 1; // end of files list
        if total_bytes > 0 {
            Some((total_bytes, file_count))
        } else {
            None
        }
    }

    fn parse_info_dict(&mut self) -> Option<(u64, usize)> {
        if self.peek()? != b'd' {
            return None;
        }
        self.pos += 1;
        let mut single_len: Option<u64> = None;
        let mut multi: Option<(u64, usize)> = None;
        while self.peek()? != b'e' {
            let key = self.read_bytes()?;
            if key == b"files" {
                multi = self.parse_files_list();
            } else if key == b"length" {
                let v = self.read_int()?;
                if v > 0 {
                    single_len = Some(v as u64);
                }
            } else {
                self.skip_value(1)?;
            }
        }
        self.pos += 1;
        multi.or_else(|| single_len.map(|len| (len, 1)))
    }
}

fn parse_torrent_total_size(data: &[u8]) -> Option<(u64, usize)> {
    let mut cursor = BencodeCursor::new(data);
    if cursor.peek()? != b'd' {
        return None;
    }
    cursor.pos += 1;
    while cursor.peek()? != b'e' {
        let key = cursor.read_bytes()?;
        if key == b"info" {
            return cursor.parse_info_dict();
        } else {
            cursor.skip_value(1)?;
        }
    }
    None
}

async fn fetch_torrent_cache_size(client: &Client, info_hash: &str) -> Option<(u64, usize)> {
    let upper = info_hash.to_ascii_uppercase();
    let url = format!("https://itorrents.org/torrent/{upper}.torrent");

    let resp = client
        .get(&url)
        .timeout(Duration::from_secs(TORRENT_CACHE_HTTP_TIMEOUT_SECS))
        .send()
        .await
        .ok()?;

    if !resp.status().is_success() {
        return None;
    }

    if let Some(cl) = resp.content_length() {
        if cl as usize > MAX_CACHED_TORRENT_BYTES {
            return None;
        }
    }

    let bytes = resp.bytes().await.ok()?;
    if bytes.is_empty() || bytes.len() > MAX_CACHED_TORRENT_BYTES {
        return None;
    }

    parse_torrent_total_size(&bytes)
}

pub async fn resolve_torrent_size(
    client: &Client,
    engine: &TorrentEngine,
    info_hash: String,
    sources: Vec<String>,
) -> Option<TorrentTotalSize> {
    let hash = normalize_info_hash(&info_hash);
    if hash.len() != 40 || !hash.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }

    let cache = TORRENT_SIZE_CACHE.get_or_init(|| StdMutex::new(HashMap::new()));
    if let Ok(guard) = cache.lock() {
        if let Some(hit) = guard.get(&hash) {
            return Some(hit.clone());
        }
    }

    let resolved = if let Some(managed) = engine.get_managed_total_size(&hash) {
        Some(managed)
    } else if let Some(cached) = fetch_torrent_cache_size(client, &hash).await {
        Some(cached)
    } else {
        engine
            .inspect_magnet_total_size(
                &hash,
                &sources,
                Duration::from_secs(TORRENT_MAGNET_SIZE_TIMEOUT_SECS),
            )
            .await
    };

    let (total_bytes, file_count) = resolved?;
    if total_bytes == 0 {
        return None;
    }

    let entry = TorrentTotalSize {
        info_hash: hash.clone(),
        total_bytes,
        file_count,
        formatted: format_bytes(total_bytes),
    };

    if let Ok(mut guard) = cache.lock() {
        if guard.len() > 2000 {
            guard.clear();
        }
        guard.insert(hash, entry.clone());
    }

    Some(entry)
}

#[cfg(test)]
mod tests {
    use super::parse_torrent_total_size;

    #[test]
    fn parses_single_file_torrent_length() {
        let data = b"d8:announce15:http://test.com4:infod6:lengthi1073741824e4:name9:movie.mkvee";
        assert_eq!(parse_torrent_total_size(data), Some((1_073_741_824, 1)));
    }

    #[test]
    fn parses_multi_file_torrent_total_length() {
        let data = b"d4:infod5:filesld6:lengthi1000e4:pathl6:e1.mkveed6:lengthi2500e4:pathl6:e2.mkveee4:name4:Packee";
        assert_eq!(parse_torrent_total_size(data), Some((3500, 2)));
    }
}
