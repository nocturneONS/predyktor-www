"use strict";
// Owltips — platforma v3 (zatwierdzony projekt 19.12.2026): Typy, szczegóły typu, Community,
// panel użytkownika, jasny motyw domyślnie z przełącznikiem na ciemny.
// Dane: zalogowani — User API GET /tips (z market_odds), goście — publiczna historia typów.
// Głosowanie kciukami w górę i w dół (PUT/DELETE /tips/:id/vote, do startu meczu),
// Users choice (≥ 5 kciuków w górę od top 20). Czat: w planie.
{
  const USER_API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const LOGO = (p) => "/assets/" + (p === "efortuna" ? "fortuna" : String(p).replace(/_[a-z]{2}$/, "")) + ".webp?v=2";
  // Poziome logo (assets/bookmakers-detail) do tabeli porównania kursów.
  const BOOK = { sts: "STS", betclic: "Betclic", superbet: "Superbet", lvbet: "LV BET", betfan: "Betfan", efortuna: "Fortuna", fortuna: "Fortuna",
    winamax_de: "Winamax", betano_de: "Betano", betway_de: "Betway", sportingbet_de: "Sportingbet", bet365_de: "bet365", williamhill_es: "William Hill", placard_pt: "Placard", solverde_pt: "Solverde", bwin_de: "bwin" };
  const DISC = [
    { id: "all", name: "Todos" }, { id: "football", name: "Fútbol" }, { id: "tennis", name: "Tenis" }, // kolejność dyscyplin wszędzie: piłka, tenis, koszykówka, hokej, Formuła 1, NFL, Counter-Strike (właściciel, 29.12.2026, 19:40)
    { id: "basketball", name: "Baloncesto" }, { id: "hockey", name: "Hockey" }, { id: "f1", name: "Fórmula 1" }, { id: "nfl", name: "NFL" }, { id: "cs2", name: "CS2" },
  ];
  // Kody olimpijskie (tennis_players.country_code) → ISO 3166-1 alfa-2 dla flag-icons. RUS/BLR: flaga neutralna.
  const IOC = { CIV:"ci",JOR:"jo",LBN:"lb",JAM:"jm",MLT:"mt",AND:"ad",LIE:"li",BDI:"bi",KEN:"ke",NMI:"mp",USA:"us",FRA:"fr",ITA:"it",GER:"de",ESP:"es",ARG:"ar",AUS:"au",JPN:"jp",GBR:"gb",BRA:"br",CAN:"ca",CHN:"cn",CZE:"cz",POL:"pl",NED:"nl",BEL:"be",SUI:"ch",AUT:"at",SRB:"rs",CRO:"hr",SLO:"si",SVK:"sk",HUN:"hu",ROU:"ro",BUL:"bg",GRE:"gr",POR:"pt",SWE:"se",NOR:"no",DEN:"dk",FIN:"fi",UKR:"ua",KAZ:"kz",GEO:"ge",ARM:"am",TUR:"tr",ISR:"il",IND:"in",KOR:"kr",TPE:"tw",HKG:"hk",THA:"th",INA:"id",PHI:"ph",MAS:"my",SIN:"sg",VIE:"vn",CHI:"cl",COL:"co",PER:"pe",URU:"uy",PAR:"py",BOL:"bo",ECU:"ec",VEN:"ve",MEX:"mx",DOM:"do",PUR:"pr",RSA:"za",EGY:"eg",TUN:"tn",MAR:"ma",NZL:"nz",IRL:"ie",LAT:"lv",LTU:"lt",EST:"ee",BIH:"ba",MNE:"me",MKD:"mk",ALB:"al",CYP:"cy",MDA:"md",LUX:"lu",MON:"mc",UZB:"uz",QAT:"qa",KSA:"sa",UAE:"ae",JAM:"jm",BAR:"bb",ZIM:"zw",NGR:"ng" };
  const NEUTRAL = new Set(["RUS", "BLR"]);

  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const PREF_KEY = "owltips-ui-preferences";
  // Strefa: "auto" = strefa urządzenia; pozostałe to nazwy IANA. zone() zwraca nazwę do formatowania dat.
  const validZone = (z) => { if (z === "auto") return true; if (typeof z !== "string" || !z) return false; try { new Intl.DateTimeFormat("es-ES", { timeZone: z }); return true; } catch { return false; } };
  const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Warsaw"; } catch { return "Europe/Warsaw"; } };
  const zone = () => preferences.timeZone === "auto" ? deviceZone() : preferences.timeZone;
  // Język strony = język zbudowanego pliku (tools/build-i18n.mjs). Wybór: ciasteczko czytane przez functions/_middleware.js i ustawienia konta.
  const PAGE_LANG = document.documentElement.dataset.lang || document.documentElement.lang || "pl", langQuery = (path) => PAGE_LANG === "pl" ? path : path + (path.includes("?") ? "&" : "?") + "lang=" + PAGE_LANG;
  // Newsy mają adres w każdym języku (/pl/news/…, 26.12.2026): tam o języku decyduje adres, nie konto ani kraj.
  const R = window.OwlRoute, NEWS_ROOT = "/" + PAGE_LANG + "/news", ON_NEWS = /^\/[a-z]{2}\/(?:news|strategies|calculators)(\/|$)/.test(location.pathname), PAGE = window.__OWLTIPS_PAGE__ || null;
  /** Kraj z adresu IP nie ma naszych bukmacherów (functions/_middleware.js). */
  let NO_BOOKS = document.documentElement.dataset.books === "none";
  /** Tekst do wyszukiwania: małe litery, bez znaków diakrytycznych. */
  const fold = (v) => String(v || "").toLowerCase().replace(/ł/g, "l").normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const srv = (s) => typeof s === "string" && window.OwlServerText ? window.OwlServerText(s) : s;
  const langCookie = () => /(?:^|; )owltips-lang=([a-z]{2})(?:;|$)/.exec(document.cookie)?.[1] || null;
  // Język ustawia strefę i format kursów (decyzja 24.12.2026). Po angielsku mówi wiele krajów, więc w United States strefa jest z urządzenia.
  // Ceny Premium są dla wszystkich takie same, w dolarach (decyzja 24.12.2026, 23:15).
  const regionFor = (code) => {
    if (code === "us") return { zone: "auto", odds: document.documentElement.dataset.country === "us" ? "american" : "dec" }; // amerykańskie tylko przy wejściu z USA (właściciel, 27.12.2026, 17:51)
    return { zone: { pl: "Europe/Warsaw", de: "Europe/Berlin", es: "Europe/Madrid", it: "Europe/Rome", pt: "Europe/Lisbon" }[code] || "auto", odds: "dec" };
  };
  function setLang(code, save = true) {
    document.cookie = "owltips-lang=" + code + "; path=/; max-age=31536000; samesite=lax" + (location.protocol === "https:" ? "; secure" : "");
    const go = () => { if (code === PAGE_LANG) return; const news = /^\/[a-z]{2}(\/(?:news|strategies|calculators)(?:\/.*)?)$/.exec(location.pathname); if (news) location.assign("/" + code + news[1] + location.search); else location.reload(); };
    if (!save || code === PAGE_LANG) return go();
    const reg = regionFor(code); preferences.oddsFormat = reg.odds; preferences.timeZone = reg.zone;
    Promise.race([savePreferences({ locale: code, odds_format: reg.odds, timezone: reg.zone }), new Promise((ok) => setTimeout(ok, 1500))]).then(go, go);
  }
  const preferences = (() => {
    const defaults = { newsTiles: [], language: PAGE_LANG, oddsFormat: regionFor(PAGE_LANG).odds, timeZone: regionFor(PAGE_LANG).zone };
    try {
      const saved = JSON.parse(localStorage.getItem(PREF_KEY) || "{}");
      return {
        newsTiles: Array.isArray(saved.newsTiles) ? saved.newsTiles.filter((t) => /^[a-z]{3,20}$/.test(t)) : [],
        language: PAGE_LANG,
        oddsFormat: ["dec", "frac", "american"].includes(saved.oddsFormat) ? saved.oddsFormat : defaults.oddsFormat,
        timeZone: validZone(saved.timeZone) ? saved.timeZone : defaults.timeZone,
      };
    } catch { return defaults; }
  })();
  // 22.12.2026: preferencje zapisywane na koncie (PATCH /settings); localStorage tylko jako pamięć podręczna i dla gości.
  const savePreferences = (patch) => {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(preferences)); } catch {}
    if (patch && window.PredyktorAuth) return window.PredyktorAuth.getSession?.().then((s) => s && fetch(USER_API + "/settings", { method: "PATCH", cache: "no-store",
      headers: { accept: "application/json", "content-type": "application/json", authorization: "Bearer " + s.access_token }, body: JSON.stringify(patch) })).catch(() => {});
  };
  // Data meczu bez godziny (właściciel, 27.12.2026, 15:46).
  const fmt = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Intl.DateTimeFormat("es-ES", { timeZone: zone(), day: "2-digit", month: "2-digit" }).format(new Date(t)) : ""; };
  const fmtFull = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Intl.DateTimeFormat("es-ES", { timeZone: zone(), weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(t)) : ""; };
  // Ułamki, jakich używają bukmacherzy; najbliższy, gdy różni się najwyżej o 0,5% kursu. Inaczej najprostszy ułamek o tej dokładności.
  const FRACTIONS = "1/100 1/50 1/33 1/25 1/20 1/16 1/14 1/12 1/11 1/10 1/9 1/8 2/15 1/7 2/13 1/6 2/11 1/5 2/9 1/4 2/7 3/10 1/3 4/11 2/5 4/9 1/2 8/15 4/7 8/13 4/6 8/11 10/13 4/5 5/6 17/20 9/10 10/11 1/1 21/20 11/10 6/5 5/4 11/8 7/5 6/4 8/5 13/8 7/4 9/5 15/8 2/1 21/10 11/5 9/4 12/5 5/2 13/5 11/4 14/5 3/1 10/3 7/2 4/1 9/2 5/1 11/2 6/1 13/2 7/1 15/2 8/1 17/2 9/1 10/1 11/1 12/1 14/1 16/1 18/1 20/1 22/1 25/1 28/1 33/1 40/1 50/1 66/1 80/1 100/1"
    .split(" ").map((f) => { const [a, b] = f.split("/").map(Number); return [f, a / b]; });
  const fractionalOdds = (n) => {
    const target = n - 1, limit = n * 0.005, near = FRACTIONS.reduce((p, q) => Math.abs(q[1] - target) < Math.abs(p[1] - target) ? q : p);
    if (Math.abs(near[1] - target) <= limit) return near[0];
    for (let d = 1; d <= 100; d++) { const a = Math.max(1, Math.round(target * d)); if (Math.abs(target - a / d) <= limit) return a + "/" + d; }
    return Math.round(target * 100) + "/100";
  };
  const odd = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 1) return "—";
    if (preferences.oddsFormat === "frac") return fractionalOdds(n);
    if (preferences.oddsFormat === "american") return n >= 2 ? "+" + Math.round((n - 1) * 100) : "−" + Math.round(100 / (n - 1));
    return n.toFixed(2);
  };
  // Linia rynku: baza zwraca np. "22.5000" — pokazujemy "22,5" (bez zer na końcu, przecinek dziesiętny).
  const fmtLine = (v) => { if (v == null || v === "") return ""; const n = Number(v); return Number.isFinite(n) ? String(n).replace(".", ",") : String(v); };
  const last = (name) => String(name || "").trim().split(/\s+/).pop();
  const flag = (code, label) => {
    const c = String(code || "").toUpperCase();
    const iso = IOC[c] || (c.length === 2 ? c.toLowerCase() : "");
    if (!iso || NEUTRAL.has(c)) return '<span class="fi fi-neutral" role="img" aria-label="' + esc(label || (NEUTRAL.has(c) ? "Bandera neutral" : "País desconocido")) + '"></span>';
    return '<span class="fi fi-' + esc(iso) + ' fis" role="img" aria-label="' + esc(label || c) + '"></span>';
  };
  // Kraj turnieju z kalendarza (nazwy angielskie) → kod ISO flagi.
  const COUNTRY = { "argentina":"ar","australia":"au","austria":"at","belgium":"be","bolivia":"bo","brazil":"br","bulgaria":"bg","canada":"ca","chile":"cl","china":"cn","colombia":"co","croatia":"hr","czechia":"cz","czech republic":"cz","denmark":"dk","ecuador":"ec","egypt":"eg","finland":"fi","france":"fr","germany":"de","great britain":"gb","greece":"gr","hong kong":"hk","hungary":"hu","india":"in","indonesia":"id","ireland":"ie","israel":"il","italy":"it","japan":"jp","kazakhstan":"kz","mexico":"mx","monaco":"mc","morocco":"ma","netherlands":"nl","new caledonia":"nc","new zealand":"nz","norway":"no","paraguay":"py","peru":"pe","philippines":"ph","poland":"pl","portugal":"pt","qatar":"qa","romania":"ro","saudi arabia":"sa","serbia":"rs","singapore":"sg","slovakia":"sk","slovenia":"si","south africa":"za","south korea":"kr","korea":"kr","spain":"es","sweden":"se","switzerland":"ch","taiwan":"tw","chinese taipei":"tw","thailand":"th","tunisia":"tn","turkey":"tr","türkiye":"tr","ukraine":"ua","united arab emirates":"ae","united kingdom":"gb","united states":"us","usa":"us","uruguay":"uy","uzbekistan":"uz","vietnam":"vn" };
  const countryFlag = (name) => { const iso = COUNTRY[String(name || "").trim().toLowerCase()]; return iso ? '<span class="fi fi-' + iso + ' fis" role="img" aria-label="' + esc(name) + '"></span>' : ""; };
  const tourRank = (tn) => String(tn?.category || "").replace(/_/g, " ").replace(/^GRAND SLAM$/i, "Grand Slam").replace(/^WTA FINALS$/i, "WTA Finals").trim();
  // „WTA_125” → „WTA 125”; Wielki Szlem i finały po nazwie turnieju, reszta po mieście („La Paz 2” → „La Paz”).
  function tourLabel(tn, fallback) {
    if (!tn || (!tn.category && !tn.city)) return fallback || "Tenis";
    const cat = tourRank(tn);
    const city = String(tn.city || "").replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+\d+$/, "").replace(/,.*$/, "").trim();
    const proper = (x) => String(x || "").toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());
    const named = /grand slam|finals|cup/i.test(cat) ? proper(tn.tournament_name) : city;
    if (/cup$/i.test(cat) && named.toLowerCase().includes(cat.toLowerCase())) return named;
    return [cat, named].filter(Boolean).join(" ");
  }
  // Kciuki w górę i w dół (24.12.2026, zamiast sów): jeden wybór na typ, zmiana do startu meczu; klik = taniec (CSS, .dance).
  const THUMB = (down) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g' + (down ? ' transform="rotate(180 12 12)"' : "") + '><path class="palm" d="M15 5.880 14 10h5.830a2 2 0 0 1 1.920 2.560l-2.330 8A2 2 0 0 1 17.500 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.760a2 2 0 0 0 1.790-1.110L12 2a3.130 3.130 0 0 1 3 3.880z"/><path d="M7 10v12"/></g></svg>'
  const TENNIS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M5.5 5.5c3.5 3 3.5 10 0 13M18.5 5.5c-3.5 3-3.5 10 0 13"/></svg>';
  const ARROW = { up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>', down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>', flat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>' };

  const state = { tips: [], session: null, profile: null, loading: false, loaded: false };

  // ---------- motyw ----------
  const root = document.documentElement;
  function applyTheme(dark) {
    root.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#1f1f1f" : "#ffffff");
    $("#theme-btn")?.setAttribute("aria-label", "Tema" + ": " + (dark ? "Oscuro" : "Claro"));
  }
  applyTheme(root.dataset.theme === "dark");
  const setTheme = (dark) => { applyTheme(dark); try { localStorage.setItem("owltips-theme", dark ? "dark" : "light"); } catch {} savePreferences({ theme: dark ? "dark" : "light" }); };

  // Przełącznik słońce/księżyc w górnym pasku: przed dzwonkiem, na telefonie z lewej strony przycisku menu (właściciel, 30.12.2026, 23:50). Położenie gałki ustawia CSS.
  $("#theme-btn")?.addEventListener("click", () => setTheme(root.dataset.theme !== "dark"));

  // Język, format kursów i strefa czasowa: koło zębate w górnym menu; to samo ustawienie jest w Ustawieniach konta.
  // [kod, skrót, flaga, nazwa, gotowy]. Język włączamy dopiero z tłumaczeniem.
  const LANGS = [["de", "DE", "de", "Deutsch", true], ["es", "ES", "es", "Español", true], ["it", "IT", "it", "Italiano", true], ["pl", "PL", "pl", "Polski", true],
    ["pt", "PT", "pt", "Português", true], ["us", "US", "us", "United States", true]];
  // Język strony: wybrany, jeśli ma tłumaczenie, inaczej polski. Od niego zależy czwarta karta czatu (24.12.2026).
  const siteLang = () => LANGS.find((l) => l[0] === preferences.language && l[4]) || LANGS.find((l) => l[0] === "pl");
  for (const [b, m] of [["#cfg-btn", "#cfg-menu"], ["#up-toggle", "#up-menu"], ["#bell-btn", "#bell-menu"]]) {
    const btn = $(b), menu = $(m); if (!btn || !menu) continue;
    const place = () => { if (!menu.matches(":popover-open")) return; const r = btn.getBoundingClientRect(), phone = innerWidth <= 860, row = document.querySelector(".top-row"), edge = row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight); // wspólna prawa krawędź z treścią strony (właściciel, 29.12.2026, 10:17)
      menu.style.left = Math.max(8, Math.min((phone ? r.right : edge) - menu.offsetWidth, innerWidth - menu.offsetWidth - 8)) + "px";
      menu.style.top = Math.max(8, phone ? r.top - menu.offsetHeight - 8 : r.bottom + 8) + "px"; };
    menu.addEventListener("toggle", (e) => { btn.setAttribute("aria-expanded", String(e.newState === "open")); place(); });
    window.addEventListener("resize", place); window.addEventListener("scroll", place, { passive: true }); new ResizeObserver(place).observe(menu); menu.placeNow = place;
  }

  // ---------- dane ----------
  // Błąd pobierania wygląda wszędzie tak samo: komunikat i przycisk. what mówi, co wczytać jeszcze raz (RETRY).
  const failed = (text, what) => '<div class="placeholder">' + text + '<br><button type="button" class="sx-btn" data-again="' + what + "\">Intentar de nuevo</button></div>";
  const RETRY = { tips: () => load(), dash: () => loadDashboard(true), month: () => loadMonth(), table: () => loadTable(tb.id), news: () => { $("#news-grid").innerHTML = loadingBox(SKEL.cards(4), "Cargando noticias…"); loadNews(true); } };
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-again]"); if (b) RETRY[b.dataset.again]?.(); });
  const status = (t, err = false) => { const el = $("#status"); if (el) { el.textContent = t || ""; el.dataset.error = String(err); } };
  async function request(path, opts = {}) {
    // Zawsze aktualny token (Supabase odświeża go w tle, bez przeładowania widoku).
    let live = state.session; try { live = await window.PredyktorAuth?.getSession?.() || live; if (state.session && live?.access_token) state.session = live; } catch {}
    const headers = { accept: "application/json", ...(live?.access_token ? { authorization: "Bearer " + live.access_token } : {}) };
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    let r; try { r = await fetch(USER_API + path, { cache: "no-store", method: opts.method || "GET", headers, body: opts.file || (opts.body !== undefined ? JSON.stringify(opts.body) : undefined) }); } catch { throw Error("Sin conexión. Comprueba tu internet e inténtalo de nuevo."); } // zamiast „Failed to fetch” z przeglądarki
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const err = Error(d?.error?.message || d?.message || "No se han podido cargar los datos."); err.code = typeof d?.error === "string" ? d.error : d?.error?.code; err.status = r.status; throw err; }
    return d;
  }
  // Typy spoza tenisa: nazwę typu układa serwer przy publikacji.
  const SPORT_DISC = { tennis: "tennis", football: "football", nba: "basketball", euroleague: "basketball", nhl: "hockey", cs2: "cs2", nfl: "nfl", f1: "f1" };
  const AIM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/></svg>';
  const discTag = (d) => ({ tennis: TENNIS, football: BALL, basketball: BASKET, hockey: HOCKEY, cs2: AIM }[d] || "") + esc(DISC.find((x) => x.id === d)?.name || "");
  // Na kafelkach zamiast ikony dyscypliny stoi flaga i nazwa ligi (24.12.2026); w tenisie kraj i nazwa turnieju, bez znanego kraju globus.
  const LEAGUES = { E0: ["Premier League", "gb-eng"], E1: ["Championship", "gb-eng"], SC0: ["Scottish Premiership", "gb-sct"], D1: ["Bundesliga", "de"], I1: ["Serie A", "it"], SP1: ["LaLiga", "es"], F1: ["Ligue 1", "fr"], N1: ["Eredivisie", "nl"], B1: ["Jupiler Pro League", "be"], P1: ["Liga Portugal", "pt"],
    T1: ["Süper Lig", "tr"], G1: ["Super League", "gr"], MLS: ["MLS", "us"], POL: ["Ekstraklasa", "pl"], "La Liga": ["LaLiga", "es"], "Super League (Grecja)": ["Super League", "gr"], NBA: ["NBA", "us"], NHL: ["NHL", "us"], NFL: ["NFL", "us"], EUROLEAGUE: ["Euroliga", "eu"] };
  Object.values(LEAGUES).forEach((l) => { LEAGUES[l[0]] ??= l; });
  // CS2: krótka nazwa turnieju w kafelkach i na listach, pełna w dymku i w szczegółach (właściciel, 31.12.2026, 22:02). Ta sama lista jest w repo predyktor: workers/shared/cs2-leagues.ts.
  // Nowy turniej skracają reguły; dopisz go do listy, gdy skrót wychodzi niejasny. „EPL” kojarzy się z Premier League, więc zostaje „Euro Pro League”.
  const CS_LEAGUES = { "Asian Champions League": "ACL", "European Pro League": "Euro Pro League", "ESL Challenger League": "ESL Challenger", "Esports World Cup": "EWC", "Esports Nations Cup": "ENC", "IESF World Championship": "IESF Worlds", "IESF Female World Championship": "IESF Women", "Thunderpick World Championship": "Thunderpick WC", "CS Asia Championships": "CAC",
    "BetBoom Streamers Battle": "BetBoom Battle", "GLuck Community RAVE": "GLuck RAVE", "LG UltraGear Cup": "UltraGear Cup", "LG UltraGear Tournament": "UltraGear Cup", "Roman Imperium Cup": "Imperium Cup", "OMEN Roman Imperium Cup": "Imperium Cup", "Punto Gamers Cup": "Punto Cup", "DACH CS Masters": "DACH Masters", "Svenska Elitserien": "Elitserien", "Elisa Open Suomi": "Elisa Open",
    "NODWIN Clutch Series": "NODWIN Clutch", "Master League Portugal": "Master League", "Winline Star Series": "Star Series", "StarLadder StarSeries": "StarSeries", "Dust2.dk Ligaen": "Dust2.dk", "FISSURE PLAYGROUND": "FISSURE", "HyperX & Intel Nationals": "HyperX Nationals", "Rainhas do Clutch FERJEE": "Rainhas FERJEE", "Parken Challenger Championship": "Parken",
    "Ace North American Masters": "Ace Masters NA", "Ace South American Masters": "Ace Masters SA", "Perfect World National League Community Series": "Perfect World", "Perfect World CS Challenge": "Perfect World", "United21 x Esplay Challenge": "United21 Esplay", "Exort The Proving Grounds": "Exort Grounds", "Red Bull GIBAWAY JOURNEY": "Red Bull GIBAWAY", "Polska Liga Esportowa": "PLE", "ESL Mistrzostwa Polski": "ESL MP" };
  const CS_WORDS = [[/^Gamers Club Liga /i, "GC "], [/^Gamers Club /i, "GC "], [/\bSouth America\b/i, "SA"], [/\bNorth America\b/i, "NA"], [/\bAsia-Pacific\b/i, "APAC"], [/\bEurope\b/i, "EU"], [/\bWorld Championship\b/i, "Worlds"], [/\bChampionships?\b/i, "Champ."], [/\bInvitational\b/i, "Inv."], [/\bTournament\b/i, "Cup"], [/\s+(?:League|Series|Masters|Cup|Champ\.)$/i, ""]];
  /** Skracamy tylko tyle, ile trzeba, żeby nazwa miała najwyżej 18 znaków (regiony i Gamers Club zawsze); na końcu pierwsze dwa słowa. */
  function csLeague(name) {
    const full = String(name || "").split(" · ")[0].trim(), own = CS_LEAGUES[full]; if (own) return own; let s = full; CS_WORDS.forEach(([from, to], i) => { if (i < 6 || s.length > 18) s = s.replace(from, to); });
    return s.length <= 18 ? s : s.split(/\s+/).slice(0, 2).join(" ").slice(0, 18).trim();
  }
  /** „Challenger season 1 2027 Playoffs” → „Challenger S1 Playoffs”. */
  const csStage = (name) => String(name || "").split(" · ").slice(1).join(" ").replace(/\b20\d\d\b/g, "").replace(/\b(?:season|series) #?(\d+)/gi, "S$1").replace(/\s+/g, " ").trim();
  const leagueTag = (name, iso, full = name) => '<span class="fi fi-' + (iso || "neutral") + '" aria-hidden="true"></span><span class="lg-name" title="' + esc(full) + '">' + esc(name) + '</span>';
  function leagueOf(sport, league, tournament, fallback) {
    if (/^(nba|nhl|nfl|euroleague)$/.test(sport)) return leagueTag(...LEAGUES[sport.toUpperCase()]); if (sport === "f1") return leagueTag("Fórmula 1", "world");
    // Tenis w kafelkach i na listach: sama ranga („WTA 125”); miasto i nawierzchnia są w szczegółach typu (właściciel, 29.12.2026, 10:35).
    if (sport === "tennis") return leagueTag(tourRank(tournament) || tourLabel(tournament, fallback || "Tenis"), COUNTRY[String(tournament?.country || "").trim().toLowerCase()], tourLabel(tournament, fallback || "Tenis"));
    if (sport === "cs2" && league) return leagueTag(csLeague(league), null, league);
    const known = LEAGUES[String(league || "").trim()]; return known ? leagueTag(...known) : leagueTag(srv(league) || (sport === "cs2" ? "CS2" : "Fútbol"));
  }
  const tipLeague = (t) => leagueOf(t.raw.sport || "tennis", t.raw.tournament_name, t.raw.tournament, t.tour);
  /** Szczegóły typu, tenis: pełna nazwa z nawierzchnią, np. „WTA 125 Limoges, hard indoor” (właściciel, 29.12.2026, 15:33). */
  const tipPlace = (t) => { const tn = t.raw.tournament || {}, kind = String(tn.surface || t.raw.surface || "").toLowerCase(), roof = /\b(indoor|outdoor)\b/.exec(kind)?.[1] || (tn.indoor === true ? "indoor" : tn.indoor === false ? "outdoor" : ""), surf = kind.replace(/\b(indoor|outdoor)\b/g, "").trim(); if (t.raw.sport === "cs2" && t.raw.tournament_name) return leagueTag([t.raw.tournament_name.split(" · ")[0], csStage(t.raw.tournament_name)].filter(Boolean).join(", "));
    if ((t.raw.sport || "tennis") !== "tennis") return tipLeague(t);
    return leagueTag([t.tour, [surf, roof].filter(Boolean).join(" ")].filter(Boolean).join(", "), COUNTRY[String(tn.country || "").trim().toLowerCase()]); };
  // Krótkie nazwy w kafelkach i na listach (właściciel, 29.12.2026, 10:35): „Houston Rockets” → „Houston”, zawodnik z inicjałem: „E.Alexandrova”, „L.James”. Pełna nazwa jest w dymku i w szczegółach typu.
  // Dwie drużyny z jednego miasta w tej samej lidze zachowują przydomek.
  const TWO_IN_CITY = { "los angeles lakers": "LA Lakers", "los angeles clippers": "LA Clippers", "new york rangers": "NY Rangers", "new york islanders": "NY Islanders", "new york giants": "NY Giants", "new york jets": "NY Jets", "los angeles rams": "LA Rams", "los angeles chargers": "LA Chargers" };
  const shortName = (sport, name) => { const n = String(name || "").trim(); if (/^(nba|nhl|nfl)$/.test(sport)) return TWO_IN_CITY[n.toLowerCase()] || nameParts(n)[1] || n; return sport === "f1" ? srv(n) : /^(football|cs2|euroleague)$/.test(sport) ? n : initName(n); };
  /** Formuła 1 nie ma dwóch stron: zamiast pary stoi flaga i nazwa wyścigu (właściciel, 29.12.2026, 20:15). Mistrzostwa świata mają globus. */
  const RACE_CC = { "Abu Zabi": "ae", Australii: "au", Austrii: "at", "Azerbejdżanu": "az", Bahrajnu: "bh", "Barcelony-Katalonii": "es", Belgii: "be", Kanady: "ca", Chin: "cn", "Wielkiej Brytanii": "gb", "Węgier": "hu", "Włoch": "it", Japonii: "jp", "Las Vegas": "us", Meksyku: "mx", Miami: "us", Monako: "mc", Holandii: "nl", Portugalii: "pt", Kataru: "qa", "São Paulo": "br", "Arabii Saudyjskiej": "sa", Singapuru: "sg", Hiszpanii: "es", Turcji: "tr", "Stanów Zjednoczonych": "us" };
  const raceName = (name) => '<span class="race"><span class="fi fi-' + (RACE_CC[String(name || "").replace(/^GP /, "")] || "world") + '" aria-hidden="true"></span><b>' + esc(srv(name)) + '</b></span>';
  const versus = (a, b, sep = " vs. ") => (b ? a + sep + b : srv(a));
  /** Nazwa zakładu: `t` ma sport, home i away; player to zakład na zawodnika (nazwisko stoi przed „powyżej” albo dwukropkiem). */
  function shortPick(v, t, player) {
    const text = String(v || ""), m = player && (/^(.+?)( (?:\p{Ll}+ ){0,2}[+−-]?\d+(?:[.,]\d+)?.*)$/u.exec(text) || /^(.+?)(: .+)$/.exec(text)); if (m) return initName(m[1]) + m[2]; if (player) return text;
    return [t.home, t.away].filter(Boolean).reduce((x, n) => x.replace(n, () => shortName(t.sport, n)), text);
  }
  function title(t) {
    if (t.sport && t.sport !== "tennis") return srv(t.selection_label || t.publication_snapshot?.selection_label) || "Pronóstico";
    const m = String(t.market_key || t.market || "").toUpperCase(), sel = String(t.selection_key || "").toLowerCase();
    const line = fmtLine(t.line_value);
    if (/WINNER/.test(m) || m === "") {
      if (sel === "player_a") return last(t.player_a) + " gana";
      if (sel === "player_b") return last(t.player_b) + " gana";
    }
    if (/TOTAL_GAMES/.test(m) && line) return (sel === "over" ? "Más de " : "Menos de ") + line + " juegos";
    if (/TOTAL_SETS/.test(m) && line) return (sel === "over" ? "Más de " : "Menos de ") + line + " sets";
    return srv(t.selection_label || t.publication_snapshot?.selection_label || t.selection_key) || "Pronóstico";
  }
  // 23.12.2026: typ znika z listy i z „Popularnych”, gdy mecz się zaczyna (historia rozliczeń zostaje w Społeczności).
  const notStarted = (t) => { const ms = Date.parse(t.start); return !Number.isFinite(ms) || ms > Date.now(); };
  function normalize(t) {
    const snap = t.publication_snapshot && typeof t.publication_snapshot === "object" ? t.publication_snapshot : {};
    const mo = t.market_odds || null;
    const pub = Number(t.publication_odds ?? snap.publication_odds);
    // Typ społeczności dzieli głosy ze swoją pozycją w Market Edge, Value Bets albo Dropping odds: kciuk tu i tam to ten sam głos.
    const item = t.community && snap.vote_item ? String(snap.vote_item) : null;
    if (item && !pending.has(item)) ov.data[item] = [Number(t.votes_up) || 0, Number(t.votes_down) || 0, t.my_vote === "up" || t.my_vote === "down" ? t.my_vote : null];
    return {
      id: String(t.id), raw: t, snap, mo, discipline: SPORT_DISC[t.sport] || "tennis",
      title: title(t), a: t.player_a || "Jugador A", b: t.player_b || (t.sport === "f1" ? "" : "Jugador B"),
      ca: t.player_a_country || snap.player_a_country || null, cb: t.player_b_country || snap.player_b_country || null,
      tour: tourLabel(t.tournament, t.tournament_name || t.competition_label || "Tenis"),
      // Nawierzchnia z kalendarza turniejów (np. „Hard Indoor”), inaczej z danych meczu.
      start: t.scheduled_at || snap.event_start || t.published_at,
      best: Number(t.reference_odds) > 1 ? { odds: Number(t.reference_odds), provider: null, ref: true } : mo?.best ? { odds: mo.best.odds, provider: mo.best.provider } : (Number.isFinite(pub) && pub > 1 ? { odds: pub, provider: t.odds_source || t.odds_provider || null } : null),
      up: Number(t.votes_up ?? 0), down: Number(t.votes_down ?? 0), my: !item && (t.my_vote === "up" || t.my_vote === "down") ? t.my_vote : null, item, community: !!t.community, locked: !!t.locked,
      open: typeof t.voting_open === "boolean" ? t.voting_open : Date.parse(t.scheduled_at || "") > Date.now(),
      uc: t.users_choice || null, access_tier: t.access_tier,
      result: t.result || snap.settlement?.result || null, status: t.status,
    };
  }
  async function load() {
    // Typy redakcji dostaje tylko Premium, typy społeczności każde konto (28.12.2026, 17:11); dzieli je serwer.
    if (!state.session) { state.tips = []; state.loaded = true; render(); route(); return; }
    if (state.loading) return; state.loading = true;
    state.failed = null; status(""); render();
    try {
      const d = await request(langQuery("/tips?limit=100"));
      state.tips = (d.tips || []).map(normalize); state.community = d.community || null;
      status(state.tips.length ? "" : "");
    } catch (e) { state.tips = []; state.failed = e.status ? "No se han podido cargar los pronósticos." : e.message; }
    finally { state.loading = false; state.loaded = true; render(); appear($("#grid")); route(); window.dispatchEvent(new Event("owltips:tips")); }
  }

  // ---------- lista ----------
  function bestHtml(t) {
    // Bez nazwy firmy (każdy poza adminem): najwyższy kurs (właściciel, 31.12.2026, 17:23 i 17:38).
    if (!t.best && NO_BOOKS) return '<div class="best"></div>';
    if (t.best?.ref) return '<div class="best"><span class="odds">' + odd(t.best.odds) + '</span></div>';
    if (!t.best) return "<div class=\"best\"><small style=\"text-align:left\">cuota<br>no disponible</small></div>";
    const p = t.best.provider ? String(t.best.provider).toLowerCase() : "";
    return '<div class="best">' + (BOOK[p] ? '<img class="logo" width="28" height="28" src="' + LOGO(p) + '" alt="' + esc(BOOK[p]) + '" title="' + esc(BOOK[p]) + '">' : "") + '<span class="odds">' + odd(t.best.odds) + '</span></div>';
  }
  // Przy kciuku udział w głosach, a liczba głosów w dymku (właściciel, 31.12.2026, 19:50). Dół dopełnia do 100%.
  const votePct = (t, d) => { const all = t.up + t.down, up = all ? Math.round(100 * t.up / all) : 0; return (d === "up" ? up : all ? 100 - up : 0) + "%"; };
  const voteCount = (n) => n + (n === 1 ? " voto" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? " votos" : " votos");
  function voteButtons(t, only) {
    if (t.item) t = { ...oddsVotes(t.item), open: t.open };
    const why = !t.open ? "Votación cerrada, el partido ha empezado" : !state.session ? "Inicia sesión para votar" : "";
    return (only ? [only] : ["up", "down"]).map((d) => { const on = t.my === d, name = d === "up" ? "Pulgar arriba" : "Pulgar abajo", label = on ? "Deshacer: " + name : name;
      return '<button class="vote thumb ' + d + '" type="button" data-vote="' + d + '" data-vote-id="' + esc(t.id) + '" data-tip="' + voteCount(t[d]) + '" aria-pressed="' + on + '"' + (t.open ? "" : ' aria-disabled="true"') + ' aria-label="' + esc(label + ", " + votePct(t, d) + ", " + voteCount(t[d]) + (why ? ". " + why : "")) + '">' + THUMB(d === "down") + '<span>' + votePct(t, d) + '</span></button>'; }).join("");
  }
  const RESULT = { won: "Acertado", lost: "Fallado", void: "Reembolso" };
  // Nazwa linii pod typem i krótka nazwa zakładu, jak na kafelkach kursów (właściciel, 27.12.2026, 10:53): „Chelsea”, a pod spodem „Zwycięzca meczu”.
  const TIP_MARKET = { FOOTBALL_1X2: "Ganador del partido", FOOTBALL_TOTAL_GOALS: "Total de goles", FOOTBALL_BTTS: "Ambos equipos marcan",
    NBA_WINNER: "Ganador del partido", NBA_HANDICAP: "Handicap", NBA_TOTAL_POINTS: "Total de puntos", NBA_WINNER_TOTAL: "Ganador y total de puntos", NBA_Q1_WINNER: "Ganador del 1.er cuarto (el empate pierde)", NBA_Q1_HANDICAP: "Hándicap del 1.er cuarto", NBA_Q1_TOTAL: "Total de puntos del 1.er cuarto", NBA_PLAYER_POINTS: "Puntos", NBA_PLAYER_REB: "Rebotes", NBA_PLAYER_AST: "Asistencias", NBA_PLAYER_3PT: "Triples", NBA_PLAYER_BLK: "Tapones", NBA_PLAYER_STL: "Robos", NBA_PLAYER_PR: "Puntos y rebotes", NBA_PLAYER_PA: "Puntos y asistencias", NBA_PLAYER_RA: "Rebotes y asistencias", NBA_PLAYER_PRA: "Puntos, rebotes, asistencias", NBA_PLAYER_DD: "Estadísticas", NBA_PLAYER_TD: "Estadísticas",
    NHL_WINNER: "Ganador (con prórroga)", NHL_WINNER_60: "Ganador del partido", NHL_HANDICAP: "Handicap", NHL_TOTAL_GOALS: "Total de goles (con prórroga)", NHL_TOTAL_GOALS_60: "Total de goles en 60 minutos", NHL_PLAYER_GOALS: "Goles", NHL_PLAYER_ASSISTS: "Asistencias", NHL_PLAYER_POINTS: "Puntos", NHL_PLAYER_SHOTS: "Tiros a puerta",
    NFL_WINNER: "Ganador del partido", NFL_HANDICAP: "Handicap", NFL_TOTAL_POINTS: "Total de puntos", NFL_PLAYER_PASS_YDS: "Yardas de pase", NFL_PLAYER_PASS_CMP: "Pases completados", NFL_PLAYER_PASS_ATT: "Intentos de pase", NFL_PLAYER_PASS_TD: "Pases de touchdown", NFL_PLAYER_RUSH_YDS: "Yardas de carrera", NFL_PLAYER_CARRIES: "Acarreos", NFL_PLAYER_REC_YDS: "Yardas de recepción", NFL_PLAYER_REC: "Recepciones",
    EUROLEAGUE_WINNER: "Ganador del partido", EUROLEAGUE_HANDICAP: "Handicap", EUROLEAGUE_TOTAL_POINTS: "Total de puntos",
    F1_WINNER: "Ganador de la carrera", F1_PODIUM: "Puesto en el podio", F1_TOP2: "Entre los 2 primeros", F1_TOP4: "Entre los 4 primeros", F1_TOP5: "Entre los 5 primeros", F1_TOP6: "Entre los 6 primeros", F1_TOP8: "Entre los 8 primeros", F1_QUALI_DUEL: "Duelo en clasificación", F1_TOP10: "Entre los 10 primeros", F1_POLE: "Pole position", F1_FASTEST_LAP: "Vuelta rápida", F1_CAR: "Equipo ganador", F1_DUEL: "Duelo de pilotos", F1_CHAMPION: "Campeón del mundo de pilotos", F1_TEAM_CHAMPION: "Campeón del mundo de constructores",
    CS2_WINNER: "Ganador del partido", CS2_TOTAL_MAPS: "Total de mapas", CS2_HANDICAP_MAPS: "Hándicap de mapas",
    TENNIS_MATCH_WINNER: "Ganador del partido", TENNIS_MATCH_TOTAL_GAMES: "Total de juegos", TENNIS_MATCH_TOTAL_SETS: "Total de sets", TENNIS_MATCH_SET_SCORE: "Resultado exacto en sets", TENNIS_MATCH_SET_HANDICAP: "Hándicap de sets" };
  const tipMarket = (t) => TIP_MARKET[String(t.raw.market_key || "").toUpperCase()] || "";
  function tipPick(t) {
    const market = tipMarket(t), sel = String(t.raw.selection_key || "").toLowerCase(), label = t.raw.selection_label || t.snap.selection_label; if (!market) return t.title;
    if (/_WINNER/.test(String(t.raw.market_key).toUpperCase()) && /^player_[ab]$/.test(sel)) return sel === "player_a" ? t.a : t.b;
    if (t.discipline === "tennis" && /^(over|under)$/.test(sel) && t.raw.line_value != null) return (sel === "over" ? "Más de " : "Menos de ") + fmtLine(t.raw.line_value);
    return (label && shortBet(label)) || t.title;
  }
  /** Nazwa typu zawsze w jednym wierszu: skraca się nazwa („Day'Ron Sh…”), a „poniżej 11,5” zostaje. Cała jest w dymku. */
  const oneLine = (v, full = v) => { const m = /^(.+?)( (?:\p{Ll}+ ){0,2}[+−-]?\d+(?:[.,]\d+)?)$/u.exec(v) || [, v, ""]; return '<span class="cut" title="' + esc(full) + '"><span>' + esc(m[1]) + '</span>' + (m[2] ? '<span>' + esc(m[2]) + '</span>' : "") + '</span>'; };
  const PLAYER_BET = /^(NBA|NFL|NHL)_PLAYER_/i;
  const tipShort = (t) => shortPick(tipPick(t), { sport: t.raw.sport || "tennis", home: t.a, away: t.b }, PLAYER_BET.test(t.raw.market_key));
  /** Większość społeczności była na NIE: typ jest trafiony, gdy zakład przegra (właściciel, 31.12.2026, 21:23). */
  const tipNo = (t) => t.community && t.snap.community_side === "down" ? '<b class="tip-no">' + "Comunidad: NO" + '</b>' : "";
  const tipHead = (t) => '<h2 class="title">' + oneLine(tipShort(t), tipPick(t)) + '</h2>' + (tipMarket(t) || tipNo(t) ? '<p class="tip-line">' + esc(tipMarket(t)) + (tipMarket(t) && tipNo(t) ? " · " : "") + tipNo(t) + '</p>' : "");
  // Własne koszulki w barwach drużyn zamiast herbów i logo (właściciel, 31.12.2026, 17:10). Obrazy leżą u nas w /assets/kits; rysuje je standings/kit_render.py w repo predyktor.
  // Drużyna bez koszulki ma neutralną, a panel admina pokazuje ją na liście braków. Tenis, CS2 i Formuła 1 mają wspólne ikony, a zawodnika lub zespół wskazuje flaga. Nazwa zawsze stoi obok ikony.
  const hasLogos = (sport) => /^(nba|nhl|nfl|euroleague|football)$/.test(sport), LOGO_ALIAS = { navi: "natusvincere", nip: "ninjasinpyjamas", vp: "virtuspro", laclippers: "losangelesclippers", lalakers: "losangeleslakers", lakings: "losangeleskings" };
  // Ten sam klucz co key() w standings/logos.py.
  const LOGO_ABC = { "ł": "l", "ø": "o", "ı": "i", "ß": "ss", "æ": "ae" };
  const logoKey = (name) => { const n = String(name || "").toLowerCase().replace(/[łøıßæ]/g, (c) => LOGO_ABC[c]).normalize("NFKD").replace(/[^\x00-\x7f]/g, "").toLowerCase(), k = (n.match(/[a-z0-9]+/g) || []).filter((w) => !/^(team|esports?|gaming|clan|cs2?)$/.test(w)).join("") || n.replace(/[^a-z0-9]/g, ""); return LOGO_ALIAS[k] || k; };
  /** Klucz koszulki albo undefined. Piłka: każdy zapis klubu u bukmacherów prowadzi do jednej koszulki; bez znanego zapisu próbujemy nazwy bez FC, AC itp. */
  const kitOf = (sport, name) => { const set = logos?.[sport], keys = logos?.footballkeys || {}, k = sport !== "football" ? logoKey(name) : keys[logoKey(name)] || keys[logoKey(String(name || "").replace(/(^|[\s.])(?:fc|cf|afc|sc|ac)(?=$|[\s.])/gi, "$1"))]; return k && set?.[k] ? k : undefined; };
  const KITS = "ec23254743", kitUrl = (path) => "/assets/kits/" + path + ".webp?v=" + KITS, deadLogos = new Set();
  /** Gość ma zbyt podobną koszulkę do gospodarza (np. Cagliari i Genoa), więc dostaje strój wyjazdowy (właściciel, 31.12.2026, 17:44). Pary liczy standings/kit_away.py: dwa znaki na gościa, numer według kolejności drużyn. */
  const isAway = (sport, k, host) => { const h = host && kitOf(sport, host), list = h && logos?.away?.[sport]?.[h]; if (!list) return false; const id = Object.keys(logos[sport]).indexOf(k).toString(36).padStart(2, "0"); for (let i = 0; i < list.length; i += 2) if (list.slice(i, i + 2) === id) return true; return false; };
  // Dawna pamięć na loga z Wikipedii nie jest już potrzebna: sw.js sam po sobie sprząta.
  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.getRegistrations().then((l) => l.forEach((r) => r.update())).catch(() => {}));
  let logos = null, logosAsked = false; try { logos = JSON.parse(localStorage.getItem("owltips-logos")); } catch {}
  async function loadLogos() {
    logosAsked = true;
    try { const d = await request("/standings?id=logos"); if (!d?.teams) return; logos = d.teams; try { localStorage.setItem("owltips-logos", JSON.stringify(logos)); } catch {} redrawLogos(); } catch { /* zostają nazwy i neutralne koszulki */ }
  }
  /** Koszulka do grafiki newsa w Redakcji (src/admin-cover-card.js). */
  window.OwlTeamLogo = async (sport, name, host) => { if (!logos) await loadLogos(); const k = kitOf(sport, name); return k ? kitUrl("xl/" + sport + (isAway(sport, k, host) ? "-away/" : "/") + k) : null; };
  /** Kraj i płeć tenisisty, kraj drużyny CS2 i kierowcy (standings/logos.py). */
  const whoIs = (sport, name) => { const k = logoKey(name); return sport === "tennis" ? logos?.tennis?.[k] || [] : [sport === "cs2" ? logos?.cs2cc?.[k] : sport === "f1" ? logos?.f1?.[k] : null]; };
  const isTeam = (sport) => /^(football|nba|nhl|nfl|euroleague|cs2)$/.test(sport);
  /** Nazwa pod ikoną: drużyna do dwóch wierszy, tenisista z inicjałem (właściciel, 29.12.2026, 10:35). Flaga jest w prawym dolnym rogu wspólnej ikony, a nie przy nazwie (właściciel, 31.12.2026, 17:44). */
  const lgName = (sport, name) => (isTeam(sport) ? '<span class="lg-team" aria-hidden="true">' : '<span class="lg-person" aria-hidden="true"><span>') + esc(shortName(sport, name)) + (isTeam(sport) ? '</span>' : '</span></span>');
  /** named: pod ikoną stoi nazwa. info: { cc: kod kraju, w: tenis kobiet, vs: gospodarz, gdy rysujemy gościa }, gdy wiemy to z meczu. */
  function teamLogo(sport, name, cls = "", named = false, info = {}) {
    if (!logosAsked) loadLogos();
    const known = whoIs(sport, name), cc = info.cc || known[0] || "", w = known[1] ? known[1] === "w" : !!info.w, k = hasLogos(sport) ? kitOf(sport, name) : null;
    const spare = kitUrl("default/" + (hasLogos(sport) ? sport : sport === "tennis" ? (w ? "tennis-women" : "tennis-men") : sport === "f1" ? "f1" : "cs2")), own = k ? kitUrl(sport + (isAway(sport, k, info.vs) ? "-away/" : "/") + k) : spare, url = deadLogos.has(own) ? spare : own;
    return '<span class="lg-box" data-logo="' + esc([sport, cls, named ? 1 : "", info.cc || "", info.w ? 1 : "", String(info.vs || "").replace(/\|/g, " "), name].join("|")) + '"><span class="lg ' + cls + '" role="img" aria-label="' + esc(name) + '" title="' + esc(name) + '">'
      + (deadLogos.has(url) ? "" : '<img src="' + esc(url) + '" alt="" width="168" height="168" loading="lazy" decoding="async">') + (!hasLogos(sport) && (cc || !named) ? '<span class="lg-flag">' + h2hFlag(cc, name) + '</span>' : "") + '</span>' + (named ? lgName(sport, name) : "") + '</span>';
  }
  const redrawLogos = () => document.querySelectorAll("[data-logo]").forEach((el) => { const [sport, cls, named, cc, w, vs, ...name] = el.dataset.logo.split("|"); el.outerHTML = teamLogo(sport, name.join("|"), cls, !!named, { cc, w: !!w, vs }); });
  document.addEventListener("error", (e) => { const img = e.target; if (img instanceof HTMLImageElement && img.closest("[data-logo]")) { deadLogos.add(img.getAttribute("src")); redrawLogos(); } }, true);
  /** Rozgrywki kobiet poznajemy po nazwie turnieju, dopóki nie ma danych zawodniczki. */
  const isWta = (league) => /\b(WTA|W\d{2,3})\b/.test(String(league || "").replace(/<[^>]*>/g, " "));
  const matchTeams = (sport, a, b, info = {}) => { const box = (n, cc, vs) => teamLogo(sport, n, "", true, { cc, w: info.w, vs }); return sport === "f1" ? '<span class="lg-race">' + '<span class="lg"><img src="' + kitUrl("default/f1") + '" alt="" width="168" height="168" loading="lazy" decoding="async"></span>' + raceName(a) + '</span>'
    : a && b ? '<span class="lg-match">' + box(a, info.ca) + '<span>vs.</span>' + box(b, info.cb, a) + '</span>' : esc((a || "") + " vs. " + (b || "")); };
  const tipDate = (t) => (fmt(t.start) ? '<time class="disc-date" datetime="' + esc(new Date(t.start).toISOString()) + '">' + esc(fmt(t.start)) + '</time>' : "");
  /** Typ wygląda jak wydruk kuponu z lokalu: papier z urwanymi ząbkami u góry, dół prosty (właściciel, 27.12.2026, 10:53; 29.12, 11:10). */
  function card(t) {
    const res = RESULT[String(t.result || "").toLowerCase()];
    // Bez Premium typ społeczności nie ma szczegółów, więc karta nie jest odnośnikiem.
    return '<article class="card slip' + (t.locked ? ' is-locked"' : '" tabindex="0"') + ' data-id="' + esc(t.id) + '">'
      + '<div class="card-top"><span class="disc">' + tipLeague(t) + '</span>' + (res ? '<span class="result ' + esc(String(t.result).toLowerCase()) + '">' + res + '</span>' : '') + tipDate(t) + '</div>'
      + '<div class="slip-main">' + tipHead(t)
      + '<div class="match"><span class="match-players">' + matchTeams(t.raw.sport || "tennis", t.a, t.b, { ca: t.ca, cb: t.cb, w: isWta(tipLeague(t)) }) + '</span></div></div>'
      + '<div class="card-foot">' + bestHtml(t) + '<div class="votes">' + voteButtons(t) + '</div></div></article>';
  }
  /** Doładowanie podczas przewijania dokłada nowe kupony, a tych na ekranie nie rysuje od nowa. */
  function growTips(grid, html) {
    const t = document.createElement("template"); t.innerHTML = html; const old = [...grid.querySelectorAll(".tips-sec>.grid")], now = [...t.content.querySelectorAll(".tips-sec>.grid")], same = (a, b) => a.outerHTML === b?.outerHTML;
    if (!onPhone.matches || !old.length || old.length !== now.length || !old.every((g, i) => g.children.length <= now[i].children.length && [...g.children].every((c, j) => same(c, now[i].children[j])))) { grid.innerHTML = html; return; }
    old.forEach((g, i) => { g.toggleAttribute("data-more", now[i].hasAttribute("data-more")); g.append(...[...now[i].children].slice(g.children.length)); });
  }
  function render() {
    const grid = $("#grid"); if (!grid) return; const rows = state.tips.filter(notStarted);
    if (!rows.length && (state.loading || !state.loaded) && (state.session || !state.profileLoaded)) { markFilters("ts", null); grid.innerHTML = loadingBox('<div class="grid">' + SKEL.cards(6) + '</div>', "Cargando pronósticos…"); return; }
    if (state.failed) { markFilters("ts", null); grid.innerHTML = failed(state.failed, "tips"); return; }
    // Dwie sekcje (właściciel, 28.12.2026, 17:11). Premium ma na górze typy redakcji, konto Free typy społeczności.
    // Ten sam pasek filtrów i widok listy co w Market Edge; w widoku listy każda sekcja ma własną tabelę (29.12.2026, 10:05). Strony liczą się wspólnie, więc na dalszych bywa tylko jedna sekcja.
    const all = rows.map(tipRow), found = inOrder("ts", sift("ts", all)), mine = (list, theirs) => list.filter((x) => x.t.community === theirs), queue = isVip() ? [...mine(found, false), ...mine(found, true)] : mine(found, true), from = drawPager("ts", queue.length), phone = onPhone.matches, shown = phone ? [...queue.filter((x) => !x.t.community).slice(0, perNow("ts")), ...queue.filter((x) => x.t.community).slice(0, perNow("ts"))] : queue.slice(from, from + perPage), list = lookNow() === "list"; setLook("ts");
    const c = state.community, decided = c ? c.won + c.lost : 0, note = (text) => '<div class="db-none"><p>' + text + '</p></div>';
    const block = (name, theirs, empty, stats = "") => { const some = mine(shown, theirs), any = mine(all, theirs).length, hits = mine(queue, theirs).length; if (any && hits && !some.length) return "";
      return '<section class="tips-sec' + (theirs ? "" : " is-ours") + '"><h2 class="mine-t">' + name + '</h2>' + stats + (some.length ? (list ? tipsTable(some) : '<div class="grid"' + (phone && some.length < hits ? " data-more" : "") + '>' + some.map((x) => card(x.t)).join("") + '</div>') : any ? note("Ningún pronóstico cumple los filtros.") : empty) + '</section>'; };
    const ours = isVip() ? block("Pronósticos de la redacción", false, note("No hay pronósticos publicados. Los nuevos aparecerán aquí."))
      : "<section class=\"tips-sec is-ours\"><h2 class=\"mine-t\">Pronósticos de la redacción</h2><div class=\"db-none\"><p>Los pronósticos de la redacción y los detalles de cada pronóstico están en Premium.</p><a class=\"db-btn\" href=\"/premium\">Ver Premium</a></div></section>";
    const theirs = block("Pronósticos de la comunidad", true, note("Aún no hay pronósticos de la comunidad. Una apuesta de Market Edge o Dropping odds llega aquí cuando tiene al menos {n} votos y el {s} % son SÍ o NO.".replace("{n}", c?.min_votes || 5).replace("{s}", c?.min_share || 80)),
      decided ? '<p class="tips-st"><span>' + "Acertados" + ": <b>" + c.won + " / " + decided + '</b></span><span>' + "Beneficio (apuesta de 1)" + ': <b class="' + (c.profit_units > 0 ? "up" : c.profit_units < 0 ? "down" : "") + '">' + plusMinus(c.profit_units, 2, "") + '</b></span></p>' : "");
    growTips(grid, isVip() ? ours + theirs : theirs + ours); grid.classList.toggle("as-tiles", !list); if (CARDS_VIEW[currentView] === "ts") filtersToUrl("ts"); sectionSeen("tips");
  }
  const tipRow = (t) => ({ t, id: t.id, vote: t.item || t.id, sport: t.raw.sport || "tennis", league: tipLeague(t), kind: tipMarket(t), start: t.start, odds: Number(t.best?.odds) || 0, find: [t.a, t.b, t.raw.tournament_name, t.tour] });
  $("#grid")?.addEventListener("click", (e) => { const b = e.target.closest("[data-auth]"); if (!b) return; openLogin(b.dataset.auth); });
  $("#grid")?.addEventListener("click", (e) => { if (e.target.closest(".vote,a,[data-sort]")) return; const c = e.target.closest(".card:not(.is-locked),tbody[data-id]"); if (c) R.go("tip-" + c.dataset.id); });
  $("#grid")?.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches(".card:not(.is-locked)")) R.go("tip-" + e.target.dataset.id); });

  // ---------- szczegóły ----------
  let detail = null, chartBook = null, chartObserver = null;
  const COLORS = ["#16a34a", "#2563eb"];
  const pct = (v) => Math.round(v * 100) + "%";
  function modelProbs(t) {
    // Najpierw prawdopodobieństwa zamrożone w publikacji typu, inaczej bieżąca predykcja modelu dla meczu (User API).
    const mp = (t.snap.model_probabilities && (t.snap.model_probabilities.a != null || t.snap.model_probabilities.b != null)) ? t.snap.model_probabilities : (t.raw.model_prediction || {});
    let a = Number(mp.a), b = Number(mp.b);
    if (!Number.isFinite(a) && !Number.isFinite(b)) return null;
    if (a > 1 || b > 1) { a /= 100; b /= 100; }
    if (!Number.isFinite(b)) b = 1 - a; if (!Number.isFinite(a)) a = 1 - b;
    return { a, b };
  }
  // H2H i statystyki: bez flag; nazwiska dłuższe niż 10 znaków skracane na końcu do „...”.
  // Nazwa zawodnika z inicjałem imienia: „E.Alexandrova”, „J.Garland”.
  const TWO_NAMES = /^(?:Juan (?:Manuel|Martin|Martín|Pablo|Carlos|Ignacio|Cruz|Bautista)|Jose (?:Luis|Maria)|Maria (?:Camila|Camilla|Lourdes|Jose|Elena)|Ana (?:Sofia|Paula)|Anna Karolina|Marie Louise|Luca Van|Yu Hsiou) /i;
  const initName = (v) => { const w = String(v || "").trim().split(/\s+/).filter(Boolean), n = TWO_NAMES.test(w.join(" ")) && w.length > 2 ? 2 : 1; return w.length < 2 ? w.join("") : w.slice(0, n).map((x) => Array.from(x)[0].toUpperCase() + ".").join("") + w.slice(n).join(" "); };
  const h2hFlag = (c, name) => { const f = flag(c, name); return f.includes("fi-neutral") ? "<span class=\"fi fi-world\" role=\"img\" aria-label=\"País desconocido\"></span>" : f; };
  const short10 = (v) => { const a = Array.from(String(v || "")); return a.length > 10 ? a.slice(0, 10).join("") + "…" : a.join(""); };
  // „Hot” (ostatnie 5 meczów lepsze od średniej): po obu stronach pomarańczowy pasek i liczba, a między nimi ogień (właściciel, 27.12.2026, 14:07).
  const FLAME = '<svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22.5c-4.3 0-7.5-3-7.5-7.3 0-2.9 1.5-5.2 3.3-7.1.3 1.5 1.1 2.7 2.3 3.4-.3-3.6 1.2-7.1 4.3-10 .4 3.1 1.9 5.3 3.4 7.2 1.2 1.5 1.8 3 1.8 4.9 0 5-3.4 8.9-7.6 8.9zm.2-2.6c1.8 0 3.1-1.4 3.1-3.3 0-1.4-.7-2.4-1.6-3.4-.1 1-.6 1.8-1.4 2.1.2-1.6-.3-3.1-1.2-4.3-1.3 1.4-2.1 3-2.1 4.9 0 2.3 1.4 4 3.2 4z"/></svg>';
  const fire = (hot) => '<span class="duel-f">' + (hot ? '<span role="img" aria-label="Hot">' + FLAME + '</span>' : "") + '</span>';
  // Ostatnie 10 meczów obu stron obok siebie: rywal i wynik. Flaga przy zawodniku (właściciel, 27.12.2026, 13:51), z prawej data meczu (29.12.2026, 14:07).
  const dayMonth = (v) => { const d = new Date(String(v || "") + "T12:00:00"); return isNaN(d) ? "" : new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit" }).format(d); };
  /** Kartki w meczu, obie drużyny razem (piłka; football-data.co.uk). Zera nie pokazujemy. */
  const cardsOf = (g) => { const [y, r] = Array.isArray(g.cards) ? g.cards : []; return y || r ? '<span class="crd"><span aria-hidden="true">' + (y ? y + '<em></em>' : "") + (r ? r + '<em class="r"></em>' : "") + '</span><span class="sr-only">' + "Tarjetas en el partido: amarillas {y}, rojas {r}".replace("{y}", y).replace("{r}", r) + '</span></span>' : ""; };
  function formTile(sides, sets = false) { // sets: tenis, długie wyniki; mecze sprzed 4.12.2026 znamy tylko z datą początku turnieju (start), mają gwiazdkę
    const col = ({ name, full, games, flag: mini }) => { const kind = (g) => (g.draw ? "d" : g.win ? "w" : "l");
      return '<section class="fm' + (sets ? " is-sets" : "") + '"><header>' + (mini || "") + '<b title="' + esc(full) + '">' + esc(name) + '</b></header><ol>'
        + games.slice(0, 10).map((g) => '<li class="' + kind(g) + '"><i aria-hidden="true">' + { w: "✓", d: "=", l: "×" }[kind(g)] + '</i><p><b title="' + (g.at ? (g.home ? "Local" : "Visit.") : esc(g.full || g.opp)) + '">' + esc(g.opp) + '</b><small>' + esc(String(g.score || "").replace(/-/g, "\u2011")) + cardsOf(g) + (g.date ? '<time datetime="' + esc(g.date) + '">' + esc(fmtDay(g.date)) + (g.start ? "*" : "") + '</time>' : "") + '</small></p><span class="sr-only">' + (g.draw ? "Empate" : g.win ? "Victoria" : "Derrota") + '</span></li>').join("") + '</ol></section>'; };
    const list = sides.filter((x) => x.games.length); return list.length ? '<article class="form-panel">' + list.map(col).join("") + (list.some((x) => x.games.slice(0, 10).some((g) => g.start)) ? "<p class=\"fm-note\">* inicio del torneo</p>" : "") + '</article>' : "";
  }
  function tennisForm(t) {
    const ps = t.snap.statistics?.players || {}, side = (p, name, code) => ({ flag: h2hFlag(code, name), name: initName(name), full: name, games: (Array.isArray(p?.form) ? p.form : []).slice(0, 10).map((m) => ({ win: m.result === "W", opp: initName(m.opponent), full: m.opponent, score: m.score, date: m.date, start: !m.exact })) });
    return formTile([side(ps.a, t.a, t.ca), side(ps.b, t.b, t.cb)], true);
  }

  // ---------- Statystyki poza tenisem: NBA, piłka, hokej, CS2 i zakłady na zawodnika (właściciel, 27.12.2026) ----------
  // Serwer podaje klucze i pary liczb [sezon, ostatnie 5 meczów]; nazwy i skale są tutaj. low: niższa wartość jest lepsza.
  const TEAM_STAT = { ortg: { t: "Puntos por 100 posesiones", lo: 90, hi: 130 }, drtg: { t: "Puntos encajados por 100 posesiones", lo: 90, hi: 130, low: true }, efg: { t: "Eficacia de tiro (eFG%)", lo: 35, hi: 70, pct: true }, reb: { t: "% de rebotes capturados", lo: 35, hi: 65, pct: true },
    xg: { t: "Goles esperados (xG)", lo: 0, hi: 3.2, dp: 2 }, xga: { t: "Goles esperados en contra (xGA)", lo: 0, hi: 3.2, dp: 2, low: true }, sot: { t: "Tiros a puerta por partido", lo: 0, hi: 9 }, conv: { t: "% de tiros a puerta que acaban en gol", lo: 0, hi: 65, pct: true },
    gf: { t: "Goles a favor por partido", lo: 0, hi: 5.5, dp: 2 }, ga: { t: "Goles en contra por partido", lo: 0, hi: 5.5, dp: 2, low: true }, sog: { t: "Tiros a portería por partido", lo: 15, hi: 42 }, pp: { t: "Goles en superioridad (por 60 min)", lo: 0, hi: 16 }, pk: { t: "Goles en contra en inferioridad (por 60 min)", lo: 0, hi: 16, low: true },
    total: { t: "Goles de ambos equipos por partido", lo: 0, hi: 5.5, nhl: 10, dp: 2 }, over: { t: "% de partidos con más de {n} goles", lo: 0, hi: 100, pct: true }, under: { t: "% de partidos con menos de {n} goles", lo: 0, hi: 100, pct: true }, btts: { t: "% de partidos con goles de ambos equipos", lo: 0, hi: 100, pct: true },
    npf: { t: "Puntos anotados por partido", lo: 0, hi: 40 }, npa: { t: "Puntos recibidos por partido", lo: 0, hi: 40, low: true }, nyds: { t: "Yardas por partido", lo: 150, hi: 480 }, nydsa: { t: "Yardas permitidas por partido", lo: 150, hi: 480, low: true }, ntov: { t: "Pérdidas de balón por partido", lo: 0, hi: 3.5, low: true },
    epf: { t: "Puntos anotados por partido", lo: 50, hi: 105 }, epa: { t: "Puntos recibidos por partido", lo: 50, hi: 105, low: true }, etp: { t: "Puntos de ambos equipos por partido", lo: 110, hi: 200 },
    fin: { t: "Posición media en meta", lo: 0, hi: 20, low: true }, quali: { t: "Posición media en clasificación", lo: 0, hi: 20, low: true }, fpts: { t: "Puntos por carrera", lo: 0, hi: 26 }, fpod: { t: "% de carreras en el podio", lo: 0, hi: 100, pct: true }, ftop10: { t: "% de carreras entre los 10 primeros", lo: 0, hi: 100, pct: true }, dnf: { t: "% de carreras sin terminar", lo: 0, hi: 60, pct: true, low: true },
    draws: { t: "% de partidos empatados", lo: 0, hi: 60, pct: true },
    won: { t: "% de partidos ganados", lo: 0, hi: 100, pct: true }, maps: { t: "% de mapas ganados", lo: 0, hi: 100, pct: true } };
  const NBA_PLAYER = { pts: ["Puntos por partido"], min: ["Minutos por partido"], usg: ["Participación en el ataque (Usage)", true], fga: ["Tiros de campo por partido"], reb: ["Rebotes por partido"], miss: ["Tiros fallados en los partidos del equipo"], rebp: ["% de rebotes cuando está en pista", true], ast: ["Asistencias por partido"], ast36: ["Asistencias por 36 minutos"], astp: ["% de canastas de compañeros tras su pase", true],
    "3pt": ["Triples anotados por partido"], "3pa": ["Intentos de 3 por partido"], "3pct": ["Acierto en tiros de 3", true], cover: ["% de partidos que cubren la línea", true], blk: ["Tapones por partido"], blkp: ["% de tiros de 2 rivales taponados", true], opp_fg2a: ["Tiros de 2 del rival por partido"], stl: ["Robos por partido"], stlp: ["% de posesiones rivales con robo suyo", true], opp_tov: ["Pérdidas del rival por partido"], sum: ["Media por partido"],
    pass_yds: ["Yardas de pase por partido"], pass_cmp: ["Pases completados por partido"], pass_att: ["Intentos de pase por partido"], pass_td: ["Pases de touchdown por partido"], rush_yds: ["Yardas de carrera por partido"], carries: ["Acarreos por partido"], rec_yds: ["Yardas de recepción por partido"], rec: ["Recepciones por partido"], targets: ["Pases dirigidos por partido"],
    goals: ["Goles por partido"], assists: ["Asistencias por partido"], points: ["Puntos por partido"], shots: ["Tiros a puerta por partido"], toi: ["Minutos por partido"] };
  const statNum = (v, pct, dp = 1) => (v == null ? "—" : num1(dp === 2 ? Number(v).toFixed(2) : Math.round(Number(v) * 10) / 10) + (pct ? "%" : ""));
  const nameParts = (name) => /^(.*?) (Trail Blazers|Maple Leafs|Blue Jackets|Red Wings|Golden Knights|\S+)$/.exec(name) || [, "", name];
  const teamName = (name) => { const m = nameParts(name); return (m[1] ? '<small class="h2h-first">' + esc(m[1]) + '</small>' : "") + '<span class="h2h-last">' + esc(m[2]) + '</span>'; };
  const SEASON_ROWS = [["Media de la temporada", 0], ["Media de los últimos 5 partidos", 1]];
  const RACE_ROWS = [["Media de la temporada", 0], ["Últimas 5 carreras", 1]];
  const SPAN_ROWS = [["Últimos 6 meses", 0], ["Últimos 5 partidos", 1]];
  /** Wiersz H2H: data, gospodarz, wynik, gość; wygrany pogrubiony (właściciel, 27.12.2026, 16:20). split: na wąskim ekranie zostaje nazwa bez miasta albo imienia. */
  function h2hRow(date, home, score, away, won, split, extra = "", codes = {}) { // codes: skróty drużyn na wąski ekran (MIN, OKC)
    const side = (name, k) => { const tag = won === k ? "b" : "span", m = split ? nameParts(name) : [, "", name]; return '<' + tag + ' class="h2h-' + k + '" title="' + esc(name) + '">' + (m[1] ? '<span class="h2h-pre">' + esc(m[1]) + ' </span>' : "") + (codes[name] ? '<span class="h2h-long">' + esc(m[2]) + '</span><span class="h2h-code" aria-hidden="true">' + esc(codes[name]) + '</span>' : esc(m[2])) + '</' + tag + '>'; };
    return '<li><span>' + esc(fmtDay(date)) + '</span>' + side(home, "home") + '<span class="h2h-sc">' + esc(score) + '</span>' + side(away, "away") + extra + '</li>';
  }
  // Szczegóły typu składają się z części: head (zawsze widoczny), games (spotkania H2H), stats. Rozkłada je na karty openDetail.
  const teamCol = (sport, name, vs) => '<div class="h2h-col">' + teamLogo(sport, name, "lg-xl", false, { vs }) + '<b class="h2h-name">' + teamName(name) + '</b></div>';
  const noGames = '<p class="h2h-note">' + "No tenemos partidos de esta pareja en nuestra base de datos." + '</p>';
  function teamMatch(st) {
    const h = st.h2h || { a: 0, b: 0, games: [] }, carded = h.games.some((g) => g.cards), game = (g) => { const [x, y] = g.score.split(":").map(Number), [home, away] = g.home ? [st.a.name, st.b.name] : [st.b.name, st.a.name]; return h2hRow(g.date, home, g.score, away, x === y ? "" : x > y ? "home" : "away", /^(nba|nhl|nfl)$/.test(st.sport), carded ? '<span class="h2h-cards">' + cardsOf(g) + '</span>' : "", /^(nba|nhl|nfl)$/.test(st.sport) ? { [st.a.name]: st.a.code, [st.b.name]: st.b.code } : {}); };
    const head = '<div class="h2h-head">' + teamCol(st.sport, st.a.name) + '<strong class="h2h-res">' + (h.games.length ? h.a + " – " + h.b : "vs.") + (h.d ? "<small>Empates: " + h.d + '</small>' : "") + '</strong>' + teamCol(st.sport, st.b.name, st.a.name) + '</div>';
    const games = h.games.length ? '<ul class="h2h-list' + (carded ? " has-cards" : "") + '">' + h.games.map(game).join("") + '</ul>' : "";
    const stats = st.rows.filter((x) => TEAM_STAT[x.key]).map((x) => { const d = TEAM_STAT[x.key], w = (v) => (v == null ? 0 : Math.max(2, Math.min(100, (v - d.lo) / ((st.sport === "nhl" && d.nhl || d.hi) - d.lo) * 100)));
      const better = (p) => p[0] != null && p[1] != null && (d.low || x.low ? p[1] < p[0] : p[1] > p[0]);
      const tone = (p, i) => (i && better(p) ? "fav" : p[i] != null && !(i ? better([p[1], p[0]]) || p[0] === p[1] : better(p)) ? "hi" : "lo");
      const val = (p, i) => { const k = tone(p, i); return '<span class="duel-v ' + (k === "fav" ? "hot " + "fav" : "t-" + k) + '">' + esc(statNum(p[i], d.pct, d.dp)) + '</span>'; };
      return '<div class="duel"><div class="duel-title">' + (x.line == null ? d.t : d.t.replace("{n}", fmtLine(x.line))) + '</div>' + (st.sport === "cs2" ? SPAN_ROWS : st.sport === "f1" ? RACE_ROWS : SEASON_ROWS).map(([label, i]) => '<div class="duel-row">' + val(x.a, i) + fire(tone(x.a, i) === "fav") + '<span class="duel-bars" aria-hidden="true"><span class="duel-side a"><i class="' + tone(x.a, i) + '" style="width:' + w(x.a[i]).toFixed(1) + '%"></i></span><span class="duel-side b"><i class="' + tone(x.b, i) + '" style="width:' + w(x.b[i]).toFixed(1) + '%"></i></span></span>' + fire(tone(x.b, i) === "fav") + val(x.b, i) + '<small class="duel-l">' + label + '</small></div>').join("") + '</div>'; }).join("");
    return { head, games, stats };
  }
  /** Paski jednej osoby: sezon i ostatnie 5; „Hot”, gdy ostatnie są lepsze. */
  const soloRows = (rows, a, width, up, pct) => rows.map(([label, i]) => '<div class="duel-row solo"><span class="duel-bars" aria-hidden="true"><span class="duel-side b"><i class="' + (i && up ? "fav" : (i ? up : !up) ? "hi" : "lo") + '" style="width:' + width(a[i]).toFixed(1) + '%"></i></span></span>' + fire(i && up) + '<span class="duel-v ' + (i && up ? "hot " + "fav" : (i ? up : !up) ? "t-hi" : "t-lo") + '">' + esc(statNum(a[i], pct)) + '</span><small class="duel-l">' + label + '</small></div>').join("");
  /** Formuła 1: kierowca albo dwóch kierowców. Miejsce 0 = nie ukończył. */
  const racePlace = (v) => (v == null ? "—" : v ? "P" + v : "DNF");
  function raceStats(st, race) {
    const two = !!st.b, who = (x) => '<div class="h2h-col">' + teamLogo("f1", x.name, "lg-xl") + '<b class="h2h-name">' + teamName(x.name) + '</b><small class="h2h-first">' + esc(x.team) + '</small></div>';
    const head = '<div class="h2h-head is-race">' + raceName(race) + '</div><div class="h2h-head' + (two ? "" : " one") + '">' + who(st.a) + (two ? '<strong class="h2h-res">' + st.h2h.a + " – " + st.h2h.b + '<small>' + (st.quali ? "Clasificación" : "Carreras") + '</small></strong>' + who(st.b) : "") + '</div>';
    const games = !two ? null : !st.h2h.games.length ? "" : '<ul class="h2h-list">' + st.h2h.games.map((g) => { const a = g.a || 99, b = g.b || 99; return h2hRow(g.date, st.a.name, racePlace(g.a) + " – " + racePlace(g.b), st.b.name, a === b ? "" : a < b ? "home" : "away", true); }).join("") + '</ul>';
    const stats = two ? teamMatch({ ...st, h2h: null }).stats : st.rows.map((x) => { const d = TEAM_STAT[x.key], w = (v) => (v == null ? 0 : Math.max(2, Math.min(100, (v - d.lo) / (d.hi - d.lo) * 100))), up = x.a[0] != null && x.a[1] != null && (d.low ? x.a[1] < x.a[0] : x.a[1] > x.a[0]);
      return '<div class="duel"><div class="duel-title">' + d.t + '</div>' + soloRows(RACE_ROWS, x.a, w, up, d.pct) + '</div>'; }).join("");
    return { head, games, stats };
  }
  /** Ostatnie 10 wyścigów: miejsce na mecie i w kwalifikacjach. */
  const raceForm = (st) => '<article class="form-panel' + (st.b ? "" : " one") + '">' + [st.a, st.b].filter(Boolean).map((x) => '<section class="fm"><header><b title="' + esc(x.name) + '">' + esc(nameParts(x.name)[2]) + '</b></header><ol>' + x.games.map((g) => { const k = !g.pos ? "l" : g.pos <= 10 ? "w" : "d"; return '<li class="' + k + '"><i aria-hidden="true">' + { w: "✓", d: "=", l: "×" }[k] + '</i><p><b>' + esc(srv(g.race)) + '</b><small>' + racePlace(g.pos) + " (Q" + (g.quali || "—") + ')<time datetime="' + esc(g.date) + '">' + esc(fmtDay(g.date)) + '</time></small></p></li>'; }).join("") + '</ol></section>').join("") + '</article>';
  function nbaPlayer(st) {
    const vs = st.opponent ? '<span>' + esc(st.player.team_name) + ' vs. ' + esc(st.opponent.name) + '</span>' : '<span>' + esc(st.player.team_name) + '</span>';
    return { games: null, head: '<header class="pl-head"><b class="h2h-name">' + teamName(st.player.name) + '</b>' + vs + '</header>',
      stats: st.rows.filter((x) => NBA_PLAYER[x.key]).map((x) => { const [title, pct] = NBA_PLAYER[x.key], top = Math.max(...x.a.map(Number)) * 1.15 || 1, up = x.a[1] > x.a[0];
        return '<div class="duel"><div class="duel-title">' + title + (/^opp_/.test(x.key) && st.opponent ? ' <small>' + esc(st.opponent.name) + '</small>' : "") + '</div>' + soloRows(SEASON_ROWS, x.a, (v) => (v == null ? 0 : v / top * 100), up, pct) + '</div>'; }).join("") };
  }
  /** Czy zawodnik pokrywał linię tego zakładu: 10 ostatnich meczów, od najstarszego, z przerywaną linią zakładu. */
  function coverTile(st) {
    const games = [...st.games].reverse(), line = st.line == null ? null : Number(st.line), yes = line == null, top = Math.max(1, line || 0, ...games.map((g) => g.value)) * 1.12, h = (v) => (v / top * 100).toFixed(1);
    const side = yes ? "" : (st.side === "under" ? "Menos de " : "Más de ") + fmtLine(line);
    return '<article class="cover-panel"><header><b>' + st.covered + "/" + games.length + '</b><p>' + (side ? '<strong>' + side + '</strong>' : "") + "<span>en los últimos partidos</span></p></header><div class=\"cv\">"
      + (yes ? "" : '<span class="cv-line" style="bottom:' + h(line) + '%" aria-hidden="true"></span>') + '<ol>' + games.map((g) => '<li class="' + (g.hit ? "w" : "l") + '" title="' + esc(dayMonth(g.date) + ", " + (g.home ? "vs. " : "@ ") + g.opp + (g.min == null ? "" : ", " + g.min + " min")) + '"><span class="cv-bar" style="height:' + h(g.value) + '%"><b>' + (yes ? (g.hit ? "✓" : "×") : g.value) + '</b></span></li>').join("") + '</ol></div><ol class="cv-x" aria-hidden="true">' + games.map((g) => '<li>' + esc(g.opp) + '<small>' + esc(dayMonth(g.date)) + '</small></li>').join("") + '</ol></article>';
  }
  const surfChoice = new Map(); // wybrana nawierzchnia per typ — przetrwa ponowne rysowanie (np. powrót na kartę)
  function h2hHtml(t) {
    const st = t.snap.statistics && typeof t.snap.statistics === "object" ? t.snap.statistics : null;
    const h = st?.head_to_head || t.snap.h2h || t.snap.head_to_head || st?.h2h || null;
    let out = "", head = null, listHtml = "";
    const pa = st?.players?.a, pb = st?.players?.b;
    const rank = (p) => p?.ranking?.rank != null ? "#" + p.ranking.rank : "—";

    if (h && typeof h === "object") {
      const wa = h.player_a_wins ?? h.a_wins ?? h.wins_a, wb = h.player_b_wins ?? h.b_wins ?? h.wins_b;
      if (wa != null && wb != null) {
        head = { wa, wb };
        const ms = Array.isArray(h.matches) ? h.matches.slice(0, 10) : [];
        if (ms.length) listHtml += '<ul class="h2h-list h2h-ten">' + ms.map((m) => {
          // W tenisie nie ma gospodarza: strony jak w nagłówku. Wynik z archiwum jest od strony wygranego, więc przy wygranej drugiego zawodnika sety odwracamy.
          const key = (v) => fold(last(v)), b = !!m.winner && key(m.winner) === key(t.b) && key(t.a) !== key(t.b), a = !!m.winner && !b;
          const score = b ? String(m.score || "").replace(/(\d+)([-:])(\d+)/g, "$3$2$1") : m.score || "";
          return h2hRow(m.date, t.a, score, t.b, a ? "home" : b ? "away" : "", true, '<span class="dim">' + esc([m.tournament, m.surface].filter(Boolean).join(" · ")) + '</span>');
        }).join("") + '</ul>';
      } else listHtml = "<p class=\"h2h-note\">Sin datos H2H: el jugador aún no está vinculado a nuestro archivo.</p>";
    }
    if (pa || pb) {
      const pct = (v) => v == null ? null : (Number(v) <= 1 ? Math.round(Number(v) * 100) : Math.round(Number(v))) + "%";
      const num = (v) => v == null ? null : String(v);
      // Kolejność (21.12.2026): ranking, forma, gemy serwisowe % (archiwum / 5 ost.), gemy returnowe % (archiwum / 5 ost.), minuty 5 ost.
      const sa = pa?.stats || {}, sb = pb?.stats || {};
      const p1 = (v) => v == null ? "—" : String(Math.round(Number(v) * 10) / 10).replace(".", ",") + "%";
      const mins = (v) => v == null ? "—" : Math.round(Number(v)) + " min";
      // Kolejność (21.12.2026, 23:00): ranking, forma, minuty (ostatnie 5 meczów), % wygranych gemów serwisowych
      // i returnowych — każdy z dwoma paskami: od 2020 i ostatnie 5 meczów. Pomarańczowy = wyższa wartość.
      // Układ (21.12.2026, 23:55): nagłówek zawodników (flaga, nazwa, ranking, forma) → gemy (przełącznik nawierzchni) → minuty na końcu.
      const duel = (label, x, y, hot, ox, oy, tips = []) => {
        const nx = x == null ? null : Number(x), ny = y == null ? null : Number(y);
        const w = (v) => v == null ? 0 : Math.max(0, Math.min(100, v));
        const val = (txt, isHot, t, tip) => '<span class="duel-v ' + (isHot ? "hot " + "fav" : "t-" + t) + '"' + (tip ? ' title="' + esc(tip) + '"' : "") + '>' + esc(txt) + '</span>';
        // Domyślnie neutralnie: wyższa wartość jaśniejsza, niższa ciemniejsza; pomarańczowy tylko „hot”.
        const tone = (me, other) => me == null ? "lo" : (other == null || me >= other ? "hi" : "lo");
        const bar = (isHot, me, other) => isHot ? "fav" : tone(me, other);
        // Ton liczony względem drugiej wartości tego samego zawodnika (od 2020 vs ostatnie 5).
        const cx = ox == null ? null : Number(ox), cy = oy == null ? null : Number(oy);
        return '<div class="duel-row">' + val(p1(x), hot?.a, tone(nx, cx), tips[0]) + fire(hot?.a) + '<span class="duel-bars" aria-hidden="true"><span class="duel-side a"><i class="' + bar(hot?.a, nx, cx) + '" style="width:' + w(nx) + '%"></i></span><span class="duel-side b"><i class="' + bar(hot?.b, ny, cy) + '" style="width:' + w(ny) + '%"></i></span></span>' + fire(hot?.b) + val(p1(y), hot?.b, tone(ny, cy), tips[1]) + '<small class="duel-l">' + esc(label) + '</small></div>';
      };
      const better = (s5, sAll) => s5 != null && sAll != null && Number(s5) > Number(sAll);
      const block = (title, keyAll, key5, A = sa, B = sb, count) => '<div class="duel"><div class="duel-title">' + esc(title) + '</div>' + duel("Media desde 2020", A[keyAll], B[keyAll], null, A[key5], B[key5], count && [count(A, "lifetime"), count(B, "lifetime")]) + duel("Media de los últimos 5 partidos", A[key5], B[key5], { a: better(A[key5], A[keyAll]), b: better(B[key5], B[keyAll]) }, A[keyAll], B[keyAll], count && [count(A, "newest"), count(B, "newest")]) + '</div>';
      // Breakpointy (27.12.2026): suma wygranych przez sumę wszystkich, w dymku obie liczby. Starsze typy ich nie mają, wtedy bloku nie ma.
      const breaks = (title, key, of, A, B) => ["lifetime", "newest"].some((s) => A[key + "_pct_" + s] != null || B[key + "_pct_" + s] != null)
        ? block(title, key + "_pct_lifetime", key + "_pct_newest", A, B, (p, s) => p[of + "_" + s] ? p[key + "_" + s] + " / " + p[of + "_" + s] : "") : "";
      const gems = (A, B) => block("% de juegos ganados al saque", "service_games_won_pct_lifetime", "service_games_won_pct_newest", A, B)
        + block("% de juegos ganados al resto", "return_games_won_pct_lifetime", "return_games_won_pct_newest", A, B)
        + breaks("% de puntos de break convertidos", "bp_converted", "bp_chances", A, B) + breaks("% de puntos de break salvados", "bp_saved", "bp_faced", A, B);
      // Przełącznik nawierzchni (21.12.2026): Wszystkie / Hard / Clay / Grass; domyślnie nawierzchnia tego meczu.
      const SURF = [["all", "Todos"], ["Hard", "Hard"], ["Clay", "Clay"], ["Grass", "Grass"]];
      const hasSurf = !!(sa.by_surface || sb.by_surface);
      const matchSurf = String(t.raw?.tournament?.surface || t.raw?.surface || "").trim();
      const pick = surfChoice.get(t.id) || (hasSurf && SURF.some(([k]) => k !== "all" && k.toLowerCase() === matchSurf.toLowerCase()) ? SURF.find(([k]) => k.toLowerCase() === matchSurf.toLowerCase())[0] : "all");
      const variant = (k) => k === "all" ? [sa, sb] : [sa.by_surface?.[k] || {}, sb.by_surface?.[k] || {}];
      const surfHtml = !hasSurf ? gems(sa, sb)
        // 22.12.2026: cztery przyciski w jednym wierszu zamiast dropdownu.
        : '<div class="surf-head" data-tip-id="' + esc(t.id) + "\"><div class=\"surf-seg\" role=\"tablist\" aria-label=\"Superficie\">"
          + SURF.map(([k, l]) => '<button type="button" role="tab" data-surf="' + k + '" aria-selected="' + (k === pick) + '">' + esc(l) + '</button>').join("") + '</div></div>'
          + SURF.map(([k]) => '<div class="surf-pane" data-surf="' + k + '"' + (k === pick ? "" : " hidden") + '>' + gems(...variant(k)) + '</div>').join("");
      out += surfHtml;
    }
    // 22.12.2026 (08:31): bez dymka na graczu; imię mniejsze od nazwiska; separator; „Forma” między kwadratami.
    const nameHtml = (name) => { const parts = String(name || "").trim().split(/\s+/); return parts.length > 1 ? '<small class="h2h-first">' + esc(parts[0]) + '</small><span class="h2h-last">' + esc(parts.slice(1).join(" ")) + '</span>' : '<span class="h2h-last">' + esc(name) + '</span>'; };
    const col = (side) => { const name = side === "a" ? t.a : t.b, c = side === "a" ? t.ca : t.cb;
      return '<div class="h2h-col">' + teamLogo("tennis", name, "lg-xl", false, { cc: c, w: isWta(tipLeague(t)) }) + '<b class="h2h-name">' + nameHtml(name) + '</b></div>'; };
    const header = '<div class="h2h-head">' + col("a") + '<strong class="h2h-res">' + (head ? esc(head.wa) + ' – ' + esc(head.wb) : "vs.") + '</strong>' + col("b") + '</div>';
    const minutes = (pa?.stats?.minutes_7d != null || pb?.stats?.minutes_7d != null ? // zawsze 7 dni wstecz od dziś, liczy serwer (właściciel, 29.12.2026, 15:18)
          (() => { const m = (v) => v == null ? "—" : Math.round(Number(v)) + " min";
          return '<div class="h2h-minrow"><b>' + esc(m(pa?.stats?.minutes_7d)) + "</b><span class=\"h2h-flabel\">Minutos en pista<small>Últimos 7 días, sin ITF</small></span><b>" + esc(m(pb?.stats?.minutes_7d)) + '</b></div>'; })() : "");
    return { head: header, games: listHtml, meets: /^<ul/.test(listHtml), stats: out && minutes + out };
  }
  function fmtDay(v) { const d = new Date(String(v || "") + (String(v || "").length === 10 ? "T00:00:00" : "")); return isNaN(d) ? String(v || "") : d.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" }); }
  document.addEventListener("click", (e) => {
    const opt = e.target.closest(".surf-seg [data-surf]");
    if (opt) {
      const box = opt.closest(".h2h-section"), k = opt.dataset.surf;
      const tipId = box.querySelector(".surf-head")?.dataset.tipId; if (tipId) surfChoice.set(tipId, k);
      box.querySelectorAll(".surf-pane").forEach((p) => { p.hidden = p.dataset.surf !== k; });
      box.querySelectorAll(".surf-seg [data-surf]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.surf === k)));
      return;
    }
  });
  // ---------- głosowanie ----------
  // Logowanie w okienku nad przyciemnioną stroną (właściciel, 28.12.2026, 11:34). Formularz jest jeden: bierzemy go ze strony /login/ przy pierwszym otwarciu.
  // Strona /login/ zostaje dla linków z e-maili, powrotu od Google i wejścia zespołu przed otwarciem. Gdy okienka nie da się wczytać, otwiera się ona.
  let loginBox = null;
  function loginDialog() {
    return loginBox ||= (async () => {
      const res = await fetch("/login/", { cache: "no-cache" }); if (!res.ok) throw Error("login_page"); const page = new DOMParser().parseFromString(await res.text(), "text/html"), form = page.querySelector(".signin-box"), css = page.querySelector('link[href*="login.css"]'), js = page.querySelector('script[src*="/login.js"]'); if (!form || !css || !js) throw Error("login_page");
      const load = (tag, set) => new Promise((ok, no) => { const el = Object.assign(document.createElement(tag), set); el.onload = ok; el.onerror = () => no(Error("login_file")); document.head.append(el); });
      await load("link", { rel: "stylesheet", href: css.getAttribute("href") });
      const box = document.createElement("dialog"); box.className = "lg-dialog"; box.id = "login-box"; box.setAttribute("aria-labelledby", "lg-title"); if (page.documentElement.hasAttribute("data-closed")) box.setAttribute("data-closed", "");
      box.append(document.adoptNode(form)); document.body.append(box); box.querySelector(".lg-x")?.addEventListener("click", () => box.close());
      // Zamyka Escape i kliknięcie w przyciemnione tło. „×” jest tylko na telefonie, bo klawiatura zasłania tło (właściciel, 29.12.2026, 13:22). Wciśnięcie myszy w polu i puszczenie obok okna go nie zamyka.
      let outside = false; box.addEventListener("pointerdown", (e) => { outside = e.target === box; }); box.addEventListener("click", (e) => { if (outside && e.target === box) box.close(); });
      await load("script", { src: js.getAttribute("src") }); if (!window.OwlLogin) throw Error("login_script"); return box;
    })();
  }
  // Jeden przycisk (właściciel, 30.12.2026): nowa osoba dostaje rejestrację, a kto już logował się w tej przeglądarce, logowanie. W oknie można przełączyć.
  const knownHere = () => { try { return Object.keys(localStorage).some((k) => k.startsWith("owltips-seen:")); } catch { return false; } };
  // Podgląd okna dla zespołu przed otwarciem (właściciel, 30.12.2026, 19:09): /login/?preview → ta strona.
  const loginPreview = new URLSearchParams(location.search).has("preview");
  if (loginPreview) window.addEventListener("load", () => setTimeout(() => openLogin("signup"), 1200));
  function openLogin(mode, back = location.pathname) {
    mode ||= knownHere() ? "login" : "signup";
    try { sessionStorage.setItem("owltips-after-login", back); } catch {}
    closeMenu(); loginDialog().then((box) => { if (state.session && !loginPreview) return; if (!box.open) box.showModal(); window.OwlLogin.show(mode); }, () => location.assign("/login/" + (mode === "signup" ? "?mode=signup" : "")));
  }
  document.addEventListener("click", (e) => { const a = e.target.closest?.('a[href^="/login/"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); openLogin(null, "/dashboard"); });
  const pending = new Set();
  async function vote(id, dir) {
    if (!state.session) { openLogin(); return; }
    if (id.includes("|")) { oddsVote(id, dir); return; }
    const t = state.tips.find((x) => x.id === id); if (!t || !t.open || pending.has(id)) return;
    const prev = { my: t.my, up: t.up, down: t.down };
    const next = t.my === dir ? null : dir;
    if (t.my) t[t.my] -= 1; if (next) t[next] += 1; t.my = next;
    pending.add(id); refreshVotes(t);
    try {
      const d = await request("/tips/" + encodeURIComponent(id) + "/vote", next ? { method: "PUT", body: { vote: next } } : { method: "DELETE" });
      t.up = Number(d.votes_up ?? t.up); t.down = Number(d.votes_down ?? t.down); t.my = d.my_vote ?? null;
      status(""); window.dispatchEvent(new Event("owltips:tips"));
    } catch (e) {
      Object.assign(t, prev);
      if (e.code === "voting_closed") { t.open = false; status("La votación de este pronóstico está cerrada porque el partido ha empezado.", true); }
      else status(e.status === 401 ? "Tu sesión ha caducado. Vuelve a iniciar sesión." : "No se ha podido guardar tu voto. Inténtalo de nuevo.", true);
    } finally { pending.delete(id); refreshVotes(t); }
  }
  // ---------- kciuki przy kursach (właściciel, 27.12.2026, 17:58): Market Edge, Value Bets, Dropping odds. Nie liczą się do rankingu głosujących ----------
  const ov = { data: {}, mine: [], at: 0, who: null, loading: false };
  const oddsVotes = (id) => { const [up = 0, down = 0, my = null] = ov.data[id] || []; return { id, up, down, my, open: true }; };
  const oddsThumbs = (t) => (t.vote ? '<div class="votes me-votes">' + voteButtons(oddsVotes(t.vote)) + '</div>' : "");
  const oddsThumb = (t, dir) => (t.vote ? '<div class="votes me-votes">' + voteButtons(oddsVotes(t.vote), dir) + '</div>' : ""); // lista: każdy kciuk w swojej kolumnie
  async function loadOddsVotes(redraw) {
    const who = state.session?.user?.id || null; if (!who || ov.loading || (ov.who === who && Date.now() - ov.at < 120000)) return;
    ov.loading = true; try { const d = await request("/odds-votes"); if (!pending.size) { ov.data = d.votes || {}; ov.mine = d.mine || []; } ov.who = who; ov.at = Date.now(); redraw(); } catch { /* zostają zera, głosowanie dalej działa */ } finally { ov.loading = false; }
  }
  async function oddsVote(id, dir) {
    if (pending.has(id)) return;
    const prev = ov.data[id], t = oddsVotes(id), next = t.my === dir ? null : dir;
    if (t.my) t[t.my] -= 1; if (next) t[next] += 1; t.my = next; const put = () => { ov.data[id] = [t.up, t.down, t.my]; };
    pending.add(id); put(); refreshVotes(t);
    try { const d = await request("/odds-votes", { method: "PUT", body: { item: id, vote: next } }); t.up = Number(d.votes_up ?? t.up); t.down = Number(d.votes_down ?? t.down); t.my = d.my_vote ?? null; put(); window.dispatchEvent(new Event("owltips:odds")); }
    catch (e) {
      if (prev) ov.data[id] = prev; else delete ov.data[id]; Object.assign(t, oddsVotes(id));
      const b = document.querySelector('.thumb[data-vote-id="' + CSS.escape(id) + '"][data-vote="' + dir + '"]');
      if (b) voteNote(b, e.status === 401 ? "Tu sesión ha caducado. Vuelve a iniciar sesión." : e.code === "voting_closed" ? "Votación cerrada, el partido ya ha empezado." : e.code === "item_not_found" ? "Esta apuesta ya no está en la lista." : "No se ha podido guardar tu voto. Inténtalo de nuevo.");
    } finally { pending.delete(id); refreshVotes(t); }
  }
  function refreshVotes(t) {
    document.querySelectorAll(t.id.includes("|") ? '.votes:has(> [data-vote-id="' + CSS.escape(t.id) + '"])' : '.card[data-id="' + CSS.escape(t.id) + '"] .votes,.votes:has(> [data-vote-id="' + CSS.escape(t.id) + '"])').forEach((box) => {
      const tmp = document.createElement("div"); tmp.innerHTML = voteButtons(t);
      if (!box.querySelector(".thumb")) { box.innerHTML = tmp.innerHTML; return; }
      // Aktualizacja w miejscu, żeby nie przerwać tańca kciuka.
      tmp.querySelectorAll(".thumb").forEach((fresh) => {
        const b = box.querySelector('.thumb[data-vote="' + fresh.dataset.vote + '"]'); if (!b) return;
        ["aria-pressed", "aria-label", "data-tip"].forEach((a) => b.setAttribute(a, fresh.getAttribute(a)));
        if (fresh.hasAttribute("aria-disabled")) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
        b.querySelector("span").textContent = fresh.querySelector("span").textContent; b.setAttribute("aria-busy", String(pending.has(t.id)));
      });
    });
    window.dispatchEvent(new CustomEvent("owltips:tip", { detail: "refresh" })); // otwarty dymek pokazuje nową liczbę
  }
  // Krótki dymek przy przycisku (działa też w szczegółach typu, gdzie nie ma paska statusu).
  function voteNote(b, text) {
    document.querySelectorAll(".vote-note").forEach((n) => n.remove()); window.dispatchEvent(new CustomEvent("owltips:tip", { detail: "hide" })); // komunikat zamiast dymka z liczbą głosów
    const n = document.createElement("span"); n.className = "vote-note"; n.setAttribute("role", "status"); n.textContent = text;
    b.parentElement.style.position = "relative"; b.parentElement.appendChild(n);
    setTimeout(() => n.remove(), 2600);
  }
  function dance(b) {
    b.classList.remove("dance"); void b.offsetWidth; b.classList.add("dance");
    b.querySelector("svg").addEventListener("animationend", () => b.classList.remove("dance"), { once: true });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".vote[data-vote]"); if (!b) return;
    // Głos zapisuje się tylko przed startem meczu (po starcie: komunikat).
    e.preventDefault(); e.stopPropagation();
    if (b.getAttribute("aria-disabled") === "true") { voteNote(b, "Votación cerrada, el partido ya ha empezado."); return; }
    if (!state.session) { voteNote(b, "Inicia sesión para votar."); }
    dance(b); vote(b.dataset.voteId, b.dataset.vote);
  }, true);

  // ---------- rankingi i tabele (24.12.2026) ----------
  // Dane: gotowe pliki liczone raz dziennie (standings/build.py w repo predyktor), GET /standings?id=.
  const TB_MENU = [["football", [["ekstraklasa", "Ekstraklasa", "pl"], ["premier-league", "Premier League", "gb-eng"], ["laliga", "LaLiga", "es"], ["serie-a", "Serie A", "it"], ["bundesliga", "Bundesliga", "de"], ["ligue-1", "Ligue 1", "fr"],
      ["championship", "Championship", "gb-eng"], ["eredivisie", "Eredivisie", "nl"], ["liga-portugal", "Liga Portugal", "pt"], ["jupiler", "Jupiler Pro League", "be"], ["super-lig", "Süper Lig", "tr"], ["super-league", "Super League", "gr"], ["premiership", "Premiership", "gb-sct"], ["mls", "MLS", "us"]]],
    ["tennis", [["tennis", "Tenis"]]], ["basketball", [["nba", "NBA", "us"], ["euroleague", "Euroliga", "eu"]]], ["hockey", [["nhl", "NHL", "us"]]], ["f1", [["f1", "Fórmula 1"]]], ["nfl", [["nfl", "NFL", "us"]]], ["cs2", [["cs2", "Ranking CS2"]]]];
  const TB_IDS = TB_MENU.flatMap(([, l]) => l.map((x) => x[0])), tb = { id: null, data: {}, at: {}, q: "", all: false, open: new Set() };
  const tbFlag = (iso) => iso ? '<span class="fi fi-' + iso + '" aria-hidden="true"></span>' : "";
  const REGION = (() => { try { return new Intl.DisplayNames("es", { type: "region" }); } catch { return null; } })();
  const tbCountry = (cc) => { let name = ""; try { name = cc && REGION ? REGION.of(cc.toUpperCase()) : ""; } catch {} return flag(cc, name).replace("<span ", '<span title="' + esc(name || "País desconocido") + '" '); };
  const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + String(Math.abs(v)).replace(".", ",");
  const RES = { w: ["V", "victoria"], d: ["E", "empate"], l: ["D", "derrota"], o: ["DP", "derrota en la prórroga o en los penaltis"] };
  // Forma: r.form to litery wyników, r.m opisy meczów (wynik i przeciwnik, standings/form.py) pokazywane w dymku.
  // Mecz rozstrzygnięty po remisie (dogrywka, karne; r.x) to nadal Z albo P, tylko z żółtym rogiem.
  // Najnowszy mecz z lewej, w dymku pod wynikiem data meczu; „*” w r.dt to początek turnieju, bo dnia starszych meczów tenisa nie znamy (właściciel, 29.12.2026, 19:40).
  const tbDay = (v) => { if (!v) return ""; const d = new Date(v.replace("*", "") + "T12:00:00Z").toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }); return v[0] === "*" ? "Torneo desde el {d}".replace("{d}", d) : d; };
  const tbForm = (r) => r.form ? '<span class="tb-form">' + [...r.form].map((c, i) => { const [ch, name] = RES[c === "o" ? "l" : c], ot = c === "o" || r.x?.[i] === "1", day = tbDay(r.dt?.[i]);
    return '<i class="' + (c === "o" ? "l" : c) + (ot ? " ot" : "") + '"' + (r.m?.[i] ? ' role="img" aria-label="' + name + (ot ? " en la prórroga o en los penaltis" : "") + ": " + esc(r.m[i]) + (day ? ", " + esc(day) : "") + '" data-tip="' + esc(r.m[i]) + (day ? "\n" + esc(day) : "") + '"' : "") + '>' + ch + '</i>'; }).reverse().join("") + '</span>' : "—";
  const FORM = ["Forma", "Últimos 5 partidos, el más reciente a la izquierda", tbForm], FORM_OT = ["Forma", FORM[1] + ". Esquina amarilla: tras el empate se decidió en la prórroga o en los penaltis", tbForm];
  // Przesunięcie stoi po lewej stronie miejsca: w ligach względem tabeli sprzed ostatniego meczu drużyny, w tenisie i CS2 względem poprzedniego notowania.
  const tbMove = (r) => {
    if (!r.prev || r.prev === r.pos) return '<span class="tb-mv"></span>';
    const up = r.prev > r.pos, n = Math.abs(r.prev - r.pos);
    return '<span class="tb-mv ' + (up ? "up" : "down") + '" role="img" aria-label="' + (up ? "Sube " : "Baja ") + n + '">' + (up ? "▲" : "▼") + n + '</span>';
  };
  // Tarcza w barwach drużyny: nasz prosty znak, nie herb klubu. Kolory: standings/colors.py w repo predyktor.
  const TB_ART = { s: '<path d="M4.4 0h3.2v24H4.4zM12.4 0h3.2v24h-3.2z"/>', h: '<path d="M0 4.6h20v3.6H0zM0 12h20v3.6H0z"/>', v: '<path d="M10 0h10v24H10z"/>', d: '<path d="M0 15L20 1v6L0 21z"/>', p: '<path d="M0 0h20v6.4H0z"/>' };
  // Kolumny: [skrót, pełna nazwa, wartość, klasa]. „x” znika na telefonie.
  const dec2 = (v) => (v == null ? "—" : Number(v).toFixed(2).replace(".", ",")), share100 = (v) => (v == null ? "—" : Math.round(v) + "%");
  const TB_COLS = {
    tennis: [["Edad", "Edad en años", (r) => r.age || "—", "x"], ["Puntos", "Puntos del ranking", (r) => '<b>' + r.pts.toLocaleString("es-ES") + '</b>'], FORM],
    cs2: [["Puntos", "Puntos", (r) => '<b>' + r.pts.toLocaleString("es-ES") + '</b>'], FORM],
    football: [["PJ", "Partidos", (r) => r.p], ["V", "Victorias", (r) => r.w], ["E", "Empates", (r) => r.d], ["D", "Derrotas", (r) => r.l], ["Goles", "Goles a favor y en contra", (r) => r.gf + ":" + r.ga, "x"],
      // Średnie i odsetki z meczów tego sezonu (właściciel, 27.12.2026, 18:29). Ekstraklasa i MLS nie mają xG w źródle, więc tych dwóch kolumn tam nie ma.
      ["xG", "Goles esperados por partido", (r) => dec2(r.xg), "more", "xg"], ["xGA", "Goles esperados en contra por partido", (r) => dec2(r.xga), "more", "xga"], ["+2,5", "Partidos con más de 2,5 goles", (r) => share100(r.o25), "more", "o25"], ["BTTS", "Partidos en los que marcaron ambos equipos", (r) => share100(r.btts), "more", "btts"],
      [...FORM_OT, "x"], ["Pts", "Puntos", (r) => '<b>' + r.pts + '</b>']],
    nba: [["PJ", "Partidos", (r) => r.p, "x tb-m"], ["V", "Victorias sin prórroga", (r) => '<b>' + (r.w - (r.otw || 0)) + '</b>'], ["VP", "Victorias en la prórroga", (r) => r.otw ?? "—"], ["D", "Derrotas sin prórroga", (r) => r.l - (r.otl || 0)], ["DP", "Derrotas en la prórroga", (r) => r.otl ?? "—"],
      ["Local", "Balance en casa", (r) => r.home ?? "—", "x wide"], ["Visit.", "Balance a domicilio", (r) => r.away ?? "—", "x wide"], ["+/−", "Diferencia media de puntos por partido", (r) => signed(r.diff), "x"], [...FORM_OT, "x"]],
    // NHL: Z i P to mecze rozstrzygnięte w 60 minut, ZD i PD po dogrywce lub karnych; razem dają M.
    nhl: [["PJ", "Partidos", (r) => r.p, "x tb-m"], ["V", "Victorias en 60 minutos", (r) => r.w - (r.otw || 0)], ["VP", "Victorias en la prórroga o en los penaltis (2 puntos)", (r) => r.otw ?? "—"], ["D", "Derrotas en 60 minutos", (r) => r.l], ["DP", "Derrotas en la prórroga o en los penaltis (1 punto)", (r) => r.otl], ["Goles", "Goles a favor y en contra", (r) => r.gf + ":" + r.ga, "x wide"],
      [...FORM_OT, "x"], ["Pts", "Puntos", (r) => '<b>' + r.pts + '</b>']],
    // NFL i Formuła 1 (właściciel, 29.12.2026, 19:05): standings/nfl.py i standings/f1.py. NFL w kolejności rozstawienia do play-off, więc zwycięzcy dywizji stoją na miejscach 1–4.
    nfl: [["PJ", "Partidos", (r) => r.p, "x tb-m"], ["V", "Victorias", (r) => '<b>' + r.w + '</b>'], ["E", "Partidos empatados", (r) => r.d], ["D", "Derrotas", (r) => r.l], ["Div.", "División", (r) => esc(r.div), "tb-div"], ["Puntos", "Puntos a favor y en contra", (r) => r.gf + ":" + r.ga, "x wide"],
      ["Local", "Balance en casa", (r) => r.home, "x wide"], ["Visit.", "Balance a domicilio", (r) => r.away, "x wide"], ["+/−", "Diferencia media de puntos por partido", (r) => signed(r.diff), "x tb-diff"], [...FORM_OT, "x"]],
    f1: [["Equipo", "Equipo", (r) => esc(r.car), "tb-car", "car"], ["V", "Victorias", (r) => r.w], ["Podios", "Puestos en el podio", (r) => r.pod], ["Pts", "Puntos", (r) => '<b>' + r.pts + '</b>']],
  };
  // MLS: dwie konferencje obok siebie, więc punkty stoją zaraz po meczach, a kolumn +2,5 i BTTS nie ma (30.12.2026).
  const TB_TWO = ((c) => [c[0], c[c.length - 1], ...c.slice(1, -1).filter((x) => x[3] !== "more")])(TB_COLS.football);
  TB_COLS.euroleague = TB_COLS.nba; // Euroliga (29.12.2026, 22:16): te same kolumny, jedna tabela
  // Wyśrodkowane przyciski, po jednym na dyscyplinę (właściciel, 27.12.2026, 15:39). Lista rozwija się tam, gdzie jest więcej niż jedna tabela.
  const tbDisc = (d) => d === "cs2" ? "Counter-Strike" : d === "nfl" ? "NFL" : d === "f1" ? "Fórmula 1" : esc(DISC.find((x) => x.id === d)?.name || ""); // sama nazwa, bez ikony (właściciel, 29.12.2026, 11:46)
  const tbClose = (but) => document.querySelectorAll("#tb-menu [data-tb-disc][aria-expanded=true]").forEach((b) => { if (b === but) return; b.setAttribute("aria-expanded", "false"); b.nextElementSibling.hidden = true; });
  function tbMenu() {
    const box = $("#tb-menu"), mine = TB_MENU.find(([, l]) => l.some((x) => x[0] === tb.id))[0];
    if (!box.innerHTML) box.innerHTML = "<label class=\"search tb-search\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" aria-hidden=\"true\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M20 20l-3.5-3.5\"/></svg><input id=\"tb-q\" type=\"search\" autocomplete=\"off\" placeholder=\"Buscar…\" aria-label=\"Buscar en el ranking\"></label><div class=\"tb-scroll\">" + TB_MENU.map(([d, l]) => '<div class="tb-item">' + (l.length < 2 ? '<a class="tb-btn" href="/rankings/' + l[0][0] + '" data-tb-disc="' + d + '">' + tbDisc(d) + '</a>'
      : '<button type="button" class="tb-btn" data-tb-disc="' + d + '" aria-expanded="false" aria-controls="tb-sub-' + d + '">' + tbDisc(d) + '</button><ul class="tb-list' + (l.length > 7 ? " tb-two" : "") + '" tabindex="-1" id="tb-sub-' + d + '" hidden>' + l.map((x) => '<li><a href="/rankings/' + x[0] + '" data-tb="' + x[0] + '">' + tbFlag(x[2]) + esc(x[1]) + '</a></li>').join("") + '</ul>') + '</div>').join("") + '</div>';
    box.querySelectorAll("[data-tb-disc]").forEach((b) => b.classList.toggle("on", b.dataset.tbDisc === mine));
    box.querySelectorAll("a").forEach((a) => { if (a.getAttribute("href") === "/rankings/" + tb.id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    if (mobileNav.matches) { const row = box.querySelector(".tb-scroll"), on = row.querySelector(".on"); row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; }
  }
  // Miejsca premiowane (etap 9): r.zone liczy standings/build.py, w piłce z definicji tabel w Wikipedii, w NBA i NHL z zasad ligi. Numery miejsc w legendzie, żeby kolor nie był jedyną informacją.
  const TB_ZONES = { cl: "Champions League", clq: "Clasificación para la Champions League", el: "Europa League", elq: "Clasificación para la Europa League", ecl: "Conference League", eclq: "Clasificación para la Conference League", euro: "Play-off por plaza europea", title: "Grupo por el título", up: "Ascenso", up_po: "Play-off de ascenso",
    po: "Play-off", playin: "Play-in", wild: "Wild card", down_gr: "Grupo por la permanencia", down_po: "Play-off por la permanencia", down: "Descenso" };
  const tbRanges = (l) => l.reduce((a, n) => { const e = a[a.length - 1]; if (e && e[1] === n - 1) e[1] = n; else a.push([n, n]); return a; }, []).map(([a, b]) => a === b ? a : a + "–" + b).join(", ");
  const tbLegend = (rows) => { const got = Object.keys(TB_ZONES).map((k) => [k, rows.filter((r) => r.zone === k).map((r) => r.pos)]).filter(([, l]) => l.length).sort((a, b) => a[1][0] - b[1][0]);
    return got.length ? "<ul class=\"tb-legend\" aria-label=\"Significado de los puestos\">" + got.map(([k, l]) => '<li><i class="tz-' + k + '" aria-hidden="true"></i><b>' + tbRanges(l) + '</b><span>' + TB_ZONES[k] + '</span></li>').join("") + '</ul>' : ""; };
  function tbRows(only) {
    const d = tb.data[tb.id], cols = (d.kind === "football" && d.tables.length > 1 ? TB_TWO : TB_COLS[d.kind]).filter((c) => (c[0] !== "Forma" || d.tables.some((t) => t.rows.some((r) => r.form))) && (!c[4] || (only ? [only] : d.tables).some((t) => t.rows.some((r) => r[c[4]] != null)))), long = d.kind === "tennis" || d.kind === "cs2", who = d.kind === "tennis" ? "Jugador" : d.kind === "f1" ? (only?.title === "Kierowcy" ? "Piloto" : "Constructor") : "Equipo", step = 100;
    const q = fold(tb.q).trim(), us = /^(nba|nhl|nfl)$/.test(d.kind); // NBA, NHL i NFL: samo miasto, pełna nazwa w dymku (właściciel, 29.12.2026, 11:36)
    return (only ? [only] : d.tables).map((t) => {
      const found = q ? t.rows.filter((r) => q.split(/\s+/).every((w) => fold(r.name || r.team).includes(w) || fold(r.roster).includes(w))) : t.rows, rows = long && !tb.all && !q ? found.slice(0, step) : found;
      if (!rows.length) return "<div class=\"placeholder\">No existe esa entrada en este ranking.</div>";
      return "<div class=\"tb-w\"><button type=\"button\" class=\"tb-ar l\" aria-label=\"Columnas anteriores\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M15 6l-6 6 6 6\"/></svg></button><button type=\"button\" class=\"tb-ar r\" aria-label=\"Columnas siguientes\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M9 6l6 6-6 6\"/></svg></button><div class=\"tb-x\"><table class=\"tb tb-" + (d.kind === "nfl" ? "nba tb-nfl" : d.kind === "euroleague" ? "nba" : d.kind) + "\"><thead><tr><th scope=\"col\"><abbr title=\"Posición\">#</abbr></th>" + '<th scope="col" class="tb-name">' + who + '</th>'
        + cols.map((c) => '<th scope="col" class="' + (c[3] || "") + '"><abbr title="' + esc(c[1]) + '">' + esc(c[0]) + '</abbr></th>').join("") + '</tr></thead><tbody>'
        + rows.map((r) => { const hit = !!q && !!r.roster && !q.split(/\s+/).every((w) => fold(r.team).includes(w)), on = !!r.roster && (hit || tb.open.has(r.team)); return '<tr' + (r.roster ? ' class="tb-team' + (on ? " on" : "") + '" data-tb-team="' + esc(r.team) + '"' : "") + '><td' + (TB_ZONES[r.zone] ? ' class="tz tz-' + r.zone + '"' : "") + '><span class="tb-pos">' + tbMove(r) + '<span>' + r.pos + '</span></span></td>' + '<th scope="row"><span class="tb-who">' + (d.kind === "tennis" ? flag(r.cc, r.name) : d.kind === "cs2" || d.kind === "f1" ? tbCountry(r.cc) : hasLogos(d.kind) ? teamLogo(d.kind, r.team, "lg-m") : "") + '<span class="nick">' + (r.roster ? '<button type="button" aria-expanded="' + on + '">' + esc(r.team) + '</button>' : us ? '<span data-tip="' + esc(r.team) + '">' + esc(shortName(d.kind, r.team)) + '</span>' : esc(r.name || r.team)) + '</span>'
          + (r.adj ? "<span class=\"tb-adj\" title=\"Puntos restados o sumados por decisión de la liga\">" + signed(r.adj) + ' pkt</span>' : "") + '</span></th>' + cols.map((c) => '<td class="' + (c[3] || "") + '">' + c[2](r) + '</td>').join("") + '</tr>' + (r.roster ? '<tr class="tb-roster"' + (on ? "" : " hidden") + '><td></td><td colspan="' + (cols.length + 1) + '">' + esc(r.roster) + '</td></tr>' : ""); }).join("")
        + '</tbody></table></div></div>' + tbLegend(t.rows) + (rows.length < found.length ? "<button type=\"button\" class=\"pill tb-more\" data-tb-more>Mostrar todo (" + found.length + ')</button>' : "");
    }).join("");
  }
  // Mysz nad tytułem kolumny podświetla całą kolumnę, tym samym kolorem co wiersz (właściciel, 29.12.2026, 10:15).
  { let on = []; const light = (th) => { on.forEach((c) => c.classList.remove("tb-col")); on = th ? [...th.closest("table").rows].filter((r) => !r.classList.contains("tb-roster")).map((r) => r.cells[th.cellIndex]).filter(Boolean) : []; on.forEach((c) => c.classList.add("tb-col")); };
    const box = $("#tb-main"); box?.addEventListener("pointerover", (e) => { const th = e.pointerType === "mouse" ? e.target.closest(".tb thead th") : null; if (th !== (on[0] || null)) light(th); }); box?.addEventListener("pointerleave", () => light(null)); }
  // Wyszukiwarka stoi przed przyciskami dyscyplin i filtruje otwarty ranking, także obie tabele naraz; sezon z prawej (właściciel, 29.12.2026, 11:21). Tenis i CS2 grają w roku kalendarzowym.
  // Układ (15:27): NBA i NHL to dwie konferencje obok siebie (z lewej Zachodnia), ATP i WTA też obok siebie, CS2 i ligi piłkarskie jedna kolumna tej samej szerokości na środku.
  const tbPanel = (head, body, season) => '<article class="panel tb-panel"><header class="tb-head"><h2>' + head + '</h2>' + (season ? '<span class="tb-season">' + esc(season) + '</span>' : "") + '</header>' + body + '</article>';
  function drawTable() {
    const box = $("#tb-main"), d = tb.data[tb.id]; if (!box || !d) return;
    const long = (v, year) => new Date(v + "T12:00:00Z").toLocaleDateString("es-ES", { day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" }), played = d.last && d.last !== d.as_of ? long(d.last) : "";
    const date = (t) => "<p class=\"tb-date\">Datos del " + esc(long(t?.as_of || d.as_of, true)) + (played ? '. ' + "Último partido: {d}".replace("{d}", esc(played)) : "") + '</p>', season = d.season || d.as_of.slice(0, 4), entry = TB_MENU.flatMap(([, l]) => l).find((x) => x[0] === tb.id), icon = tbFlag(d.flag || entry[2]);
    const two = d.tables.length === 2 && d.tables.every((t) => t.title), at = [...box.querySelectorAll(".tb-x")].map((x) => x.scrollLeft);
    box.classList.toggle("tb-one", !two); box.classList.toggle("tb-foot", !two && /^(football|euroleague)$/.test(d.kind));
    box.innerHTML = two ? [...d.tables].sort((a, b) => (b.title === "Konferencja Zachodnia") - (a.title === "Konferencja Zachodnia")).map((t) => tbPanel(icon + esc(srv(t.title)), tbRows(t) + date(t), season)).join("")
      : tbPanel(icon + esc(entry[3] || entry[1]), tbRows() + date(), season);
    box.querySelectorAll(".tb-x").forEach((x, i) => { x.scrollLeft = at[i] || 0; tbWatch?.observe(x); tbEdges(x); });
  }
  // Kolumny, które się nie mieszczą, przesuwa się strzałkami w wierszu tytułów, myszą albo gładzikiem, a na telefonie palcem (właściciel, 29.12.2026, 19:25).
  function tbEdges(x) {
    const max = x.scrollWidth - x.clientWidth, box = x.parentElement, over = max > 2; box.classList.toggle("can-l", over && x.scrollLeft > 2); box.classList.toggle("can-r", over && x.scrollLeft < max - 2); box.style.setProperty("--th", (x.querySelector("thead")?.offsetHeight || 30) + "px");
    if (over) { x.tabIndex = 0; x.setAttribute("role", "region"); x.setAttribute("aria-label", "Clasificaciones"); } else { x.removeAttribute("tabindex"); x.removeAttribute("role"); x.removeAttribute("aria-label"); }
  }
  const tbWatch = "ResizeObserver" in window ? new ResizeObserver((l) => l.forEach((e) => e.target.isConnected && tbEdges(e.target))) : null;
  { const box = $("#tb-main"); let drag = null;
    box?.addEventListener("scroll", (e) => { if (e.target.classList?.contains("tb-x")) tbEdges(e.target); }, { capture: true, passive: true });
    box?.addEventListener("click", (e) => { const b = e.target.closest(".tb-ar"); if (b) { const x = b.parentElement.querySelector(".tb-x"); x.scrollBy({ left: (b.classList.contains("l") ? -1 : 1) * Math.max(120, x.clientWidth * .4), behavior: reducedMotion() ? "auto" : "smooth" }); } });
    box?.addEventListener("pointerdown", (e) => { const x = e.pointerType === "mouse" && e.button === 0 && e.target.closest(".tb-x"); drag = x && x.scrollWidth > x.clientWidth + 2 ? { x, from: e.clientX, left: x.scrollLeft, on: false } : null; });
    addEventListener("pointermove", (e) => { if (!drag) return; const by = e.clientX - drag.from; if (!drag.on && Math.abs(by) > 5) { drag.on = true; drag.x.classList.add("drag"); getSelection()?.removeAllRanges(); } if (drag.on) drag.x.scrollLeft = drag.left - by; });
    addEventListener("pointerup", () => { if (drag?.on) { const x = drag.x; x.classList.remove("drag"); addEventListener("click", (e) => { if (x.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }, { capture: true, once: true }); } drag = null; }); }
  /** Tenis to dwa rankingi obok siebie, ATP i WTA; Race usunięty (właściciel, 29.12.2026, 19:25). */
  const TB_TOURS = ["atp", "wta"];
  const getTable = async (id) => { if (id !== "tennis") return request("/standings?id=" + id); const all = await Promise.all(TB_TOURS.map((x) => request("/standings?id=" + x)));
    return { ...all[0], id, generated_at: all.map((d) => d.generated_at).join(), tables: all.map((d, i) => ({ title: TB_TOURS[i].toUpperCase(), as_of: d.as_of, rows: d.tables[0].rows })) }; };
  async function loadTable(id) {
    let last = null; try { last = localStorage.getItem("owltips-table"); } catch {}
    const next = [id, last].map((x) => (/^(atp|wta)$/.test(x) ? "tennis" : x)).find((x) => TB_IDS.includes(x)) || "tennis"; if (next !== tb.id) { tb.q = ""; tb.all = false; if ($("#tb-q")) $("#tb-q").value = ""; }
    tb.id = next; try { localStorage.setItem("owltips-table", next); } catch {}
    tbMenu(); const box = $("#tb-main");
    if (tb.data[next]) { if (box.dataset.id !== next) { box.dataset.id = next; drawTable(); } if (Date.now() - tb.at[next] < 600000) return; }
    else { box.dataset.id = ""; box.classList.add("tb-one"); box.classList.toggle("tb-foot", TB_MENU.find(([k]) => k === "football")?.[1].some((x) => x[0] === tb.id)); box.innerHTML = '<article class="panel tb-panel">' + loadingBox('<ol class="tile-list">' + SKEL.rows(10) + '</ol>', "Cargando clasificación…") + '</article>'; }
    try { const d = await getTable(next), fresh = d.generated_at !== tb.data[next]?.generated_at; tb.data[next] = d; tb.at[next] = Date.now(); if (tb.id === next && (fresh || box.dataset.id !== next)) { box.dataset.id = next; drawTable(); } }
    catch { if (tb.id === next && !tb.data[next]) box.innerHTML = failed("No se ha podido cargar la tabla.", "table"); }
  }
  document.addEventListener("click", (e) => {
    // Klik w pasek przewijania albo w pusty brzeg listy jej nie zamyka (tabindex listy zatrzymuje w niej fokus).
    if (e.target.closest(".tb-list") && !e.target.closest("a")) return;
    const b = e.target.closest("#tb-menu button[data-tb-disc]"); tbClose(b);
    if (b) { const on = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", String(on)); b.nextElementSibling.hidden = !on; }
  });
  $("#tb-menu")?.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; const b = $("#tb-menu [aria-expanded=true]"); if (b) { tbClose(); b.focus(); } });
  $("#tb-menu")?.addEventListener("focusout", (e) => { if (e.relatedTarget && !e.target.closest(".tb-item")?.contains(e.relatedTarget)) tbClose(); });
  $("#tb-menu")?.addEventListener("input", (e) => { if (e.target.id !== "tb-q") return; tb.q = e.target.value; drawTable(); });
  $("#tb-main")?.addEventListener("click", (e) => {
    // Counter-Strike: skład pod nazwą drużyny po kliknięciu wiersza.
    const row = e.target.closest("[data-tb-team]");
    if (row) { const on = row.classList.toggle("on"); row.nextElementSibling.hidden = !on; row.querySelector("button").setAttribute("aria-expanded", String(on)); tb.open[on ? "add" : "delete"](row.dataset.tbTeam); return; }
    if (e.target.closest("[data-tb-more]")) { tb.all = true; drawTable(); } });

  // ---------- awatary na czacie ----------
  const AVA = ["#2563eb", "#16a34a", "#d97706", "#7c3aed", "#db2777", "#0891b2"];
  // Awatar leży na literze: gdy obraz się nie wczyta, zostaje litera (nasłuch "error" niżej).
  const avaUrl = (file) => /^[0-9a-f]{32}\.(webp|jpg)$/.test(String(file || "")) ? USER_API + "/avatar/" + file : "";
  const avaImg = (file) => { const u = avaUrl(file); return u ? '<img src="' + u + '" alt="" width="150" height="150" loading="lazy" decoding="async">' : ""; };
  document.addEventListener("error", (e) => { if (e.target.matches?.(".ava img")) e.target.remove(); }, true);

  // Czego model nie wie (30.12.2026: NFL, Counter-Strike, Formuła 1).
  const PRED_LIMITS = { nfl: "Tenemos en cuenta al quarterback, pero no otras lesiones.", cs2: "Sin información sobre cambios de plantilla.", f1: "Sin resultados de entrenamientos ni clasificación.", player: "Sin información sobre lesiones ni cambios de rol del jugador." };
  let tipTab = null; // otwarta karta w oknie typu; nowe okno zaczyna od pierwszej
  function openDetail(id) {
    const t = state.tips.find((x) => x.id === id);
    // Pod okienkiem zostaje sekcja, z której ktoś przyszedł; po wejściu z linku lista typów.
    if (!currentView) showView("tips");
    if (!t) { if (state.loaded) { R.replace("tips"); route(); if (!state.failed && isVip()) status("Este pronóstico ya no está en la lista."); } else { $("#detail-view").innerHTML = loadingBox(SKEL.cards(3), "Cargando pronósticos…"); tipBox(true); } return; }
    if (detail?.id !== t.id) tipTab = null; detail = t; chartBook = t.mo?.books?.[0]?.provider || null;
    const p = modelProbs(t), tennis = t.discipline === "tennis";
    // Pomarańczowy = wyższe prawdopodobieństwo (dłuższy pasek), niebieski = niższe.
    const probRow = (name, c, v, hi, color) => '<div class="prob-row' + (hi ? " hi" : "") + '"><b title="' + esc(name) + '">' + esc((() => { const ch = Array.from(String(name || "")); return ch.length > 25 ? ch.slice(0, 25).join("") + "..." : ch.join(""); })()) + '</b><strong>' + pct(v) + '</strong><div class="bar"><i style="width:' + (v * 100).toFixed(1) + '%"></i></div></div>';
    // Piłka (27.12.2026, 14:20): szanse z naszego modelu dla rynku tego typu; serwer daje je razem z typem. Remis tylko dopełnia do 100%, nigdy nie jest typem.
    const me = !tennis && Array.isArray(t.snap.model_event?.rows) && (t.snap.model_event.rows.length || t.snap.model_event.expected) ? t.snap.model_event : null, topP = me && Math.max(0, ...me.rows.map((x) => x.p));
    const outcome = (k) => ({ home: t.a, away: t.b, draw: "Empate", yes: "Sí", no: "No", over: "Más de " + fmtLine(me.line), under: "Menos de " + fmtLine(me.line) })[k] || k;
    // NBA i NHL (14:29): sucha predykcja, bez wiedzy o kontuzjach i bramkarzach. Przy sumie i handicapie model podaje liczbę, nie szansę.
    const exp = me?.expected, expected = !exp ? "" : '<div class="pred-num"><span>' + (exp.kind === "total" ? (exp.unit === "goals" ? "Total de goles previsto" : "Total de puntos previsto") : exp.unit === "goals" ? "Diferencia de goles prevista" : "Diferencia de puntos prevista") + '</span><strong>'
      + (exp.kind === "total" ? num1(exp.value) : esc(exp.side === "away" ? t.b : t.a) + " +" + num1(exp.value)) + '</strong>' + (exp.kind === "total" && me.line != null ? "<small>Línea de la apuesta: " + fmtLine(me.line) + '</small>' : "") + '</div>';
    const eventPred = me ? '<div class="pred-block">' + (me.rows.length ? '<div class="prob">' + me.rows.map((x) => probRow(outcome(x.key), null, x.p, x.p === topP)).join("") + '</div>' : "") + expected + (PRED_LIMITS[me.limits] || me.dry ? '<p class="pred-note">' + (PRED_LIMITS[me.limits] || "Sin información sobre lesiones ni alineaciones.") + '</p>' : "") + '</div>' : "";
    // Właściciel, 27.12.2026, 13:15: bez kafelka z porównaniem kursów. Koszykówka ma układ z tenisa: statystyki, kupon i forma albo pokrycie linii.
    const ns = /^(match|player|race)$/.test(t.snap.statistics?.kind || "") && Array.isArray(t.snap.statistics.rows) ? t.snap.statistics : null;
    const teamGames = (x) => ({ name: /^(nba|nhl|nfl)$/.test(ns.sport) ? x.code : x.name, full: x.name, games: x.games.map((g) => ({ ...g, at: ns.sport !== "cs2", opp: (ns.sport === "cs2" ? "" : g.home ? "vs. " : "@ ") + (/^(nhl|nfl)$/.test(ns.sport) ? nameParts(g.opp)[2] : g.opp) })) });
    const v = $("#detail-view");
    // Małe okno z kartami (właściciel, 29.12.2026, 8:40): u góry zawsze para, pod nią H2H, Statystyki, Forma, Analiza z predykcją. Bez kuponu.
    const part = tennis ? h2hHtml(t) : ns ? (ns.kind === "race" ? raceStats(ns, t.a) : ns.kind === "player" ? nbaPlayer(ns) : teamMatch(ns)) : t.raw.sport === "f1" ? { head: '<div class="h2h-head is-race">' + raceName(t.a) + '</div>', games: null, stats: "" } : { head: '<div class="h2h-head">' + teamCol(t.raw.sport, t.a) + '<strong class="h2h-res">vs.</strong>' + teamCol(t.raw.sport, t.b, t.a) + '</div>', games: null, stats: "" };
    const form = tennis ? tennisForm(t) : !ns ? "" : ns.kind === "race" ? raceForm(ns) : ns.kind === "player" ? coverTile(ns) : formTile([teamGames(ns.a), teamGames(ns.b)]);
    const words = t.raw.analysis || t.raw.analysis_text, pred = tennis ? (p ? '<div class="pred-block"><div class="prob">' + probRow(t.a, t.ca, p.a, p.a >= p.b, COLORS[0]) + probRow(t.b, t.cb, p.b, p.b > p.a, COLORS[1]) + '</div></div>' : "") : eventPred;
    const meets = tennis ? part.meets : !!part.games;
    const cards = [["h2h", "H2H", part.games == null ? "" : part.games || noGames], ["stats", "Estadísticas", part.stats], ["form", "Forma", form], ["analysis", "Análisis", '<div class="prediction-section detail-analysis">' + (words ? '<p class="ai">' + esc(words) + '</p>' : "<div class=\"placeholder\">El análisis llegará próximamente.</div>") + pred + '</div>']].filter((x) => x[2]);
    // Gdy pary nie ma w historii, otwiera się pierwsza karta z danymi, a nie pusta H2H.
    if (!cards.some(([k]) => k === tipTab)) tipTab = (cards.find(([k]) => k !== "h2h" || meets) || cards[0])[0];
    v.innerHTML = '<div class="tip-top"><h2 class="sr-only">' + esc(versus(t.a, t.b, " – ")) + '</h2><p class="disc">' + tipDate(t) + tipPlace(t) + '</p>' + tipNo(t) + part.head + '</div>'
      + "<div class=\"tip-tabs\" role=\"tablist\" aria-label=\"Detalles del pronóstico\">" + cards.map(([k, name]) => '<button type="button" role="tab" id="tt-' + k + '" data-tip-tab="' + k + '" aria-controls="tp-' + k + '" aria-selected="' + (k === tipTab) + '"' + (k === tipTab ? "" : ' tabindex="-1"') + '>' + name + '</button>').join("") + '</div>'
      + cards.map(([k, , html]) => '<div class="tip-pane h2h-section" role="tabpanel" id="tp-' + k + '" aria-labelledby="tt-' + k + '" tabindex="0"' + (k === tipTab ? "" : " hidden") + '>' + html + '</div>').join("");
    tipBox(true);
    // Wykres kursów usunięty ze szczegółów typu (21.12.2026); drawChart zostaje nieużywany, gdyby wrócił.
    chartObserver?.disconnect();
  }
  function drawChart() {
    const svg = $("#chart"); if (!detail || !svg) return;
    const books = detail.mo?.books || [];
    const b = books.find((x) => x.provider === chartBook) || books[0]; if (!b) return;
    $("#dd-btn").innerHTML = '<img class="logo" width="28" height="28" src="' + LOGO(b.provider) + '" alt="">' + esc(BOOK[b.provider] || b.provider) + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>';
    document.querySelectorAll("#dd-list [data-book]").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.book === b.provider)));
    const m = String(detail.mo.market || "");
    const line = fmtLine(detail.mo.line);
    const labels = /WINNER/.test(m) ? [detail.a, detail.b] : ["Más de " + line, "Menos de " + line];
    const pts = (b.history || []).map((h) => { const ia = 1 / h.a, ib = 1 / h.b; return { at: Date.parse(h.at), v: ia / (ia + ib) }; }).filter((p) => Number.isFinite(p.at) && Number.isFinite(p.v));
    if (!pts.length) { svg.innerHTML = ""; return; }
    if (pts.length === 1) pts.push({ at: pts[0].at + 3600e3, v: pts[0].v });
    const series = [pts, pts.map((p) => ({ at: p.at, v: 1 - p.v }))];
    $("#legend").innerHTML = labels.map((l, i) => '<span><i style="background:' + COLORS[i] + '"></i>' + esc(l) + '</span>').join("");
    const W = svg.clientWidth || 600, H = svg.clientHeight || 260, L = 8, R = 38, T = 10, B = 24;
    const t0 = pts[0].at, t1 = pts[pts.length - 1].at;
    const x = (t) => L + (W - L - R) * (t - t0) / Math.max(1, t1 - t0), y = (v) => T + (H - T - B) * (1 - v);
    let g = "";
    for (const v of [0, .2, .4, .6, .8, 1]) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line2)"/><text x="' + (W - R + 6) + '" y="' + (y(v) + 4) + '">' + Math.round(v * 100) + '%</text>';
    // Oś X: same pełne godziny (w wybranej strefie), np. 18 19 20 21; krok rośnie przy dłuższym zakresie.
    const hf = new Intl.DateTimeFormat("es-ES", { timeZone: zone(), hour: "numeric", hourCycle: "h23" });
    const span = (t1 - t0) / 3600e3, maxTicks = Math.max(2, Math.floor((W - L - R) / 44));
    const step = [1, 2, 3, 4, 6, 12, 24].find((h) => span / h <= maxTicks) || 24;
    for (let h = Math.ceil(t0 / 3600e3) * 3600e3; h <= t1; h += 3600e3) {
      const hr = Number(hf.format(new Date(h)));
      if (hr % step) continue;
      g += '<text x="' + x(h) + '" y="' + (H - 6) + '" text-anchor="middle">' + hr + '</text>';
    }
    series.forEach((s, i) => {
      let d = "M" + x(s[0].at) + " " + y(s[0].v);
      for (let k = 1; k < s.length; k++) d += " H" + x(s[k].at) + " V" + y(s[k].v);
      g += '<path d="' + d + '" fill="none" stroke="' + COLORS[i] + '" stroke-width="2.2" stroke-linejoin="round"/>';
      const e = s[s.length - 1]; g += '<circle cx="' + x(e.at) + '" cy="' + y(e.v) + '" r="4" fill="' + COLORS[i] + '"/>';
    });
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.innerHTML = g;
    svg.setAttribute("aria-label", "Probabilidad según la cuota sin margen en " + (BOOK[b.provider] || b.provider) + ": " + labels.map((l, i) => l + " " + Math.round(series[i][series[i].length - 1].v * 100) + "%").join(", "));
  }
  document.addEventListener("click", (e) => {
    const list = $("#dd-list");
    const ddb = e.target.closest("#dd-btn");
    if (ddb && list) { const open = list.hidden; list.hidden = !open; ddb.setAttribute("aria-expanded", String(open)); return; }
    const opt = e.target.closest("#dd-list [data-book]");
    if (opt) { chartBook = opt.dataset.book; list.hidden = true; $("#dd-btn").setAttribute("aria-expanded", "false"); drawChart(); return; }
    if (list && !list.hidden && !e.target.closest(".dd")) list.hidden = true;
  });

  // ---------- Home: newsy (właściciel, 26.12.2026, 22:14): duży najnowszy, obok dwa mniejsze, niżej kafelki działów i numery stron (/news/home) ----------
  // Zdjęcia tylko własne; dawne streszczenia bez zdjęcia dostają okładkę rysowaną lokalnie.
  const PUBLIC_API = "https://predyktor-public-api.psz3ola4.workers.dev";
  const NEWS_TONE = { injury: "#dc2626", withdrawal: "#7c3aed", walkover: "#7c3aed", schedule: "#2563eb", coach: "#0891b2", organizer: "#0f766e", suspension: "#b45309", transfer: "#1d4ed8", other: "#4b5563" };
  // Kategorie na stronie; dyscypliny newsa czytelnik nie widzi.
  const NEWS_TOPIC = { injury: "Jugadores", transfer: "Fichajes", coach: "Entrenadores" };
  // Kafelki pod trzema najnowszymi newsami (właściciel, 29.12.2026, 9:15): działy i dyscypliny, w każdym do 3 najnowszych. Ta sama kolejność co w functions/_post.js (BOXES).
  const NEWS_BOX = [["injury", "Jugadores"], ["transfer", "Fichajes"], ["coach", "Entrenadores"], ["football", "Fútbol"], ["tennis", "Tenis"], ["basketball", "Baloncesto"], ["hockey", "Hockey"], ["f1", "Fórmula 1"], ["nfl", "NFL"], ["esport", "E-sport"]];
  const newsBoxes = (all) => '<div class="nw-boxes">' + NEWS_BOX.map(([k, name]) => { const l = (all[k] || []).slice(0, 3); return '<section class="db-tile nw-box"><header><h2>' + name + '</h2></header><div class="db-rows">' + (l.length ? l.map((n) => newsCard(n)).join("") : "<div class=\"db-none\"><p>No hay noticias.</p></div>") + '</div></section>'; }).join("") + '</div>';
  // Jedna strona bez numerów stron i filtrów (właściciel, 29.12.2026, 9:57 i 27.12.2026, 18:29).
  const home = { news: null, run: 0 };
  // Pełne słowa, bez „min” i „h”: „0 minut temu”, „2 godziny temu” (właściciel, 29.12.2026, 20:01). Odmianę zna przeglądarka.
  const AGO = new Intl.RelativeTimeFormat("es-ES", { numeric: "always" });
  const ago = (v) => { const t = Date.parse(v || ""); if (!Number.isFinite(t)) return ""; const m = Math.round((Date.now() - t) / 60000); return m < 60 ? AGO.format(-Math.max(0, m), "minute") : m < 1440 ? AGO.format(-Math.round(m / 60), "hour") : new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "long" }); };
  function newsCover(n, big) {
    if (n.kind === "post" && n.cover_key) return '<div class="news-cover news-photo' + (big ? " big" : "") + '"><img src="' + USER_API + '/news/cover/' + esc(String(n.cover_key).split("/").pop()) + '" alt="' + esc(n.cover_alt || "") + '"' + (big ? ' fetchpriority="high"' : ' loading="lazy"') + ' width="1200" height="630"></div>';
    return '<div class="news-cover' + (big ? " big" : "") + '" style="--tone:' + (NEWS_TONE[n.type] || NEWS_TONE.other) + '"><span class="news-type">' + esc(srv(n.type_label) || "Información") + '</span><svg class="news-ball" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="currentColor" opacity=".18"/><path d="M8 22c14 4 22 14 24 40M56 42c-14-4-22-14-24-40" fill="none" stroke="currentColor" stroke-width="3" opacity=".35"/></svg></div>';
  }
  // Wpis prowadzi do /news/<slug>; dawne streszczenie (bez własnej strony) do źródła. Zamiast czasu czytania stoi źródło (właściciel, 27.12.2026, 19:47).
  function newsParts(n) {
    const post = n.kind === "post", url = post ? NEWS_ROOT + "/" + n.slug : /^https:\/\//.test(n.url || "") ? n.url : "", when = n.reviewed_at || n.published_at, t = Date.parse(when || "");
    return { title: (post ? n.title : n.summary || n.title) || "", lead: post ? n.lead || "" : "", open: url ? '<a class="nw-link" href="' + esc(url) + '"' + (post ? "" : ' target="_blank" rel="noopener nofollow"') + '>' : '<div class="nw-link">', close: url ? "</a>" : "</div>",
      date: Number.isFinite(t) ? '<time datetime="' + new Date(t).toISOString() + '">' + esc(ago(when)) + '</time>' : "",
      meta: '<span class="nw-meta">' + (NEWS_TOPIC[n.topic] ? '<b>' + esc(NEWS_TOPIC[n.topic]) + '</b>' : "") + (n.unconfirmed ? '<em class="nw-unsure">' + "Sin confirmar" + '</em>' : "") + (n.source ? '<span>' + "Fuente: {s}".replace("{s}", () => esc(n.source)) + '</span>' : "") + '</span>' };
  }
  const newsCard = (n, big, lead = big === true) => { const p = newsParts(n); return '<article class="nw' + (big === true ? " nw-lead" : "") + '">' + p.open + newsCover(n, big === true) + '<span class="nw-body">' + p.date + '<h3>' + esc(p.title) + '</h3>' + (lead && p.lead ? '<p class="nw-intro">' + esc(p.lead) + '</p>' : "") + p.meta + '</span>' + p.close + '</article>'; };
  // Ten sam układ co na serwerze: layout w functions/_post.js.
  function newsHtml({ items, boxes }) {
    if (!items.length) return "<div class=\"placeholder\">No hay noticias. Los nuevos artículos aparecerán aquí.</div>";
    const [lead, ...side] = items.slice(0, 3);
    return '<div class="nw-top">' + newsCard(lead, true) + (side.length ? '<div class="nw-two">' + side.map((n) => newsCard(n, false, true)).join("") + '</div>' : "") + '</div>' + newsBoxes(boxes || {});
  }
  /** Lead na mniejszych górnych kafelkach wypełnia wolne miejsce (właściciel, 29.12.2026, 20:09): najmniej 2 wiersze, wysokość kafelka się nie zmienia. */
  function fitLeads() {
    document.querySelectorAll(".nw-two .nw-intro").forEach((p) => { p.style.webkitLineClamp = ""; const meta = p.nextElementSibling; if (!meta || !p.offsetHeight) return;
      const line = parseFloat(getComputedStyle(p).lineHeight), gap = parseFloat(getComputedStyle(p.parentElement).rowGap) || 0, free = meta.getBoundingClientRect().top - p.getBoundingClientRect().bottom - gap;
      if (free >= line) p.style.webkitLineClamp = String(2 + Math.floor(free / line)); });
  }
  if ("ResizeObserver" in window && $("#news-grid")) new ResizeObserver(fitLeads).observe($("#news-grid"));
  document.fonts?.ready.then(fitLeads);
  function drawNews(changed) {
    const grid = $("#news-grid"); if (!grid || !home.news) return;
    // Rysujemy tylko przy zmianie treści (24.12.2026): każde przerysowanie buduje kafelki i zdjęcia od nowa, czyli widać mrugnięcie.
    const html = newsHtml(home.news); if (html === home.html) return;
    const first = home.html === undefined && !grid.querySelector(".nw:not(.nw-skel .nw)"); home.html = html; // treść z serwera podmieniamy bez animacji
    grid.classList.remove("appear"); grid.innerHTML = html; fitLeads(); if (first || changed === true) appear(grid);
  }
  /** Newsy pamiętamy przez minutę, więc powrót do sekcji jest natychmiastowy. */
  async function loadNews(changed) {
    const grid = $("#news-grid"), run = ++home.run, hit = home.news; if (!grid) return;
    if (hit) { drawNews(changed); if (Date.now() - hit.at < 60000) return grid.removeAttribute("aria-busy"); } else if (changed) grid.setAttribute("aria-busy", "true");
    try {
      const d = await request(langQuery("/news/home")); if (run !== home.run) return;
      home.news = { items: d.items || [], boxes: d.boxes, at: Date.now() }; drawNews(changed && !hit);
    } catch { if (run === home.run && !hit && (changed || !grid.querySelector(".nw:not(.nw-skel .nw)"))) { home.html = null; grid.innerHTML = failed("No se han podido cargar las noticias.", "news"); } }
    finally { if (run === home.run) grid.removeAttribute("aria-busy"); }
  }
  // Odczyt wpisu (najczęściej czytane, do statystyk). Niczego nie zapisujemy w przeglądarce; powtórki odsiewa serwer.
  if (window.__OWLTIPS_POST__?.slug) setTimeout(() => request("/news/read", { method: "POST", body: { slug: window.__OWLTIPS_POST__.slug } }).catch(() => {}), 4000);
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return; const said = b.parentElement.querySelector(".post-copied");
    try { await navigator.clipboard.writeText(b.dataset.copy); said.textContent = b.dataset.done; } catch { said.textContent = b.dataset.copy; }
    clearTimeout(b.timer); b.timer = setTimeout(() => { said.textContent = ""; }, 3000);
  });
  // Typ dopasowany do newsa (właściciel, 26.12.2026): tylko Premium. Dopasowuje serwer (/news/tips), Free o niczym się nie dowiaduje.
  let postTips = null;
  async function drawPostTips() {
    const box = $("#post-tips"), slug = window.__OWLTIPS_POST__?.slug; if (!box || !slug) return;
    if (!state.session || !isVip()) { box.hidden = true; box.replaceChildren(); postTips = null; return; }
    if (!state.loaded) return;
    try { postTips ||= (await request("/news/tips?slug=" + encodeURIComponent(slug))).tips || []; } catch { return; }
    const list = postTips.map((m) => state.tips.find((t) => t.id === m.id)).filter((t) => t && notStarted(t)); box.hidden = !list.length;
    box.innerHTML = list.length ? '<h2>' + (list.length > 1 ? "Nuestros pronósticos" : "Nuestro pronóstico") + '</h2><div class="post-tips-row">' + list.map((t) => '<a class="post-tip" data-id="' + esc(t.id) + '" href="/tips/' + esc(t.id) + '"><span class="post-tip-top"><span>' + tipLeague(t) + '</span>' + (t.start ? '<time datetime="' + esc(new Date(t.start).toISOString()) + '">' + esc(fmt(t.start)) + '</time>' : "") + '</span><b>' + esc(tipShort(t)) + '</b><span class="post-tip-match">' + (tipMarket(t) ? esc(tipMarket(t)) + '<br>' : "") + esc(versus(t.a, t.b)) + '</span>' + (t.best ? '<strong>' + odd(t.best.odds) + '</strong>' : "") + '</a>').join("") + '</div>' : "";
  }
  $("#post-tips")?.addEventListener("click", (e) => { const a = e.target.closest(".post-tip"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); R.go("tip-" + a.dataset.id); });
  window.addEventListener("owltips:tips", drawPostTips);
  const SEL = { player_a: (e) => e.home_player, player_b: (e) => e.away_player, over: () => "Más de", under: () => "Menos de" };
  function dropLabel(e, d) {
    const m = d.market || {}, line = fmtLine(m.canonical_line);
    if (e.sport === "f1") return shortBet(m.label);
    if (/^(nba|nhl|nfl|euroleague)$/.test(e.sport)) {
      const side = /^(hcp_)?home/.test(d.selection) ? e.home_player : /^(hcp_)?away/.test(d.selection) ? e.away_player : null, v = Number(m.canonical_line);
      if (side) return /^hcp_/.test(d.selection) ? side + " " + (v > 0 ? "+" : v < 0 ? "−" : "") + fmtLine(Math.abs(v)) : side;
      return (/^over/.test(d.selection) ? "Más de " : "Menos de ") + line + (e.sport === "nhl" ? " goles" : " puntos");
    }
    if (footballDrop(e)) return d.selection === "home" ? e.home_player : d.selection === "away" ? e.away_player : VB_PICK[d.selection] || String(d.selection || "");
    const sel = SEL[d.selection] ? SEL[d.selection](e) : String(d.selection || "");
    if (/TOTAL_GAMES/.test(m.canonical_market_id || "")) return sel + " " + line + " juegos";
    if (/TOTAL_SETS/.test(m.canonical_market_id || "")) return sel + " " + line + " sets";
    return sel;
  }
  // Krótkie nazwy na kafelkach kursów (właściciel, 26.12.2026, 23:34): pod spodem jest nazwa rynku, więc nie powtarzamy „wygra”, jednostki ani „obie drużyny strzelą”.
  const PICK_SHORT = { over25: "Más de 2,5", under25: "Menos de 2,5", btts_yes: "Sí", btts_no: "No" };
  /** Nazwa zakładu z serwera (zawsze po polsku), skrócona i w języku strony. */
  const shortBet = (s) => (/^Nie (strzelą|obie)/.test(s) ? "No" : /^Obie drużyny strzelą$/.test(s) ? "Sí" : srv(String(s || "").replace(/ w (1\. kwarcie|60 minutach|kwalifikacjach)$/, "").replace(/ (wygra( 1\. kwartę| wyścig)?|na podium|w pierwszej (szóstce|dziesiątce)|w top \d+|z (pole position|najszybszym okrążeniem)|mistrzem świata)$/, "").replace(/^(.+) przed (.+)$/, "$1 (vs. $2)").replace(/ wygra i (?=powyżej|poniżej)/, ", ").replace(/^Dokładny wynik /, "").replace(/^((?:.* )?(?:powyżej |poniżej |[+−-])\d+(?:,\d+)?) .+$/i, "$1")).replace(",:", ","));
  // Nazwy linii bez „zawodnika” i „(z dogrywką)” (właściciel, 27.12.2026, 16:05). W hokeju dopisek zostaje przy zwycięzcy, bo jest też osobny rynek na 60 minut.
  const marketName = (s) => (/^Wygrana w 60/.test(s) ? "Ganador del partido" : srv(String(s || "").replace(/ zawodnika$/, "").replace(/^Zwycięzca meczu \(z dogrywką i karnymi\)$/, "Ganador (con prórroga)").replace(/^Zwycięzca meczu i suma punktów \(z dogrywką\)$/, "Ganador y total de puntos").replace(/^(Zwycięzca meczu|Handicap|Suma punktów) \(z dogrywką\)$/, "$1")));
  function dropName(e, d) {
    const v = d.selection, line = fmtLine(d.market?.canonical_line); if (e.sport === "f1") return shortBet(d.market?.label);
    if (/^hcp_/.test(v)) return dropLabel(e, d);
    if (/^(home|player_a)/.test(v)) return e.home_player; if (/^(away|player_b)/.test(v)) return e.away_player;
    if (PICK_SHORT[v]) return PICK_SHORT[v];
    return /^over/.test(v) ? "Más de " + line : /^under/.test(v) ? "Menos de " + line : String(v || "");
  }
  // ---------- Dropping odds (23.12.2026): własna zakładka, układ jak Value Bets; dla każdego konta (27.12.2026) ----------
  const dp = { data: null, at: 0, loading: false, error: null, who: null };
  const viewer = () => state.session ? "user" : state.profileLoaded ? "guest" : null;
  const DO_MARKET = { TENNIS_MATCH_WINNER: "Ganador del partido", TENNIS_MATCH_TOTAL_GAMES: "Total de juegos", TENNIS_MATCH_TOTAL_SETS: "Total de sets", TENNIS_MATCH_SET_SCORE: "Resultado exacto", FOOTBALL_WINNER: "Ganador del partido", FOOTBALL_GOALS: "Total de goles", FOOTBALL_BTTS: "Ambos equipos marcan", NBA_WINNER: "Ganador del partido", NBA_HANDICAP: "Handicap", NBA_TOTAL: "Total de puntos", NFL_WINNER: "Ganador del partido", NFL_HANDICAP: "Handicap", NFL_TOTAL: "Total de puntos", EUROLEAGUE_WINNER: "Ganador del partido", EUROLEAGUE_HANDICAP: "Handicap", EUROLEAGUE_TOTAL: "Total de puntos", NHL_WINNER: "Ganador (con prórroga)", NHL_REGULATION: "Ganador del partido", NHL_HANDICAP: "Handicap", NHL_TOTAL: "Total de goles", NHL_TOTAL60: "Total de goles en 60 minutos" };
  const footballDrop = (e) => e.sport === "football", dropSport = (e) => e.sport || "tennis";
  const DO_PREFIX = { football: "FOOTBALL", tennis: "TENNIS", nba: "NBA", euroleague: "EUROLEAGUE", nhl: "NHL", nfl: "NFL", f1: "F1" };
  async function loadDropping(force = false) {
    const host = $("#do-list"); if (!host) return;
    const who = viewer(); if (dp.who !== who) { dp.data = null; dp.who = who; }
    if (!who) { host.innerHTML = loadingBox(SKEL.cards(4), "Cargando bajadas de cuotas…"); return; }
    if (!force && dp.data && Date.now() - dp.at < 120000) { drawDropping(); return; }
    if (dp.loading) return; dp.loading = true;
    if (!dp.data) host.innerHTML = loadingBox(SKEL.cards(4), "Cargando bajadas de cuotas…");
    try { dp.data = await request("/dropping-odds"); dp.at = Date.now(); dp.error = null; }
    catch (e) { dp.error = e.message || "Error"; }
    finally { dp.loading = false; }
    drawDropping(); loadOddsVotes(drawDropping); showNew();
  }
  /**
   * Wspólny kafelek Market Edge, Value Bets i Dropping odds (właściciel, 26.12.2026): z lewej na 2/3 zakład, z prawej na 1/3 bukmacherzy (logo i kurs).
   * Prawa strona jest zasłonięta; klik odsuwa zasłonę, drugi klik ją zasuwa. t.list: { provider, odds, best, line }.
   */
  const opened = new Set(), num1 = (v) => String(v).replace(".", ",");
  const pctText = (v, sign) => sign + num1(Number(v).toFixed(1)) + "%";
  const COMPARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/></svg>';
  const bookLogo = (p, n) => { if (!p) return ""; const nm = BOOK[p] || p; return BOOK[p] ? '<img width="' + n + '" height="' + n + '" src="' + LOGO(p) + '" alt="' + esc(nm) + '" title="' + esc(nm) + '">' : "<i>" + esc(nm.slice(0, 2)) + "</i>"; };
  // Lista: gruba strzałka mówi, czy kurs wzrósł, czy spadł od otwarcia; dymek całego kursu pokazuje zmianę. Bez kursu otwarcia (albo bez zmiany) strzałki nie ma.
  const moveMark = (q) => { const a = Number(q.open), b = Number(q.odds); if (!(a > 1) || Math.abs(a - b) < 0.005) return ""; const up = b > a;
    return '<span class="ml-move ' + (up ? "up" : "down") + '" role="img" aria-label="' + (up ? "La cuota ha subido" : "La cuota ha bajado") + ": " + esc(odd(a) + " → " + odd(b)) + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + (up ? "M12 3l8.5 9H15.5v9h-7v-9H3.5z" : "M12 21l8.5-9H15.5V3h-7v9H3.5z") + '"/></svg></span>'; };
  // Widok listy (moves): kursy od najmniejszego do największego, największy z prawej (właściciel, 27.12.2026, 16:32).
  // Bez tła pod najwyższym kursem (właściciel, 28.12.2026, 18:47): bukmacher, którego dotyczy pozycja, jest zawsze pierwszy (na liście ostatni z prawej), dalej od najwyższego kursu.
  const byOdds = (list) => [...list].sort((a, b) => (b.best === true) - (a.best === true) || b.odds - a.odds);
  const bookItems = (t) => byOdds(t.list).reverse().map((q, i) => '<li style="--i:' + i + '"' + (q.open > 1 ? ' title="' + esc(odd(q.open) + " → " + odd(q.odds)) + '"' : "") + '>' + bookLogo(String(q.provider || "").toLowerCase(), 24).replace(/ title="[^"]*"/, "") + '<b>' + odd(q.odds) + (q.line ? '<small>' + esc(q.line) + '</small>' : "") + '</b>' + moveMark(q) + '</li>').join("");
  const bestOdds = (t) => bookLogo(String(t.provider || "").toLowerCase(), 26) + '<b>' + odd(t.odds) + '</b>' + (t.was ? "<s><span class=\"sr-only\">antes </span>" + odd(t.was) + '</s>' : "");
  // Bukmacher i kurs są tylko w porównaniu, w kafelku i na liście zostaje sama różnica (właściciel, 27.12.2026, 16:46). Bez porównania kurs zostaje, bo nie byłoby go nigdzie.
  // Strzałka między kursami jest rysowana: znak „→” z czcionki zastępczej leży na dolnej linii.
  const TO = '<svg class="ot-arr" viewBox="0 0 13 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="→"><path d="M1 4.500h11M8.500 1L12 4.500 8.500 8"/></svg>';
  // Porównanie w kafelku (28.12.2026, 13:09): stary kurs → nowy kurs, strzałka, logo. Bez kursu otwarcia albo bez zmiany zostaje sam kurs.
  const movePct = (q) => { const v = (q.odds - q.open) / q.open * 100, a = Math.abs(v); return (v > 0 ? "+" : "−") + (a < 1 ? num1(a.toFixed(1)) : Math.round(a)) + "%"; };
  const bookRows = (t) => byOdds(t.list).map((q) => { const mark = moveMark(q);
    return '<li>' + (mark ? '<s>' + odd(q.open) + '</s><span class="to" aria-hidden="true">' + TO + '</span>' : "<span></span><span></span>") + '<b>' + odd(q.odds) + (q.line ? '<small>' + esc(q.line) + '</small>' : "") + '</b>' + (mark || "<span></span>") + (mark ? '<em class="' + (q.odds > q.open ? "up" : "dn") + '">' + movePct(q) + '</em>' : "<span></span>") + '<span class="bk">' + bookLogo(String(q.provider || "").toLowerCase(), 24) + '</span></li>'; }).join("");
  // Dymek przy spadku i różnicy (właściciel, 31.12.2026, 18:04): kurs otwarcia → obecny; w Dropping odds średnie wszystkich firm. Bez zmiany sam kurs.
  const diffTip = (t) => { const [a, b] = t.move || []; return !(b > 1) ? "" : ' title="' + esc(a > 1 && odd(a) !== odd(b) ? odd(a) + " → " + odd(b) : odd(b)) + '"'; };
  function oddsCard(t) {
    const on = opened.has(t.id), list = bookRows(t);
    return '<article class="me' + (on ? " on" : "") + (list ? "" : " solo") + '"><div class="me-l"><span class="me-lg">' + t.league + (fmt(t.start) ? '<time datetime="' + esc(t.start) + '">' + esc(fmt(t.start)) + '</time>' : "") + '</span>'
      + '<h2>' + oneLine(shortPick(t.name, t, t.player), t.name) + '</h2>' + (t.kind && t.kind !== t.name ? '<p class="me-kind" title="' + esc(t.kind) + '">' + esc(t.kind) + '</p>' : "") + '<p class="me-match"><b>' + matchTeams(t.sport, t.home, t.away, { w: isWta(t.league) }) + '</b></p>'
      + '<div class="me-foot">' + '<p class="me-diff' + (t.tone ? " " + t.tone : "") + '"' + diffTip(t) + '>' + t.big + '</p>' + (list || t.big || !(t.odds > 1) ? "" : '<p class="me-best">' + bestOdds(t) + '</p>') + oddsThumbs(t) + '</div></div>'
      + (list ? "<div class=\"me-r\"><ul aria-label=\"Cuotas de las casas de apuestas\"" + (on ? "" : " inert") + '>' + list + '</ul><button type="button" class="me-cover" data-edge="' + esc(t.id) + '" aria-expanded="' + on + '" aria-label="' + (on ? "Ocultar cuotas" : "Comparar cuotas") + '">' + "Comparar cuotas" + '</button></div>' : "") + '</article>';
  }
  // Sortowanie strzałkami w nagłówkach listy (właściciel, 27.12.2026, 12:26). Domyślnie od najbliższego startu, we wszystkich sekcjach (właściciel, 29.12.2026, 12:54); przy tym samym starcie wyżej jest większa różnica.
  const sortOf = { vb: { by: "date", up: true }, lb: { by: "date", up: true }, do: { by: "date", up: true }, ts: { by: "date", up: true } }, FIRST_SORT = structuredClone(sortOf);
  const SORT = '<svg viewBox="0 0 12 18" fill="currentColor" aria-hidden="true"><path class="u" d="M6 1l5 6H1z"/><path class="d" d="M6 17l5-6H1z"/></svg>';
  function inOrder(k, rows) {
    const { by, up } = sortOf[k];
    if (by === "date") { const at = (x) => Date.parse(x.start) || 9e15; return [...rows].sort((a, b) => (at(a) - at(b)) * (up ? 1 : -1)); } // bez daty na końcu
    // Kciuki (28.12.2026, 18:29): przy tym samym wyniku zostaje zwykła kolejność, od największej różnicy.
    const thumbs = (x) => { const v = x.t && !x.t.item ? x.t : oddsVotes(x.vote); return parseInt(votePct(v, by), 10) * 1e6 + v[by]; }; // tak jak na kciuku: procent, przy równym więcej głosów
    if (by === "up" || by === "down") return [...rows].sort((a, b) => (thumbs(a) - thumbs(b)) * (up ? 1 : -1));
    if (by === "odds") return [...rows].sort((a, b) => (a.odds - b.odds) * (up ? 1 : -1));
    return up ? [...rows].reverse() : rows;
  }
  /** Widok listy (właściciel, 27.12.2026, 12:13): te same dane w wierszach i kolumnach; kursy bukmacherów rozwijają się pod wierszem. Role są wpisane wprost, bo na telefonie wiersz układa się w siatkę. */
  // Nazwy w kolumnie „Mecz” są zawsze całe; gdy brakuje miejsca, przechodzą do drugiego wiersza (właściciel, 28.12.2026, 13:36).
  const teams = (t) => '<span title="' + esc(versus(t.home || "", t.away)) + '">' + esc(t.away ? shortName(t.sport, t.home) + " vs. " + shortName(t.sport, t.away) : shortName(t.sport, t.home)) + '</span>';
  const cell = (c, html) => '<td role="cell" class="ml-' + c + '">' + html + "</td>", plain = (h, c = "") => '<th role="columnheader" scope="col"' + c + '>' + h + "</th>";
  const sorted = (k, h, by, cls = "") => '<th role="columnheader" scope="col" class="ml-s' + cls + '"' + (sortOf[k].by === by ? ' aria-sort="' + (sortOf[k].up ? "ascending" : "descending") + '"' : "") + '><button type="button" data-sort="' + by + '">' + h + SORT + "</button></th>";
  // Kciuki mają w nagłówku same strzałki sortowania (właściciel, 28.12.2026, 18:29); ikona kciuka tylko na telefonie, gdzie kolumn nie ma. Kolumny „Sport” nie ma (29.12.2026, 10:05).
  const sortThumb = (k, by, name) => sorted(k, '<span class="sr-only">' + name + '</span><span class="ml-ti" aria-hidden="true">' + THUMB(by === "down") + '</span>', by, " ml-votes ml-" + by);
  const headRow = (k, last) => '<thead role="rowgroup"><tr role="row">' + sorted(k, "Fecha", "date") + plain("Liga") + plain("Partido") + plain("Pronóstico") + plain("Mercado") + last + sortThumb(k, "up", "Pulgar arriba") + sortThumb(k, "down", "Pulgar abajo") + "</tr></thead>";
  const firstCells = (t, name) => cell("date", '<time datetime="' + esc(t.start) + '">' + esc(fmt(t.start)) + "</time>") + cell("league", '<span class="me-lg">' + t.league + "</span>") + cell("match", teams(t)) + cell("name", name) + cell("kind", esc(t.kind || ""));
  /** Typy w widoku listy: zamiast różnicy i porównania jedna kolumna „Kurs” (najwyższy kurs i bukmacher). Klik w wiersz otwiera szczegóły. */
  const tipsTable = (rows) => '<table class="ml ml-tips" role="table">' + headRow("ts", NO_BOOKS && !rows.some((x) => x.t.best) ? "" : sorted("ts", "Cuota", "odds")) + rows.map((x) => { const t = x.t, name = '<span title="' + esc(tipPick(t)) + '">' + esc(tipShort(t)) + '</span>' + tipNo(t), thumb = (d) => cell("votes ml-" + d, '<div class="votes me-votes">' + voteButtons(t, d) + '</div>');
    return '<tbody role="rowgroup"' + (t.locked ? "" : ' data-id="' + esc(t.id) + '"') + '><tr role="row">' + firstCells({ ...x, home: t.a, away: t.b }, t.locked ? name : '<a href="/tips/' + esc(t.id) + '">' + name + '</a>') + (NO_BOOKS && !rows.some((y) => y.t.best) ? "" : cell("diff ml-odds", '<span class="me-best">' + (t.best ? bestOdds(t.best) : "—") + '</span>')) + thumb("up") + thumb("down") + "</tr></tbody>"; }).join("") + "</table>";
  function oddsTable(k, rows, empty) {
    return '<table class="ml" role="table">' + headRow(k, sorted(k, k === "do" ? "Caída" : "Diferencia", "diff") + (k === "do" && !seesBooks() ? "" : plain(seesBooks() ? "Cuotas" : "Cuota", ' class="ml-more"')))
      + (rows.length ? "" : '<tbody role="rowgroup"><tr role="row" class="ml-none"><td role="cell" colspan="' + (k === "do" && !seesBooks() ? 8 : 9) + '">' + empty + "</td></tr></tbody>")
      + rows.map((t) => { const on = opened.has(t.id), list = bookItems(t);
        return '<tbody role="rowgroup"' + (on ? ' class="on"' : "") + '><tr role="row">' + firstCells(t, '<span title="' + esc(t.name) + '">' + esc(shortPick(t.name, t, t.player)) + '</span>')
          + cell("diff", '<span class="me-diff' + (t.tone ? " " + t.tone : "") + '"' + diffTip(t) + '>' + t.big + "</span>")
          + (k === "do" && !seesBooks() ? "" : cell("more", list ? '<button type="button" data-edge="' + esc(t.id) + '" aria-expanded="' + on + '" aria-label="' + (on ? "Ocultar cuotas" : "Comparar cuotas") + '" title="' + (on ? "Ocultar cuotas" : "Comparar cuotas") + '">' + COMPARE + "</button>" : '<span class="me-best">' + (t.odds > 1 ? bestOdds(t) : "—") + "</span>")) + cell("votes ml-up", oddsThumb(t, "up")) + cell("votes ml-down", oddsThumb(t, "down")) + "</tr>"
          + (list ? '<tr role="row" class="ml-books"' + (on ? "" : " hidden") + "><td role=\"cell\" colspan=\"9\"><ul aria-label=\"Cuotas de las casas de apuestas\">" + list + "</ul></td></tr>" : "") + "</tbody>"; }).join("") + "</table>";
  }
  // Wybrany widok jest wspólny dla trzech sekcji i zapamiętany w przeglądarce, tak jak liczba na stronie.
  let look = (() => { try { return localStorage.getItem("owltips-look") === "list" ? "list" : "tiles"; } catch { return "tiles"; } })();
  // Na telefonie nie ma paska z widokiem i stronami: zawsze kafelki (właściciel, 29.12.2026, 12:51). Kolejne porcje dochodzą podczas przewijania (12:54): pageOf to wtedy liczba pokazanych porcji. Szukanie i filtry działają na całości.
  const onPhone = matchMedia("(max-width:53.75em)"), lookNow = () => onPhone.matches ? "tiles" : look, PORTION = 24, perNow = (k) => onPhone.matches ? PORTION * pageOf[k] : perPage;
  // Co minutę lista jest liczona od nowa; bez zmian nie przerysowujemy, żeby odsłonięcie nie mrugało.
  // Strony na pasku filtrów, z prawej (właściciel, 27.12.2026, 10:24). Liczba kafelków na stronie jest wspólna dla trzech sekcji i zapamiętana w przeglądarce.
  const PER = [25, 50, 75, 100], pageOf = { vb: 1, lb: 1, do: 1, ts: 1 };
  let perPage = (() => { try { const n = Number(localStorage.getItem("owltips-per-page")); return PER.includes(n) ? n : 25; } catch { return 25; } })();
  let growing = null; // sekcja, w której właśnie dochodzi kolejna porcja: dokładamy kafelki, a tych na ekranie nie ruszamy
  function drawPager(k, n) {
    const pages = Math.max(1, Math.ceil(n / (onPhone.matches ? PORTION : perPage))), at = pageOf[k] = Math.min(pageOf[k], pages);
    pick(k, "pager").hidden = !n; pick(k, "per").value = String(perPage); pick(k, "page").textContent = at + " / " + pages;
    pick(k, "pager").querySelectorAll("[data-page]").forEach((b) => b.setAttribute("aria-disabled", String(b.dataset.page === "-1" ? at <= 1 : at >= pages)));
    return onPhone.matches ? 0 : (at - 1) * perPage;
  }
  const setLook = (k) => { pick(k, "pager").querySelectorAll("[data-look]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.look === lookNow()))); };
  function putCards(k, host, rows, empty, any) {
    const from = drawPager(k, rows.length); const total = rows.length, asList = lookNow() === "list"; rows = inOrder(k, rows).slice(from, from + perNow(k)); host.toggleAttribute("data-more", onPhone.matches && rows.length < total);
    host.classList.toggle("as-list", asList);
    setLook(k); const html = rows.length || (any && asList) ? (asList ? oddsTable(k, rows, empty) : rows.map(oddsCard).join("")) : '<div class="placeholder">' + empty + "</div>";
    if (host._html !== html || !host.querySelector(".me,.ml,.placeholder")) { const had = growing === k && !asList ? host.querySelectorAll(":scope>.me").length : 0; host._html = html; if (had) host.insertAdjacentHTML("beforeend", rows.slice(had).map(oddsCard).join("")); else host.innerHTML = html; }
    if (CARDS_VIEW[currentView] === k) filtersToUrl(k);
  }
  // Bukmacherów wybiera kraj z adresu IP, nie język (właściciel, 30.12.2026). Poza regionem Market Edge i Dropping odds są bez nazw, a Value Bets nie ma, bo to sygnał o konkretnej firmie (23:09).
  const noBooks = (k, host) => { markFilters(k, null); host._html = null; host.classList.remove("as-list"); host.innerHTML = '<div class="placeholder">' + "En el país desde el que entras no mostramos casas de apuestas, por eso la sección Value Bets no está disponible." + "</div>"; };
  const cardsFailed = (host, text) => { host._html = null; host.innerHTML = '<div class="placeholder">' + text + "<br><button type=\"button\" class=\"sx-btn\" data-retry>Intentar de nuevo</button></div>"; };
  /** Pasek filtrów: wartości początkowe, wyraźna ramka zmienionych, liczba wyników i „Wyczyść filtry”. */
  const FILTERS = Object.fromEntries(["vb", "lb", "do", "ts"].map((k) => [k, { q: "", sport: "", league: "", market: "" }]));
  const pick = (k, name) => $("#" + k + "-" + name);
  function markFilters(k, n) {
    let any = false;
    Object.entries(FILTERS[k]).forEach(([name, v]) => { const set = pick(k, name).value.trim() !== v; pick(k, name).classList.toggle("is-set", set); if (set) any = true; });
    pick(k, "clear").hidden = !any; pick(k, "count").textContent = n == null ? "" : "Resultados: {n}".replace("{n}", n); if (n == null) pick(k, "pager").hidden = true;
  }
  function fillPick(el, first, list) {
    const cur = el._want ?? el.value, html = "<option value=\"\" data-all=\"Todos\">" + first + "</option>" + list.map(([v, n]) => '<option value="' + esc(v) + '">' + esc(n) + "</option>").join("");
    if (el._html !== html) { el._html = html; el.innerHTML = html; el.value = list.some(([v]) => v === cur) ? cur : ""; if (el.value) el._want = null; }
    return el.value;
  }
  /** Filtry trzech sekcji (właściciel, 29.12.2026, 9:39): obok szukania Sport, Liga i Rynek, tak samo w kafelkach i na liście; nagłówki kolumn są zwykłymi napisami. Liga działa dopiero po wyborze sportu. */
  const leagueNames = new Map();
  const leagueText = (html) => { if (!leagueNames.has(html)) { const t = document.createElement("template"); t.innerHTML = html; leagueNames.set(html, t.content.textContent.trim()); } return leagueNames.get(html); };
  const options = (rows, of) => [...new Set(rows.map(of).filter(Boolean))].sort((a, b) => a.localeCompare(b, document.documentElement.lang || "pl")).map((n) => [n, n]);
  function sift(k, rows) {
    const found = cardSearch(k), sport = pick(k, "sport").value, mine = sport ? rows.filter((t) => t.sport === sport) : rows, lg = pick(k, "league"), mk = pick(k, "market"), of = (t) => leagueText(t.league);
    const league = fillPick(lg, "Liga", sport ? options(mine, of) : []), inLeague = league ? mine.filter((t) => of(t) === league) : mine; lg.disabled = !sport;
    const market = fillPick(mk, "Mercado", options(inLeague, (t) => t.kind));
    const out = inLeague.filter((t) => (!market || t.kind === market) && found(...t.find)); markFilters(k, out.length); return out;
  }
  // Filtry, kolejność i strona są w adresie (28.12.2026): odświeżenie i wysłany link pokazują tę samą listę. Tylko dla otwartej sekcji.
  const CARDS_VIEW = { "market-edge": "vb", value: "lb", dropping: "do", tips: "ts" }, URL_KEYS = ["q", "sport", "league", "market", "diff", "min", "sort", "page"];
  function filtersToUrl(k) {
    const u = new URL(location.href); URL_KEYS.forEach((x) => u.searchParams.delete(x));
    if (k) { Object.entries(FILTERS[k]).forEach(([name, v]) => { const now = (pick(k, name)._want ?? pick(k, name).value).trim(); if (now !== v) u.searchParams.set(name, now); });
      const { by, up } = sortOf[k]; if (by !== FIRST_SORT[k].by || up !== FIRST_SORT[k].up) u.searchParams.set("sort", by + (up ? "-up" : "")); if (pageOf[k] > 1 && !onPhone.matches) u.searchParams.set("page", pageOf[k]); }
    if (u.search !== location.search) history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  }
  { const k = CARDS_VIEW[R.hash.slice(1)], q = new URLSearchParams(location.search);
    if (k) { Object.keys(FILTERS[k]).forEach((name) => { const v = q.get(name), el = pick(k, name); if (v == null || !el) return; if (name === "market" || name === "league") el._want = v.slice(0, 80); else if (name === "q") el.value = v.slice(0, 80); else if ([...el.options].some((o) => o.value === v)) el.value = v; });
      const m = /^(diff|date|odds|up|down)(-up)?$/.exec(q.get("sort") || ""); if (m && m[1] !== (k === "ts" ? "diff" : "odds")) sortOf[k] = { by: m[1], up: !!m[2] }; pageOf[k] = onPhone.matches ? 1 : Math.max(1, Math.min(999, parseInt(q.get("page"), 10) || 1)); } }
  function wireCards(k, draw, load) {
    const first = () => { pageOf[k] = 1; ["league", "market"].forEach((n) => { pick(k, n)._want = null; }); draw(); }; if (pick(k, "q")) setLook(k); onPhone.addEventListener?.("change", () => { pageOf[k] = 1; draw(); });
    const more = () => { if (!onPhone.matches || CARDS_VIEW[currentView] !== k) return; const host = k === "ts" ? $("#grid") : pick(k, "list"), end = host?.matches("[data-more]") ? host : null;
      if ([end, ...(host?.querySelectorAll("[data-more]") || [])].some((el) => el && el.getBoundingClientRect().bottom < innerHeight * 2)) { pageOf[k] += 1; growing = k; draw(); growing = null; } };
    addEventListener("scroll", more, { passive: true });
    pick(k, "per")?.addEventListener("change", (e) => { const at = (pageOf[k] - 1) * perPage; perPage = Number(e.target.value); pageOf[k] = Math.floor(at / perPage) + 1; try { localStorage.setItem("owltips-per-page", perPage); } catch {} draw(); });
    pick(k, "pager")?.addEventListener("click", (e) => { const v = e.target.closest("[data-look]"); if (v) { look = v.dataset.look; try { localStorage.setItem("owltips-look", look); } catch {} draw(); return; }
      const b = e.target.closest("[data-page]"); if (!b || b.getAttribute("aria-disabled") === "true") return; pageOf[k] += Number(b.dataset.page); draw(); });
    Object.keys(FILTERS[k]).forEach((name) => pick(k, name)?.addEventListener(name === "q" ? "input" : "change", first));
    pick(k, "clear")?.addEventListener("click", () => { Object.entries(FILTERS[k]).forEach(([name, v]) => { pick(k, name).value = v; }); first(); pick(k, "q").focus({ preventScroll: true }); });
    pick(k, "list")?.addEventListener("click", (e) => {
      if (e.target.closest("[data-retry]")) { load(true); return; }
      const h = e.target.closest("[data-sort]"); if (h) { const by = h.dataset.sort, s = sortOf[k]; sortOf[k] = s.by === by ? { by, up: !s.up } : { by, up: by === "date" }; first(); pick(k, "list").querySelector('[data-sort="' + by + '"]')?.focus({ preventScroll: true }); return; }
      const b = e.target.closest("[data-edge]") || e.target.closest(".me.on .me-r")?.querySelector("[data-edge]"); if (!b) return; const id = b.dataset.edge, on = !opened.has(id); opened[on ? "add" : "delete"](id);
      const group = b.closest(".ml tbody"); if (group) { group.classList.toggle("on", on); group.querySelector(".ml-books").hidden = !on; b.setAttribute("aria-expanded", String(on)); const label = on ? "Ocultar cuotas" : "Comparar cuotas"; b.setAttribute("aria-label", label); b.dataset.tip = label; b.removeAttribute("title"); return; }
      b.closest(".me").classList.toggle("on", on); b.setAttribute("aria-expanded", String(on)); b.setAttribute("aria-label", on ? "Ocultar cuotas" : "Comparar cuotas"); b.previousElementSibling.inert = !on;
    });
  }
  // Szukanie w kafelkach kursów: każde słowo musi być w nazwach drużyn albo turnieju.
  const cardSearch = (k) => { const words = fold(pick(k, "q").value).split(/\s+/).filter(Boolean); return (...texts) => { const hay = fold(texts.filter(Boolean).join(" ")); return words.every((w) => hay.includes(w)); }; };
  const dropId = (e, d) => ["drop", e.event_id, d.market?.canonical_market_id, d.market?.canonical_line, d.selection].join("|");
  const dropBook = (d) => [...(Array.isArray(d.bookmakers) && d.bookmakers.length ? d.bookmakers : d.best_drop ? [d.best_drop] : [])].sort((p, q) => q.drop_pct - p.drop_pct)[0];
  function dropRow(e, d) {
    const b = dropBook(d); // bez porównania (każdy poza adminem) serwer daje sam średni spadek
    const avg = Number(d.average?.drop_pct) > 0 ? d.average : b; // admin ma kursy firm, a procent ten sam, co wszyscy
    const all = [...(d.bookmakers || []), ...(d.others || [])].sort((p, q) => q.current_odds - p.current_odds), top = Number(all[0]?.current_odds);
    return { id: dropId(e, d), vote: dropId(e, d), league: leagueOf(dropSport(e), e.tournament_name, e.tournament, [e.tour, e.tournament_name].filter(Boolean).join(" ")), name: dropName(e, d), kind: DO_MARKET[d.market?.canonical_market_id] || srv(d.market?.name) || "",
      sport: dropSport(e), home: e.home_player, away: e.away_player, start: e.event_start, big: pctText(avg.drop_pct, "−"), move: [avg.avg_open ?? b.opening_odds, avg.avg_odds ?? b.current_odds], tone: "drop", provider: b.provider || "", odds: b.current_odds, was: b.opening_odds, list: all.map((q) => ({ provider: q.provider, odds: q.current_odds, open: q.opening_odds, best: Number(q.current_odds) === top })) };
  }
  function drawDropping() {
    const host = $("#do-list"); if (!host) return;
    if (dp.error && !dp.data) { markFilters("do", null); cardsFailed(host, "No se han podido cargar las bajadas de cuotas. Inténtalo en un momento."); return; }
    const events = (dp.data?.events || []).filter((e) => Date.parse(e.event_start) > Date.now()), lists = events.flatMap((e) => (e.drops || []).map((d) => ({ e, d })));
    const rows = lists.map((x) => ({ ...x, b: dropBook(x.d) })).filter((x) => x.b && (dp.data.compare === false || Number(x.b.drop_pct) >= 5)).sort((a, b) => (b.d.average?.drop_pct ?? b.b.drop_pct) - (a.d.average?.drop_pct ?? a.b.drop_pct))
      .map(({ e, d }) => ({ ...dropRow(e, d), find: [e.home_player, e.away_player, e.tournament_name] }));
    putCards("do", host, sift("do", rows), rows.length ? "Ninguna bajada cumple los filtros." : "Ahora mismo no hay bajadas de cuotas. Aparecerán cuando al menos 3 casas bajen la cuota un 5% o más.", rows.length > 0);
    if (dp.data) sectionSeen("dropping");
  }
  wireCards("do", drawDropping, loadDropping);
  // ---------- Market Edge (model kontra bukmacherzy) i Value Bets (spóźniony bukmacher): jedna odpowiedź serwera, dwie zakładki (24.12.2026) ----------
  const vb = { data: null, at: 0, loading: false, error: null, who: null };
  const valueHosts = () => ["#vb-list", "#lb-list"].map((id) => $(id)).filter(Boolean);
  async function loadValue(force = false) {
    const hosts = valueHosts(), wait = () => hosts.forEach((h) => { h.innerHTML = loadingBox(SKEL.cards(4), "Cargando cuotas…"); }); if (!hosts.length) return;
    const who = viewer(); if (vb.who !== who) { vb.data = null; vb.who = who; }
    if (!who) { wait(); return; }
    if (!force && vb.data && Date.now() - vb.at < 120000) { drawValue(); return; }
    if (vb.loading) return; vb.loading = true;
    if (!vb.data) wait();
    try { vb.data = await request("/value"); vb.at = Date.now(); vb.error = null; }
    catch (e) { vb.error = e.message || "Error"; }
    finally { vb.loading = false; }
    drawValue(); loadOddsVotes(drawValue); showNew();
  }
  // 23.12.2026: rozbieżności model–bukmacherzy. Różnica dotyczy typu modelu: + model wyżej, − bukmacherzy wyżej.
  const BASKET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6c3.6 3.4 3.6 9.4 0 12.8M18.4 5.6c-3.6 3.4-3.6 9.4 0 12.8"/></svg>';
  const HOCKEY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3 12 16.2c-.3.8-1 1.3-1.900 1.300H4.500a1.500 1.500 0 0 0 0 3h6.400c1.800 0 3.400-1.100 4-2.800L20 4"/><ellipse cx="18.500" cy="19" rx="3" ry="1.500"/></svg>';
  const BALL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m12 8 3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 3v5M20.6 9.2l-4.8 1.6M17.3 19.3l-3-4.1M6.7 19.3l3-4.1M3.4 9.2l4.8 1.6"/></svg>';
  const VB_PICK = { over25: "Más de 2,5 goles", under25: "Menos de 2,5 goles", btts_yes: "Ambos equipos marcan", btts_no: "Ambos equipos marcan: no" };
  const VB_KIND = { winner: "Ganador del partido", goals: "Total de goles", btts: "Ambos equipos marcan" };
  const pp = (v) => (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1).replace(".", ",") + " pp";
  const edgeVote = (d) => ["edge", d.sport, d.event_id, d.market, d.selection].join("|"), edgeKind = (d) => TIP_MARKET[d.market] || TIP_MARKET[{ nba: "NBA_WINNER", euroleague: "EUROLEAGUE_WINNER", nhl: "NHL_WINNER", nfl: "NFL_WINNER", cs2: "CS2_WINNER" }[d.sport]] || VB_KIND[d.market];
  const edgeName = (d) => d.sport === "f1" && d.label ? shortBet(d.label) : d.selection === "home" || d.selection === "player_a" ? d.home : d.selection === "away" || d.selection === "player_b" ? d.away : PICK_SHORT[d.selection] || d.selection;
  const edgeRow = (d) => ({ id: "edge|" + [d.sport, d.event_id, d.market, ...(d.sport === "f1" ? [d.selection] : [])].join("|"), vote: edgeVote(d), league: leagueOf(d.sport, d.competition, d.tournament, d.competition),
      name: edgeName(d), kind: edgeKind(d),
      sport: d.sport, home: d.home, away: d.away, start: d.event_start, big: pp(d.diff_pp), move: [d.open ?? (d.quotes || []).find((q) => q.provider === d.provider)?.open, d.odds], tone: d.diff_pp > 0 ? "owl" : "book", provider: d.provider || "", odds: d.odds, was: !d.quotes && d.open > 1 && Math.abs(d.open - d.odds) >= 0.005 ? d.open : null, list: (d.quotes || []).map((q) => ({ provider: q.provider, odds: q.odds, open: q.open, best: q.provider === d.provider })) });
  function drawDifferences(host) {
    const all = (vb.data?.differences?.items || []).filter((d) => Date.parse(d.event_start) > Date.now() && Math.abs(d.diff_pp) >= 5).map((d) => ({ ...edgeRow(d), find: [d.home, d.away, d.competition, d.tournament?.tournament_name] }));
    putCards("vb", host, sift("vb", all), all.length ? "Ninguna diferencia cumple los filtros." : "Ahora mismo no hay diferencias entre Owl y las casas de apuestas.", all.length > 0);
  }
  const signedLine = (i, v) => (/HANDICAP/.test(i.market) ? (v > 0 ? "+" : v < 0 ? "−" : "") + fmtLine(Math.abs(v)) : fmtLine(v));
  function lateRow(i) {
    // Kursy na różne linie nie są porównywalne, dlatego wtedy (i tylko wtedy) pod kursem jest linia.
    const lines = new Set(i.books.map((b) => b.line)).size > 1;
    return { books: i.books.filter((b) => b.line === i.line).map((b) => [b.provider, b.odds]), id: "late|" + i.id, vote: "late|" + i.id, league: leagueOf(i.sport, i.competition, i.tournament, i.competition), name: shortBet(i.label), kind: marketName(i.market_name), player: PLAYER_BET.test(i.market) || / zawodnika$/.test(i.market_name), sport: i.sport, home: i.home, away: i.away, start: i.event_start,
      big: i.kind === "line" ? "línea " + signedLine(i, i.line) : pctText(i.gap_pct, "+"), provider: i.provider, odds: i.odds,
      list: i.books.map((b) => ({ provider: b.provider, odds: b.odds, open: b.open_line === b.line ? b.open : null, best: b.provider === i.provider && b.line === i.line, line: lines && b.line != null ? signedLine(i, b.line) : "" })) };
  }
  function drawLate(host) {
    const late = vb.data?.late || {}, all = (late.items || []).filter((i) => Date.parse(i.event_start) > Date.now()).map((i) => ({ ...lateRow(i), find: [i.home, i.away, i.competition, i.tournament?.tournament_name] }));
    putCards("lb", host, sift("lb", all), all.length ? "Ninguna cuota cumple los filtros." : !late.generated_at ? "Las cuotas están pendientes de revisión. Lo hacemos cada 2 horas aproximadamente." : "Ahora mismo ninguna casa va rezagada respecto a las demás. Revisamos las cuotas cada 2 horas aproximadamente.", all.length > 0);
  }
  function drawValue() {
    if (vb.error && !vb.data) { markFilters("vb", null); markFilters("lb", null); valueHosts().forEach((h) => cardsFailed(h, "No se han podido cargar los datos. Inténtalo en un momento.")); return; }
    drawDifferences($("#vb-list")); if (vb.data?.region === null) noBooks("lb", $("#lb-list")); else drawLate($("#lb-list"));
    if (vb.data) sectionSeen("market-edge", "value");
  }
  // ---------- obserwowane kursy, „Moje typy” i nowości w lewym menu (właściciel, 28.12.2026, 10:54) ----------
  const oddsRows = () => [...(vb.data?.differences?.items || []).map(edgeRow), ...(vb.data?.late?.items || []).map(lateRow), ...(dp.data?.events || []).flatMap((e) => (e.drops || []).filter(dropBook).map((d) => dropRow(e, d)))].filter((t) => Date.parse(t.start) > Date.now());
  let oddsBusy = null;
  /** Świeże listy kursów i głosy. Wywołuje src/notify.js: raz po wejściu i po każdej nowej partii kursów. Otwartej listy nie przerysowujemy. */
  function freshOdds() {
    return oddsBusy ||= (async () => {
      const who = state.session?.user?.id; if (!who) return;
      const [votes, value, drops] = await Promise.allSettled([request("/odds-votes"), request("/value"), request("/dropping-odds")]); if (state.session?.user?.id !== who) return;
      if (votes.value && !pending.size) { ov.data = votes.value.votes || {}; ov.mine = votes.value.mine || []; ov.who = who; ov.at = Date.now(); }
      if (value.value) { vb.data = value.value; vb.at = Date.now(); vb.who = viewer(); vb.error = null; } if (drops.value) { dp.data = drops.value; dp.at = Date.now(); dp.who = viewer(); dp.error = null; }
      showNew(); if (currentView === "mine") drawMine();
    })().finally(() => { oddsBusy = null; });
  }
  /** Do porównania kursów. ids: moje kciuki na mecze przed startem, items: te, które są teraz na listach. */
  async function watchedOdds(fresh) {
    const who = state.session?.user?.id; if (!who) return null; if (fresh || ov.who !== who) await freshOdds(); if (ov.who !== who) return null;
    const ids = Object.keys(ov.data).filter((id) => ov.data[id][2]);
    return { ids, items: oddsRows().filter((t) => ids.includes(t.vote) && t.odds > 1).map((t) => ({ id: t.vote, title: shortPick(t.name, t, t.player), market: t.kind, home: t.home, away: t.away, provider: t.provider, books: Object.fromEntries(t.books || [[t.provider, t.odds], ...t.list.map((q) => [q.provider, q.odds])]) })) };
  }
  // Nowe pozycje w sekcji: jej ikona w lewym menu podryguje, dopóki ktoś nie otworzy sekcji. Co już widział, pamięta przeglądarka, osobno dla każdego konta. Pierwsze wejście tylko zapamiętuje stan.
  const NEW_IN = { tips: () => (state.loaded && !state.failed ? state.tips.filter(notStarted).map((t) => t.id) : null), "market-edge": () => vb.data?.differences?.items?.map(edgeVote), value: () => vb.data?.late?.items?.map((i) => "late|" + i.id),
    dropping: () => dp.data?.events?.flatMap((e) => (e.drops || []).map((d) => dropId(e, d))) };
  const seenKey = () => "owltips-seen:" + state.session.user.id, seenList = () => { try { return JSON.parse(localStorage.getItem(seenKey()) || "{}") || {}; } catch { return {}; } };
  const keepSeen = (all) => { try { localStorage.setItem(seenKey(), JSON.stringify(all)); } catch { /* bez pamięci przeglądarki ikony nie podrygują */ } };
  function showNew() {
    const all = state.session ? seenList() : {}; let first = false;
    for (const [name, list] of Object.entries(NEW_IN)) {
      const ids = state.session ? list() : null; if (state.session && !ids) continue; if (ids && !all[name]) { all[name] = ids; first = true; }
      const on = !!ids && ids.some((id) => !all[name].includes(id)), a = document.querySelector('.user-nav [data-nav="' + name + '"]'); if (!a) continue;
      a.classList.toggle("is-new", on); const note = a.querySelector(".sr-only"); if (on && !note) a.insertAdjacentHTML("beforeend", '<span class="sr-only">, ' + "novedades" + '</span>'); else if (!on) note?.remove();
    }
    if (first) keepSeen(all);
  }
  /** Sekcja jest otwarta i narysowana: wszystko, co w niej jest, uznajemy za przeczytane. */
  function sectionSeen(...names) {
    if (!state.session || !names.includes(currentView)) return; const ids = NEW_IN[currentView]?.(); if (!ids) return;
    const all = seenList(), old = all[currentView] || []; if (ids.some((id) => !old.includes(id)) || !all[currentView]) { all[currentView] = [...ids, ...old.filter((id) => !ids.includes(id))].slice(0, 600); keepSeen(all); } showNew();
  }
  window.addEventListener("owltips:tips", showNew);
  // Pozycja, która zeszła z listy: dane z chwili kciuka zapisał serwer.
  function goneRow(m) {
    const section = m.id.split("|")[0], base = { id: m.id, vote: m.id, league: leagueOf(m.sport, m.competition, null, m.competition), sport: m.sport, home: m.home, away: m.away, start: m.start, big: "", provider: m.provider || "", odds: m.odds, list: [], gone: true };
    if (section === "edge") return { ...base, name: edgeName(m), kind: edgeKind(m) };
    if (section === "late") return { ...base, name: shortBet(m.label), kind: marketName(m.market_name) };
    const e = { sport: m.sport, home_player: m.home, away_player: m.away }, d = { market: { canonical_market_id: m.market, canonical_line: m.line }, selection: m.selection }; return { ...base, name: dropName(e, d), kind: DO_MARKET[m.market] || "" };
  }
  // Po rozpoczęciu typ czeka tu tylko na wynik: rozliczony znika od razu, a nierozliczony najpóźniej 3 dni po starcie. Głos zostaje i liczy się do skuteczności (właściciel, 30.12.2026, 23:55).
  const waiting = (t) => !notStarted(t) && t.status !== "settled" && !t.result && Date.now() - Date.parse(t.start) < 3 * 864e5;
  /** „Moje typy”: wszystko z moim kciukiem, w górę albo w dół. Przy kursie, który się zmienił, jest ta zmiana. */
  function drawMine() {
    const host = $("#mine-list"); if (!host || !state.session) return; const who = state.session.user.id;
    if (ov.who !== who || !state.loaded) return setHtml(host, loadingBox('<div class="me-grid">' + SKEL.cards(4) + '</div>', "Cargando pronósticos…"));
    const moved = window.OwlWatch?.changes() || {}, mine = (id) => !!ov.data[id]?.[2], rows = oddsRows().filter((t) => mine(t.vote)), listed = new Set(rows.map((t) => t.vote));
    for (const m of ov.mine || []) if (mine(m.id) && !listed.has(m.id) && Date.parse(m.start) > Date.now()) rows.push(goneRow(m));
    const note = (id, gone) => { const c = moved[id]; return (c ? "<p class=\"mine-ch\">Cuota: <b>" + esc(odd(c[0])) + TO + esc(odd(c[1])) + '</b> <em class="' + (c[1] > c[0] ? "up" : "dn") + '">' + pctText(Math.abs((c[1] - c[0]) / c[0] * 100), c[1] > c[0] ? "+" : "−") + '</em></p>' : "") + (gone ? '<p class="mine-ch">' + (NO_BOOKS ? "Ya no está en la lista." : "Ya no está en la lista. Cuota del momento en que pulsaste el pulgar.") + '</p>' : ""); };
    const cell = (id, html, gone) => '<div class="mine-i">' + html + note(id, gone) + '</div>', group = (name, cls, list) => (list.length ? '<h2 class="mine-t">' + name + '</h2><div class="' + cls + '">' + list.join("") + '</div>' : "");
    const tips = state.tips.filter((t) => t.my), odds = (p) => rows.filter((t) => t.vote.startsWith(p)).sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).map((t) => cell(t.vote, oddsCard(t), t.gone));
    const html = group("Pronósticos", "grid", tips.filter(notStarted).map((t) => cell(t.id, card(t)))) + group("Market Edge", "me-grid", odds("edge|")) + group("Value Bets", "me-grid", odds("late|")) + group("Dropping odds", "me-grid", odds("drop|")) + group("Ya empezados", "grid", tips.filter(waiting).slice(0, 12).map((t) => cell(t.id, card(t))));
    const rowsAt = [...host.querySelectorAll(":scope>.mine-t")].map((h) => [h.textContent, h.nextElementSibling.scrollLeft]); // odświeżenie nie cofa przesuniętego wiersza
    setHtml(host, html || "<div class=\"placeholder\">Aún no tienes pronósticos. Pulsa el pulgar junto a un pronóstico o una cuota y aparecerá aquí.</div>");
    host.querySelectorAll(":scope>.mine-t").forEach((h) => { const at = rowsAt.find(([n]) => n === h.textContent)?.[1]; if (at) h.nextElementSibling.scrollLeft = at; });
  }
  $("#mine-list")?.addEventListener("click", (e) => {
    if (e.target.closest(".vote,.thumb")) return; const c = e.target.closest(".card[data-id]"); if (c) { R.go("tip-" + c.dataset.id); return; }
    const b = e.target.closest("[data-edge]") || e.target.closest(".me.on .me-r")?.querySelector("[data-edge]"); if (!b) return; const id = b.dataset.edge, on = !opened.has(id); opened[on ? "add" : "delete"](id);
    b.closest(".me").classList.toggle("on", on); b.setAttribute("aria-expanded", String(on)); b.setAttribute("aria-label", on ? "Ocultar cuotas" : "Comparar cuotas"); b.previousElementSibling.inert = !on;
  });
  $("#mine-list")?.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches(".card[data-id]")) R.go("tip-" + e.target.dataset.id); });
  window.addEventListener("owltips:tips", () => { if (currentView === "mine") drawMine(); });
  wireCards("ts", render, load); wireCards("vb", drawValue, loadValue); wireCards("lb", drawValue, loadValue);

  function renderHome() { loadNews(false); }

  // ---------- Dashboard (właściciel, 28.12.2026, 09:32): powitanie, typ dnia, kalendarz wyników, najnowsze kontuzje. Tylko po zalogowaniu ----------
  // Typ dnia i liczby do kalendarza podaje GET /dashboard; konto Free dostaje same liczby, bez typu dnia.
  const dash = { data: null, news: {}, newsFailed: {}, adding: false, chart: null, months: {}, month: null, monthFailed: false, at: 0, who: null, busy: false, failed: {}, asked: null };
  const setHtml = (el, html) => { if (el && el._html !== html) { el._html = html; el.innerHTML = html; } };
  const plusMinus = (v, dp, unit) => (v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + num1(Math.abs(v).toFixed(dp)) + unit);
  function dashDay() {
    const box = $("#db-day"), d = dash.data; if (!box) return;
    if (!d) return setHtml(box, dash.failed.data ? failed("No se han podido cargar los pronósticos.", "dash") : loadingBox(SKEL.cards(1), "Cargando pronósticos…"));
    if (!d.premium) return setHtml(box, "<div class=\"db-none\"><p>Los votos de los usuarios eligen el pronóstico del día. Lo verás con Premium.</p><a class=\"db-btn\" href=\"/premium\">Ver Premium</a></div>");
    if (!d.tip) return setHtml(box, "<div class=\"db-none\"><p>No hay pronósticos publicados. Los nuevos aparecerán aquí.</p></div>");
    if (!state.loaded || state.loading) return setHtml(box, loadingBox(SKEL.cards(1), "Cargando pronósticos…"));
    const t = state.tips.find((x) => x.id === d.tip.id);
    if (!t) { if (dash.asked !== d.tip.id && !state.failed) { dash.asked = d.tip.id; load(); return; } return setHtml(box, failed("No se han podido cargar los pronósticos.", "tips")); }
    setHtml(box, card({ ...t, result: d.tip.result || t.result }));
  }
  /** Moja skuteczność (właściciel, 28.12.2026, 17:01 i 17:36): liczby i wykres z własnych kciuków. Trafiony to w górę przy wygranym zakładzie albo w dół przy przegranym. */
  const record = (w, l) => "{w}W – {l}L".replace("{w}", w).replace("{l}", l); // dymek na wykresie i w kalendarzu (18:11); czytnik ekranu dostaje pełny opis z datą
  function dashMine() {
    const box = $("#db-mine"), d = dash.data, m = d?.mine; if (!box) return; $("#db-chart").hidden = $("#db-chart-pick").hidden = !m?.votes; if (!m?.votes) setHtml($("#db-mine-t"), "Acierto");
    if (!d) return setHtml(box, dash.failed.data ? failed("No se pudieron cargar las estadísticas.", "dash") : loadingBox('<ol class="tile-list">' + SKEL.rows(3) + '</ol>', "Cargando estadísticas…"));
    if (!m?.votes) return setHtml(box, '<div class="db-none"><p>' + (m?.waiting ? "Pendientes de resultado: {n}".replace("{n}", m.waiting) : "Pulsa el pulgar en un pronóstico o en una cuota. Tras el partido verás aquí tu acierto.") + '</p></div>');
    dashDays(m);
  }
  /**
   * Zakres (właściciel, 28.12.2026, 17:36): „Ogólnie” albo miesiąc, w którym są rozliczone typy. Nagłówek i wykres dotyczą wybranego zakresu.
   * Wykres liniowy (29.12.2026, 19:02): oś Y do 100%, oś X to wszystkie dni miesiąca, a w „Ogólnie” miesiące, najwyżej 12 ostatnich.
   * Linia to stan narastająco: (trafione − nietrafione) / wszystkie. Same trafione dają 100%, po równo 0%, przewaga nietrafionych schodzi pod zero. Oś ma zawsze od −50% do 100%, a poniżej −50% schodzi do −100%.
   * Póki jest tylko jeden miesiąc z typami, na start wybrany jest on, bo „Ogólnie” miałoby jeden punkt.
   */
  function dashDays(mine) {
    const sel = $("#db-chart-month"), all = Object.entries(mine.days || {}).filter(([, [hit, miss]]) => hit + miss).sort(([a], [b]) => a.localeCompare(b)), months = [...new Set(all.map(([d]) => d.slice(0, 7)))].reverse(), pick = dash.chart ?? (months.length === 1 ? months[0] : ""), key = months.includes(pick) ? pick : "";
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: zone() }).format(new Date()), year = today.slice(0, 4), fmtAt = (at, opt) => new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", ...opt }).format(new Date(at.padEnd(10, "-15") + "T12:00:00Z"));
    setHtml(sel, "<option value=\"\" data-all=\"Total\">Mes</option>" + months.map((k) => '<option value="' + k + '">' + esc(k.slice(0, 4) === year ? monthName(k).replace(/ .*/, "") : monthName(k)) + '</option>').join("")); sel.value = key;
    const rows = all.filter(([d]) => d.startsWith(key)), hits = key ? rows.reduce((n, [, x]) => n + x[0], 0) : mine.hits, votes = key ? rows.reduce((n, [, x]) => n + x[0] + x[1], 0) : mine.votes;
    setHtml($("#db-mine-t"), "Acierto {p} %".replace("{p}", Math.round(hits / votes * 100)) + '<small>' + "Balance" + " " + record(hits, votes - hits) + '</small>'); setHtml($("#db-mine"), "");
    const sum = {}; rows.forEach(([d, [hit, miss]]) => { const x = sum[key ? d : d.slice(0, 7)] ||= [0, 0]; x[0] += hit; x[1] += miss; });
    const [y, mo] = (key || months.at(-1) || today).split("-").map(Number), last = rows.at(-1)?.[0] || today, end = last > today ? last : today;
    const slots = key ? Array.from({ length: new Date(Date.UTC(y, mo, 0)).getUTCDate() }, (_, i) => key + "-" + String(i + 1).padStart(2, "0")) : []; if (!key) for (let n = y * 12 + mo - 1, stop = Number(end.slice(0, 4)) * 12 + Number(end.slice(5, 7)) - 1; n <= stop; n++) slots.push(Math.floor(n / 12) + "-" + String(n % 12 + 1).padStart(2, "0"));
    let h = 0, l = 0; const pts = slots.map((at) => { const x = sum[at]; if (x) { h += x[0]; l += x[1]; } return { at, day: x, h, l, v: h + l && at <= end ? Math.round((h - l) / (h + l) * 100) : null }; }).slice(-12 * (key ? 3 : 1));
    const min = pts.some((x) => x.v < -50) ? -100 : -50, pos = (v) => (100 - v) / (100 - min) * 100, at = (i) => (i + .5) / pts.length * 100, pct = (v) => (v < 0 ? "−" : "") + Math.abs(v) + "%", ticks = []; for (let v = 100; v >= min; v -= 25) ticks.push(v);
    const label = (x) => (key ? String(Number(x.at.slice(8))) : fmtAt(x.at, { month: "short" })), shown = (i) => !key || !i || (i + 1) % 5 === 0;
    const text = (x) => "{d}: acertados {h}, fallados {m}".replace("{d}", fmtAt(x.at, key ? { day: "numeric", month: "long" } : { month: "long", year: "numeric" })).replace("{h}", x.day[0]).replace("{m}", x.day[1]);
    // Wygląd ze zrzutu właściciela (29.12.2026, 19:25): gładka linia przez dni z typami, pod nią zanikające tło, siatka co 25% i co 5 dni, ostatni punkt świeci.
    const dots = pts.map((x, i) => (x.day && x.v != null ? [at(i), pos(x.v)] : null)).filter(Boolean), path = smooth(dots), newest = pts.reduce((n, x, i) => (x.day && x.v != null ? i : n), -1);
    setHtml($("#db-days"), '<div class="dc" role="img" aria-label="' + esc(pts.filter((x) => x.day).map(text).join("; ")) + '"><div class="dc-y">' + ticks.map((v) => '<span>' + pct(v) + '</span>').join("") + '</div><div class="dc-x" style="--z:' + pos(0) + '%"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="dc-g" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0"/><stop offset="1"/></linearGradient></defs>'
      + '<path class="gr" d="' + ticks.filter((v) => v).map((v) => "M0 " + pos(v).toFixed(2) + "H100").join("") + pts.map((x, i) => (shown(i) ? "M" + at(i).toFixed(2) + " 0V100" : "")).join("") + '"/>'
      + (dots.length > 1 ? '<path class="ar" d="' + path + "L" + dots.at(-1)[0].toFixed(2) + " 100L" + dots[0][0].toFixed(2) + ' 100Z"/><path class="ln" d="' + path + '"/>' : "") + '</svg>'
      + pts.map((x, i) => '<div' + (x.v == null ? "" : ' title="' + pct(x.v) + " · " + record(x.h, x.l) + '"') + '>' + (x.day && x.v != null ? '<i' + (i === newest ? ' class="now"' : "") + ' style="top:' + pos(x.v).toFixed(2) + '%"></i>' : "") + (shown(i) ? '<span>' + esc(label(x)) + '</span>' : "") + '</div>').join("") + '</div></div>');
  }
  /** Gładka krzywa przez punkty (Fritsch-Carlson): między dwoma dniami nigdy nie wychodzi ponad wyższy ani poniżej niższego. */
  function smooth(p) {
    const n = p.length; if (n < 2) return ""; const dx = [], m = [], t = []; for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
    const f = (v) => v.toFixed(2); return "M" + f(p[0][0]) + " " + f(p[0][1]) + p.slice(1).map(([x, y], i) => "C" + f(p[i][0] + dx[i] / 3) + " " + f(p[i][1] + t[i] * dx[i] / 3) + " " + f(x - dx[i] / 3) + " " + f(y - t[i + 1] * dx[i] / 3) + " " + f(x) + " " + f(y)).join("");
  }
  $("#db-chart-month")?.addEventListener("change", (e) => { dash.chart = e.target.value; dashMine(); });
  // Miesiąc wybiera się w nagłówku kafelka; raz pobrany zostaje do odświeżenia Dashboardu.
  const monthName = (key) => { const t = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(key + "-15T12:00:00Z")); return t.charAt(0).toUpperCase() + t.slice(1); };
  const SPORT_NAME = { football: "Fútbol", tennis: "Tenis", nba: "NBA", euroleague: "Euroliga", nhl: "NHL", f1: "Fórmula 1", nfl: "NFL", cs2: "CS2" };
  /**
   * Kalendarz wyników (właściciel, 28.12.2026, 18:01, zamiast „Wczorajszych typów” i kafelka miesiąca): kwadrat na każdy dzień wybranego miesiąca, osobno redakcja i społeczność.
   * Kolor to trafione minus nietrafione: na plus limonkowy, 0 neutralny, na minus ciemny. Dzień bez rozliczonych typów ma tylko obrys.
   */
  function dashMonth() {
    const box = $("#db-cal"), sel = $("#db-month"), d = dash.data; if (!box || !sel) return; const keys = d?.months || [], key = dash.month || d?.calendar?.key, now = dash.months[key], today = new Intl.DateTimeFormat("sv-SE", { timeZone: zone() }).format(new Date());
    setHtml(sel, keys.map((k) => '<option value="' + esc(k) + '">' + esc(k.slice(0, 4) === today.slice(0, 4) ? monthName(k).replace(/ .*/, "") : monthName(k)) + '</option>').join("") || "<option>…</option>"); if (key) sel.value = key; sel.disabled = keys.length < 2;
    if (!now) return setHtml(box, dash.failed.data || dash.monthFailed ? failed("No se pudieron cargar las estadísticas.", dash.monthFailed ? "month" : "dash") : loadingBox('<ol class="tile-list">' + SKEL.rows(4) + '</ol>', "Cargando estadísticas…"));
    const days = now[$("#db-side").value] || {}, at = (n) => key + "-" + String(n).padStart(2, "0"), utc = (n) => new Date(at(n) + "T12:00:00Z"), [y, m] = key.split("-").map(Number), size = new Date(Date.UTC(y, m, 0)).getUTCDate();
    // Tydzień zaczyna się w poniedziałek, w wersji United States w niedzielę.
    const lead = (utc(1).getUTCDay() + (siteLang()[0] === "us" ? 0 : 6)) % 7, f = (opt) => new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", ...opt }), week = Array.from({ length: 7 }, (_, i) => f({ weekday: "short" }).format(utc(8 - lead + i)).replace(".", ""));
    setHtml(box, '<div class="cal"><div class="cal-w" aria-hidden="true">' + week.map((x) => '<span>' + esc(x) + '</span>').join("") + '</div><ol>' + Array.from({ length: size }, (_, i) => { const x = days[at(i + 1)], name = f({ day: "numeric", month: "long" }).format(utc(i + 1)), net = x ? x[0] - x[1] : 0;
      const text = x ? "{d}: acertados {h}, fallados {m}".replace("{d}", name).replace("{h}", x[0]).replace("{m}", x[1]) + (x[2] ? ", " + "nulas {n}".replace("{n}", x[2]) : "") : name;
      return '<li class="' + (!x ? "" : net > 0 ? "plus" : net < 0 ? "minus" : "even") + (at(i + 1) === today ? " now" : "") + '"' + (i ? "" : ' style="grid-column-start:' + (lead + 1) + '"') + (x ? ' title="' + record(x[0], x[1]) + '"' : "") + '><span aria-hidden="true">' + (i + 1) + '</span><span class="sr-only">' + esc(text) + '</span></li>'; }).join("") + '</ol></div>');
  }
  async function loadMonth() {
    const key = dash.month, who = dash.who; dash.monthFailed = false; dashMonth(); if (!key || dash.months[key]) return;
    try { const m = (await request("/dashboard?tz=" + encodeURIComponent(zone()) + "&month=" + key)).calendar; if (dash.who === who) dash.months[key] = m; } catch { if (dash.month === key) dash.monthFailed = true; }
    dashMonth();
  }
  $("#db-month")?.addEventListener("change", (e) => { dash.month = e.target.value; loadMonth(); });
  $("#db-side")?.addEventListener("change", dashMonth);
  /** Wiadomości na Dashboardzie: użytkownik sam wybiera kafelki, także „Wszystkie wiadomości” (właściciel, 29.12.2026, 9:27). W każdym trzy najnowsze. Wybór jest na koncie (news_tiles).
      „noall” w zapisie znaczy, że „Wszystkie wiadomości” usunięto; bez niego kafelek jest pierwszy. */
  const NEWS_TILE = 3, TILE_NAME = { ...NEWS_TOPIC, ...Object.fromEntries(NEWS_BOX) }, topicsOf = (v) => (Array.isArray(v) ? [...new Set(v)].filter((t) => t === "noall" || Object.hasOwn(TILE_NAME, t)) : []);
  const newsTiles = () => { const t = preferences.newsTiles; return [...(t.includes("noall") ? [] : ["all"]), ...t.filter((k) => k !== "noall")]; }, tileName = (k) => (k === "all" ? "Todas las noticias" : TILE_NAME[k]);
  function dashNews() {
    const box = $("#db-news"); if (!box) return; const mine = newsTiles(), left = ["all", ...Object.keys(TILE_NAME)].filter((t) => !mine.includes(t)), adding = dash.adding || !mine.length;
    const tile = (key, name) => { const items = dash.news[key]; return '<article class="db-tile"><header><h2>' + name + '</h2>' + '<button type="button" class="db-x" data-news-off="' + key + '" aria-label="' + "Quitar categoría: {n}".replace("{n}", name) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + '</header><div class="db-rows">'
      + (!items ? (dash.newsFailed[key] ? failed("No se han podido cargar las noticias.", "dash") : loadingBox('<ol class="tile-list">' + SKEL.rows(NEWS_TILE) + '</ol>', "Cargando noticias…")) : items.length ? items.map((n) => newsCard(n)).join("") : "<div class=\"db-none\"><p>No hay noticias.</p></div>") + '</div></article>'; };
    setHtml(box, mine.map((t) => tile(t, tileName(t))).join("") + (left.length ? '<div class="db-add">' + (mine.length ? '<button type="button" class="db-plus" aria-expanded="' + !!adding + "\" aria-label=\"Añadir categoría de noticias\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M12 5v14M5 12h14\"/></svg></button>" : "")
      + (adding ? '<div class="db-topics">' + left.map((t) => '<button type="button" data-news-on="' + t + '">' + tileName(t) + '</button>').join("") + '</div>' : "") + '</div>' : ""));
  }
  /** Pobiera brakujące kategorie; przy odświeżeniu wszystkie. */
  async function loadDashNews(all) {
    const who = dash.who, keys = newsTiles().filter((k) => all || !dash.news[k]); keys.forEach((k) => { delete dash.newsFailed[k]; }); dashNews();
    await Promise.all(keys.map(async (k) => { try { const d = await request(langQuery("/news/list" + (k === "all" ? "" : (Object.hasOwn(NEWS_TOPIC, k) ? "?topic=" : "?category=") + k))); if (dash.who === who) dash.news[k] = (d.items || []).slice(0, NEWS_TILE); } catch { if (dash.who === who) dash.newsFailed[k] = true; } }));
    if (dash.who === who) dashNews();
  }
  function setNewsTiles(next) { preferences.newsTiles = topicsOf(next); savePreferences({ news_tiles: preferences.newsTiles }); loadDashNews(false); }
  $("#db-news")?.addEventListener("click", (e) => {
    const box = $("#db-news"), on = e.target.closest("[data-news-on]"), off = e.target.closest("[data-news-off]");
    if (on) { dash.adding = false; { const k = on.dataset.newsOn, t = preferences.newsTiles; setNewsTiles(k === "all" ? t.filter((x) => x !== "noall") : [...t, k]); } (box.querySelector(".db-plus") || box.querySelector('[data-news-off="' + on.dataset.newsOn + '"]'))?.focus({ preventScroll: true }); }
    else if (off) { { const k = off.dataset.newsOff, t = preferences.newsTiles; setNewsTiles(k === "all" ? [...t, "noall"] : t.filter((x) => x !== k)); } (box.querySelector(".db-plus") || box.querySelector("[data-news-on]"))?.focus({ preventScroll: true }); }
    else if (e.target.closest(".db-plus")) { dash.adding = !dash.adding; dashNews(); box.querySelector(dash.adding && !e.detail ? "[data-news-on]" : ".db-plus")?.focus({ preventScroll: true }); }
  });
  const drawDash = () => { dashMine(); dashDay(); dashMonth(); dashNews(); };
  async function loadDashboard(again) {
    const who = state.session?.user?.id || null; if (!who) return; if (dash.who !== who) Object.assign(dash, { data: null, news: {}, newsFailed: {}, adding: false, chart: null, months: {}, month: null, monthFailed: false, at: 0, who, failed: {}, asked: null });
    if (again) dash.failed = {}; drawDash(); if (dash.busy || (!again && Date.now() - dash.at < 60000)) return; dash.busy = true;
    const [data] = await Promise.allSettled([request("/dashboard?tz=" + encodeURIComponent(zone())), loadDashNews(true)]);
    dash.busy = false; if (dash.who !== who) return; dash.at = Date.now(); dash.failed = { data: data.status === "rejected" };
    if (data.value) { dash.data = data.value; const m = data.value.calendar; dash.months = m ? { [m.key]: m } : {}; if (dash.month && !dash.months[dash.month]) loadMonth(); }
    if (dash.failed.data || Object.keys(dash.newsFailed).length) dash.at = 0; drawDash();
  }
  addEventListener("owltips:tips", () => { if (currentView === "dashboard") dashDay(); });
  $("#dashboard-view")?.addEventListener("click", (e) => {
    if (e.target.closest(".vote")) return; const c = e.target.closest(".card[data-id]"); if (c) R.go("tip-" + c.dataset.id);
  });
  // Logo prowadzi na owltips.app, czyli do Wiadomości (właściciel, 28.12.2026, 17:01), bez przeładowania strony.
  $("#dashboard-view")?.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches(".card[data-id]")) R.go("tip-" + e.target.dataset.id); });

  // ---------- Premium: porównanie planów; zakup w src/checkout.js, gdy serwer ma włączone płatności ----------
  // Ceny w USD do porównania planów. Kwotę zamówienia zawsze podaje serwer (billing.plans), więc zmiana ceny = zmiana w obu miejscach.
  // after: cena, która wchodzi po promocji na start (właściciel, 26.12.2026). Nie „stara cena”: nikt jeszcze tyle nie płacił.
  const PLANS = [
    { id: "month", name: "Premium mensual", price: 19, after: 29, per: "al mes" },
    { id: "year", name: "Premium anual", price: 99, per: "al año" },
    { id: "lifetime", name: "Premium de por vida", price: 199, after: 249, per: "para siempre" },
  ];
  // Korzyści Premium, takie same w każdym okresie, każda z ikoną (właściciel, 28.12.2026, 17:11).
  const PLAN_ROWS = [
    ["Pronósticos de la redacción", '<path d="M4 6.500A1.500 1.500 0 0 1 5.500 5h13A1.500 1.500 0 0 1 20 6.500V10a2 2 0 0 0 0 4v3.500a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500V14a2 2 0 0 0 0-4z"/><path d="M9 12.200l2.200 2.200L15.200 10"/>'],
    ["Alertas de Telegram", '<path d="M21 4L3 11.200l6 2.300L18 7l-6.800 7.700V20l3-3.600 3.800 2.800z"/>'],
    ["Análisis premium", '<path d="M4 4v16h16"/><path d="M7.500 15l4-4.500 3 2.500L20 7"/><path d="M15.800 7H20v4.200"/>'],
    ["Sin anuncios", '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>'], // właściciel, 29.12.2026, 8:30
  ];
  const usd = (v) => (v % 1 ? v.toFixed(2).replace(".", ",") : String(v)) + " $";
  // Osoba z Premium widzi ten sam cennik, a nad przyciskiem termin swojego dostępu (właściciel, 26.12.2026, 22:51).
  function premiumTerm() {
    if (!state.session || !isVip()) return ""; const end = Date.parse(state.profile?.premium_until || ""); if (!Number.isFinite(end)) return "";
    const days = Math.max(1, Math.ceil((end - Date.now()) / 864e5)), d = new Date(end).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: zone() });
    return (days === 1 ? "Válido 1 día más, hasta el {d}" : "Válido {n} días más, hasta el {d}").replace("{n}", days).replace("{d}", d);
  }
  // Dostęp bez końca z planu dożywotniego: nie ma czego przedłużać.
  const premiumForever = () => !!state.session && isVip() && !state.profile?.premium_until && !state.profile?.premium_by_role;
  function renderVip() {
    const host = $("#vip-view"); if (!host) return;
    const term = premiumTerm(), month = PLANS[0].price, year = PLANS[1].price, save = Math.round((1 - year / (month * 12)) * 100);
    // Wygląd według projektu właściciela (27.12.2026, 10:24). Dopisek „Cena po promocji”, „Ważne bez daty końca” i linia usunięte przez właściciela (10:38).
    const off = (v) => '<span class="plan-save">−' + v + '%</span>';
    const top = (p) => p.after ? "<s><span class=\"sr-only\">Precio tras la oferta: </span>" + usd(p.after) + '</s>' + off(Math.round((1 - p.price / p.after) * 100)) : save > 0 ? off(save) : "";
    host.innerHTML = "<h1 class=\"sr-only\">Comparación de planes</h1><div class=\"plans\">" + PLANS.map((p) => '<article class="plan' + (p.id === "year" ? " plan-top" : "") + '"><h2 class="sr-only">' + p.name + '</h2>'
      + (p.id === "year" ? "<p class=\"plan-best\"><svg viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M3 7.500l4.600 3.600L12 4l4.400 7.100L21 7.500 19.300 17H4.700zM4.700 18.800h14.600V21H4.700z\"/></svg>La mejor opción</p>" : "")
      + '<p class="plan-off">' + top(p) + '</p><p class="plan-price"><b>' + usd(p.price) + '</b><span>' + p.per + (p.id === "year" ? '<small>' + usd(Math.round(year / 12 * 100) / 100) + " al mes</small>" : "") + '</span></p>'
      + (term ? '<p class="plan-term">' + (p.id === "lifetime" ? "" : esc(term)) + '</p>' : "")
      + '<button type="button" class="plan-btn plan-go" data-plan="' + p.id + '" disabled><span>' + (premiumForever() ? "Tienes Premium" : !!state.session && isVip() && p.id !== "lifetime" ? "Ampliar" : "Próximamente") + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>'
      + '<ul>' + PLAN_ROWS.map(([text, icon]) => '<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon + '</svg>' + text + '</li>').join("") + '</ul>'
      + '<svg class="plan-wave" viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90C70 84 130 56 200 0V26C140 66 80 86 0 90z"/><path d="M40 90C100 82 150 62 200 34V90z"/></svg></article>').join("") + '</div>'
      + "<p class=\"vip-foot\">Los pronósticos no garantizan ganar. Recuérdalo y juega con responsabilidad, 18+.</p>";
    window.OwlCheckout?.plans();
  }
  window.OwlCheckout?.init({ request, signedIn: () => !!state.session, isPremium: () => isVip(), forever: premiumForever, refreshProfile: async () => { await window.PredyktorAuth?.reloadProfile?.(); await refreshSession(); },
    login: (hash) => { if (!state.profileLoaded) return; R.replace("premium"); openLogin(null, R.toPath(hash)); } });

  // Dla powiadomień na stronie (src/notify.js): typy, opisy zakładów i odświeżenie bez ruszania widoku, który ktoś właśnie czyta.
  window.OwlPlatform = {
    tips: () => state.tips, signedIn: () => !!state.session, premium: () => !!state.session && isVip(),
    // Dla statystyk strony (src/stats.js): kto ogląda; null, dopóki nie wiadomo.
    plan: () => !state.profileLoaded || state.profileError ? null : !state.session ? "guest" : state.profile?.role === "admin" || state.profile?.editor || state.profile?.chat_mod ? "staff" : isVip() ? "premium" : "free", uid: () => state.session?.user?.id || "", me: () => state.profile?.display_name || "", ago, odd, book: (p) => BOOK[p] || p,
    chat: (d) => chatNews(d), watched: watchedOdds, bet: (t) => ({ title: tipShort(t).replace(/ wygra$/, ""), market: tipMarket(t), home: t.a, away: t.b }),
    reload: async () => {
      dp.at = 0; vb.at = 0; if (!state.session) return;
      window.dispatchEvent(new CustomEvent("owltips:odds", { detail: "fresh" }));
      try { const d = await request(langQuery("/tips?limit=100")); state.tips = (d.tips || []).map(normalize); state.community = d.community || state.community; } catch { return; }
      render(); // zawsze, także z innej sekcji: inaczej ikona Typów zapowiada nowy typ, a po wejściu lista jest stara (właściciel, 31.12.2026, 20:58)
      window.dispatchEvent(new Event("owltips:tips"));
    },
  };
  // Co minutę: typy, Market Edge, Value Bets i spadki kursów meczów, które właśnie się zaczęły, znikają bez odświeżania strony.
  const begun = (rows) => (rows || []).filter((e) => !(Date.parse(e.event_start) > Date.now())).length;
  const startedNow = () => [state.tips.filter((t) => !notStarted(t)).length, begun(dp.data?.events), begun(vb.data?.late?.items) + begun(vb.data?.differences?.items)];
  let startedCount = [];
  setInterval(() => {
    if (document.hidden || !state.loaded) return;
    const n = startedNow(), was = startedCount; startedCount = n;
    if (n[0] !== was[0]) render();
    if (n[1] !== was[1] && dp.data) drawDropping();
    if (n[2] !== was[2] && vb.data) drawValue();
  }, 60000);

  // ---------- szkielety ładowania i pojawianie się treści (22.12.2026) ----------
  const SKEL = {
    cards: (n = 6) => Array.from({ length: n }, () => '<div class="card skel-card" aria-hidden="true"><span class="skel skel-line w40"></span><span class="skel skel-line w80 h18"></span><span class="skel skel-line w60"></span><span class="skel skel-block"></span></div>').join(""),
    rows: (n = 5) => Array.from({ length: n }, () => '<li class="skel-row" aria-hidden="true"><span class="skel skel-dot"></span><span class="skel skel-line w70"></span></li>').join(""),
    lines: (n = 6) => Array.from({ length: n }, (_, i) => '<div class="skel-msg" aria-hidden="true"><span class="skel skel-line w20"></span><span class="skel skel-line ' + ["w70", "w50", "w80"][i % 3] + '"></span></div>').join(""),
  };
  const loadingBox = (inner, label) => '<div class="skel-wrap" role="status" aria-label="' + esc(label) + '">' + inner + '</div>';
  // Krótkie pojawienie się nowo wczytanej treści (bez animacji przy ograniczonym ruchu — CSS).
  function appear(el) { if (!el) return; el.classList.remove("appear"); void el.offsetWidth; el.classList.add("appear"); clearTimeout(el._appear); el._appear = setTimeout(() => el.classList.remove("appear"), 700); }

  // ---------- widoki i nawigacja ----------
  // 22.12.2026: płynna zmiana widoku (View Transitions; bez niej — natychmiast), pamięć przewinięcia listy typów,
  // fokus na nowym widoku dla klawiatury i czytników.
  let currentView = null, viewPath = null, canBack = false;
  // ---------- szczegóły typu w okienku (właściciel, 29.12.2026, 8:33 i 8:40) ----------
  // Adres /tips/<id> zostaje, więc działa link, odświeżenie i strzałka wstecz w przeglądarce.
  function tipBox(open) {
    const box = $("#tip-box"); if (!box || box.hidden === !open) return;
    if (open) { canBack = !!viewPath && viewPath !== location.pathname; box.hidden = false; const win = box.firstElementChild; setTimeout(() => { if (!box.hidden) win.focus({ preventScroll: true }); }); }
    else { box.hidden = true; chartObserver?.disconnect(); detail = tipTab = null; $("#detail-view").innerHTML = ""; }
  }
  function closeTip() { if (canBack) history.back(); else { R.replace("tips"); route(); } }
  { const box = $("#tip-box"); let outside = false; box?.addEventListener("pointerdown", (e) => { outside = e.target === box; });
    const pick = (b) => { tipTab = b.dataset.tipTab; box.querySelectorAll("[data-tip-tab]").forEach((x) => { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; const pane = $("#tp-" + x.dataset.tipTab); pane.hidden = !on; if (on) pane.scrollTop = 0; }); };
    box?.addEventListener("click", (e) => { const b = e.target.closest("[data-tip-tab]"); if (b) pick(b); });
    box?.addEventListener("keydown", (e) => { const b = e.target.closest("[data-tip-tab]"), step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!b || !step) return; e.preventDefault(); const all = [...box.querySelectorAll("[data-tip-tab]")], next = all[(all.indexOf(b) + step + all.length) % all.length]; pick(next); next.focus(); });
    box?.addEventListener("click", (e) => { if (e.target.closest(".tip-x") || (outside && e.target === box)) closeTip(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box && !box.hidden && openModals().pop() === box && !document.querySelector("dialog[open]")) closeTip(); }); }
  // Telefon: okno typu wysuwa się od dołu, a przeciągnięcie jego góry w dół zamyka je (właściciel, 29.12.2026, 13:22).
  { const box = $("#tip-box"), win = box?.firstElementChild; let from = null, dy = 0; const end = (close) => { if (from == null) return; from = null; win.style.transition = win.style.transform = ""; if (close && dy > 90) closeTip(); dy = 0; };
    win?.addEventListener("touchstart", (e) => { if (window.matchMedia("(max-width:42.5em)").matches && e.touches.length === 1 && e.target.closest(".tip-top")) { from = e.touches[0].clientY; dy = 0; } }, { passive: true });
    win?.addEventListener("touchmove", (e) => { if (from == null) return; dy = Math.max(0, e.touches[0].clientY - from); win.style.transition = "none"; win.style.transform = "translateY(" + dy + "px)"; }, { passive: true });
    win?.addEventListener("touchend", () => end(true)); win?.addEventListener("touchcancel", () => end(false)); }
  const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const VIEW_EL = { home: "#home-view", dashboard: "#dashboard-view", tips: "#list-view", rankings: "#tables-view", strategies: "#strategies-view", strategy: "#strategies-view", calculators: "#calculators-view",
    admin: "#admin-view", post: "#post-view", value: "#value-view", "market-edge": "#edge-view", dropping: "#dropping-view", mine: "#mine-view", help: "#help-view", vip: "#vip-view", settings: "#settings" };
  function showView(name) {
    const prev = currentView;
    if (prev === name) { showViewNow(name, prev); return; }
    if (prev && document.startViewTransition && !reducedMotion()) document.startViewTransition(() => showViewNow(name, prev)).ready.catch(() => {}); // przerwana animacja nie jest błędem
    else showViewNow(name, prev);
  }
  // Karta przeglądarki: „Owltips | Nazwa sekcji” w każdej sekcji (właściciel, 29.12.2026, 20:11, kolejność 22:16; zmienia „zawsze Owltips” z 25.12). Nazwy bierzemy z menu. Otwarty artykuł ma swój tytuł.
  const POST_TITLE = PAGE ? document.title : null, PAGE_PATH = PAGE ? location.pathname : null;
  const TAB_NAME = { mine: "#up-mine", settings: "#up-settings", admin: "#up-admin", editorial: "#up-editorial" };
  function viewTitle(name) {
    const learn = /^strateg/.test(name) ? window.OwlStrategies : name === "calculators" ? window.OwlCalc : null, id = /^#(?:strategy|calculator)-(.+)$/.exec(R.hash)?.[1]; let title = "";
    try { title = learn && id ? learn.meta(id).title : $(TAB_NAME[name === "admin" && /^#editorial/.test(R.hash) ? "editorial" : name] || '[data-nav="' + (name === "strategy" ? "strategies" : name) + '"]')?.textContent.trim(); } catch {}
    return title ? "Owltips" + " | " + title : "Owltips";
  }
  function showViewNow(name, prev) {
    viewPath = PREMIUM.test(R.hash) ? null : location.pathname;
    currentView = name; document.title = POST_TITLE && location.pathname === PAGE_PATH && (name === "post" || name === PAGE.section) ? POST_TITLE : viewTitle(name);
    $("#list-view").hidden = name !== "tips";
    const homeView = $("#home-view"); if (homeView) homeView.hidden = name !== "home";
    const dashView = $("#dashboard-view"); if (dashView) dashView.hidden = name !== "dashboard";
    const tablesView = $("#tables-view"); if (tablesView) tablesView.hidden = name !== "rankings";
    const strategiesView = $("#strategies-view"); if (strategiesView) strategiesView.hidden = name !== "strategies" && name !== "strategy";
    const calcView = $("#calculators-view"); if (calcView) calcView.hidden = name !== "calculators";
    const adminView = $("#admin-view"); if (adminView) adminView.hidden = name !== "admin";
    const sub = $("#admin-subnav"); if (sub) sub.hidden = name !== "admin";
    const postView = $("#post-view"); if (postView) postView.hidden = name !== "post";
    const valueView = $("#value-view"); if (valueView) valueView.hidden = name !== "value";
    const edgeView = $("#edge-view"); if (edgeView) edgeView.hidden = name !== "market-edge";
    const droppingView = $("#dropping-view"); if (droppingView) droppingView.hidden = name !== "dropping";
    const mineView = $("#mine-view"); if (mineView) mineView.hidden = name !== "mine";
    const helpView = $("#help-view"); if (helpView) helpView.hidden = name !== "help";
    const vipView = $("#vip-view"); if (vipView) vipView.hidden = name !== "vip";
    const setView = $("#settings"); if (setView) setView.hidden = name !== "settings";
    if (CARDS_VIEW[prev] && prev !== name) filtersToUrl(CARDS_VIEW[name]);
    if (prev === "settings" && name !== "settings") leaveSettings();
    $("#up-settings")?.toggleAttribute("aria-current", name === "settings"); if (name === "mine") $("#up-mine")?.setAttribute("aria-current", "page"); else $("#up-mine")?.removeAttribute("aria-current");
    if (mobileNav.matches) chatShow(false); // na telefonie czat zasłania całą stronę
    const activeNav = name === "strategy" ? "strategies" : name;
    document.querySelectorAll("[data-nav]").forEach((a) => { if (a.dataset.nav === activeNav) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    if (!$("#cfg-menu")?.matches(":popover-open")) closeMenu(); // wybór w Konfiguracji odświeża widok, ale na telefonie zostawia menu
    sectionSeen(name);
    if (prev === name) return;
    window.scrollTo(0, 0);
    const viewEl = $(VIEW_EL[name] || ""); 
    if (prev && viewEl) { if (!viewEl.hasAttribute("tabindex")) viewEl.setAttribute("tabindex", "-1"); viewEl.focus({ preventScroll: true }); }
  }
  // 28.12.2026, 17:11 (decyzja właściciela): Typy, Market Edge, Value Bets i Dropping odds dla każdego konta; w Premium typy redakcji i szczegóły typu. Rankingi dla każdego.
  // Gość z takim linkiem trafia na logowanie i wraca, konto Free na ekran Premium. To tylko wygoda; danych odmawia serwer (User API, czat).
  const PREMIUM = /^#tip-/, MEMBERS = /^#(tips|market-edge|value|dropping|dashboard|my-tips)$/;
  // Panel admina i Redakcja (25.12.2026): ta sama konsola, dwa zestawy zakładek. Panel admina tylko dla admina, Redakcja także dla Redaktora.
  const canPanel = (area) => !!state.session && (state.profile?.role === "admin" || (area === "editorial" && !!state.profile?.editor));
  // Strategie i kalkulatory mają też własne adresy dla wyszukiwarek: /<język>/strategies/…, /<język>/calculators/… (właściciel, 27.12.2026, 22:29).
  const calcHelpers = () => ({ href: learnHref, fractional: fractionalOdds, odd, format: preferences.oddsFormat });
  const learnHref = (kind, id) => "/" + PAGE_LANG + "/" + (kind.startsWith("strateg") ? "strategies" : "calculators") + (id ? "/" + id : "");
  const ADMIN_HASH = /^#(admin|editorial)(?:-([a-z-]+))?$/;
  function route() {
    if (!PREMIUM.test(R.hash)) tipBox(false);
    window.OwlCheckout?.leave(); // odliczanie i odpytywanie zamówienia tylko na jego ekranie
    // Artykuł, z którego ktoś wrócił strzałką pod inny adres bez sekcji: treść jest po stronie serwera, więc strona wczytuje się od nowa.
    if (PAGE && !PAGE.section && !R.hash && location.pathname !== PAGE_PATH) { location.reload(); return; }
    if ((MEMBERS.test(R.hash) || PREMIUM.test(R.hash)) && !state.session) { if (state.profileLoaded) { const back = location.pathname; R.replace(""); if (!currentView) route(); openLogin(null, back); } return; }
    if (PREMIUM.test(R.hash) && state.session && state.profileError) { showView("home"); renderHome(); return; } // plan nieznany przez awarię: adres zostaje, sekcja otworzy się po wczytaniu konta
    if (PREMIUM.test(R.hash) && !state.profileLoaded) return; // plan jeszcze nieznany, widok otworzy się po wczytaniu profilu
    if (PREMIUM.test(R.hash) && !isVip()) R.replace("premium");
    if (R.hash === "#value" && state.profileLoaded && !state.profileError && !seesBooks()) R.replace("market-edge");
    // Artykuł, kategoria i dział są wyrenderowane na serwerze; bez hasha zostajemy na nich.
    if (PAGE && location.pathname === PAGE_PATH) {
      if (PAGE.section === "calculators") window.OwlCalc?.show(PAGE.id, calcHelpers());
      if (PAGE.section === "strategies" && currentView) $("#strategies-view").innerHTML = PAGE.id ? window.OwlStrategies.detail(PAGE.id, learnHref) : window.OwlStrategies.catalogue(learnHref); if (PAGE.section === "strategies") window.OwlStrategies.center($("#strategies-view"));
      showView(PAGE.section || "post"); return;
    }
    const strategyMatch = R.hash.match(/^#strategy-([a-z0-9-]+)$/i), learn = window.OwlStrategies;
    if (strategyMatch) {
      const html = learn?.detail(strategyMatch[1], learnHref);
      if (!html) { R.go("strategies"); return; }
      $("#strategies-view").innerHTML = html;
      showView("strategy"); learn.center($("#strategies-view"));
    }
    else if (R.hash === "#strategies") { $("#strategies-view").innerHTML = learn ? learn.catalogue(learnHref) : '<div class="empty">' + "No se ha podido cargar la biblioteca de estrategias." + '</div>'; showView("strategies"); learn?.center($("#strategies-view")); }
    else {
      const m = R.hash.match(/^#tip-([0-9a-f-]{36})$/i);
      if (m) openDetail(m[1]);
      else if (/^#rankings(-[a-z0-9-]+)?$/.test(R.hash)) { showView("rankings"); loadTable(R.hash.slice(10)); }
      else if (ADMIN_HASH.test(R.hash)) {
        const [, area, view] = ADMIN_HASH.exec(R.hash);
        if (!canPanel(area)) { if (state.profileLoaded) R.go(""); return; }
        showView("admin");
        window.PredyktorAdminConsole?.show(view || null, area);
      }
      else if (/^#calculators?(-[a-z-]+)?$/.test(R.hash)) { window.OwlCalc?.show(R.hash.replace(/^#calculators?-?/, ""), calcHelpers()); showView("calculators"); }
      else if (R.hash === "#dashboard") { showView("dashboard"); loadDashboard(); }
      else if (R.hash === "#help") showView("help");
      else if (R.hash === "#my-tips") { showView("mine"); window.OwlWatch?.read(); drawMine(); if (state.session && Date.now() - ov.at > 120000) freshOdds(); }
      else if (R.hash === "#tips") { showView("tips"); sectionSeen("tips"); }
      else if (R.hash === "#value" || R.hash === "#market-edge") { showView(R.hash.slice(1)); loadValue(); }
      else if (R.hash === "#dropping") { showView("dropping"); loadDropping(); }
      else if (R.hash === "#premium") { renderVip(); showView("vip"); }
      else if (window.OwlCheckout?.match(R.hash)) { showView("vip"); window.OwlCheckout.open(R.hash); }
      else if (/^#settings(-(profile|notifications|referrals|security|account|config))?$/.test(R.hash)) { if (!state.session) { if (state.profileLoaded) R.go(""); return; } const part = R.hash.split("-")[1]; showView("settings"); showSettings(part); }
      else { showView("home"); renderHome(); }
    }
  }
  window.addEventListener("owltips:route", route);
  document.querySelectorAll("[data-nav]").forEach((a) => a.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const h = R.fromPath(a.getAttribute("href")) || ""; if (!h && PAGE) { if (!langCookie()) document.cookie = "owltips-lang=" + PAGE_LANG + "; path=/; max-age=31536000; samesite=lax" + (location.protocol === "https:" ? "; secure" : ""); /* lista w języku czytanego artykułu */ location.assign("/news"); return; } if (R.hash === h) route(); else R.go(h); }));
  // Funkcje panelu admina w lewym menu (budowane przez src/admin-console.js).
  $("#admin-subnav")?.addEventListener("click", (e) => { const a = e.target.closest("[data-admin-view]"); if (!a) return; e.preventDefault(); closeMenu(); const h = R.fromPath(a.getAttribute("href")); if (R.hash === h) route(); else R.go(h); });

  // Okienko otwarte myszą i zamknięte klawiszem Escape oddaje fokus ikonie. Przeglądarka rysuje wtedy niebieską ramkę, bo ostatni był klawisz (właściciel, 28.12.2026, 11:48).
  // Ramka wraca przy pierwszym Tab, czyli dla osób, które poruszają się klawiaturą.
  const QUIET = ".side-foot .nav-btn,.top-login,#menu-open,.card[data-id],.post-tip";
  document.addEventListener("click", (e) => { if (e.detail) e.target.closest?.(QUIET)?.classList.add("quiet"); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Tab") document.querySelectorAll(".quiet").forEach((b) => b.classList.remove("quiet")); }, true);

  // ---------- formularz kontaktowy w Pomocy (28.12.2026, 11:18) ----------
  // Ochrona przed botami: Cloudflare Turnstile (właściciel, 29.12.2026, 20:02). Wczytuje się dopiero, gdy ktoś zaczyna pisać, i zwykle nic nie pokazuje. Żeton sprawdza serwer.
  const human = { id: null, load: null, wait: [] };
  function humanLoad() {
    return human.load ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.onerror = () => { human.load = null; s.remove(); no(Error("captcha")); };
      s.onload = () => { human.id = window.turnstile.render("#ct-human", { sitekey: "0x4AAAAAAHIKYIzjcWpl4F1L", appearance: "interaction-only", size: "flexible", theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light", language: PAGE_LANG === "us" ? "en" : PAGE_LANG,
        callback: (t) => human.wait.splice(0).forEach((f) => f(t)), "error-callback": () => { human.wait.splice(0).forEach((f) => f("")); return true; } }); ok(); }; document.head.append(s); });
  }
  /** Żeton albo pusty tekst, gdy przez 25 sekund nie ma potwierdzenia. */
  const humanToken = async () => { await humanLoad(); return window.turnstile.getResponse(human.id) || new Promise((ok) => { human.wait.push(ok); setTimeout(ok, 25000, ""); }); };
  $("#contact")?.addEventListener("focusin", () => { humanLoad().catch(() => {}); }, { once: true });
  $("#contact")?.addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target, email = $("#ct-email"), text = $("#ct-text"), msg = $("#ct-msg"), send = f.querySelector(".ct-send"); if (send.disabled) return;
    const say = (t, bad, field) => { msg.textContent = t; msg.classList.toggle("bad", !!bad); for (const x of [email, text]) { x.toggleAttribute("aria-invalid", x === field); if (x === field) x.setAttribute("aria-describedby", "ct-msg"); else x.removeAttribute("aria-describedby"); } field?.focus(); };
    if (!email.value.trim() || !email.checkValidity()) return say("Escribe un correo electrónico válido.", true, email); if (text.value.trim().length < 10) return say("Escribe al menos 10 caracteres.", true, text);
    send.disabled = true; say("Enviando…");
    try {
      const captcha = await humanToken(); if (!captcha) return say("No hemos podido confirmar que eres una persona. Inténtalo de nuevo o escribe a support@owltips.app.", true);
      const res = await fetch(USER_API + "/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email.value.trim(), message: text.value.trim(), website: f.website.value, lang: PAGE_LANG, captcha }) }), d = await res.json().catch(() => ({}));
      if (res.ok) { text.value = ""; say("Enviado. Responderemos al correo que has indicado."); }
      else if (d.error === "invalid_email") say("Escribe un correo electrónico válido.", true, email);
      else if (d.error === "captcha") say("No hemos podido confirmar que eres una persona. Inténtalo de nuevo o escribe a support@owltips.app.", true);
      else if (res.status === 429) say("Demasiados mensajes. Inténtalo mañana o escribe a support@owltips.app.", true);
      else throw Error();
    } catch { say("No se pudo enviar. Inténtalo de nuevo o escribe a support@owltips.app.", true); } finally { send.disabled = false; if (human.id !== null) window.turnstile?.reset(human.id); /* żeton działa raz */ }
  });
  // Rok w stopce zmienia się sam.
  { const p = document.querySelector("#foot p"), y = String(new Date().getFullYear()); if (p && y > "2026") p.firstChild.data = p.firstChild.data.replace("2026", y); }
  // Przycisk „do góry” (właściciel, 29.12.2026, 9:09): pojawia się po przewinięciu, bo menu przewija się ze stroną.
  { const up = $("#to-top"), show = () => { up.hidden = scrollY < 400; }; addEventListener("scroll", show, { passive: true }); show();
    up.addEventListener("click", () => { $("#main")?.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }); }); }
  // ---------- menu na telefonie ----------
  const side = $("#side");
  const mobileNav = window.matchMedia("(max-width:53.75em)");
  // Zamknięte menu na telefonie jest poza ekranem — nie może łapać fokusu (inert).
  const syncSide = () => { if (!side) return; const open = side.classList.contains("open"); side.inert = mobileNav.matches && !open; $("#menu-open")?.setAttribute("aria-expanded", String(open)); };
  function closeMenu() { const was = side?.classList.contains("open"); side?.classList.remove("open"); document.querySelector(".scrim")?.remove(); syncSide(); if (was) $("#menu-open")?.focus(); }
  $("#menu-open")?.addEventListener("click", () => { if (chatIsOpen) { chatShow(false); return; } side.classList.add("open"); const s = document.createElement("div"); s.className = "scrim"; s.addEventListener("click", closeMenu); document.body.appendChild(s); syncSide(); side.querySelector(".nav a:not([aria-disabled])")?.focus(); });
  // Na telefonie oba poziomy menu, konfiguracja i konto są w wysuwanym menu; te same elementy, tylko w innym miejscu.
  const topNav = $("#top-nav"), topRight = document.querySelector(".top-right"), subRow = document.querySelector(".sub-row"), userNav = document.querySelector(".user-nav"), sideFoot = document.querySelector(".side-foot");
  const placeNav = () => { if (!side || !topNav || !topRight) return; if (mobileNav.matches) side.append(topNav, userNav, sideFoot); else { topRight.before(topNav); subRow.append(userNav); $("#theme-btn").after(sideFoot); } const auth = $(".top-auth"); if (auth) (mobileNav.matches ? sideFoot.firstElementChild : topRight).append(auth); };
  // Logo: na telefonie prowadzi na stronę główną, czyli Wiadomości (właściciel, 29.12.2026, 15:06); na komputerze nie jest linkiem (9:15).
  const brand = document.querySelector(".top-row .brand"), brandLink = document.createElement("a"); brandLink.href = "/news"; brandLink.setAttribute("aria-label", "Owltips");
  brandLink.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (currentView === "home") window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }); else $("#top-nav [data-nav=home]")?.click(); });
  const placeLogo = () => { const mark = brand?.querySelector(".o-mark"); if (!mark) return; if (mobileNav.matches) { brand.removeAttribute("role"); brand.removeAttribute("aria-label"); brandLink.append(mark); brand.append(brandLink); } else { brand.append(mark); brandLink.remove(); brand.setAttribute("role", "img"); brand.setAttribute("aria-label", "Owltips"); } };
  mobileNav.addEventListener?.("change", () => { closeMenu(); placeNav(); placeLogo(); syncSide(); }); placeNav(); placeLogo(); syncSide();

  // Link „Przejdź do treści”: bez zmiany adresu (hash steruje widokami).
  $("#skip-link")?.addEventListener("click", (e) => { e.preventDefault(); $("#main")?.focus(); });

  // ---------- okna (22.12.2026): fokus zostaje w oknie, tło się nie przewija, po zamknięciu fokus wraca ----------
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const openModals = () => [...document.querySelectorAll(".modal")].filter((m) => !m.hidden);
  const modalReturn = new WeakMap();
  const modalObserver = new MutationObserver((records) => {
    for (const r of records) {
      const m = r.target;
      if (!m.hidden && !modalReturn.has(m)) modalReturn.set(m, document.activeElement);
      if (m.hidden && modalReturn.has(m)) { const el = modalReturn.get(m); modalReturn.delete(m); if (el && document.contains(el) && !openModals().length) el.focus?.({ preventScroll: true }); }
    }
    document.documentElement.classList.toggle("modal-open", openModals().length > 0);
  });
  document.querySelectorAll(".modal").forEach((m) => modalObserver.observe(m, { attributes: true, attributeFilter: ["hidden"] }));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const m = openModals().pop(); if (!m) return;
    const items = [...m.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null && !el.closest("[hidden]"));
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (!m.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // ---------- menu profilu i trzy zakładki ustawień ----------
  const upMenu = $("#up-menu"), upToggle = $("#up-toggle"), modal = $("#settings");
  const setMenu = (open) => { if (upMenu && upMenu.matches(":popover-open") !== open) upMenu.togglePopover(open); };
  // 26.12.2026, 18:19: jedna strona. Po lewej powiadomienia, po prawej profil. Adresy z dopiskiem (#settings-notifications, #settings-referrals) przewijają do swojej części.
  function showSettings(part) {
    const sv = $("#settings"); if (!sv) return;
    if (sv.dataset.shown !== "1") { sv.dataset.shown = "1"; window.dispatchEvent(new Event("owltips:alerts-open")); loadReferrals(); }
    const target = part && $("#settings-" + part); if (target) setTimeout(() => { if (currentView === "settings") target.scrollIntoView({ block: "start" }); }, 350);
  }
  // Czerwona kropka przy dzwonku: obserwowany kurs zmienił się, a dzwonek ani „Moje typy” nie były jeszcze otwarte (src/notify.js).
  function mineDots() {
    const on = !!state.session && !!window.OwlWatch?.unread(); document.querySelectorAll(".mine-dot").forEach((d) => { d.hidden = !on; });
    $("#bell-btn")?.setAttribute("aria-label", on ? "Notificaciones: una cuota que sigues ha cambiado" : "Notificaciones"); upToggle?.setAttribute("aria-label", $("#up-name")?.textContent || "Tu cuenta");
  }
  window.addEventListener("owltips:watch", () => { mineDots(); if (currentView === "mine") { window.OwlWatch?.read(); drawMine(); } });
  function openSettings(part) {
    setMenu(false); closeMenu();
    const h = "settings" + (part ? "-" + part : "");
    if (R.hash === "#" + h) route(); else R.go(h);
  }
  // Zostaje dla zgodności wywołań: opuszczenie widoku obsługuje showView.
  function closeSettings() {}
  function leaveSettings() { window.dispatchEvent(new Event("owltips:alerts-close")); delReset(); const sv = $("#settings"); if (sv) sv.dataset.shown = "0"; }
  // Awatar jest na dole lewego menu, pod konfiguracją (właściciel, 28.12.2026, 10:54). Klik obok i Escape zamykają okienko same (popover).
  $("#up-premium")?.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; setMenu(false); closeMenu(); }); // przejście robi wspólna obsługa [data-nav]
  $("#up-mine")?.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); setMenu(false); closeMenu(); if (R.hash === "#my-tips") route(); else R.go("my-tips"); });
  $("#up-settings")?.addEventListener("click", () => openSettings());

  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeSettings(); if (!upMenu?.matches(":popover-open")) closeMenu(); const l = $("#dd-list"); if (l) l.hidden = true; } });
  $("#up-admin")?.addEventListener("click", () => { setMenu(false); closeSettings(); closeMenu(); R.go("admin"); });
  $("#up-editorial")?.addEventListener("click", () => { setMenu(false); closeSettings(); closeMenu(); R.go("editorial"); });
  // Wyloguj → strona główna w widoku gościa.
  const leaveTo = (url) => window.OwlTransition ? window.OwlTransition.go(url) : location.replace(url);
  // Strona jest „zamrożona” od kliknięcia (bez przerysowania na widok gościa), potem płynne przejście.
  $("#up-logout")?.addEventListener("click", async () => { setMenu(false); window.OwlTransition?.freeze(); closeSettings(); closeMenu();
    try { await window.PredyktorAuth?.signOut?.(); }
    finally { leaveTo("/"); } });

  function applyAvatar(containerId, initialId, imageId, nick, url) {
    const initial = $("#" + initialId), image = $("#" + imageId);
    if (initial) initial.textContent = String(nick || "K").slice(0, 1).toUpperCase();
    let safeUrl = "";
    try {
      const parsed = new URL(String(url || "")); // pusty adres to brak obrazu, nie adres strony
      if (["https:", "http:"].includes(parsed.protocol)) safeUrl = parsed.href;
    } catch {}
    if (image) { image.hidden = !safeUrl; if (safeUrl) image.src = safeUrl; else image.removeAttribute("src"); }
    if (initial) initial.hidden = !!safeUrl;
  }
  // ---------- awatar (25.12.2026): jeden na konto, 150×150, przycinany tutaj; następny zastępuje poprzedni ----------
  (() => {
    const file = $("#ava-file"), dialog = $("#ava-dialog"), stage = $("#ava-crop"), img = $("#ava-img"), zoom = $("#ava-zoom"), save = $("#ava-save"); if (!file || !dialog || !stage) return;
    const SIDE = 150, view = { x: 0, y: 0, z: 1 }, fingers = new Map(); let gap = 0, url = "";
    const say = (text, err) => { const m = $("#ava-status"); m.textContent = text; m.dataset.error = String(!!err); }, note = (text) => { $("#ava-msg").textContent = text; };
    // Położenie liczymy w częściach koła, więc kadr nie zależy od jego wielkości na ekranie. Zdjęcie zawsze wypełnia całe koło.
    const size = () => { const k = view.z / Math.min(img.naturalWidth, img.naturalHeight); return [img.naturalWidth * k, img.naturalHeight * k]; };
    function draw() {
      const [w, h] = size(), keep = (v, side) => Math.max(-(side - 1) / 2, Math.min((side - 1) / 2, v)), S = stage.clientWidth;
      view.x = keep(view.x, w); view.y = keep(view.y, h);
      img.style.width = w * S + "px"; img.style.height = h * S + "px"; img.style.transform = "translate(-50%,-50%) translate(" + view.x * S + "px," + view.y * S + "px)";
    }
    function setZoom(z) { const next = Math.max(1, Math.min(4, z)), k = next / view.z; view.z = next; view.x *= k; view.y *= k; zoom.value = String(next); draw(); }
    const close = () => { dialog.hidden = true; if (url) URL.revokeObjectURL(url); url = ""; img.removeAttribute("src"); };
    const fail = (text) => { if (dialog.hidden) say(text, true); else note(text); };
    async function open(f) {
      if (!f) return; say(""); note("");
      if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return fail("Elige una foto JPG, PNG, WebP o GIF.");
      if (f.size > 20e6) return fail("La foto es demasiado grande. Elige un archivo de hasta 20 MB.");
      const next = URL.createObjectURL(f), test = new Image(); test.src = next;
      try { await test.decode(); } catch { URL.revokeObjectURL(next); return fail("No se ha podido abrir esta foto."); }
      if (url) URL.revokeObjectURL(url); url = next; img.src = next; await img.decode().catch(() => {});
      Object.assign(view, { x: 0, y: 0, z: 1 }); zoom.value = "1"; dialog.hidden = false; draw(); setTimeout(() => stage.focus(), 30);
    }
    const pick = () => { file.value = ""; file.click(); };
    // Duży awatar: bez zdjęcia od razu wybór pliku, ze zdjęciem małe menu „Zmień / Usuń”.
    const avaBtn = $("#set-avatar"), avaMenu = $("#ava-menu"), menuOpen = (on) => { avaMenu.hidden = !on; avaBtn.setAttribute("aria-expanded", String(on)); };
    avaBtn.addEventListener("click", () => { if (state.profile?.avatar) menuOpen(avaMenu.hidden); else pick(); });
    document.addEventListener("click", (e) => { if (!avaMenu.hidden && !e.target.closest(".ava-box")) menuOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !avaMenu.hidden) { menuOpen(false); avaBtn.focus(); } });
    $("#ava-pick").addEventListener("click", () => { menuOpen(false); pick(); }); $("#ava-other").addEventListener("click", pick); $("#ava-cancel").addEventListener("click", close);
    file.addEventListener("change", () => open(file.files?.[0]));
    dialog.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    window.addEventListener("resize", () => { if (!dialog.hidden) draw(); });
    zoom.addEventListener("input", () => setZoom(Number(zoom.value)));
    stage.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(view.z * Math.exp(-e.deltaY / 500)); }, { passive: false });
    stage.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); view.x += d[0] * .03; view.y += d[1] * .03; draw(); } else if (e.key === "+" || e.key === "=" || e.key === "-") { e.preventDefault(); setZoom(view.z * (e.key === "-" ? 1 / 1.1 : 1.1)); } });
    // Jeden palec albo mysz przesuwa, dwa palce powiększają.
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    stage.addEventListener("pointerdown", (e) => { stage.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) gap = spread(); });
    stage.addEventListener("pointermove", (e) => {
      const from = fingers.get(e.pointerId); if (!from) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size === 2) { const now = spread(); if (gap > 0) setZoom(view.z * now / gap); gap = now; return; }
      const S = stage.getBoundingClientRect().width; view.x += (e.clientX - from[0]) / S; view.y += (e.clientY - from[1]) / S; draw();
    });
    ["pointerup", "pointercancel"].forEach((n) => stage.addEventListener(n, (e) => fingers.delete(e.pointerId)));
    const blobOf = (c, type) => new Promise((done) => c.toBlob(done, type, .9));
    async function cut() {
      const [w, h] = size(), c = document.createElement("canvas"); c.width = c.height = SIDE;
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, SIDE, SIDE); g.imageSmoothingQuality = "high";
      g.drawImage(img, (.5 + view.x - w / 2) * SIDE, (.5 + view.y - h / 2) * SIDE, w * SIDE, h * SIDE);
      const webp = await blobOf(c, "image/webp"); return webp?.type === "image/webp" ? webp : blobOf(c, "image/jpeg"); // Safari nie zapisuje WebP
    }
    const changed = (avatar) => { state.profile = { ...(state.profile || {}), avatar }; renderUser(); };
    const ERR = { invalid_image: "No se ha podido guardar esta foto. Elige otra.", too_fast: "Espera unos segundos y vuelve a guardar." };
    save.addEventListener("click", async () => {
      save.disabled = true; note("Guardando…");
      try { const d = await request("/me/avatar", { method: "PUT", file: await cut() }); changed(d.avatar); close(); say("Avatar guardado."); }
      catch (err) { note(ERR[err.code] || "No se ha podido guardar el avatar. Inténtalo de nuevo."); }
      finally { save.disabled = false; }
    });
    $("#ava-remove").addEventListener("click", async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try { await request("/me/avatar", { method: "DELETE" }); changed(null); menuOpen(false); say("Avatar eliminado."); avaBtn.focus(); } catch { say("No se ha podido quitar el avatar. Inténtalo de nuevo.", true); }
      finally { b.disabled = false; }
    });
  })();

  // Lista czasu to same przesunięcia („UTC +1”, właściciel, 28.12.2026, 11:18). Pod każdym stoi prawdziwa strefa, więc zmiana czasu na letni działa dalej.
// Miasto obok każdej strefy (właściciel, 29.12.2026, 10:25).
  const ZONE_CITY = { "Pacific/Honolulu": "Honolulu", "America/Anchorage": "Anchorage", "America/Los_Angeles": "Los Angeles", "America/Denver": "Denver", "America/Chicago": "Chicago", "America/New_York": "Nueva York", "America/Halifax": "Halifax", "America/St_Johns": "San Juan de Terranova", "America/Sao_Paulo": "São Paulo", "Atlantic/Azores": "Azores", "Europe/London": "Londres", "Europe/Warsaw": "Varsovia", "Europe/Athens": "Atenas", "Europe/Istanbul": "Estambul", "Asia/Tehran": "Teherán", "Asia/Dubai": "Dubái", "Asia/Kabul": "Kabul", "Asia/Karachi": "Karachi", "Asia/Kolkata": "Nueva Delhi", "Asia/Kathmandu": "Katmandú", "Asia/Dhaka": "Daca", "Asia/Yangon": "Rangún", "Asia/Bangkok": "Bangkok", "Asia/Shanghai": "Shanghái", "Asia/Tokyo": "Tokio", "Australia/Adelaide": "Adelaida", "Australia/Sydney": "Sídney", "Pacific/Noumea": "Numea", "Pacific/Auckland": "Auckland" }, ZONES = Object.keys(ZONE_CITY);
  const zoneMinutes = (z) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date()).map((x) => [x.type, Number(x.value)])); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Date.now()) / 9e5) * 15; };
  const zoneLabel = (m) => "UTC " + (m < 0 ? "−" : "+") + Math.floor(Math.abs(m) / 60) + (m % 60 ? ":" + String(Math.abs(m) % 60).padStart(2, "0") : "");
  // Strefa urządzenia to „Auto”; każde inne przesunięcie jest na liście raz, od najmniejszego.
  const zoneOffset = (z) => { try { return zoneMinutes(z === "auto" ? deviceZone() : z); } catch { return 0; } };
  const autoZone = () => zoneOffset(preferences.timeZone) === zoneOffset("auto"); // to samo przesunięcie co w urządzeniu
  function zoneList() {
    const mine = zoneOffset("auto"), by = new Map(); for (const z of ZONES) { const m = zoneOffset(z); if (m !== mine && !by.has(m)) by.set(m, z); }
    return [["auto", zoneLabel(mine), "Auto"], ...[...by].sort((a, b) => a[0] - b[0]).map(([m, z]) => [z, zoneLabel(m), ZONE_CITY[z]])];
  }
  // Konfiguracja (właściciel, 29.12.2026, 9:27): poziom 1 to obecne wybory (flaga i język, motyw, strefa, format kursów).
  // Widać samą wartość: skrót i flaga (23:34), „UTC +1”, „1.91” (właściciel, 30.12.2026, 23:16). Pełną nazwę słyszy czytnik ekranu.
  // Pozycja: [wartość, to co widać, nazwa dla czytnika]. Flaga i ikona to gotowy HTML z tego pliku, reszta jest zwykłym tekstem.
  const CFG = {
    lang: { name: "Idioma", list: () => LANGS.filter((l) => l[4]).map((l) => [l[0], l[1] + '<span class="fi fi-' + l[2] + '" aria-hidden="true"></span>', l[3]]), now: () => siteLang()[0], set: (v) => setLang(v) },
    tz: { name: "Zona horaria", list: zoneList, now: () => (autoZone() ? "auto" : zoneList().find(([v]) => v !== "auto" && zoneOffset(v) === zoneOffset(preferences.timeZone))?.[0]), set: (v) => { preferences.timeZone = validZone(v) ? v : "Europe/Warsaw"; savePreferences({ timezone: preferences.timeZone }); render(); route(); } },
    odds: { name: "Formato de cuotas", list: () => [["dec", "1.91", "Decimal"], ["frac", "10/11", "Fraccionaria"], ["american", "−110", "Americana"]], now: () => preferences.oddsFormat, set: (v) => { preferences.oddsFormat = v; savePreferences({ odds_format: v }); render(); route(); } },
  };
  function renderSettingsPreferences() {
    const put = (el, html) => { if (el._html !== html) { el._html = html; el.innerHTML = html; } }, cell = (mark) => '<span class="cfg-m">' + mark + '</span>', label = (mark, name) => [name, mark.replace(/<[^>]+>/g, "")].filter(Boolean).join(" ");
    for (const [k, c] of Object.entries(CFG)) { const box = $("#cfg-" + k), row = document.querySelector('[data-cfg="' + k + '"]'); if (!box || !row) continue;
      const now = c.now(), list = c.list(), cur = (list.find(([v]) => v === now) || list[0]).slice(1); row.setAttribute("aria-label", c.name + ": " + label(...cur));
      put(row, cell(cur[0]));
      put(box, list.map(([v, mark, name]) => '<button type="button" data-v="' + esc(v) + '" aria-label="' + esc(label(mark, name)) + '"' + (v === now ? ' aria-current="true"' : "") + '>' + cell(mark) + '</button>').join("")); }
  }
  { const menu = $("#cfg-menu"), items = [...menu.querySelectorAll("[data-cfg]")], subOf = (b) => $("#cfg-" + b.dataset.cfg);
    // Poziom 2 otwiera się obok poziomu 1, z lewej, na wysokości klikniętego wiersza. Wybór opcji zamyka wszystko (właściciel, 30.12.2026, 23:42).
    const placeSub = () => { const b = items.find((x) => !subOf(x).hidden); if (!b) return; const s = subOf(b), m = menu.getBoundingClientRect(); s.style.left = Math.max(8, m.left - s.offsetWidth - 6) + "px"; s.style.top = Math.max(8, Math.min(b.getBoundingClientRect().top - 7, innerHeight - s.offsetHeight - 8)) + "px"; };
    const openSub = (b) => { items.forEach((x) => { const on = x === b; x.setAttribute("aria-expanded", String(on)); subOf(x).hidden = !on; }); if (b) { placeSub(); subOf(b).querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" }); } };
    const back = (b) => { openSub(null); b.focus({ preventScroll: true }); };
    const enter = (b, quiet) => { openSub(b); const now = subOf(b).querySelector("[aria-current]") || subOf(b).querySelector("button"); now?.focus({ preventScroll: true }); now?.classList.toggle("quiet", quiet); };
    window.addEventListener("resize", placeSub); window.addEventListener("scroll", placeSub, { passive: true });
    menu.addEventListener("click", (e) => {
      const row = e.target.closest("[data-cfg]"), o = e.target.closest("[data-v]");
      if (row) { if (subOf(row).hidden) enter(row, !!e.detail); else back(row); }
      else if (o) { const b = items.find((x) => subOf(x).contains(o)), same = o.hasAttribute("aria-current"); menu.hidePopover(); $("#cfg-btn").focus({ preventScroll: true }); $("#cfg-btn").classList.toggle("quiet", !!e.detail); if (!same) { CFG[b.dataset.cfg].set(o.dataset.v); renderSettingsPreferences(); } }
    });
    menu.addEventListener("keydown", (e) => {
      const open = items.find((b) => !subOf(b).hidden), row = e.target.closest("[data-cfg]");
      if (open && (e.key === "Escape" || (!row && e.key === "ArrowRight"))) { back(open); e.preventDefault(); e.stopPropagation(); return; }
      if (row && e.key === "ArrowLeft") { enter(row, false); e.preventDefault(); return; }
      const list = row ? items : [...e.target.closest(".cfg-sub")?.querySelectorAll("button") || []], at = list.indexOf(e.target), n = list.length, to = { ArrowDown: (at + 1) % n, ArrowUp: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to !== undefined && at >= 0) { list[to].focus(); e.preventDefault(); }
    });
    menu.addEventListener("toggle", (e) => { if (e.newState === "closed") openSub(null); else renderSettingsPreferences(); });
  }
  renderSettingsPreferences();
  // Ustawienia z konta nadpisują lokalne po zalogowaniu (na każdym urządzeniu te same).
  function applyAccountSettings(st) {
    if (!st) return;
    if (Array.isArray(st.news_tiles) && String(topicsOf(st.news_tiles)) !== String(preferences.newsTiles)) { preferences.newsTiles = topicsOf(st.news_tiles); if (currentView === "dashboard") loadDashNews(false); }
    // Język wybrany na innym urządzeniu; „pl-PL” to wartość domyślna konta, a nie wybór.
    if (!langCookie() && LANGS.some((l) => l[0] === st.locale && l[4])) { if (st.locale !== PAGE_LANG && !ON_NEWS) return setLang(st.locale, false); }
    // Pierwsze logowanie po zmianie: konto nie ma jeszcze zapisanego motywu — przenosimy lokalne preferencje na konto.
    if (st.theme == null) {
      const theme = root.dataset.theme === "dark" ? "dark" : "light";
      savePreferences({ odds_format: preferences.oddsFormat, timezone: preferences.timeZone, theme });
      return;
    }
    let changed = false;
    if (["dec", "frac", "american"].includes(st.odds_format) && st.odds_format !== preferences.oddsFormat) { preferences.oddsFormat = st.odds_format; changed = true; }
    if (validZone(st.timezone) && st.timezone !== preferences.timeZone) { preferences.timeZone = st.timezone; changed = true; }
    if (st.theme === "dark" || st.theme === "light") { applyTheme(st.theme === "dark"); try { localStorage.setItem("owltips-theme", st.theme); } catch {} }
    try { localStorage.setItem(PREF_KEY, JSON.stringify(preferences)); } catch {}
    renderSettingsPreferences();
    if (changed) { render(); route(); }
  }
  window.addEventListener("predyktor:profile", (e) => applyAccountSettings(e.detail?.settings));

  // ---------- program poleceń (22.12.2026) ----------
  // Link ?ref=Nick zapamiętujemy (30 dni); po zalogowaniu nowego konta zgłaszamy polecenie na serwerze (raz).
  (() => {
    try {
      const u = new URL(location.href), code = (u.searchParams.get("ref") || "").trim();
      if (/^[A-Za-z0-9]{3,24}$/.test(code)) {
        localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() }));
        u.searchParams.delete("ref"); history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
      }
    } catch {}
  })();
  async function claimReferral() {
    let saved = null; try { saved = JSON.parse(localStorage.getItem("owltips-ref") || "null"); } catch {}
    if (!saved?.code || !state.session) return;
    if (Date.now() - (saved.at || 0) > 30 * 86400e3) { try { localStorage.removeItem("owltips-ref"); } catch {} return; }
    try {
      const s = state.session;
      const r = await fetch(USER_API + "/referrals/claim", { method: "POST", cache: "no-store", headers: { accept: "application/json", "content-type": "application/json", authorization: "Bearer " + s.access_token }, body: JSON.stringify({ code: saved.code }) });
      if (r.status < 500) { try { localStorage.removeItem("owltips-ref"); } catch {} }
    } catch {}
  }
  window.addEventListener("predyktor:profile", () => { claimReferral(); });
  async function loadReferrals() {
    if (!state.session) return;
    try {
      const d = await request("/referrals");
      $("#ref-link").value = d.link || "Elige un apodo para obtener tu enlace";
      $("#ref-registered").textContent = String(d.registered || 0); $("#ref-rewarded").textContent = String(d.rewarded || 0);
      $("#ref-list").innerHTML = (d.items || []).map((i) => '<li><b>' + esc(i.nick) + '</b><span>' + esc(i.created_at ? new Date(i.created_at).toLocaleDateString("es-ES") : "") + '</span></li>').join("") || "<li class=\"ref-empty\">Nadie se ha registrado todavía con tu código.</li>";
      const by = $("#ref-by"); by.hidden = !d.referred_by; if (d.referred_by) by.textContent = "Te recomienda: " + d.referred_by;
    } catch {}
  }
  document.addEventListener("click", (e) => {
    // (Polecenia wczytuje showSettings)
    if (e.target.closest("#ref-copy")) {
      const v = $("#ref-link").value; if (!/^https:/.test(v)) return;
      navigator.clipboard?.writeText(v).then(() => { const b = $("#ref-copy"); b.textContent = "Copiado"; setTimeout(() => { b.textContent = "Copiar"; }, 1500); }).catch(() => { $("#ref-link").select(); });
    }
  });

  const PLAN = { free: "FREE", premium: "PREMIUM", pro: "PREMIUM", admin: "ADMIN" };
  function renderUser() {
    if (window.OwlTransition?.leaving) return;
    const logged = !!state.session;
    [["#up-admin", "admin"], ["#up-editorial", "editorial"]].forEach(([id, area]) => { const el = $(id); if (el) el.hidden = !canPanel(area); });
    if (logged || state.profileLoaded) {
      const root = document.documentElement, premium = logged && isVip();
      // Admin nie ma ograniczeń: także spoza krajów z bukmacherami widzi wszystko, z kursami z Polski (właściciel, 31.12.2026, 18:06).
      if (logged && NO_BOOKS && seesBooks()) { NO_BOOKS = false; delete root.dataset.books; } root.classList.toggle("guest", !logged); if (logged) root.classList.remove("entering");
      // Menu pokazuje sekcje Premium od pierwszej klatki następnej wizyty (skrypt w <head>). Sama klasa niczego nie odsłania.
      root.classList.toggle("acc-failed", logged && !!state.profileError); accountNotice();
      if (state.profileLoaded && !(logged && state.profileError)) { const was = root.classList.contains("premium"); root.classList.toggle("premium", premium); root.classList.toggle("sees-books", logged && seesBooks()); try { localStorage.setItem("owltips-plan", premium ? "premium" : "free"); } catch {} if (premium && (!was || !renderUser.told)) { renderUser.told = true; window.dispatchEvent(new Event("owltips:premium")); } }
    }
    if (logged) setTimeout(() => claimReferral(), 0);
    if (!logged) return;
    const p = state.profile || {}, known = !!state.profile;
    // Nigdy nie pokazujemy fragmentu e-maila jako nazwy — tylko pseudonim.
    const nick = p.display_name || "Tu cuenta";
    const plan = p.role === "admin" ? "admin" : (p.vip || p.plan === "premium" || p.role === "premium" ? "pro" : "free");
    // Tylko awatar z Owltips: zdjęcia z Google czy Discorda nie widzą inni, więc nie pokazujemy go też właścicielowi.
    applyAvatar("set-avatar", "set-avatar-initial", "set-avatar-img", nick, avaUrl(p.avatar));
    
    const email = $("#set-email"); if (email) email.textContent = state.session.user?.email || "—"; { const c = $("#ct-email"); if (c && !c.value) c.value = state.session.user?.email || ""; }
    if (known || state.profileError) { applyAvatar("up-avatar", "up-avatar-initial", "up-avatar-img", nick, avaUrl(p.avatar)); $("#up-name").textContent = nick; mineDots(); }
    
    $("#set-plan").textContent = !known ? "—" : plan === "pro" ? "Premium" : plan === "admin" ? "Admin" : "Free"; $("#set-plan-vip").hidden = !known || plan !== "free";
    const nickEl = $("#set-nick"); if (nickEl) nickEl.textContent = p.display_name || (known ? "sin definir" : "—");
    const delNick = $("#del-nick"); if (delNick) delNick.textContent = p.display_name || state.session.user?.email || "—";
    const delOpen = $("#del-open"), delDesc = $("#del-desc");
    if (delOpen) delOpen.hidden = p.role === "admin";
    if (delDesc && p.role === "admin") delDesc.textContent = "Una cuenta de administrador no se puede eliminar en los ajustes.";
    if (currentView === "vip" && !window.OwlCheckout?.match(R.hash)) renderVip();
  }

  // Konto się nie wczytało (26.12.2026): mówimy o tym wprost zamiast pokazywać plan Free.
  function accountNotice() {
    const box = $("#acc-fail"); if (!box) return; const why = state.session ? state.profileError : null; box.hidden = !why; if (!why) return;
    $("#acc-fail-text").textContent = why === "blocked" ? "Esta cuenta está bloqueada. Si es un error, escribe a support@owltips.app." : "No hemos podido cargar tu cuenta. Lo intentaremos de nuevo en un momento."; $("#acc-fail-retry").hidden = why === "blocked";
  }
  $("#acc-fail-retry")?.addEventListener("click", async (e) => { const b = e.currentTarget; b.disabled = true; try { await window.PredyktorAuth?.reloadProfile?.(); } catch { /* komunikat zostaje */ } finally { b.disabled = false; } });
  window.addEventListener("predyktor:profile-error", () => { if (state.profile) return; state.profileError = window.PredyktorAuth?.profileError?.() || null; renderUser(); });

  // ---------- usunięcie konta (22.12.2026) ----------
  const delExpected = () => String(state.profile?.display_name || state.session?.user?.email || "").trim().toLowerCase();
  function delReset() {
    const f = $("#del-form"); if (f) f.hidden = true;
    const o = $("#del-open"); if (o && state.profile?.role !== "admin") o.hidden = false;
    const i = $("#del-confirm"); if (i) i.value = "";
    const b = $("#del-submit"); if (b) b.disabled = true;
    const m = $("#del-msg"); if (m) { m.textContent = ""; m.dataset.error = "false"; }
  }
  $("#del-open")?.addEventListener("click", () => { $("#del-form").hidden = false; $("#del-open").hidden = true; setTimeout(() => $("#del-confirm")?.focus(), 20); });
  $("#del-cancel")?.addEventListener("click", delReset);
  $("#del-confirm")?.addEventListener("input", (e) => { $("#del-submit").disabled = !delExpected() || e.target.value.trim().toLowerCase() !== delExpected(); });
  $("#del-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = $("#del-confirm"), btn = $("#del-submit"), msg = $("#del-msg");
    if (input.value.trim().toLowerCase() !== delExpected()) return;
    btn.disabled = true; $("#del-cancel").disabled = true; msg.dataset.error = "false"; msg.textContent = "Eliminando cuenta…";
    try {
      await request("/me", { method: "DELETE", body: { confirm: input.value.trim() } });
      msg.textContent = "Tu cuenta ha sido eliminada.";
      chatDisconnect?.();
      try { localStorage.removeItem("owltips-ref"); } catch {}
      setTimeout(async () => { closeSettings(); delReset(); await window.PredyktorAuth?.signOutLocal?.(); R.go(""); }, 1200);
    } catch (err) {
      msg.dataset.error = "true";
      msg.textContent = err.code === "admin_cannot_delete" ? "Una cuenta de administrador no se puede eliminar en los ajustes."
        : err.code === "confirm_mismatch" ? "El apodo no coincide."
        : err.code === "auth_delete_failed" ? "Tus datos se han eliminado, pero no se ha podido borrar el acceso. Inténtalo en un momento."
        : "No se ha podido eliminar la cuenta. Inténtalo de nuevo.";
      btn.disabled = false;
    } finally { $("#del-cancel").disabled = false; }
  });
  $("#set-plan-vip")?.addEventListener("click", () => { closeSettings(); R.go("premium"); });


  // ---------- pseudonim ----------
  const NICK = /^[A-Za-z0-9]{3,24}$/;
  // Pseudonim ustawia się raz (21.12.2026) — okno tylko dla kont, które go jeszcze nie mają.
  function nicknameCheck() { if (state.session && state.profile && !state.profile.display_name) openNickname(true); }
  function openNickname(required) {
    const d = $("#nick-dialog"); if (!d) return;
    d.dataset.required = String(!!required);
    $("#nick-cancel").hidden = !!required;
    $("#nick-title").textContent = "Elige un apodo";
    $("#nick-input").value = state.profile?.display_name || "";
    $("#nick-msg").textContent = ""; $("#nick-terms-row").hidden = !!window.PredyktorAuth?.termsAccepted?.();
    d.hidden = false; setTimeout(() => $("#nick-input")?.focus(), 30);
  }
  $("#nick-cancel")?.addEventListener("click", () => { if ($("#nick-dialog").dataset.required !== "true") $("#nick-dialog").hidden = true; });
  $("#nick-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("#nick-input").value.trim(), msg = $("#nick-msg"), btn = $("#nick-save");
    if (!NICK.test(name)) { msg.textContent = "3–24 caracteres, solo letras A–Z y cifras, sin acentos, espacios ni símbolos."; msg.dataset.error = "true"; return; }
    const terms = !$("#nick-terms-row").hidden; if (terms && !$("#nick-terms").checked) { msg.textContent = document.documentElement.dataset.country === "us" ? "Confirma que tienes 21 años o más, que aceptas los términos y que has leído la política de privacidad." : "Confirma que eres mayor de edad, que aceptas los términos y que has leído la política de privacidad."; msg.dataset.error = "true"; $("#nick-terms").focus(); return; }
    btn.disabled = true; msg.textContent = "Guardando…"; msg.dataset.error = "false";
    try {
      if (terms) await window.PredyktorAuth.acceptTerms("2026-12-31-2");
      const d = await request("/me", { method: "PATCH", body: { display_name: name } });
      state.profile = { ...(state.profile || {}), ...(d.profile || {}), display_name: d.profile?.display_name || name };
      window.PredyktorAuth?.setProfile?.(state.profile);
      $("#nick-dialog").hidden = true; renderUser();
      if (chat.ws) { chatDisconnect(); chatConnect(); }
    } catch (err) {
      msg.dataset.error = "true";
      msg.textContent = err.code === "nickname_taken" ? "Ese apodo ya está en uso. Elige otro." : err.code === "nickname_locked" ? "El apodo no se puede cambiar." : err.code === "invalid_nickname" ? "3–24 caracteres, solo letras A–Z y cifras." : "No se ha podido guardar. Inténtalo de nuevo.";
    } finally { btn.disabled = false; }
  });

  // ---------- czat live (kanał ogólny, Mod i język strony; tylko 20 ostatnich wiadomości, maks. 100 znaków) ----------
  const CHAT_URL = "wss://predyktor-chat.psz3ola4.workers.dev/ws";
  // 22.12.2026: kanał Mod i rola Moderator; pamięć ostatnich wiadomości per kanał — po powrocie widać je od razu.
  const chat = { chan: "general", ws: null, msgs: [], cache: {}, open: false, retry: 0, timer: null, admin: false, mod: false, me: null, intended: false };
  const isMod = () => state.profile?.role === "admin" || !!state.profile?.chat_mod || chat.mod || chat.admin;
  const CHAT_ERR = { avatar_failed: "No se ha podido quitar el avatar. Inténtalo de nuevo.", banned: "Tienes bloqueada la escritura en el chat.", admin_only: "Solo un administrador puede hacer esto.", cannot_ban_admin: "No se puede bloquear a un administrador.", invalid_hours: "Indica un número de horas de 1 a 8760.", message_gone: "Ese mensaje ya ha desaparecido.", ban_failed: "No se ha podido aplicar el bloqueo.", too_fast: "Más despacio: un mensaje cada 3 segundos.", duplicate: "Ese mismo mensaje se envió hace un momento.", too_long: "Máximo 100 caracteres.", link_blocked: "Los enlaces y direcciones web están bloqueados en el chat.", code_blocked: "No se permiten fórmulas, código ni los caracteres < > { } ` \\.", empty: "Escribe un mensaje.", need_nickname: "Primero elige un apodo.", mod_only: "El canal Mod es solo para moderadores.", cannot_ban_mod: "Un moderador no puede bloquear a otro moderador.", cannot_mod_admin: "Un admin no necesita el rol de Moderador.", mod_failed: "No se ha podido cambiar el rol.", unauthorized: "Tu sesión ha caducado. Vuelve a iniciar sesión." };
  /** Nazwy i loga bukmacherów, „Porównaj kursy” i Value Bets (właściciel, 31.12.2026, 17:38): na razie tylko admin. Danych i tak odmawia serwer. */
  const seesBooks = () => state.profile?.role === "admin";
  const isVip = () => state.profile?.role === "admin" || !!state.profile?.vip || state.profile?.plan === "premium" || state.profile?.role === "premium";
  // Te same reguły co na serwerze (workers/chat/lib.ts) — tu tylko dla szybkiej podpowiedzi; decyduje serwer.
  const CHAT_TLD = "com|pl|net|org|io|app|me|gg|ly|co|info|bet|xyz|ru|ua|eu|uk|de|fr|es|it|nl|cz|sk|tv|link|site|online|club|top|vip|win|biz|us|cc|to|ws|su|live|shop|store|pro|casino|games|news|ai|dev|page|tk|ml|ga|cf|gq|cn|in|br|ca|au|se|no|fi|dk|at|ch|be|lt|lv|ee|ro|hu|bg|gr|tr|il|jp|kr|ir|ph|vn|id|my|sg|hk|tw|mx|ar|cl|za";
  const CHAT_LINK = [/[a-z][a-z0-9+.-]{1,15}:\/\//i, /\b(?:javascript|data|vbscript|file|mailto|tel|sms):/i, /\bwww\s*\./i, /[\p{L}\p{N}-]+\s*\.\s*[\p{L}]{2,}\s*\/\s*\S/iu,
    new RegExp("[\\p{L}\\p{N}-]{2,}\\s*(?:\\.|\\(\\s*(?:dot|kropka)\\s*\\)|\\[\\s*(?:dot|kropka)\\s*\\]|\\s(?:dot|kropka)\\s)\\s*(?:" + CHAT_TLD + ")(?![\\p{L}\\p{N}])", "iu"),
    /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+\.[\p{L}]{2,}/iu];
  const CHAT_CODE = [/[<>{}`\\]/, /\]\s*\(/, /^[=@]/, /^[+-]\s*[\p{L}(]/u, /\p{L}[\p{L}\p{N}_.]*\s*\([^)]*[;,][^)]*\)/u, /--|\/\*|\*\//,
    /\b(?:union\s+(?:all\s+)?select|select\s+.+\s+from|insert\s+into|delete\s+from|drop\s+(?:table|database)|update\s+\w+\s+set|alter\s+table|exec(?:ute)?\s*\(|or\s+['"]?\d+['"]?\s*=\s*['"]?\d+|sleep\s*\(|benchmark\s*\()/i, /\$\{|\{\{|<%|%>/];
  function chatBlocked(text) { const t = text.normalize("NFKC"); return CHAT_LINK.some((r) => r.test(t)) ? "link_blocked" : CHAT_CODE.some((r) => r.test(t)) ? "code_blocked" : null; }
  function chatNote(text, err) { const n = $("#chat-status"); if (n) { n.textContent = text || ""; n.dataset.error = String(!!err); } }
  function chatTabs() {
    const own = $("#chat-lang"), lang = siteLang(); if (own) { own.dataset.chan = "lang-" + lang[0]; own.textContent = lang[3]; own.lang = lang[0] === "us" ? "en-US" : lang[0]; }
    document.querySelectorAll("#chat-tabs [data-chan]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.chan === chat.chan));
      if (b.dataset.chan === "mod") b.hidden = !isMod();
    });
  }
  function chatRender() {
    const box = $("#chat-msgs"); if (!box) return; chatSeen();
    if (chat.chan === "mod" && !isMod()) { box.innerHTML = "<div class=\"placeholder\">Canal solo para moderadores.</div>"; return; }
    if (!chat.msgs.length) { box.innerHTML = chat.loading ? loadingBox(SKEL.lines(6), "Cargando mensajes…") : "<div class=\"placeholder\">No hay mensajes. Escribe el primero.</div>"; return; }
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    box.innerHTML = chat.msgs.map((m) => {
      const mine = chat.me && m.nick === chat.me;
      const color = AVA[Array.from(m.nick).reduce((a, c) => a + c.codePointAt(0), 0) % AVA.length];
      // Kolor pseudonimu zamiast etykiet: admin czerwony, Moderator zielony, VIP złoty, free zwykły.
      const nickCls = m.badge === "admin" ? "nick-admin" : m.badge === "mod" ? "nick-mod" : m.badge === "vip" ? "nick-vip" : "";
      // Admin i Moderator klikają nick innej osoby (menu: Zablokuj, u admina także Moderator); × usuwa wiadomość.
      const canAct = (chat.admin || chat.mod) && !mine && m.badge !== "admin" && (chat.admin || m.badge !== "mod");
      const canDel = (chat.admin || chat.mod) && (chat.admin || m.badge !== "admin");
      const time = new Date(m.ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: zone() });
      return '<div class="msg' + (mine ? " mine" : "") + '"><span class="ava" style="background:' + color + '">' + esc(Array.from(m.nick)[0].toUpperCase()) + avaImg(m.avatar) + '</span><div class="msg-body">'
        + (canAct ? '<button type="button" class="nick-btn ' + nickCls + '" data-nick-menu="' + Number(m.id) + '" data-nick="' + esc(m.nick) + '" data-badge="' + esc(m.badge || "") + '" aria-haspopup="menu">' + esc(m.nick) + '</button>' : '<b class="' + nickCls + '">' + esc(m.nick) + '</b>')
        + '<time>' + esc(time) + '</time>'
        + (canDel ? '<span class="msg-tools"><button class="msg-del" type="button" data-del="' + Number(m.id) + "\" aria-label=\"Borrar mensaje\" title=\"Borrar mensaje\">×</button></span>" : "") + '<p>' + esc(m.text) + '</p></div></div>';
    }).join("");
    if (atBottom || chat.justLoaded) { box.scrollTop = box.scrollHeight; chat.justLoaded = false; }
  }
  // ---------- czat ----------
  // Czat jest wyłączony, kod zostaje (właściciel, 29.12.2026, 8:57). Włączenie: true tutaj, reszta działa jak dawniej.
  const CHAT_ON = false; if (CHAT_ON) $("#chat-btn")?.removeAttribute("hidden");
  // Ikona czatu stoi w górnym menu obok konfiguracji, a okno otwiera się pod nią (właściciel, 29.12.2026, 8:45).
  const chatBox = $("#chat"), chatBtn = $("#chat-btn");
  // Okno wyrasta od swojej górnej krawędzi, pod ikoną czatu. Wartości w procentach, więc niezależnie od powiększenia strony.
  function chatOrigin() {
    const b = chatBtn.getBoundingClientRect(), w = chatBox.getBoundingClientRect(), r = 20; if (!w.width) return;
    const x = Math.max(r, Math.min(w.width - r, b.left + b.width / 2 - w.left)), p = (v, all) => (v / all * 100).toFixed(2) + "%";
    chatBox.style.setProperty("--from", "inset(0 " + p(w.width - x - r, w.width) + " " + p(w.height - 2 * r, w.height) + " " + p(x - r, w.width) + " round " + r + "px)");
  }
  let chatIsOpen = false;
  // Na telefonie, przy otwartym czacie, przycisk menu jest krzyżykiem i zamyka czat.
  function menuLabel() { $("#menu-open")?.setAttribute("aria-label", chatIsOpen && mobileNav.matches ? "Cerrar el chat" : "Abrir menú"); }
  mobileNav.addEventListener?.("change", () => menuLabel());
  function chatShow(on) {
    if (!chatBox || (on && (!CHAT_ON || !state.session)) || chatIsOpen === on) return;
    chatIsOpen = on; const calm = reducedMotion(), hadFocus = chatBox.contains(document.activeElement) || document.activeElement === document.body;
    chatBox.classList.remove("is-opening", "is-closing"); if (on) chatBox.hidden = false; if (chatBtn && !calm) chatOrigin();
    const done = () => { chatBox.classList.remove("is-opening", "is-closing"); if (!chatIsOpen) { chatBox.hidden = true; root.classList.remove("chat-on"); if (hadFocus) (mobileNav.matches ? $("#menu-open") : chatBtn)?.focus({ preventScroll: true }); } };
    chatBtn?.setAttribute("aria-expanded", String(on)); if (on) root.classList.add("chat-on"); menuLabel(); chatOpen(on); chatDots();
    if (on) { closeMenu(); (mobileNav.matches ? $("#menu-open") : $("#chat-input"))?.focus({ preventScroll: true }); }
    if (calm) return done();
    void chatBox.offsetWidth; chatBox.classList.add(on ? "is-opening" : "is-closing"); chatBox.onanimationend = (e) => { if (e.target === chatBox && !e.pseudoElement) done(); };
  }
  chatBtn?.addEventListener("click", () => chatShow(!chatIsOpen));
  // Kliknięcie poza oknem zamyka czat (właściciel, 28.12.2026, 11:34). Okienka otwarte z czatu (menu przy nicku, blokada, regulamin) do niego należą.
  document.addEventListener("pointerdown", (e) => { if (!chatIsOpen || !(e.target instanceof Element) || e.composedPath().some((x) => x === chatBox || x === chatBtn) || e.target.closest("#menu-open,#nick-menu,.modal,.ot-tip,.ntf-box")) return; chatShow(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && chatBox && !chatBox.hidden && $("#emoji-pop")?.hidden !== false && $("#nick-menu")?.hidden !== false && !openModals().length && (chatBox.contains(document.activeElement) || document.activeElement === chatBtn || document.activeElement === $("#menu-open"))) chatShow(false); }, true);
  // Czerwona kropka: numer ostatniego wpisu w kanale jest większy od numeru, który ta osoba już widziała. Oba trzyma serwer czatu, przychodzą połączeniem powiadomień (src/notify.js).
  const news = { last: {}, read: {} };
  const chatNew = (c) => (news.last[c] || 0) > (news.read[c] || 0);
  function chatDots() {
    const mine = CHAT_ON && state.session ? ["general", isMod() && "mod", "lang-" + siteLang()[0]].filter(Boolean) : [], any = mine.some(chatNew);
    document.querySelectorAll(".chat-dot").forEach((d) => { d.hidden = !any; }); chatBtn?.setAttribute("aria-label", any ? "Chat: mensajes nuevos" : "Chat");
    document.querySelectorAll("#chat-tabs [data-chan]").forEach((b) => b.classList.toggle("is-new", chatNew(b.dataset.chan)));
  }
  function chatSeen() {
    if (!chat.open || document.hidden || !chat.ws?.ready) return; const c = chat.chan, id = Math.max(news.last[c] || 0, ...chat.msgs.map((m) => m.id));
    if (id > (news.read[c] || 0)) { news.read[c] = id; window.OwlFeed?.({ type: "read", channel: c, id }); } chatDots();
  }
  function chatNews(d) {
    for (const [c, id] of Object.entries(d.last || {})) news.last[c] = Math.max(news.last[c] || 0, Number(id) || 0);
    if (d.last && d.read) for (const [c, id] of Object.entries(news.read)) if (id > (d.read[c] || 0)) window.OwlFeed?.({ type: "read", channel: c, id }); // przeczytane, gdy połączenie było zerwane
    for (const [c, id] of Object.entries(d.read || {})) news.read[c] = Math.max(news.read[c] || 0, Number(id) || 0);
    chatSeen(); chatDots();
  }
  document.addEventListener("visibilitychange", chatSeen);
  function chatOpen(on) {
    if (chat.open === on || (on && !state.session)) return; chat.open = on;
    if (on) { chat.justLoaded = true; chatConnect(); } else { chatDisconnect(); closeNickMenu(); }
  }
  function chatDisconnect() {
    chat.intended = false; clearTimeout(chat.timer);
    if (chat.ws) { try { chat.ws.onclose = null; chat.ws.close(1000); } catch {} chat.ws = null; }
  }
  function chatConnect() {
    if (!state.session) { chatOpen(false); return; }
    chatTabs(); chatDots();
    if (chat.ws && chat.ws.readyState <= 1 && chat.ws.channel === chat.chan) return;
    chatDisconnect(); chat.msgs = chat.cache[chat.chan] || []; chat.loading = !chat.msgs.length; chat.justLoaded = true; chatRender();
    if (chat.chan === "mod" && !isMod()) return;
    chat.intended = true; chatNote("Conectando…");
    let ws; try { ws = new WebSocket(CHAT_URL + "?channel=" + chat.chan); } catch { chatNote("El chat no está disponible temporalmente.", true); return; }
    ws.channel = chat.chan; chat.ws = ws;
    ws.onopen = async () => {
      let token = state.session?.access_token || null;
      if (!token) { try { token = (await window.PredyktorAuth?.getSession?.())?.access_token; } catch {} }
      // Bez ważnej sesji serwer niczego nie wysyła.
      if (token) ws.send(JSON.stringify({ type: "auth", token })); else ws.close(1000);
    };
    ws.onmessage = (ev) => {
      let d; try { d = JSON.parse(ev.data); } catch { return; }
      if (d.type === "history") { if (!ws.ready) { chat.msgs = d.messages || []; chat.cache[chat.chan] = chat.msgs; chat.loading = false; chat.justLoaded = true; chatRender(); } }
      else if (d.type === "ready") { ws.ready = true; chat.retry = 0; chat.me = d.nick; chat.admin = !!d.admin; chat.mod = !!d.mod; chatTabs(); chat.msgs = d.messages || []; chat.cache[chat.chan] = chat.msgs; chat.loading = false; chat.justLoaded = true; chatBanned(d.banned_until); if (!d.banned_until) chatNote(d.need_nickname ? CHAT_ERR.need_nickname : ""); chatRender(); }
      else if (d.type === "banned") chatBanned(d.until);
      else if (d.type === "ban_ok") { $("#ban-dialog").hidden = true; chatNote("Escritura bloqueada: " + d.nick + " durante " + d.hours + " h (hasta " + banTime(d.until) + ")."); }
      else if (d.type === "msg") { chat.msgs.push(d.message); chat.msgs = chat.msgs.slice(-20); chat.cache[chat.chan] = chat.msgs; chatRender(); }
      else if (d.type === "deleted") { chat.msgs = chat.msgs.filter((m) => m.id !== d.id); chat.cache[chat.chan] = chat.msgs; chatRender(); }
      else if (d.type === "badge") { chat.msgs.forEach((m) => { if (m.nick === d.nick && m.badge !== "admin") m.badge = d.badge; }); chatRender(); }
      else if (d.type === "avatar") { Object.values(chat.cache).concat([chat.msgs]).forEach((l) => l.forEach((m) => { if (m.nick === d.nick) m.avatar = d.avatar; })); chatRender(); }
      else if (d.type === "role") { chat.mod = !!d.mod; if (state.profile) state.profile.chat_mod = chat.mod; chatTabs(); chatRender(); chatNote(chat.mod ? "Ahora tienes el rol de Moderador." : "Se te ha retirado el rol de Moderador."); }
      else if (d.type === "mod_ok") chatNote((d.on ? "Rol de Moderador asignado a: " : "Rol de Moderador retirado a: ") + d.nick + ".");
      else if (d.type === "error") { if (d.error === "banned") chatBanned(d.until); else { chatNote(CHAT_ERR[d.error] || "No se ha podido enviar el mensaje.", true); const bm = $("#ban-msg"); if (bm && !$("#ban-dialog").hidden) bm.textContent = CHAT_ERR[d.error] || "No se ha podido aplicar el bloqueo."; } }
    };
    ws.onclose = (ev) => {
      if (chat.ws !== ws) return; chat.ws = null;
      if (ev.code === 4001) { chatNote(CHAT_ERR.unauthorized, true); return; }
      if (ev.code === 4003) { chatNote(CHAT_ERR.mod_only, true); return; }
      if (!chat.intended) return;
      const wait = Math.min(30000, 1000 * 2 ** chat.retry++);
      chatNote("Conexión interrumpida, reintentando…");
      chat.timer = setTimeout(() => { if (chat.open) chatConnect(); }, wait);
    };
  }
  $("#chat-tabs")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-chan]"); if (!b || b.dataset.chan === chat.chan) return;
    chat.chan = b.dataset.chan; chatNote(""); chatDisconnect(); chatConnect();
  });
  // Emotikony (podstawowy zestaw, bez sekwencji ZWJ — każda to 1–2 znaki z limitu 100).
  const EMOJI = ["😀","😂","😉","😍","😎","🤔","😅","😢","😡","😱","👍","👎","👏","🙌","🙏","💪","🔥","💰","🎾","🏆","✅","❌","⚡","🍀","🦉","❤️","👀","🤞","😴","🎯"];
  (() => {
    const pop = $("#emoji-pop"), btn = $("#emoji-btn"), input = $("#chat-input"); if (!pop || !btn || !input) return;
    pop.innerHTML = EMOJI.map((e) => '<button type="button" data-emoji="' + e + '" aria-label="' + e + '">' + e + '</button>').join("");
    const close = () => { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; btn.setAttribute("aria-expanded", String(!pop.hidden)); });
    pop.addEventListener("click", (e) => {
      const b = e.target.closest("[data-emoji]"); if (!b) return;
      const em = b.dataset.emoji, start = input.selectionStart ?? input.value.length, end = input.selectionEnd ?? start;
      if (Array.from(input.value).length + Array.from(em).length > 100) return;
      input.value = input.value.slice(0, start) + em + input.value.slice(end);
      const pos = start + em.length; input.focus(); input.setSelectionRange(pos, pos);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    document.addEventListener("click", (e) => { if (!pop.hidden && !e.target.closest(".emoji-wrap")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); const r = $("#chat-rules"); if (r) r.hidden = true; } });
  })();
  $("#chat-rules-btn")?.addEventListener("click", () => { $("#chat-rules").hidden = false; setTimeout(() => $("#chat-rules-close")?.focus(), 30); });
  $("#chat-rules-close")?.addEventListener("click", () => { $("#chat-rules").hidden = true; });
  $("#chat-input")?.addEventListener("input", (e) => { const n = Array.from(e.target.value).length; const c = $("#chat-count"); if (c) { c.textContent = n + "/100"; c.dataset.over = String(n > 100); } });
  $("#chat-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#chat-input"), text = input.value.trim();
    if (!text) return;
    if (Array.from(text).length > 100) { chatNote(CHAT_ERR.too_long, true); return; }
    if (!state.session) { openLogin(); return; }
    const blocked = chatBlocked(text);
    if (blocked) { chatNote(CHAT_ERR[blocked], true); return; }
    if (!state.profile?.display_name) { openNickname(true); return; }
    if (!chat.ws || chat.ws.readyState !== 1) { chatNote("Sin conexión con el chat, reintentando…", true); chatConnect(); return; }
    chat.ws.send(JSON.stringify({ type: "msg", text })); input.value = ""; $("#chat-count").textContent = "0/100"; chatNote("");
  });
  function banTime(iso) { return new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: zone() }); }
  // Ban dotyczy tylko pisania: czytanie zostaje, pole wiadomości jest zablokowane do końca bana.
  function chatBanned(until) {
    const active = until && Date.parse(until) > Date.now();
    const input = $("#chat-input"), btn = $("#chat-form button");
    if (input) { input.disabled = !!active; input.placeholder = active ? "Bloqueo de escritura hasta " + banTime(until) : "Escribe un mensaje…"; }
    if (btn) btn.disabled = !!active;
    if (active) { chatNote("Tienes bloqueada la escritura en el chat hasta " + banTime(until) + ".", true); clearTimeout(chat.banTimer); chat.banTimer = setTimeout(() => chatBanned(null), Math.min(2 ** 31 - 1, Date.parse(until) - Date.now() + 1000)); }
    else if (input && input.disabled === false && $("#chat-status")?.textContent.startsWith("Masz blokadę")) chatNote("");
  }
  // Menu nicku (admin, Moderator): Zablokuj; u admina także nadanie/odebranie roli Moderator.
  function closeNickMenu() { const m = $("#nick-menu"); if (m) m.hidden = true; }
  function openBan(id, nick) {
    const d = $("#ban-dialog"); d.dataset.id = id;
    $("#ban-nick").textContent = nick; $("#ban-hours").value = "24"; $("#ban-msg").textContent = "";
    d.hidden = false; setTimeout(() => $("#ban-hours").focus(), 30);
  }
  $("#chat-msgs")?.addEventListener("click", (e) => {
    if (!(chat.admin || chat.mod) || !chat.ws) return;
    const del = e.target.closest("[data-del]");
    if (del) { chat.ws.send(JSON.stringify({ type: "delete", id: Number(del.dataset.del) })); return; }
    const nb = e.target.closest("[data-nick-menu]");
    if (!nb) return;
    let menu = $("#nick-menu");
    if (!menu) { menu = document.createElement("div"); menu.id = "nick-menu"; menu.className = "nick-menu"; menu.setAttribute("role", "menu"); document.body.appendChild(menu); }
    const isModTarget = nb.dataset.badge === "mod";
    menu.setAttribute("aria-label", nb.dataset.nick); menu.dataset.id = nb.dataset.nickMenu; menu.dataset.nick = nb.dataset.nick; menu.dataset.on = String(!isModTarget);
    menu.innerHTML = "<button type=\"button\" role=\"menuitem\" data-act=\"ban\">Bloquear</button>"
      + (chat.admin ? '<button type="button" role="menuitem" data-act="mod">' + (isModTarget ? "Retirar rol de Moderador" : "Moderador") + '</button>' : "")
      + (chat.msgs.find((m) => m.id === Number(nb.dataset.nickMenu))?.avatar ? "<button type=\"button\" role=\"menuitem\" data-act=\"avatar\">Quitar avatar</button>" : "");
    const r = nb.getBoundingClientRect(), z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    menu.style.left = Math.round(r.left / z) + "px"; menu.style.top = Math.round(r.bottom / z + 4 + window.scrollY / z) + "px";
    menu.hidden = false; menu.querySelector("button")?.focus();
    e.stopPropagation();
  });
  document.addEventListener("click", (e) => {
    const item = e.target.closest("#nick-menu [data-act]");
    if (item) {
      const menu = $("#nick-menu");
      if (item.dataset.act === "ban") openBan(menu.dataset.id, menu.dataset.nick);
      else if (item.dataset.act === "mod" && chat.admin && chat.ws) chat.ws.send(JSON.stringify({ type: "set_mod", id: Number(menu.dataset.id), on: menu.dataset.on === "true" }));
      else if (item.dataset.act === "avatar" && chat.ws) chat.ws.send(JSON.stringify({ type: "avatar_remove", id: Number(menu.dataset.id) }));
      closeNickMenu(); return;
    }
    if (!e.target.closest("#nick-menu")) closeNickMenu();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNickMenu(); });
  $("#ban-presets")?.addEventListener("click", (e) => { const b = e.target.closest("[data-h]"); if (b) $("#ban-hours").value = b.dataset.h; });
  $("#ban-cancel")?.addEventListener("click", () => { $("#ban-dialog").hidden = true; });
  $("#ban-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const hours = Number($("#ban-hours").value);
    if (!Number.isInteger(hours) || hours < 1 || hours > 8760) { $("#ban-msg").textContent = CHAT_ERR.invalid_hours; return; }
    if (!chat.ws || chat.ws.readyState !== 1) { $("#ban-msg").textContent = "Sin conexión con el chat."; return; }
    $("#ban-msg").textContent = "Guardando…";
    chat.ws.send(JSON.stringify({ type: "ban", id: Number($("#ban-dialog").dataset.id), hours }));
  });

  // ---------- sesja ----------
  async function refreshSession() {
    try { state.session = await window.PredyktorAuth?.getSession?.() || null; } catch { state.session = null; }
    if (!state.session) { state.profile = null; state.profileError = null; } else if (!state.profileLoaded) route(); // newsy i ustawienia od razu, sekcje Premium po poznaniu planu
    if (state.session) { const p = await window.PredyktorAuth?.getProfile?.().catch(() => null) || null; state.profile = p; state.profileError = p ? null : window.PredyktorAuth?.profileError?.() || null; }
    state.profileLoaded = true;
    renderUser();
   
    if (currentView === "dropping") loadDropping(); else if (currentView === "value" || currentView === "market-edge") loadValue();
    if (!state.session) { chat.msgs = []; chat.cache = {}; chatShow(false); return; }
    nicknameCheck();
    if (ADMIN_HASH.test(R.hash)) route();
  }
  let reloadTimer = null;
  const reload = () => { if (window.OwlTransition?.leaving) return; clearTimeout(reloadTimer); reloadTimer = setTimeout(async () => { await refreshSession(); load(); }, 150); };
  // Przeładowanie tylko przy zmianie użytkownika (nie przy odświeżeniu tokenu po powrocie do karty).
  window.addEventListener("predyktor:auth", (e) => { const id = e.detail?.user?.id || null; if (id && state.session?.user?.id === id) return; reload(); });
  // 22.12.2026: po utracie sesji (wylogowanie, wygaśnięcie, usunięcie konta) strona wczytuje się od nowa w widoku gościa.
  window.addEventListener("predyktor:auth", (e) => {
    if (e.detail?.user || !state.session) return;
    let token = null; try { token = JSON.parse(localStorage.getItem("sb-aruivojpzsotaenoppti-auth-token") || "null"); } catch {}
    const q = new URLSearchParams(location.search);
    if (!token && !q.has("code") && q.get("auth") !== "reset-password") leaveTo("/");
  });
  window.addEventListener("predyktor:profile", (e) => { const late = !!state.profileError; state.profile = e.detail?.profile || state.profile; state.profileError = null; renderUser(); nicknameCheck();
    if (late) { load(); } if (late || ADMIN_HASH.test(R.hash)) route(); });
  renderUser();
  render();
  (async () => {
    for (let i = 0; i < 40 && !window.PredyktorAuth; i++) await new Promise((r) => setTimeout(r, 50));
    await refreshSession();
    route(); // widok od razu (ze szkieletem), dane dochodzą w tle
    load();
  })();
}
