(() => {
  const TMDB_IMG = "https://image.tmdb.org/t/p";
  const MY_LIST_KEY = "cinesoft_my_list_v2";
  const WATCHED_KEY = "cinesoft_watched_v1";
  const LIBRARY_WATCHED_KEY = "cinesoft_library_watched_v1";
  const LIBRARY_ORDER_KEY = "cinesoft_library_order_v1";
  const WATCH_PROGRESS_KEY = "cinesoft_watch_progress_v1";
  const SETTINGS_KEY = "cinesoft_settings_v2";
  const ZOMBIE_KEYWORD_ID = 12377;
  const MAX_DISCOVER_PAGES = 20;

  const TMDB_LOCALE_MAP = {
    en: "en-US",
    tr: "tr-TR",
    es: "es-ES",
    de: "de-DE",
    fr: "fr-FR",
  };

  const DEFAULT_SETTINGS = {
    language: "en",
    defaultPage: "home",
    notifications: true,
    closeToTray: true,
    sidebarCollapsed: false,
    discordRpc: true,
  };

  const I18N = {
    en: {
      discover: "DISCOVER",
      library: "Library",
      home: "Home",
      search: "Search",
      movies: "Movies",
      tv: "TV Shows",
      anime: "Anime",
      mylist: "My List",
      downloads: "Downloads",
      settings: "Settings",
      trending: "TRENDING",
      inspect: "Inspect",
      addToList: "+ Add to List",
      inMyList: "✓ In My List",
      addToListMenu: "Add to List",
      inMyListMenu: "In My List",
      watched: "Watched",
      popularMovies: "Popular Movies",
      popularTv: "Popular TV Shows",
      filter: "Filter",
      sort: "Sort",
      loadMore: "Load More",
      searchPlaceholder: "Search movies, TV shows, anime...",
      sources: "Sources",
      trailer: "Trailer",
      cast: "Cast",
      photos: "Photos",
      back: "← Back",
      settingsGeneral: "General",
      settingsNotifications: "Notifications",
      settingsRefresh: "Refresh",
      settingsCatGeneral: "General",
      settingsCatGeneralDesc: "Language, startup page, notifications & tray behavior.",
      settingsCatAppearance: "Interface & Startup",
      settingsCatSystem: "System & Behavior",
      settingsCatPlayback: "Playback & Apps",
      settingsCatPlaybackDesc: "Video player preferences and Discord Rich Presence.",
      settingsCatDownloads: "Downloads & Torrent",
      settingsCatDownloadsDesc: "Download folder, queue, speed limits & network options.",
      settingsCatBridge: "Mobile Bridge",
      settingsCatBridgeDesc: "Pair Cinesoft Mobile over Wi-Fi to browse and transfer files.",
      settingsCatUpdates: "Updates & About",
      settingsCatUpdatesDesc: "Check for new Cinesoft releases and view app version.",
      languageTitle: "Language",
      languageDesc: "Choose the display language for the interface.",
      defaultPageTitle: "Default Page",
      defaultPageDesc: "Select which page opens when Cinesoft launches.",
      notificationsTitle: "Enable Notifications",
      notificationsDesc: "Show toast notifications when adding or removing items.",
      closeToTrayTitle: "Close to System Tray",
      closeToTrayDesc: "Keep Cinesoft running in the system tray when closing the window.",
      builtinPlayerTitle: "Built-in Video Player",
      builtinPlayerDesc: "Play Local Library videos inside Cinesoft instead of your system's default player.",
      trayDownloadsContinue: "Downloads continue in the background",
      quitConfirmTitle: "Quit Cinesoft?",
      quitConfirmDesc: "Active downloads are in progress. Quit anyway?",
      quitConfirmBtn: "Quit",
      updatesTitle: "Updates",
      updatesCurrentVersion: "Current version: v{version}",
      checkForUpdatesBtn: "Check for Updates",
      updateChecking: "Checking for updates...",
      updateUpToDate: "Cinesoft is up to date (v{version})",
      updateAvailableTitle: "Update Available",
      updateAvailableDesc: "Version v{version} is available.",
      updateAvailableModalDesc: "Cinesoft v{version} is ready to install (current: v{current}). The app will restart automatically after installation.",
      updateInstallBtn: "Download & Install",
      updateInstalling: "Downloading & installing...",
      updateError: "Could not check for updates: {error}",
      searchEmptyTitle: "Find something to watch",
      searchEmptyDesc: "Type a movie, TV show, or anime title above to search.",
      searchNoMatchesTitle: "No matches found",
      searchNoMatchesDesc: 'No titles matched "{q}".',
      searchFailedTitle: "Search failed",
      searchingFor: 'Searching for "{q}"...',
      noOverview: "No overview available.",
      tvSeriesLabel: "TV Series",
      movieLabel: "Movie",
      seasonLabel: "Season",
      episodeLabel: "Episode",
      epsShort: "eps",
      minShort: "min",
      noTitlesFound: "No titles found",
      tryDifferentFilter: "Try choosing a different category filter.",
      addedToListToast: 'Added "{title}" to My List',
      removedFromListToast: 'Removed "{title}" from My List',
      markedWatchedToast: 'Marked "{title}" as Watched',
      removedWatchedToast: 'Removed "{title}" from Watched',
      sourcesFilterPlaceholder: "Filter by release name...",
      allQualities: "All Qualities",
      hideCamLabel: "Hide CAM / TS / SCR",
      seasonPacksLabel: "Season Packs",
      noMatchingSourcesTitle: "No matching sources",
      noMatchingSourcesDesc: "Try adjusting your quality, search, or filter options.",
      noImdbTitle: "No IMDb ID available",
      noImdbDesc: "Torrentio requires an IMDb ID to look up sources for this title.",
      noSourcesTitle: "No sources found",
      noSourcesDesc: "Torrentio did not return any streams for this selection.",
      couldNotLoadSources: "Could not load sources",
      seedersLabel: "seeders",
      packBadge: "Pack",
      srcColQuality: "Quality",
      srcColRelease: "Release",
      srcColSize: "Size",
      srcTotalLabel: "Total",
      srcColSeeders: "Seeders",
      srcColProvider: "Provider",
      srcColActions: "Actions",
      listEmptyTitle: "Your list is empty",
      listEmptyDesc: 'Click the + button on any poster or use "+ Add to List" to save titles here.',
      sortPopular: "Most Popular",
      sortTopRated: "Top Rated",
      sortNewest: "Newest First",
      sortOldest: "Oldest First",
      sortMostVoted: "Most Voted",
      srcSortSeedersDesc: "Sort: Seeders (High → Low)",
      srcSortSeedersAsc: "Sort: Seeders (Low → High)",
      srcSortSizeDesc: "Sort: Size (Large → Small)",
      srcSortSizeAsc: "Sort: Size (Small → Large)",
      dlEmptyTitle: "No downloads yet",
      dlEmptyDesc: "Open any movie, TV show, or anime, click Sources, and pick a release to start downloading.",
      dlFolder: "Download Folder",
      dlChangeFolder: "Change",
      dlSave: "Save",
      dlCancel: "Cancel",
      dlDownload: "Download",
      streamBtn: "Stream",
      dlStartDownload: "Start Download",
      dlStarting: "Starting...",
      dlInspecting: "Fetching torrent metadata...",
      dlSelectFiles: "Select Files",
      dlSelectAll: "Select All",
      dlDeselectAll: "Deselect All",
      dlTotalSize: "Total Size",
      dlSelectedSize: "Selected",
      dlFilesCount: "files",
      dlAlreadyAdded: "Already in Downloads",
      dlStartedToast: "Download started",
      dlAlreadyAddedToast: "Torrent is already in Downloads",
      dlViewDownloads: "View Downloads",
      dlPause: "Pause",
      dlResume: "Resume",
      dlOpenFolder: "Open Folder",
      dlRemove: "Remove",
      dlRemoveTitle: "Remove Download",
      dlRemoveConfirm: "Remove this torrent from your downloads list?",
      dlDeleteFilesLabel: "Also delete files from disk",
      dlStatusInitializing: "Initializing",
      dlStatusDownloading: "Downloading",
      dlStatusPaused: "Paused",
      dlStatusCompleted: "Completed",
      dlStatusError: "Error",
      dlPeers: "peers",
      dlEta: "ETA",
      dlSettingsTitle: "Download Folder",
      dlSettingsDesc: "Default folder where new torrent downloads are saved.",
      dlTorrentSettings: "Torrent Settings",
      dlOpen: "Open",
      dlStatusQueued: "Queued",
      dlQueuedToast: "Added to queue",
      dlMoveUp: "Move up",
      dlMoveDown: "Move down",
      dlDragReorder: "Drag to reorder",
      dlPauseAll: "Pause All",
      dlResumeAll: "Resume All",
      dlAddTorrent: "Add Torrent",
      dlAddModalTitle: "Add Torrent",
      dlAddSubtitle: "Paste a magnet link or open a local .torrent file",
      dlAddPaste: "Paste",
      dlAddMagnetLabel: "Magnet Link or InfoHash",
      dlAddMagnetPlaceholder: "magnet:?xt=urn:btih:... or 40-character infoHash",
      dlAddMagnetBtn: "Continue",
      dlAddOr: "or",
      dlAddFileLabel: "Torrent File (.torrent)",
      dlAddFileDesc: "Select a .torrent file from your computer.",
      dlAddFileBtn: "Choose .torrent File",
      dlAddInvalidInput: "Please paste a valid magnet link or 40-character infoHash.",
      tsAdvancedSettings: "Advanced Settings",
      tsSectionHeader: "Torrent",
      tsRestartBanner: "Restart Cinesoft to apply network/startup changes.",
      tsRestartBadge: "Restart required",
      tsLiveBadge: "Live",
      tsGroupStorage: "Storage & Workflow",
      tsGroupQueue: "Queue & Seeding",
      tsGroupSpeed: "Speed Limits",
      tsGroupNetwork: "Network, Discovery & Trackers",
      tsSkipJunkTitle: "Auto-Skip Junk Files",
      tsSkipJunkDesc: "Automatically uncheck .txt, .nfo, images, executables, and sample videos.",
      tsConfirmSingleTitle: "Confirm Single-File Downloads",
      tsConfirmSingleDesc: "Show real file size and destination before starting single-file torrents.",
      tsOpenOnAddTitle: "Open Downloads on Add",
      tsOpenOnAddDesc: "Automatically switch to the Downloads view after starting a download.",
      tsMaxActiveTitle: "Max Active Downloads",
      tsMaxActiveDesc: "Extra downloads wait in queue until a slot opens.",
      tsUnlimited: "Unlimited",
      tsAutoPauseTitle: "Auto-Pause on Completion",
      tsAutoPauseDesc: "Pause automatically at 100% to stop background seeding (you can manually resume).",
      tsCleanUnselectedTitle: "Remove Unselected Placeholder Files on Completion",
      tsCleanUnselectedDesc: "Safely delete unselected files and empty subfolders once completed and paused. Re-enabling other episodes later will recreate them.",
      dlFilesBtn: "Files",
      dlEditFilesTitle: "Edit Files",
      dlSaveSelection: "Save Selection",
      dlSavingSelection: "Saving...",
      dlUncheckNote: "Unchecking stops downloading; existing files on disk are not deleted.",
      dlCheckingFilesHint: "Checking files, try again in a moment",
      dlFilesUpdatedToast: "File selection updated",
      tsDownLimitTitle: "Download Speed Limit (KB/s)",
      tsDownLimitDesc: "Applies live. Leave empty or 0 for unlimited.",
      tsUpLimitTitle: "Upload Speed Limit (KB/s)",
      tsUpLimitDesc: "Applies live. Leave empty or 0 for unlimited.",
      tsDhtTitle: "Enable DHT",
      tsDhtDesc: "Discover peers without relying solely on trackers.",
      tsTrackersTitle: "Enable Trackers",
      tsTrackersDesc: "Announce to HTTP/UDP trackers listed in magnets.",
      tsLsdTitle: "Enable Local Service Discovery (LSD)",
      tsLsdDesc: "Find peers on your local network.",
      tsListenerTitle: "Enable Incoming Listener",
      tsListenerDesc: "Accept incoming peer connections on a TCP port.",
      tsListenPortTitle: "Listen Port",
      tsListenPortDesc: "Port 0–65535 (0 picks a random port).",
      tsUpnpTitle: "Enable UPnP Port Forwarding",
      tsUpnpDesc: "Automatically request port mapping on your router when listener is enabled.",
      tsTcpTitle: "Enable Outgoing TCP",
      tsTcpDesc: "Connect to peers over TCP (required unless using a SOCKS5 proxy).",
      tsProxyTitle: "SOCKS5 Proxy URL",
      tsProxyDesc: "Optional socks5:// or socks5h:// proxy (e.g. socks5://127.0.0.1:1080).",
      tsExtraTrackersTitle: "Extra Trackers",
      tsExtraTrackersDesc: "One tracker URL per line (udp://, http://, https://). Appended to new magnets.",
      tsApplyChanges: "Save Torrent Settings",
      tsSavedToast: "Torrent settings saved",
      tsResetBtn: "Reset Torrent Settings to Defaults",
      tsResetTitle: "Reset Torrent Settings",
      tsResetConfirm: "Restore all torrent settings to defaults? Active downloads and files on disk will not be deleted.",
      tsResetToast: "Torrent settings reset to defaults",
      libEmptyTitle: "Your library is empty",
      libEmptyDesc: "Completed downloads on disk will automatically appear here.",
      libWatchedCount: "{w} / {t} watched",
      libOpenFile: "Open",
      libEpShort: "Ep",
      libEpisodesCount: "{n} episodes",
      libMovieFile: "Video File",
      libMarkWatched: "Watched",
      libSubtitles: "Subtitles",
      libSubTitle: "Subtitles",
      libSubLoading: "Searching synchronized subtitles...",
      libSubLanguage: "Language",
      libSubNoResults: "No subtitles found",
      libSubNoResultsDesc: "No subtitles were found for this video on OpenSubtitles.",
      libSubNoLangResults: "No subtitles available in this language.",
      libSubHashActive: "Hash Sync",
      libSubMatchHash: "Hash Match · Exact Sync",
      libSubMatchBest: "Best Match · Same Source",
      continueWatching: "Continue Watching",
      cwTimeLeft: "{m}m left",
      cwRemove: "Remove from Continue Watching",
      cwLocalBadge: "Local",
      cwStreamBadge: "Stream",
      discordRpcTitle: "Discord Rich Presence",
      discordRpcDesc: "Display what you are currently watching on your Discord profile.",
      directorLabel: "Director",
      collectionTitle: "Part of Collection",
      collectionMoviesCount: "{n} movies",
      recommendedTitles: "More Like This",
      personKnownFor: "Known for",
      personBorn: "Born",
      personBio: "Biography",
      personFilmography: "Known For · Filmography",
      personNoBio: "No biography available.",
      personLoading: "Loading filmography...",
      libSubMatchMismatch: "Different Source",
      libSubMatchAlt: "Alternative #{n}",
      libSubSavedLocal: "Saved next to video:",
      libSubDownloadBtn: "Download",
      libSubDownloading: "Downloading...",
      libSubDownloadedBtn: "Saved",
      libSubSavedToast: "Subtitle saved: {file}",
      libSubSyncHint: "Subtitles are automatically named to match the video. If timing is off, try the next alternative.",
      bridgeServerTitle: "Mobile Bridge Server",
      bridgeServerDesc: "Lets Cinesoft Mobile on the same Wi-Fi browse your library and receive one-tap transfers.",
      bridgeAddrTitle: "Connection Address ({name})",
      bridgeAddrDesc: "Cinesoft Mobile discovers this PC automatically on the same network, or you can enter it manually.",
      bridgeShowAddr: "Show address",
      bridgeHideAddr: "Hide address",
      bridgePinTitle: "Pairing PIN Code",
      bridgePinStats: "Paired devices: {devices} • Pending transfers: {pushes}",
      bridgePairingClosedSuffix: " • Pairing closed",
      bridgePairingCountdown: "Expires in: {time}",
      bridgePairingClosedPill: "Closed",
      bridgeServerClosedPill: "Bridge Off",
      bridgeNewPinBtn: "New PIN",
      bridgeStartPairingBtn: "Start Pairing (3 min)",
      bridgeClearDevicesBtn: "Clear Devices",
      bridgeDevicesClearedToast: "Paired devices cleared",
      bridgePinRegeneratedToast: "New pairing PIN created",
      bridgeSendTitle: "Send to Device",
      bridgeSendFileCount: "{count} file(s)",
      bridgeSendChecking: "Checking connected devices...",
      bridgeSendSentToast: 'Sent to "{device}": {title}',
      bridgeSendQueuedToast: 'Queued for "{device}": {title}',
      bridgeSendOffTitle: "Mobile Bridge is Off",
      bridgeSendOffDesc: "Start the Mobile Bridge server first to send files to your phone.",
      bridgeSendStartBtn: "Start Bridge",
      bridgeSendNoDevicesTitle: "No Paired Devices",
      bridgeSendNoDevicesActiveDesc: "Open Cinesoft Mobile on your phone and pair using the temporary PIN below.",
      bridgeSendNoDevicesClosedDesc: "Generate a 3-minute pairing PIN to connect a new device.",
      bridgeSendCreatePinBtn: "Create Pairing PIN (3 min)",
      bridgeDeviceOnline: "Connected now",
      bridgeDeviceOffline: "Offline (will be queued)",
      bridgeSendAction: "Send",
      bridgeNoOnlineHint: "No active device detected right now. Open Cinesoft Mobile and it will automatically appear as <strong>Connected now</strong>.",
      bridgeFetchDevicesErrTitle: "Could Not Load Devices",
      playerResumePrompt: "Resume from {time}?",
      playerResumeBtn: "Resume",
      playerDismiss: "Dismiss",
      playerResumedAt: "Resumed at {time}",
      playerUpNext: "Up Next",
      playerPlayingIn: "Playing in {sec}s...",
      playerPlayNow: "Play Now",
      playerCancel: "Cancel",
      playerSkipIntro: "Skip Intro",
      playerSkipOutro: "Skip Outro",
      playerStartingStream: "Starting stream...",
      playerConnectingPeers: "Connecting to peers",
      playerSwitchingFile: "Switching file...",
      playerPreparingStream: "Preparing stream",
      playerCouldNotOpen: "Could not open video",
      playerClose: "Close",
      playerCloseTitle: "Close Player (Esc)",
      playerPlayPauseTitle: "Play / Pause (Space)",
      playerNextEpTitle: "Next Episode",
      playerMuteTitle: "Mute (M)",
      playerMuted: "Muted",
      playerUnmuted: "Unmuted",
      playerFiles: "Files",
      playerFilesTitle: "Files / Episodes",
      playerAudio: "Audio",
      playerAudioTitle: "Audio Track & Sync",
      playerSubtitles: "Subtitles",
      playerSubtitlesTitle: "Subtitles & Sync (G / H)",
      playerSpeedTitle: "Playback Speed",
      playerFullscreenTitle: "Fullscreen (F)",
      playerSubtitleLoaded: "Subtitle Loaded",
    },
    tr: {
      discover: "KEŞFET",
      library: "Kütüphane",
      home: "Ana Sayfa",
      search: "Ara",
      movies: "Filmler",
      tv: "Diziler",
      anime: "Anime",
      mylist: "Listem",
      downloads: "İndirilenler",
      settings: "Ayarlar",
      trending: "TREND",
      inspect: "İncele",
      addToList: "+ Listeye Ekle",
      inMyList: "✓ Listemde",
      addToListMenu: "Listeye Ekle",
      inMyListMenu: "Listemde",
      watched: "İzledim",
      popularMovies: "Popüler Filmler",
      popularTv: "Popüler Diziler",
      filter: "Filtre",
      sort: "Sırala",
      loadMore: "Daha Fazla Yükle",
      searchPlaceholder: "Film, dizi, anime ara...",
      sources: "Kaynaklar",
      trailer: "Fragman",
      cast: "Oyuncular",
      photos: "Fotoğraflar",
      back: "← Geri",
      settingsGeneral: "Genel",
      settingsNotifications: "Bildirimler",
      settingsRefresh: "Yenile",
      settingsCatGeneral: "Genel",
      settingsCatGeneralDesc: "Dil, başlangıç sayfası, bildirimler ve sistem tepsisi.",
      settingsCatAppearance: "Arayüz ve Başlangıç",
      settingsCatSystem: "Sistem ve Davranış",
      settingsCatPlayback: "Oynatma ve Uygulamalar",
      settingsCatPlaybackDesc: "Video oynatıcı tercihleri ve Discord Rich Presence.",
      settingsCatDownloads: "İndirme ve Torrent",
      settingsCatDownloadsDesc: "İndirme klasörü, sıra, hız limitleri ve ağ ayarları.",
      settingsCatBridge: "Mobil Köprü",
      settingsCatBridgeDesc: "Wi-Fi üzerinden Cinesoft Mobile ile eşleşin ve dosya aktarın.",
      settingsCatUpdates: "Güncellemeler",
      settingsCatUpdatesDesc: "Yeni Cinesoft sürümlerini denetleyin ve sürüm bilgisini görün.",
      languageTitle: "Dil",
      languageDesc: "Uygulama arayüz dilini seçin.",
      defaultPageTitle: "Başlangıç Sayfası",
      defaultPageDesc: "Cinesoft açıldığında hangi sayfanın gösterileceğini seçin.",
      notificationsTitle: "Bildirimleri Aç",
      notificationsDesc: "Listeye ekleme/çıkarma yapıldığında bildirim göster.",
      closeToTrayTitle: "Sistem Tepsisine Küçült",
      closeToTrayDesc: "Pencere kapatıldığında Cinesoft'u sistem tepsisinde çalışır durumda tut.",
      builtinPlayerTitle: "Gömülü Video Oynatıcı",
      builtinPlayerDesc: "Kütüphanedeki videoları sistem oynatıcısı yerine CineSoft içinde aç.",
      trayDownloadsContinue: "İndirmeler arka planda devam ediyor",
      quitConfirmTitle: "Cinesoft kapatılsın mı?",
      quitConfirmDesc: "Aktif indirmeler devam ediyor. Yine de çıkılsın mı?",
      quitConfirmBtn: "Çık",
      updatesTitle: "Güncellemeler",
      updatesCurrentVersion: "Mevcut sürüm: v{version}",
      checkForUpdatesBtn: "Güncellemeleri Denetle",
      updateChecking: "Güncellemeler denetleniyor...",
      updateUpToDate: "Cinesoft güncel (v{version})",
      updateAvailableTitle: "Güncelleme Mevcut",
      updateAvailableDesc: "v{version} sürümü mevcut.",
      updateAvailableModalDesc: "Cinesoft v{version} kuruluma hazır (mevcut: v{current}). Kurulumdan sonra uygulama otomatik yeniden başlatılacak.",
      updateInstallBtn: "İndir ve Kur",
      updateInstalling: "İndiriliyor ve kuruluyor...",
      updateError: "Güncelleme denetlenemedi: {error}",
      searchEmptyTitle: "İzleyecek bir şeyler bul",
      searchEmptyDesc: "Aramak için yukarıya bir film, dizi veya anime adı yaz.",
      searchNoMatchesTitle: "Sonuç bulunamadı",
      searchNoMatchesDesc: '"{q}" ile eşleşen içerik bulunamadı.',
      searchFailedTitle: "Arama başarısız",
      searchingFor: '"{q}" aranıyor...',
      noOverview: "Özet bulunmuyor.",
      tvSeriesLabel: "Dizi",
      movieLabel: "Film",
      seasonLabel: "Sezon",
      episodeLabel: "Bölüm",
      epsShort: "bölüm",
      minShort: "dk",
      noTitlesFound: "İçerik bulunamadı",
      tryDifferentFilter: "Farklı bir kategori filtresi seçmeyi deneyin.",
      addedToListToast: '"{title}" Listem\'e eklendi',
      removedFromListToast: '"{title}" Listem\'den çıkarıldı',
      markedWatchedToast: '"{title}" izlendi olarak işaretlendi',
      removedWatchedToast: '"{title}" izlenenlerden çıkarıldı',
      sourcesFilterPlaceholder: "Sürüm adına göre filtrele...",
      allQualities: "Tüm Kaliteler",
      hideCamLabel: "CAM / TS / SCR Gizle",
      seasonPacksLabel: "Sezon Paketleri",
      noMatchingSourcesTitle: "Eşleşen kaynak yok",
      noMatchingSourcesDesc: "Kalite, arama veya filtre seçeneklerini değiştirmeyi deneyin.",
      noImdbTitle: "IMDb kimliği yok",
      noImdbDesc: "Torrentio bu içerik için kaynak aramak üzere IMDb kimliği gerektirir.",
      noSourcesTitle: "Kaynak bulunamadı",
      noSourcesDesc: "Torrentio bu seçim için herhangi bir kaynak döndürmedi.",
      couldNotLoadSources: "Kaynaklar yüklenemedi",
      seedersLabel: "seeder",
      packBadge: "Paket",
      srcColQuality: "Kalite",
      srcColRelease: "Sürüm",
      srcColSize: "Boyut",
      srcTotalLabel: "Toplam",
      srcColSeeders: "Seeder",
      srcColProvider: "Kaynak",
      srcColActions: "İşlemler",
      listEmptyTitle: "Listen boş",
      listEmptyDesc: 'İçerikleri buraya kaydetmek için afişlerdeki + butonuna veya "+ Listeye Ekle" tuşuna tıkla.',
      sortPopular: "En Popüler",
      sortTopRated: "En Yüksek Puan",
      sortNewest: "En Yeni",
      sortOldest: "En Eski",
      sortMostVoted: "En Çok Oylanan",
      srcSortSeedersDesc: "Sırala: Seeder (Çok → Az)",
      srcSortSeedersAsc: "Sırala: Seeder (Az → Çok)",
      srcSortSizeDesc: "Sırala: Boyut (Büyük → Küçük)",
      srcSortSizeAsc: "Sırala: Boyut (Küçük → Büyük)",
      dlEmptyTitle: "Henüz indirme yok",
      dlEmptyDesc: "Bir film, dizi veya anime açıp Kaynaklar'a tıklayarak indirme başlatabilirsin.",
      dlFolder: "İndirme Klasörü",
      dlChangeFolder: "Değiştir",
      dlSave: "Kaydet",
      dlCancel: "İptal",
      dlDownload: "İndir",
      streamBtn: "Stream",
      dlStartDownload: "İndirmeyi Başlat",
      dlStarting: "Başlatılıyor...",
      dlInspecting: "Torrent bilgileri alınıyor...",
      dlSelectFiles: "Dosyaları Seç",
      dlSelectAll: "Tümünü Seç",
      dlDeselectAll: "Seçimi Temizle",
      dlTotalSize: "Toplam Boyut",
      dlSelectedSize: "Seçili",
      dlFilesCount: "dosya",
      dlAlreadyAdded: "Zaten İndirilenlerde",
      dlStartedToast: "İndirme başlatıldı",
      dlAlreadyAddedToast: "Bu torrent zaten İndirilenlerde",
      dlViewDownloads: "İndirilenlere Git",
      dlPause: "Duraklat",
      dlResume: "Devam Et",
      dlOpenFolder: "Klasörü Aç",
      dlRemove: "Kaldır",
      dlRemoveTitle: "İndirmeyi Kaldır",
      dlRemoveConfirm: "Bu torrent indirilenler listesinden kaldırılsın mı?",
      dlDeleteFilesLabel: "Diskteki dosyaları da sil",
      dlStatusInitializing: "Hazırlanıyor",
      dlStatusDownloading: "İndiriliyor",
      dlStatusPaused: "Duraklatıldı",
      dlStatusCompleted: "Tamamlandı",
      dlStatusError: "Hata",
      dlPeers: "eş",
      dlEta: "Kalan",
      dlSettingsTitle: "İndirme Klasörü",
      dlSettingsDesc: "Yeni torrent indirmelerinin kaydedileceği varsayılan klasör.",
      dlTorrentSettings: "Torrent Ayarları",
      dlOpen: "Aç",
      dlStatusQueued: "Sırada",
      dlQueuedToast: "Sıraya eklendi",
      dlMoveUp: "Yukarı taşı",
      dlMoveDown: "Aşağı taşı",
      dlDragReorder: "Sıralamak için sürükle",
      dlPauseAll: "Tümünü Duraklat",
      dlResumeAll: "Tümüne Devam Et",
      dlAddTorrent: "Torrent Ekle",
      dlAddModalTitle: "Torrent Ekle",
      dlAddSubtitle: "Bir magnet bağlantısı yapıştırın veya .torrent dosyası açın",
      dlAddPaste: "Yapıştır",
      dlAddMagnetLabel: "Magnet Bağlantısı veya InfoHash",
      dlAddMagnetPlaceholder: "magnet:?xt=urn:btih:... veya 40 karakterli infoHash",
      dlAddMagnetBtn: "Devam Et",
      dlAddOr: "veya",
      dlAddFileLabel: "Torrent Dosyası (.torrent)",
      dlAddFileDesc: "Bilgisayarınızdan bir .torrent dosyası seçin.",
      dlAddFileBtn: ".torrent Dosyası Seç",
      dlAddInvalidInput: "Lütfen geçerli bir magnet bağlantısı veya 40 karakterli infoHash yapıştırın.",
      tsAdvancedSettings: "Gelişmiş Ayarlar",
      tsSectionHeader: "Torrent",
      tsRestartBanner: "Ağ/başlangıç değişikliklerinin uygulanması için Cinesoft'u yeniden başlatın.",
      tsRestartBadge: "Yeniden başlatma gerekir",
      tsLiveBadge: "Canlı",
      tsGroupStorage: "Depolama ve İş Akışı",
      tsGroupQueue: "Kuyruk ve Paylaşım",
      tsGroupSpeed: "Hız Sınırları",
      tsGroupNetwork: "Ağ, Keşif ve İzleyiciler",
      tsSkipJunkTitle: "Gereksiz Dosyaları Otomatik Atla",
      tsSkipJunkDesc: ".txt, .nfo, görseller, çalıştırılabilir dosyalar ve sample videoları otomatik kapat.",
      tsConfirmSingleTitle: "Tek Dosyalı İndirmeleri Onayla",
      tsConfirmSingleDesc: "Tek dosyalı torrentleri başlatmadan önce gerçek boyut ve klasörü göster.",
      tsOpenOnAddTitle: "Ekleyince İndirilenleri Aç",
      tsOpenOnAddDesc: "Yeni indirme başlatıldıktan sonra otomatik olarak İndirilenler sayfasına geç.",
      tsMaxActiveTitle: "Maksimum Aktif İndirme",
      tsMaxActiveDesc: "Ek indirmeler yer açılana kadar sırada bekler.",
      tsUnlimited: "Sınırsız",
      tsAutoPauseTitle: "Tamamlanınca Otomatik Duraklat",
      tsAutoPauseDesc: "%100 olunca arka planda paylaşımı durdurmak için bir kez duraklat.",
      tsCleanUnselectedTitle: "Tamamlanınca Seçilmeyen Yer Tutucu Dosyaları Sil",
      tsCleanUnselectedDesc: "Tamamlanıp duraklatıldığında seçilmeyen dosyaları ve boş alt klasörleri güvenle siler. Sonradan başka bölümler seçilirse yeniden oluşturulur.",
      dlFilesBtn: "Dosyalar",
      dlEditFilesTitle: "Dosyaları Düzenle",
      dlSaveSelection: "Seçimi Kaydet",
      dlSavingSelection: "Kaydediliyor...",
      dlUncheckNote: "İşareti kaldırmak indirmeyi durdurur; diskteki mevcut dosyalar silinmez.",
      dlCheckingFilesHint: "Dosyalar kontrol ediliyor, birazdan tekrar deneyin",
      dlFilesUpdatedToast: "Dosya seçimi güncellendi",
      tsDownLimitTitle: "İndirme Hız Sınırı (KB/s)",
      tsDownLimitDesc: "Anında uygulanır. Sınırsız için boş veya 0 bırakın.",
      tsUpLimitTitle: "Yükleme Hız Sınırı (KB/s)",
      tsUpLimitDesc: "Anında uygulanır. Sınırsız için boş veya 0 bırakın.",
      tsDhtTitle: "DHT Etkin",
      tsDhtDesc: "İzleyicilere bağlı kalmadan eşleri keşfet.",
      tsTrackersTitle: "İzleyiciler (Trackers) Etkin",
      tsTrackersDesc: "Magnet içindeki HTTP/UDP izleyicilere bağlan.",
      tsLsdTitle: "Yerel Ağ Keşfi (LSD) Etkin",
      tsLsdDesc: "Yerel ağdaki eşleri otomatik bul.",
      tsListenerTitle: "Gelen Bağlantı Dinleyici",
      tsListenerDesc: "Belirtilen TCP portunda gelen eş bağlantılarını kabul et.",
      tsListenPortTitle: "Dinleme Portu",
      tsListenPortDesc: "Port 0–65535 (0 rastgele port seçer).",
      tsUpnpTitle: "UPnP Port Yönlendirme",
      tsUpnpDesc: "Dinleyici açıkken yönlendiriciden otomatik port açma iste.",
      tsTcpTitle: "Giden TCP Bağlantıları",
      tsTcpDesc: "Eşlere TCP üzerinden bağlan (SOCKS5 proxy yoksa gereklidir).",
      tsProxyTitle: "SOCKS5 Proxy Adresi",
      tsProxyDesc: "İsteğe bağlı socks5:// veya socks5h:// proxy (örn. socks5://127.0.0.1:1080).",
      tsExtraTrackersTitle: "Ek İzleyiciler",
      tsExtraTrackersDesc: "Her satıra bir adres (udp://, http://, https://). Yeni magnetlere eklenir.",
      tsApplyChanges: "Torrent Ayarlarını Kaydet",
      tsSavedToast: "Torrent ayarları kaydedildi",
      tsResetBtn: "Torrent Ayarlarını Sıfırla",
      tsResetTitle: "Torrent Ayarlarını Sıfırla",
      tsResetConfirm: "Tüm torrent ayarları varsayılana döndürülsün mü? Aktif indirmeler ve diskteki dosyalar silinmez.",
      tsResetToast: "Torrent ayarları varsayılana sıfırlandı",
      libEmptyTitle: "Kütüphanen boş",
      libEmptyDesc: "Diske inen ve tamamlanan indirmeler burada otomatik olarak görünür.",
      libWatchedCount: "{w} / {t} izlendi",
      libOpenFile: "Aç",
      libEpShort: "Bölüm",
      libEpisodesCount: "{n} bölüm",
      libMovieFile: "Video Dosyası",
      libMarkWatched: "İzlendi",
      libSubtitles: "Altyazı",
      libSubTitle: "Altyazılar",
      libSubLoading: "Uyumlu altyazılar aranıyor...",
      libSubLanguage: "Dil",
      libSubNoResults: "Altyazı bulunamadı",
      libSubNoResultsDesc: "Bu video için OpenSubtitles üzerinde altyazı bulunamadı.",
      libSubNoLangResults: "Bu dilde altyazı bulunamadı.",
      libSubHashActive: "Hash Senkron",
      libSubMatchHash: "Hash Eşleşmesi · Tam Senkron",
      libSubMatchBest: "En Uyumlu · Aynı Kaynak",
      libSubMatchMismatch: "Farklı Kaynak",
      libSubMatchAlt: "Alternatif #{n}",
      libSubSavedLocal: "Videonun yanında kayıtlı:",
      continueWatching: "İzlemeye Devam Et",
      cwTimeLeft: "{m} dk kaldı",
      cwRemove: "İzlemeye Devam Et listesinden kaldır",
      cwLocalBadge: "Yerel",
      cwStreamBadge: "Yayın",
      discordRpcTitle: "Discord Rich Presence",
      discordRpcDesc: "Şu an ne izlediğini Discord profilinde otomatik olarak göster.",
      directorLabel: "Yönetmen",
      collectionTitle: "Seri Koleksiyonu",
      collectionMoviesCount: "{n} film",
      recommendedTitles: "Benzer Yapımlar",
      personKnownFor: "Bilinen Alan",
      personBorn: "Doğum",
      personBio: "Biyografi",
      personFilmography: "Filmografi",
      personNoBio: "Biyografi bilgisi bulunmuyor.",
      personLoading: "Filmografi yükleniyor...",
      libSubDownloadBtn: "İndir",
      libSubDownloading: "İndiriliyor...",
      libSubDownloadedBtn: "Kaydedildi",
      libSubSavedToast: "Altyazı kaydedildi: {file}",
      libSubSyncHint: "Altyazı video ile aynı isimde otomatik kaydedilir. Senkron tutmazsa sıradaki alternatifi deneyin.",
      bridgeServerTitle: "Mobil Köprü Sunucusu",
      bridgeServerDesc: "Aynı Wi-Fi'daki Cinesoft Mobile uygulamasının kütüphaneni görmesini ve tek tıkla dosya aktarmasını sağlar.",
      bridgeAddrTitle: "Bağlantı Adresi ({name})",
      bridgeAddrDesc: "Cinesoft Mobile aynı ağda otomatik bulur; gerekirse bu adresi elle girebilirsin.",
      bridgeShowAddr: "Adresi göster",
      bridgeHideAddr: "Adresi gizle",
      bridgePinTitle: "Eşleştirme PIN Kodu",
      bridgePinStats: "Eşleşmiş cihaz: {devices} • Bekleyen aktarım: {pushes}",
      bridgePairingClosedSuffix: " • Eşleştirme kapalı",
      bridgePairingCountdown: "Süre: {time}",
      bridgePairingClosedPill: "Kapalı",
      bridgeServerClosedPill: "Köprü Kapalı",
      bridgeNewPinBtn: "Yeni PIN",
      bridgeStartPairingBtn: "Eşleştirme Başlat (3 dk)",
      bridgeClearDevicesBtn: "Cihazları Temizle",
      bridgeDevicesClearedToast: "Eşleşmiş cihazlar temizlendi",
      bridgePinRegeneratedToast: "Yeni eşleştirme PIN'i oluşturuldu",
      bridgeSendTitle: "Cihaza Gönder",
      bridgeSendFileCount: "{count} dosya",
      bridgeSendChecking: "Bağlı cihazlar kontrol ediliyor...",
      bridgeSendSentToast: '"{device}" cihazına gönderildi: {title}',
      bridgeSendQueuedToast: '"{device}" için aktarım kuyruğuna eklendi: {title}',
      bridgeSendOffTitle: "Mobil Köprü Kapalı",
      bridgeSendOffDesc: "Dosya göndermek için önce Mobil Köprü sunucusunu başlatmalısın.",
      bridgeSendStartBtn: "Köprüyü Başlat",
      bridgeSendNoDevicesTitle: "Bağlı Cihaz Yok",
      bridgeSendNoDevicesActiveDesc: "Telefonundan Cinesoft Mobile uygulamasını açıp aşağıdaki geçici PIN ile eşleştir.",
      bridgeSendNoDevicesClosedDesc: "Yeni bir cihaz bağlamak için 3 dakikalık eşleştirme PIN'i oluştur.",
      bridgeSendCreatePinBtn: "Eşleştirme PIN'i Oluştur (3 dk)",
      bridgeDeviceOnline: "Şu an bağlı",
      bridgeDeviceOffline: "Çevrimdışı (kuyruğa alınır)",
      bridgeSendAction: "Gönder",
      bridgeNoOnlineHint: "Şu an aktif bağlı cihaz görünmüyor. Cinesoft Mobile'ı açtığında cihaz burada otomatik olarak <strong>Şu an bağlı</strong> görünür.",
      bridgeFetchDevicesErrTitle: "Cihazlar Alınamadı",
      playerResumePrompt: "{time} konumundan devam edilsin mi?",
      playerResumeBtn: "Devam Et",
      playerDismiss: "Kapat",
      playerResumedAt: "{time} konumundan devam edildi",
      playerUpNext: "Sıradaki Bölüm",
      playerPlayingIn: "{sec} sn içinde başlıyor...",
      playerPlayNow: "Şimdi Oynat",
      playerCancel: "İptal",
      playerSkipIntro: "İntroyu Atla",
      playerSkipOutro: "Kapanışı Atla",
      playerStartingStream: "Yayın başlatılıyor...",
      playerConnectingPeers: "Eşlere bağlanılıyor",
      playerSwitchingFile: "Dosya değiştiriliyor...",
      playerPreparingStream: "Yayın hazırlanıyor",
      playerCouldNotOpen: "Video açılamadı",
      playerClose: "Kapat",
      playerCloseTitle: "Oynatıcıyı Kapat (Esc)",
      playerPlayPauseTitle: "Oynat / Duraklat (Boşluk)",
      playerNextEpTitle: "Sonraki Bölüm",
      playerMuteTitle: "Sessize Al (M)",
      playerMuted: "Sessiz",
      playerUnmuted: "Ses Açık",
      playerFiles: "Dosyalar",
      playerFilesTitle: "Dosyalar / Bölümler",
      playerAudio: "Ses",
      playerAudioTitle: "Ses İzi ve Senkron",
      playerSubtitles: "Altyazı",
      playerSubtitlesTitle: "Altyazı ve Senkron (G / H)",
      playerSpeedTitle: "Oynatma Hızı",
      playerFullscreenTitle: "Tam Ekran (F)",
      playerSubtitleLoaded: "Altyazı Yüklendi",
    },
    es: {
      discover: "DESCUBRIR",
      library: "Biblioteca",
      home: "Inicio",
      search: "Buscar",
      movies: "Películas",
      tv: "Series",
      anime: "Anime",
      mylist: "Mi Lista",
      downloads: "Descargas",
      settings: "Ajustes",
      trending: "TENDENCIA",
      inspect: "Ver Detalles",
      addToList: "+ Añadir a la Lista",
      inMyList: "✓ En Mi Lista",
      addToListMenu: "Añadir a la Lista",
      inMyListMenu: "En Mi Lista",
      watched: "Visto",
      popularMovies: "Películas Populares",
      popularTv: "Series Populares",
      filter: "Filtro",
      sort: "Ordenar",
      loadMore: "Cargar Más",
      searchPlaceholder: "Buscar películas, series, anime...",
      sources: "Fuentes",
      trailer: "Tráiler",
      cast: "Reparto",
      photos: "Fotos",
      back: "← Volver",
      settingsGeneral: "General",
      settingsNotifications: "Notificaciones",
      settingsRefresh: "Actualizar",
      settingsCatGeneral: "General",
      settingsCatGeneralDesc: "Idioma, página de inicio, notificaciones y bandeja.",
      settingsCatAppearance: "Interfaz e Inicio",
      settingsCatSystem: "Sistema y Comportamiento",
      settingsCatPlayback: "Reproducción y Apps",
      settingsCatPlaybackDesc: "Preferencias del reproductor y Discord Rich Presence.",
      settingsCatDownloads: "Descargas y Torrent",
      settingsCatDownloadsDesc: "Carpeta de descargas, cola, límites de velocidad y red.",
      settingsCatBridge: "Puente Móvil",
      settingsCatBridgeDesc: "Empareja Cinesoft Mobile por Wi-Fi para transferir archivos.",
      settingsCatUpdates: "Actualizaciones",
      settingsCatUpdatesDesc: "Busca nuevas versiones de Cinesoft y consulta la versión.",
      languageTitle: "Idioma",
      languageDesc: "Elige el idioma de la interfaz.",
      defaultPageTitle: "Página de Inicio",
      defaultPageDesc: "Selecciona qué página se abre al iniciar Cinesoft.",
      notificationsTitle: "Activar Notificaciones",
      notificationsDesc: "Mostrar avisos al añadir o quitar elementos.",
      closeToTrayTitle: "Cerrar en la Bandeja del Sistema",
      closeToTrayDesc: "Mantener Cinesoft ejecutándose en la bandeja del sistema al cerrar la ventana.",
      builtinPlayerTitle: "Reproductor integrado",
      builtinPlayerDesc: "Reproduce los videos de la biblioteca dentro de Cinesoft en lugar del reproductor del sistema.",
      trayDownloadsContinue: "Las descargas continúan en segundo plano",
      quitConfirmTitle: "¿Salir de Cinesoft?",
      quitConfirmDesc: "Hay descargas activas en curso. ¿Salir de todos modos?",
      quitConfirmBtn: "Salir",
      updatesTitle: "Actualizaciones",
      updatesCurrentVersion: "Versión actual: v{version}",
      checkForUpdatesBtn: "Buscar Actualizaciones",
      updateChecking: "Buscando actualizaciones...",
      updateUpToDate: "Cinesoft está actualizado (v{version})",
      updateAvailableTitle: "Actualización Disponible",
      updateAvailableDesc: "La versión v{version} está disponible.",
      updateAvailableModalDesc: "Cinesoft v{version} está listo para instalar (actual: v{current}). La aplicación se reiniciará automáticamente tras la instalación.",
      updateInstallBtn: "Descargar e Instalar",
      updateInstalling: "Descargando e instalando...",
      updateError: "No se pudieron buscar actualizaciones: {error}",
      searchEmptyTitle: "Encuentra algo para ver",
      searchEmptyDesc: "Escribe arriba el título de una película, serie o anime para buscar.",
      searchNoMatchesTitle: "Sin resultados",
      searchNoMatchesDesc: 'No se encontraron títulos para "{q}".',
      searchFailedTitle: "Error en la búsqueda",
      searchingFor: 'Buscando "{q}"...',
      noOverview: "Sin sinopsis disponible.",
      tvSeriesLabel: "Serie",
      movieLabel: "Película",
      seasonLabel: "Temporada",
      episodeLabel: "Episodio",
      epsShort: "eps",
      minShort: "min",
      noTitlesFound: "No se encontraron títulos",
      tryDifferentFilter: "Prueba eligiendo otro filtro de categoría.",
      addedToListToast: '"{title}" añadido a Mi Lista',
      removedFromListToast: '"{title}" eliminado de Mi Lista',
      markedWatchedToast: '"{title}" marcado como visto',
      removedWatchedToast: '"{title}" quitado de vistos',
      sourcesFilterPlaceholder: "Filtrar por nombre...",
      allQualities: "Todas las Calidades",
      hideCamLabel: "Ocultar CAM / TS / SCR",
      seasonPacksLabel: "Packs de Temporada",
      noMatchingSourcesTitle: "Sin fuentes coincidentes",
      noMatchingSourcesDesc: "Prueba ajustando la calidad, búsqueda o filtros.",
      noImdbTitle: "Sin ID de IMDb",
      noImdbDesc: "Torrentio requiere un ID de IMDb para buscar fuentes de este título.",
      noSourcesTitle: "No se encontraron fuentes",
      noSourcesDesc: "Torrentio no devolvió enlaces para esta selección.",
      couldNotLoadSources: "No se pudieron cargar las fuentes",
      seedersLabel: "seeders",
      packBadge: "Pack",
      srcColQuality: "Calidad",
      srcColRelease: "Versión",
      srcColSize: "Tamaño",
      srcTotalLabel: "Total",
      srcColSeeders: "Seeders",
      srcColProvider: "Proveedor",
      srcColActions: "Acciones",
      listEmptyTitle: "Tu lista está vacía",
      listEmptyDesc: 'Pulsa el botón + en cualquier póster o "+ Añadir a la Lista" para guardar títulos.',
      sortPopular: "Más Populares",
      sortTopRated: "Mejor Valoradas",
      sortNewest: "Más Recientes",
      sortOldest: "Más Antiguas",
      sortMostVoted: "Más Votadas",
      srcSortSeedersDesc: "Ordenar: Seeders (Mayor → Menor)",
      srcSortSeedersAsc: "Ordenar: Seeders (Menor → Mayor)",
      srcSortSizeDesc: "Ordenar: Tamaño (Mayor → Menor)",
      srcSortSizeAsc: "Ordenar: Tamaño (Menor → Mayor)",
      dlEmptyTitle: "Sin descargas aún",
      dlEmptyDesc: "Abre cualquier película, serie o anime, pulsa Fuentes y elige un enlace para descargar.",
      dlFolder: "Carpeta de descargas",
      dlChangeFolder: "Cambiar",
      dlSave: "Guardar",
      dlCancel: "Cancelar",
      dlDownload: "Descargar",
      streamBtn: "Stream",
      dlStartDownload: "Iniciar Descarga",
      dlStarting: "Iniciando...",
      dlInspecting: "Obteniendo metadatos del torrent...",
      dlSelectFiles: "Seleccionar Archivos",
      dlSelectAll: "Seleccionar Todo",
      dlDeselectAll: "Deseleccionar Todo",
      dlTotalSize: "Tamaño Total",
      dlSelectedSize: "Seleccionado",
      dlFilesCount: "archivos",
      dlAlreadyAdded: "Ya está en Descargas",
      dlStartedToast: "Descarga iniciada",
      dlAlreadyAddedToast: "El torrent ya está en Descargas",
      dlViewDownloads: "Ver Descargas",
      dlPause: "Pausar",
      dlResume: "Reanudar",
      dlOpenFolder: "Abrir Carpeta",
      dlRemove: "Eliminar",
      dlRemoveTitle: "Eliminar Descarga",
      dlRemoveConfirm: "¿Eliminar este torrent de la lista de descargas?",
      dlDeleteFilesLabel: "Eliminar también los archivos del disco",
      dlStatusInitializing: "Inicializando",
      dlStatusDownloading: "Descargando",
      dlStatusPaused: "Pausado",
      dlStatusCompleted: "Completado",
      dlStatusError: "Error",
      dlPeers: "pares",
      dlEta: "ETA",
      dlSettingsTitle: "Carpeta de Descargas",
      dlSettingsDesc: "Carpeta predeterminada donde se guardan las nuevas descargas.",
      dlTorrentSettings: "Ajustes de Torrent",
      dlOpen: "Abrir",
      dlStatusQueued: "En cola",
      dlQueuedToast: "Añadido a la cola",
      dlMoveUp: "Subir",
      dlMoveDown: "Bajar",
      dlDragReorder: "Arrastrar para reordenar",
      dlPauseAll: "Pausar Todo",
      dlResumeAll: "Reanudar Todo",
      dlAddTorrent: "Añadir Torrent",
      dlAddModalTitle: "Añadir Torrent",
      dlAddSubtitle: "Pega un enlace magnet o abre un archivo .torrent local",
      dlAddPaste: "Pegar",
      dlAddMagnetLabel: "Enlace Magnet o InfoHash",
      dlAddMagnetPlaceholder: "magnet:?xt=urn:btih:... o infoHash de 40 caracteres",
      dlAddMagnetBtn: "Continuar",
      dlAddOr: "o",
      dlAddFileLabel: "Archivo Torrent (.torrent)",
      dlAddFileDesc: "Selecciona un archivo .torrent de tu ordenador.",
      dlAddFileBtn: "Elegir archivo .torrent",
      dlAddInvalidInput: "Pega un enlace magnet válido o un infoHash de 40 caracteres.",
      tsAdvancedSettings: "Ajustes Avanzados",
      tsSectionHeader: "Torrent",
      tsRestartBanner: "Reinicia Cinesoft para aplicar los cambios de red/inicio.",
      tsRestartBadge: "Requiere reinicio",
      tsLiveBadge: "En vivo",
      tsGroupStorage: "Almacenamiento y Flujo",
      tsGroupQueue: "Cola y Compartición",
      tsGroupSpeed: "Límites de Velocidad",
      tsGroupNetwork: "Red, Descubrimiento y Trackers",
      tsSkipJunkTitle: "Omitir Archivos Basura",
      tsSkipJunkDesc: "Desmarcar automáticamente .txt, .nfo, imágenes, ejecutables y vídeos sample.",
      tsConfirmSingleTitle: "Confirmar Descargas de Un Archivo",
      tsConfirmSingleDesc: "Mostrar tamaño real y destino antes de iniciar torrents de un solo archivo.",
      tsOpenOnAddTitle: "Abrir Descargas al Añadir",
      tsOpenOnAddDesc: "Ir automáticamente a Descargas tras iniciar una descarga.",
      tsMaxActiveTitle: "Descargas Activas Máximas",
      tsMaxActiveDesc: "Las descargas adicionales esperan en cola hasta que haya espacio.",
      tsUnlimited: "Ilimitado",
      tsAutoPauseTitle: "Pausar al Completar",
      tsAutoPauseDesc: "Pausar automáticamente al 100% para detener la subida en segundo plano.",
      tsCleanUnselectedTitle: "Eliminar Archivos No Seleccionados al Completar",
      tsCleanUnselectedDesc: "Borra archivos no seleccionados y subcarpetas vacías al completar y pausar. Si activas otros episodios luego, se volverán a crear.",
      dlFilesBtn: "Archivos",
      dlEditFilesTitle: "Editar Archivos",
      dlSaveSelection: "Guardar Selección",
      dlSavingSelection: "Guardando...",
      dlUncheckNote: "Desmarcar detiene la descarga; los archivos existentes en el disco no se eliminan.",
      dlCheckingFilesHint: "Comprobando archivos, inténtalo en un momento",
      dlFilesUpdatedToast: "Selección de archivos actualizada",
      tsDownLimitTitle: "Límite de Descarga (KB/s)",
      tsDownLimitDesc: "Se aplica al instante. Vacío o 0 para ilimitado.",
      tsUpLimitTitle: "Límite de Subida (KB/s)",
      tsUpLimitDesc: "Se aplica al instante. Vacío o 0 para ilimitado.",
      tsDhtTitle: "Activar DHT",
      tsDhtDesc: "Descubrir pares sin depender solo de trackers.",
      tsTrackersTitle: "Activar Trackers",
      tsTrackersDesc: "Anunciar a los trackers HTTP/UDP de los enlaces magnet.",
      tsLsdTitle: "Activar Descubrimiento Local (LSD)",
      tsLsdDesc: "Buscar pares en tu red local.",
      tsListenerTitle: "Activar Escucha Entrante",
      tsListenerDesc: "Aceptar conexiones entrantes en un puerto TCP.",
      tsListenPortTitle: "Puerto de Escucha",
      tsListenPortDesc: "Puerto 0–65535 (0 elige uno aleatorio).",
      tsUpnpTitle: "Activar Reenvío UPnP",
      tsUpnpDesc: "Solicitar apertura de puerto en el router cuando la escucha esté activa.",
      tsTcpTitle: "Activar TCP Saliente",
      tsTcpDesc: "Conectar con pares por TCP (necesario salvo que uses proxy SOCKS5).",
      tsProxyTitle: "URL de Proxy SOCKS5",
      tsProxyDesc: "Proxy opcional socks5:// o socks5h:// (ej. socks5://127.0.0.1:1080).",
      tsExtraTrackersTitle: "Trackers Adicionales",
      tsExtraTrackersDesc: "Una URL por línea (udp://, http://, https://). Se añade a nuevos magnets.",
      tsApplyChanges: "Guardar Ajustes de Torrent",
      tsSavedToast: "Ajustes de torrent guardados",
      tsResetBtn: "Restablecer Ajustes de Torrent",
      tsResetTitle: "Restablecer Ajustes de Torrent",
      tsResetConfirm: "¿Restaurar todos los ajustes de torrent? No se borrarán descargas ni archivos.",
      tsResetToast: "Ajustes de torrent restablecidos",
      libEmptyTitle: "Tu biblioteca está vacía",
      libEmptyDesc: "Las descargas completadas en el disco aparecerán aquí automáticamente.",
      libWatchedCount: "{w} / {t} vistos",
      libOpenFile: "Abrir",
      libEpShort: "Ep",
      libEpisodesCount: "{n} episodios",
      libMovieFile: "Archivo de vídeo",
      libMarkWatched: "Visto",
      libSubtitles: "Subtítulos",
      libSubTitle: "Subtítulos",
      libSubLoading: "Buscando subtítulos sincronizados...",
      libSubLanguage: "Idioma",
      libSubNoResults: "No se encontraron subtítulos",
      libSubNoResultsDesc: "No se encontraron subtítulos para este vídeo en OpenSubtitles.",
      libSubNoLangResults: "No hay subtítulos disponibles en este idioma.",
      libSubHashActive: "Sync por Hash",
      libSubMatchHash: "Coincidencia Hash · Exacta",
      libSubMatchBest: "Mejor coincidencia · Misma fuente",
      libSubMatchMismatch: "Fuente diferente",
      libSubMatchAlt: "Alternativa #{n}",
      libSubSavedLocal: "Guardados junto al vídeo:",
      libSubDownloadBtn: "Descargar",
      libSubDownloading: "Descargando...",
      libSubDownloadedBtn: "Guardado",
      continueWatching: "Seguir viendo",
      cwTimeLeft: "{m} min restantes",
      cwRemove: "Quitar de Seguir viendo",
      cwLocalBadge: "Local",
      cwStreamBadge: "Stream",
      discordRpcTitle: "Discord Rich Presence",
      discordRpcDesc: "Muestra en tu perfil de Discord lo que estás viendo.",
      directorLabel: "Director",
      collectionTitle: "Colección",
      collectionMoviesCount: "{n} películas",
      recommendedTitles: "Títulos similares",
      personKnownFor: "Conocido por",
      personBorn: "Nacimiento",
      personBio: "Biografía",
      personFilmography: "Filmografía",
      personNoBio: "No hay biografía disponible.",
      personLoading: "Cargando filmografía...",
      libSubSavedToast: "Subtítulo guardado: {file}",
      libSubSyncHint: "El archivo se renombra automáticamente como el vídeo. Si se desfasa, prueba la siguiente alternativa.",
      bridgeServerTitle: "Servidor de Puente Móvil",
      bridgeServerDesc: "Permite que Cinesoft Mobile en el mismo Wi-Fi explore tu biblioteca y reciba transferencias en un toque.",
      bridgeAddrTitle: "Dirección de conexión ({name})",
      bridgeAddrDesc: "Cinesoft Mobile detecta este PC automáticamente en la misma red, o puedes introducirla manualmente.",
      bridgeShowAddr: "Mostrar dirección",
      bridgeHideAddr: "Ocultar dirección",
      bridgePinTitle: "Código PIN de emparejamiento",
      bridgePinStats: "Dispositivos: {devices} • Transferencias pendientes: {pushes}",
      bridgePairingClosedSuffix: " • Emparejamiento cerrado",
      bridgePairingCountdown: "Expira en: {time}",
      bridgePairingClosedPill: "Cerrado",
      bridgeServerClosedPill: "Puente apagado",
      bridgeNewPinBtn: "Nuevo PIN",
      bridgeStartPairingBtn: "Iniciar emparejamiento (3 min)",
      bridgeClearDevicesBtn: "Limpiar dispositivos",
      bridgeDevicesClearedToast: "Dispositivos emparejados eliminados",
      bridgePinRegeneratedToast: "Nuevo PIN de emparejamiento creado",
      bridgeSendTitle: "Enviar al dispositivo",
      bridgeSendFileCount: "{count} archivo(s)",
      bridgeSendChecking: "Comprobando dispositivos conectados...",
      bridgeSendSentToast: 'Enviado a "{device}": {title}',
      bridgeSendQueuedToast: 'En cola para "{device}": {title}',
      bridgeSendOffTitle: "Puente Móvil apagado",
      bridgeSendOffDesc: "Inicia primero el servidor de Puente Móvil para enviar archivos.",
      bridgeSendStartBtn: "Iniciar Puente",
      bridgeSendNoDevicesTitle: "Sin dispositivos emparejados",
      bridgeSendNoDevicesActiveDesc: "Abre Cinesoft Mobile en tu teléfono y empareja con el PIN temporal de abajo.",
      bridgeSendNoDevicesClosedDesc: "Genera un PIN de 3 minutos para conectar un nuevo dispositivo.",
      bridgeSendCreatePinBtn: "Crear PIN (3 min)",
      bridgeDeviceOnline: "Conectado ahora",
      bridgeDeviceOffline: "Sin conexión (se pondrá en cola)",
      bridgeSendAction: "Enviar",
      bridgeNoOnlineHint: "No hay dispositivos activos ahora. Abre Cinesoft Mobile para que aparezca como <strong>Conectado ahora</strong>.",
      bridgeFetchDevicesErrTitle: "No se pudieron cargar los dispositivos",
      playerResumePrompt: "¿Continuar desde {time}?",
      playerResumeBtn: "Continuar",
      playerDismiss: "Cerrar",
      playerResumedAt: "Reanudado en {time}",
      playerUpNext: "A continuación",
      playerPlayingIn: "Reproduciendo en {sec}s...",
      playerPlayNow: "Reproducir ahora",
      playerCancel: "Cancelar",
      playerSkipIntro: "Saltar intro",
      playerSkipOutro: "Saltar cierre",
      playerStartingStream: "Iniciando reproducción...",
      playerConnectingPeers: "Conectando con pares",
      playerSwitchingFile: "Cambiando archivo...",
      playerPreparingStream: "Preparando transmisión",
      playerCouldNotOpen: "No se pudo abrir el vídeo",
      playerClose: "Cerrar",
      playerCloseTitle: "Cerrar reproductor (Esc)",
      playerPlayPauseTitle: "Reproducir / Pausar (Espacio)",
      playerNextEpTitle: "Siguiente episodio",
      playerMuteTitle: "Silenciar (M)",
      playerMuted: "Silenciado",
      playerUnmuted: "Con sonido",
      playerFiles: "Archivos",
      playerFilesTitle: "Archivos / Episodios",
      playerAudio: "Audio",
      playerAudioTitle: "Pista de audio y sincronización",
      playerSubtitles: "Subtítulos",
      playerSubtitlesTitle: "Subtítulos y sincronización (G / H)",
      playerSpeedTitle: "Velocidad de reproducción",
      playerFullscreenTitle: "Pantalla completa (F)",
      playerSubtitleLoaded: "Subtítulo cargado",
    },
    de: {
      discover: "ENTDECKEN",
      library: "Bibliothek",
      home: "Startseite",
      search: "Suche",
      movies: "Filme",
      tv: "Serien",
      anime: "Anime",
      mylist: "Meine Liste",
      downloads: "Downloads",
      settings: "Einstellungen",
      trending: "TREND",
      inspect: "Ansehen",
      addToList: "+ Zur Liste",
      inMyList: "✓ Auf Meiner Liste",
      addToListMenu: "Zur Liste hinzufügen",
      inMyListMenu: "Auf Meiner Liste",
      watched: "Gesehen",
      popularMovies: "Beliebte Filme",
      popularTv: "Beliebte Serien",
      filter: "Filter",
      sort: "Sortieren",
      loadMore: "Mehr Laden",
      searchPlaceholder: "Filme, Serien, Anime suchen...",
      sources: "Quellen",
      trailer: "Trailer",
      cast: "Besetzung",
      photos: "Fotos",
      back: "← Zurück",
      settingsGeneral: "Allgemein",
      settingsNotifications: "Benachrichtigungen",
      settingsRefresh: "Aktualisieren",
      settingsCatGeneral: "Allgemein",
      settingsCatGeneralDesc: "Sprache, Startseite, Benachrichtigungen & Systemtray.",
      settingsCatAppearance: "Oberfläche & Start",
      settingsCatSystem: "System & Verhalten",
      settingsCatPlayback: "Wiedergabe & Apps",
      settingsCatPlaybackDesc: "Videoplayer-Einstellungen und Discord Rich Presence.",
      settingsCatDownloads: "Downloads & Torrent",
      settingsCatDownloadsDesc: "Download-Ordner, Warteschlange, Limits & Netzwerk.",
      settingsCatBridge: "Mobile Bridge",
      settingsCatBridgeDesc: "Cinesoft Mobile über WLAN koppeln und Dateien senden.",
      settingsCatUpdates: "Updates & Info",
      settingsCatUpdatesDesc: "Nach neuen Cinesoft-Versionen suchen und Version prüfen.",
      languageTitle: "Sprache",
      languageDesc: "Wähle die Anzeigesprache der Oberfläche.",
      defaultPageTitle: "Startseite",
      defaultPageDesc: "Wähle aus, welche Seite beim Start geöffnet wird.",
      notificationsTitle: "Benachrichtigungen Aktivieren",
      notificationsDesc: "Hinweise beim Hinzufügen oder Entfernen anzeigen.",
      closeToTrayTitle: "In den Systemtray minimieren",
      closeToTrayDesc: "Cinesoft beim Schließen des Fensters im Systemtray weiterlaufen lassen.",
      builtinPlayerTitle: "Integrierter Videoplayer",
      builtinPlayerDesc: "Bibliotheksvideos direkt in Cinesoft statt im Systemplayer abspielen.",
      trayDownloadsContinue: "Downloads laufen im Hintergrund weiter",
      quitConfirmTitle: "Cinesoft beenden?",
      quitConfirmDesc: "Aktive Downloads laufen noch. Trotzdem beenden?",
      quitConfirmBtn: "Beenden",
      updatesTitle: "Updates",
      updatesCurrentVersion: "Aktuelle Version: v{version}",
      checkForUpdatesBtn: "Nach Updates suchen",
      updateChecking: "Suche nach Updates...",
      updateUpToDate: "Cinesoft ist auf dem neuesten Stand (v{version})",
      updateAvailableTitle: "Update verfügbar",
      updateAvailableDesc: "Version v{version} ist verfügbar.",
      updateAvailableModalDesc: "Cinesoft v{version} kann installiert werden (aktuell: v{current}). Die App wird nach der Installation automatisch neu gestartet.",
      updateInstallBtn: "Herunterladen & Installieren",
      updateInstalling: "Wird heruntergeladen & installiert...",
      updateError: "Update-Prüfung fehlgeschlagen: {error}",
      searchEmptyTitle: "Finde etwas zum Anschauen",
      searchEmptyDesc: "Gib oben einen Film-, Serien- oder Anime-Titel ein.",
      searchNoMatchesTitle: "Keine Treffer",
      searchNoMatchesDesc: 'Keine Titel für "{q}" gefunden.',
      searchFailedTitle: "Suche fehlgeschlagen",
      searchingFor: 'Suche nach "{q}"...',
      noOverview: "Keine Beschreibung verfügbar.",
      tvSeriesLabel: "Serie",
      movieLabel: "Film",
      seasonLabel: "Staffel",
      episodeLabel: "Folge",
      epsShort: "Folgen",
      minShort: "Min.",
      noTitlesFound: "Keine Titel gefunden",
      tryDifferentFilter: "Versuche einen anderen Kategoriefilter.",
      addedToListToast: '"{title}" zur Liste hinzugefügt',
      removedFromListToast: '"{title}" von der Liste entfernt',
      markedWatchedToast: '"{title}" als gesehen markiert',
      removedWatchedToast: '"{title}" aus Gesehen entfernt',
      sourcesFilterPlaceholder: "Nach Release-Name filtern...",
      allQualities: "Alle Qualitäten",
      hideCamLabel: "CAM / TS / SCR ausblenden",
      seasonPacksLabel: "Staffel-Packs",
      noMatchingSourcesTitle: "Keine passenden Quellen",
      noMatchingSourcesDesc: "Passe Qualität, Suche oder Filter an.",
      noImdbTitle: "Keine IMDb-ID verfügbar",
      noImdbDesc: "Torrentio benötigt eine IMDb-ID, um Quellen für diesen Titel zu suchen.",
      noSourcesTitle: "Keine Quellen gefunden",
      noSourcesDesc: "Torrentio hat für diese Auswahl keine Streams geliefert.",
      couldNotLoadSources: "Quellen konnten nicht geladen werden",
      seedersLabel: "Seeder",
      packBadge: "Pack",
      srcColQuality: "Qualität",
      srcColRelease: "Release",
      srcColSize: "Größe",
      srcTotalLabel: "Gesamt",
      srcColSeeders: "Seeder",
      srcColProvider: "Anbieter",
      srcColActions: "Aktionen",
      listEmptyTitle: "Deine Liste ist leer",
      listEmptyDesc: 'Klicke auf + bei einem Poster oder auf "+ Zur Liste", um Titel zu speichern.',
      sortPopular: "Am Beliebtesten",
      sortTopRated: "Bestbewertet",
      sortNewest: "Neueste Zuerst",
      sortOldest: "Älteste Zuerst",
      sortMostVoted: "Meiste Bewertungen",
      srcSortSeedersDesc: "Sortieren: Seeder (Hoch → Niedrig)",
      srcSortSeedersAsc: "Sortieren: Seeder (Niedrig → Hoch)",
      srcSortSizeDesc: "Sortieren: Größe (Groß → Klein)",
      srcSortSizeAsc: "Sortieren: Größe (Klein → Groß)",
      dlEmptyTitle: "Noch keine Downloads",
      dlEmptyDesc: "Öffne einen Film, eine Serie oder einen Anime, klicke auf Quellen und wähle ein Release.",
      dlFolder: "Download-Ordner",
      dlChangeFolder: "Ändern",
      dlSave: "Speichern",
      dlCancel: "Abbrechen",
      dlDownload: "Herunterladen",
      streamBtn: "Stream",
      dlStartDownload: "Download starten",
      dlStarting: "Wird gestartet...",
      dlInspecting: "Torrent-Metadaten werden geladen...",
      dlSelectFiles: "Dateien auswählen",
      dlSelectAll: "Alle auswählen",
      dlDeselectAll: "Auswahl aufheben",
      dlTotalSize: "Gesamtgröße",
      dlSelectedSize: "Ausgewählt",
      dlFilesCount: "Dateien",
      dlAlreadyAdded: "Bereits in Downloads",
      dlStartedToast: "Download gestartet",
      dlAlreadyAddedToast: "Torrent ist bereits in Downloads",
      dlViewDownloads: "Downloads anzeigen",
      dlPause: "Pausieren",
      dlResume: "Fortsetzen",
      dlOpenFolder: "Ordner öffnen",
      dlRemove: "Entfernen",
      dlRemoveTitle: "Download entfernen",
      dlRemoveConfirm: "Diesen Torrent aus der Download-Liste entfernen?",
      dlDeleteFilesLabel: "Dateien auch von der Festplatte löschen",
      dlStatusInitializing: "Initialisierung",
      dlStatusDownloading: "Wird geladen",
      dlStatusPaused: "Pausiert",
      dlStatusCompleted: "Abgeschlossen",
      dlStatusError: "Fehler",
      dlPeers: "Peers",
      dlEta: "Restzeit",
      dlSettingsTitle: "Download-Ordner",
      dlSettingsDesc: "Standardordner für neue Torrent-Downloads.",
      dlTorrentSettings: "Torrent-Einstellungen",
      dlOpen: "Öffnen",
      dlStatusQueued: "Warteschlange",
      dlQueuedToast: "Zur Warteschlange hinzugefügt",
      dlMoveUp: "Nach oben",
      dlMoveDown: "Nach unten",
      dlDragReorder: "Zum Sortieren ziehen",
      dlPauseAll: "Alle pausieren",
      dlResumeAll: "Alle fortsetzen",
      dlAddTorrent: "Torrent hinzufügen",
      dlAddModalTitle: "Torrent hinzufügen",
      dlAddSubtitle: "Füge einen Magnet-Link ein oder öffne eine lokale .torrent-Datei",
      dlAddPaste: "Einfügen",
      dlAddMagnetLabel: "Magnet-Link oder InfoHash",
      dlAddMagnetPlaceholder: "magnet:?xt=urn:btih:... oder 40-stelliger InfoHash",
      dlAddMagnetBtn: "Weiter",
      dlAddOr: "oder",
      dlAddFileLabel: "Torrent-Datei (.torrent)",
      dlAddFileDesc: "Wähle eine .torrent-Datei von deinem Computer.",
      dlAddFileBtn: ".torrent-Datei wählen",
      dlAddInvalidInput: "Bitte einen gültigen Magnet-Link oder 40-stelligen InfoHash einfügen.",
      tsAdvancedSettings: "Erweiterte Einstellungen",
      tsSectionHeader: "Torrent",
      tsRestartBanner: "Starte Cinesoft neu, um Netzwerk-/Startänderungen anzuwenden.",
      tsRestartBadge: "Neustart erforderlich",
      tsLiveBadge: "Live",
      tsGroupStorage: "Speicher & Ablauf",
      tsGroupQueue: "Warteschlange & Seeding",
      tsGroupSpeed: "Geschwindigkeitslimits",
      tsGroupNetwork: "Netzwerk, Suche & Tracker",
      tsSkipJunkTitle: "Müll-Dateien automatisch überspringen",
      tsSkipJunkDesc: ".txt, .nfo, Bilder, ausführbare Dateien und Sample-Videos abwählen.",
      tsConfirmSingleTitle: "Einzeldatei-Downloads bestätigen",
      tsConfirmSingleDesc: "Echte Dateigröße und Zielordner vor dem Start anzeigen.",
      tsOpenOnAddTitle: "Downloads nach Start öffnen",
      tsOpenOnAddDesc: "Nach dem Starten automatisch zur Downloads-Ansicht wechseln.",
      tsMaxActiveTitle: "Max. aktive Downloads",
      tsMaxActiveDesc: "Weitere Downloads warten in der Warteschlange.",
      tsUnlimited: "Unbegrenzt",
      tsAutoPauseTitle: "Bei Fertigstellung pausieren",
      tsAutoPauseDesc: "Bei 100 % einmalig pausieren, um Seeding im Hintergrund zu stoppen.",
      tsCleanUnselectedTitle: "Nicht ausgewählte Platzhalter nach Abschluss löschen",
      tsCleanUnselectedDesc: "Löscht nicht ausgewählte Dateien und leere Unterordner nach Abschluss und Pause. Bei späterer Auswahl werden sie neu erstellt.",
      dlFilesBtn: "Dateien",
      dlEditFilesTitle: "Dateien bearbeiten",
      dlSaveSelection: "Auswahl speichern",
      dlSavingSelection: "Wird gespeichert...",
      dlUncheckNote: "Abwählen stoppt den Download; vorhandene Dateien auf der Festplatte werden nicht gelöscht.",
      dlCheckingFilesHint: "Dateien werden geprüft, bitte kurz warten",
      dlFilesUpdatedToast: "Dateiauswahl aktualisiert",
      tsDownLimitTitle: "Download-Limit (KB/s)",
      tsDownLimitDesc: "Gilt sofort. Leer oder 0 für unbegrenzt.",
      tsUpLimitTitle: "Upload-Limit (KB/s)",
      tsUpLimitDesc: "Gilt sofort. Leer oder 0 für unbegrenzt.",
      tsDhtTitle: "DHT aktivieren",
      tsDhtDesc: "Peers unabhängig von Trackern finden.",
      tsTrackersTitle: "Tracker aktivieren",
      tsTrackersDesc: "Bei HTTP/UDP-Trackern in Magnet-Links anmelden.",
      tsLsdTitle: "Lokale Suche (LSD) aktivieren",
      tsLsdDesc: "Peers im lokalen Netzwerk finden.",
      tsListenerTitle: "Eingehenden Listener aktivieren",
      tsListenerDesc: "Eingehende Peer-Verbindungen auf einem TCP-Port annehmen.",
      tsListenPortTitle: "Listen-Port",
      tsListenPortDesc: "Port 0–65535 (0 wählt einen zufälligen Port).",
      tsUpnpTitle: "UPnP-Portweiterleitung",
      tsUpnpDesc: "Automatisch Portweiterleitung am Router anfordern, wenn Listener aktiv ist.",
      tsTcpTitle: "Ausgehendes TCP aktivieren",
      tsTcpDesc: "Über TCP verbinden (erforderlich ohne SOCKS5-Proxy).",
      tsProxyTitle: "SOCKS5-Proxy-URL",
      tsProxyDesc: "Optionaler socks5://- oder socks5h://-Proxy (z. B. socks5://127.0.0.1:1080).",
      tsExtraTrackersTitle: "Zusätzliche Tracker",
      tsExtraTrackersDesc: "Eine URL pro Zeile (udp://, http://, https://). Wird neuen Magnets hinzugefügt.",
      tsApplyChanges: "Torrent-Einstellungen speichern",
      tsSavedToast: "Torrent-Einstellungen gespeichert",
      tsResetBtn: "Torrent-Einstellungen zurücksetzen",
      tsResetTitle: "Torrent-Einstellungen zurücksetzen",
      tsResetConfirm: "Alle Torrent-Einstellungen auf Standard zurücksetzen? Aktive Downloads und Dateien bleiben erhalten.",
      tsResetToast: "Torrent-Einstellungen zurückgesetzt",
      libEmptyTitle: "Deine Bibliothek ist leer",
      libEmptyDesc: "Abgeschlossene Downloads auf der Festplatte erscheinen hier automatisch.",
      libWatchedCount: "{w} / {t} gesehen",
      libOpenFile: "Öffnen",
      libEpShort: "Folge",
      libEpisodesCount: "{n} Folgen",
      libMovieFile: "Videodatei",
      libMarkWatched: "Gesehen",
      libSubtitles: "Untertitel",
      libSubTitle: "Untertitel",
      libSubLoading: "Suche synchronisierte Untertitel...",
      libSubLanguage: "Sprache",
      libSubNoResults: "Keine Untertitel gefunden",
      libSubNoResultsDesc: "Für dieses Video wurden keine Untertitel auf OpenSubtitles gefunden.",
      libSubNoLangResults: "Keine Untertitel in dieser Sprache verfügbar.",
      libSubHashActive: "Hash-Sync",
      libSubMatchHash: "Hash-Treffer · Exakt",
      libSubMatchBest: "Beste Übereinstimmung · Gleiche Quelle",
      libSubMatchMismatch: "Andere Quelle",
      libSubMatchAlt: "Alternative #{n}",
      libSubSavedLocal: "Neben dem Video gespeichert:",
      libSubDownloadBtn: "Herunterladen",
      libSubDownloading: "Lädt...",
      libSubDownloadedBtn: "Gespeichert",
      libSubSavedToast: "Untertitel gespeichert: {file}",
      libSubSyncHint: "Untertitel werden automatisch wie das Video benannt. Bei Zeitversatz die nächste Alternative testen.",
      continueWatching: "Weiterschauen",
      cwTimeLeft: "Noch {m} Min.",
      cwRemove: "Aus Weiterschauen entfernen",
      cwLocalBadge: "Lokal",
      cwStreamBadge: "Stream",
      discordRpcTitle: "Discord Rich Presence",
      discordRpcDesc: "Zeige in deinem Discord-Profil an, was du gerade schaust.",
      directorLabel: "Regie",
      collectionTitle: "Filmreihe",
      collectionMoviesCount: "{n} Filme",
      recommendedTitles: "Ähnliche Titel",
      personKnownFor: "Bekannt für",
      personBorn: "Geboren",
      personBio: "Biografie",
      personFilmography: "Filmografie",
      personNoBio: "Keine Biografie verfügbar.",
      personLoading: "Filmografie wird geladen...",
      bridgeServerTitle: "Mobile-Bridge-Server",
      bridgeServerDesc: "Ermöglicht Cinesoft Mobile im selben WLAN den Zugriff auf deine Bibliothek und Dateiübertragungen.",
      bridgeAddrTitle: "Verbindungsadresse ({name})",
      bridgeAddrDesc: "Cinesoft Mobile findet diesen PC automatisch im selben Netzwerk, oder du gibst sie manuell ein.",
      bridgeShowAddr: "Adresse anzeigen",
      bridgeHideAddr: "Adresse ausblenden",
      bridgePinTitle: "Kopplungs-PIN",
      bridgePinStats: "Gekoppelte Geräte: {devices} • Ausstehend: {pushes}",
      bridgePairingClosedSuffix: " • Kopplung geschlossen",
      bridgePairingCountdown: "Läuft ab in: {time}",
      bridgePairingClosedPill: "Geschlossen",
      bridgeServerClosedPill: "Bridge aus",
      bridgeNewPinBtn: "Neue PIN",
      bridgeStartPairingBtn: "Kopplung starten (3 Min.)",
      bridgeClearDevicesBtn: "Geräte entfernen",
      bridgeDevicesClearedToast: "Gekoppelte Geräte entfernt",
      bridgePinRegeneratedToast: "Neue Kopplungs-PIN erstellt",
      bridgeSendTitle: "An Gerät senden",
      bridgeSendFileCount: "{count} Datei(en)",
      bridgeSendChecking: "Verbundene Geräte werden geprüft...",
      bridgeSendSentToast: 'Gesendet an "{device}": {title}',
      bridgeSendQueuedToast: 'In Warteschlange für "{device}": {title}',
      bridgeSendOffTitle: "Mobile Bridge ist aus",
      bridgeSendOffDesc: "Starte zuerst den Mobile-Bridge-Server, um Dateien zu senden.",
      bridgeSendStartBtn: "Bridge starten",
      bridgeSendNoDevicesTitle: "Keine gekoppelten Geräte",
      bridgeSendNoDevicesActiveDesc: "Öffne Cinesoft Mobile auf deinem Handy und kopple mit der temporären PIN unten.",
      bridgeSendNoDevicesClosedDesc: "Erstelle eine 3-Minuten-PIN, um ein neues Gerät zu verbinden.",
      bridgeSendCreatePinBtn: "Kopplungs-PIN erstellen (3 Min.)",
      bridgeDeviceOnline: "Jetzt verbunden",
      bridgeDeviceOffline: "Offline (Warteschlange)",
      bridgeSendAction: "Senden",
      bridgeNoOnlineHint: "Derzeit kein aktives Gerät. Öffne Cinesoft Mobile, dann erscheint es als <strong>Jetzt verbunden</strong>.",
      bridgeFetchDevicesErrTitle: "Geräte konnten nicht geladen werden",
      playerResumePrompt: "Ab {time} fortsetzen?",
      playerResumeBtn: "Fortsetzen",
      playerDismiss: "Schließen",
      playerResumedAt: "Fortgesetzt bei {time}",
      playerUpNext: "Als Nächstes",
      playerPlayingIn: "Startet in {sec}s...",
      playerPlayNow: "Jetzt abspielen",
      playerCancel: "Abbrechen",
      playerSkipIntro: "Intro überspringen",
      playerSkipOutro: "Outro überspringen",
      playerStartingStream: "Stream wird gestartet...",
      playerConnectingPeers: "Verbinde mit Peers",
      playerSwitchingFile: "Datei wird gewechselt...",
      playerPreparingStream: "Stream wird vorbereitet",
      playerCouldNotOpen: "Video konnte nicht geöffnet werden",
      playerClose: "Schließen",
      playerCloseTitle: "Player schließen (Esc)",
      playerPlayPauseTitle: "Wiedergabe / Pause (Leertaste)",
      playerNextEpTitle: "Nächste Folge",
      playerMuteTitle: "Stummschalten (M)",
      playerMuted: "Stumm",
      playerUnmuted: "Ton an",
      playerFiles: "Dateien",
      playerFilesTitle: "Dateien / Folgen",
      playerAudio: "Audio",
      playerAudioTitle: "Audiospur & Sync",
      playerSubtitles: "Untertitel",
      playerSubtitlesTitle: "Untertitel & Sync (G / H)",
      playerSpeedTitle: "Geschwindigkeit",
      playerFullscreenTitle: "Vollbild (F)",
      playerSubtitleLoaded: "Untertitel geladen",
    },
    fr: {
      discover: "DÉCOUVRIR",
      library: "Bibliothèque",
      home: "Accueil",
      search: "Recherche",
      movies: "Films",
      tv: "Séries",
      anime: "Anime",
      mylist: "Ma Liste",
      downloads: "Téléchargements",
      settings: "Paramètres",
      trending: "TENDANCE",
      inspect: "Explorer",
      addToList: "+ Ajouter à la Liste",
      inMyList: "✓ Dans Ma Liste",
      addToListMenu: "Ajouter à la Liste",
      inMyListMenu: "Dans Ma Liste",
      watched: "Vu",
      popularMovies: "Films Populaires",
      popularTv: "Séries Populaires",
      filter: "Filtre",
      sort: "Trier",
      loadMore: "Charger Plus",
      searchPlaceholder: "Rechercher des films, séries, anime...",
      sources: "Sources",
      trailer: "Bande-annonce",
      cast: "Distribution",
      photos: "Photos",
      back: "← Retour",
      settingsGeneral: "Général",
      settingsNotifications: "Notifications",
      settingsRefresh: "Actualiser",
      settingsCatGeneral: "Général",
      settingsCatGeneralDesc: "Langue, page d'accueil, notifications et zone système.",
      settingsCatAppearance: "Interface et Démarrage",
      settingsCatSystem: "Système et Comportement",
      settingsCatPlayback: "Lecture et Apps",
      settingsCatPlaybackDesc: "Préférences du lecteur vidéo et Discord Rich Presence.",
      settingsCatDownloads: "Téléchargements",
      settingsCatDownloadsDesc: "Dossier, file d'attente, limites de vitesse et réseau.",
      settingsCatBridge: "Pont Mobile",
      settingsCatBridgeDesc: "Associez Cinesoft Mobile en Wi-Fi pour transférer vos fichiers.",
      settingsCatUpdates: "Mises à jour",
      settingsCatUpdatesDesc: "Vérifiez les nouvelles versions de Cinesoft.",
      languageTitle: "Langue",
      languageDesc: "Choisissez la langue d'affichage de l'interface.",
      defaultPageTitle: "Page par Défaut",
      defaultPageDesc: "Choisissez la page ouverte au lancement de Cinesoft.",
      notificationsTitle: "Activer les Notifications",
      notificationsDesc: "Afficher les notifications lors de l'ajout ou du retrait.",
      closeToTrayTitle: "Réduire dans la Zone de Notification",
      closeToTrayDesc: "Garder Cinesoft actif dans la zone de notification à la fermeture de la fenêtre.",
      builtinPlayerTitle: "Lecteur vidéo intégré",
      builtinPlayerDesc: "Lire les vidéos de la bibliothèque dans Cinesoft au lieu du lecteur système.",
      trayDownloadsContinue: "Les téléchargements continuent en arrière-plan",
      quitConfirmTitle: "Quitter Cinesoft ?",
      quitConfirmDesc: "Des téléchargements sont en cours. Quitter quand même ?",
      quitConfirmBtn: "Quitter",
      updatesTitle: "Mises à jour",
      updatesCurrentVersion: "Version actuelle : v{version}",
      checkForUpdatesBtn: "Vérifier les mises à jour",
      updateChecking: "Recherche de mises à jour...",
      updateUpToDate: "Cinesoft est à jour (v{version})",
      updateAvailableTitle: "Mise à jour disponible",
      updateAvailableDesc: "La version v{version} est disponible.",
      updateAvailableModalDesc: "Cinesoft v{version} est prêt à être installé (actuelle : v{current}). L'application redémarrera automatiquement après l'installation.",
      updateInstallBtn: "Télécharger et Installer",
      updateInstalling: "Téléchargement et installation...",
      updateError: "Échec de la vérification : {error}",
      searchEmptyTitle: "Trouvez quelque chose à regarder",
      searchEmptyDesc: "Saisissez un titre de film, série ou anime ci-dessus.",
      searchNoMatchesTitle: "Aucun résultat",
      searchNoMatchesDesc: 'Aucun titre ne correspond à "{q}".',
      searchFailedTitle: "Échec de la recherche",
      searchingFor: 'Recherche de "{q}"...',
      noOverview: "Aucun synopsis disponible.",
      tvSeriesLabel: "Série",
      movieLabel: "Film",
      seasonLabel: "Saison",
      episodeLabel: "Épisode",
      epsShort: "ép.",
      minShort: "min",
      noTitlesFound: "Aucun titre trouvé",
      tryDifferentFilter: "Essayez un autre filtre de catégorie.",
      addedToListToast: '"{title}" ajouté à Ma Liste',
      removedFromListToast: '"{title}" retiré de Ma Liste',
      markedWatchedToast: '"{title}" marqué comme vu',
      removedWatchedToast: '"{title}" retiré des vus',
      sourcesFilterPlaceholder: "Filtrer par nom de release...",
      allQualities: "Toutes les Qualités",
      hideCamLabel: "Masquer CAM / TS / SCR",
      seasonPacksLabel: "Packs Saison",
      noMatchingSourcesTitle: "Aucune source correspondante",
      noMatchingSourcesDesc: "Essayez d'ajuster la qualité, la recherche ou les filtres.",
      noImdbTitle: "Aucun ID IMDb disponible",
      noImdbDesc: "Torrentio nécessite un ID IMDb pour rechercher des sources.",
      noSourcesTitle: "Aucune source trouvée",
      noSourcesDesc: "Torrentio n'a renvoyé aucun flux pour cette sélection.",
      couldNotLoadSources: "Impossible de charger les sources",
      seedersLabel: "seeders",
      packBadge: "Pack",
      srcColQuality: "Qualité",
      srcColRelease: "Release",
      srcColSize: "Taille",
      srcTotalLabel: "Total",
      srcColSeeders: "Seeders",
      srcColProvider: "Source",
      srcColActions: "Actions",
      listEmptyTitle: "Votre liste est vide",
      listEmptyDesc: 'Cliquez sur + sur une affiche ou sur "+ Ajouter à la Liste" pour enregistrer des titres.',
      sortPopular: "Les Plus Populaires",
      sortTopRated: "Mieux Notés",
      sortNewest: "Plus Récents",
      sortOldest: "Plus Anciens",
      sortMostVoted: "Plus Votés",
      srcSortSeedersDesc: "Trier : Seeders (Haut → Bas)",
      srcSortSeedersAsc: "Trier : Seeders (Bas → Haut)",
      srcSortSizeDesc: "Trier : Taille (Grand → Petit)",
      srcSortSizeAsc: "Trier : Taille (Petit → Grand)",
      dlEmptyTitle: "Aucun téléchargement",
      dlEmptyDesc: "Ouvrez un film, une série ou un anime, cliquez sur Sources et choisissez un fichier.",
      dlFolder: "Dossier de téléchargement",
      dlChangeFolder: "Modifier",
      dlSave: "Enregistrer",
      dlCancel: "Annuler",
      dlDownload: "Télécharger",
      streamBtn: "Stream",
      dlStartDownload: "Lancer le téléchargement",
      dlStarting: "Démarrage...",
      dlInspecting: "Récupération des métadonnées...",
      dlSelectFiles: "Sélectionner les fichiers",
      dlSelectAll: "Tout sélectionner",
      dlDeselectAll: "Tout désélectionner",
      dlTotalSize: "Taille totale",
      dlSelectedSize: "Sélectionné",
      dlFilesCount: "fichiers",
      dlAlreadyAdded: "Déjà dans Téléchargements",
      dlStartedToast: "Téléchargement lancé",
      dlAlreadyAddedToast: "Ce torrent est déjà dans Téléchargements",
      dlViewDownloads: "Voir les téléchargements",
      dlPause: "Pause",
      dlResume: "Reprendre",
      dlOpenFolder: "Ouvrir le dossier",
      dlRemove: "Supprimer",
      dlRemoveTitle: "Supprimer le téléchargement",
      dlRemoveConfirm: "Retirer ce torrent de votre liste de téléchargements ?",
      dlDeleteFilesLabel: "Supprimer aussi les fichiers du disque",
      dlStatusInitializing: "Initialisation",
      dlStatusDownloading: "Téléchargement",
      dlStatusPaused: "En pause",
      dlStatusCompleted: "Terminé",
      dlStatusError: "Erreur",
      dlPeers: "pairs",
      dlEta: "ETA",
      dlSettingsTitle: "Dossier de téléchargement",
      dlSettingsDesc: "Dossier par défaut où sont enregistrés les nouveaux téléchargements.",
      dlTorrentSettings: "Paramètres Torrent",
      dlOpen: "Ouvrir",
      dlStatusQueued: "En file d'attente",
      dlQueuedToast: "Ajouté à la file",
      dlMoveUp: "Monter",
      dlMoveDown: "Descendre",
      dlDragReorder: "Glisser pour réorganiser",
      dlPauseAll: "Tout mettre en pause",
      dlResumeAll: "Tout reprendre",
      dlAddTorrent: "Ajouter un Torrent",
      dlAddModalTitle: "Ajouter un Torrent",
      dlAddSubtitle: "Collez un lien magnet ou ouvrez un fichier .torrent local",
      dlAddPaste: "Coller",
      dlAddMagnetLabel: "Lien Magnet ou InfoHash",
      dlAddMagnetPlaceholder: "magnet:?xt=urn:btih:... ou infoHash de 40 caractères",
      dlAddMagnetBtn: "Continuer",
      dlAddOr: "ou",
      dlAddFileLabel: "Fichier Torrent (.torrent)",
      dlAddFileDesc: "Sélectionnez un fichier .torrent sur votre ordinateur.",
      dlAddFileBtn: "Choisir un fichier .torrent",
      dlAddInvalidInput: "Veuillez coller un lien magnet valide ou un infoHash de 40 caractères.",
      tsAdvancedSettings: "Paramètres Avancés",
      tsSectionHeader: "Torrent",
      tsRestartBanner: "Redémarrez Cinesoft pour appliquer les changements réseau/démarrage.",
      tsRestartBadge: "Redémarrage requis",
      tsLiveBadge: "Direct",
      tsGroupStorage: "Stockage et Flux",
      tsGroupQueue: "File d'attente et Partage",
      tsGroupSpeed: "Limites de Vitesse",
      tsGroupNetwork: "Réseau, Découverte et Trackers",
      tsSkipJunkTitle: "Ignorer les fichiers inutiles",
      tsSkipJunkDesc: "Décocher automatiquement .txt, .nfo, images, exécutables et vidéos sample.",
      tsConfirmSingleTitle: "Confirmer les fichiers uniques",
      tsConfirmSingleDesc: "Afficher la taille réelle et la destination avant de lancer un torrent unique.",
      tsOpenOnAddTitle: "Ouvrir Téléchargements à l'ajout",
      tsOpenOnAddDesc: "Basculer automatiquement vers Téléchargements après le lancement.",
      tsMaxActiveTitle: "Téléchargements actifs max",
      tsMaxActiveDesc: "Les téléchargements supplémentaires patientent en file d'attente.",
      tsUnlimited: "Illimité",
      tsAutoPauseTitle: "Pause automatique à la fin",
      tsAutoPauseDesc: "Mettre en pause à 100 % pour stopper le partage en arrière-plan.",
      tsCleanUnselectedTitle: "Supprimer les fichiers non sélectionnés à la fin",
      tsCleanUnselectedDesc: "Supprime en toute sécurité les fichiers non sélectionnés et dossiers vides une fois terminé et en pause. Ils seront recréés si sélectionnés plus tard.",
      dlFilesBtn: "Fichiers",
      dlEditFilesTitle: "Modifier les fichiers",
      dlSaveSelection: "Enregistrer la sélection",
      dlSavingSelection: "Enregistrement...",
      dlUncheckNote: "Décocher arrête le téléchargement ; les fichiers existants sur le disque ne sont pas supprimés.",
      dlCheckingFilesHint: "Vérification des fichiers, réessayez dans un instant",
      dlFilesUpdatedToast: "Sélection de fichiers mise à jour",
      tsDownLimitTitle: "Limite de téléchargement (Ko/s)",
      tsDownLimitDesc: "Appliqué en direct. Vide ou 0 pour illimité.",
      tsUpLimitTitle: "Limite d'envoi (Ko/s)",
      tsUpLimitDesc: "Appliqué en direct. Vide ou 0 pour illimité.",
      tsDhtTitle: "Activer DHT",
      tsDhtDesc: "Découvrir des pairs sans dépendre uniquement des trackers.",
      tsTrackersTitle: "Activer les Trackers",
      tsTrackersDesc: "Annoncer aux trackers HTTP/UDP des liens magnet.",
      tsLsdTitle: "Découverte Locale (LSD)",
      tsLsdDesc: "Trouver des pairs sur votre réseau local.",
      tsListenerTitle: "Activer l'écoute entrante",
      tsListenerDesc: "Accepter les connexions entrantes sur un port TCP.",
      tsListenPortTitle: "Port d'écoute",
      tsListenPortDesc: "Port 0–65535 (0 choisit un port aléatoire).",
      tsUpnpTitle: "Redirection de port UPnP",
      tsUpnpDesc: "Demander automatiquement l'ouverture du port sur le routeur.",
      tsTcpTitle: "Activer TCP sortant",
      tsTcpDesc: "Se connecter aux pairs en TCP (requis sans proxy SOCKS5).",
      tsProxyTitle: "URL Proxy SOCKS5",
      tsProxyDesc: "Proxy optionnel socks5:// ou socks5h:// (ex. socks5://127.0.0.1:1080).",
      tsExtraTrackersTitle: "Trackers supplémentaires",
      tsExtraTrackersDesc: "Une URL par ligne (udp://, http://, https://). Ajoutés aux nouveaux magnets.",
      tsApplyChanges: "Enregistrer les paramètres Torrent",
      tsSavedToast: "Paramètres torrent enregistrés",
      tsResetBtn: "Réinitialiser les paramètres Torrent",
      tsResetTitle: "Réinitialiser les paramètres Torrent",
      tsResetConfirm: "Rétablir tous les paramètres torrent par défaut ? Les téléchargements et fichiers ne seront pas supprimés.",
      tsResetToast: "Paramètres torrent réinitialisés",
      libEmptyTitle: "Votre bibliothèque est vide",
      libEmptyDesc: "Les téléchargements terminés sur le disque apparaîtront ici automatiquement.",
      libWatchedCount: "{w} / {t} vus",
      libOpenFile: "Ouvrir",
      libEpShort: "Ép",
      libEpisodesCount: "{n} épisodes",
      libMovieFile: "Fichier vidéo",
      libMarkWatched: "Vu",
      libSubtitles: "Sous-titres",
      libSubTitle: "Sous-titres",
      libSubLoading: "Recherche de sous-titres synchronisés...",
      libSubLanguage: "Langue",
      libSubNoResults: "Aucun sous-titre trouvé",
      libSubNoResultsDesc: "Aucun sous-titre n'a été trouvé pour cette vidéo sur OpenSubtitles.",
      libSubNoLangResults: "Aucun sous-titre disponible dans cette langue.",
      libSubHashActive: "Synchro Hash",
      libSubMatchHash: "Match Hash · Exact",
      libSubMatchBest: "Meilleure correspondance · Même source",
      libSubMatchMismatch: "Source différente",
      libSubMatchAlt: "Alternative #{n}",
      libSubSavedLocal: "Enregistrés avec la vidéo :",
      libSubDownloadBtn: "Télécharger",
      libSubDownloading: "Téléchargement...",
      libSubDownloadedBtn: "Enregistré",
      libSubSavedToast: "Sous-titre enregistré : {file}",
      libSubSyncHint: "Le fichier est renommé automatiquement comme la vidéo. En cas de décalage, essayez l'alternative suivante.",
      continueWatching: "Reprendre la lecture",
      cwTimeLeft: "{m} min restantes",
      cwRemove: "Retirer de Reprendre la lecture",
      cwLocalBadge: "Local",
      cwStreamBadge: "Stream",
      discordRpcTitle: "Discord Rich Presence",
      discordRpcDesc: "Affiche ce que vous regardez sur votre profil Discord.",
      directorLabel: "Réalisateur",
      collectionTitle: "Collection",
      collectionMoviesCount: "{n} films",
      recommendedTitles: "Titres similaires",
      personKnownFor: "Connu pour",
      personBorn: "Naissance",
      personBio: "Biographie",
      personFilmography: "Filmographie",
      personNoBio: "Aucune biographie disponible.",
      personLoading: "Chargement de la filmographie...",
      bridgeServerTitle: "Serveur Pont Mobile",
      bridgeServerDesc: "Permet à Cinesoft Mobile sur le même Wi-Fi de parcourir votre bibliothèque et de recevoir des fichiers.",
      bridgeAddrTitle: "Adresse de connexion ({name})",
      bridgeAddrDesc: "Cinesoft Mobile détecte ce PC automatiquement sur le même réseau, ou vous pouvez la saisir manuellement.",
      bridgeShowAddr: "Afficher l'adresse",
      bridgeHideAddr: "Masquer l'adresse",
      bridgePinTitle: "Code PIN d'appairage",
      bridgePinStats: "Appareils appairés : {devices} • En attente : {pushes}",
      bridgePairingClosedSuffix: " • Appairage fermé",
      bridgePairingCountdown: "Expire dans : {time}",
      bridgePairingClosedPill: "Fermé",
      bridgeServerClosedPill: "Pont désactivé",
      bridgeNewPinBtn: "Nouveau PIN",
      bridgeStartPairingBtn: "Démarrer l'appairage (3 min)",
      bridgeClearDevicesBtn: "Effacer les appareils",
      bridgeDevicesClearedToast: "Appareils appairés effacés",
      bridgePinRegeneratedToast: "Nouveau code PIN créé",
      bridgeSendTitle: "Envoyer vers l'appareil",
      bridgeSendFileCount: "{count} fichier(s)",
      bridgeSendChecking: "Recherche d'appareils connectés...",
      bridgeSendSentToast: 'Envoyé à "{device}" : {title}',
      bridgeSendQueuedToast: 'Mis en file pour "{device}" : {title}',
      bridgeSendOffTitle: "Pont Mobile désactivé",
      bridgeSendOffDesc: "Démarrez d'abord le serveur Pont Mobile pour envoyer des fichiers.",
      bridgeSendStartBtn: "Démarrer le Pont",
      bridgeSendNoDevicesTitle: "Aucun appareil appairé",
      bridgeSendNoDevicesActiveDesc: "Ouvrez Cinesoft Mobile sur votre téléphone et appairez avec le PIN temporaire ci-dessous.",
      bridgeSendNoDevicesClosedDesc: "Générez un PIN de 3 minutes pour connecter un nouvel appareil.",
      bridgeSendCreatePinBtn: "Créer un PIN (3 min)",
      bridgeDeviceOnline: "Connecté",
      bridgeDeviceOffline: "Hors ligne (mis en file)",
      bridgeSendAction: "Envoyer",
      bridgeNoOnlineHint: "Aucun appareil actif détecté. Ouvrez Cinesoft Mobile pour qu'il apparaisse comme <strong>Connecté</strong>.",
      bridgeFetchDevicesErrTitle: "Impossible de charger les appareils",
      playerResumePrompt: "Reprendre à {time} ?",
      playerResumeBtn: "Reprendre",
      playerDismiss: "Fermer",
      playerResumedAt: "Repris à {time}",
      playerUpNext: "À suivre",
      playerPlayingIn: "Lecture dans {sec}s...",
      playerPlayNow: "Lire maintenant",
      playerCancel: "Annuler",
      playerSkipIntro: "Passer l'intro",
      playerSkipOutro: "Passer le générique",
      playerStartingStream: "Démarrage du flux...",
      playerConnectingPeers: "Connexion aux pairs",
      playerSwitchingFile: "Changement de fichier...",
      playerPreparingStream: "Préparation du flux",
      playerCouldNotOpen: "Impossible d'ouvrir la vidéo",
      playerClose: "Fermer",
      playerCloseTitle: "Fermer le lecteur (Échap)",
      playerPlayPauseTitle: "Lecture / Pause (Espace)",
      playerNextEpTitle: "Épisode suivant",
      playerMuteTitle: "Muet (M)",
      playerMuted: "Muet",
      playerUnmuted: "Son activé",
      playerFiles: "Fichiers",
      playerFilesTitle: "Fichiers / Épisodes",
      playerAudio: "Audio",
      playerAudioTitle: "Piste audio et synchro",
      playerSubtitles: "Sous-titres",
      playerSubtitlesTitle: "Sous-titres et synchro (G / H)",
      playerSpeedTitle: "Vitesse de lecture",
      playerFullscreenTitle: "Plein écran (F)",
      playerSubtitleLoaded: "Sous-titre chargé",
    },
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  }

  function t(key, params) {
    const lang = I18N[state.settings?.language] ? state.settings.language : "en";
    let str = I18N[lang][key] || I18N.en[key] || key;
    if (params && typeof params === "object") {
      str = str.replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
      );
    }
    return str;
  }

  window.CinesoftI18n = { t };

  function getTmdbLanguage() {
    return TMDB_LOCALE_MAP[state.settings?.language] || "en-US";
  }

  function invalidateLocalizedCache() {
    state.homeData = null;
    state.homeDataLang = null;
    ["movies", "tv"].forEach((key) => {
      const b = state.discover[key];
      b.page = 1;
      b.totalPages = 1;
      b.items = [];
      b.isLoading = false;
      b.language = null;
      b.requestId += 1;
    });
    state.searchResults = [];
    state.searchPage = 1;
    state.searchTotalPages = 1;
    state.searchIsLoading = false;
    state.searchLang = null;
    searchRequestId += 1;
  }

  function applyLanguageChange(newLang) {
    state.settings.language = newLang;
    saveSettings();
    applySidebarLanguage();
    invalidateLocalizedCache();

    if (state.currentView === "detail" && state.detail) {
      openDetail(normalizeType(state.detail.media_type), state.detail.id);
    } else if (state.currentView === "settings") {
      renderSettingsView();
    } else {
      navigateTo(state.currentView);
    }
  }

  function getSortOptions() {
    return [
      { label: t("sortPopular"), value: "popular" },
      { label: t("sortTopRated"), value: "top_rated" },
      { label: t("sortNewest"), value: "newest" },
      { label: t("sortOldest"), value: "oldest" },
      { label: t("sortMostVoted"), value: "most_voted" },
    ];
  }

  function applySidebarLanguage() {
    const map = {
      home: t("home"),
      movies: t("movies"),
      tv: t("tv"),
      anime: t("anime"),
      mylist: t("mylist"),
      library: t("library"),
      downloads: t("downloads"),
      settings: t("settings"),
    };
    document.querySelectorAll(".nav-item").forEach((btn) => {
      const key = btn.dataset.view;
      const span = btn.querySelector("span:not(.nav-badge)");
      if (span && map[key]) {
        span.textContent = map[key];
        btn.title = map[key];
        btn.setAttribute("aria-label", map[key]);
      }
    });
  }

  const MOVIE_GENRES = [
    { label: "All Categories", type: "all", value: "" },
    { label: "Zombie", type: "keyword", value: ZOMBIE_KEYWORD_ID },
    { label: "Action", type: "genre", value: 28 },
    { label: "Adventure", type: "genre", value: 12 },
    { label: "Animation", type: "genre", value: 16 },
    { label: "Comedy", type: "genre", value: 35 },
    { label: "Crime", type: "genre", value: 80 },
    { label: "Documentary", type: "genre", value: 99 },
    { label: "Drama", type: "genre", value: 18 },
    { label: "Fantasy", type: "genre", value: 14 },
    { label: "Horror", type: "genre", value: 27 },
    { label: "Mystery", type: "genre", value: 9648 },
    { label: "Romance", type: "genre", value: 10749 },
    { label: "Sci-Fi", type: "genre", value: 878 },
    { label: "Thriller", type: "genre", value: 53 },
    { label: "War", type: "genre", value: 10752 },
  ];

  const TV_GENRES = [
    { label: "All Categories", type: "all", value: "" },
    { label: "Zombie", type: "keyword", value: ZOMBIE_KEYWORD_ID },
    { label: "Action & Adventure", type: "genre", value: 10759 },
    { label: "Animation", type: "genre", value: 16 },
    { label: "Comedy", type: "genre", value: 35 },
    { label: "Crime", type: "genre", value: 80 },
    { label: "Documentary", type: "genre", value: 99 },
    { label: "Drama", type: "genre", value: 18 },
    { label: "Mystery", type: "genre", value: 9648 },
    { label: "Sci-Fi & Fantasy", type: "genre", value: 10765 },
    { label: "War & Politics", type: "genre", value: 10768 },
  ];

  const ANIME_GENRES = [
    { label: "All Anime", type: "all", value: "" },
    { label: "Zombie", type: "tag", value: "Zombie" },
    { label: "Action", type: "genre", value: "Action" },
    { label: "Adventure", type: "genre", value: "Adventure" },
    { label: "Comedy", type: "genre", value: "Comedy" },
    { label: "Drama", type: "genre", value: "Drama" },
    { label: "Fantasy", type: "genre", value: "Fantasy" },
    { label: "Horror", type: "genre", value: "Horror" },
    { label: "Mystery", type: "genre", value: "Mystery" },
    { label: "Psychological", type: "genre", value: "Psychological" },
    { label: "Romance", type: "genre", value: "Romance" },
    { label: "Sci-Fi", type: "genre", value: "Sci-Fi" },
    { label: "Slice of Life", type: "genre", value: "Slice of Life" },
    { label: "Sports", type: "genre", value: "Sports" },
    { label: "Supernatural", type: "genre", value: "Supernatural" },
    { label: "Thriller", type: "genre", value: "Thriller" },
  ];

  const state = {
    currentView: "home",
    previousView: "home",
    detailHistory: [],
    currentDetailRef: null,
    viewScrollPositions: {},
    homeData: null,
    homeDataLang: null,
    discover: {
      movies: { filter: "all:", sort: "popular", page: 1, totalPages: 1, items: [], isLoading: false, requestId: 0, language: null },
      tv: { filter: "all:", sort: "popular", page: 1, totalPages: 1, items: [], isLoading: false, requestId: 0, language: null },
      anime: { filter: "all:", sort: "popular", page: 1, totalPages: 1, items: [], isLoading: false, requestId: 0, language: null },
    },
    searchQuery: "",
    searchResults: [],
    searchPage: 1,
    searchTotalPages: 1,
    searchIsLoading: false,
    searchLang: null,
    searchOriginView: "home",
    myList: loadMyList(),
    watched: loadWatched(),
    libraryWatched: loadLibraryWatched(),
    settings: loadSettings(),
    detail: null,
  };

  const mainEl = document.getElementById("main-content");
  const toastEl = document.getElementById("toast");
  const myListCountEl = document.getElementById("mylist-count");
  const downloadsNavBtnEl = document.getElementById("nav-downloads-btn");
  const downloadsNavBadgeEl = document.getElementById("downloads-nav-badge");
  const downloadsNavProgressEl = document.getElementById("downloads-nav-progress");
  let toastTimer = null;
  let searchDebounce = null;
  let heroSlideTimer = null;
  let discoverObserver = null;
  let searchRequestId = 0;
  let detailRequestId = 0;
  let downloadsPollTimer = null;
  let sidebarDownloadsTimer = null;
  let downloadsRefreshInFlight = false;
  let downloadsDirCache = "";
  let torrentSettingsCache = null;
  let lastDownloadsItems = [];
  let pendingHighlightTorrentSettings = false;
  let isReordering = false;
  let bulkActionInFlight = false;
  const cardItemMap = new WeakMap();
  const animeSeasonsCache = new Map();
  const torrentTotalSizeCache = new Map();

  async function pickDownloadDir(onPicked) {
    try {
      const picked = await invoke("torrent_pick_download_dir");
      if (!picked) return null;
      downloadsDirCache = picked;
      if (torrentSettingsCache) {
        torrentSettingsCache.download_dir = picked;
      }
      showToast(`${t("dlFolder")}: ${picked}`);
      onPicked?.(picked);
      return picked;
    } catch (err) {
      showErrorToast(err);
      return null;
    }
  }

  function isJunkTorrentFile(path) {
    const lower = String(path || "").toLowerCase();
    const base = lower.split(/[\\/]/).pop() || lower;
    const extMatch = base.match(/\.([a-z0-9]+)$/);
    const ext = extMatch ? `.${extMatch[1]}` : "";
    const junkExts = new Set([
      ".txt", ".nfo", ".url", ".exe", ".bat",
      ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".lnk", ".sfv",
    ]);
    if (junkExts.has(ext)) return true;
    if (/(^|[\\/._\-\s])sample([\\/._\-\s.]|$)/i.test(lower)) return true;
    return false;
  }

  function stopDownloadsPolling() {
    if (downloadsPollTimer) {
      clearTimeout(downloadsPollTimer);
      downloadsPollTimer = null;
    }
  }

  function updateDownloadsNavBadge(items) {
    if (!downloadsNavBadgeEl) return;
    const list = Array.isArray(items) ? items : [];
    const active = list.filter(
      (it) => it.state === "downloading" || it.state === "initializing"
    );

    if (active.length === 0) {
      downloadsNavBadgeEl.hidden = true;
      downloadsNavBadgeEl.innerHTML = "";
      if (downloadsNavProgressEl) {
        downloadsNavProgressEl.classList.remove("is-active");
        downloadsNavProgressEl.style.width = "0%";
      }
      if (downloadsNavBtnEl) {
        downloadsNavBtnEl.title = t("downloads");
      }
      return;
    }

    const current = active.find((it) => it.state === "downloading") || active[0];
    const pct =
      current.total_bytes > 0
        ? Math.min(100, Math.round((current.progress_bytes / current.total_bytes) * 100))
        : 0;

    downloadsNavBadgeEl.hidden = false;
    downloadsNavBadgeEl.innerHTML = `<span class="nav-dl-count">${active.length}</span><span class="nav-dl-sep">·</span><span class="nav-dl-pct">${pct}%</span>`;

    if (downloadsNavProgressEl) {
      downloadsNavProgressEl.classList.add("is-active");
      downloadsNavProgressEl.style.width = `${pct}%`;
    }
    if (downloadsNavBtnEl) {
      downloadsNavBtnEl.title = `${t("downloads")} (${active.length} · ${pct}%)`;
    }
  }

  async function syncSidebarDownloadsBadge() {
    if (sidebarDownloadsTimer) {
      clearTimeout(sidebarDownloadsTimer);
      sidebarDownloadsTimer = null;
    }
    if (state.currentView === "downloads") return;
    try {
      const items = await invoke("torrent_list");
      lastDownloadsItems = items || [];
      updateDownloadsNavBadge(lastDownloadsItems);
      const hasActive = lastDownloadsItems.some(
        (it) => it.state === "downloading" || it.state === "initializing" || it.state === "queued"
      );
      if (hasActive && state.currentView !== "downloads") {
        sidebarDownloadsTimer = setTimeout(syncSidebarDownloadsBadge, 2000);
      }
    } catch {
      // Ignore transient startup errors
    }
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let val = n;
    let idx = 0;
    while (val >= 1024 && idx < units.length - 1) {
      val /= 1024;
      idx += 1;
    }
    return idx === 0 ? `${Math.round(val)} ${units[idx]}` : `${val.toFixed(idx >= 3 ? 2 : 1)} ${units[idx]}`;
  }

  function formatSpeed(bytesPerSec) {
    const n = Number(bytesPerSec) || 0;
    if (n <= 0) return "0 B/s";
    return `${formatBytes(n)}/s`;
  }

  function highlightDownloadsNav() {
    const navBtn = document.querySelector('.nav-item[data-view="downloads"]');
    if (!navBtn) return;
    navBtn.classList.remove("nav-pulse");
    void navBtn.offsetWidth;
    navBtn.classList.add("nav-pulse");
    setTimeout(() => navBtn.classList.remove("nav-pulse"), 1800);
  }

  function stopHeroSlideshow() {
    if (heroSlideTimer) {
      clearInterval(heroSlideTimer);
      heroSlideTimer = null;
    }
  }

  function stopDiscoverObserver() {
    if (discoverObserver) {
      discoverObserver.disconnect();
      discoverObserver = null;
    }
  }

  // --- Tauri IPC wrapper ---
  async function invoke(cmd, args = {}) {
    const fn = window.__TAURI__?.core?.invoke;
    if (!fn) {
      throw new Error("Tauri API unavailable. Launch inside the Cinesoft desktop app.");
    }
    return fn(cmd, args);
  }

  // --- LocalStorage My List ---
  function loadMyList() {
    try {
      const raw = localStorage.getItem(MY_LIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveMyList() {
    localStorage.setItem(MY_LIST_KEY, JSON.stringify(state.myList));
    updateMyListBadge();
  }

  function updateMyListBadge() {
    myListCountEl.textContent = String(state.myList.length);
  }

  function mediaKey(item) {
    const type = normalizeType(item.media_type);
    return `${type}:${item.id}`;
  }

  function isInMyList(item) {
    const key = mediaKey(item);
    return state.myList.some((x) => mediaKey(x) === key);
  }

  function toggleMyList(item) {
    const key = mediaKey(item);
    const idx = state.myList.findIndex((x) => mediaKey(x) === key);
    if (idx >= 0) {
      state.myList.splice(idx, 1);
      saveMyList();
      showToast(t("removedFromListToast").replace("{title}", getTitle(item)));
      return false;
    } else {
      state.myList.unshift({
        id: item.id,
        media_type: normalizeType(item.media_type),
        title: item.title || null,
        name: item.name || null,
        poster_path: item.poster_path || null,
        backdrop_path: item.backdrop_path || null,
        release_date: item.release_date || null,
        first_air_date: item.first_air_date || null,
        vote_average: item.vote_average ?? 0,
      });
      saveMyList();
      showToast(t("addedToListToast").replace("{title}", getTitle(item)));
      return true;
    }
  }

  // --- LocalStorage Watched ---
  function loadWatched() {
    try {
      const raw = localStorage.getItem(WATCHED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveWatched() {
    localStorage.setItem(WATCHED_KEY, JSON.stringify(Array.from(state.watched)));
  }

  function isWatched(item) {
    return state.watched.has(mediaKey(item));
  }

  function toggleWatched(item) {
    const key = mediaKey(item);
    if (state.watched.has(key)) {
      state.watched.delete(key);
      saveWatched();
      showToast(t("removedWatchedToast").replace("{title}", getTitle(item)));
      return false;
    } else {
      state.watched.add(key);
      saveWatched();
      showToast(t("markedWatchedToast").replace("{title}", getTitle(item)));
      return true;
    }
  }

  // --- LocalStorage Library Watched (per downloaded file) ---
  function loadLibraryWatched() {
    try {
      const raw = localStorage.getItem(LIBRARY_WATCHED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveLibraryWatched() {
    try {
      localStorage.setItem(LIBRARY_WATCHED_KEY, JSON.stringify(Array.from(state.libraryWatched)));
    } catch {}
  }

  function libraryFileKey(filePath) {
    return String(filePath || "").trim().toLowerCase();
  }

  function isLibraryFileWatched(filePath) {
    return state.libraryWatched.has(libraryFileKey(filePath));
  }

  function setLibraryFileWatched(filePath, watched) {
    const key = libraryFileKey(filePath);
    if (!key) return;
    if (watched) state.libraryWatched.add(key);
    else state.libraryWatched.delete(key);
    saveLibraryWatched();
  }

  function getLibraryWatchedStats(item) {
    const files = Array.isArray(item.files) ? item.files : [];
    let watched = 0;
    for (const f of files) {
      if (isLibraryFileWatched(f.path)) watched += 1;
    }
    return { watched, total: files.length };
  }

  function formatEpisodeBadge(file) {
    if (typeof file.season === "number" && typeof file.episode === "number") {
      return `S${String(file.season).padStart(2, "0")}E${String(file.episode).padStart(2, "0")}`;
    }
    if (typeof file.episode === "number") {
      return `${t("libEpShort")} ${String(file.episode).padStart(2, "0")}`;
    }
    return "";
  }

  function cleanLibraryFileName(fileName) {
    let s = String(fileName || "").replace(/\.[^.]+$/, "");
    s = s.replace(/^\s*(?:\[[^\]]*\]\s*)+/, "");
    s = s.replace(/(?:\s*\[[^\]]*\]|\s*\([^)]*\))+\s*$/, "");
    s = s.replace(/[._]+/g, " ").replace(/\s{2,}/g, " ").trim();
    return s || fileName;
  }

  // --- Helpers ---
  function sanitizeUrlChars(url) {
    return url.replace(/["'()\\<>\s]/g, (ch) =>
      `%${ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`
    );
  }

  function sanitizeImageUrl(raw) {
    if (!raw) return "";
    const trimmed = String(raw).trim();
    if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return "";

    if (/^data:/i.test(trimmed)) {
      return /^data:image\/(?:png|jpeg|jpg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
        ? trimmed
        : "";
    }

    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
        return sanitizeUrlChars(parsed.href);
      } catch {
        return "";
      }
    }

    if (trimmed.startsWith("//")) return "";
    return sanitizeUrlChars(trimmed);
  }

  function resolveImg(path, size = "w342") {
    if (!path) return "";
    const trimmed = String(path).trim();
    if (!trimmed) return "";
    if (/^data:/i.test(trimmed) || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      return sanitizeImageUrl(trimmed);
    }
    if (trimmed.startsWith("//")) return "";
    if (trimmed.startsWith("/")) {
      return sanitizeImageUrl(`${TMDB_IMG}/${size}${trimmed}`);
    }
    return sanitizeImageUrl(trimmed);
  }

  function normalizeType(type) {
    if (type === "anime") return "anime";
    return type === "tv" || type === "series" ? "tv" : "movie";
  }

  function getTitle(item) {
    return item.title || item.name || "Untitled";
  }

  function getYear(item) {
    const date = item.release_date || item.first_air_date || "";
    return date ? date.slice(0, 4) : "";
  }

  function formatRating(val) {
    if (typeof val !== "number" || val <= 0) return "N/A";
    return val.toFixed(1);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message, { force = false } = {}) {
    if (!force && !state.settings.notifications) return;
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("visible");
    }, force ? 3400 : 2400);
  }

  function showErrorToast(err) {
    showToast(String(err), { force: true });
  }

  function shouldPollDownloads(items) {
    return (Array.isArray(items) ? items : []).some(
      (item) =>
        item.state === "downloading" ||
        item.state === "initializing" ||
        item.state === "queued" ||
        (item.state === "completed" && item.is_live)
    );
  }

  function spinnerHtml(label = "Loading...") {
    return `
      <div class="spinner-wrap">
        <div class="spinner"></div>
        <span>${escapeHtml(label)}</span>
      </div>
    `;
  }

  // --- Custom Dropdown Component ---
  function closeAllDropdowns(except = null) {
    document.querySelectorAll(".c-dropdown.open").forEach((el) => {
      if (el !== except) el.classList.remove("open");
    });
  }

  document.addEventListener("click", () => {
    closeAllDropdowns();
    closeCardActionMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllDropdowns();
      closeCardActionMenu();
    }
  });

  function createCustomDropdown({ options, value, onChange, minWidth = "168px", showCheck = true }) {
    const wrap = document.createElement("div");
    wrap.className = "c-dropdown";
    wrap.style.minWidth = minWidth;

    let currentVal = String(value);

    const chevronSvg = `<svg class="c-dropdown-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
    const checkSvg = `<svg class="c-dropdown-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "c-dropdown-trigger";

    const menu = document.createElement("div");
    menu.className = "c-dropdown-menu";

    const renderOptions = (opts, selectedVal) => {
      currentVal = String(selectedVal);
      const activeOpt = opts.find((o) => String(o.value) === currentVal) || opts[0];
      const activeIcon = activeOpt?.icon ? activeOpt.icon : "";
      trigger.innerHTML = `<span class="c-dropdown-label">${activeIcon}<span>${escapeHtml(
        activeOpt ? activeOpt.label : ""
      )}</span></span>${chevronSvg}`;

      menu.innerHTML = "";
      opts.forEach((opt) => {
        const item = document.createElement("button");
        item.type = "button";
        const isSel = String(opt.value) === currentVal;
        item.className = `c-dropdown-item ${isSel ? "selected" : ""}`;
        item.innerHTML = `<span class="c-dropdown-item-left">${opt.icon || ""}<span>${escapeHtml(
          opt.label
        )}</span></span>${showCheck ? checkSvg : ""}`;
        item.addEventListener("click", (e) => {
          e.stopPropagation();
          wrap.classList.remove("open");
          if (String(opt.value) !== currentVal) {
            renderOptions(opts, opt.value);
            onChange?.(opt.value);
          }
        });
        menu.appendChild(item);
      });
    };

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !wrap.classList.contains("open");
      closeAllDropdowns(wrap);
      wrap.classList.toggle("open", willOpen);
    });

    renderOptions(options, currentVal);
    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    wrap.setOptions = (newOptions, newValue) => {
      renderOptions(newOptions, newValue);
    };

    return wrap;
  }

  const WATCHED_EYE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
  const BOOKMARK_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>`;
  const MENU_CHECK_SVG = `<svg class="card-action-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

  let activeCardMenuEl = null;
  let activeCardMenuTrigger = null;

  function closeCardActionMenu() {
    if (activeCardMenuEl) {
      activeCardMenuEl.remove();
      activeCardMenuEl = null;
    }
    if (activeCardMenuTrigger) {
      activeCardMenuTrigger.classList.remove("menu-open");
      activeCardMenuTrigger = null;
    }
  }

  function syncPosterWatchedBadge(container, watched) {
    if (!container) return;
    let badge = container.querySelector(".watched-badge");
    if (watched && !badge) {
      badge = document.createElement("div");
      badge.className = "watched-badge";
      badge.innerHTML = `${WATCHED_EYE_SVG}<span>${escapeHtml(t("watched"))}</span>`;
      container.appendChild(badge);
    } else if (!watched && badge) {
      badge.remove();
    }
  }

  function syncCardWatchedState(card, watched) {
    card.classList.toggle("is-watched", watched);
    syncPosterWatchedBadge(card.querySelector(".poster-wrap"), watched);
  }

  function openMediaActionMenu({ trigger, item, align = "right", onListChange, onWatchedChange }) {
    if (activeCardMenuTrigger === trigger) {
      closeCardActionMenu();
      return;
    }

    closeAllDropdowns();
    closeCardActionMenu();

    const saved = isInMyList(item);
    const watched = isWatched(item);

    const menu = document.createElement("div");
    menu.className = "card-action-menu";
    menu.setAttribute("role", "menu");
    menu.innerHTML = `
      <button type="button" class="card-action-item ${saved ? "active-list" : ""}" data-action="list" role="menuitem">
        <span class="card-action-left">${BOOKMARK_SVG}<span>${escapeHtml(
          saved ? t("inMyListMenu") : t("addToListMenu")
        )}</span></span>
        ${MENU_CHECK_SVG}
      </button>
      <button type="button" class="card-action-item ${watched ? "active-watched" : ""}" data-action="watched" role="menuitem">
        <span class="card-action-left">${WATCHED_EYE_SVG}<span>${escapeHtml(t("watched"))}</span></span>
        ${MENU_CHECK_SVG}
      </button>
    `;

    menu.addEventListener("click", (e) => {
      e.stopPropagation();
      const actionBtn = e.target.closest(".card-action-item");
      if (!actionBtn) return;

      const action = actionBtn.dataset.action;
      if (action === "list") {
        const nowSaved = toggleMyList(item);
        closeCardActionMenu();
        onListChange?.(nowSaved);
      } else if (action === "watched") {
        const nowWatched = toggleWatched(item);
        closeCardActionMenu();
        onWatchedChange?.(nowWatched);
      }
    });

    document.body.appendChild(menu);

    const rect = trigger.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const pad = 10;

    let left = align === "left" ? rect.left : rect.right - menuRect.width;
    if (left < pad) left = pad;
    if (left + menuRect.width > window.innerWidth - pad) {
      left = window.innerWidth - menuRect.width - pad;
    }

    let top = rect.bottom + 6;
    if (top + menuRect.height > window.innerHeight - pad) {
      top = Math.max(pad, rect.top - menuRect.height - 6);
    }

    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;

    trigger.classList.add("menu-open");
    activeCardMenuEl = menu;
    activeCardMenuTrigger = trigger;
  }

  function openCardActionMenu(toggleBtn, card, item) {
    openMediaActionMenu({
      trigger: toggleBtn,
      item,
      align: "right",
      onListChange: (nowSaved) => {
        toggleBtn.classList.toggle("in-list", nowSaved);
        toggleBtn.textContent = nowSaved ? "✓" : "+";
        toggleBtn.title = nowSaved ? t("inMyListMenu") : t("addToListMenu");
        toggleBtn.setAttribute("aria-label", nowSaved ? t("inMyListMenu") : t("addToListMenu"));
        if (state.currentView === "mylist" && !nowSaved) {
          renderMyListView();
        }
      },
      onWatchedChange: (nowWatched) => {
        syncCardWatchedState(card, nowWatched);
      },
    });
  }

  // --- Card Component ---
  function createMediaCard(item) {
    const card = document.createElement("div");
    const saved = isInMyList(item);
    const watched = isWatched(item);
    card.className = `media-card${watched ? " is-watched" : ""}`;

    const title = getTitle(item);
    const year = getYear(item);
    const rating = formatRating(item.vote_average);
    const posterUrl = resolveImg(item.poster_path, "w342") || null;

    card.innerHTML = `
      <div class="poster-wrap">
        ${
          posterUrl
            ? `<img class="poster-img" src="${escapeHtml(posterUrl)}" alt="${escapeHtml(title)}" loading="lazy" decoding="async" />`
            : `<div class="poster-placeholder">${escapeHtml(title)}</div>`
        }
        <div class="rating-badge"><span class="star">★</span> ${rating}</div>
        <button
          class="list-toggle-btn ${saved ? "in-list" : ""}"
          title="${escapeHtml(saved ? t("inMyListMenu") : t("addToListMenu"))}"
          aria-label="${escapeHtml(saved ? t("inMyListMenu") : t("addToListMenu"))}"
        >${saved ? "✓" : "+"}</button>
        ${watched ? `<div class="watched-badge">${WATCHED_EYE_SVG}<span>${escapeHtml(t("watched"))}</span></div>` : ""}
      </div>
      <div class="card-info">
        <div class="card-title" title="${escapeHtml(title)}">${escapeHtml(title)}</div>
        <div class="card-year">${escapeHtml(year || "—")}</div>
      </div>
    `;

    cardItemMap.set(card, item);

    return card;
  }

  // --- Navigation ---
  function setActiveNav(view) {
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === view);
    });
  }

  function navigateTo(view, { restoreScroll = false } = {}) {
    stopHeroSlideshow();
    stopDiscoverObserver();
    stopDownloadsPolling();
    closeCardActionMenu();
    if (view !== "detail" && view !== "search") {
      state.previousView = view;
    }
    if (view !== "detail") {
      state.detailHistory = [];
      state.currentDetailRef = null;
    }
    state.currentView = view;
    setActiveNav(
      view === "detail"
        ? state.previousView
        : view === "search"
        ? state.searchOriginView || "home"
        : view
    );
    const savedScrollTop = restoreScroll ? state.viewScrollPositions[view] || 0 : 0;
    if (!restoreScroll) {
      mainEl.scrollTop = 0;
    }

    if (view !== "downloads") {
      syncSidebarDownloadsBadge();
    } else if (sidebarDownloadsTimer) {
      clearTimeout(sidebarDownloadsTimer);
      sidebarDownloadsTimer = null;
    }

    let renderPromise = null;
    switch (view) {
      case "home":
        renderPromise = renderHomeView();
        break;
      case "search":
        renderSearchView({ skipFocus: restoreScroll });
        break;
      case "movies":
        renderPromise = renderDiscoverView("movies", t("movies"), "movie", MOVIE_GENRES);
        break;
      case "tv":
        renderPromise = renderDiscoverView("tv", t("tv"), "tv", TV_GENRES);
        break;
      case "anime":
        renderPromise = renderDiscoverView("anime", t("anime"), "anime", ANIME_GENRES);
        break;
      case "mylist":
        renderMyListView();
        break;
      case "library":
        renderPromise = renderLibraryView();
        break;
      case "downloads":
        renderDownloadsView();
        break;
      case "settings":
        renderSettingsView();
        break;
    }

    if (restoreScroll && savedScrollTop > 0) {
      const applyScroll = () => {
        if (state.currentView !== view) return;
        mainEl.scrollTop = savedScrollTop;
        requestAnimationFrame(() => {
          if (state.currentView === view) {
            mainEl.scrollTop = savedScrollTop;
          }
        });
      };
      if (renderPromise && typeof renderPromise.then === "function") {
        renderPromise.then(applyScroll);
      } else {
        applyScroll();
      }
    }
  }

  // --- Home View ---
  async function renderHomeView() {
    const language = getTmdbLanguage();
    if (!state.homeData || state.homeDataLang !== language) {
      mainEl.innerHTML = `<div class="view-container">${spinnerHtml("Loading trending & popular titles...")}</div>`;
      try {
        const data = await invoke("get_home_data", { language });
        if (getTmdbLanguage() !== language) return;
        state.homeData = data;
        state.homeDataLang = language;
      } catch (err) {
        mainEl.innerHTML = `
          <div class="view-container">
            <div class="state-box">
              <h3>Could not load Home</h3>
              <p>${escapeHtml(err)}</p>
            </div>
          </div>
        `;
        return;
      }
    }

    if (state.currentView !== "home") return;

    const { trending, popular_movies, popular_tv } = state.homeData;
    const slides = (trending || []).filter((i) => i.backdrop_path).slice(0, 7);
    if (slides.length === 0 && trending?.length) {
      slides.push(trending[0]);
    }

    mainEl.innerHTML = "";
    stopHeroSlideshow();

    const homeTopBar = document.createElement("div");
    homeTopBar.className = "home-search-bar";
    homeTopBar.innerHTML = `
      <div class="search-bar-wrap discover-search-wrap home-search-wrap">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="7"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          type="text"
          id="home-search-input"
          class="search-input"
          placeholder="${escapeHtml(t("searchPlaceholder"))}"
          autocomplete="off"
        />
      </div>
    `;
    const homeSearchInput = homeTopBar.querySelector("#home-search-input");
    homeSearchInput?.addEventListener("input", () => {
      clearTimeout(searchDebounce);
      const val = homeSearchInput.value;
      if (val.trim().length >= 2) {
        searchDebounce = setTimeout(() => {
          if (state.currentView === "home" && homeSearchInput.isConnected && homeSearchInput.value.trim().length >= 2) {
            launchGlobalSearch(homeSearchInput.value);
          }
        }, 320);
      }
    });
    homeSearchInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && homeSearchInput.value.trim()) {
        clearTimeout(searchDebounce);
        launchGlobalSearch(homeSearchInput.value);
      }
    });

    if (slides.length > 0) {
      let currentIdx = 0;

      const heroEl = document.createElement("section");
      heroEl.className = "hero";
      heroEl.innerHTML = `
        <div class="hero-bg" id="hero-bg"></div>
        <div class="hero-content" id="hero-content"></div>
        ${
          slides.length > 1
            ? `<div class="hero-dots" id="hero-dots">
                ${slides
                  .map(
                    (_, i) =>
                      `<button class="hero-dot ${i === 0 ? "active" : ""}" data-index="${i}" aria-label="Slide ${
                        i + 1
                      }"></button>`
                  )
                  .join("")}
              </div>`
            : ""
        }
      `;
      heroEl.appendChild(homeTopBar);

      const bgEl = heroEl.querySelector("#hero-bg");
      const contentEl = heroEl.querySelector("#hero-content");
      const dotEls = Array.from(heroEl.querySelectorAll(".hero-dot"));

      const applySlide = (index, animate = true) => {
        currentIdx = (index + slides.length) % slides.length;
        const hero = slides[currentIdx];
        const heroTitle = getTitle(hero);
        const heroYear = getYear(hero);
        const heroSaved = isInMyList(hero);
        const backdropUrl = resolveImg(hero.backdrop_path, "w1280");

        dotEls.forEach((dot, i) => dot.classList.toggle("active", i === currentIdx));

        const updateDom = () => {
          bgEl.style.backgroundImage = backdropUrl ? `url('${backdropUrl}')` : "none";
          contentEl.innerHTML = `
            <div class="hero-pill">${escapeHtml(t("trending"))}</div>
            <h1 class="hero-title">${escapeHtml(heroTitle)}</h1>
            <div class="hero-meta">
              ${heroYear ? `<span>${escapeHtml(heroYear)}</span>` : ""}
              <span class="hero-rating"><span class="star">★</span> ${formatRating(hero.vote_average)}</span>
              <span>${escapeHtml(normalizeType(hero.media_type) === "tv" ? t("tvSeriesLabel") : t("movieLabel"))}</span>
            </div>
            <p class="hero-overview">${escapeHtml(hero.overview || t("noOverview"))}</p>
            <div class="hero-actions">
              <button class="btn btn-primary" id="hero-inspect-btn">${escapeHtml(t("inspect"))}</button>
              <button class="btn btn-dark ${heroSaved ? "in-list" : ""}" id="hero-list-btn">
                ${heroSaved ? escapeHtml(t("inMyList")) : escapeHtml(t("addToList"))}
              </button>
            </div>
          `;

          contentEl.querySelector("#hero-inspect-btn").addEventListener("click", () => {
            openDetail(normalizeType(hero.media_type), hero.id);
          });

          const listBtn = contentEl.querySelector("#hero-list-btn");
          listBtn.addEventListener("click", () => {
            const nowSaved = toggleMyList(hero);
            listBtn.classList.toggle("in-list", nowSaved);
            listBtn.textContent = nowSaved ? t("inMyList") : t("addToList");
          });
        };

        if (!animate) {
          updateDom();
          return;
        }

        bgEl.classList.add("fade-out");
        contentEl.classList.add("fade-out");
        setTimeout(() => {
          if (state.currentView !== "home") return;
          updateDom();
          bgEl.classList.remove("fade-out");
          contentEl.classList.remove("fade-out");
        }, 260);
      };

      const startTimer = () => {
        stopHeroSlideshow();
        if (slides.length > 1) {
          heroSlideTimer = setInterval(() => {
            if (state.currentView === "home") {
              applySlide(currentIdx + 1, true);
            } else {
              stopHeroSlideshow();
            }
          }, 5000);
        }
      };

      dotEls.forEach((dot) => {
        dot.addEventListener("click", () => {
          const idx = Number(dot.dataset.index);
          if (idx !== currentIdx) {
            applySlide(idx, true);
          }
          startTimer();
        });
      });

      applySlide(0, false);
      startTimer();

      mainEl.appendChild(heroEl);
    } else {
      mainEl.appendChild(homeTopBar);
    }

    const sectionsWrap = document.createElement("div");
    sectionsWrap.className = "home-sections";

    const buildContinueWatchingSection = () => {
      let map = {};
      try {
        const raw = localStorage.getItem(WATCH_PROGRESS_KEY);
        if (raw) map = JSON.parse(raw) || {};
      } catch {
        map = {};
      }

      const entries = Object.entries(map)
        .filter(([, v]) => v && typeof v === "object" && v.title && v.duration > 60 && v.timePos >= 15)
        .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
        .slice(0, 12);

      if (entries.length === 0) return null;

      const section = document.createElement("section");
      section.className = "section-block cw-section";
      section.id = "home-continue-watching";
      section.innerHTML = `
        <div class="section-header">
          <h2 class="section-title">${escapeHtml(t("continueWatching"))}</h2>
        </div>
        <div class="cw-row"></div>
      `;

      const row = section.querySelector(".cw-row");
      entries.forEach(([key, entry]) => {
        const pct = Math.max(1, Math.min(99, Math.round((entry.timePos / entry.duration) * 100)));
        const minsLeft = Math.max(1, Math.round((entry.duration - entry.timePos) / 60));
        const imgUrl = sanitizeImageUrl(entry.backdropUrl || entry.posterUrl || "");
        const epBadge =
          entry.season != null && entry.episode != null
            ? `S${String(entry.season).padStart(2, "0")}E${String(entry.episode).padStart(2, "0")}`
            : entry.episode != null
            ? `${t("libEpShort")} ${entry.episode}`
            : "";
        const modeBadge = entry.mode === "local" ? t("cwLocalBadge") : t("cwStreamBadge");

        const card = document.createElement("div");
        card.className = "cw-card";
        card.innerHTML = `
          <div class="cw-thumb">
            ${
              imgUrl
                ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(entry.title)}" loading="lazy" decoding="async" />`
                : `<div class="cw-thumb-fallback">${escapeHtml(entry.title)}</div>`
            }
            <div class="cw-thumb-overlay">
              <div class="cw-play-circle">
                <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"></polygon></svg>
              </div>
            </div>
            <div class="cw-badges-top">
              ${epBadge ? `<span class="cw-ep-badge">${escapeHtml(epBadge)}</span>` : ""}
              <span class="cw-mode-badge">${escapeHtml(modeBadge)}</span>
            </div>
            <button type="button" class="cw-remove-btn" title="${escapeHtml(t("cwRemove"))}" aria-label="${escapeHtml(t("cwRemove"))}">×</button>
            <div class="cw-progress-track">
              <div class="cw-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
          <div class="cw-info">
            <div class="cw-title" title="${escapeHtml(entry.title)}">${escapeHtml(entry.title)}</div>
            <div class="cw-sub">
              <span>${escapeHtml(t("cwTimeLeft", { m: minsLeft }))}</span>
              ${
                entry.tmdbId || entry.anilistId
                  ? `<button type="button" class="cw-detail-link" title="${escapeHtml(t("inspect"))}">${escapeHtml(t("inspect"))}</button>`
                  : ""
              }
            </div>
          </div>
        `;

        card.querySelector(".cw-remove-btn")?.addEventListener("click", (e) => {
          e.stopPropagation();
          try {
            const cur = JSON.parse(localStorage.getItem(WATCH_PROGRESS_KEY) || "{}");
            delete cur[key];
            localStorage.setItem(WATCH_PROGRESS_KEY, JSON.stringify(cur));
          } catch {}
          card.remove();
          if (row.children.length === 0) section.remove();
        });

        card.querySelector(".cw-detail-link")?.addEventListener("click", (e) => {
          e.stopPropagation();
          if (entry.mediaType === "anime" && entry.anilistId) {
            openDetail("anime", entry.anilistId);
          } else if (entry.tmdbId) {
            openDetail(normalizeType(entry.mediaType), entry.tmdbId);
          }
        });

        card.addEventListener("click", () => {
          if (!window.CinesoftStreamPlayer) return;
          if (entry.mode === "local" && entry.videoPath) {
            window.CinesoftStreamPlayer.startFromLocalFile(entry.videoPath, {
              title: entry.title,
              fileName: entry.fileName || "",
              fileSize: entry.fileSize || 0,
              mediaType: entry.mediaType || "movie",
              season: entry.season ?? null,
              episode: entry.episode ?? null,
              imdbId: entry.imdbId || null,
              tmdbId: entry.tmdbId ?? null,
              anilistId: entry.anilistId ?? null,
              malId: entry.malId ?? null,
              posterUrl: entry.posterUrl || "",
              backdropUrl: entry.backdropUrl || "",
              preferredLang: state.settings.language,
            });
          } else if (entry.mode === "stream" && entry.infoHash) {
            window.CinesoftStreamPlayer.startFromSource(
              {
                title: entry.title,
                info_hash: entry.infoHash,
                file_idx: entry.fileIdx ?? null,
                filename: entry.fileName || "",
                video_size: entry.fileSize || 0,
                sources: Array.isArray(entry.sources) ? entry.sources : [],
              },
              {
                displayTitle: entry.title,
                mediaType: entry.mediaType || "movie",
                isEpisodic: entry.season != null || entry.episode != null,
                selectedSeason: entry.season ?? null,
                selectedEpisode: entry.episode ?? null,
                imdbId: entry.imdbId || null,
                tmdbId: entry.tmdbId ?? null,
                anilistId: entry.anilistId ?? null,
                malId: entry.malId ?? null,
                posterUrl: entry.posterUrl || "",
                backdropUrl: entry.backdropUrl || "",
                preferredLang: state.settings.language,
              }
            );
          } else if (entry.mediaType === "anime" && entry.anilistId) {
            openDetail("anime", entry.anilistId);
          } else if (entry.tmdbId) {
            openDetail(normalizeType(entry.mediaType), entry.tmdbId);
          }
        });

        row.appendChild(card);
      });

      return section;
    };

    const cwSection = buildContinueWatchingSection();
    if (cwSection) {
      sectionsWrap.appendChild(cwSection);
    }

    const buildGridSection = (title, items) => {
      const section = document.createElement("section");
      section.className = "section-block";
      section.innerHTML = `
        <div class="section-header">
          <h2 class="section-title">${escapeHtml(title)}</h2>
        </div>
        <div class="home-grid"></div>
      `;
      const grid = section.querySelector(".home-grid");
      items.slice(0, 16).forEach((item) => grid.appendChild(createMediaCard(item)));
      return section;
    };

    sectionsWrap.appendChild(buildGridSection(t("popularMovies"), popular_movies || []));
    sectionsWrap.appendChild(buildGridSection(t("popularTv"), popular_tv || []));
    mainEl.appendChild(sectionsWrap);
  }

  // --- Discover Grid Views (Movies / TV Shows / Anime) ---
  function parseFilterValue(filterStr) {
    const [kind, val] = filterStr.split(":");
    if (kind === "genre" && val) {
      return { genreId: Number(val), keywordId: null };
    }
    if (kind === "keyword" && val) {
      return { genreId: null, keywordId: Number(val) };
    }
    return { genreId: null, keywordId: null };
  }

  function launchGlobalSearch(query) {
    clearTimeout(searchDebounce);
    if (state.currentView !== "search" && state.currentView !== "detail") {
      state.searchOriginView = state.currentView;
      state.viewScrollPositions[state.currentView] = mainEl.scrollTop;
    }
    state.searchQuery = query;
    state.searchResults = [];
    state.searchPage = 1;
    state.searchTotalPages = 1;
    state.searchIsLoading = false;
    state.searchLang = null;
    navigateTo("search");
  }

  async function renderDiscoverView(bucketKey, heading, apiType, genres) {
    const bucket = state.discover[bucketKey];
    stopDiscoverObserver();

    mainEl.innerHTML = `
      <div class="view-container">
        <div class="view-header discover-view-header">
          <h1 class="view-title">${escapeHtml(heading)}</h1>
        </div>
        <div class="discover-toolbar">
          <div class="search-bar-wrap discover-search-wrap">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              id="discover-search-input"
              class="search-input"
              placeholder="${escapeHtml(t("searchPlaceholder"))}"
              autocomplete="off"
            />
          </div>
          <div class="filter-controls" id="discover-controls"></div>
        </div>
        <div id="discover-grid-area"></div>
        <div class="load-more-wrap" id="discover-load-more"></div>
      </div>
    `;

    const controlsEl = document.getElementById("discover-controls");
    const searchInputEl = document.getElementById("discover-search-input");

    searchInputEl?.addEventListener("input", () => {
      clearTimeout(searchDebounce);
      const val = searchInputEl.value;
      if (val.trim().length >= 2) {
        searchDebounce = setTimeout(() => {
          if (state.currentView === bucketKey && searchInputEl.isConnected && searchInputEl.value.trim().length >= 2) {
            launchGlobalSearch(searchInputEl.value);
          }
        }, 320);
      }
    });

    searchInputEl?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && searchInputEl.value.trim()) {
        clearTimeout(searchDebounce);
        launchGlobalSearch(searchInputEl.value);
      }
    });

    const filterLabel = document.createElement("span");
    filterLabel.className = "filter-label";
    filterLabel.textContent = t("filter");

    const filterDropdown = createCustomDropdown({
      options: genres.map((g) => ({ label: g.label, value: `${g.type}:${g.value}` })),
      value: bucket.filter,
      minWidth: "178px",
      onChange: (val) => {
        bucket.filter = val;
        bucket.page = 1;
        bucket.totalPages = 1;
        bucket.items = [];
        bucket.isLoading = false;
        stopDiscoverObserver();
        loadDiscoverPage(bucketKey, apiType, false);
      },
    });

    const sortLabel = document.createElement("span");
    sortLabel.className = "filter-label";
    sortLabel.textContent = t("sort");

    const sortDropdown = createCustomDropdown({
      options: getSortOptions(),
      value: bucket.sort,
      minWidth: "154px",
      onChange: (val) => {
        bucket.sort = val;
        bucket.page = 1;
        bucket.totalPages = 1;
        bucket.items = [];
        bucket.isLoading = false;
        stopDiscoverObserver();
        loadDiscoverPage(bucketKey, apiType, false);
      },
    });

    controlsEl.append(filterLabel, filterDropdown, sortLabel, sortDropdown);

    const language = getTmdbLanguage();
    if (apiType !== "anime" && bucket.language && bucket.language !== language) {
      bucket.page = 1;
      bucket.totalPages = 1;
      bucket.items = [];
      bucket.isLoading = false;
      bucket.language = null;
    }

    if (bucket.items.length > 0) {
      paintDiscoverGrid(bucketKey, apiType, false);
    } else {
      await loadDiscoverPage(bucketKey, apiType, false);
    }
  }

  async function loadDiscoverPage(bucketKey, apiType, append) {
    const bucket = state.discover[bucketKey];
    if (append && bucket.isLoading) return;

    const reqId = ++bucket.requestId;
    bucket.isLoading = true;

    const gridArea = document.getElementById("discover-grid-area");
    const loadMoreArea = document.getElementById("discover-load-more");

    if (!append) {
      stopDiscoverObserver();
      if (gridArea) gridArea.innerHTML = spinnerHtml("Fetching catalog...");
      if (loadMoreArea) loadMoreArea.innerHTML = "";
    } else if (loadMoreArea) {
      loadMoreArea.innerHTML = spinnerHtml("Loading more...");
    }

    try {
      const language = getTmdbLanguage();
      let res;
      if (apiType === "anime") {
        const [kind, val] = bucket.filter.split(":");
        res = await invoke("discover_anime", {
          genre: kind === "genre" && val ? val : null,
          tag: kind === "tag" && val ? val : null,
          sortBy: bucket.sort,
          page: bucket.page,
        });
      } else {
        const { genreId, keywordId } = parseFilterValue(bucket.filter);
        res = await invoke("discover_media", {
          mediaType: apiType,
          genreId,
          keywordId,
          sortBy: bucket.sort,
          page: bucket.page,
          language,
        });
      }

      if (bucket.requestId !== reqId) return;
      bucket.isLoading = false;
      if (state.currentView !== bucketKey) return;
      if (apiType !== "anime" && getTmdbLanguage() !== language) return;

      bucket.language = language;
      bucket.totalPages = res.total_pages || 1;
      let addedItems = [];
      if (append) {
        const existingIds = new Set(bucket.items.map((x) => x.id));
        (res.results || []).forEach((item) => {
          if (!existingIds.has(item.id)) {
            bucket.items.push(item);
            addedItems.push(item);
          }
        });
      } else {
        bucket.items = res.results || [];
        addedItems = bucket.items;
      }

      paintDiscoverGrid(bucketKey, apiType, append, addedItems);
    } catch (err) {
      if (bucket.requestId !== reqId) return;
      bucket.isLoading = false;
      if (state.currentView !== bucketKey) return;

      if (append) {
        bucket.page = Math.max(1, bucket.page - 1);
        stopDiscoverObserver();
        if (loadMoreArea) {
          loadMoreArea.innerHTML = "";
          const retryBtn = document.createElement("button");
          retryBtn.className = "btn btn-dark btn-sm";
          retryBtn.textContent = "Failed to load more — Retry";
          retryBtn.addEventListener("click", () => {
            bucket.page += 1;
            loadDiscoverPage(bucketKey, apiType, true);
          });
          loadMoreArea.appendChild(retryBtn);
        }
      } else if (gridArea) {
        gridArea.innerHTML = `
          <div class="state-box">
            <h3>Failed to load catalog</h3>
            <p>${escapeHtml(err)}</p>
          </div>
        `;
      }
    }
  }

  function setupDiscoverInfiniteScroll(bucketKey, apiType) {
    stopDiscoverObserver();
    const bucket = state.discover[bucketKey];
    const loadMoreArea = document.getElementById("discover-load-more");
    if (!loadMoreArea) return;

    const maxPages = Math.min(bucket.totalPages, MAX_DISCOVER_PAGES);
    loadMoreArea.innerHTML = "";
    if (bucket.page >= maxPages) return;

    discoverObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        if (state.currentView !== bucketKey || bucket.isLoading || bucket.page >= maxPages) return;
        stopDiscoverObserver();
        bucket.page += 1;
        loadDiscoverPage(bucketKey, apiType, true);
      },
      {
        root: mainEl,
        rootMargin: "0px 0px 450px 0px",
        threshold: 0,
      }
    );

    discoverObserver.observe(loadMoreArea);
  }

  function paintDiscoverGrid(bucketKey, apiType, append = false, addedItems = []) {
    const bucket = state.discover[bucketKey];
    const gridArea = document.getElementById("discover-grid-area");
    const loadMoreArea = document.getElementById("discover-load-more");
    if (!gridArea) return;

    if (bucket.items.length === 0) {
      stopDiscoverObserver();
      gridArea.innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("noTitlesFound"))}</h3>
          <p>${escapeHtml(t("tryDifferentFilter"))}</p>
        </div>
      `;
      if (loadMoreArea) loadMoreArea.innerHTML = "";
      return;
    }

    const existingGrid = append ? gridArea.querySelector(".media-grid") : null;
    if (existingGrid) {
      const frag = document.createDocumentFragment();
      addedItems.forEach((item) => frag.appendChild(createMediaCard(item)));
      existingGrid.appendChild(frag);
    } else {
      const grid = document.createElement("div");
      grid.className = "media-grid";
      bucket.items.forEach((item) => grid.appendChild(createMediaCard(item)));
      gridArea.innerHTML = "";
      gridArea.appendChild(grid);
    }

    setupDiscoverInfiniteScroll(bucketKey, apiType);
  }

  // --- Search View ---
  function renderSearchView({ skipFocus = false } = {}) {
    mainEl.innerHTML = `
      <div class="view-container">
        <div class="view-header search-view-header">
          <div class="search-header-left">
            <button type="button" class="btn btn-dark btn-sm" id="search-back-btn">${escapeHtml(t("back"))}</button>
            <h1 class="view-title">${escapeHtml(t("search"))}</h1>
          </div>
        </div>
        <div class="search-bar-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            id="search-input"
            class="search-input"
            placeholder="${escapeHtml(t("searchPlaceholder"))}"
            value="${escapeHtml(state.searchQuery)}"
            autocomplete="off"
          />
          <button
            type="button"
            id="search-clear-btn"
            class="discover-search-clear"
            aria-label="Clear search"
            ${state.searchQuery.trim() ? "" : "hidden"}
          >×</button>
        </div>
        <div id="search-results-area"></div>
        <div class="load-more-wrap" id="search-load-more"></div>
      </div>
    `;

    document.getElementById("search-back-btn")?.addEventListener("click", () => {
      navigateTo(state.searchOriginView || "home", { restoreScroll: true });
    });

    const inputEl = document.getElementById("search-input");
    const clearBtn = document.getElementById("search-clear-btn");
    if (!skipFocus) {
      inputEl.focus({ preventScroll: true });
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
    }

    inputEl.addEventListener("input", () => {
      state.searchQuery = inputEl.value;
      if (clearBtn) clearBtn.hidden = !state.searchQuery.trim();
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => executeSearch(state.searchQuery, false), 320);
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        clearTimeout(searchDebounce);
        executeSearch(inputEl.value, false);
      }
    });

    clearBtn?.addEventListener("click", () => {
      clearTimeout(searchDebounce);
      state.searchQuery = "";
      inputEl.value = "";
      clearBtn.hidden = true;
      executeSearch("", false);
      inputEl.focus();
    });

    if (state.searchQuery.trim()) {
      if (state.searchLang === getTmdbLanguage() && state.searchResults.length > 0) {
        paintSearchResults(false);
      } else {
        executeSearch(state.searchQuery, false);
      }
    } else {
      document.getElementById("search-results-area").innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("searchEmptyTitle"))}</h3>
          <p>${escapeHtml(t("searchEmptyDesc"))}</p>
        </div>
      `;
    }
  }

  async function executeSearch(query, append = false) {
    const trimmed = query.trim();
    const area = document.getElementById("search-results-area");
    const loadMoreArea = document.getElementById("search-load-more");
    if (!area) return;

    if (!trimmed) {
      state.searchResults = [];
      state.searchPage = 1;
      state.searchTotalPages = 1;
      state.searchIsLoading = false;
      if (loadMoreArea) loadMoreArea.innerHTML = "";
      area.innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("searchEmptyTitle"))}</h3>
          <p>${escapeHtml(t("searchEmptyDesc"))}</p>
        </div>
      `;
      return;
    }

    if (append && state.searchIsLoading) return;
    const nextPage = append ? state.searchPage + 1 : 1;
    const reqId = ++searchRequestId;
    const language = getTmdbLanguage();
    state.searchIsLoading = true;

    if (!append) {
      state.searchPage = 1;
      state.searchTotalPages = 1;
      area.innerHTML = spinnerHtml(t("searchingFor").replace("{q}", trimmed));
      if (loadMoreArea) loadMoreArea.innerHTML = "";
    } else if (loadMoreArea) {
      loadMoreArea.innerHTML = spinnerHtml(t("loadMore") + "...");
    }

    try {
      const res = await invoke("search_media", { query: trimmed, page: nextPage, language });
      if (reqId !== searchRequestId || state.currentView !== "search" || state.searchQuery.trim() !== trimmed || getTmdbLanguage() !== language) return;
      state.searchIsLoading = false;
      state.searchPage = nextPage;
      state.searchTotalPages = Math.min(res.total_pages || 1, MAX_DISCOVER_PAGES);
      state.searchLang = language;

      let addedItems = [];
      if (append) {
        const existingKeys = new Set(state.searchResults.map((x) => mediaKey(x)));
        (res.results || []).forEach((item) => {
          const k = mediaKey(item);
          if (!existingKeys.has(k)) {
            existingKeys.add(k);
            state.searchResults.push(item);
            addedItems.push(item);
          }
        });
      } else {
        state.searchResults = res.results || [];
        addedItems = state.searchResults;
      }

      paintSearchResults(append, addedItems);
    } catch (err) {
      if (reqId !== searchRequestId || state.currentView !== "search") return;
      state.searchIsLoading = false;
      if (append) {
        paintSearchLoadMore();
        showErrorToast(err);
      } else {
        area.innerHTML = `
          <div class="state-box">
            <h3>${escapeHtml(t("searchFailedTitle"))}</h3>
            <p>${escapeHtml(err)}</p>
          </div>
        `;
      }
    }
  }

  function paintSearchLoadMore() {
    const loadMoreArea = document.getElementById("search-load-more");
    if (!loadMoreArea) return;
    loadMoreArea.innerHTML = "";
    if (state.searchPage < state.searchTotalPages && state.searchResults.length > 0) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-dark btn-sm";
      btn.textContent = t("loadMore");
      btn.addEventListener("click", () => {
        executeSearch(state.searchQuery, true);
      });
      loadMoreArea.appendChild(btn);
    }
  }

  function paintSearchResults(append = false, addedItems = []) {
    const area = document.getElementById("search-results-area");
    const loadMoreArea = document.getElementById("search-load-more");
    if (!area) return;

    if (state.searchResults.length === 0) {
      if (loadMoreArea) loadMoreArea.innerHTML = "";
      area.innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("searchNoMatchesTitle"))}</h3>
          <p>${escapeHtml(t("searchNoMatchesDesc").replace("{q}", state.searchQuery.trim()))}</p>
        </div>
      `;
      return;
    }

    const existingGrid = append ? area.querySelector(".media-grid") : null;
    if (existingGrid) {
      const frag = document.createDocumentFragment();
      addedItems.forEach((item) => frag.appendChild(createMediaCard(item)));
      existingGrid.appendChild(frag);
    } else {
      const grid = document.createElement("div");
      grid.className = "media-grid";
      state.searchResults.forEach((item) => grid.appendChild(createMediaCard(item)));
      area.innerHTML = "";
      area.appendChild(grid);
    }

    paintSearchLoadMore();
  }

  // --- My List View ---
  function renderMyListView() {
    mainEl.innerHTML = `
      <div class="view-container">
        <div class="view-header">
          <h1 class="view-title">${escapeHtml(t("mylist"))}</h1>
        </div>
        <div id="mylist-area"></div>
      </div>
    `;

    const area = document.getElementById("mylist-area");
    if (state.myList.length === 0) {
      area.innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("listEmptyTitle"))}</h3>
          <p>${escapeHtml(t("listEmptyDesc"))}</p>
        </div>
      `;
      return;
    }

    const groups = [
      { label: t("movies"), items: state.myList.filter((item) => normalizeType(item.media_type) === "movie") },
      { label: t("tv"), items: state.myList.filter((item) => normalizeType(item.media_type) === "tv") },
      { label: t("anime"), items: state.myList.filter((item) => normalizeType(item.media_type) === "anime") },
    ];

    groups.forEach(({ label, items }) => {
      if (items.length === 0) return;
      const section = document.createElement("section");
      section.className = "section-block";
      section.innerHTML = `
        <div class="section-header">
          <h2 class="section-title">${escapeHtml(label)} <span class="section-count">${items.length}</span></h2>
        </div>
        <div class="media-grid"></div>
      `;
      const grid = section.querySelector(".media-grid");
      items.forEach((item) => grid.appendChild(createMediaCard(item)));
      area.appendChild(section);
    });
  }

  // --- Library View ---
  let isLibraryReordering = false;
  let suppressLibraryClickUntil = 0;
  let lastLibraryRefreshAt = 0;
  let libraryLoadInFlight = false;

  function loadLibraryOrder() {
    try {
      const raw = localStorage.getItem(LIBRARY_ORDER_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLibraryOrder(orderedIds) {
    try {
      localStorage.setItem(LIBRARY_ORDER_KEY, JSON.stringify(orderedIds));
    } catch {}
  }

  function sortLibraryItemsBySavedOrder(items) {
    const saved = loadLibraryOrder();
    if (!saved.length) return items;
    const rank = new Map(saved.map((id, idx) => [id, idx]));
    const inOrder = [];
    const unsaved = [];
    items.forEach((it) => {
      if (rank.has(it.id)) inOrder.push(it);
      else unsaved.push(it);
    });
    inOrder.sort((a, b) => rank.get(a.id) - rank.get(b.id));
    return [...unsaved, ...inOrder];
  }

  function startLibraryCardDragReorder(e, card) {
    if (e.button !== 0 || isLibraryReordering) return;
    if (e.target.closest(".lib-card-corner-btn")) return;

    const gridEl = card.parentElement;
    if (!gridEl) return;
    const initialCards = Array.from(gridEl.querySelectorAll(":scope > .library-card[data-lib-id]"));
    if (initialCards.length < 2) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const startScrollTop = mainEl.scrollTop;
    const fromIdx = initialCards.indexOf(card);
    if (fromIdx < 0) return;

    let activated = false;
    let targetIdx = fromIdx;
    let lastClientX = startX;
    let lastClientY = startY;
    let autoScrollRaf = null;
    let slotRects = [];

    const activateDrag = () => {
      activated = true;
      isLibraryReordering = true;

      const scrollNow = mainEl.scrollTop;
      slotRects = initialCards.map((c) => {
        const r = c.getBoundingClientRect();
        return {
          left: r.left,
          top: r.top + scrollNow,
          width: r.width,
          height: r.height,
        };
      });

      gridEl.classList.add("lib-grid-dragging");
      card.classList.add("lib-card-dragging");
      card.style.transition = "none";
      document.body.classList.add("dl-reordering-active");

      const shiftTransition = prefersReducedMotion()
        ? "none"
        : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)";
      initialCards.forEach((c, i) => {
        if (i !== fromIdx) {
          c.classList.add("lib-card-shifting");
          c.style.transition = shiftTransition;
          c.style.transform = "translate3d(0, 0, 0)";
        }
      });
    };

    const updateDragFrame = (clientX, clientY) => {
      if (!activated) return;
      const scrollDelta = mainEl.scrollTop - startScrollTop;
      const dx = clientX - startX;
      const dy = clientY - startY + scrollDelta;

      card.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.035)`;

      const dragCx = slotRects[fromIdx].left + dx + slotRects[fromIdx].width / 2;
      const dragCy = slotRects[fromIdx].top + dy + slotRects[fromIdx].height / 2;

      // Pick the grid slot whose center is closest to the dragged card's center
      let bestIdx = targetIdx;
      let bestDistSq = Infinity;
      for (let i = 0; i < slotRects.length; i++) {
        const sr = slotRects[i];
        const cx = sr.left + sr.width / 2;
        const cy = sr.top + sr.height / 2;
        const distSq = (dragCx - cx) ** 2 + (dragCy - cy) ** 2;
        if (distSq < bestDistSq) {
          bestDistSq = distSq;
          bestIdx = i;
        }
      }
      targetIdx = bestIdx;

      for (let i = 0; i < initialCards.length; i++) {
        if (i === fromIdx) continue;
        let destSlot = i;
        if (fromIdx < targetIdx && i > fromIdx && i <= targetIdx) {
          destSlot = i - 1;
        } else if (fromIdx > targetIdx && i >= targetIdx && i < fromIdx) {
          destSlot = i + 1;
        }
        const shiftX = slotRects[destSlot].left - slotRects[i].left;
        const shiftY = slotRects[destSlot].top - slotRects[i].top;
        initialCards[i].style.transform =
          shiftX === 0 && shiftY === 0
            ? "translate3d(0, 0, 0)"
            : `translate3d(${shiftX}px, ${shiftY}px, 0)`;
      }
    };

    const stopAutoScroll = () => {
      if (autoScrollRaf != null) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
    };

    const tickAutoScroll = () => {
      if (!activated) {
        autoScrollRaf = null;
        return;
      }
      const box = mainEl.getBoundingClientRect();
      const edge = 60;
      let speed = 0;
      if (lastClientY < box.top + edge) {
        speed = -Math.ceil(((box.top + edge - lastClientY) / edge) * 11);
      } else if (lastClientY > box.bottom - edge) {
        speed = Math.ceil(((lastClientY - (box.bottom - edge)) / edge) * 11);
      }

      if (speed !== 0) {
        const before = mainEl.scrollTop;
        mainEl.scrollTop = before + speed;
        if (mainEl.scrollTop !== before) {
          updateDragFrame(lastClientX, lastClientY);
        }
        autoScrollRaf = requestAnimationFrame(tickAutoScroll);
      } else {
        autoScrollRaf = null;
      }
    };

    const detachListeners = () => {
      stopAutoScroll();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
      document.removeEventListener("keydown", onKeyDown);
    };

    const clearAllDragStyles = () => {
      gridEl.classList.remove("lib-grid-dragging");
      document.body.classList.remove("dl-reordering-active");
      initialCards.forEach((c) => {
        c.classList.remove("lib-card-dragging", "lib-card-shifting");
        c.style.transition = "none";
        c.style.transform = "";
      });
      void gridEl.offsetHeight;
      initialCards.forEach((c) => {
        c.style.transition = "";
      });
    };

    const onMove = (ev) => {
      lastClientX = ev.clientX;
      lastClientY = ev.clientY;
      if (!activated) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
        activateDrag();
      }
      ev.preventDefault();
      updateDragFrame(ev.clientX, ev.clientY);
      if (autoScrollRaf == null) {
        autoScrollRaf = requestAnimationFrame(tickAutoScroll);
      }
    };

    const onUp = async () => {
      detachListeners();
      if (!activated) return;

      suppressLibraryClickUntil = Date.now() + 260;

      const finalDx = slotRects[targetIdx].left - slotRects[fromIdx].left;
      const finalDy = slotRects[targetIdx].top - slotRects[fromIdx].top;

      if (!prefersReducedMotion()) {
        card.style.transition = "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
        card.style.transform = `translate3d(${finalDx}px, ${finalDy}px, 0) scale(1)`;
        await waitForTransitionEnd(card, 220);
      }

      initialCards.forEach((c) => {
        c.style.transition = "none";
      });

      if (targetIdx !== fromIdx) {
        if (targetIdx > fromIdx) {
          gridEl.insertBefore(card, initialCards[targetIdx].nextSibling);
        } else {
          gridEl.insertBefore(card, initialCards[targetIdx]);
        }
        const orderedIds = Array.from(
          gridEl.querySelectorAll(":scope > .library-card[data-lib-id]")
        ).map((c) => c.dataset.libId);
        saveLibraryOrder(orderedIds);
      }

      clearAllDragStyles();
      isLibraryReordering = false;
    };

    const onCancel = async () => {
      detachListeners();
      if (!activated) return;

      suppressLibraryClickUntil = Date.now() + 200;

      if (!prefersReducedMotion()) {
        const settle = "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)";
        initialCards.forEach((c) => {
          c.style.transition = settle;
          c.style.transform = "translate3d(0, 0, 0)";
        });
        await waitForTransitionEnd(card, 200);
      }

      clearAllDragStyles();
      isLibraryReordering = false;
    };

    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        onCancel();
      }
    };

    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onCancel);
    document.addEventListener("keydown", onKeyDown);
  }

  function updateLibraryCardBadge(card, item) {
    const isEpisodic = item.media_type === "tv" || item.media_type === "anime" || (item.files?.length || 0) > 1;
    const { watched, total } = getLibraryWatchedStats(item);
    const posterWrap = card.querySelector(".poster-wrap");
    if (!posterWrap) return;

    const allWatched = total > 0 && watched === total;
    const eyeBtn = posterWrap.querySelector(".lib-card-eye-btn");
    if (eyeBtn) {
      eyeBtn.classList.toggle("is-watched", allWatched);
      eyeBtn.setAttribute("aria-pressed", allWatched ? "true" : "false");
    }

    if (isEpisodic) {
      card.classList.toggle("is-watched", allWatched);
      let counterEl = posterWrap.querySelector(".lib-progress-badge");
      if (!counterEl) {
        counterEl = document.createElement("div");
        counterEl.className = "lib-progress-badge";
        posterWrap.appendChild(counterEl);
      }
      counterEl.classList.toggle("all-watched", allWatched);
      counterEl.textContent = t("libWatchedCount")
        .replace("{w}", String(watched))
        .replace("{t}", String(total));
    } else {
      const movieWatched = total > 0 && watched > 0;
      syncCardWatchedState(card, movieWatched);
    }
  }

  function createLibraryCard(item) {
    const card = document.createElement("div");
    card.className = "media-card library-card";
    card.dataset.libId = item.id;

    const files = Array.isArray(item.files) ? item.files : [];
    const isEpisodic = item.media_type === "tv" || item.media_type === "anime" || files.length > 1;
    const posterUrl = sanitizeImageUrl(item.poster_url) || null;
    const subLabel = isEpisodic
      ? t("libEpisodesCount").replace("{n}", String(files.length))
      : formatBytes(item.total_size);

    card.innerHTML = `
      <div class="poster-wrap">
        ${
          posterUrl
            ? `<img class="poster-img" src="${escapeHtml(posterUrl)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" draggable="false" />`
            : `<div class="poster-placeholder">${escapeHtml(item.title)}</div>`
        }
        <div class="lib-card-overlay">
          <button
            type="button"
            class="lib-card-corner-btn lib-card-folder-btn"
            title="${escapeHtml(t("dlOpenFolder"))}"
            aria-label="${escapeHtml(t("dlOpenFolder"))}"
          >${DL_FOLDER_SVG}</button>
          <button
            type="button"
            class="lib-card-corner-btn lib-card-eye-btn"
            title="${escapeHtml(t("libMarkWatched"))}"
            aria-label="${escapeHtml(t("libMarkWatched"))}"
          >${WATCHED_EYE_SVG}</button>
          <button
            type="button"
            class="lib-card-corner-btn lib-card-mobile-btn"
            title="Cinesoft Mobile'a Gönder"
            aria-label="Cinesoft Mobile'a Gönder"
          ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg></button>
          <button
            type="button"
            class="lib-card-corner-btn lib-card-sub-btn"
            title="${escapeHtml(t("libSubtitles"))}"
            aria-label="${escapeHtml(t("libSubtitles"))}"
          >${SUBTITLE_CC_SVG}</button>
          <button
            type="button"
            class="lib-card-play-btn"
            title="${escapeHtml(t("libOpenFile"))}"
            aria-label="${escapeHtml(t("libOpenFile"))}"
          >${DL_PLAY_SVG}</button>
        </div>
      </div>
      <div class="card-info">
        <div class="card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
        <div class="card-year">${escapeHtml(subLabel)}</div>
      </div>
    `;

    updateLibraryCardBadge(card, item);

    const openPrimary = async () => {
      if (isLibraryReordering || Date.now() < suppressLibraryClickUntil) return;
      if (isEpisodic) {
        openLibraryItemModal(item, () => {
          updateLibraryCardBadge(card, item);
        });
      } else if (files[0]?.path) {
        const primaryFile = files[0];
        if (state.settings.useBuiltinPlayer !== false && window.CinesoftStreamPlayer) {
          window.CinesoftStreamPlayer.startFromLocalFile(primaryFile.path, {
            title: item.title || primaryFile.name,
            fileName: primaryFile.name,
            fileSize: primaryFile.size || 0,
            mediaType: item.media_type || "movie",
            season: primaryFile.season ?? null,
            episode: primaryFile.episode ?? null,
            imdbId: item.imdb_id || null,
            tmdbId: item.tmdb_id || null,
            posterUrl: resolveImg(item.poster_path, "w342") || "",
            backdropUrl: resolveImg(item.backdrop_path || item.poster_path, "w780") || "",
            preferredLang: state.settings.language,
          });
        } else {
          try {
            await invoke("library_open_file", { path: primaryFile.path });
          } catch (err) {
            showErrorToast(err);
          }
        }
      }
    };

    card.addEventListener("pointerdown", (e) => {
      startLibraryCardDragReorder(e, card);
    });

    card.querySelector(".lib-card-play-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openPrimary();
    });

    card.querySelector(".lib-card-folder-btn")?.addEventListener("click", async (e) => {
      e.stopPropagation();
      const folderPath = files[0]?.output_folder || item.output_folder;
      if (!folderPath) return;
      try {
        await invoke("library_open_folder", { path: folderPath });
      } catch (err) {
        showErrorToast(err);
      }
    });

    card.querySelector(".lib-card-eye-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (files.length === 0) return;
      const { watched, total } = getLibraryWatchedStats(item);
      const nextWatched = !(total > 0 && watched === total);
      files.forEach((f) => setLibraryFileWatched(f.path, nextWatched));
      updateLibraryCardBadge(card, item);
    });

    card.querySelector(".lib-card-mobile-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (files.length === 0) return;
      openMobileSendModal({ item, files });
    });

    card.querySelector(".lib-card-sub-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (files.length === 0) return;
      if (isEpisodic && files.length > 1) {
        openLibraryItemModal(item, () => {
          updateLibraryCardBadge(card, item);
        });
      } else {
        openSubtitleDownloadModal({ item, file: files[0] });
      }
    });

    card.addEventListener("click", (e) => {
      e.stopPropagation();
      openPrimary();
    });

    return card;
  }

  function openMobileSendModal({ item, files }) {
    const phoneIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`;
    const sendIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`;

    const mediaTitle = item.title || files[0]?.file_name || "Media";
    const totalBytes = files.reduce((acc, f) => acc + (Number(f.size) || 0), 0);
    const fileSummary = `${t("bridgeSendFileCount", { count: files.length })}${totalBytes > 0 ? ` · ${formatBytes(totalBytes)}` : ""}`;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-top";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-sm mobile-send-modal">
        <div class="modal-header mobile-send-header">
          <div class="mobile-send-header-left">
            <div class="mobile-send-header-icon">${phoneIcon}</div>
            <div class="mobile-send-header-text">
              <div class="modal-title">${escapeHtml(t("bridgeSendTitle"))}</div>
              <div class="mobile-send-subtitle" title="${escapeHtml(mediaTitle)}">${escapeHtml(mediaTitle)} · ${escapeHtml(fileSummary)}</div>
            </div>
          </div>
          <button class="modal-close-btn" id="mobile-send-close" aria-label="${escapeHtml(t("playerClose"))}">×</button>
        </div>
        <div class="modal-body mobile-send-body" id="mobile-send-body">
          ${spinnerHtml(t("bridgeSendChecking"))}
        </div>
      </div>
    `;

    let refreshTimer = null;
    let isSending = false;

    const close = () => {
      if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
      }
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#mobile-send-close")?.addEventListener("click", close);
    document.body.appendChild(overlay);

    const bodyEl = overlay.querySelector("#mobile-send-body");

    const sendToDevice = async (device) => {
      if (isSending) return;
      isSending = true;
      try {
        await invoke("bridge_push_to_mobile", {
          title: mediaTitle,
          mediaType: item.media_type || "movie",
          filePaths: files.map((f) => f.path),
          targetDeviceId: device.id,
        });
        showToast(
          device.online
            ? t("bridgeSendSentToast", { device: device.name, title: mediaTitle })
            : t("bridgeSendQueuedToast", { device: device.name, title: mediaTitle })
        );
        close();
      } catch (err) {
        isSending = false;
        showErrorToast(err);
      }
    };

    const renderDevices = async () => {
      if (!overlay.isConnected || !bodyEl || isSending) return;
      try {
        const st = await invoke("bridge_get_status");
        if (!overlay.isConnected || !bodyEl || isSending) return;

        if (!st.running) {
          bodyEl.innerHTML = `
            <div class="mobile-send-empty">
              <div class="mobile-send-empty-title">${escapeHtml(t("bridgeSendOffTitle"))}</div>
              <div class="mobile-send-empty-desc">${escapeHtml(t("bridgeSendOffDesc"))}</div>
              <button type="button" class="btn btn-primary btn-sm" id="mobile-send-start-bridge">${escapeHtml(t("bridgeSendStartBtn"))}</button>
            </div>
          `;
          bodyEl.querySelector("#mobile-send-start-bridge")?.addEventListener("click", async () => {
            try {
              await invoke("bridge_start");
              renderDevices();
            } catch (err) {
              showErrorToast(err);
            }
          });
          return;
        }

        const devices = Array.isArray(st.devices) ? st.devices : [];
        if (devices.length === 0) {
          const formatPairCountdown = (secs) => {
            const m = Math.floor(secs / 60);
            const s = secs % 60;
            return `${m}:${String(s).padStart(2, "0")}`;
          };
          bodyEl.innerHTML = `
            <div class="mobile-send-empty">
              <div class="mobile-send-empty-title">${escapeHtml(t("bridgeSendNoDevicesTitle"))}</div>
              <div class="mobile-send-empty-desc">${escapeHtml(
                st.pairing_active
                  ? t("bridgeSendNoDevicesActiveDesc")
                  : t("bridgeSendNoDevicesClosedDesc")
              )}</div>
              <div class="mobile-send-pair-info">
                <span class="bridge-addr-pill">${escapeHtml(st.ip)}:${st.port}</span>
                ${
                  st.pairing_active
                    ? `<span class="mobile-send-pin-pill">PIN: <strong>${escapeHtml(st.pin)}</strong> (${formatPairCountdown(st.pairing_expires_in_secs || 0)})</span>`
                    : `<button type="button" class="btn btn-primary btn-sm" id="mobile-send-open-pair">${escapeHtml(t("bridgeSendCreatePinBtn"))}</button>`
                }
              </div>
            </div>
          `;
          bodyEl.querySelector("#mobile-send-open-pair")?.addEventListener("click", async () => {
            try {
              await invoke("bridge_regenerate_pin");
              renderDevices();
            } catch (err) {
              showErrorToast(err);
            }
          });
          return;
        }

        const onlineDevices = devices.filter((d) => d.online);
        const offlineDevices = devices.filter((d) => !d.online);

        const renderRow = (d) => `
          <button type="button" class="mobile-device-row ${d.online ? "is-online" : "is-offline"}" data-device-id="${escapeHtml(d.id)}">
            <div class="mobile-device-icon">${phoneIcon}</div>
            <div class="mobile-device-info">
              <div class="mobile-device-name">${escapeHtml(d.name)}</div>
              <div class="mobile-device-status">
                <span class="mobile-status-dot ${d.online ? "online" : "offline"}"></span>
                <span>${escapeHtml(d.online ? t("bridgeDeviceOnline") : t("bridgeDeviceOffline"))}</span>
              </div>
            </div>
            <span class="mobile-device-action">${sendIcon}<span>${escapeHtml(t("bridgeSendAction"))}</span></span>
          </button>
        `;

        let html = "";
        if (onlineDevices.length === 0) {
          html += `
            <div class="mobile-send-hint">
              ${t("bridgeNoOnlineHint")}
            </div>
          `;
        }
        html += `<div class="mobile-device-list">`;
        html += onlineDevices.map(renderRow).join("");
        html += offlineDevices.map(renderRow).join("");
        html += `</div>`;

        bodyEl.innerHTML = html;

        bodyEl.querySelectorAll(".mobile-device-row").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.deviceId;
            const dev = devices.find((x) => x.id === id);
            if (dev) sendToDevice(dev);
          });
        });
      } catch (err) {
        if (!overlay.isConnected || !bodyEl) return;
        bodyEl.innerHTML = `
          <div class="mobile-send-empty">
            <div class="mobile-send-empty-title">${escapeHtml(t("bridgeFetchDevicesErrTitle"))}</div>
            <div class="mobile-send-empty-desc">${escapeHtml(err?.message || String(err))}</div>
          </div>
        `;
      }
    };

    renderDevices();
    refreshTimer = setInterval(renderDevices, 2500);
  }

  function openLibraryItemModal(item, onUpdated) {
    const files = Array.isArray(item.files) ? item.files : [];
    const isEpisodic = item.media_type === "tv" || item.media_type === "anime" || files.length > 1;
    const posterUrl = sanitizeImageUrl(item.poster_url) || null;
    const checkSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-top";
    overlay.innerHTML = `
      <div class="modal-panel ${isEpisodic ? "modal-panel-md" : "modal-panel-sm"} lib-modal-panel">
        <div class="modal-header lib-modal-header">
          ${
            posterUrl
              ? `<div class="lib-modal-header-bg" style="background-image: url('${escapeHtml(posterUrl)}')"></div>`
              : ""
          }
          <div class="lib-modal-head-left">
            <div class="lib-modal-poster">
              ${
                posterUrl
                  ? `<img src="${escapeHtml(posterUrl)}" alt="${escapeHtml(item.title)}" decoding="async" />`
                  : `<div class="dl-poster-placeholder">${DL_POSTER_FALLBACK_SVG}</div>`
              }
            </div>
            <div class="lib-modal-head-info">
              <div class="modal-title lib-modal-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
              <div class="lib-modal-sub" id="lib-modal-sub"></div>
              ${
                isEpisodic
                  ? `<div class="lib-modal-progress-track"><div class="lib-modal-progress-fill" id="lib-modal-progress-fill"></div></div>`
                  : ""
              }
            </div>
          </div>
          <div class="lib-modal-head-right">
            ${
              isEpisodic
                ? `<button type="button" class="btn btn-dark btn-sm lib-head-folder-btn" id="lib-open-folder-btn" title="${escapeHtml(t("dlOpenFolder"))}">
                    ${DL_FOLDER_SVG}
                    <span>${escapeHtml(t("dlOpenFolder"))}</span>
                  </button>`
                : ""
            }
            <button class="modal-close-btn lib-modal-close-btn" id="lib-modal-close" aria-label="Close">×</button>
          </div>
        </div>
        <div class="modal-body lib-modal-body" id="lib-modal-body"></div>
      </div>
    `;

    const close = () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape" && !document.querySelector(".modal-overlay-sub")) close();
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#lib-modal-close").addEventListener("click", close);

    const subEl = overlay.querySelector("#lib-modal-sub");
    const progressFillEl = overlay.querySelector("#lib-modal-progress-fill");
    const bodyEl = overlay.querySelector("#lib-modal-body");

    const openFilePath = async (filePath) => {
      const matchedFile = files.find((f) => f.path === filePath) || null;
      if (state.settings.useBuiltinPlayer !== false && window.CinesoftStreamPlayer) {
        const epSuffix =
          matchedFile?.season != null && matchedFile?.episode != null
            ? ` · S${String(matchedFile.season).padStart(2, "0")}E${String(matchedFile.episode).padStart(2, "0")}`
            : "";
        window.CinesoftStreamPlayer.startFromLocalFile(filePath, {
          title: `${item.title || ""}${epSuffix}`.trim() || matchedFile?.name || "Video",
          fileName: matchedFile?.name || "",
          fileSize: matchedFile?.size || 0,
          mediaType: item.media_type || "movie",
          season: matchedFile?.season ?? null,
          episode: matchedFile?.episode ?? null,
          imdbId: item.imdb_id || null,
          tmdbId: item.tmdb_id || null,
          posterUrl: resolveImg(item.poster_path, "w342") || "",
          backdropUrl: resolveImg(item.backdrop_path || item.poster_path, "w780") || "",
          preferredLang: state.settings.language,
          onBeforeOpen: close,
        });
        return;
      }
      try {
        await invoke("library_open_file", { path: filePath });
      } catch (err) {
        showErrorToast(err);
      }
    };

    const openFolderPath = async (folderPath) => {
      try {
        await invoke("library_open_folder", { path: folderPath });
      } catch (err) {
        showErrorToast(err);
      }
    };

    const syncHeaderSub = () => {
      if (!subEl) return;
      if (isEpisodic) {
        const { watched, total } = getLibraryWatchedStats(item);
        const pct = total > 0 ? Math.round((watched / total) * 100) : 0;
        subEl.innerHTML = `
          <span class="lib-meta-chip${total > 0 && watched === total ? " is-complete" : ""}">${escapeHtml(
            t("libWatchedCount").replace("{w}", String(watched)).replace("{t}", String(total))
          )}</span>
          <span class="lib-meta-dot">•</span>
          <span>${escapeHtml(formatBytes(item.total_size))}</span>
        `;
        if (progressFillEl) {
          progressFillEl.style.width = `${pct}%`;
        }
      } else {
        subEl.textContent = `${t("movieLabel")} · ${formatBytes(item.total_size)}`;
      }
    };

    syncHeaderSub();

    if (!isEpisodic && files.length > 0) {
      const file = files[0];
      const watched = isLibraryFileWatched(file.path);
      const cleanName = cleanLibraryFileName(file.file_name);

      bodyEl.innerHTML = `
        <div class="lib-movie-file-box">
          <div class="lib-movie-file-label">${escapeHtml(t("libMovieFile"))}</div>
          <div class="lib-movie-file-name" title="${escapeHtml(file.file_name)}">${escapeHtml(cleanName)}</div>
          ${
            cleanName !== file.file_name
              ? `<div class="lib-movie-file-raw" title="${escapeHtml(file.file_name)}">${escapeHtml(file.file_name)}</div>`
              : ""
          }
          <div class="lib-movie-file-meta">${escapeHtml(formatBytes(file.size))}</div>
        </div>
        <div class="lib-movie-actions">
          <label class="lib-watched-check${watched ? " is-checked" : ""}" id="lib-movie-watched-label">
            <input type="checkbox" id="lib-movie-watched-cb" ${watched ? "checked" : ""} />
            <span>${escapeHtml(t("libMarkWatched"))}</span>
          </label>
          <div class="lib-movie-action-btns">
            <button type="button" class="btn btn-dark btn-sm lib-icon-btn" id="lib-movie-sub-btn">
              ${SUBTITLE_CC_SVG}
              <span>${escapeHtml(t("libSubtitles"))}</span>
            </button>
            <button type="button" class="btn btn-dark btn-sm lib-icon-btn" id="lib-movie-folder-btn">
              ${DL_FOLDER_SVG}
              <span>${escapeHtml(t("dlOpenFolder"))}</span>
            </button>
            <button type="button" class="btn btn-primary btn-sm lib-icon-btn" id="lib-movie-open-btn">
              ${DL_PLAY_SVG}
              <span>${escapeHtml(t("libOpenFile"))}</span>
            </button>
          </div>
        </div>
      `;

      const cb = bodyEl.querySelector("#lib-movie-watched-cb");
      const label = bodyEl.querySelector("#lib-movie-watched-label");
      cb.addEventListener("change", () => {
        setLibraryFileWatched(file.path, cb.checked);
        label.classList.toggle("is-checked", cb.checked);
        onUpdated?.();
      });

      bodyEl.querySelector("#lib-movie-sub-btn").addEventListener("click", () => {
        openSubtitleDownloadModal({ item, file });
      });
      bodyEl.querySelector("#lib-movie-open-btn").addEventListener("click", () => {
        openFilePath(file.path);
      });
      bodyEl.querySelector("#lib-movie-folder-btn").addEventListener("click", () => {
        openFolderPath(file.output_folder || item.output_folder);
      });
    } else {
      overlay.querySelector("#lib-open-folder-btn")?.addEventListener("click", () => {
        openFolderPath(item.output_folder);
      });

      const listEl = document.createElement("div");
      listEl.className = "lib-episodes-list";

      const distinctSeasons = new Set(
        files.map((f) => (typeof f.season === "number" ? f.season : null)).filter((s) => s !== null)
      );
      const showSeasonDividers = distinctSeasons.size > 1;
      let lastSeason = null;

      files.forEach((file) => {
        if (showSeasonDividers && typeof file.season === "number" && file.season !== lastSeason) {
          lastSeason = file.season;
          const divider = document.createElement("div");
          divider.className = "lib-season-divider";
          divider.textContent = `${t("seasonLabel")} ${file.season}`;
          listEl.appendChild(divider);
        }

        const watched = isLibraryFileWatched(file.path);
        const epBadge = formatEpisodeBadge(file);
        const cleanName = cleanLibraryFileName(file.file_name);
        const primaryTitle =
          typeof file.season === "number" && typeof file.episode === "number"
            ? `${t("seasonLabel")} ${file.season} · ${t("episodeLabel")} ${file.episode}`
            : typeof file.episode === "number"
            ? `${t("episodeLabel")} ${file.episode}`
            : cleanName;

        const row = document.createElement("div");
        row.className = `lib-ep-row${watched ? " is-watched" : ""}`;
        row.innerHTML = `
          <button
            type="button"
            class="lib-ep-check-btn${watched ? " is-checked" : ""}"
            title="${escapeHtml(t("libMarkWatched"))}"
            aria-label="${escapeHtml(t("libMarkWatched"))}"
            aria-pressed="${watched ? "true" : "false"}"
          >${checkSvg}</button>
          <div class="lib-ep-info">
            <div class="lib-ep-title-row">
              ${epBadge ? `<span class="lib-ep-badge">${escapeHtml(epBadge)}</span>` : ""}
              <span class="lib-ep-name" title="${escapeHtml(file.file_name)}">${escapeHtml(primaryTitle)}</span>
            </div>
            <div class="lib-ep-sub-row">
              <span class="lib-ep-size">${escapeHtml(formatBytes(file.size))}</span>
              ${
                primaryTitle !== cleanName
                  ? `<span class="lib-meta-dot">•</span><span class="lib-ep-filename" title="${escapeHtml(file.file_name)}">${escapeHtml(cleanName)}</span>`
                  : ""
              }
            </div>
          </div>
          <div class="lib-ep-actions">
            <button type="button" class="lib-ep-sub-btn" title="${escapeHtml(t("libSubtitles"))}" aria-label="${escapeHtml(t("libSubtitles"))}">
              ${SUBTITLE_CC_SVG}
              <span>${escapeHtml(t("libSubtitles"))}</span>
            </button>
            <button type="button" class="lib-ep-open-btn" title="${escapeHtml(t("libOpenFile"))}">
              ${DL_PLAY_SVG}
              <span>${escapeHtml(t("libOpenFile"))}</span>
            </button>
          </div>
        `;

        const checkBtn = row.querySelector(".lib-ep-check-btn");
        checkBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const next = !isLibraryFileWatched(file.path);
          setLibraryFileWatched(file.path, next);
          row.classList.toggle("is-watched", next);
          checkBtn.classList.toggle("is-checked", next);
          checkBtn.setAttribute("aria-pressed", next ? "true" : "false");
          syncHeaderSub();
          onUpdated?.();
        });

        row.querySelector(".lib-ep-sub-btn").addEventListener("click", (e) => {
          e.stopPropagation();
          openSubtitleDownloadModal({ item, file });
        });

        row.querySelector(".lib-ep-open-btn").addEventListener("click", (e) => {
          e.stopPropagation();
          openFilePath(file.path);
        });

        row.addEventListener("dblclick", () => {
          openFilePath(file.path);
        });

        listEl.appendChild(row);
      });

      bodyEl.appendChild(listEl);
    }

    document.body.appendChild(overlay);
  }

  const libraryImdbCache = new Map();

  function openSubtitleDownloadModal({ item, file }) {
    if (!item || !file?.path) return;

    const epBadge = formatEpisodeBadge(file);
    const heading = epBadge
      ? `${t("libSubTitle")} — ${item.title} · ${epBadge}`
      : `${t("libSubTitle")} — ${item.title}`;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-sub";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-md sub-modal-panel">
        <div class="modal-header">
          <div class="sub-modal-head-info">
            <div class="modal-title" title="${escapeHtml(heading)}">${escapeHtml(heading)}</div>
            <div class="sub-modal-filename" title="${escapeHtml(file.file_name)}">${escapeHtml(file.file_name)}</div>
          </div>
          <button class="modal-close-btn" id="sub-modal-close" aria-label="Close">×</button>
        </div>
        <div class="sub-modal-toolbar" id="sub-modal-toolbar" hidden>
          <div class="sub-toolbar-left">
            <span class="filter-label">${escapeHtml(t("libSubLanguage"))}</span>
            <div id="sub-lang-slot"></div>
          </div>
          <div class="sub-toolbar-right" id="sub-toolbar-right"></div>
        </div>
        <div class="sub-local-bar" id="sub-local-bar" hidden></div>
        <div class="modal-body sub-modal-body" id="sub-modal-body">
          ${spinnerHtml(t("libSubLoading"))}
        </div>
        <div class="sub-modal-footer" id="sub-modal-footer" hidden>
          <span>${escapeHtml(t("libSubSyncHint"))}</span>
        </div>
      </div>
    `;

    let closed = false;
    const close = () => {
      closed = true;
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#sub-modal-close").addEventListener("click", close);
    document.body.appendChild(overlay);

    const toolbarEl = overlay.querySelector("#sub-modal-toolbar");
    const langSlotEl = overlay.querySelector("#sub-lang-slot");
    const toolbarRightEl = overlay.querySelector("#sub-toolbar-right");
    const localBarEl = overlay.querySelector("#sub-local-bar");
    const bodyEl = overlay.querySelector("#sub-modal-body");
    const footerEl = overlay.querySelector("#sub-modal-footer");

    let allCandidates = [];
    let localSubtitles = [];
    let selectedLang = (state.settings.language || "en").toLowerCase();
    let savedSubtitleUrl = null;

    const renderLocalBar = () => {
      if (!localSubtitles || localSubtitles.length === 0) {
        localBarEl.hidden = true;
        localBarEl.innerHTML = "";
        return;
      }
      localBarEl.hidden = false;
      localBarEl.innerHTML = `
        <span class="sub-local-label">${escapeHtml(t("libSubSavedLocal"))}</span>
        <div class="sub-local-chips">
          ${localSubtitles
            .map(
              (sub) =>
                `<span class="sub-local-chip" title="${escapeHtml(sub.file_name)}">${escapeHtml(
                  sub.lang_code ? sub.lang_code.toUpperCase() : "SRT"
                )} · ${escapeHtml(sub.file_name)}</span>`
            )
            .join("")}
        </div>
      `;
    };

    const renderCandidates = () => {
      const filtered = allCandidates.filter((c) => c.lang_code === selectedLang);
      if (filtered.length === 0) {
        bodyEl.innerHTML = `
          <div class="state-box">
            <h3>${escapeHtml(t("libSubNoResults"))}</h3>
            <p>${escapeHtml(t("libSubNoLangResults"))}</p>
          </div>
        `;
        return;
      }

      const listEl = document.createElement("div");
      listEl.className = "sub-list";

      filtered.forEach((cand) => {
        const badgeText =
          cand.match_quality === "hash"
            ? t("libSubMatchHash")
            : cand.match_quality === "best"
            ? t("libSubMatchBest")
            : cand.match_quality === "mismatch"
            ? t("libSubMatchMismatch")
            : t("libSubMatchAlt").replace("{n}", String(cand.rank));

        const badgeClass =
          cand.match_quality === "hash"
            ? "sub-match-badge is-hash"
            : cand.match_quality === "best"
            ? "sub-match-badge is-best"
            : cand.match_quality === "mismatch"
            ? "sub-match-badge is-mismatch"
            : "sub-match-badge";

        const metaTags = [cand.release_format, cand.release_group, cand.fps]
          .filter(Boolean)
          .map((tag) => `<span class="sub-meta-tag">${escapeHtml(tag)}</span>`)
          .join("");

        const row = document.createElement("div");
        row.className = "sub-row";
        row.innerHTML = `
          <div class="sub-row-info">
            <div class="sub-row-filename" title="${escapeHtml(cand.file_name)}">${escapeHtml(cand.file_name)}</div>
            <div class="sub-row-top">
              <span class="sub-rank-num">#${cand.rank}</span>
              <span class="${badgeClass}">${escapeHtml(badgeText)}</span>
              ${metaTags}
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm sub-dl-btn${
            cand.url === savedSubtitleUrl ? " is-saved" : ""
          }">
            <span>${escapeHtml(
              cand.url === savedSubtitleUrl
                ? `✓ ${t("libSubDownloadedBtn")}`
                : t("libSubDownloadBtn")
            )}</span>
          </button>
        `;

        const dlBtn = row.querySelector(".sub-dl-btn");
        dlBtn.addEventListener("click", async () => {
          if (dlBtn.disabled) return;
          dlBtn.disabled = true;
          dlBtn.textContent = t("libSubDownloading");
          try {
            const res = await invoke("library_download_subtitle", {
              videoPath: file.path,
              subtitleUrl: cand.url,
              langCode: cand.lang_code,
            });
            if (closed) return;
            savedSubtitleUrl = cand.url;
            listEl.querySelectorAll(".sub-dl-btn.is-saved").forEach((otherBtn) => {
              if (otherBtn !== dlBtn) {
                otherBtn.classList.remove("is-saved");
                otherBtn.disabled = false;
                otherBtn.textContent = t("libSubDownloadBtn");
              }
            });
            dlBtn.disabled = false;
            dlBtn.classList.add("is-saved");
            dlBtn.textContent = `✓ ${t("libSubDownloadedBtn")}`;
            showToast(t("libSubSavedToast").replace("{file}", res.file_name));

            // Refresh local subtitles list
            try {
              const updatedLocal = await invoke("library_list_local_subtitles", {
                videoPath: file.path,
              });
              if (!closed && Array.isArray(updatedLocal)) {
                localSubtitles = updatedLocal;
                renderLocalBar();
              }
            } catch {
              // ignore refresh error
            }
          } catch (err) {
            if (closed) return;
            dlBtn.disabled = false;
            dlBtn.textContent = t("libSubDownloadBtn");
            showErrorToast(err);
          }
        });

        listEl.appendChild(row);
      });

      bodyEl.innerHTML = "";
      bodyEl.appendChild(listEl);
    };

    const loadSubtitles = async () => {
      try {
        const cachedImdb = libraryImdbCache.get(item.id) || null;
        const result = await invoke("library_search_subtitles", {
          videoPath: file.path,
          title: item.title,
          mediaType: item.media_type,
          season: typeof file.season === "number" ? file.season : null,
          episode: typeof file.episode === "number" ? file.episode : null,
          imdbId: cachedImdb || item.imdb_id || null,
          tmdbId: typeof item.tmdb_id === "number" ? item.tmdb_id : null,
        });
        if (closed) return;

        if (result.imdb_id) {
          libraryImdbCache.set(item.id, result.imdb_id);
        }

        allCandidates = Array.isArray(result.candidates) ? result.candidates : [];
        localSubtitles = Array.isArray(result.local_subtitles) ? result.local_subtitles : [];
        renderLocalBar();

        if (allCandidates.length === 0) {
          bodyEl.innerHTML = `
            <div class="state-box">
              <h3>${escapeHtml(t("libSubNoResults"))}</h3>
              <p>${escapeHtml(t("libSubNoResultsDesc"))}</p>
            </div>
          `;
          return;
        }

        // Build language list with counts, prioritizing app language + common languages
        const langMap = new Map();
        allCandidates.forEach((c) => {
          const prev = langMap.get(c.lang_code);
          if (prev) {
            prev.count += 1;
          } else {
            langMap.set(c.lang_code, { code: c.lang_code, label: c.lang_label, count: 1 });
          }
        });

        const preferredOrder = [state.settings.language || "en", "tr", "en", "es", "de", "fr"];
        const langOptions = Array.from(langMap.values()).sort((a, b) => {
          const ia = preferredOrder.indexOf(a.code);
          const ib = preferredOrder.indexOf(b.code);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.label.localeCompare(b.label);
        });

        if (!langMap.has(selectedLang)) {
          selectedLang = langOptions[0].code;
        }

        langSlotEl.innerHTML = "";
        langSlotEl.appendChild(
          createCustomDropdown({
            options: langOptions.map((l) => ({
              label: `${l.label} (${l.count})`,
              value: l.code,
            })),
            value: selectedLang,
            minWidth: "200px",
            onChange: (val) => {
              selectedLang = val;
              renderCandidates();
            },
          })
        );

        const hasHashMatch = allCandidates.some((c) => c.match_quality === "hash");
        toolbarRightEl.innerHTML = hasHashMatch && result.video_hash
          ? `<span class="sub-hash-pill" title="OpenSubtitles Hash: ${escapeHtml(result.video_hash)}">● ${escapeHtml(
              t("libSubHashActive")
            )}</span>`
          : "";

        toolbarEl.hidden = false;
        footerEl.hidden = false;
        renderCandidates();
      } catch (err) {
        if (closed) return;
        bodyEl.innerHTML = `
          <div class="state-box">
            <h3>${escapeHtml(t("libSubNoResults"))}</h3>
            <p>${escapeHtml(String(err))}</p>
          </div>
        `;
      }
    };

    loadSubtitles();
  }

  async function renderLibraryView(silent = false) {
    if (silent && libraryLoadInFlight) return;
    let area = document.getElementById("library-area");
    if (!silent || !area) {
      mainEl.innerHTML = `
        <div class="view-container">
          <div class="view-header">
            <h1 class="view-title">${escapeHtml(t("library"))}</h1>
          </div>
          <div id="library-area">${spinnerHtml("Loading library...")}</div>
        </div>
      `;
      area = document.getElementById("library-area");
    }

    libraryLoadInFlight = true;
    try {
      const items = await invoke("library_list", { language: getTmdbLanguage() });
      lastLibraryRefreshAt = Date.now();
      if (state.currentView !== "library" || !area || !area.isConnected || isLibraryReordering) return;

      if (!items || items.length === 0) {
        area.innerHTML = `
          <div class="state-box">
            <h3>${escapeHtml(t("libEmptyTitle"))}</h3>
            <p>${escapeHtml(t("libEmptyDesc"))}</p>
          </div>
        `;
        return;
      }

      const sortedItems = sortLibraryItemsBySavedOrder(items);
      const grid = document.createElement("div");
      grid.className = "media-grid";
      sortedItems.forEach((item) => grid.appendChild(createLibraryCard(item)));
      area.innerHTML = "";
      area.appendChild(grid);
    } catch (err) {
      lastLibraryRefreshAt = Date.now();
      if (state.currentView !== "library" || !area || !area.isConnected) return;
      area.innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("library"))}</h3>
          <p>${escapeHtml(err)}</p>
        </div>
      `;
    } finally {
      libraryLoadInFlight = false;
    }
  }

  // --- Downloads View ---
  function openRemoveDownloadModal(item, onRemoved) {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-top";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-sm">
        <div class="modal-header">
          <div class="modal-title">${escapeHtml(t("dlRemoveTitle"))}</div>
          <button class="modal-close-btn" id="dl-rm-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <p class="dl-modal-hint">${escapeHtml(t("dlRemoveConfirm"))}</p>
          <div class="dl-remove-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
          <label class="dl-checkbox-row">
            <input type="checkbox" id="dl-rm-delete-files" />
            <span>${escapeHtml(t("dlDeleteFilesLabel"))}</span>
          </label>
          <div id="dl-rm-error" class="dl-inline-error"></div>
          <div class="dl-modal-actions">
            <button type="button" class="btn btn-dark btn-sm" id="dl-rm-cancel">${escapeHtml(t("dlCancel"))}</button>
            <button type="button" class="btn btn-danger btn-sm" id="dl-rm-confirm">${escapeHtml(t("dlRemove"))}</button>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#dl-rm-close").addEventListener("click", close);
    overlay.querySelector("#dl-rm-cancel").addEventListener("click", close);

    const confirmBtn = overlay.querySelector("#dl-rm-confirm");
    const checkbox = overlay.querySelector("#dl-rm-delete-files");
    const errEl = overlay.querySelector("#dl-rm-error");

    confirmBtn.addEventListener("click", async () => {
      confirmBtn.disabled = true;
      errEl.textContent = "";
      try {
        await invoke("torrent_delete", {
          id: item.info_hash || String(item.id),
          deleteFiles: Boolean(checkbox.checked),
        });
        close();
        onRemoved?.();
      } catch (err) {
        errEl.textContent = String(err);
        confirmBtn.disabled = false;
      }
    });

    document.body.appendChild(overlay);
  }

  function openResetTorrentSettingsModal(onConfirmed) {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-top";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-sm">
        <div class="modal-header">
          <div class="modal-title">${escapeHtml(t("tsResetTitle"))}</div>
          <button class="modal-close-btn" id="ts-rst-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <p class="dl-modal-hint">${escapeHtml(t("tsResetConfirm"))}</p>
          <div class="dl-modal-actions">
            <button type="button" class="btn btn-dark btn-sm" id="ts-rst-cancel">${escapeHtml(t("dlCancel"))}</button>
            <button type="button" class="btn btn-danger btn-sm" id="ts-rst-confirm">${escapeHtml(t("tsResetBtn"))}</button>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#ts-rst-close").addEventListener("click", close);
    overlay.querySelector("#ts-rst-cancel").addEventListener("click", close);
    overlay.querySelector("#ts-rst-confirm").addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      close();
      await onConfirmed?.();
    });

    document.body.appendChild(overlay);
  }

  function openQuitConfirmModal() {
    if (document.getElementById("app-quit-confirm-modal")) return;

    const overlay = document.createElement("div");
    overlay.id = "app-quit-confirm-modal";
    overlay.className = "modal-overlay modal-overlay-top";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-sm">
        <div class="modal-header">
          <div class="modal-title">${escapeHtml(t("quitConfirmTitle"))}</div>
          <button class="modal-close-btn" id="app-quit-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <p class="dl-modal-hint">${escapeHtml(t("quitConfirmDesc"))}</p>
          <div class="dl-modal-actions">
            <button type="button" class="btn btn-dark btn-sm" id="app-quit-cancel">${escapeHtml(t("dlCancel"))}</button>
            <button type="button" class="btn btn-danger btn-sm" id="app-quit-confirm">${escapeHtml(t("quitConfirmBtn"))}</button>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#app-quit-close").addEventListener("click", close);
    overlay.querySelector("#app-quit-cancel").addEventListener("click", close);
    overlay.querySelector("#app-quit-confirm").addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      close();
      try {
        await invoke("app_confirm_quit");
      } catch (err) {
        showErrorToast(err);
      }
    });

    document.body.appendChild(overlay);
    overlay.querySelector("#app-quit-cancel")?.focus();
  }

  function formatReleaseInlineMarkdown(rawText) {
    let html = escapeHtml(rawText);
    // Inline code (`code`)
    html = html.replace(/`([^`]+)`/g, '<code class="upd-code">$1</code>');
    // Bold (**text**)
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    // Italic (*text*)
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return html;
  }

  function renderReleaseNotesMarkdown(body) {
    if (!body || !String(body).trim()) return "";
    const lines = String(body).replace(/\r\n/g, "\n").split("\n");
    const blocks = [];
    let listItems = [];

    const flushList = () => {
      if (listItems.length > 0) {
        blocks.push(`<ul class="upd-list">${listItems.join("")}</ul>`);
        listItems = [];
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushList();
        continue;
      }

      // Skip GitHub web-only footer line inside the in-app updater modal
      if (/^see assets below for the windows installer\.?$/i.test(line)) {
        flushList();
        continue;
      }

      // Markdown image: ![alt](https://...)
      const imgMatch = line.match(/^!\[([^\]]*)\]\((https:\/\/[^\s)]+)\)$/);
      if (imgMatch) {
        flushList();
        const alt = escapeHtml(imgMatch[1] || "Release Preview");
        const src = escapeHtml(imgMatch[2]);
        blocks.push(
          `<div class="upd-hero-img-wrap"><img class="upd-hero-img" src="${src}" alt="${alt}" loading="lazy" /></div>`
        );
        continue;
      }

      // Headings (## / ###)
      const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
      if (headingMatch) {
        flushList();
        blocks.push(`<h4 class="upd-section-title">${formatReleaseInlineMarkdown(headingMatch[1])}</h4>`);
        continue;
      }

      // Bullet list items (- or *)
      const bulletMatch = line.match(/^[-*]\s+(.+)$/);
      if (bulletMatch) {
        listItems.push(`<li>${formatReleaseInlineMarkdown(bulletMatch[1])}</li>`);
        continue;
      }

      flushList();
      blocks.push(`<p class="upd-paragraph">${formatReleaseInlineMarkdown(line)}</p>`);
    }

    flushList();
    return blocks.join("");
  }

  function openUpdateAvailableModal(updateInfo, onInstallStateChange) {
    const existing = document.getElementById("app-update-modal");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "app-update-modal";
    overlay.className = "modal-overlay modal-overlay-top";
    const renderedNotes = renderReleaseNotesMarkdown(updateInfo.body);
    const notesHtml = renderedNotes
      ? `<div class="upd-notes-box">${renderedNotes}</div>`
      : "";
    overlay.innerHTML = `
      <div class="modal-panel upd-modal-panel">
        <div class="modal-header upd-modal-header">
          <div class="upd-header-left">
            <div class="modal-title">${escapeHtml(t("updateAvailableTitle"))}</div>
            <div class="upd-version-badges">
              <span class="upd-ver-pill current">v${escapeHtml(updateInfo.current_version)}</span>
              <span class="upd-ver-arrow">→</span>
              <span class="upd-ver-pill next">v${escapeHtml(updateInfo.version)}</span>
            </div>
          </div>
          <button class="modal-close-btn" id="app-upd-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body upd-modal-body">
          <p class="dl-modal-hint upd-modal-desc">${escapeHtml(
            t("updateAvailableModalDesc", {
              version: updateInfo.version,
              current: updateInfo.current_version,
            })
          )}</p>
          ${notesHtml}
          <div class="dl-modal-actions upd-modal-actions">
            <button type="button" class="btn btn-dark btn-sm" id="app-upd-cancel">${escapeHtml(t("dlCancel"))}</button>
            <button type="button" class="btn btn-primary btn-sm" id="app-upd-install">${escapeHtml(t("updateInstallBtn"))}</button>
          </div>
        </div>
      </div>
    `;

    let installing = false;
    const close = () => {
      if (installing) return;
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    const closeBtn = overlay.querySelector("#app-upd-close");
    const cancelBtn = overlay.querySelector("#app-upd-cancel");
    const installBtn = overlay.querySelector("#app-upd-install");
    closeBtn.addEventListener("click", close);
    cancelBtn.addEventListener("click", close);
    installBtn.addEventListener("click", async () => {
      if (installing) return;
      installing = true;
      installBtn.disabled = true;
      cancelBtn.disabled = true;
      closeBtn.disabled = true;
      installBtn.textContent = t("updateInstalling");
      onInstallStateChange?.("installing");
      try {
        await invoke("app_install_update");
      } catch (err) {
        installing = false;
        installBtn.disabled = false;
        cancelBtn.disabled = false;
        closeBtn.disabled = false;
        installBtn.textContent = t("updateInstallBtn");
        onInstallStateChange?.("error", String(err));
        showToast(t("updateError", { error: String(err) }), { force: true });
      }
    });

    document.body.appendChild(overlay);
    installBtn.focus();
  }

  const AUTO_UPDATE_STARTUP_DELAY_MS = 2500;
  const AUTO_UPDATE_POLL_INTERVAL_MS = 10 * 60 * 1000;
  const AUTO_UPDATE_FOCUS_COOLDOWN_MS = 5 * 60 * 1000;
  let autoUpdateCheckInFlight = false;
  let lastAutoUpdateCheckAt = 0;
  let lastAutoPromptedUpdateVersion = null;
  let pendingAutoUpdateInfo = null;
  let autoUpdatePollTimer = null;

  function showAutoUpdateModalIfReady(updateInfo) {
    if (!updateInfo || !updateInfo.version) return false;
    if (lastAutoPromptedUpdateVersion === updateInfo.version) return false;
    if (document.getElementById("app-update-modal")) return false;

    const isPlayerOpen = Boolean(window.CinesoftStreamPlayer?.isOpen?.());
    if (isPlayerOpen || document.hidden) {
      pendingAutoUpdateInfo = updateInfo;
      return false;
    }

    pendingAutoUpdateInfo = null;
    lastAutoPromptedUpdateVersion = updateInfo.version;

    const updateStatusEl = document.getElementById("setting-update-status");
    if (updateStatusEl?.isConnected) {
      updateStatusEl.textContent = t("updateAvailableDesc", { version: updateInfo.version });
    }

    openUpdateAvailableModal(updateInfo, (phase, errMsg) => {
      const statusEl = document.getElementById("setting-update-status");
      if (!statusEl?.isConnected) return;
      if (phase === "installing") {
        statusEl.textContent = t("updateInstalling");
      } else if (phase === "error") {
        statusEl.textContent = t("updateError", { error: errMsg });
      }
    });
    return true;
  }

  function flushPendingAutoUpdateModal() {
    if (!pendingAutoUpdateInfo) return;
    showAutoUpdateModalIfReady(pendingAutoUpdateInfo);
  }

  async function checkForAppUpdateAuto(force = false) {
    if (autoUpdateCheckInFlight) return;
    if (document.getElementById("app-update-modal")) return;

    const now = Date.now();
    if (!force && lastAutoUpdateCheckAt && now - lastAutoUpdateCheckAt < AUTO_UPDATE_FOCUS_COOLDOWN_MS) {
      return;
    }

    autoUpdateCheckInFlight = true;
    try {
      const update = await invoke("app_check_update");
      lastAutoUpdateCheckAt = Date.now();
      if (update && update.version) {
        showAutoUpdateModalIfReady(update);
      }
    } catch (err) {
      console.debug("Auto update check skipped:", err);
    } finally {
      autoUpdateCheckInFlight = false;
    }
  }

  function startAutoUpdateChecker() {
    setTimeout(() => {
      checkForAppUpdateAuto(true);
    }, AUTO_UPDATE_STARTUP_DELAY_MS);

    if (autoUpdatePollTimer) clearInterval(autoUpdatePollTimer);
    autoUpdatePollTimer = setInterval(() => {
      checkForAppUpdateAuto(true);
    }, AUTO_UPDATE_POLL_INTERVAL_MS);

    window.addEventListener("focus", () => {
      flushPendingAutoUpdateModal();
      checkForAppUpdateAuto(false);
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        flushPendingAutoUpdateModal();
        checkForAppUpdateAuto(false);
      }
    });

    window.addEventListener("online", () => {
      checkForAppUpdateAuto(true);
    });

    window.addEventListener("cinesoft:player-closed", () => {
      flushPendingAutoUpdateModal();
    });
  }

  function getDownloadStatusLabel(stateKey) {
    switch (stateKey) {
      case "initializing":
        return t("dlStatusInitializing");
      case "downloading":
        return t("dlStatusDownloading");
      case "queued":
        return t("dlStatusQueued");
      case "paused":
        return t("dlStatusPaused");
      case "completed":
        return t("dlStatusCompleted");
      case "error":
        return t("dlStatusError");
      default:
        return stateKey || "";
    }
  }

  function sortDownloadsItems(items) {
    const list = [...(items || [])];
    list.sort((a, b) => (a.sort_order - b.sort_order) || (a.added_at - b.added_at) || (a.id - b.id));
    return list;
  }

  function updateBulkButtonsState(items) {
    const pauseAllBtn = document.getElementById("dl-pause-all-btn");
    const resumeAllBtn = document.getElementById("dl-resume-all-btn");
    if (!pauseAllBtn || !resumeAllBtn) return;

    const list = items || [];
    const canPauseAll = list.some(
      (it) =>
        it.state === "downloading" ||
        it.state === "initializing" ||
        it.state === "queued" ||
        (it.state === "completed" && it.is_live)
    );
    const canResumeAll = list.some((it) => !it.finished && it.user_paused);

    pauseAllBtn.disabled = bulkActionInFlight || !canPauseAll;
    resumeAllBtn.disabled = bulkActionInFlight || !canResumeAll;
  }

  function renderDownloadsView() {
    stopDownloadsPolling();

    const folderIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`;
    const gearIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`;
    const plusIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`;

    mainEl.innerHTML = `
      <div class="view-container">
        <div class="view-header dl-view-header">
          <h1 class="view-title">${escapeHtml(t("downloads"))}</h1>
          <div class="dl-header-controls">
            <div class="dl-dir-pill" id="dl-header-dir">
              ${folderIcon}
              <span class="dl-dir-path" id="dl-header-dir-path" title="${escapeHtml(downloadsDirCache || "")}">${escapeHtml(downloadsDirCache || "...")}</span>
              <button type="button" class="dl-dir-change-btn" id="dl-header-dir-btn">${escapeHtml(t("dlChangeFolder"))}</button>
            </div>
            <button type="button" class="btn btn-dark btn-sm dl-settings-shortcut" id="dl-torrent-settings-btn">
              ${gearIcon}
              <span>${escapeHtml(t("dlTorrentSettings"))}</span>
            </button>
          </div>
        </div>
        <div class="dl-action-strip">
          <div class="dl-bulk-actions">
            <button type="button" class="btn btn-primary btn-sm dl-add-btn" id="dl-add-torrent-btn">
              ${plusIcon}
              <span>${escapeHtml(t("dlAddTorrent"))}</span>
            </button>
            <button type="button" class="btn btn-dark btn-sm dl-bulk-btn" id="dl-pause-all-btn" disabled>
              ${DL_PAUSE_SVG}
              <span>${escapeHtml(t("dlPauseAll"))}</span>
            </button>
            <button type="button" class="btn btn-dark btn-sm dl-bulk-btn" id="dl-resume-all-btn" disabled>
              ${DL_PLAY_SVG}
              <span>${escapeHtml(t("dlResumeAll"))}</span>
            </button>
          </div>
        </div>
        <div id="downloads-list-area">${spinnerHtml("Loading downloads...")}</div>
      </div>
    `;

    const dirPathEl = document.getElementById("dl-header-dir-path");
    const dirBtn = document.getElementById("dl-header-dir-btn");
    const settingsShortcutBtn = document.getElementById("dl-torrent-settings-btn");
    const addTorrentBtn = document.getElementById("dl-add-torrent-btn");
    const pauseAllBtn = document.getElementById("dl-pause-all-btn");
    const resumeAllBtn = document.getElementById("dl-resume-all-btn");

    addTorrentBtn?.addEventListener("click", () => {
      openManualTorrentModal();
    });

    invoke("torrent_get_download_dir")
      .then((dir) => {
        downloadsDirCache = dir;
        if (dirPathEl && dirPathEl.isConnected) {
          dirPathEl.textContent = dir;
          dirPathEl.title = dir;
        }
      })
      .catch(() => {});

    dirBtn?.addEventListener("click", () => {
      pickDownloadDir((savedPath) => {
        if (dirPathEl && dirPathEl.isConnected) {
          dirPathEl.textContent = savedPath;
          dirPathEl.title = savedPath;
        }
      });
    });

    settingsShortcutBtn?.addEventListener("click", () => {
      pendingHighlightTorrentSettings = true;
      navigateTo("settings");
    });

    const runBulkAction = async (cmd) => {
      if (bulkActionInFlight) return;
      bulkActionInFlight = true;
      isReordering = true;
      updateBulkButtonsState(lastDownloadsItems);
      try {
        await invoke(cmd);
      } catch (err) {
        showErrorToast(err);
      } finally {
        bulkActionInFlight = false;
        isReordering = false;
        await refreshDownloadsList();
      }
    };

    pauseAllBtn?.addEventListener("click", () => runBulkAction("torrent_pause_all"));
    resumeAllBtn?.addEventListener("click", () => runBulkAction("torrent_resume_all"));

    refreshDownloadsList();
  }

  async function refreshDownloadsList() {
    if (state.currentView !== "downloads") {
      stopDownloadsPolling();
      return;
    }
    if (downloadsRefreshInFlight) return;
    downloadsRefreshInFlight = true;

    const area = document.getElementById("downloads-list-area");
    try {
      const items = await invoke("torrent_list");
      if (state.currentView !== "downloads" || !area || !area.isConnected) return;

      lastDownloadsItems = items || [];
      updateDownloadsNavBadge(lastDownloadsItems);
      updateBulkButtonsState(lastDownloadsItems);

      if (!isReordering) {
        paintDownloadsList(area, lastDownloadsItems);
      }

      const hasActive = shouldPollDownloads(lastDownloadsItems);
      stopDownloadsPolling();
      if (hasActive) {
        downloadsPollTimer = setTimeout(() => {
          refreshDownloadsList();
        }, 1000);
      }
    } catch (err) {
      if (state.currentView !== "downloads" || !area || !area.isConnected) return;
      area.innerHTML = `
        <div class="state-box">
          <h3>Could not load downloads</h3>
          <p>${escapeHtml(err)}</p>
        </div>
      `;
    } finally {
      downloadsRefreshInFlight = false;
    }
  }

  const DL_PAUSE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>`;
  const DL_PLAY_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>`;
  const DL_FOLDER_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`;
  const SUBTITLE_CC_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2.5"></rect><path d="M10 9.5a2.5 2.5 0 1 0 0 5"></path><path d="M17 9.5a2.5 2.5 0 1 0 0 5"></path></svg>`;
  const DL_TRASH_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`;
  const DL_POSTER_FALLBACK_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><line x1="7" y1="4" x2="7" y2="20"></line><line x1="17" y1="4" x2="17" y2="20"></line><line x1="2" y1="12" x2="22" y2="12"></line></svg>`;
  const DL_CHEVRON_UP_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>`;
  const DL_CHEVRON_DOWN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
  const DL_GRIP_SVG = `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"></circle><circle cx="15" cy="6" r="1.6"></circle><circle cx="9" cy="12" r="1.6"></circle><circle cx="15" cy="12" r="1.6"></circle><circle cx="9" cy="18" r="1.6"></circle><circle cx="15" cy="18" r="1.6"></circle></svg>`;
  const DL_FILES_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>`;

  function openEditTorrentFilesModal(item) {
    let closed = false;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-top";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-md">
        <div class="modal-header">
          <div class="modal-title">${escapeHtml(t("dlEditFilesTitle"))}</div>
          <button class="modal-close-btn" id="ef-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body" id="ef-body">
          ${spinnerHtml("Loading files...")}
        </div>
      </div>
    `;

    const close = () => {
      closed = true;
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#ef-close").addEventListener("click", close);
    document.body.appendChild(overlay);

    const bodyEl = overlay.querySelector("#ef-body");

    invoke("torrent_get_files", { infoHash: item.info_hash || String(item.id) })
      .then((res) => {
        if (closed || !overlay.isConnected) return;

        const files = Array.isArray(res.files) ? res.files : [];
        const initialSelected = new Set(files.filter((f) => f.selected).map((f) => f.idx));
        const selected = new Set(initialSelected);

        const calcSelectedBytes = () =>
          files.reduce((acc, f) => (selected.has(f.idx) ? acc + (Number(f.size) || 0) : acc), 0);

        const hasUncheckedAny = () => {
          for (const idx of initialSelected) {
            if (!selected.has(idx)) return true;
          }
          return false;
        };

        bodyEl.innerHTML = `
          <div class="ta-summary">
            <div class="ta-name" title="${escapeHtml(res.name)}">${escapeHtml(res.name)}</div>
            <div class="ta-meta-row">
              <span class="ta-pill">${escapeHtml(t("dlTotalSize"))}: ${escapeHtml(formatBytes(res.total_bytes))}</span>
              <span class="ta-pill">${files.length} ${escapeHtml(t("dlFilesCount"))}</span>
              ${
                res.is_initializing
                  ? `<span class="ta-pill ta-pill-warn">${escapeHtml(t("dlCheckingFilesHint"))}</span>`
                  : ""
              }
            </div>
          </div>

          <div class="ta-files-toolbar">
            <span class="ta-selected-summary" id="ef-selected-summary"></span>
            <div class="ta-toolbar-btns">
              <button type="button" class="btn btn-dark btn-xs" id="ef-select-all">${escapeHtml(t("dlSelectAll"))}</button>
              <button type="button" class="btn btn-dark btn-xs" id="ef-deselect-all">${escapeHtml(t("dlDeselectAll"))}</button>
            </div>
          </div>
          <div class="ta-files-list" id="ef-files-list"></div>

          <div class="ta-uncheck-note" id="ef-uncheck-note" style="display: none;">${escapeHtml(
            t("dlUncheckNote")
          )}</div>
          <div id="ef-error" class="dl-inline-error"></div>

          <div class="dl-modal-actions">
            <button type="button" class="btn btn-dark btn-sm" id="ef-cancel">${escapeHtml(t("dlCancel"))}</button>
            <button type="button" class="btn btn-primary btn-sm" id="ef-save">${escapeHtml(
              t("dlSaveSelection")
            )}</button>
          </div>
        `;

        const summaryEl = bodyEl.querySelector("#ef-selected-summary");
        const saveBtn = bodyEl.querySelector("#ef-save");
        const noteEl = bodyEl.querySelector("#ef-uncheck-note");
        const errEl = bodyEl.querySelector("#ef-error");
        const filesListEl = bodyEl.querySelector("#ef-files-list");

        const syncUi = () => {
          if (summaryEl) {
            summaryEl.textContent = `${t("dlSelectedSize")}: ${selected.size} / ${files.length} (${formatBytes(
              calcSelectedBytes()
            )})`;
          }
          if (noteEl) {
            noteEl.style.display = hasUncheckedAny() ? "block" : "none";
          }
          if (saveBtn) {
            saveBtn.disabled = res.is_initializing || (files.length > 0 && selected.size === 0);
          }
        };

        files.forEach((f) => {
          const pct =
            typeof f.progress_bytes === "number" && f.size > 0 && f.progress_bytes > 0
              ? Math.min(100, Math.round((f.progress_bytes / f.size) * 100))
              : null;
          const row = document.createElement("label");
          row.className = `ta-file-row${selected.has(f.idx) ? " selected" : ""}`;
          row.innerHTML = `
            <input type="checkbox" data-idx="${f.idx}" ${selected.has(f.idx) ? "checked" : ""} />
            <span class="ta-file-path" title="${escapeHtml(f.path)}">${escapeHtml(f.path)}</span>
            ${pct != null ? `<span class="ta-file-pct">${pct}%</span>` : ""}
            <span class="ta-file-size">${escapeHtml(formatBytes(f.size))}</span>
          `;
          const cb = row.querySelector("input");
          cb.addEventListener("change", () => {
            if (cb.checked) selected.add(f.idx);
            else selected.delete(f.idx);
            row.classList.toggle("selected", cb.checked);
            syncUi();
          });
          filesListEl.appendChild(row);
        });

        bodyEl.querySelector("#ef-select-all")?.addEventListener("click", () => {
          files.forEach((f) => selected.add(f.idx));
          filesListEl.querySelectorAll("input[type='checkbox']").forEach((cb) => {
            cb.checked = true;
            cb.closest(".ta-file-row")?.classList.add("selected");
          });
          syncUi();
        });

        bodyEl.querySelector("#ef-deselect-all")?.addEventListener("click", () => {
          selected.clear();
          filesListEl.querySelectorAll("input[type='checkbox']").forEach((cb) => {
            cb.checked = false;
            cb.closest(".ta-file-row")?.classList.remove("selected");
          });
          syncUi();
        });

        bodyEl.querySelector("#ef-cancel")?.addEventListener("click", close);

        saveBtn?.addEventListener("click", async () => {
          const onlyFiles = Array.from(selected).sort((a, b) => a - b);
          if (onlyFiles.length === 0) return;
          saveBtn.disabled = true;
          saveBtn.textContent = t("dlSavingSelection");
          errEl.textContent = "";

          try {
            const updatedItems = await invoke("torrent_update_files", {
              infoHash: res.info_hash,
              onlyFiles,
            });
            close();
            showToast(t("dlFilesUpdatedToast"));
            if (Array.isArray(updatedItems) && state.currentView === "downloads") {
              lastDownloadsItems = updatedItems;
              updateBulkButtonsState(lastDownloadsItems);
              const area = document.getElementById("downloads-list-area");
              if (area && area.isConnected) {
                paintDownloadsList(area, lastDownloadsItems);
              }
              const hasActive = shouldPollDownloads(lastDownloadsItems);
              stopDownloadsPolling();
              if (hasActive) {
                downloadsPollTimer = setTimeout(() => {
                  refreshDownloadsList();
                }, 1000);
              }
            }
          } catch (err) {
            const msg = String(err);
            errEl.textContent = msg;
            showErrorToast(msg);
            saveBtn.disabled = false;
            saveBtn.textContent = t("dlSaveSelection");
          }
        });

        syncUi();
      })
      .catch((err) => {
        if (closed || !overlay.isConnected) return;
        bodyEl.innerHTML = `
          <div class="state-box">
            <h3>Could not load files</h3>
            <p>${escapeHtml(err)}</p>
          </div>
          <div class="dl-modal-actions">
            <button type="button" class="btn btn-dark btn-sm" id="ef-err-close">${escapeHtml(t("dlCancel"))}</button>
          </div>
        `;
        bodyEl.querySelector("#ef-err-close")?.addEventListener("click", close);
      });
  }

  function prefersReducedMotion() {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
  }

  function waitForTransitionEnd(el, fallbackMs = 220) {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        el.removeEventListener("transitionend", onEnd);
        resolve();
      };
      const onEnd = (e) => {
        if (e.target === el && e.propertyName === "transform") finish();
      };
      el.addEventListener("transitionend", onEnd);
      const timer = setTimeout(finish, fallbackMs);
    });
  }

  function syncReorderRailStates(listEl) {
    if (!listEl) return;
    const cards = Array.from(listEl.querySelectorAll(":scope > .download-card[data-hash]"));
    const single = cards.length < 2;
    cards.forEach((card, idx) => {
      const rail = card.querySelector(".dl-reorder-rail");
      const upBtn = card.querySelector('[data-role="move-up"]');
      const downBtn = card.querySelector('[data-role="move-down"]');
      const grip = card.querySelector('[data-role="drag-handle"]');
      if (rail) rail.classList.toggle("is-muted", single);
      if (upBtn) upBtn.disabled = single || idx === 0;
      if (downBtn) downBtn.disabled = single || idx === cards.length - 1;
      if (grip) grip.setAttribute("aria-disabled", single ? "true" : "false");
    });
  }

  async function commitManualOrderFromDom(listEl, prevOrderHashes) {
    const cards = Array.from(listEl.querySelectorAll(":scope > .download-card[data-hash]"));
    const orderedHashes = cards.map((c) => c.dataset.hash);

    // Update cached sort_order values optimistically
    const orderIdx = new Map(orderedHashes.map((h, i) => [h, i]));
    lastDownloadsItems.forEach((it) => {
      if (orderIdx.has(it.info_hash)) {
        it.sort_order = orderIdx.get(it.info_hash);
      }
    });

    syncReorderRailStates(listEl);

    isReordering = true;
    try {
      const updatedItems = await invoke("torrent_reorder", { orderedHashes });
      isReordering = false;
      if (Array.isArray(updatedItems) && state.currentView === "downloads") {
        lastDownloadsItems = updatedItems;
        updateBulkButtonsState(lastDownloadsItems);
        const area = document.getElementById("downloads-list-area");
        if (area && area.isConnected) {
          paintDownloadsList(area, lastDownloadsItems);
        }
        const hasActive = shouldPollDownloads(lastDownloadsItems);
        stopDownloadsPolling();
        if (hasActive) {
          downloadsPollTimer = setTimeout(() => {
            refreshDownloadsList();
          }, 1000);
        }
      }
    } catch (err) {
      isReordering = false;
      showErrorToast(err);
      // Revert DOM order cleanly
      const cardMap = new Map(cards.map((c) => [c.dataset.hash, c]));
      prevOrderHashes.forEach((h, i) => {
        const c = cardMap.get(h);
        if (c && listEl.children[i] !== c) {
          listEl.insertBefore(c, listEl.children[i] || null);
        }
      });
      syncReorderRailStates(listEl);
    }
  }

  async function moveDownloadCardByOffset(card, delta) {
    const listEl = card.parentElement;
    if (!listEl || isReordering) return;
    const cards = Array.from(listEl.querySelectorAll(":scope > .download-card[data-hash]"));
    if (cards.length < 2) return;

    const fromIdx = cards.indexOf(card);
    const toIdx = fromIdx + delta;
    if (fromIdx < 0 || toIdx < 0 || toIdx >= cards.length) return;

    const otherCard = cards[toIdx];
    const prevOrder = cards.map((c) => c.dataset.hash);

    isReordering = true;

    const reduceMotion = prefersReducedMotion();
    const firstTopA = reduceMotion ? 0 : card.getBoundingClientRect().top;
    const firstTopB = reduceMotion ? 0 : otherCard.getBoundingClientRect().top;

    if (delta < 0) {
      listEl.insertBefore(card, otherCard);
    } else {
      listEl.insertBefore(card, otherCard.nextSibling);
    }

    if (!reduceMotion) {
      const lastTopA = card.getBoundingClientRect().top;
      const lastTopB = otherCard.getBoundingClientRect().top;
      const dyA = firstTopA - lastTopA;
      const dyB = firstTopB - lastTopB;

      card.classList.add("is-shifting");
      otherCard.classList.add("is-shifting");
      card.style.transition = "none";
      otherCard.style.transition = "none";
      card.style.transform = `translate3d(0, ${dyA}px, 0)`;
      otherCard.style.transform = `translate3d(0, ${dyB}px, 0)`;

      // Force reflow before animating back to resting position
      void listEl.offsetHeight;

      const anim = "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)";
      card.style.transition = anim;
      otherCard.style.transition = anim;
      card.style.transform = "translate3d(0, 0, 0)";
      otherCard.style.transform = "translate3d(0, 0, 0)";

      await Promise.all([
        waitForTransitionEnd(card, 240),
        waitForTransitionEnd(otherCard, 240),
      ]);

      card.style.transition = "none";
      otherCard.style.transition = "none";
      card.style.transform = "";
      otherCard.style.transform = "";
      card.classList.remove("is-shifting");
      otherCard.classList.remove("is-shifting");
      void listEl.offsetHeight;
      card.style.transition = "";
      otherCard.style.transition = "";
    }

    await commitManualOrderFromDom(listEl, prevOrder);
  }

  function startPointerDragReorder(e, card, gripEl) {
    if (e.button !== 0 || isReordering) return;
    const listEl = card.parentElement;
    if (!listEl) return;
    const initialCards = Array.from(listEl.querySelectorAll(":scope > .download-card[data-hash]"));
    if (initialCards.length < 2) return;

    e.preventDefault();
    e.stopPropagation();

    const startY = e.clientY;
    const startScrollTop = mainEl.scrollTop;
    const fromIdx = initialCards.indexOf(card);
    const prevOrder = initialCards.map((c) => c.dataset.hash);

    let activated = false;
    let targetIdx = fromIdx;
    let lastClientY = startY;
    let autoScrollRaf = null;
    let origTops = [];
    let heights = [];
    let gap = 12;
    let minDy = 0;
    let maxDy = 0;
    let dragSlotStep = 0;

    const activateDrag = () => {
      activated = true;
      isReordering = true;

      const scrollNow = mainEl.scrollTop;
      const rects = initialCards.map((c) => c.getBoundingClientRect());
      origTops = rects.map((r) => r.top + scrollNow);
      heights = rects.map((r) => r.height);

      if (rects.length >= 2) {
        const measuredGap = rects[1].top - rects[0].bottom;
        gap = Number.isFinite(measuredGap) && measuredGap >= 0 ? measuredGap : 12;
      }

      dragSlotStep = heights[fromIdx] + gap;
      const last = initialCards.length - 1;
      minDy = origTops[0] - origTops[fromIdx] - 8;
      maxDy = origTops[last] + heights[last] - (origTops[fromIdx] + heights[fromIdx]) + 8;

      listEl.classList.add("dl-list-dragging");
      card.classList.add("is-dragging");
      card.style.transition = "none";
      gripEl.classList.add("is-grabbing");
      document.body.classList.add("dl-reordering-active");

      const shiftTransition = prefersReducedMotion()
        ? "none"
        : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
      initialCards.forEach((c, i) => {
        if (i !== fromIdx) {
          c.classList.add("is-shifting");
          c.style.transition = shiftTransition;
          c.style.transform = "translate3d(0, 0, 0)";
        }
      });
    };

    const updateDragFrame = (clientY) => {
      if (!activated) return;
      const scrollDelta = mainEl.scrollTop - startScrollTop;
      const rawDy = clientY - startY + scrollDelta;
      const dy = Math.max(minDy, Math.min(maxDy, rawDy));

      card.style.transform = `translate3d(0, ${dy}px, 0) scale(1.015)`;

      const dragCenter = origTops[fromIdx] + dy + heights[fromIdx] / 2;
      let newIdx = 0;
      for (let i = 0; i < initialCards.length; i++) {
        if (i === fromIdx) continue;
        const mid = origTops[i] + heights[i] / 2;
        if (dragCenter > mid) {
          newIdx += 1;
        }
      }
      targetIdx = newIdx;

      for (let i = 0; i < initialCards.length; i++) {
        if (i === fromIdx) continue;
        let shift = 0;
        if (fromIdx < targetIdx && i > fromIdx && i <= targetIdx) {
          shift = -dragSlotStep;
        } else if (fromIdx > targetIdx && i >= targetIdx && i < fromIdx) {
          shift = dragSlotStep;
        }
        initialCards[i].style.transform =
          shift === 0 ? "translate3d(0, 0, 0)" : `translate3d(0, ${shift}px, 0)`;
      }
    };

    const stopAutoScroll = () => {
      if (autoScrollRaf != null) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
    };

    const tickAutoScroll = () => {
      if (!activated) {
        autoScrollRaf = null;
        return;
      }
      const box = mainEl.getBoundingClientRect();
      const edge = 56;
      let speed = 0;
      if (lastClientY < box.top + edge) {
        speed = -Math.ceil(((box.top + edge - lastClientY) / edge) * 11);
      } else if (lastClientY > box.bottom - edge) {
        speed = Math.ceil(((lastClientY - (box.bottom - edge)) / edge) * 11);
      }

      if (speed !== 0) {
        const before = mainEl.scrollTop;
        mainEl.scrollTop = before + speed;
        if (mainEl.scrollTop !== before) {
          updateDragFrame(lastClientY);
        }
        autoScrollRaf = requestAnimationFrame(tickAutoScroll);
      } else {
        autoScrollRaf = null;
      }
    };

    const detachListeners = () => {
      stopAutoScroll();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
      document.removeEventListener("keydown", onKeyDown);
    };

    const clearAllDragStyles = () => {
      listEl.classList.remove("dl-list-dragging");
      gripEl.classList.remove("is-grabbing");
      document.body.classList.remove("dl-reordering-active");
      initialCards.forEach((c) => {
        c.classList.remove("is-dragging", "is-shifting");
        c.style.transition = "none";
        c.style.transform = "";
      });
      void listEl.offsetHeight;
      initialCards.forEach((c) => {
        c.style.transition = "";
      });
    };

    const onMove = (ev) => {
      lastClientY = ev.clientY;
      if (!activated) {
        if (Math.abs(ev.clientY - startY) < 4) return;
        activateDrag();
      }
      ev.preventDefault();
      updateDragFrame(ev.clientY);
      if (autoScrollRaf == null) {
        autoScrollRaf = requestAnimationFrame(tickAutoScroll);
      }
    };

    const onUp = async () => {
      detachListeners();
      if (!activated) return;

      let finalDy = 0;
      if (targetIdx > fromIdx) {
        finalDy = origTops[targetIdx] + heights[targetIdx] - (origTops[fromIdx] + heights[fromIdx]);
      } else if (targetIdx < fromIdx) {
        finalDy = origTops[targetIdx] - origTops[fromIdx];
      }

      if (!prefersReducedMotion()) {
        card.style.transition = "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
        card.style.transform = `translate3d(0, ${finalDy}px, 0) scale(1)`;
        await waitForTransitionEnd(card, 220);
      }

      // Single non-animated frame: commit DOM reorder and strip transforms cleanly
      initialCards.forEach((c) => {
        c.style.transition = "none";
      });

      if (targetIdx !== fromIdx) {
        if (targetIdx > fromIdx) {
          listEl.insertBefore(card, initialCards[targetIdx].nextSibling);
        } else {
          listEl.insertBefore(card, initialCards[targetIdx]);
        }
      }

      clearAllDragStyles();

      if (targetIdx !== fromIdx) {
        await commitManualOrderFromDom(listEl, prevOrder);
      } else {
        isReordering = false;
      }
    };

    const onCancel = async () => {
      detachListeners();
      if (!activated) return;

      if (!prefersReducedMotion()) {
        const settle = "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)";
        initialCards.forEach((c) => {
          c.style.transition = settle;
          c.style.transform = "translate3d(0, 0, 0)";
        });
        await waitForTransitionEnd(card, 200);
      }

      clearAllDragStyles();
      isReordering = false;
    };

    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        onCancel();
      }
    };

    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onCancel);
    document.addEventListener("keydown", onKeyDown);
  }

  function createDownloadCardElement(item) {
    const card = document.createElement("div");
    card.className = `download-card dl-state-${item.state}`;
    card.dataset.hash = item.info_hash;

    const safePosterUrl = sanitizeImageUrl(item.poster_url);
    const posterHtml = safePosterUrl
      ? `<img class="dl-poster-img" src="${escapeHtml(safePosterUrl)}" alt="${escapeHtml(
          item.display_title || item.name
        )}" loading="lazy" decoding="async" />`
      : `<div class="dl-poster-placeholder">${DL_POSTER_FALLBACK_SVG}</div>`;

    card.innerHTML = `
      <div class="dl-reorder-rail">
        <button type="button" class="dl-reorder-btn" data-role="move-up" aria-label="${escapeHtml(
          t("dlMoveUp")
        )}" title="${escapeHtml(t("dlMoveUp"))}">${DL_CHEVRON_UP_SVG}</button>
        <div class="dl-drag-grip" data-role="drag-handle" role="button" tabindex="0" aria-label="${escapeHtml(
          t("dlDragReorder")
        )}" title="${escapeHtml(t("dlDragReorder"))}">${DL_GRIP_SVG}</div>
        <button type="button" class="dl-reorder-btn" data-role="move-down" aria-label="${escapeHtml(
          t("dlMoveDown")
        )}" title="${escapeHtml(t("dlMoveDown"))}">${DL_CHEVRON_DOWN_SVG}</button>
      </div>
      <div class="dl-poster-thumb">${posterHtml}</div>
      <div class="dl-card-content">
        <div class="download-card-top">
          <div class="download-title-wrap">
            <div class="download-title"></div>
            <span class="dl-status-badge"></span>
          </div>
          <div class="download-actions">
            <button type="button" class="btn btn-dark btn-sm dl-action-btn" data-role="toggle"></button>
            <button type="button" class="btn btn-dark btn-sm dl-action-btn" data-role="edit-files" title="${escapeHtml(
              t("dlFilesBtn")
            )}" style="display: none;">
              ${DL_FILES_SVG}
              <span>${escapeHtml(t("dlFilesBtn"))}</span>
            </button>
            <button type="button" class="btn btn-dark btn-sm dl-action-btn" data-role="folder" title="${escapeHtml(
              t("dlOpenFolder")
            )}">
              ${DL_FOLDER_SVG}
              <span>${escapeHtml(t("dlOpenFolder"))}</span>
            </button>
            <button type="button" class="btn btn-dark btn-sm dl-action-btn dl-remove-btn" data-role="remove" title="${escapeHtml(
              t("dlRemove")
            )}">
              ${DL_TRASH_SVG}
            </button>
          </div>
        </div>

        <div class="download-progress-row">
          <div class="download-progress-track">
            <div class="download-progress-fill"></div>
          </div>
          <span class="download-pct"></span>
        </div>

        <div class="download-meta"></div>
        <div class="download-error" style="display: none;"></div>
      </div>
    `;

    card.querySelector('[data-role="move-up"]').addEventListener("click", (e) => {
      e.stopPropagation();
      moveDownloadCardByOffset(card, -1);
    });

    card.querySelector('[data-role="move-down"]').addEventListener("click", (e) => {
      e.stopPropagation();
      moveDownloadCardByOffset(card, 1);
    });

    const gripEl = card.querySelector('[data-role="drag-handle"]');
    gripEl.addEventListener("pointerdown", (e) => {
      startPointerDragReorder(e, card, gripEl);
    });

    card.querySelector('[data-role="toggle"]').addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      const cur = card._item;
      if (!cur) return;
      const tid = cur.info_hash || String(cur.id);
      const action = btn.dataset.action;
      btn.disabled = true;
      try {
        await invoke(action === "pause" ? "torrent_pause" : "torrent_resume", { id: tid });
        refreshDownloadsList();
      } catch (err) {
        showErrorToast(err);
        btn.disabled = false;
      }
    });

    card.querySelector('[data-role="edit-files"]').addEventListener("click", (e) => {
      e.stopPropagation();
      const cur = card._item;
      if (!cur || cur.state === "initializing") return;
      openEditTorrentFilesModal(cur);
    });

    card.querySelector('[data-role="folder"]').addEventListener("click", async () => {
      const cur = card._item;
      if (!cur) return;
      try {
        await invoke("torrent_open_folder", { id: cur.info_hash || String(cur.id) });
      } catch (err) {
        showErrorToast(err);
      }
    });

    card.querySelector('[data-role="remove"]').addEventListener("click", () => {
      const cur = card._item;
      if (!cur) return;
      openRemoveDownloadModal(cur, () => {
        refreshDownloadsList();
      });
    });

    updateDownloadCardElement(card, item);
    return card;
  }

  function updateDownloadCardElement(card, item) {
    card._item = item;
    card.className = `download-card dl-state-${item.state}`;

    const pct =
      item.total_bytes > 0
        ? Math.min(100, (item.progress_bytes / item.total_bytes) * 100)
        : item.finished
        ? 100
        : 0;
    const pctStr = `${pct.toFixed(pct >= 100 || pct === 0 ? 0 : 1)}%`;
    const isRunning = item.is_live || item.state === "downloading" || item.state === "initializing";

    const titleEl = card.querySelector(".download-title");
    if (titleEl.textContent !== item.name) {
      titleEl.textContent = item.name;
      titleEl.title = item.name;
    }

    const badgeEl = card.querySelector(".dl-status-badge");
    const badgeClass = `dl-status-badge dl-badge-${item.state}`;
    const badgeLabel = getDownloadStatusLabel(item.state);
    if (badgeEl.className !== badgeClass) badgeEl.className = badgeClass;
    if (badgeEl.textContent !== badgeLabel) badgeEl.textContent = badgeLabel;

    const toggleBtn = card.querySelector('[data-role="toggle"]');
    const nextAction = isRunning ? "pause" : "resume";
    const nextLabel = isRunning ? t("dlPause") : t("dlResume");
    if (toggleBtn.dataset.action !== nextAction || toggleBtn.disabled) {
      toggleBtn.disabled = false;
      toggleBtn.dataset.action = nextAction;
      toggleBtn.title = nextLabel;
      toggleBtn.innerHTML = `${isRunning ? DL_PAUSE_SVG : DL_PLAY_SVG}<span>${escapeHtml(nextLabel)}</span>`;
    }

    const filesBtn = card.querySelector('[data-role="edit-files"]');
    if (filesBtn) {
      const isMulti = (item.total_file_count || 0) > 1;
      filesBtn.style.display = isMulti ? "inline-flex" : "none";
      if (isMulti) {
        const isInit = item.state === "initializing";
        filesBtn.disabled = isInit;
        filesBtn.title = isInit ? t("dlCheckingFilesHint") : t("dlEditFilesTitle");
      }
    }

    const fillEl = card.querySelector(".download-progress-fill");
    fillEl.style.width = `${pct.toFixed(2)}%`;

    const pctEl = card.querySelector(".download-pct");
    if (pctEl.textContent !== pctStr) pctEl.textContent = pctStr;

    const fileCountText =
      item.total_file_count > 1
        ? `${item.selected_file_count} / ${item.total_file_count} ${t("dlFilesCount")}`
        : "";

    const metaParts = [
      `<span class="download-stat">${escapeHtml(formatBytes(item.progress_bytes))} / ${escapeHtml(
        formatBytes(item.total_bytes)
      )}</span>`,
    ];
    if (item.state === "downloading") {
      metaParts.push(
        `<span class="download-stat dl-speed-down">↓ ${escapeHtml(formatSpeed(item.download_speed_bytes))}</span>`
      );
    }
    if (item.upload_speed_bytes > 0) {
      metaParts.push(
        `<span class="download-stat dl-speed-up">↑ ${escapeHtml(formatSpeed(item.upload_speed_bytes))}</span>`
      );
    }
    if (item.state === "downloading" && item.eta) {
      metaParts.push(`<span class="download-stat">${escapeHtml(t("dlEta"))}: ${escapeHtml(item.eta)}</span>`);
    }
    if (isRunning) {
      metaParts.push(`<span class="download-stat">${item.peers_live} ${escapeHtml(t("dlPeers"))}</span>`);
    }
    if (fileCountText) {
      metaParts.push(`<span class="download-stat dl-files-stat">${escapeHtml(fileCountText)}</span>`);
    }
    card.querySelector(".download-meta").innerHTML = metaParts.join("");

    const errEl = card.querySelector(".download-error");
    if (item.error) {
      errEl.textContent = item.error;
      errEl.style.display = "block";
    } else {
      errEl.textContent = "";
      errEl.style.display = "none";
    }
  }

  function paintDownloadsList(area, items) {
    if (!items || items.length === 0) {
      area.innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("dlEmptyTitle"))}</h3>
          <p>${escapeHtml(t("dlEmptyDesc"))}</p>
        </div>
      `;
      return;
    }

    const sorted = sortDownloadsItems(items);
    let listEl = area.querySelector(".downloads-list");
    if (!listEl) {
      listEl = document.createElement("div");
      listEl.className = "downloads-list";
      area.innerHTML = "";
      area.appendChild(listEl);
    }

    const existing = new Map();
    listEl.querySelectorAll(".download-card[data-hash]").forEach((el) => {
      existing.set(el.dataset.hash, el);
    });

    const nextHashes = new Set(sorted.map((it) => it.info_hash));
    existing.forEach((el, hash) => {
      if (!nextHashes.has(hash)) {
        el.remove();
        existing.delete(hash);
      }
    });

    sorted.forEach((item, idx) => {
      let card = existing.get(item.info_hash);
      if (card) {
        updateDownloadCardElement(card, item);
      } else {
        card = createDownloadCardElement(item);
      }
      const currentAtIdx = listEl.children[idx];
      if (currentAtIdx !== card) {
        listEl.insertBefore(card, currentAtIdx || null);
      }
    });

    syncReorderRailStates(listEl);
  }

  async function renderMobileBridgeSection() {
    const bodyEl = document.getElementById("mobile-bridge-body");
    if (!bodyEl) return;
    try {
      const st = await invoke("bridge_get_status");
      if (!bodyEl.isConnected) return;
      const eyeOpenSvg = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
      const eyeOffSvg = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

      const formatPairRemaining = (secs) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${String(s).padStart(2, "0")}`;
      };
      const pairingActive = Boolean(st.running && st.pairing_active && st.pin);
      const remainingSecs = Number(st.pairing_expires_in_secs || 0);

      bodyEl.innerHTML = `
        <div class="settings-row">
          <div class="settings-row-info">
            <div class="settings-row-title">${escapeHtml(t("bridgeServerTitle"))}</div>
            <div class="settings-row-desc">${escapeHtml(t("bridgeServerDesc"))}</div>
          </div>
          <label class="switch" aria-label="${escapeHtml(t("settingsCatBridge"))}">
            <input type="checkbox" id="bridge-enable-toggle" ${st.running ? "checked" : ""} />
            <span class="switch-slider"></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-row-info">
            <div class="settings-row-title">${escapeHtml(t("bridgeAddrTitle", { name: st.pc_name }))}</div>
            <div class="settings-row-desc">${escapeHtml(t("bridgeAddrDesc"))}</div>
          </div>
          <div class="bridge-addr-wrap">
            <span class="bridge-addr-pill is-blurred" id="bridge-addr-pill">${escapeHtml(st.ip)}:${st.port}</span>
            <button type="button" class="bridge-addr-toggle-btn" id="bridge-addr-toggle-btn" title="${escapeHtml(t("bridgeShowAddr"))}" aria-label="${escapeHtml(t("bridgeShowAddr"))}">${eyeOpenSvg}</button>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-row-info">
            <div class="settings-row-title">${escapeHtml(t("bridgePinTitle"))}</div>
            <div class="settings-row-desc">${escapeHtml(t("bridgePinStats", { devices: st.paired_devices_count, pushes: st.pending_pushes_count }))}${
              pairingActive
                ? ` • <span id="bridge-pin-countdown">${escapeHtml(t("bridgePairingCountdown", { time: formatPairRemaining(remainingSecs) }))}</span>`
                : st.running
                  ? escapeHtml(t("bridgePairingClosedSuffix"))
                  : ""
            }</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${
              pairingActive
                ? `<span class="bridge-pin-badge">${escapeHtml(st.pin)}</span>`
                : `<span class="bridge-addr-pill">${escapeHtml(st.running ? t("bridgePairingClosedPill") : t("bridgeServerClosedPill"))}</span>`
            }
            <button type="button" class="btn btn-dark btn-sm" id="bridge-regen-pin-btn" ${st.running ? "" : "disabled"}>${escapeHtml(
              pairingActive ? t("bridgeNewPinBtn") : t("bridgeStartPairingBtn")
            )}</button>
            ${st.paired_devices_count > 0 ? `<button type="button" class="btn btn-dark btn-sm" id="bridge-clear-devices-btn">${escapeHtml(t("bridgeClearDevicesBtn"))}</button>` : ""}
          </div>
        </div>
      `;

      if (window._bridgePinCountdownTimer) {
        clearInterval(window._bridgePinCountdownTimer);
        window._bridgePinCountdownTimer = null;
      }
      if (pairingActive && remainingSecs > 0) {
        let left = remainingSecs;
        window._bridgePinCountdownTimer = setInterval(() => {
          const countdownEl = document.getElementById("bridge-pin-countdown");
          if (!countdownEl || !countdownEl.isConnected) {
            clearInterval(window._bridgePinCountdownTimer);
            window._bridgePinCountdownTimer = null;
            return;
          }
          left = Math.max(0, left - 1);
          if (left <= 0) {
            clearInterval(window._bridgePinCountdownTimer);
            window._bridgePinCountdownTimer = null;
            renderMobileBridgeSection();
          } else {
            countdownEl.textContent = t("bridgePairingCountdown", { time: formatPairRemaining(left) });
          }
        }, 1000);
      }

      const addrPill = document.getElementById("bridge-addr-pill");
      const addrToggleBtn = document.getElementById("bridge-addr-toggle-btn");
      addrToggleBtn?.addEventListener("click", () => {
        if (!addrPill) return;
        const blurred = addrPill.classList.toggle("is-blurred");
        addrToggleBtn.innerHTML = blurred ? eyeOpenSvg : eyeOffSvg;
        const label = blurred ? t("bridgeShowAddr") : t("bridgeHideAddr");
        addrToggleBtn.title = label;
        addrToggleBtn.setAttribute("aria-label", label);
      });

      document.getElementById("bridge-clear-devices-btn")?.addEventListener("click", async () => {
        try {
          await invoke("bridge_clear_devices");
          renderMobileBridgeSection();
          showToast(t("bridgeDevicesClearedToast"));
        } catch (err) {
          showErrorToast(err);
        }
      });

      document.getElementById("bridge-enable-toggle")?.addEventListener("change", async (ev) => {
        try {
          if (ev.target.checked) {
            await invoke("bridge_start");
          } else {
            await invoke("bridge_stop");
          }
          renderMobileBridgeSection();
        } catch (err) {
          showErrorToast(err);
          renderMobileBridgeSection();
        }
      });

      document.getElementById("bridge-regen-pin-btn")?.addEventListener("click", async () => {
        try {
          await invoke("bridge_regenerate_pin");
          renderMobileBridgeSection();
          showToast(t("bridgePinRegeneratedToast"));
        } catch (err) {
          showErrorToast(err);
        }
      });
    } catch (err) {
      if (bodyEl.isConnected) {
        bodyEl.innerHTML = `<div class="settings-row-desc">${escapeHtml(String(err))}</div>`;
      }
    }
  }

  let activeSettingsCategory = "general";

  // --- Settings View ---
  function renderSettingsView() {
    if (pendingHighlightTorrentSettings) {
      activeSettingsCategory = "downloads";
    }

    const categories = [
      {
        id: "general",
        label: t("settingsCatGeneral"),
        desc: t("settingsCatGeneralDesc"),
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>`,
      },
      {
        id: "playback",
        label: t("settingsCatPlayback"),
        desc: t("settingsCatPlaybackDesc"),
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`,
      },
      {
        id: "downloads",
        label: t("settingsCatDownloads"),
        desc: t("settingsCatDownloadsDesc"),
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
      },
      {
        id: "bridge",
        label: t("settingsCatBridge"),
        desc: t("settingsCatBridgeDesc"),
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>`,
      },
      {
        id: "updates",
        label: t("settingsCatUpdates"),
        desc: t("settingsCatUpdatesDesc"),
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="16 12 12 8 8 12"></polyline><line x1="12" y1="16" x2="12" y2="8"></line></svg>`,
      },
    ];

    if (!categories.some((c) => c.id === activeSettingsCategory)) {
      activeSettingsCategory = "general";
    }

    const panelHeadHtml = (catId) => {
      const cat = categories.find((c) => c.id === catId);
      if (!cat) return "";
      return `
        <div class="settings-panel-head">
          <div class="settings-panel-icon">${cat.icon}</div>
          <div>
            <h2 class="settings-panel-title">${escapeHtml(cat.label)}</h2>
            <p class="settings-panel-subtitle">${escapeHtml(cat.desc)}</p>
          </div>
        </div>
      `;
    };

    mainEl.innerHTML = `
      <div class="view-container settings-view-container">
        <div class="view-header settings-view-header">
          <h1 class="view-title">${escapeHtml(t("settings"))}</h1>
          <button type="button" class="btn btn-dark btn-sm settings-refresh-btn" id="settings-refresh-btn" title="${escapeHtml(t("settingsRefresh"))}">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            <span>${escapeHtml(t("settingsRefresh"))}</span>
          </button>
        </div>

        <div class="settings-layout">
          <nav class="settings-nav" role="tablist" aria-orientation="vertical" aria-label="${escapeHtml(t("settings"))}">
            ${categories
              .map((cat) => {
                const isActive = cat.id === activeSettingsCategory;
                return `
                  <button
                    type="button"
                    class="settings-tab-btn${isActive ? " is-active" : ""}"
                    role="tab"
                    id="settings-tab-${cat.id}"
                    data-settings-tab="${cat.id}"
                    aria-selected="${isActive ? "true" : "false"}"
                    aria-controls="settings-panel-${cat.id}"
                    tabindex="${isActive ? "0" : "-1"}"
                  >
                    <span class="settings-tab-icon">${cat.icon}</span>
                    <span class="settings-tab-label">${escapeHtml(cat.label)}</span>
                  </button>
                `;
              })
              .join("")}
          </nav>

          <div class="settings-panels">
            <!-- General -->
            <div
              class="settings-panel"
              role="tabpanel"
              id="settings-panel-general"
              aria-labelledby="settings-tab-general"
              data-settings-panel="general"
              ${activeSettingsCategory === "general" ? "" : "hidden"}
            >
              ${panelHeadHtml("general")}
              <section class="settings-card">
                <div class="settings-card-header">${escapeHtml(t("settingsCatAppearance"))}</div>
                <div class="settings-row">
                  <div class="settings-row-info">
                    <div class="settings-row-title">${escapeHtml(t("languageTitle"))}</div>
                    <div class="settings-row-desc">${escapeHtml(t("languageDesc"))}</div>
                  </div>
                  <div id="setting-language-slot"></div>
                </div>
                <div class="settings-row">
                  <div class="settings-row-info">
                    <div class="settings-row-title">${escapeHtml(t("defaultPageTitle"))}</div>
                    <div class="settings-row-desc">${escapeHtml(t("defaultPageDesc"))}</div>
                  </div>
                  <div id="setting-default-page-slot"></div>
                </div>
              </section>

              <section class="settings-card">
                <div class="settings-card-header">${escapeHtml(t("settingsCatSystem"))}</div>
                <div class="settings-row">
                  <div class="settings-row-info">
                    <div class="settings-row-title">${escapeHtml(t("notificationsTitle"))}</div>
                    <div class="settings-row-desc">${escapeHtml(t("notificationsDesc"))}</div>
                  </div>
                  <label class="switch" aria-label="${escapeHtml(t("notificationsTitle"))}">
                    <input type="checkbox" id="setting-notifications-toggle" ${state.settings.notifications ? "checked" : ""} />
                    <span class="switch-slider"></span>
                  </label>
                </div>
                <div class="settings-row">
                  <div class="settings-row-info">
                    <div class="settings-row-title">${escapeHtml(t("closeToTrayTitle"))}</div>
                    <div class="settings-row-desc">${escapeHtml(t("closeToTrayDesc"))}</div>
                  </div>
                  <label class="switch" aria-label="${escapeHtml(t("closeToTrayTitle"))}">
                    <input type="checkbox" id="setting-close-to-tray-toggle" ${state.settings.closeToTray !== false ? "checked" : ""} />
                    <span class="switch-slider"></span>
                  </label>
                </div>
              </section>
            </div>

            <!-- Playback & Integrations -->
            <div
              class="settings-panel"
              role="tabpanel"
              id="settings-panel-playback"
              aria-labelledby="settings-tab-playback"
              data-settings-panel="playback"
              ${activeSettingsCategory === "playback" ? "" : "hidden"}
            >
              ${panelHeadHtml("playback")}
              <section class="settings-card">
                <div class="settings-card-header">${escapeHtml(t("settingsCatPlayback"))}</div>
                <div class="settings-row">
                  <div class="settings-row-info">
                    <div class="settings-row-title">${escapeHtml(t("builtinPlayerTitle"))}</div>
                    <div class="settings-row-desc">${escapeHtml(t("builtinPlayerDesc"))}</div>
                  </div>
                  <label class="switch" aria-label="${escapeHtml(t("builtinPlayerTitle"))}">
                    <input type="checkbox" id="setting-builtin-player-toggle" ${state.settings.useBuiltinPlayer !== false ? "checked" : ""} />
                    <span class="switch-slider"></span>
                  </label>
                </div>
                <div class="settings-row">
                  <div class="settings-row-info">
                    <div class="settings-row-title">${escapeHtml(t("discordRpcTitle"))}</div>
                    <div class="settings-row-desc">${escapeHtml(t("discordRpcDesc"))}</div>
                  </div>
                  <label class="switch" aria-label="${escapeHtml(t("discordRpcTitle"))}">
                    <input type="checkbox" id="setting-discord-rpc-toggle" ${state.settings.discordRpc !== false ? "checked" : ""} />
                    <span class="switch-slider"></span>
                  </label>
                </div>
              </section>
            </div>

            <!-- Downloads & Torrent -->
            <div
              class="settings-panel"
              role="tabpanel"
              id="settings-panel-downloads"
              aria-labelledby="settings-tab-downloads"
              data-settings-panel="downloads"
              ${activeSettingsCategory === "downloads" ? "" : "hidden"}
            >
              ${panelHeadHtml("downloads")}
              <section class="settings-card" id="torrent-settings-card">
                <div class="settings-card-header">${escapeHtml(t("tsSectionHeader"))}</div>
                <div id="torrent-settings-body">${spinnerHtml("Loading torrent settings...")}</div>
              </section>
            </div>

            <!-- Mobile Bridge -->
            <div
              class="settings-panel"
              role="tabpanel"
              id="settings-panel-bridge"
              aria-labelledby="settings-tab-bridge"
              data-settings-panel="bridge"
              ${activeSettingsCategory === "bridge" ? "" : "hidden"}
            >
              ${panelHeadHtml("bridge")}
              <section class="settings-card" id="mobile-bridge-card">
                <div class="settings-card-header">Cinesoft Mobile Köprüsü (Wi-Fi)</div>
                <div id="mobile-bridge-body">${spinnerHtml("Loading bridge...")}</div>
              </section>
            </div>

            <!-- Updates & About -->
            <div
              class="settings-panel"
              role="tabpanel"
              id="settings-panel-updates"
              aria-labelledby="settings-tab-updates"
              data-settings-panel="updates"
              ${activeSettingsCategory === "updates" ? "" : "hidden"}
            >
              ${panelHeadHtml("updates")}
              <section class="settings-card settings-updates-hero">
                <div class="settings-updates-brand">
                  <div class="settings-updates-wordmark">
                    <span class="brand-cine">CINE</span><span class="brand-soft">SOFT</span>
                  </div>
                  <span class="settings-version-pill" id="setting-version-pill">v...</span>
                </div>
                <div class="settings-row">
                  <div class="settings-row-info">
                    <div class="settings-row-title">${escapeHtml(t("updatesTitle"))}</div>
                    <div class="settings-row-desc" id="setting-update-status">v...</div>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" id="setting-check-update-btn">${escapeHtml(t("checkForUpdatesBtn"))}</button>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    `;

    const tabBtns = Array.from(mainEl.querySelectorAll(".settings-tab-btn"));
    const tabPanels = Array.from(mainEl.querySelectorAll(".settings-panel"));

    const switchSettingsTab = (tabId, focusTab = false) => {
      activeSettingsCategory = tabId;
      tabBtns.forEach((btn) => {
        const active = btn.dataset.settingsTab === tabId;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
        btn.setAttribute("tabindex", active ? "0" : "-1");
        if (active && focusTab) btn.focus();
      });
      tabPanels.forEach((panel) => {
        panel.hidden = panel.dataset.settingsPanel !== tabId;
      });
    };

    tabBtns.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        switchSettingsTab(btn.dataset.settingsTab);
      });
      btn.addEventListener("keydown", (e) => {
        let nextIdx = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") nextIdx = (idx + 1) % tabBtns.length;
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabBtns.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          switchSettingsTab(tabBtns[nextIdx].dataset.settingsTab, true);
        }
      });
    });

    const langSlot = document.getElementById("setting-language-slot");
    langSlot.appendChild(
      createCustomDropdown({
        options: [
          { label: "English", value: "en" },
          { label: "Türkçe", value: "tr" },
          { label: "Español", value: "es" },
          { label: "Deutsch", value: "de" },
          { label: "Français", value: "fr" },
        ],
        value: state.settings.language,
        minWidth: "170px",
        showCheck: false,
        onChange: (val) => {
          applyLanguageChange(val);
        },
      })
    );

    const pageIcon = (view) => {
      const svg = document.querySelector(`.nav-item[data-view="${view}"] .nav-icon`);
      if (!svg) return "";
      const clone = svg.cloneNode(true);
      clone.setAttribute("class", "c-dropdown-icon");
      return clone.outerHTML;
    };

    const defaultPageSlot = document.getElementById("setting-default-page-slot");
    defaultPageSlot.appendChild(
      createCustomDropdown({
        options: [
          { label: t("home"), value: "home", icon: pageIcon("home") },
          { label: t("movies"), value: "movies", icon: pageIcon("movies") },
          { label: t("tv"), value: "tv", icon: pageIcon("tv") },
          { label: t("anime"), value: "anime", icon: pageIcon("anime") },
          { label: t("mylist"), value: "mylist", icon: pageIcon("mylist") },
          { label: t("library"), value: "library", icon: pageIcon("library") },
        ],
        value: state.settings.defaultPage,
        minWidth: "184px",
        showCheck: false,
        onChange: (val) => {
          state.settings.defaultPage = val;
          saveSettings();
        },
      })
    );

    const notifToggle = document.getElementById("setting-notifications-toggle");
    notifToggle.addEventListener("change", async () => {
      const nextVal = notifToggle.checked;
      state.settings.notifications = nextVal;
      saveSettings();
      if (torrentSettingsCache) torrentSettingsCache.notifications_enabled = nextVal;
      try {
        await invoke("app_set_notifications_enabled", { enabled: nextVal });
      } catch (err) {
        notifToggle.checked = !nextVal;
        state.settings.notifications = !nextVal;
        saveSettings();
        if (torrentSettingsCache) torrentSettingsCache.notifications_enabled = !nextVal;
        showErrorToast(err);
      }
    });

    const closeToTrayToggle = document.getElementById("setting-close-to-tray-toggle");
    closeToTrayToggle.addEventListener("change", async () => {
      const nextVal = closeToTrayToggle.checked;
      state.settings.closeToTray = nextVal;
      saveSettings();
      if (torrentSettingsCache) torrentSettingsCache.close_to_tray = nextVal;
      try {
        await invoke("app_set_close_to_tray", { enabled: nextVal });
      } catch (err) {
        closeToTrayToggle.checked = !nextVal;
        state.settings.closeToTray = !nextVal;
        saveSettings();
        if (torrentSettingsCache) torrentSettingsCache.close_to_tray = !nextVal;
        showErrorToast(err);
      }
    });

    const builtinPlayerToggle = document.getElementById("setting-builtin-player-toggle");
    builtinPlayerToggle.addEventListener("change", () => {
      state.settings.useBuiltinPlayer = builtinPlayerToggle.checked;
      saveSettings();
    });

    const discordRpcToggle = document.getElementById("setting-discord-rpc-toggle");
    discordRpcToggle?.addEventListener("change", async () => {
      const nextVal = discordRpcToggle.checked;
      state.settings.discordRpc = nextVal;
      saveSettings();
      try {
        await invoke("app_set_discord_rpc_enabled", { enabled: nextVal });
      } catch (err) {
        console.warn("Discord RPC toggle warning:", err);
      }
    });

    const updateStatusEl = document.getElementById("setting-update-status");
    renderMobileBridgeSection();
    document.getElementById("settings-refresh-btn")?.addEventListener("click", () => {
      renderSettingsView();
    });
    const checkUpdateBtn = document.getElementById("setting-check-update-btn");
    const versionPillEl = document.getElementById("setting-version-pill");
    let currentAppVersion = "";
    invoke("app_get_version")
      .then((ver) => {
        currentAppVersion = ver || "";
        if (currentAppVersion) {
          if (updateStatusEl?.isConnected) {
            updateStatusEl.textContent = t("updatesCurrentVersion", { version: currentAppVersion });
          }
          if (versionPillEl?.isConnected) {
            versionPillEl.textContent = `v${currentAppVersion}`;
          }
        }
      })
      .catch(() => {});

    checkUpdateBtn?.addEventListener("click", async () => {
      if (checkUpdateBtn.disabled) return;
      checkUpdateBtn.disabled = true;
      if (updateStatusEl) updateStatusEl.textContent = t("updateChecking");
      try {
        const update = await invoke("app_check_update");
        if (!checkUpdateBtn.isConnected) return;
        if (update && update.version) {
          pendingAutoUpdateInfo = null;
          lastAutoPromptedUpdateVersion = update.version;
          if (updateStatusEl) {
            updateStatusEl.textContent = t("updateAvailableDesc", { version: update.version });
          }
          openUpdateAvailableModal(update, (phase, errMsg) => {
            if (!updateStatusEl?.isConnected) return;
            if (phase === "installing") {
              updateStatusEl.textContent = t("updateInstalling");
            } else if (phase === "error") {
              updateStatusEl.textContent = t("updateError", { error: errMsg });
            }
          });
        } else {
          const ver = currentAppVersion || (await invoke("app_get_version").catch(() => "")) || "1.3.0";
          const msg = t("updateUpToDate", { version: ver });
          if (updateStatusEl) updateStatusEl.textContent = msg;
          showToast(msg);
        }
      } catch (err) {
        if (!checkUpdateBtn.isConnected) return;
        const msg = t("updateError", { error: String(err) });
        if (updateStatusEl) updateStatusEl.textContent = msg;
        showToast(msg, { force: true });
      } finally {
        if (checkUpdateBtn.isConnected) checkUpdateBtn.disabled = false;
      }
    });

    loadAndRenderTorrentSettings();
  }

  async function loadAndRenderTorrentSettings() {
    const bodyEl = document.getElementById("torrent-settings-body");
    const cardEl = document.getElementById("torrent-settings-card");
    if (!bodyEl) return;

    try {
      const resp = await invoke("torrent_get_settings");
      if (state.currentView !== "settings" || !bodyEl.isConnected) return;
      torrentSettingsCache = resp;
      if (resp.download_dir) downloadsDirCache = resp.download_dir;
      if (typeof resp.close_to_tray === "boolean") {
        state.settings.closeToTray = resp.close_to_tray;
        saveSettings();
        const closeToTrayEl = document.getElementById("setting-close-to-tray-toggle");
        if (closeToTrayEl) closeToTrayEl.checked = resp.close_to_tray;
      }
      if (typeof resp.notifications_enabled === "boolean") {
        state.settings.notifications = resp.notifications_enabled;
        saveSettings();
        const notifEl = document.getElementById("setting-notifications-toggle");
        if (notifEl) notifEl.checked = resp.notifications_enabled;
      }
      paintTorrentSettingsBody(bodyEl, resp);

      if (pendingHighlightTorrentSettings && cardEl) {
        pendingHighlightTorrentSettings = false;
        requestAnimationFrame(() => {
          cardEl.scrollIntoView({ behavior: "smooth", block: "start" });
          cardEl.classList.remove("settings-card-highlight");
          void cardEl.offsetWidth;
          cardEl.classList.add("settings-card-highlight");
          setTimeout(() => cardEl.classList.remove("settings-card-highlight"), 1800);
        });
      }
    } catch (err) {
      if (!bodyEl.isConnected) return;
      bodyEl.innerHTML = `<div class="settings-row"><div class="dl-inline-error">${escapeHtml(err)}</div></div>`;
    }
  }

  function paintTorrentSettingsBody(bodyEl, cfg) {
    const restartBadge = `<span class="ts-badge ts-badge-restart">${escapeHtml(t("tsRestartBadge"))}</span>`;
    const liveBadge = `<span class="ts-badge ts-badge-live">${escapeHtml(t("tsLiveBadge"))}</span>`;

    bodyEl.innerHTML = `
      <div class="ts-restart-banner" id="ts-restart-banner" style="display: ${cfg.requires_restart ? "flex" : "none"};">
        <span>${escapeHtml(t("tsRestartBanner"))}</span>
      </div>

      <div class="ts-group-label">${escapeHtml(t("tsGroupStorage"))}</div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("dlSettingsTitle"))}</div>
          <div class="settings-row-desc ts-dir-value" id="ts-download-dir-val" title="${escapeHtml(cfg.download_dir || "")}">${escapeHtml(cfg.download_dir || t("dlSettingsDesc"))}</div>
        </div>
        <div class="ts-inline-btns">
          <button type="button" class="btn btn-dark btn-sm" id="ts-dir-change-btn">${escapeHtml(t("dlChangeFolder"))}</button>
          <button type="button" class="btn btn-dark btn-sm" id="ts-dir-open-btn">${escapeHtml(t("dlOpen"))}</button>
        </div>
      </div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("tsSkipJunkTitle"))}</div>
          <div class="settings-row-desc">${escapeHtml(t("tsSkipJunkDesc"))}</div>
        </div>
        <label class="switch">
          <input type="checkbox" id="ts-skip-junk" ${cfg.auto_skip_junk_files ? "checked" : ""} />
          <span class="switch-slider"></span>
        </label>
      </div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("tsConfirmSingleTitle"))}</div>
          <div class="settings-row-desc">${escapeHtml(t("tsConfirmSingleDesc"))}</div>
        </div>
        <label class="switch">
          <input type="checkbox" id="ts-confirm-single" ${cfg.confirm_single_file_download ? "checked" : ""} />
          <span class="switch-slider"></span>
        </label>
      </div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("tsOpenOnAddTitle"))}</div>
          <div class="settings-row-desc">${escapeHtml(t("tsOpenOnAddDesc"))}</div>
        </div>
        <label class="switch">
          <input type="checkbox" id="ts-open-on-add" ${cfg.open_downloads_on_add ? "checked" : ""} />
          <span class="switch-slider"></span>
        </label>
      </div>

      <div class="ts-group-label">${escapeHtml(t("tsGroupQueue"))}</div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("tsMaxActiveTitle"))} ${liveBadge}</div>
          <div class="settings-row-desc">${escapeHtml(t("tsMaxActiveDesc"))}</div>
        </div>
        <div id="ts-max-active-slot"></div>
      </div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("tsAutoPauseTitle"))} ${liveBadge}</div>
          <div class="settings-row-desc">${escapeHtml(t("tsAutoPauseDesc"))}</div>
        </div>
        <label class="switch">
          <input type="checkbox" id="ts-auto-pause" ${cfg.auto_pause_on_complete ? "checked" : ""} />
          <span class="switch-slider"></span>
        </label>
      </div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("tsCleanUnselectedTitle"))} ${liveBadge}</div>
          <div class="settings-row-desc">${escapeHtml(t("tsCleanUnselectedDesc"))}</div>
        </div>
        <label class="switch">
          <input type="checkbox" id="ts-clean-unselected" ${cfg.clean_unselected_on_complete !== false ? "checked" : ""} />
          <span class="switch-slider"></span>
        </label>
      </div>

      <div class="ts-group-label">${escapeHtml(t("tsGroupSpeed"))}</div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("tsDownLimitTitle"))} ${liveBadge}</div>
          <div class="settings-row-desc">${escapeHtml(t("tsDownLimitDesc"))}</div>
        </div>
        <input type="number" min="0" step="50" class="ts-input ts-input-num" id="ts-down-limit" placeholder="0" value="${cfg.download_limit_kbps ? escapeHtml(cfg.download_limit_kbps) : ""}" />
      </div>

      <div class="settings-row">
        <div class="settings-row-info">
          <div class="settings-row-title">${escapeHtml(t("tsUpLimitTitle"))} ${liveBadge}</div>
          <div class="settings-row-desc">${escapeHtml(t("tsUpLimitDesc"))}</div>
        </div>
        <input type="number" min="0" step="50" class="ts-input ts-input-num" id="ts-up-limit" placeholder="0" value="${cfg.upload_limit_kbps ? escapeHtml(cfg.upload_limit_kbps) : ""}" />
      </div>

      <div class="ts-advanced-accordion" id="ts-advanced-accordion">
        <button type="button" class="ts-advanced-toggle" id="ts-advanced-toggle" aria-expanded="false">
          <span class="ts-advanced-toggle-left">
            <span>${escapeHtml(t("tsAdvancedSettings"))}</span>
            <span class="ts-badge ts-badge-restart" id="ts-adv-restart-pill" style="display: ${
              cfg.requires_restart ? "inline-flex" : "none"
            };">${escapeHtml(t("tsRestartBadge"))}</span>
          </span>
          <svg class="ts-advanced-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
        </button>
        <div class="ts-advanced-body" id="ts-advanced-body" hidden>
          <div class="settings-row">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsDhtTitle"))} ${restartBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsDhtDesc"))}</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="ts-dht" ${cfg.enable_dht ? "checked" : ""} />
              <span class="switch-slider"></span>
            </label>
          </div>

          <div class="settings-row">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsTrackersTitle"))} ${restartBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsTrackersDesc"))}</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="ts-trackers" ${cfg.enable_trackers ? "checked" : ""} />
              <span class="switch-slider"></span>
            </label>
          </div>

          <div class="settings-row">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsLsdTitle"))} ${restartBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsLsdDesc"))}</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="ts-lsd" ${cfg.enable_lsd ? "checked" : ""} />
              <span class="switch-slider"></span>
            </label>
          </div>

          <div class="settings-row">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsListenerTitle"))} ${restartBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsListenerDesc"))}</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="ts-listener" ${cfg.enable_listener ? "checked" : ""} />
              <span class="switch-slider"></span>
            </label>
          </div>

          <div class="settings-row ts-listener-dep${cfg.enable_listener ? "" : " is-disabled"}" id="ts-listen-port-row">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsListenPortTitle"))} ${restartBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsListenPortDesc"))}</div>
            </div>
            <input type="number" min="0" max="65535" class="ts-input ts-input-num" id="ts-listen-port" value="${escapeHtml(cfg.listen_port ?? 4240)}" ${cfg.enable_listener ? "" : "disabled"} />
          </div>

          <div class="settings-row ts-listener-dep${cfg.enable_listener ? "" : " is-disabled"}" id="ts-upnp-row">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsUpnpTitle"))} ${restartBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsUpnpDesc"))}</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="ts-upnp" ${cfg.enable_upnp ? "checked" : ""} ${cfg.enable_listener ? "" : "disabled"} />
              <span class="switch-slider"></span>
            </label>
          </div>

          <div class="settings-row">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsTcpTitle"))} ${restartBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsTcpDesc"))}</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="ts-tcp" ${cfg.enable_tcp ? "checked" : ""} />
              <span class="switch-slider"></span>
            </label>
          </div>

          <div class="settings-row">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsProxyTitle"))} ${restartBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsProxyDesc"))}</div>
            </div>
            <input type="text" class="ts-input ts-input-wide" id="ts-proxy-url" placeholder="socks5://127.0.0.1:1080" value="${escapeHtml(cfg.proxy_url || "")}" autocomplete="off" />
          </div>

          <div class="settings-row settings-row-col">
            <div class="settings-row-info">
              <div class="settings-row-title">${escapeHtml(t("tsExtraTrackersTitle"))} ${liveBadge}</div>
              <div class="settings-row-desc">${escapeHtml(t("tsExtraTrackersDesc"))}</div>
            </div>
            <textarea class="ts-textarea" id="ts-extra-trackers" rows="3" placeholder="udp://tracker.opentrackr.org:1337/announce">${escapeHtml(
              (cfg.extra_trackers || []).join("\n")
            )}</textarea>
          </div>
        </div>
      </div>

      <div class="settings-row ts-footer-row">
        <div class="dl-inline-error" id="ts-error"></div>
        <div class="ts-footer-actions">
          <button type="button" class="btn btn-dark btn-sm" id="ts-reset-btn">${escapeHtml(t("tsResetBtn"))}</button>
          <button type="button" class="btn btn-primary btn-sm" id="ts-save-btn">${escapeHtml(t("tsApplyChanges"))}</button>
        </div>
      </div>
    `;

    let maxActiveVal = cfg.max_active_downloads ?? 2;
    const maxActiveSlot = bodyEl.querySelector("#ts-max-active-slot");
    maxActiveSlot.appendChild(
      createCustomDropdown({
        options: [
          { label: "1", value: "1" },
          { label: "2", value: "2" },
          { label: "3", value: "3" },
          { label: "5", value: "5" },
          { label: t("tsUnlimited"), value: "0" },
        ],
        value: String(maxActiveVal),
        minWidth: "140px",
        showCheck: false,
        onChange: (val) => {
          maxActiveVal = Number(val);
          persistSettingsPatch({ max_active_downloads: maxActiveVal });
        },
      })
    );

    const errEl = bodyEl.querySelector("#ts-error");
    const bannerEl = bodyEl.querySelector("#ts-restart-banner");
    const advAccordion = bodyEl.querySelector("#ts-advanced-accordion");
    const advToggleBtn = bodyEl.querySelector("#ts-advanced-toggle");
    const advBodyEl = bodyEl.querySelector("#ts-advanced-body");
    const advRestartPill = bodyEl.querySelector("#ts-adv-restart-pill");
    const dirValEl = bodyEl.querySelector("#ts-download-dir-val");
    const listenerCb = bodyEl.querySelector("#ts-listener");
    const portInput = bodyEl.querySelector("#ts-listen-port");
    const upnpCb = bodyEl.querySelector("#ts-upnp");
    const portRow = bodyEl.querySelector("#ts-listen-port-row");
    const upnpRow = bodyEl.querySelector("#ts-upnp-row");

    const setAdvancedExpanded = (expanded) => {
      advToggleBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
      advAccordion.classList.toggle("is-open", expanded);
      advBodyEl.hidden = !expanded;
    };

    advToggleBtn.addEventListener("click", () => {
      const isOpen = advToggleBtn.getAttribute("aria-expanded") === "true";
      setAdvancedExpanded(!isOpen);
    });

    const syncListenerDeps = () => {
      const enabled = listenerCb.checked;
      portInput.disabled = !enabled;
      upnpCb.disabled = !enabled;
      portRow.classList.toggle("is-disabled", !enabled);
      upnpRow.classList.toggle("is-disabled", !enabled);
    };

    const collectSettingsFromForm = () => {
      const portNum = Number(portInput.value);
      if (!Number.isInteger(portNum) || portNum < 0 || portNum > 65535) {
        const e = new Error("Listen port must be an integer between 0 and 65535.");
        e.isAdvanced = true;
        throw e;
      }

      const downRaw = bodyEl.querySelector("#ts-down-limit").value.trim();
      const upRaw = bodyEl.querySelector("#ts-up-limit").value.trim();
      const downNum = downRaw === "" ? 0 : Number(downRaw);
      const upNum = upRaw === "" ? 0 : Number(upRaw);
      if (!Number.isFinite(downNum) || downNum < 0 || !Number.isFinite(upNum) || upNum < 0) {
        throw new Error("Speed limits must be 0 or a positive number (KB/s).");
      }

      const trackersRaw = bodyEl
        .querySelector("#ts-extra-trackers")
        .value.split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      const proxyTrimmed = bodyEl.querySelector("#ts-proxy-url").value.trim();

      return {
        download_dir: downloadsDirCache || cfg.download_dir || "",
        auto_skip_junk_files: bodyEl.querySelector("#ts-skip-junk").checked,
        confirm_single_file_download: bodyEl.querySelector("#ts-confirm-single").checked,
        open_downloads_on_add: bodyEl.querySelector("#ts-open-on-add").checked,
        max_active_downloads: maxActiveVal,
        auto_pause_on_complete: bodyEl.querySelector("#ts-auto-pause").checked,
        clean_unselected_on_complete: bodyEl.querySelector("#ts-clean-unselected").checked,
        download_limit_kbps: downNum > 0 ? Math.floor(downNum) : null,
        upload_limit_kbps: upNum > 0 ? Math.floor(upNum) : null,
        enable_dht: bodyEl.querySelector("#ts-dht").checked,
        enable_trackers: bodyEl.querySelector("#ts-trackers").checked,
        enable_lsd: bodyEl.querySelector("#ts-lsd").checked,
        enable_listener: listenerCb.checked,
        listen_port: portNum,
        enable_upnp: upnpCb.checked,
        enable_tcp: bodyEl.querySelector("#ts-tcp").checked,
        proxy_url: proxyTrimmed ? proxyTrimmed : null,
        extra_trackers: trackersRaw,
        close_to_tray: Boolean(
          document.getElementById("setting-close-to-tray-toggle")?.checked ??
            torrentSettingsCache?.close_to_tray ??
            state.settings.closeToTray ??
            true
        ),
        notifications_enabled: Boolean(
          document.getElementById("setting-notifications-toggle")?.checked ??
            torrentSettingsCache?.notifications_enabled ??
            state.settings.notifications ??
            true
        ),
      };
    };

    const applySettingsResponse = (updated, showSavedToast = false) => {
      torrentSettingsCache = updated;
      if (updated.download_dir) downloadsDirCache = updated.download_dir;
      bannerEl.style.display = updated.requires_restart ? "flex" : "none";
      if (advRestartPill) {
        advRestartPill.style.display = updated.requires_restart ? "inline-flex" : "none";
      }
      if (showSavedToast) showToast(t("tsSavedToast"));
    };

    const persistSettingsPatch = async (patch) => {
      errEl.textContent = "";
      const base = torrentSettingsCache || cfg;
      const { requires_restart: _ignored, ...baseSettings } = base;
      const nextSettings = {
        ...baseSettings,
        download_dir: downloadsDirCache || baseSettings.download_dir || "",
        ...patch,
      };
      try {
        const updated = await invoke("torrent_update_settings", { settings: nextSettings });
        applySettingsResponse(updated, false);
        return true;
      } catch (err) {
        const errStr = String(err);
        if (/proxy|tcp|tracker|port/i.test(errStr)) {
          setAdvancedExpanded(true);
        }
        errEl.textContent = errStr;
        return false;
      }
    };

    const persistCurrentForm = async (showSavedToast = true) => {
      errEl.textContent = "";
      let nextSettings;
      try {
        nextSettings = collectSettingsFromForm();
      } catch (validationErr) {
        if (validationErr?.isAdvanced) setAdvancedExpanded(true);
        errEl.textContent = validationErr.message || String(validationErr);
        return false;
      }

      try {
        const updated = await invoke("torrent_update_settings", { settings: nextSettings });
        applySettingsResponse(updated, showSavedToast);
        return true;
      } catch (err) {
        const errStr = String(err);
        if (/proxy|tcp|tracker|port/i.test(errStr)) {
          setAdvancedExpanded(true);
        }
        errEl.textContent = errStr;
        return false;
      }
    };

    bodyEl.querySelector("#ts-dir-change-btn").addEventListener("click", () => {
      pickDownloadDir((savedPath) => {
        if (dirValEl && dirValEl.isConnected) {
          dirValEl.textContent = savedPath;
          dirValEl.title = savedPath;
        }
      });
    });

    bodyEl.querySelector("#ts-dir-open-btn").addEventListener("click", async () => {
      try {
        await invoke("torrent_open_download_dir");
      } catch (err) {
        showErrorToast(err);
      }
    });

    // Auto-save toggles immediately without validating unrelated unfinished text/number inputs
    [
      ["#ts-skip-junk", "auto_skip_junk_files"],
      ["#ts-confirm-single", "confirm_single_file_download"],
      ["#ts-open-on-add", "open_downloads_on_add"],
      ["#ts-auto-pause", "auto_pause_on_complete"],
      ["#ts-clean-unselected", "clean_unselected_on_complete"],
      ["#ts-dht", "enable_dht"],
      ["#ts-trackers", "enable_trackers"],
      ["#ts-lsd", "enable_lsd"],
      ["#ts-upnp", "enable_upnp"],
      ["#ts-tcp", "enable_tcp"],
    ].forEach(([sel, key]) => {
      const el = bodyEl.querySelector(sel);
      el?.addEventListener("change", () => {
        persistSettingsPatch({ [key]: el.checked });
      });
    });

    listenerCb.addEventListener("change", () => {
      syncListenerDeps();
      persistSettingsPatch({ enable_listener: listenerCb.checked });
    });

    bodyEl.querySelector("#ts-save-btn").addEventListener("click", () => {
      persistCurrentForm(true);
    });

    bodyEl.querySelector("#ts-reset-btn").addEventListener("click", () => {
      openResetTorrentSettingsModal(async () => {
        try {
          const resetResp = await invoke("torrent_reset_settings");
          torrentSettingsCache = resetResp;
          if (resetResp.download_dir) downloadsDirCache = resetResp.download_dir;
          paintTorrentSettingsBody(bodyEl, resetResp);
          showToast(t("tsResetToast"));
        } catch (err) {
          errEl.textContent = String(err);
        }
      });
    });
  }

  // --- Detail View ---
  function goBackFromDetail() {
    if (state.detailHistory.length > 0) {
      const prev = state.detailHistory.pop();
      openDetail(prev.mediaType, prev.id, {
        fromHistory: true,
        restoreScrollTop: prev.scrollTop || 0,
      });
      return;
    }
    state.currentDetailRef = null;
    navigateTo(state.previousView || "home", { restoreScroll: true });
  }

  async function openDetail(mediaType, id, { fromHistory = false, restoreScrollTop = 0 } = {}) {
    stopHeroSlideshow();
    stopDiscoverObserver();
    stopDownloadsPolling();
    closeCardActionMenu();
    if (state.currentView !== "detail") {
      state.previousView = state.currentView;
      state.viewScrollPositions[state.currentView] = mainEl.scrollTop;
      state.detailHistory = [];
    } else if (
      !fromHistory &&
      state.currentDetailRef &&
      (state.currentDetailRef.mediaType !== mediaType || state.currentDetailRef.id !== id)
    ) {
      state.detailHistory.push({
        mediaType: state.currentDetailRef.mediaType,
        id: state.currentDetailRef.id,
        scrollTop: mainEl.scrollTop,
      });
    }
    state.currentDetailRef = { mediaType, id };
    state.currentView = "detail";
    const reqId = ++detailRequestId;
    const language = getTmdbLanguage();
    mainEl.scrollTop = 0;
    mainEl.innerHTML = `<div class="view-container">${spinnerHtml("Loading details...")}</div>`;

    try {
      const details = await invoke("get_details", { mediaType, id, language });
      if (reqId !== detailRequestId || state.currentView !== "detail") return;
      if (mediaType !== "anime" && getTmdbLanguage() !== language) return;
      state.detail = details;
      renderDetailView(details);
      if (restoreScrollTop > 0) {
        requestAnimationFrame(() => {
          if (state.currentView === "detail" && reqId === detailRequestId) {
            mainEl.scrollTop = restoreScrollTop;
          }
        });
      }
    } catch (err) {
      if (reqId !== detailRequestId || state.currentView !== "detail") return;
      mainEl.innerHTML = `
        <div class="view-container">
          <button class="btn btn-dark btn-sm" id="detail-err-back">${escapeHtml(t("back"))}</button>
          <div class="state-box" style="margin-top: 20px;">
            <h3>Could not load details</h3>
            <p>${escapeHtml(err)}</p>
          </div>
        </div>
      `;
      document.getElementById("detail-err-back")?.addEventListener("click", () => {
        goBackFromDetail();
      });
    }
  }

  function findYoutubeTrailer(videos) {
    const list = videos?.results || [];
    const yt = list.filter((v) => v.site === "YouTube" && v.key);
    return (
      yt.find((v) => v.type === "Trailer" && v.official) ||
      yt.find((v) => v.type === "Trailer") ||
      yt.find((v) => v.type === "Teaser") ||
      yt[0] ||
      null
    );
  }

  function renderDetailView(details) {
    const type = normalizeType(details.media_type);
    const title = getTitle(details);
    const year = getYear(details);
    const rating = formatRating(details.vote_average);
    const saved = isInMyList(details);
    const watched = isWatched(details);
    const backdropUrl = resolveImg(details.backdrop_path, "w1280");
    const posterUrl = resolveImg(details.poster_path, "w500");
    const trailer = findYoutubeTrailer(details.videos);
    const cast = (details.credits?.cast || []).slice(0, 14);
    const directors =
      type !== "anime"
        ? (details.credits?.crew || [])
            .filter((c) => c.job === "Director" || c.job === "Series Director")
            .slice(0, 3)
        : [];
    const rawRecs = [
      ...(details.recommendations?.results || []),
      ...(details.similar?.results || []),
    ];
    const seenRecKeys = new Set([`${type}:${details.id}`]);
    const recommended = rawRecs
      .filter((r) => {
        const k = `${normalizeType(r.media_type || type)}:${r.id}`;
        if (seenRecKeys.has(k)) return false;
        seenRecKeys.add(k);
        return true;
      })
      .slice(0, 16);
    const collection = type === "movie" ? details.belongs_to_collection || null : null;
    const seenPaths = new Set(details.backdrop_path ? [details.backdrop_path] : []);
    const photos = (details.images?.backdrops || [])
      .filter((img) => {
        if (!img.file_path || seenPaths.has(img.file_path) || !resolveImg(img.file_path, "w780")) return false;
        seenPaths.add(img.file_path);
        return true;
      })
      .slice(0, 8);
    const imdbId = details.imdb_id || details.external_ids?.imdb_id || "";

    const isEpisodic =
      type === "tv" || (type === "anime" && Array.isArray(details.seasons) && details.seasons.length > 0);
    const torrentMediaType = isEpisodic ? "series" : "movie";

    const runtimeText =
      !isEpisodic && details.runtime
        ? `${details.runtime} ${t("minShort")}`
        : type === "anime" && details.number_of_episodes
        ? `${details.number_of_episodes} ${t("episodeLabel")}`
        : isEpisodic && details.number_of_seasons
        ? `${details.number_of_seasons} ${t("seasonLabel")}`
        : "";

    const validSeasons = isEpisodic
      ? (details.seasons || []).filter((s) => s.season_number > 0 && s.episode_count > 0)
      : [];
    const seasons =
      validSeasons.length > 0
        ? validSeasons
        : isEpisodic
        ? [{ season_number: 1, name: "Season 1", episode_count: 12 }]
        : [];

    mainEl.innerHTML = `
      <div class="detail-backdrop" ${backdropUrl ? `style="background-image: url('${escapeHtml(backdropUrl)}')"` : ""}>
        <div class="detail-top-bar">
          <button class="btn btn-dark btn-sm" id="detail-back-btn">${escapeHtml(t("back"))}</button>
        </div>
        <div class="detail-header">
          <div class="detail-poster ${watched ? "is-watched" : ""}" id="detail-poster">
            ${
              posterUrl
                ? `<img src="${escapeHtml(posterUrl)}" alt="${escapeHtml(title)}" decoding="async" />`
                : `<div class="poster-placeholder">${escapeHtml(title)}</div>`
            }
            ${watched ? `<div class="watched-badge">${WATCHED_EYE_SVG}<span>${escapeHtml(t("watched"))}</span></div>` : ""}
          </div>
          <div class="detail-meta-col">
            <h1 class="detail-title">${escapeHtml(title)}</h1>
            ${details.tagline ? `<div class="detail-tagline">"${escapeHtml(details.tagline)}"</div>` : ""}
            <div class="detail-facts">
              <span class="hero-rating"><span class="star">★</span> ${rating}</span>
              ${year ? `<span>${escapeHtml(year)}</span>` : ""}
              ${runtimeText ? `<span>${escapeHtml(runtimeText)}</span>` : ""}
              ${(details.genres || []).map((g) => `<span class="fact-pill">${escapeHtml(g.name)}</span>`).join("")}
            </div>
            ${
              directors.length > 0
                ? `<div class="detail-directors">
                    <span class="detail-directors-label">${escapeHtml(t("directorLabel"))}:</span>
                    ${directors
                      .map(
                        (d) =>
                          `<button type="button" class="detail-person-link" data-person-id="${d.id}" data-person-name="${escapeHtml(d.name)}">${escapeHtml(d.name)}</button>`
                      )
                      .join(`<span class="detail-directors-sep">·</span>`)}
                  </div>`
                : ""
            }
            <p class="detail-overview">${escapeHtml(details.overview || t("noOverview"))}</p>
            <div class="detail-actions">
              <button class="btn btn-primary" id="open-sources-btn">${escapeHtml(t("sources"))}</button>
              <button class="btn btn-dark ${saved ? "in-list" : ""}" id="detail-list-btn">
                ${saved ? escapeHtml(t("inMyList")) : escapeHtml(t("addToList"))}
              </button>
              ${
                trailer
                  ? `<button class="btn btn-dark" id="scroll-trailer-btn">▶ ${escapeHtml(t("trailer"))}</button>`
                  : ""
              }
            </div>
          </div>
        </div>
      </div>

      <div class="detail-body">
        ${
          cast.length > 0
            ? `
          <section class="section-block">
            <div class="section-header">
              <h2 class="section-title">${escapeHtml(t("cast"))}</h2>
            </div>
            <div class="cast-row">
              ${cast
                .map((person) => {
                  const photo = resolveImg(person.profile_path, "w185") || null;
                  const initials = (person.name || "?")
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  return `
                    <div class="cast-card${type !== "anime" ? " is-clickable" : ""}" ${
                      type !== "anime"
                        ? `data-person-id="${person.id}" data-person-name="${escapeHtml(person.name)}" role="button" tabindex="0"`
                        : ""
                    }>
                      ${
                        photo
                          ? `<img class="cast-photo" src="${escapeHtml(photo)}" alt="${escapeHtml(person.name)}" loading="lazy" decoding="async" />`
                          : `<div class="cast-photo-fallback">${escapeHtml(initials)}</div>`
                      }
                      <div class="cast-info">
                        <div class="cast-name" title="${escapeHtml(person.name)}">${escapeHtml(person.name)}</div>
                        <div class="cast-role" title="${escapeHtml(person.character || "")}">${escapeHtml(
                    person.character || ""
                  )}</div>
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </section>
        `
            : ""
        }

        ${
          photos.length > 0
            ? `
          <section class="section-block">
            <div class="section-header">
              <h2 class="section-title">${escapeHtml(t("photos"))}</h2>
            </div>
            <div class="gallery-grid" id="detail-gallery">
              ${photos
                .map(
                  (img, i) => `
                  <div class="gallery-item" title="View full image">
                    <img src="${escapeHtml(resolveImg(img.file_path, "w780"))}" alt="${escapeHtml(title)} still ${i + 1}" loading="lazy" decoding="async" />
                  </div>
                `
                )
                .join("")}
            </div>
          </section>
        `
            : ""
        }

        ${
          trailer
            ? `
          <section class="section-block" id="detail-trailer-section">
            <div class="section-header">
              <h2 class="section-title">${escapeHtml(t("trailer"))}</h2>
            </div>
            <div class="trailer-wrap">
              <iframe
                src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key.trim())}?rel=0"
                title="${escapeHtml(trailer.name || `${title} Trailer`)}"
                referrerpolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
              ></iframe>
            </div>
          </section>
        `
            : ""
        }

        ${collection ? `<section class="section-block" id="detail-collection-section"></section>` : ""}

        ${
          recommended.length > 0
            ? `
          <section class="section-block">
            <div class="section-header">
              <h2 class="section-title">${escapeHtml(t("recommendedTitles"))}</h2>
            </div>
            <div class="home-grid" id="detail-recommended-grid"></div>
          </section>
        `
            : ""
        }
      </div>
    `;

    document.getElementById("detail-back-btn").addEventListener("click", () => {
      goBackFromDetail();
    });

    const listBtn = document.getElementById("detail-list-btn");
    const detailPoster = document.getElementById("detail-poster");
    listBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openMediaActionMenu({
        trigger: listBtn,
        item: details,
        align: "left",
        onListChange: (nowSaved) => {
          listBtn.classList.toggle("in-list", nowSaved);
          listBtn.textContent = nowSaved ? t("inMyList") : t("addToList");
        },
        onWatchedChange: (nowWatched) => {
          detailPoster?.classList.toggle("is-watched", nowWatched);
          syncPosterWatchedBadge(detailPoster, nowWatched);
        },
      });
    });

    document.getElementById("scroll-trailer-btn")?.addEventListener("click", () => {
      document.getElementById("detail-trailer-section")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("open-sources-btn")?.addEventListener("click", () => {
      openSourcesModal({
        title,
        year,
        imdbId,
        posterUrl: resolveImg(details.poster_path, "w342") || "",
        backdropUrl: resolveImg(details.backdrop_path, "w780") || "",
        mediaType: type,
        tmdbId: type !== "anime" ? details.id : null,
        isEpisodic,
        isAnime: type === "anime",
        anilistId: type === "anime" ? details.id : null,
        malId: details.mal_id ?? null,
        torrentMediaType,
        seasons,
      });
    });

    const photoUrls = photos.map((img) => resolveImg(img.file_path, "w1280")).filter(Boolean);
    document.querySelectorAll("#detail-gallery .gallery-item").forEach((el, idx) => {
      el.addEventListener("click", () => {
        openLightbox(photoUrls, idx, title);
      });
    });

    // Clickable cast & directors -> Person Filmography modal
    mainEl.querySelectorAll("[data-person-id]").forEach((el) => {
      const pid = Number(el.getAttribute("data-person-id"));
      const pname = el.getAttribute("data-person-name") || "";
      if (!pid) return;
      const trigger = () => openPersonModal(pid, pname);
      el.addEventListener("click", trigger);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          trigger();
        }
      });
    });

    // Render Recommended / Similar titles
    const recGrid = document.getElementById("detail-recommended-grid");
    if (recGrid && recommended.length > 0) {
      recommended.forEach((item) => {
        const normalizedItem = {
          ...item,
          media_type: item.media_type || type,
        };
        recGrid.appendChild(createMediaCard(normalizedItem));
      });
    }

    // Load & render Collection section asynchronously
    if (collection?.id) {
      const colSection = document.getElementById("detail-collection-section");
      const currentDetailId = details.id;
      invoke("get_collection", {
        collectionId: collection.id,
        language: getTmdbLanguage(),
      })
        .then((col) => {
          if (!colSection || !colSection.isConnected || !col?.parts?.length) return;
          const colBg = resolveImg(col.backdrop_path || collection.backdrop_path, "w1280");
          colSection.innerHTML = `
            <div class="section-header">
              <h2 class="section-title">${escapeHtml(t("collectionTitle"))}</h2>
            </div>
            <div class="collection-banner" ${colBg ? `style="background-image:url('${escapeHtml(colBg)}')"` : ""}>
              <div class="collection-banner-scrim">
                <div class="collection-banner-head">
                  <div class="collection-name">${escapeHtml(col.name)}</div>
                  <span class="collection-count">${escapeHtml(t("collectionMoviesCount", { n: col.parts.length }))}</span>
                </div>
                ${col.overview ? `<p class="collection-overview">${escapeHtml(col.overview)}</p>` : ""}
                <div class="collection-parts-row" id="collection-parts-row"></div>
              </div>
            </div>
          `;
          const partsRow = colSection.querySelector("#collection-parts-row");
          col.parts.forEach((part) => {
            const partCard = createMediaCard({ ...part, media_type: "movie" });
            if (part.id === currentDetailId) {
              partCard.classList.add("is-current-part");
            }
            partsRow.appendChild(partCard);
          });
        })
        .catch(() => {});
    }
  }

  function openPersonModal(personId, fallbackName = "") {
    if (!personId) return;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-person";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-person">
        <div class="modal-header">
          <div class="modal-title">${escapeHtml(fallbackName || t("personFilmography"))}</div>
          <button class="modal-close-btn" id="person-modal-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body person-modal-body" id="person-modal-body">
          ${spinnerHtml(t("personLoading"))}
        </div>
      </div>
    `;

    let closed = false;
    const close = () => {
      closed = true;
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#person-modal-close")?.addEventListener("click", close);
    document.body.appendChild(overlay);

    const bodyEl = overlay.querySelector("#person-modal-body");
    const titleEl = overlay.querySelector(".modal-title");

    invoke("get_person_details", {
      personId,
      language: getTmdbLanguage(),
    })
      .then((person) => {
        if (closed || !bodyEl?.isConnected) return;
        if (titleEl && person.name) titleEl.textContent = person.name;

        const photoUrl = resolveImg(person.profile_path, "w342");
        const initials = (person.name || "?")
          .split(" ")
          .map((w) => w[0])
          .slice(0, 2)
          .join("")
          .toUpperCase();

        const metaLines = [];
        if (person.known_for_department) {
          metaLines.push(`<span><strong>${escapeHtml(t("personKnownFor"))}:</strong> ${escapeHtml(person.known_for_department)}</span>`);
        }
        if (person.birthday) {
          const birthStr = person.place_of_birth
            ? `${person.birthday} · ${person.place_of_birth}`
            : person.birthday;
          metaLines.push(`<span><strong>${escapeHtml(t("personBorn"))}:</strong> ${escapeHtml(birthStr)}</span>`);
        }

        const credits = Array.isArray(person.credits) ? person.credits : [];

        bodyEl.innerHTML = `
          <div class="person-hero">
            <div class="person-photo-wrap">
              ${
                photoUrl
                  ? `<img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(person.name)}" />`
                  : `<div class="person-photo-fallback">${escapeHtml(initials)}</div>`
              }
            </div>
            <div class="person-hero-info">
              <h2 class="person-name">${escapeHtml(person.name)}</h2>
              ${metaLines.length ? `<div class="person-meta">${metaLines.join("")}</div>` : ""}
              <p class="person-bio">${escapeHtml(person.biography || t("personNoBio"))}</p>
            </div>
          </div>
          ${
            credits.length > 0
              ? `
            <div class="person-credits-section">
              <h3 class="person-credits-title">${escapeHtml(t("personFilmography"))} (${credits.length})</h3>
              <div class="person-credits-grid" id="person-credits-grid"></div>
            </div>
          `
              : ""
          }
        `;

        const grid = bodyEl.querySelector("#person-credits-grid");
        if (grid) {
          credits.forEach((cr) => {
            const cTitle = cr.title || cr.name || "Untitled";
            const cYear = (cr.release_date || cr.first_air_date || "").slice(0, 4);
            const cRole = cr.character || cr.job || "";
            const cPoster = resolveImg(cr.poster_path, "w342");
            const cType = normalizeType(cr.media_type);

            const card = document.createElement("div");
            card.className = "person-credit-card";
            card.innerHTML = `
              <div class="person-credit-poster">
                ${
                  cPoster
                    ? `<img src="${escapeHtml(cPoster)}" alt="${escapeHtml(cTitle)}" loading="lazy" decoding="async" />`
                    : `<div class="poster-placeholder">${escapeHtml(cTitle)}</div>`
                }
                ${
                  cr.vote_average > 0
                    ? `<div class="rating-badge"><span class="star">★</span> ${formatRating(cr.vote_average)}</div>`
                    : ""
                }
              </div>
              <div class="person-credit-info">
                <div class="person-credit-title" title="${escapeHtml(cTitle)}">${escapeHtml(cTitle)}</div>
                ${cRole ? `<div class="person-credit-role" title="${escapeHtml(cRole)}">${escapeHtml(cRole)}</div>` : ""}
                <div class="person-credit-year">${escapeHtml(cYear || "—")} · ${escapeHtml(cType === "tv" ? t("tvSeriesLabel") : t("movieLabel"))}</div>
              </div>
            `;
            card.addEventListener("click", () => {
              close();
              openDetail(cType, cr.id);
            });
            grid.appendChild(card);
          });
        }
      })
      .catch((err) => {
        if (closed || !bodyEl?.isConnected) return;
        bodyEl.innerHTML = `
          <div class="state-box">
            <h3>${escapeHtml(fallbackName || "Error")}</h3>
            <p>${escapeHtml(String(err))}</p>
          </div>
        `;
      });
  }

  function openLightbox(urls, startIndex, alt) {
    if (!urls.length) return;
    let current = startIndex;

    // Preload all gallery images so next/prev navigation is instant
    urls.forEach((src) => {
      const pre = new Image();
      pre.src = src;
    });

    const prevIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>`;
    const nextIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>`;
    const closeIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <button class="lightbox-close" id="lb-close" aria-label="Close">${closeIcon}</button>
      <div class="lightbox-stage">
        ${urls.length > 1 ? `<button class="lightbox-nav" id="lb-prev" aria-label="Previous">${prevIcon}</button>` : ""}
        <img class="lightbox-img" id="lb-img" src="${escapeHtml(urls[current])}" alt="${escapeHtml(alt)}" />
        ${urls.length > 1 ? `<button class="lightbox-nav" id="lb-next" aria-label="Next">${nextIcon}</button>` : ""}
      </div>
      ${urls.length > 1 ? `<div class="lightbox-counter" id="lb-counter">${current + 1} / ${urls.length}</div>` : ""}
    `;

    const imgEl = overlay.querySelector("#lb-img");
    const counterEl = overlay.querySelector("#lb-counter");

    const show = (index) => {
      current = (index + urls.length) % urls.length;
      imgEl.src = urls[current];
      if (counterEl) counterEl.textContent = `${current + 1} / ${urls.length}`;
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft" && urls.length > 1) show(current - 1);
      else if (e.key === "ArrowRight" && urls.length > 1) show(current + 1);
    };

    const close = () => {
      document.removeEventListener("keydown", onKeyDown);
      overlay.remove();
    };

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#lb-close")?.addEventListener("click", close);
    overlay.querySelector("#lb-prev")?.addEventListener("click", (e) => {
      e.stopPropagation();
      show(current - 1);
    });
    overlay.querySelector("#lb-next")?.addEventListener("click", (e) => {
      e.stopPropagation();
      show(current + 1);
    });

    document.addEventListener("keydown", onKeyDown);
    document.body.appendChild(overlay);
  }

  function openSourcesModal({
    title,
    year = "",
    imdbId,
    posterUrl = "",
    backdropUrl = "",
    mediaType = "movie",
    tmdbId = null,
    isEpisodic,
    isAnime = false,
    anilistId = null,
    malId = null,
    torrentMediaType,
    seasons,
  }) {
    let activeSeasons = Array.isArray(seasons) ? [...seasons] : [];
    const animeCacheKey = isAnime && isEpisodic ? `${anilistId || ""}:${imdbId || ""}` : null;
    if (animeCacheKey && animeSeasonsCache.has(animeCacheKey)) {
      const cached = animeSeasonsCache.get(animeCacheKey);
      if (cached && cached.length > 0) {
        activeSeasons = cached;
      }
    }

    const initialSeasonNum = seasons[0]?.season_number ?? 1;
    let selectedSeason = activeSeasons.some((s) => s.season_number === initialSeasonNum)
      ? initialSeasonNum
      : activeSeasons[0]?.season_number ?? 1;
    let selectedEpisode = 1;
    let fetchedStreams = [];
    const filters = {
      query: "",
      quality: "all",
      sortBy: "seeders_desc",
      hideCam: false,
      seasonPacksOnly: false,
    };

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-sources">
        <div class="modal-header">
          <div class="modal-title">${escapeHtml(t("sources"))} — ${escapeHtml(title)}</div>
          <div class="modal-header-right">
            ${isEpisodic ? `<div class="episode-controls" id="modal-episode-controls"></div>` : ""}
            <button class="modal-close-btn" id="modal-close-btn" aria-label="Close">×</button>
          </div>
        </div>
        <div class="sources-toolbar" id="sources-toolbar">
          <div class="sources-search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="text" id="sources-search-input" class="sources-search-input" placeholder="${escapeHtml(t("sourcesFilterPlaceholder"))}" autocomplete="off" />
          </div>
          <div id="sources-quality-slot"></div>
          <div id="sources-sort-slot"></div>
          <button type="button" class="filter-chip-btn" id="sources-hide-cam-btn">
            <span class="filter-chip-dot"></span>
            <span>${escapeHtml(t("hideCamLabel"))}</span>
          </button>
          ${
            isEpisodic
              ? `<button type="button" class="filter-chip-btn" id="sources-season-packs-btn">
                  <span class="filter-chip-dot"></span>
                  <span>${escapeHtml(t("seasonPacksLabel"))}</span>
                </button>`
              : ""
          }
          <span class="sources-count" id="sources-count"></span>
        </div>
        <div class="modal-body" id="sources-container"></div>
      </div>
    `;

    const close = () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape" && !document.querySelector(".modal-overlay-top")) {
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#modal-close-btn").addEventListener("click", close);
    document.body.appendChild(overlay);

    const container = overlay.querySelector("#sources-container");
    const countEl = overlay.querySelector("#sources-count");
    let sourcesRequestId = 0;

    const isLowQualityCam = (stream) => {
      const hay = `${stream.quality || ""} ${stream.title || ""}`.toLowerCase();
      return /\b(cam|hdcam|camrip|ts|hdts|telesync|tele-sync|scr|dvdscr|screener|tc|telecine|r5)\b/.test(hay);
    };

    const isSeasonPack = (stream) => {
      const text = stream.title || "";
      if (/\b(complete|batch|all\s*seasons?|full\s*series|season\s*\d+\s*[-–~]\s*\d+|seasons?\s*\d+)\b/i.test(text)) {
        return true;
      }
      if (/\bs\d{1,2}\s*[-–~]\s*s\d{1,2}\b/i.test(text)) {
        return true;
      }
      if (
        /\b(?:e|ep)?\d{1,3}\s*[-–~]\s*(?:e|ep)?\d{2,3}\b/i.test(text) &&
        !/\b(19|20)\d{2}\s*[-–~]\s*(19|20)\d{2}\b/.test(text)
      ) {
        return true;
      }
      if (
        /\bs\d{1,2}\b(?![\s._-]*(?:e\d|\d{2,3}\b))/i.test(text) &&
        !/\bs\d{1,2}[\s._-]*e\d/i.test(text)
      ) {
        return true;
      }
      return false;
    };

    const getStreamSizeBytes = (stream) => {
      if (typeof stream.video_size === "number" && stream.video_size > 0) {
        return stream.video_size;
      }
      const sizeStr = stream.size;
      if (!sizeStr) return null;
      const m = String(sizeStr).match(/([\d.,]+)\s*(tb|tib|gb|gib|mb|mib|kb|kib|b)\b/i);
      if (!m) return null;
      const num = parseFloat(m[1].replace(",", "."));
      if (!Number.isFinite(num)) return null;
      const unit = m[2].toLowerCase();
      const mult =
        unit.startsWith("t") ? 1024 ** 4 :
        unit.startsWith("g") ? 1024 ** 3 :
        unit.startsWith("m") ? 1024 ** 2 :
        unit.startsWith("k") ? 1024 : 1;
      return num * mult;
    };

    const matchesQuality = (stream, q) => {
      if (q === "all") return true;
      const hay = `${stream.quality || ""} ${stream.title || ""}`.toLowerCase();
      if (q === "4k") return /\b(4k|2160p|uhd)\b/.test(hay);
      if (q === "1080p") return /\b1080p\b/.test(hay);
      if (q === "720p") return /\b720p\b/.test(hay);
      if (q === "480p") return /\b(480p|sd|dvdrip)\b/.test(hay);
      return true;
    };

    const renderFilteredSources = () => {
      if (!fetchedStreams.length) {
        if (countEl) countEl.textContent = "";
        return;
      }

      const qText = filters.query.trim().toLowerCase();
      let list = fetchedStreams.filter((s) => {
        if (filters.hideCam && isLowQualityCam(s)) return false;
        if (filters.seasonPacksOnly && !isSeasonPack(s)) return false;
        if (!matchesQuality(s, filters.quality)) return false;
        if (qText) {
          const hay = `${s.title || ""} ${s.provider || ""} ${s.quality || ""}`.toLowerCase();
          if (!hay.includes(qText)) return false;
        }
        return true;
      });

      list.sort((a, b) => {
        if (filters.sortBy === "seeders_asc") return a.seeders - b.seeders;
        if (filters.sortBy === "size_desc" || filters.sortBy === "size_asc") {
          const sa = getStreamSizeBytes(a);
          const sb = getStreamSizeBytes(b);
          if (sa === null && sb === null) return b.seeders - a.seeders;
          if (sa === null) return 1;
          if (sb === null) return -1;
          return filters.sortBy === "size_asc" ? sa - sb : sb - sa;
        }
        return b.seeders - a.seeders;
      });

      if (countEl) {
        countEl.textContent = `${list.length} / ${fetchedStreams.length}`;
      }

      if (list.length === 0) {
        container.innerHTML = `
          <div class="state-box">
            <h3>${escapeHtml(t("noMatchingSourcesTitle"))}</h3>
            <p>${escapeHtml(t("noMatchingSourcesDesc"))}</p>
          </div>
        `;
        return;
      }

      paintSourcesList(container, list, {
        isEpisodic,
        selectedSeason,
        selectedEpisode,
        isSeasonPack,
        isLowQualityCam,
        closeSourcesModal: close,
        posterUrl,
        backdropUrl,
        displayTitle: title,
        mediaType,
        imdbId,
        tmdbId,
        anilistId,
        malId,
      });
    };

    const resolveTotalSizesInBackground = (streams, isCurrent) => {
      if (!isEpisodic || !Array.isArray(streams) || streams.length === 0) return;

      const seen = new Set();
      const packs = [];
      const singles = [];
      for (const s of streams) {
        const hash = String(s.info_hash || "").trim().toLowerCase();
        if (!/^[0-9a-f]{40}$/.test(hash) || seen.has(hash) || torrentTotalSizeCache.has(hash)) continue;
        seen.add(hash);
        if (isSeasonPack(s)) {
          packs.push(s);
        } else {
          singles.push(s);
        }
      }

      const queue = [...packs, ...singles];
      if (queue.length === 0) return;

      let cursor = 0;
      const concurrency = Math.min(4, queue.length);
      const worker = async () => {
        while (cursor < queue.length) {
          if (!isCurrent()) return;
          const stream = queue[cursor++];
          const hash = String(stream.info_hash || "").trim().toLowerCase();
          if (!hash || torrentTotalSizeCache.has(hash)) continue;
          try {
            const res = await invoke("resolve_torrent_size", {
              infoHash: hash,
              sources: Array.isArray(stream.sources) ? stream.sources : [],
            });
            if (!res || !res.formatted) continue;
            torrentTotalSizeCache.set(hash, res);
            if (!isCurrent()) return;

            for (const s of fetchedStreams) {
              if (String(s.info_hash || "").trim().toLowerCase() === hash) {
                s._totalSize = res;
              }
            }

            const matchingRows = container.querySelectorAll(`.source-row[data-info-hash="${hash}"]`);
            matchingRows.forEach((row) => {
              const sizeCell = row.querySelector(".source-size-cell");
              if (!sizeCell) return;
              const episodeLabel = sizeCell.dataset.episodeSize || "";
              const totalText = `${t("srcTotalLabel")} · ${res.formatted}`;
              const primaryTextEl = sizeCell.querySelector(".source-size-stat > span");
              if (primaryTextEl) {
                primaryTextEl.textContent = totalText;
              }
              if (episodeLabel) {
                let subEl = sizeCell.querySelector(".source-total-size");
                if (!subEl) {
                  subEl = document.createElement("span");
                  subEl.className = "source-total-size";
                  sizeCell.appendChild(subEl);
                }
                subEl.textContent = episodeLabel;
              }
              const fullTitle = episodeLabel ? `${totalText} (${episodeLabel})` : totalText;
              sizeCell.title = fullTitle;
            });
          } catch (_) {
            // Non-fatal: keep episode size displayed
          }
        }
      };

      for (let i = 0; i < concurrency; i++) {
        worker();
      }
    };

    const loadModalSources = async (s, ep) => {
      const reqId = ++sourcesRequestId;
      fetchedStreams = [];
      if (countEl) countEl.textContent = "";
      const isCurrent = () => reqId === sourcesRequestId && overlay.isConnected;
      const streams = await fetchSources(container, imdbId, torrentMediaType, s, ep, isCurrent);
      if (!isCurrent()) return;
      if (streams) {
        for (const item of streams) {
          const hash = String(item.info_hash || "").trim().toLowerCase();
          if (hash && torrentTotalSizeCache.has(hash)) {
            item._totalSize = torrentTotalSizeCache.get(hash);
          }
        }
        fetchedStreams = streams;
        renderFilteredSources();
        resolveTotalSizesInBackground(streams, isCurrent);
      }
    };

    overlay.querySelector("#sources-search-input").addEventListener("input", (e) => {
      filters.query = e.target.value;
      renderFilteredSources();
    });

    overlay.querySelector("#sources-quality-slot").appendChild(
      createCustomDropdown({
        options: [
          { label: t("allQualities"), value: "all" },
          { label: "4K / 2160p", value: "4k" },
          { label: "1080p", value: "1080p" },
          { label: "720p", value: "720p" },
          { label: "480p / SD", value: "480p" },
        ],
        value: filters.quality,
        minWidth: "132px",
        showCheck: false,
        onChange: (val) => {
          filters.quality = val;
          renderFilteredSources();
        },
      })
    );

    overlay.querySelector("#sources-sort-slot").appendChild(
      createCustomDropdown({
        options: [
          { label: t("srcSortSeedersDesc"), value: "seeders_desc" },
          { label: t("srcSortSeedersAsc"), value: "seeders_asc" },
          { label: t("srcSortSizeDesc"), value: "size_desc" },
          { label: t("srcSortSizeAsc"), value: "size_asc" },
        ],
        value: filters.sortBy,
        minWidth: "205px",
        showCheck: false,
        onChange: (val) => {
          filters.sortBy = val;
          renderFilteredSources();
        },
      })
    );

    const hideCamBtn = overlay.querySelector("#sources-hide-cam-btn");
    hideCamBtn.addEventListener("click", () => {
      filters.hideCam = !filters.hideCam;
      hideCamBtn.classList.toggle("active", filters.hideCam);
      renderFilteredSources();
    });

    const seasonPacksBtn = overlay.querySelector("#sources-season-packs-btn");
    if (seasonPacksBtn) {
      seasonPacksBtn.addEventListener("click", () => {
        filters.seasonPacksOnly = !filters.seasonPacksOnly;
        seasonPacksBtn.classList.toggle("active", filters.seasonPacksOnly);
        renderFilteredSources();
      });
    }

    if (isEpisodic) {
      const epControls = overlay.querySelector("#modal-episode-controls");

      const buildSeasonOpts = () =>
        activeSeasons.map((s) => ({
          label: `${t("seasonLabel")} ${s.season_number}${s.episode_count ? ` (${s.episode_count} ${t("epsShort")})` : ""}`,
          value: String(s.season_number),
        }));

      const buildEpisodeOpts = (seasonNum) => {
        const sObj = activeSeasons.find((s) => s.season_number === seasonNum);
        const count = Math.max(1, sObj?.episode_count || 1);
        return Array.from({ length: count }, (_, i) => ({
          label: `${t("episodeLabel")} ${i + 1}`,
          value: String(i + 1),
        }));
      };

      const episodeDropdown = createCustomDropdown({
        options: buildEpisodeOpts(selectedSeason),
        value: String(selectedEpisode),
        minWidth: "136px",
        onChange: (val) => {
          selectedEpisode = Number(val);
          loadModalSources(selectedSeason, selectedEpisode);
        },
      });

      const seasonDropdown = createCustomDropdown({
        options: buildSeasonOpts(),
        value: String(selectedSeason),
        minWidth: "168px",
        onChange: (val) => {
          selectedSeason = Number(val);
          selectedEpisode = 1;
          episodeDropdown.setOptions(buildEpisodeOpts(selectedSeason), "1");
          loadModalSources(selectedSeason, selectedEpisode);
        },
      });

      epControls.append(seasonDropdown, episodeDropdown);

      if (animeCacheKey && !animeSeasonsCache.has(animeCacheKey)) {
        invoke("resolve_anime_seasons", {
          imdbId: imdbId || null,
          title: title || null,
          year: year || null,
        })
          .then((resolved) => {
            const valid = Array.isArray(resolved)
              ? resolved.filter((s) => s.season_number > 0 && s.episode_count > 0)
              : [];
            animeSeasonsCache.set(animeCacheKey, valid);
            if (!overlay.isConnected || valid.length === 0) return;

            activeSeasons = valid;
            const prevSeason = selectedSeason;
            if (!activeSeasons.some((s) => s.season_number === selectedSeason)) {
              selectedSeason = activeSeasons[0].season_number;
              selectedEpisode = 1;
            } else {
              const sObj = activeSeasons.find((s) => s.season_number === selectedSeason);
              if (sObj && selectedEpisode > sObj.episode_count) {
                selectedEpisode = 1;
              }
            }

            seasonDropdown.setOptions(buildSeasonOpts(), String(selectedSeason));
            episodeDropdown.setOptions(buildEpisodeOpts(selectedSeason), String(selectedEpisode));

            if (selectedSeason !== prevSeason) {
              loadModalSources(selectedSeason, selectedEpisode);
            }
          })
          .catch(() => {
            // Keep existing AniList fallback silently
          });
      }
    }

    loadModalSources(isEpisodic ? selectedSeason : null, isEpisodic ? selectedEpisode : null);
  }

  function openManualTorrentModal() {
    const headerIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`;
    const linkIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>`;
    const pasteIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>`;
    const arrowIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`;
    const fileIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><polyline points="9 15 12 12 15 15"></polyline></svg>`;

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-top";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-sm dl-add-modal">
        <div class="modal-header dl-add-header">
          <div class="dl-add-header-left">
            <div class="dl-add-header-icon">${headerIcon}</div>
            <div>
              <div class="modal-title">${escapeHtml(t("dlAddModalTitle"))}</div>
              <div class="dl-add-subtitle">${escapeHtml(t("dlAddSubtitle"))}</div>
            </div>
          </div>
          <button class="modal-close-btn" id="dl-add-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body dl-add-body">
          <div class="dl-add-card">
            <div class="dl-add-card-top">
              <label class="dl-add-label" for="dl-add-magnet-input">
                ${linkIcon}
                <span>${escapeHtml(t("dlAddMagnetLabel"))}</span>
              </label>
              <button type="button" class="dl-add-paste-btn" id="dl-add-paste-btn">
                ${pasteIcon}
                <span>${escapeHtml(t("dlAddPaste"))}</span>
              </button>
            </div>
            <textarea
              id="dl-add-magnet-input"
              class="ts-textarea dl-add-magnet-input"
              rows="3"
              placeholder="${escapeHtml(t("dlAddMagnetPlaceholder"))}"
              spellcheck="false"
            ></textarea>
            <div id="dl-add-error" class="dl-inline-error"></div>
            <button type="button" class="btn btn-primary dl-add-submit-btn" id="dl-add-magnet-submit">
              <span>${escapeHtml(t("dlAddMagnetBtn"))}</span>
              ${arrowIcon}
            </button>
          </div>

          <div class="dl-add-divider"><span>${escapeHtml(t("dlAddOr"))}</span></div>

          <button type="button" class="dl-add-dropzone" id="dl-add-file-btn">
            <div class="dl-add-dropzone-icon">${fileIcon}</div>
            <div class="dl-add-dropzone-text">
              <div class="dl-add-dropzone-title">${escapeHtml(t("dlAddFileBtn"))}</div>
              <div class="dl-add-dropzone-desc">${escapeHtml(t("dlAddFileDesc"))}</div>
            </div>
            <span class="dl-add-ext-pill">.torrent</span>
          </button>
        </div>
      </div>
    `;

    const close = () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#dl-add-close")?.addEventListener("click", close);
    document.body.appendChild(overlay);

    const inputEl = overlay.querySelector("#dl-add-magnet-input");
    const errEl = overlay.querySelector("#dl-add-error");
    const submitBtn = overlay.querySelector("#dl-add-magnet-submit");
    const pasteBtn = overlay.querySelector("#dl-add-paste-btn");
    const fileBtn = overlay.querySelector("#dl-add-file-btn");

    const isValidMagnetOrHash = (val) => {
      if (/^magnet:\?/i.test(val)) return true;
      const stripped = val.replace(/^urn:btih:/i, "").trim();
      return /^[0-9a-fA-F]{40}$/.test(stripped);
    };

    const submitMagnet = () => {
      const raw = (inputEl?.value || "").trim();
      if (!raw || !isValidMagnetOrHash(raw)) {
        if (errEl) errEl.textContent = t("dlAddInvalidInput");
        inputEl?.focus();
        return;
      }
      close();
      openTorrentAddModal({ info_hash: raw });
    };

    pasteBtn?.addEventListener("click", async () => {
      if (!navigator.clipboard?.readText) return;
      try {
        const clip = (await navigator.clipboard.readText()).trim();
        if (clip && inputEl) {
          inputEl.value = clip;
          if (errEl) errEl.textContent = "";
          inputEl.focus();
        }
      } catch (_) {}
    });

    submitBtn?.addEventListener("click", submitMagnet);
    inputEl?.addEventListener("input", () => {
      if (errEl) errEl.textContent = "";
    });
    inputEl?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submitMagnet();
      }
    });

    fileBtn?.addEventListener("click", async () => {
      if (fileBtn.disabled) return;
      fileBtn.disabled = true;
      if (errEl) errEl.textContent = "";
      try {
        const pickedPath = await invoke("torrent_pick_file");
        if (!overlay.isConnected) return;
        if (pickedPath) {
          close();
          openTorrentAddModal({ torrent_file_path: pickedPath });
        }
      } catch (err) {
        if (errEl && overlay.isConnected) errEl.textContent = String(err);
      } finally {
        if (fileBtn.isConnected) fileBtn.disabled = false;
      }
    });

    setTimeout(() => inputEl?.focus(), 0);
  }

  function openTorrentAddModal(
    stream,
    { isEpisodic = false, closeSourcesModal = null, posterUrl = "", displayTitle = "", mediaType = "" } = {}
  ) {
    let cancelled = false;
    const isLocalFile = Boolean(stream?.torrent_file_path);

    const overlay = document.createElement("div");
    overlay.className = "modal-overlay modal-overlay-top";
    overlay.innerHTML = `
      <div class="modal-panel modal-panel-md">
        <div class="modal-header">
          <div class="modal-title">${escapeHtml(t("dlSelectFiles"))}</div>
          <button class="modal-close-btn" id="ta-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body" id="ta-body">
          ${spinnerHtml(t("dlInspecting"))}
          <div class="dl-modal-actions dl-modal-actions-center">
            <button type="button" class="btn btn-dark btn-sm" id="ta-loading-cancel">${escapeHtml(t("dlCancel"))}</button>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      cancelled = true;
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#ta-close").addEventListener("click", close);
    overlay.querySelector("#ta-loading-cancel").addEventListener("click", close);
    document.body.appendChild(overlay);

    const bodyEl = overlay.querySelector("#ta-body");

    const startTorrentDownload = async (meta, onlyFiles, settings) => {
      const filesCount = Array.isArray(meta.files) ? meta.files.length : 0;
      const res = isLocalFile
        ? await invoke("torrent_add_file", {
            filePath: stream.torrent_file_path,
            onlyFiles,
            posterUrl: posterUrl || null,
            displayTitle: displayTitle || null,
            mediaType: mediaType || null,
            torrentName: meta.name || null,
            isMultiFile: filesCount > 1,
            infoHash: meta.info_hash || null,
          })
        : await invoke("torrent_add_download", {
            magnet: meta.magnet,
            onlyFiles,
            posterUrl: posterUrl || null,
            displayTitle: displayTitle || null,
            mediaType: mediaType || null,
            torrentName: meta.name || null,
            isMultiFile: filesCount > 1,
          });
      close();
      if (res.already_added) {
        showToast(t("dlAlreadyAddedToast"));
      } else if (res.queued) {
        showToast(`${t("dlQueuedToast")}: ${res.name}`);
      } else {
        showToast(`${t("dlStartedToast")}: ${res.name}`);
      }
      highlightDownloadsNav();
      syncSidebarDownloadsBadge();
      if (settings?.open_downloads_on_add && state.currentView !== "downloads") {
        closeSourcesModal?.();
        navigateTo("downloads");
      } else if (state.currentView === "downloads") {
        refreshDownloadsList();
      }
    };

    const inspectPromise = isLocalFile
      ? invoke("torrent_inspect_file", {
          filePath: stream.torrent_file_path,
        })
      : invoke("torrent_inspect_magnet", {
          magnetOrHash: stream.info_hash,
          displayName: stream.filename || stream.title || null,
          sources: Array.isArray(stream.sources) ? stream.sources : [],
        });

    Promise.all([
      inspectPromise,
      invoke("torrent_get_settings").catch(() => torrentSettingsCache || {
        download_dir: downloadsDirCache || "",
        auto_skip_junk_files: true,
        confirm_single_file_download: true,
        open_downloads_on_add: true,
      }),
    ])
      .then(async ([meta, settings]) => {
        if (cancelled || !overlay.isConnected) return;
        torrentSettingsCache = settings;
        const downloadDir = settings.download_dir || downloadsDirCache || "";
        if (downloadDir) downloadsDirCache = downloadDir;

        const files = Array.isArray(meta.files) ? meta.files : [];
        const isSingleFile = files.length === 1;

        // Skip confirmation for single-file torrents when user disabled confirm_single_file_download
        if (isSingleFile && !meta.already_added && settings.confirm_single_file_download === false) {
          bodyEl.innerHTML = spinnerHtml(t("dlStarting"));
          try {
            await startTorrentDownload(meta, [files[0].idx], settings);
            return;
          } catch (err) {
            if (cancelled || !overlay.isConnected) return;
            bodyEl.innerHTML = `
              <div class="state-box">
                <h3>Could not start download</h3>
                <p>${escapeHtml(err)}</p>
              </div>
              <div class="dl-modal-actions">
                <button type="button" class="btn btn-dark btn-sm" id="ta-err-close">${escapeHtml(t("dlCancel"))}</button>
              </div>
            `;
            bodyEl.querySelector("#ta-err-close")?.addEventListener("click", close);
            return;
          }
        }

        const selected = new Set();
        if (isSingleFile) {
          selected.add(files[0].idx);
        } else if (files.length > 1) {
          let preselected = null;
          if (isEpisodic && stream.file_idx != null && files.some((f) => f.idx === stream.file_idx)) {
            preselected = stream.file_idx;
          } else if (isEpisodic && stream.filename) {
            const targetName = stream.filename.toLowerCase();
            const match = files.find(
              (f) => f.path.toLowerCase().endsWith(targetName) || f.path.toLowerCase().includes(targetName)
            );
            if (match) preselected = match.idx;
          }

          if (preselected != null) {
            selected.add(preselected);
          } else if (settings.auto_skip_junk_files !== false) {
            const kept = files.filter((f) => !isJunkTorrentFile(f.path));
            (kept.length > 0 ? kept : files).forEach((f) => selected.add(f.idx));
          } else {
            files.forEach((f) => selected.add(f.idx));
          }
        }

        const calcSelectedBytes = () =>
          files.reduce((acc, f) => (selected.has(f.idx) ? acc + (Number(f.size) || 0) : acc), 0);

        bodyEl.innerHTML = `
          <div class="ta-summary">
            <div class="ta-name" title="${escapeHtml(meta.name)}">${escapeHtml(meta.name)}</div>
            <div class="ta-meta-row">
              <span class="ta-pill">${escapeHtml(t("dlTotalSize"))}: ${escapeHtml(formatBytes(meta.total_bytes))}</span>
              <span class="ta-pill">${files.length} ${escapeHtml(t("dlFilesCount"))}</span>
              ${
                meta.already_added
                  ? `<span class="ta-pill ta-pill-warn">${escapeHtml(t("dlAlreadyAdded"))}</span>`
                  : ""
              }
            </div>
            ${
              downloadDir
                ? `<div class="ta-folder" title="${escapeHtml(downloadDir)}">${escapeHtml(
                    t("dlFolder")
                  )}: ${escapeHtml(downloadDir)}</div>`
                : ""
            }
          </div>

          ${
            !isSingleFile && files.length > 0
              ? `
            <div class="ta-files-toolbar">
              <span class="ta-selected-summary" id="ta-selected-summary"></span>
              <div class="ta-toolbar-btns">
                <button type="button" class="btn btn-dark btn-xs" id="ta-select-all">${escapeHtml(t("dlSelectAll"))}</button>
                <button type="button" class="btn btn-dark btn-xs" id="ta-deselect-all">${escapeHtml(t("dlDeselectAll"))}</button>
              </div>
            </div>
            <div class="ta-files-list" id="ta-files-list"></div>
          `
              : isSingleFile
              ? `
            <div class="ta-single-file">
              <span class="ta-file-path" title="${escapeHtml(files[0].path)}">${escapeHtml(files[0].path)}</span>
              <span class="ta-file-size">${escapeHtml(formatBytes(files[0].size))}</span>
            </div>
          `
              : ""
          }

          <div id="ta-error" class="dl-inline-error"></div>

          <div class="dl-modal-actions">
            <button type="button" class="btn btn-dark btn-sm" id="ta-cancel">${escapeHtml(t("dlCancel"))}</button>
            ${
              meta.already_added
                ? `<button type="button" class="btn btn-primary btn-sm" id="ta-view-downloads">${escapeHtml(
                    t("dlViewDownloads")
                  )}</button>`
                : `<button type="button" class="btn btn-primary btn-sm" id="ta-confirm">${escapeHtml(
                    t("dlStartDownload")
                  )}</button>`
            }
          </div>
        `;

        const summaryEl = bodyEl.querySelector("#ta-selected-summary");
        const confirmBtn = bodyEl.querySelector("#ta-confirm");
        const errEl = bodyEl.querySelector("#ta-error");

        const syncSelectionUi = () => {
          if (summaryEl) {
            summaryEl.textContent = `${t("dlSelectedSize")}: ${selected.size} / ${files.length} (${formatBytes(
              calcSelectedBytes()
            )})`;
          }
          if (confirmBtn) {
            confirmBtn.disabled = files.length > 0 && selected.size === 0;
          }
        };

        const filesListEl = bodyEl.querySelector("#ta-files-list");
        if (filesListEl) {
          files.forEach((f) => {
            const row = document.createElement("label");
            row.className = `ta-file-row${selected.has(f.idx) ? " selected" : ""}`;
            row.innerHTML = `
              <input type="checkbox" data-idx="${f.idx}" ${selected.has(f.idx) ? "checked" : ""} />
              <span class="ta-file-path" title="${escapeHtml(f.path)}">${escapeHtml(f.path)}</span>
              <span class="ta-file-size">${escapeHtml(formatBytes(f.size))}</span>
            `;
            const cb = row.querySelector("input");
            cb.addEventListener("change", () => {
              if (cb.checked) selected.add(f.idx);
              else selected.delete(f.idx);
              row.classList.toggle("selected", cb.checked);
              syncSelectionUi();
            });
            filesListEl.appendChild(row);
          });

          bodyEl.querySelector("#ta-select-all")?.addEventListener("click", () => {
            files.forEach((f) => selected.add(f.idx));
            filesListEl.querySelectorAll("input[type='checkbox']").forEach((cb) => {
              cb.checked = true;
              cb.closest(".ta-file-row")?.classList.add("selected");
            });
            syncSelectionUi();
          });

          bodyEl.querySelector("#ta-deselect-all")?.addEventListener("click", () => {
            selected.clear();
            filesListEl.querySelectorAll("input[type='checkbox']").forEach((cb) => {
              cb.checked = false;
              cb.closest(".ta-file-row")?.classList.remove("selected");
            });
            syncSelectionUi();
          });
        }

        syncSelectionUi();

        bodyEl.querySelector("#ta-cancel")?.addEventListener("click", close);
        bodyEl.querySelector("#ta-view-downloads")?.addEventListener("click", () => {
          close();
          closeSourcesModal?.();
          navigateTo("downloads");
        });

        confirmBtn?.addEventListener("click", async () => {
          const onlyFiles = files.length > 0 ? Array.from(selected).sort((a, b) => a - b) : null;
          confirmBtn.disabled = true;
          confirmBtn.textContent = t("dlStarting");
          errEl.textContent = "";

          try {
            await startTorrentDownload(meta, onlyFiles, settings);
          } catch (err) {
            errEl.textContent = String(err);
            confirmBtn.disabled = false;
            confirmBtn.textContent = t("dlStartDownload");
          }
        });
      })
      .catch((err) => {
        if (cancelled || !overlay.isConnected) return;
        bodyEl.innerHTML = `
          <div class="state-box">
            <h3>Could not inspect torrent</h3>
            <p>${escapeHtml(err)}</p>
          </div>
          <div class="dl-modal-actions">
            <button type="button" class="btn btn-dark btn-sm" id="ta-err-close">${escapeHtml(t("dlCancel"))}</button>
          </div>
        `;
        bodyEl.querySelector("#ta-err-close")?.addEventListener("click", close);
      });
  }

  function getQualityTierClass(quality, title) {
    const hay = `${quality || ""} ${title || ""}`.toLowerCase();
    if (/\b(cam|hdcam|camrip|ts|hdts|telesync|tele-sync|scr|dvdscr|screener|tc|telecine|r5)\b/.test(hay)) {
      return "quality-cam";
    }
    if (/\b(4k|2160p|uhd)\b/.test(hay)) {
      return "quality-4k";
    }
    if (/\b(1080p|remux)\b/.test(hay)) {
      return "quality-1080";
    }
    if (/\b720p\b/.test(hay)) {
      return "quality-720";
    }
    return "quality-sd";
  }

  function getSeederHealthClass(seeders) {
    const n = Number(seeders) || 0;
    if (n >= 30) return "seeders-high";
    if (n >= 5) return "seeders-med";
    return "seeders-low";
  }

  function paintSourcesList(container, streams, opts = {}) {
    const {
      isEpisodic = false,
      selectedSeason = 1,
      selectedEpisode = 1,
      isSeasonPack = () => false,
      isLowQualityCam = () => false,
      closeSourcesModal = null,
      posterUrl = "",
      backdropUrl = "",
      displayTitle = "",
      mediaType = "",
      imdbId = null,
      tmdbId = null,
      anilistId = null,
      malId = null,
    } = opts;
    const listEl = document.createElement("div");
    listEl.className = "sources-list";

    const headEl = document.createElement("div");
    headEl.className = "sources-list-head";
    headEl.innerHTML = `
      <span>${escapeHtml(t("srcColQuality"))}</span>
      <span>${escapeHtml(t("srcColRelease"))}</span>
      <span>${escapeHtml(t("srcColSize"))}</span>
      <span>${escapeHtml(t("srcColSeeders"))}</span>
      <span>${escapeHtml(t("srcColProvider"))}</span>
      <span class="sources-head-actions">${escapeHtml(t("srcColActions"))}</span>
    `;
    listEl.appendChild(headEl);

    const sizeIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>`;
    const seedIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`;
    const providerIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`;
    const streamIcon = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>`;
    const dlIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`;

    streams.forEach((stream) => {
      const row = document.createElement("div");
      const lowCam = isLowQualityCam(stream);
      row.className = lowCam ? "source-row source-row-cam" : "source-row";

      const isPack = isEpisodic && isSeasonPack(stream);
      const episodeLabel = isEpisodic ? `Ep ${selectedEpisode} · ${stream.size}` : stream.size;
      const rawHash = String(stream.info_hash || "").trim().toLowerCase();
      const hashKey = /^[0-9a-f]{40}$/.test(rawHash) ? rawHash : "";
      const totalInfo = stream._totalSize || (hashKey ? torrentTotalSizeCache.get(hashKey) : null);
      const totalLabel =
        isEpisodic && totalInfo && totalInfo.formatted
          ? `${t("srcTotalLabel")} · ${totalInfo.formatted}`
          : "";
      const primarySizeLabel = totalLabel || episodeLabel;
      const secondarySizeLabel = totalLabel ? episodeLabel : "";
      const sizeTooltip = secondarySizeLabel ? `${primarySizeLabel} (${secondarySizeLabel})` : primarySizeLabel;
      const showFilename = Boolean(stream.filename && stream.filename !== stream.title);
      const qualityClass = getQualityTierClass(stream.quality, stream.title);
      const seederClass = getSeederHealthClass(stream.seeders);

      if (hashKey) {
        row.dataset.infoHash = hashKey;
      }

      row.innerHTML = `
        <div class="source-col-quality">
          <span class="quality-pill ${qualityClass}" title="${escapeHtml(stream.quality)}">${escapeHtml(stream.quality)}</span>
        </div>
        <div class="source-main">
          <div class="source-title-row">
            <span class="source-title" title="${escapeHtml(stream.title)}">${escapeHtml(stream.title)}</span>
            ${isPack ? `<span class="pack-badge">${escapeHtml(t("packBadge"))}</span>` : ""}
          </div>
          ${
            showFilename
              ? `<div class="source-filename" title="${escapeHtml(stream.filename)}">${escapeHtml(stream.filename)}</div>`
              : ""
          }
        </div>
        <div class="source-meta">
          <div class="source-size-cell" data-episode-size="${escapeHtml(episodeLabel)}" title="${escapeHtml(sizeTooltip)}">
            <span class="source-stat source-size-stat">${sizeIcon}<span>${escapeHtml(primarySizeLabel)}</span></span>
            ${secondarySizeLabel ? `<span class="source-total-size">${escapeHtml(secondarySizeLabel)}</span>` : ""}
          </div>
          <span class="source-stat seeders-pill ${seederClass}" title="${stream.seeders} ${escapeHtml(t("seedersLabel"))}">${seedIcon}<span><strong>${stream.seeders}</strong> <em class="seeders-word">${escapeHtml(t("seedersLabel"))}</em></span></span>
          <span class="source-stat source-provider" title="${escapeHtml(stream.provider)}">${providerIcon}<span>${escapeHtml(stream.provider)}</span></span>
        </div>
        <div class="source-actions">
          <button class="btn btn-stream btn-sm source-stream-btn stream-btn">${streamIcon}<span>${escapeHtml(t("streamBtn"))}</span></button>
          <button class="btn btn-secondary btn-sm source-dl-btn download-btn">${dlIcon}<span>${escapeHtml(t("dlDownload"))}</span></button>
        </div>
      `;

      row.querySelector(".stream-btn").addEventListener("click", () => {
        if (window.CinesoftStreamPlayer) {
          window.CinesoftStreamPlayer.startFromSource(stream, {
            isEpisodic,
            selectedSeason,
            selectedEpisode,
            closeSourcesModal,
            posterUrl,
            backdropUrl,
            displayTitle,
            mediaType,
            imdbId,
            tmdbId,
            anilistId,
            malId,
            preferredLang: state.settings.language,
          });
        }
      });

      row.querySelector(".download-btn").addEventListener("click", () => {
        openTorrentAddModal(stream, {
          isEpisodic,
          closeSourcesModal,
          posterUrl,
          displayTitle,
          mediaType,
        });
      });

      listEl.appendChild(row);
    });

    container.innerHTML = "";
    container.appendChild(listEl);
  }

  async function fetchSources(container, imdbId, mediaType, season, episode, isCurrent = () => true) {
    if (!container) return null;

    if (!imdbId) {
      container.innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("noImdbTitle"))}</h3>
          <p>${escapeHtml(t("noImdbDesc"))}</p>
        </div>
      `;
      return null;
    }

    const label =
      mediaType === "series" || mediaType === "tv"
        ? `Fetching Torrentio sources for S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}...`
        : "Fetching Torrentio sources...";
    container.innerHTML = spinnerHtml(label);

    try {
      const streams = await invoke("get_torrents", {
        imdbId,
        mediaType,
        season,
        episode,
      });

      if (!container.isConnected || !isCurrent()) return null;

      if (!streams || streams.length === 0) {
        container.innerHTML = `
          <div class="state-box">
            <h3>${escapeHtml(t("noSourcesTitle"))}</h3>
            <p>${escapeHtml(t("noSourcesDesc"))}</p>
          </div>
        `;
        return [];
      }

      return streams;
    } catch (err) {
      if (!container.isConnected || !isCurrent()) return null;
      container.innerHTML = `
        <div class="state-box">
          <h3>${escapeHtml(t("couldNotLoadSources"))}</h3>
          <p>${escapeHtml(err)}</p>
        </div>
      `;
      return null;
    }
  }

  // --- Init ---
  function init() {
    applySidebarLanguage();
    updateMyListBadge();

    window.addEventListener("focus", () => {
      if (
        state.currentView === "library" &&
        !isLibraryReordering &&
        !document.querySelector(".modal-overlay") &&
        Date.now() - lastLibraryRefreshAt >= 15000
      ) {
        renderLibraryView(true);
      }
    });

    mainEl.addEventListener("scroll", closeCardActionMenu, { passive: true });

    mainEl.addEventListener("click", (e) => {
      const card = e.target.closest(".media-card");
      if (!card) return;
      const item = cardItemMap.get(card);
      if (!item) return;

      const toggleBtn = e.target.closest(".list-toggle-btn");
      if (toggleBtn) {
        e.stopPropagation();
        openCardActionMenu(toggleBtn, card, item);
        return;
      }

      openDetail(normalizeType(item.media_type), item.id);
    });

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo(btn.dataset.view);
      });
    });

    const sidebarEl = document.getElementById("sidebar");
    const sidebarToggleBtn = document.getElementById("sidebar-toggle-btn");
    const applySidebarCollapsed = (collapsed) => {
      sidebarEl?.classList.toggle("collapsed", collapsed);
      sidebarToggleBtn?.setAttribute("aria-expanded", collapsed ? "false" : "true");
    };
    applySidebarCollapsed(Boolean(state.settings.sidebarCollapsed));
    sidebarToggleBtn?.addEventListener("click", () => {
      state.settings.sidebarCollapsed = !state.settings.sidebarCollapsed;
      saveSettings();
      applySidebarCollapsed(state.settings.sidebarCollapsed);
    });

    const brandEl = document.getElementById("brand-logo");
    brandEl.addEventListener("click", () => navigateTo("home"));
    brandEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") navigateTo("home");
    });

    const validStartViews = ["home", "movies", "tv", "anime", "mylist", "library"];
    const startView = validStartViews.includes(state.settings.defaultPage)
      ? state.settings.defaultPage
      : "home";
    navigateTo(startView);

    invoke("app_set_discord_rpc_enabled", {
      enabled: state.settings.discordRpc !== false,
    }).catch(() => {});

    window.addEventListener("cinesoft:watch-progress-updated", () => {
      if (state.currentView === "home") {
        renderHomeView();
      }
    });

    window.addEventListener("cinesoft:media-finished", (e) => {
      const detail = e?.detail || {};
      if (detail.videoPath) {
        setLibraryFileWatched(detail.videoPath, true);
        if (state.currentView === "library") {
          renderLibraryView(true);
        }
      }
    });

    const tauriListen = window.__TAURI__?.event?.listen;
    if (typeof tauriListen === "function") {
      tauriListen("app:closed-to-tray-downloading", () => {
        if (!state.settings.notifications) return;
        invoke("app_send_notification", {
          title: "Cinesoft",
          body: t("trayDownloadsContinue"),
        }).catch(() => {});
      }).catch(() => {});

      tauriListen("app:confirm-quit", () => {
        openQuitConfirmModal();
      }).catch(() => {});
    }

    startAutoUpdateChecker();
    initCustomTitlebar();
  }

  function initCustomTitlebar() {
    const titlebar = document.getElementById("custom-titlebar");
    if (!titlebar) return;

    const getCurrentWindow = window.__TAURI__?.window?.getCurrentWindow;
    const isMobileUa = /android|iphone|ipad|ipod/i.test(navigator.userAgent || "");
    if (typeof getCurrentWindow !== "function" || isMobileUa) {
      document.body.classList.add("no-custom-titlebar");
      return;
    }

    const appWindow = getCurrentWindow();
    const minBtn = document.getElementById("tb-minimize-btn");
    const maxBtn = document.getElementById("tb-maximize-btn");
    const closeBtn = document.getElementById("tb-close-btn");

    const syncMaxIcon = async () => {
      try {
        const maximized = await appWindow.isMaximized();
        if (maxBtn) {
          maxBtn.classList.toggle("is-maximized", maximized);
          const label = maximized ? "Restore" : "Maximize";
          maxBtn.setAttribute("aria-label", label);
          maxBtn.setAttribute("title", label);
        }
      } catch (_) {}
    };

    minBtn?.addEventListener("click", () => {
      appWindow.minimize().catch(() => {});
    });

    maxBtn?.addEventListener("click", () => {
      appWindow.toggleMaximize().then(syncMaxIcon).catch(() => {});
    });

    closeBtn?.addEventListener("click", () => {
      appWindow.close().catch(() => {});
    });

    syncMaxIcon();
    appWindow.onResized(() => {
      syncMaxIcon();
    }).catch(() => {});
  }

  init();
})();
