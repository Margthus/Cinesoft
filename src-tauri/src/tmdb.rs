use reqwest::Client;

use crate::models::{
    CollectionDetails, HomeData, MediaDetails, PersonCreditItem, PersonDetails, SeasonInfo,
    TmdbListResponse, is_valid_imdb_id,
};

const TMDB_BASE_URL: &str = "https://tmdb-proxy.margthus.workers.dev";

fn normalize_language(language: Option<String>) -> String {
    match language.as_deref().map(str::trim) {
        Some("tr" | "tr-TR") => "tr-TR".to_string(),
        Some("es" | "es-ES") => "es-ES".to_string(),
        Some("de" | "de-DE") => "de-DE".to_string(),
        Some("fr" | "fr-FR") => "fr-FR".to_string(),
        Some("en" | "en-US") | None | Some("") => "en-US".to_string(),
        Some(other) => other.to_string(),
    }
}

fn is_blank(opt: &Option<String>) -> bool {
    opt.as_deref().map(str::trim).unwrap_or("").is_empty()
}

fn is_japanese_anime(item: &crate::models::MediaItem) -> bool {
    item.original_language.as_deref() == Some("ja") && item.genre_ids.contains(&16)
}

async fn fetch_list(client: &Client, url: &str, language: &str) -> Result<TmdbListResponse, String> {
    let resp = client
        .get(url)
        .query(&[("language", language)])
        .send()
        .await
        .map_err(|e| format!("Network error contacting TMDB proxy: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    resp.json::<TmdbListResponse>()
        .await
        .map_err(|e| format!("Failed to parse TMDB response: {e}"))
}

pub async fn get_home_data(client: &Client, language: Option<String>) -> Result<HomeData, String> {
    let lang = normalize_language(language);
    let trending_url = format!("{TMDB_BASE_URL}/trending/all/week");
    let movies_url = format!("{TMDB_BASE_URL}/movie/popular");
    let tv_url = format!("{TMDB_BASE_URL}/tv/popular");

    let (trending_res, movies_res, tv_res) = tokio::join!(
        fetch_list(client, &trending_url, &lang),
        fetch_list(client, &movies_url, &lang),
        fetch_list(client, &tv_url, &lang),
    );

    let trending = trending_res?
        .results
        .into_iter()
        .filter(|item| matches!(item.media_type.as_deref(), Some("movie") | Some("tv")))
        .collect();

    let popular_movies = movies_res?
        .results
        .into_iter()
        .filter(|item| !is_japanese_anime(item))
        .map(|mut item| {
            item.media_type = Some("movie".to_string());
            item
        })
        .collect();

    let popular_tv = tv_res?
        .results
        .into_iter()
        .filter(|item| !is_japanese_anime(item))
        .map(|mut item| {
            item.media_type = Some("tv".to_string());
            item
        })
        .collect();

    Ok(HomeData {
        trending,
        popular_movies,
        popular_tv,
    })
}

pub async fn discover_media(
    client: &Client,
    media_type: String,
    genre_id: Option<u32>,
    keyword_id: Option<u32>,
    sort_by: Option<String>,
    page: u32,
    language: Option<String>,
) -> Result<TmdbListResponse, String> {
    let lang = normalize_language(language);
    let page = page.max(1);
    let (endpoint, resolved_type, is_anime) = match media_type.as_str() {
        "movie" => ("/discover/movie", "movie", false),
        "tv" => ("/discover/tv", "tv", false),
        "anime" => ("/discover/tv", "tv", true),
        other => return Err(format!("Unsupported media_type: {other}")),
    };

    let tmdb_sort = match sort_by.as_deref().unwrap_or("popular") {
        "top_rated" => "vote_average.desc",
        "newest" => {
            if resolved_type == "movie" {
                "primary_release_date.desc"
            } else {
                "first_air_date.desc"
            }
        }
        "oldest" => {
            if resolved_type == "movie" {
                "primary_release_date.asc"
            } else {
                "first_air_date.asc"
            }
        }
        "most_voted" => "vote_count.desc",
        _ => "popularity.desc",
    };

    let mut params: Vec<(&str, String)> = vec![
        ("language", lang),
        ("sort_by", tmdb_sort.to_string()),
        ("page", page.to_string()),
    ];

    if sort_by.as_deref() == Some("top_rated") {
        params.push(("vote_count.gte", "150".to_string()));
    }

    if is_anime {
        params.push(("with_original_language", "ja".to_string()));
        let genres = match genre_id {
            Some(g) if g != 16 => format!("16,{g}"),
            _ => "16".to_string(),
        };
        params.push(("with_genres", genres));
    } else if let Some(g) = genre_id {
        params.push(("with_genres", g.to_string()));
    }

    if let Some(k) = keyword_id {
        params.push(("with_keywords", k.to_string()));
    }

    let url = format!("{TMDB_BASE_URL}{endpoint}");
    let resp = client
        .get(&url)
        .query(&params)
        .send()
        .await
        .map_err(|e| format!("Network error discovering media: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    let mut data = resp
        .json::<TmdbListResponse>()
        .await
        .map_err(|e| format!("Failed to parse discover response: {e}"))?;

    if !is_anime {
        data.results.retain(|item| !is_japanese_anime(item));
    }

    for item in &mut data.results {
        item.media_type = Some(resolved_type.to_string());
    }

    Ok(data)
}

pub async fn search_media(
    client: &Client,
    query: String,
    page: Option<u32>,
    language: Option<String>,
) -> Result<TmdbListResponse, String> {
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return Ok(TmdbListResponse {
            page: 1,
            total_pages: 1,
            total_results: 0,
            results: vec![],
        });
    }

    let page_num = page.unwrap_or(1).max(1);
    let page_str = page_num.to_string();
    let lang = normalize_language(language);
    let url = format!("{TMDB_BASE_URL}/search/multi");
    let resp = client
        .get(&url)
        .query(&[
            ("query", trimmed),
            ("include_adult", "false"),
            ("page", page_str.as_str()),
            ("language", lang.as_str()),
        ])
        .send()
        .await
        .map_err(|e| format!("Network error searching media: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    let mut data = resp
        .json::<TmdbListResponse>()
        .await
        .map_err(|e| format!("Failed to parse search response: {e}"))?;

    data.results
        .retain(|item| matches!(item.media_type.as_deref(), Some("movie") | Some("tv")));

    Ok(data)
}

pub async fn get_details(
    client: &Client,
    media_type: String,
    id: u64,
    language: Option<String>,
) -> Result<MediaDetails, String> {
    let normalized = match media_type.as_str() {
        "movie" => "movie",
        "tv" | "anime" | "series" => "tv",
        other => return Err(format!("Unsupported media_type: {other}")),
    };

    let lang = normalize_language(language);
    let short_lang = lang.split('-').next().unwrap_or("en");
    let video_langs = if short_lang == "en" {
        "en,null".to_string()
    } else {
        format!("{short_lang},en,null")
    };

    let url = format!("{TMDB_BASE_URL}/{normalized}/{id}");
    let resp = client
        .get(&url)
        .query(&[
            ("language", lang.as_str()),
            (
                "append_to_response",
                "credits,videos,external_ids,images,translations,recommendations,similar",
            ),
            ("include_image_language", "null"),
            ("include_video_language", video_langs.as_str()),
        ])
        .send()
        .await
        .map_err(|e| format!("Network error fetching details: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    let mut details = resp
        .json::<MediaDetails>()
        .await
        .map_err(|e| format!("Failed to parse media details: {e}"))?;

    details.media_type = Some(normalized.to_string());

    if lang != "en-US" {
        if let Some(en_data) = details.translations.as_ref().and_then(|t| {
            t.translations
                .iter()
                .find(|entry| entry.iso_639_1 == "en" && entry.iso_3166_1 == "US")
                .or_else(|| t.translations.iter().find(|entry| entry.iso_639_1 == "en"))
                .and_then(|entry| entry.data.as_ref())
        }) {
            if is_blank(&details.overview) && !is_blank(&en_data.overview) {
                details.overview = en_data.overview.clone();
            }
            if is_blank(&details.tagline) && !is_blank(&en_data.tagline) {
                details.tagline = en_data.tagline.clone();
            }
            if normalized == "movie" && is_blank(&details.title) && !is_blank(&en_data.title) {
                details.title = en_data.title.clone();
            }
            if normalized == "tv" && is_blank(&details.name) && !is_blank(&en_data.name) {
                details.name = en_data.name.clone();
            }
        }
    }

    if details.imdb_id.is_none() {
        details.imdb_id = details
            .external_ids
            .as_ref()
            .and_then(|ext| ext.imdb_id.clone());
    }

    if let Some(ref mut recs) = details.recommendations {
        for item in &mut recs.results {
            if item.media_type.is_none() {
                item.media_type = Some(normalized.to_string());
            }
        }
    }
    if let Some(ref mut sim) = details.similar {
        for item in &mut sim.results {
            if item.media_type.is_none() {
                item.media_type = Some(normalized.to_string());
            }
        }
    }

    Ok(details)
}

pub async fn get_collection(
    client: &Client,
    collection_id: u64,
    language: Option<String>,
) -> Result<CollectionDetails, String> {
    let lang = normalize_language(language);
    let url = format!("{TMDB_BASE_URL}/collection/{collection_id}");
    let resp = client
        .get(&url)
        .query(&[("language", lang.as_str())])
        .send()
        .await
        .map_err(|e| format!("Network error fetching collection: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    let mut col = resp
        .json::<CollectionDetails>()
        .await
        .map_err(|e| format!("Failed to parse collection details: {e}"))?;

    for part in &mut col.parts {
        part.media_type = Some("movie".to_string());
    }
    col.parts.sort_by(|a, b| {
        let da = a
            .release_date
            .as_deref()
            .filter(|s| !s.is_empty())
            .unwrap_or("9999-99-99");
        let db = b
            .release_date
            .as_deref()
            .filter(|s| !s.is_empty())
            .unwrap_or("9999-99-99");
        da.cmp(db)
    });

    Ok(col)
}

#[derive(Debug, serde::Deserialize)]
struct RawCombinedCredits {
    #[serde(default)]
    cast: Vec<PersonCreditItem>,
    #[serde(default)]
    crew: Vec<PersonCreditItem>,
}

#[derive(Debug, serde::Deserialize)]
struct RawPersonResponse {
    id: u64,
    name: String,
    #[serde(default)]
    biography: Option<String>,
    #[serde(default)]
    birthday: Option<String>,
    #[serde(default)]
    deathday: Option<String>,
    #[serde(default)]
    place_of_birth: Option<String>,
    #[serde(default)]
    known_for_department: Option<String>,
    #[serde(default)]
    profile_path: Option<String>,
    #[serde(default)]
    combined_credits: Option<RawCombinedCredits>,
}

pub async fn get_person_details(
    client: &Client,
    person_id: u64,
    language: Option<String>,
) -> Result<PersonDetails, String> {
    let lang = normalize_language(language);
    let url = format!("{TMDB_BASE_URL}/person/{person_id}");
    let resp = client
        .get(&url)
        .query(&[
            ("language", lang.as_str()),
            ("append_to_response", "combined_credits"),
        ])
        .send()
        .await
        .map_err(|e| format!("Network error fetching person details: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    let mut raw = resp
        .json::<RawPersonResponse>()
        .await
        .map_err(|e| format!("Failed to parse person details: {e}"))?;

    // Fallback to English biography if localized bio is empty
    if lang != "en-US" && is_blank(&raw.biography) {
        if let Ok(en_resp) = client
            .get(&url)
            .query(&[("language", "en-US")])
            .send()
            .await
        {
            if en_resp.status().is_success() {
                if let Ok(en_raw) = en_resp.json::<RawPersonResponse>().await {
                    if !is_blank(&en_raw.biography) {
                        raw.biography = en_raw.biography;
                    }
                }
            }
        }
    }

    let mut by_key: std::collections::HashMap<(String, u64), PersonCreditItem> =
        std::collections::HashMap::new();

    if let Some(combined) = raw.combined_credits {
        let mut all_items = Vec::with_capacity(combined.cast.len() + combined.crew.len());
        all_items.extend(combined.cast);
        all_items.extend(combined.crew);

        for item in all_items {
            let mtype = match item.media_type.as_deref() {
                Some("movie") => "movie".to_string(),
                Some("tv") => "tv".to_string(),
                _ => continue,
            };
            let key = (mtype, item.id);
            by_key
                .entry(key)
                .and_modify(|existing| {
                    if existing.character.as_deref().unwrap_or("").is_empty()
                        && item.character.is_some()
                    {
                        existing.character = item.character.clone();
                    }
                    if existing.job.as_deref().unwrap_or("").is_empty() && item.job.is_some() {
                        existing.job = item.job.clone();
                    }
                })
                .or_insert(item);
        }
    }

    let mut credits: Vec<PersonCreditItem> = by_key.into_values().collect();
    credits.sort_by(|a, b| {
        let score_a = a.popularity.unwrap_or(0.0) + (a.vote_count.unwrap_or(0) as f64 * 0.05);
        let score_b = b.popularity.unwrap_or(0.0) + (b.vote_count.unwrap_or(0) as f64 * 0.05);
        score_b
            .partial_cmp(&score_a)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    credits.truncate(36);

    Ok(PersonDetails {
        id: raw.id,
        name: raw.name,
        biography: raw.biography.filter(|s| !s.trim().is_empty()),
        birthday: raw.birthday.filter(|s| !s.trim().is_empty()),
        deathday: raw.deathday.filter(|s| !s.trim().is_empty()),
        place_of_birth: raw.place_of_birth.filter(|s| !s.trim().is_empty()),
        known_for_department: raw.known_for_department.filter(|s| !s.trim().is_empty()),
        profile_path: raw.profile_path,
        credits,
    })
}

#[derive(Debug, serde::Deserialize)]
struct TmdbIdOnly {
    id: u64,
}

#[derive(Debug, serde::Deserialize)]
struct TmdbFindResponse {
    #[serde(default)]
    tv_results: Vec<TmdbIdOnly>,
}

#[derive(Debug, serde::Deserialize)]
struct TmdbTvSearchResponse {
    #[serde(default)]
    results: Vec<TmdbIdOnly>,
}

#[derive(Debug, serde::Deserialize)]
struct TmdbTvSeasonsResponse {
    #[serde(default)]
    seasons: Vec<SeasonInfo>,
}

async fn find_tv_id_by_imdb(client: &Client, imdb_id: &str) -> Option<u64> {
    if !is_valid_imdb_id(imdb_id) {
        return None;
    }
    let url = format!("{TMDB_BASE_URL}/find/{imdb_id}");
    let resp = client
        .get(&url)
        .query(&[("external_source", "imdb_id")])
        .send()
        .await
        .ok()?;
    if !resp.status().is_success() {
        return None;
    }
    let parsed = resp.json::<TmdbFindResponse>().await.ok()?;
    parsed.tv_results.first().map(|r| r.id)
}

async fn search_tv_id_by_title(
    client: &Client,
    title: &str,
    year: Option<&str>,
) -> Option<u64> {
    let url = format!("{TMDB_BASE_URL}/search/tv");
    let mut params: Vec<(&str, &str)> = vec![("query", title), ("include_adult", "false")];
    if let Some(y) = year.filter(|s| s.len() == 4 && s.chars().all(|c| c.is_ascii_digit())) {
        params.push(("first_air_date_year", y));
    }

    let resp = client.get(&url).query(&params).send().await.ok()?;
    if resp.status().is_success() {
        if let Ok(parsed) = resp.json::<TmdbTvSearchResponse>().await {
            if let Some(first) = parsed.results.first() {
                return Some(first.id);
            }
        }
    }

    if year.is_some() {
        let fallback_resp = client
            .get(&url)
            .query(&[("query", title), ("include_adult", "false")])
            .send()
            .await
            .ok()?;
        if fallback_resp.status().is_success() {
            if let Ok(parsed) = fallback_resp.json::<TmdbTvSearchResponse>().await {
                return parsed.results.first().map(|r| r.id);
            }
        }
    }

    None
}

pub async fn resolve_anime_seasons(
    client: &Client,
    imdb_id: Option<String>,
    title: Option<String>,
    year: Option<String>,
) -> Result<Vec<SeasonInfo>, String> {
    let mut tmdb_id = None;

    if let Some(imdb) = imdb_id
        .as_deref()
        .map(str::trim)
        .filter(|s| is_valid_imdb_id(s))
    {
        tmdb_id = find_tv_id_by_imdb(client, imdb).await;
    }

    if tmdb_id.is_none() {
        if let Some(t) = title.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
            tmdb_id = search_tv_id_by_title(client, t, year.as_deref().map(str::trim)).await;
        }
    }

    let Some(id) = tmdb_id else {
        return Ok(vec![]);
    };

    let url = format!("{TMDB_BASE_URL}/tv/{id}");
    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Network error fetching TMDB TV seasons: {e}"))?;

    if !resp.status().is_success() {
        return Ok(vec![]);
    }

    let parsed = resp
        .json::<TmdbTvSeasonsResponse>()
        .await
        .map_err(|e| format!("Failed to parse TMDB TV seasons: {e}"))?;

    let mut seasons: Vec<SeasonInfo> = parsed
        .seasons
        .into_iter()
        .filter(|s| s.season_number > 0 && s.episode_count > 0)
        .collect();
    seasons.sort_by_key(|s| s.season_number);

    Ok(seasons)
}
