(() => {
  const TMDB_IMG = "https://image.tmdb.org/t/p";
  const MY_LIST_KEY = "cinesoft_my_list_v2";
  const WATCHED_KEY = "cinesoft_watched_v1";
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
  };

  const I18N = {
    en: {
      discover: "DISCOVER",
      library: "LIBRARY",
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
      languageTitle: "Language",
      languageDesc: "Choose the display language for the interface.",
      defaultPageTitle: "Default Page",
      defaultPageDesc: "Select which page opens when Cinesoft launches.",
      notificationsTitle: "Enable Notifications",
      notificationsDesc: "Show toast notifications when adding or removing items.",
      downloadsSoonTitle: "Downloads Coming in Step 2",
      downloadsSoonDesc: "Active torrent downloads, progress tracking, and local media management will be wired up in the next step.",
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
    },
    tr: {
      discover: "KEŞFET",
      library: "KÜTÜPHANE",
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
      languageTitle: "Dil",
      languageDesc: "Uygulama arayüz dilini seçin.",
      defaultPageTitle: "Başlangıç Sayfası",
      defaultPageDesc: "Cinesoft açıldığında hangi sayfanın gösterileceğini seçin.",
      notificationsTitle: "Bildirimleri Aç",
      notificationsDesc: "Listeye ekleme/çıkarma yapıldığında bildirim göster.",
      downloadsSoonTitle: "İndirilenler Adım 2'de Geliyor",
      downloadsSoonDesc: "Aktif torrent indirmeleri, ilerleme takibi ve yerel medya yönetimi bir sonraki adımda eklenecek.",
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
    },
    es: {
      discover: "DESCUBRIR",
      library: "BIBLIOTECA",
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
      languageTitle: "Idioma",
      languageDesc: "Elige el idioma de la interfaz.",
      defaultPageTitle: "Página de Inicio",
      defaultPageDesc: "Selecciona qué página se abre al iniciar Cinesoft.",
      notificationsTitle: "Activar Notificaciones",
      notificationsDesc: "Mostrar avisos al añadir o quitar elementos.",
      downloadsSoonTitle: "Descargas en el Paso 2",
      downloadsSoonDesc: "Las descargas de torrents y la gestión local llegarán en el siguiente paso.",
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
    },
    de: {
      discover: "ENTDECKEN",
      library: "BIBLIOTHEK",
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
      languageTitle: "Sprache",
      languageDesc: "Wähle die Anzeigesprache der Oberfläche.",
      defaultPageTitle: "Startseite",
      defaultPageDesc: "Wähle aus, welche Seite beim Start geöffnet wird.",
      notificationsTitle: "Benachrichtigungen Aktivieren",
      notificationsDesc: "Hinweise beim Hinzufügen oder Entfernen anzeigen.",
      downloadsSoonTitle: "Downloads folgen in Schritt 2",
      downloadsSoonDesc: "Aktive Torrent-Downloads und Medienverwaltung folgen im nächsten Schritt.",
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
    },
    fr: {
      discover: "DÉCOUVRIR",
      library: "BIBLIOTHÈQUE",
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
      languageTitle: "Langue",
      languageDesc: "Choisissez la langue d'affichage de l'interface.",
      defaultPageTitle: "Page par Défaut",
      defaultPageDesc: "Choisissez la page ouverte au lancement de Cinesoft.",
      notificationsTitle: "Activer les Notifications",
      notificationsDesc: "Afficher les notifications lors de l'ajout ou du retrait.",
      downloadsSoonTitle: "Téléchargements à l'Étape 2",
      downloadsSoonDesc: "Les téléchargements torrent et la gestion locale arriveront à l'étape suivante.",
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

  function t(key) {
    const lang = I18N[state.settings?.language] ? state.settings.language : "en";
    return I18N[lang][key] || I18N.en[key] || key;
  }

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
    const labels = document.querySelectorAll(".nav-label");
    if (labels[0]) labels[0].textContent = t("discover");
    if (labels[1]) labels[1].textContent = t("library");

    const map = {
      home: t("home"),
      search: t("search"),
      movies: t("movies"),
      tv: t("tv"),
      anime: t("anime"),
      mylist: t("mylist"),
      downloads: t("downloads"),
      settings: t("settings"),
    };
    document.querySelectorAll(".nav-item").forEach((btn) => {
      const key = btn.dataset.view;
      const span = btn.querySelector("span:not(.nav-badge)");
      if (span && map[key]) span.textContent = map[key];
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
    homeData: null,
    homeDataLang: null,
    discover: {
      movies: { filter: "all:", sort: "popular", page: 1, totalPages: 1, items: [], isLoading: false, requestId: 0, language: null },
      tv: { filter: "all:", sort: "popular", page: 1, totalPages: 1, items: [], isLoading: false, requestId: 0, language: null },
      anime: { filter: "all:", sort: "popular", page: 1, totalPages: 1, items: [], isLoading: false, requestId: 0, language: null },
    },
    searchQuery: "",
    searchResults: [],
    searchLang: null,
    myList: loadMyList(),
    watched: loadWatched(),
    settings: loadSettings(),
    detail: null,
  };

  const mainEl = document.getElementById("main-content");
  const toastEl = document.getElementById("toast");
  const myListCountEl = document.getElementById("mylist-count");
  let toastTimer = null;
  let searchDebounce = null;
  let heroSlideTimer = null;
  let discoverObserver = null;
  let searchRequestId = 0;
  let detailRequestId = 0;
  const cardItemMap = new WeakMap();
  const animeSeasonsCache = new Map();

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
      showToast(`Removed "${getTitle(item)}" from My List`);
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
      showToast(`Added "${getTitle(item)}" to My List`);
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
      showToast(`Removed "${getTitle(item)}" from ${t("watched")}`);
      return false;
    } else {
      state.watched.add(key);
      saveWatched();
      showToast(`Marked "${getTitle(item)}" as ${t("watched")}`);
      return true;
    }
  }

  // --- Helpers ---
  function resolveImg(path, size = "w342") {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${TMDB_IMG}/${size}${path}`;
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

  function showToast(message) {
    if (!state.settings.notifications) return;
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("visible");
    }, 2400);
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
            ? `<img class="poster-img" src="${posterUrl}" alt="${escapeHtml(title)}" loading="lazy" decoding="async" />`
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

  function navigateTo(view) {
    stopHeroSlideshow();
    stopDiscoverObserver();
    closeCardActionMenu();
    if (view !== "detail") {
      state.previousView = view;
    }
    state.currentView = view;
    setActiveNav(view === "detail" ? state.previousView : view);
    mainEl.scrollTop = 0;

    switch (view) {
      case "home":
        renderHomeView();
        break;
      case "search":
        renderSearchView();
        break;
      case "movies":
        renderDiscoverView("movies", t("movies"), "movie", MOVIE_GENRES);
        break;
      case "tv":
        renderDiscoverView("tv", t("tv"), "tv", TV_GENRES);
        break;
      case "anime":
        renderDiscoverView("anime", t("anime"), "anime", ANIME_GENRES);
        break;
      case "mylist":
        renderMyListView();
        break;
      case "downloads":
        renderDownloadsView();
        break;
      case "settings":
        renderSettingsView();
        break;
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

      const bgEl = heroEl.querySelector("#hero-bg");
      const contentEl = heroEl.querySelector("#hero-content");
      const dotEls = Array.from(heroEl.querySelectorAll(".hero-dot"));

      const applySlide = (index, animate = true) => {
        currentIdx = (index + slides.length) % slides.length;
        const hero = slides[currentIdx];
        const heroTitle = getTitle(hero);
        const heroYear = getYear(hero);
        const heroSaved = isInMyList(hero);
        const backdropUrl = hero.backdrop_path ? `${TMDB_IMG}/w1280${hero.backdrop_path}` : "";

        dotEls.forEach((dot, i) => dot.classList.toggle("active", i === currentIdx));

        const updateDom = () => {
          bgEl.style.backgroundImage = backdropUrl ? `url('${backdropUrl}')` : "none";
          contentEl.innerHTML = `
            <div class="hero-pill">${escapeHtml(t("trending"))}</div>
            <h1 class="hero-title">${escapeHtml(heroTitle)}</h1>
            <div class="hero-meta">
              ${heroYear ? `<span>${escapeHtml(heroYear)}</span>` : ""}
              <span class="hero-rating"><span class="star">★</span> ${formatRating(hero.vote_average)}</span>
              <span>${normalizeType(hero.media_type) === "tv" ? "TV Series" : "Movie"}</span>
            </div>
            <p class="hero-overview">${escapeHtml(hero.overview || "No overview available.")}</p>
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
    }

    const sectionsWrap = document.createElement("div");
    sectionsWrap.className = "home-sections";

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

  async function renderDiscoverView(bucketKey, heading, apiType, genres) {
    const bucket = state.discover[bucketKey];
    stopDiscoverObserver();

    mainEl.innerHTML = `
      <div class="view-container">
        <div class="view-header">
          <h1 class="view-title">${escapeHtml(heading)}</h1>
          <div class="filter-controls" id="discover-controls"></div>
        </div>
        <div id="discover-grid-area"></div>
        <div class="load-more-wrap" id="discover-load-more"></div>
      </div>
    `;

    const controlsEl = document.getElementById("discover-controls");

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
          <h3>No titles found</h3>
          <p>Try choosing a different category filter.</p>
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
  function renderSearchView() {
    mainEl.innerHTML = `
      <div class="view-container">
        <div class="view-header">
          <h1 class="view-title">Search</h1>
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
            placeholder="Search movies, TV shows, anime..."
            value="${escapeHtml(state.searchQuery)}"
            autocomplete="off"
          />
        </div>
        <div id="search-results-area"></div>
      </div>
    `;

    const inputEl = document.getElementById("search-input");
    inputEl.focus();

    inputEl.addEventListener("input", () => {
      state.searchQuery = inputEl.value;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => executeSearch(state.searchQuery), 320);
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        clearTimeout(searchDebounce);
        executeSearch(inputEl.value);
      }
    });

    if (state.searchQuery.trim()) {
      if (state.searchLang === getTmdbLanguage() && state.searchResults.length > 0) {
        paintSearchResults();
      } else {
        executeSearch(state.searchQuery);
      }
    } else {
      document.getElementById("search-results-area").innerHTML = `
        <div class="state-box">
          <h3>Find something to watch</h3>
          <p>Type a movie, TV show, or anime title above to search TMDB.</p>
        </div>
      `;
    }
  }

  async function executeSearch(query) {
    const trimmed = query.trim();
    const area = document.getElementById("search-results-area");
    if (!area) return;

    if (!trimmed) {
      state.searchResults = [];
      area.innerHTML = `
        <div class="state-box">
          <h3>Find something to watch</h3>
          <p>Type a movie, TV show, or anime title above to search TMDB.</p>
        </div>
      `;
      return;
    }

    const reqId = ++searchRequestId;
    const language = getTmdbLanguage();
    area.innerHTML = spinnerHtml(`Searching for "${trimmed}"...`);
    try {
      const res = await invoke("search_media", { query: trimmed, language });
      if (reqId !== searchRequestId || state.currentView !== "search" || state.searchQuery.trim() !== trimmed || getTmdbLanguage() !== language) return;
      state.searchResults = res.results || [];
      state.searchLang = language;
      paintSearchResults();
    } catch (err) {
      if (reqId !== searchRequestId || state.currentView !== "search") return;
      area.innerHTML = `
        <div class="state-box">
          <h3>Search failed</h3>
          <p>${escapeHtml(err)}</p>
        </div>
      `;
    }
  }

  function paintSearchResults() {
    const area = document.getElementById("search-results-area");
    if (!area) return;

    if (state.searchResults.length === 0) {
      area.innerHTML = `
        <div class="state-box">
          <h3>No matches found</h3>
          <p>No movies or TV shows matched "${escapeHtml(state.searchQuery.trim())}".</p>
        </div>
      `;
      return;
    }

    const grid = document.createElement("div");
    grid.className = "media-grid";
    state.searchResults.forEach((item) => grid.appendChild(createMediaCard(item)));
    area.innerHTML = "";
    area.appendChild(grid);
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

  // --- Downloads Placeholder View ---
  function renderDownloadsView() {
    mainEl.innerHTML = `
      <div class="view-container">
        <div class="view-header">
          <h1 class="view-title">${escapeHtml(t("downloads"))}</h1>
        </div>
        <div class="state-box">
          <h3>${escapeHtml(t("downloadsSoonTitle"))}</h3>
          <p>${escapeHtml(t("downloadsSoonDesc"))}</p>
        </div>
      </div>
    `;
  }

  // --- Settings View ---
  function renderSettingsView() {
    mainEl.innerHTML = `
      <div class="view-container">
        <div class="view-header">
          <h1 class="view-title">${escapeHtml(t("settings"))}</h1>
        </div>
        <div class="settings-stack">
          <section class="settings-card">
            <div class="settings-card-header">${escapeHtml(t("settingsGeneral"))}</div>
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
          </section>
        </div>
      </div>
    `;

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
          { label: t("search"), value: "search", icon: pageIcon("search") },
          { label: t("movies"), value: "movies", icon: pageIcon("movies") },
          { label: t("tv"), value: "tv", icon: pageIcon("tv") },
          { label: t("anime"), value: "anime", icon: pageIcon("anime") },
          { label: t("mylist"), value: "mylist", icon: pageIcon("mylist") },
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
    notifToggle.addEventListener("change", () => {
      state.settings.notifications = notifToggle.checked;
      saveSettings();
    });
  }

  // --- Detail View ---
  async function openDetail(mediaType, id) {
    stopHeroSlideshow();
    stopDiscoverObserver();
    closeCardActionMenu();
    if (state.currentView !== "detail") {
      state.previousView = state.currentView;
    }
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
    } catch (err) {
      if (reqId !== detailRequestId || state.currentView !== "detail") return;
      mainEl.innerHTML = `
        <div class="view-container">
          <button class="btn btn-dark btn-sm" id="detail-err-back">← Back</button>
          <div class="state-box" style="margin-top: 20px;">
            <h3>Could not load details</h3>
            <p>${escapeHtml(err)}</p>
          </div>
        </div>
      `;
      document.getElementById("detail-err-back")?.addEventListener("click", () => {
        navigateTo(state.previousView || "home");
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
    const seenPaths = new Set(details.backdrop_path ? [details.backdrop_path] : []);
    const photos = (details.images?.backdrops || [])
      .filter((img) => {
        if (!img.file_path || seenPaths.has(img.file_path)) return false;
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
        ? `${details.runtime} min`
        : type === "anime" && details.number_of_episodes
        ? `${details.number_of_episodes} Episode${details.number_of_episodes > 1 ? "s" : ""}`
        : isEpisodic && details.number_of_seasons
        ? `${details.number_of_seasons} Season${details.number_of_seasons > 1 ? "s" : ""}`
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
      <div class="detail-backdrop" ${backdropUrl ? `style="background-image: url('${backdropUrl}')"` : ""}>
        <div class="detail-top-bar">
          <button class="btn btn-dark btn-sm" id="detail-back-btn">← Back</button>
        </div>
        <div class="detail-header">
          <div class="detail-poster ${watched ? "is-watched" : ""}" id="detail-poster">
            ${
              posterUrl
                ? `<img src="${posterUrl}" alt="${escapeHtml(title)}" decoding="async" />`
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
            <p class="detail-overview">${escapeHtml(details.overview || "No overview available.")}</p>
            <div class="detail-actions">
              <button class="btn btn-primary" id="open-sources-btn">Sources</button>
              <button class="btn btn-dark ${saved ? "in-list" : ""}" id="detail-list-btn">
                ${saved ? escapeHtml(t("inMyList")) : escapeHtml(t("addToList"))}
              </button>
              ${
                trailer
                  ? `<button class="btn btn-dark" id="scroll-trailer-btn">▶ Trailer</button>`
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
              <h2 class="section-title">Cast</h2>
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
                    <div class="cast-card">
                      ${
                        photo
                          ? `<img class="cast-photo" src="${photo}" alt="${escapeHtml(person.name)}" loading="lazy" decoding="async" />`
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
              <h2 class="section-title">Photos</h2>
            </div>
            <div class="gallery-grid" id="detail-gallery">
              ${photos
                .map(
                  (img, i) => `
                  <div class="gallery-item" title="View full image">
                    <img src="${resolveImg(img.file_path, "w780")}" alt="${escapeHtml(title)} still ${i + 1}" loading="lazy" decoding="async" />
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
              <h2 class="section-title">Trailer</h2>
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
      </div>
    `;

    document.getElementById("detail-back-btn").addEventListener("click", () => {
      navigateTo(state.previousView || "home");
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
        isEpisodic,
        isAnime: type === "anime",
        anilistId: type === "anime" ? details.id : null,
        torrentMediaType,
        seasons,
      });
    });

    const photoUrls = photos.map((img) => resolveImg(img.file_path, "w1280"));
    document.querySelectorAll("#detail-gallery .gallery-item").forEach((el, idx) => {
      el.addEventListener("click", () => {
        openLightbox(photoUrls, idx, title);
      });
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
        <img class="lightbox-img" id="lb-img" src="${urls[current]}" alt="${escapeHtml(alt)}" />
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
    isEpisodic,
    isAnime = false,
    anilistId = null,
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
      <div class="modal-panel">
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
            <input type="text" id="sources-search-input" class="sources-search-input" placeholder="Filter by release name..." autocomplete="off" />
          </div>
          <div id="sources-quality-slot"></div>
          <div id="sources-sort-slot"></div>
          <button type="button" class="filter-chip-btn" id="sources-hide-cam-btn">
            <span class="filter-chip-dot"></span>
            <span>Hide CAM / TS / SCR</span>
          </button>
          ${
            isEpisodic
              ? `<button type="button" class="filter-chip-btn" id="sources-season-packs-btn">
                  <span class="filter-chip-dot"></span>
                  <span>Season Packs</span>
                </button>`
              : ""
          }
          <span class="sources-count" id="sources-count"></span>
        </div>
        <div class="modal-body" id="sources-container"></div>
      </div>
    `;

    const close = () => overlay.remove();
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector("#modal-close-btn").addEventListener("click", close);
    document.body.appendChild(overlay);

    const container = overlay.querySelector("#sources-container");
    const countEl = overlay.querySelector("#sources-count");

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
            <h3>No matching sources</h3>
            <p>Try adjusting your quality, search, or filter options.</p>
          </div>
        `;
        return;
      }

      paintSourcesList(container, list, {
        isEpisodic,
        selectedEpisode,
        isSeasonPack,
      });
    };

    const loadModalSources = async (s, ep) => {
      fetchedStreams = [];
      if (countEl) countEl.textContent = "";
      const streams = await fetchSources(container, imdbId, torrentMediaType, s, ep);
      if (streams) {
        fetchedStreams = streams;
        renderFilteredSources();
      }
    };

    overlay.querySelector("#sources-search-input").addEventListener("input", (e) => {
      filters.query = e.target.value;
      renderFilteredSources();
    });

    overlay.querySelector("#sources-quality-slot").appendChild(
      createCustomDropdown({
        options: [
          { label: "All Qualities", value: "all" },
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
          label: `Season ${s.season_number}${s.episode_count ? ` (${s.episode_count} eps)` : ""}`,
          value: String(s.season_number),
        }));

      const buildEpisodeOpts = (seasonNum) => {
        const sObj = activeSeasons.find((s) => s.season_number === seasonNum);
        const count = Math.max(1, sObj?.episode_count || 1);
        return Array.from({ length: count }, (_, i) => ({
          label: `Episode ${i + 1}`,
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

  function paintSourcesList(container, streams, opts = {}) {
    const { isEpisodic = false, selectedEpisode = 1, isSeasonPack = () => false } = opts;
    const listEl = document.createElement("div");
    listEl.className = "sources-list";

    const sizeIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>`;
    const seedIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`;
    const providerIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>`;
    const dlIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`;

    streams.forEach((stream) => {
      const row = document.createElement("div");
      row.className = "source-row";

      const isPack = isEpisodic && isSeasonPack(stream);
      const sizeLabel = isEpisodic ? `Ep ${selectedEpisode} · ${stream.size}` : stream.size;
      const showFilename = Boolean(stream.filename && stream.filename !== stream.title);
      const tooltipTitle = stream.filename ? `${stream.title}\n${stream.filename}` : stream.title;

      row.innerHTML = `
        <div class="source-main">
          <div class="source-title" title="${escapeHtml(tooltipTitle)}">${escapeHtml(stream.title)}</div>
          ${
            showFilename
              ? `<div class="source-filename" title="${escapeHtml(stream.filename)}">${escapeHtml(stream.filename)}</div>`
              : ""
          }
          <div class="source-meta">
            <span class="quality-pill" title="${escapeHtml(stream.quality)}">${escapeHtml(stream.quality)}</span>
            <span class="source-stat source-size-stat" title="${escapeHtml(sizeLabel)}">${sizeIcon}<span>${escapeHtml(sizeLabel)}</span>${isPack ? `<span class="pack-badge">Pack</span>` : ""}</span>
            <span class="source-stat seeders-pill">${seedIcon}<span>${stream.seeders} seeders</span></span>
            <span class="source-stat source-provider">${providerIcon}<span>${escapeHtml(stream.provider)}</span></span>
          </div>
        </div>
        <button class="btn btn-primary btn-sm source-dl-btn download-btn">${dlIcon}<span>Download</span></button>
      `;

      row.querySelector(".download-btn").addEventListener("click", () => {
        const extra = [
          stream.filename ? `File: ${stream.filename}` : null,
          stream.file_idx != null ? `FileIdx: ${stream.file_idx}` : null,
        ]
          .filter(Boolean)
          .join("\n");
        alert(
          `Download (Step 2 placeholder)\n\nTitle: ${stream.title}\nQuality: ${stream.quality}\nSize: ${sizeLabel}\nSeeders: ${stream.seeders}\nInfoHash: ${stream.info_hash}${extra ? `\n${extra}` : ""}`
        );
      });

      listEl.appendChild(row);
    });

    container.innerHTML = "";
    container.appendChild(listEl);
  }

  async function fetchSources(container, imdbId, mediaType, season, episode) {
    if (!container) return null;

    if (!imdbId) {
      container.innerHTML = `
        <div class="state-box">
          <h3>No IMDb ID available</h3>
          <p>Torrentio requires an IMDb ID to look up sources for this title.</p>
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

      if (!container.isConnected) return null;

      if (!streams || streams.length === 0) {
        container.innerHTML = `
          <div class="state-box">
            <h3>No sources found</h3>
            <p>Torrentio did not return any streams for this selection.</p>
          </div>
        `;
        return [];
      }

      return streams;
    } catch (err) {
      container.innerHTML = `
        <div class="state-box">
          <h3>Could not load sources</h3>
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

    const brandEl = document.getElementById("brand-logo");
    brandEl.addEventListener("click", () => navigateTo("home"));
    brandEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") navigateTo("home");
    });

    const validStartViews = ["home", "search", "movies", "tv", "anime", "mylist"];
    const startView = validStartViews.includes(state.settings.defaultPage)
      ? state.settings.defaultPage
      : "home";
    navigateTo(startView);
  }

  init();
})();
