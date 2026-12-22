<div align="center">
  <h1>Cinesoft</h1>
  <p><strong>A fast, all-in-one desktop hub to discover movies, TV shows, and anime — with a built-in BitTorrent client and local media library.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Tauri-v2-24C8D8?logo=tauri&logoColor=white" alt="Tauri v2" />
    <img src="https://img.shields.io/badge/Rust-Edition%202024-000000?logo=rust&logoColor=white" alt="Rust" />
    <img src="https://img.shields.io/badge/Engine-librqbit-orange" alt="librqbit" />
    <img src="https://img.shields.io/badge/Platform-Windows-0078D6?logo=windows&logoColor=white" alt="Windows" />
  </p>
</div>

---

## Overview

**Cinesoft** is a lightweight desktop application built with **Tauri v2**, **Rust**, and vanilla **HTML/CSS/JavaScript**. It brings media discovery, torrent source browsing, native BitTorrent downloading, and local library management together in a single clean interface — without requiring an external torrent client.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/home.jpg" alt="Home" width="100%" />
      <br />
      <sub><b>Home</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/catalog.jpg" alt="Catalog &amp; Discovery" width="100%" />
      <br />
      <sub><b>Catalog &amp; Discovery</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/download.jpg" alt="Built-in Downloads" width="100%" />
      <br />
      <sub><b>Built-in Downloads</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/library.jpg" alt="Local Library" width="100%" />
      <br />
      <sub><b>Local Library</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="screenshots/settings.jpg" alt="Settings" width="50%" />
      <br />
      <sub><b>Settings</b></sub>
    </td>
  </tr>
</table>

---

## Features

### Discovery & Search
- **Movies, TV Shows & Anime**: Browse trending titles, popular movies, popular TV shows, and anime in one place.
- **Unified Search**: Search across **TMDB** and **AniList** simultaneously with automatic deduplication so anime and movies/TV appear cleanly side by side.
- **Filtering & Sorting**: Filter by genre, category, or tags and sort by popularity, rating, release date, or vote count.
- **Rich Detail Pages**: View synopses, ratings, cast/characters, backdrop photo galleries, YouTube trailers, and full season/episode lists (including automatic anime season resolution).

### Torrent Source Explorer
- **Integrated Source Lookup**: Automatically fetches available torrent releases via **Torrentio** for movies, TV episodes, and anime.
- **Smart Filtering & Sorting**: Filter releases by name, quality, or season packs; hide low-quality rips (`CAM / TS / SCR`); and sort by seeders or file size.

### Built-in BitTorrent Client (`librqbit`)
- **No External Client Needed**: Download torrents natively inside Cinesoft with session persistence and fast-resume across restarts.
- **Pre-Download Inspection & File Selection**: Inspect magnet metadata before starting, pick specific files/episodes, and automatically skip junk files (`.txt`, `.nfo`, images, executables, and sample videos).
- **Live File Editing & Cleanup**: Modify selected files on active downloads, isolate multi-file torrents into dedicated subfolders, and automatically clean up unselected placeholder files upon completion.
- **Queue Management**: Configure max concurrent active downloads, reorder the queue via drag-and-drop, pause/resume individually or all at once, and optionally auto-pause at 100% to stop background seeding.
- **Advanced Network & Speed Controls**:
  - Live download and upload speed limits (KB/s).
  - Configurable **DHT**, **Trackers**, **Local Service Discovery (LSD)**, and **Outgoing TCP**.
  - Optional incoming TCP listener with custom port and **UPnP** port forwarding.
  - **SOCKS5 / SOCKS5h** proxy support and custom extra tracker lists.

### Personal Library & Watchlist
- **My List & Watched Tracking**: Bookmark titles to your watchlist and keep track of what you have already watched.
- **Automatic Local Library**: Completed video downloads on disk are automatically organized into your Library with season/episode detection, watched progress tracking, and one-click playback in your system's default media player or file manager.

### Desktop Experience
- **System Tray Support**: Minimize to the system tray when closing the window so downloads continue in the background, with quick tray actions (*Show*, *Pause All*, *Resume All*, *Quit*).
- **Single-Instance & Safe Quit**: Prevents duplicate app instances and warns you before quitting while downloads are active.
- **Native Notifications**: System notifications and in-app toasts for download events and list updates.
- **Built-in Auto-Updater**: Check for, download, and install new releases directly from the Settings page.
- **Multi-Language Support**: Full UI and metadata localization in **English**, **Turkish**, **Spanish**, **German**, and **French**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Desktop Framework** | [Tauri v2](https://v2.tauri.app/) |
| **Backend** | Rust (Edition 2024), `tokio`, `reqwest`, `serde` |
| **BitTorrent Engine** | [`librqbit`](https://github.com/ikatson/rqbit) |
| **Frontend** | Vanilla HTML5, CSS3, JavaScript (zero framework bloat) |
| **Metadata & Sources** | TMDB, AniList GraphQL API, ARM ID Mapper, Torrentio |
| **Updates & Packaging** | `tauri-plugin-updater`, GitHub Actions (`tauri-apps/tauri-action`) |

---

## Installation

### Download Installer (Windows)
1. Go to the [**Releases**](https://github.com/Margthus/Cinesoft/releases) page.
2. Download the latest Windows installer (`.exe` / `.msi`).
3. Run the installer and launch **Cinesoft**. Future updates can be installed directly from **Settings → Updates**.

### Build from Source

#### Prerequisites
- [Rust](https://www.rust-lang.org/tools/install) (1.92+)
- [Tauri v2 Prerequisites](https://v2.tauri.app/start/prerequisites/) (WebView2 & MSVC Build Tools on Windows)
- Tauri CLI:
  ```bash
  cargo install tauri-cli
  ```

#### Run in Development Mode
```bash
git clone https://github.com/Margthus/Cinesoft.git
cd Cinesoft
cargo tauri dev
```

#### Build for Production
```bash
cargo tauri build
```

---

## Project Structure

```text
Cinesoft/
├── .github/workflows/
│   └── release.yml          # Automated Windows release & updater build
├── screenshots/             # App screenshots for README
├── src-tauri/
│   ├── src/
│   │   ├── main.rs          # Application entry point
│   │   ├── lib.rs           # Tauri commands, system tray, updater & lifecycle
│   │   ├── tmdb.rs          # TMDB discovery, search & metadata client
│   │   ├── anilist.rs       # AniList GraphQL client & ID resolution
│   │   ├── torrentio.rs     # Torrentio stream fetcher & parser
│   │   ├── torrent.rs       # librqbit engine, queue, settings & local library
│   │   └── models.rs        # Shared data structures
│   ├── Cargo.toml
│   └── tauri.conf.json
└── ui/
    ├── index.html           # Application shell
    ├── style.css            # Styling & themes
    └── app.js               # Views, state management & i18n
```

---

## Disclaimer

Cinesoft does not host, store, or distribute any media files or torrent content. It acts purely as a metadata browser and BitTorrent client interface. Users are solely responsible for complying with their local laws and copyright regulations.
