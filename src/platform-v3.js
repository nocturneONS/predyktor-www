"use strict";
// OwlTips — platforma v3 (zatwierdzony projekt 19.12.2026): Typy, szczegóły typu, Community,
// panel użytkownika, jasny motyw domyślnie z przełącznikiem na ciemny.
// Dane: zalogowani — User API GET /tips (z market_odds), goście — publiczna historia typów.
// Głosowanie TAK/NIE, ranking i czat: w planie (przyciski nieaktywne do czasu wdrożenia API).
{
  const USER_API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const LOGO = (p) => "/assets/" + (p === "efortuna" ? "fortuna" : p) + ".webp";
  const BOOK = { sts: "STS", betclic: "Betclic", superbet: "Superbet", lvbet: "LV BET", betfan: "Betfan", efortuna: "Fortuna", fortuna: "Fortuna" };
  const DISC = [
    { id: "all", name: "Wszystkie" }, { id: "tennis", name: "Tenis" }, { id: "football", name: "Piłka nożna", soon: true },
    { id: "basketball", name: "Koszykówka", soon: true }, { id: "hockey", name: "Hokej", soon: true }, { id: "cs2", name: "CS2", soon: true },
  ];
  const TRENDING_MIN = 10;
  // Kody olimpijskie (tennis_players.country_code) → ISO 3166-1 alfa-2 dla flag-icons. RUS/BLR: flaga neutralna.
  const IOC = { USA:"us",FRA:"fr",ITA:"it",GER:"de",ESP:"es",ARG:"ar",AUS:"au",JPN:"jp",GBR:"gb",BRA:"br",CAN:"ca",CHN:"cn",CZE:"cz",POL:"pl",NED:"nl",BEL:"be",SUI:"ch",AUT:"at",SRB:"rs",CRO:"hr",SLO:"si",SVK:"sk",HUN:"hu",ROU:"ro",BUL:"bg",GRE:"gr",POR:"pt",SWE:"se",NOR:"no",DEN:"dk",FIN:"fi",UKR:"ua",KAZ:"kz",GEO:"ge",ARM:"am",TUR:"tr",ISR:"il",IND:"in",KOR:"kr",TPE:"tw",HKG:"hk",THA:"th",INA:"id",PHI:"ph",MAS:"my",SIN:"sg",VIE:"vn",CHI:"cl",COL:"co",PER:"pe",URU:"uy",PAR:"py",BOL:"bo",ECU:"ec",VEN:"ve",MEX:"mx",DOM:"do",PUR:"pr",RSA:"za",EGY:"eg",TUN:"tn",MAR:"ma",NZL:"nz",IRL:"ie",LAT:"lv",LTU:"lt",EST:"ee",BIH:"ba",MNE:"me",MKD:"mk",ALB:"al",CYP:"cy",MDA:"md",LUX:"lu",MON:"mc",UZB:"uz",QAT:"qa",KSA:"sa",UAE:"ae",JAM:"jm",BAR:"bb",ZIM:"zw",NGR:"ng" };
  const NEUTRAL = new Set(["RUS", "BLR"]);

  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const fmt = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(t)) : ""; };
  const odd = (v) => { const n = Number(v); return Number.isFinite(n) && n > 1 ? n.toFixed(2) : "—"; };
  const last = (name) => String(name || "").trim().split(/\s+/).pop();
  const flag = (code, label) => {
    const c = String(code || "").toUpperCase();
    const iso = IOC[c] || (c.length === 2 ? c.toLowerCase() : "");
    if (!iso || NEUTRAL.has(c)) return '<span class="fi fi-neutral" role="img" aria-label="' + esc(label || (NEUTRAL.has(c) ? "Flaga neutralna" : "Kraj nieznany")) + '"></span>';
    return '<span class="fi fi-' + esc(iso) + '" role="img" aria-label="' + esc(label || c) + '"></span>';
  };
  const UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 012 2v4h5.5a2 2 0 012 2.3l-1.2 7A2 2 0 0117.3 20H7"/></svg>';
  const DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:scaleY(-1)"><path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 012 2v4h5.5a2 2 0 012 2.3l-1.2 7A2 2 0 0117.3 20H7"/></svg>';
  const TENNIS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M5.5 5.5c3.5 3 3.5 10 0 13M18.5 5.5c-3.5 3-3.5 10 0 13"/></svg>';
  const ARROW = { up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>', down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>', flat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>' };
  const DROP_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#fee2e2"/><path d="M24 12v22M15 26l9 9 9-9" stroke="#dc2626" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const state = { q: "", trending: false, disc: "all", tips: [], session: null, profile: null, loading: false, loaded: false };

  // ---------- motyw ----------
  const root = document.documentElement;
  function applyTheme(dark) {
    root.dataset.theme = dark ? "dark" : "light";
    $("#theme")?.setAttribute("aria-checked", String(dark));
    const l = $("#theme-label"); if (l) l.textContent = dark ? "Jasny motyw" : "Ciemny motyw";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b0e12" : "#f4f5f7");
  }
  applyTheme(root.dataset.theme === "dark");
  $("#theme")?.addEventListener("click", () => { const dark = root.dataset.theme !== "dark"; applyTheme(dark); try { localStorage.setItem("owltips-theme", dark ? "dark" : "light"); } catch {} });

  // ---------- dane ----------
  const status = (t, err = false) => { const el = $("#status"); if (el) { el.textContent = t || ""; el.dataset.error = String(err); } };
  async function request(path) {
    const r = await fetch(USER_API + path, { cache: "no-store", headers: { accept: "application/json", ...(state.session ? { authorization: "Bearer " + state.session.access_token } : {}) } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d?.error?.message || "Nie udało się pobrać typów.");
    return d;
  }
  function title(t) {
    const m = String(t.market_key || t.market || "").toUpperCase(), sel = String(t.selection_key || "").toLowerCase();
    const line = t.line_value != null && t.line_value !== "" ? String(t.line_value).replace(".", ",") : "";
    if (/WINNER/.test(m) || m === "") {
      if (sel === "player_a") return last(t.player_a) + " wygra";
      if (sel === "player_b") return last(t.player_b) + " wygra";
    }
    if (/TOTAL_GAMES/.test(m) && line) return (sel === "over" ? "Powyżej " : "Poniżej ") + line + " gema";
    if (/TOTAL_SETS/.test(m) && line) return (sel === "over" ? "Powyżej " : "Poniżej ") + line + " seta";
    return t.selection_label || t.publication_snapshot?.selection_label || t.selection_key || "Typ";
  }
  function normalize(t) {
    const snap = t.publication_snapshot && typeof t.publication_snapshot === "object" ? t.publication_snapshot : {};
    const mo = t.market_odds || null;
    const pub = Number(t.publication_odds ?? snap.publication_odds);
    return {
      id: String(t.id), raw: t, snap, mo, discipline: "tennis",
      title: title(t), a: t.player_a || "Zawodnik A", b: t.player_b || "Zawodnik B",
      ca: t.player_a_country || snap.player_a_country || null, cb: t.player_b_country || snap.player_b_country || null,
      tour: t.tournament_name || t.competition_label || "Tenis", start: t.scheduled_at || snap.event_start || t.published_at,
      best: mo?.best ? { odds: mo.best.odds, provider: mo.best.provider } : (Number.isFinite(pub) && pub > 1 ? { odds: pub, provider: t.odds_source || t.odds_provider || null } : null),
      up: Number(t.votes_up ?? 0), down: Number(t.votes_down ?? 0), my: Number(t.my_vote ?? 0),
      result: t.result || snap.settlement?.result || null, status: t.status,
    };
  }
  async function load() {
    if (state.loading) return; state.loading = true;
    status("Ładowanie typów…");
    try {
      const d = state.session ? await request("/tips?limit=100") : await request("/history?limit=60");
      state.tips = (d.tips || []).map(normalize);
      status(state.tips.length ? "" : "");
    } catch (e) { state.tips = []; status(e.message, true); }
    finally { state.loading = false; state.loaded = true; render(); route(); }
  }

  // ---------- lista ----------
  function bestHtml(t) {
    if (!t.best) return '<div class="best"><small>kurs<br>niedostępny</small></div>';
    const p = t.best.provider ? String(t.best.provider).toLowerCase() : "";
    return '<div class="best"><small>najwyższy<br>kurs</small><span class="odds">' + odd(t.best.odds) + '</span>' + (BOOK[p] ? '<img class="logo" src="' + LOGO(p) + '" alt="' + esc(BOOK[p]) + '" title="' + esc(BOOK[p]) + '">' : "") + "</div>";
  }
  const voteButtons = (t) => '<button class="vote up" type="button" disabled title="Głosowanie wkrótce" aria-label="Kciuk w górę — głosowanie wkrótce">' + UP + '<span>' + t.up + '</span></button>'
    + '<button class="vote down" type="button" disabled title="Głosowanie wkrótce" aria-label="Kciuk w dół — głosowanie wkrótce">' + DOWN + '<span>' + t.down + '</span></button>';
  const RESULT = { won: "Trafiony", lost: "Nietrafiony", void: "Zwrot" };
  function card(t) {
    const res = RESULT[String(t.result || "").toLowerCase()];
    return '<article class="card" tabindex="0" data-id="' + esc(t.id) + '">'
      + '<div class="card-top"><span class="disc">' + TENNIS + 'Tenis' + (res ? ' <span class="result ' + esc(String(t.result).toLowerCase()) + '">' + res + '</span>' : '') + '</span><span class="tour" title="' + esc(t.tour) + '">' + esc(t.tour) + '</span></div>'
      + '<h2 class="title">' + esc(t.title) + '</h2>'
      + '<div class="match">' + esc(t.a + " – " + t.b) + (t.start ? ' · ' + esc(fmt(t.start)) : '') + '</div>'
      + '<div class="card-foot"><div class="votes">' + voteButtons(t) + '</div>' + bestHtml(t) + '</div></article>';
  }
  function render() {
    const grid = $("#grid"); if (!grid) return;
    const q = norm(state.q.trim());
    const rows = state.tips.filter((t) => (state.disc === "all" || t.discipline === state.disc)
      && (!state.trending || t.up > TRENDING_MIN)
      && (!q || norm(t.title + " " + t.a + " " + t.b + " " + t.tour).includes(q)));
    const soon = DISC.find((d) => d.id === state.disc)?.soon;
    grid.innerHTML = rows.length ? rows.map(card).join("")
      : '<div class="empty">' + (state.loading ? "Ładowanie…" : soon ? "Ta dyscyplina pojawi się wkrótce."
        : state.trending ? "Trending pokaże typy z więcej niż " + TRENDING_MIN + " kciukami w górę — głosowanie ruszy wkrótce."
        : q ? "Brak typów pasujących do wyszukiwania." : state.session ? "Brak opublikowanych typów. Nowe typy pojawią się tutaj." : "Brak typów do pokazania. Zaloguj się, aby zobaczyć bieżące typy.") + '</div>';
    const h = $("#heading"); if (h) h.textContent = state.trending ? "Trending" : "Typy";
  }
  $("#disciplines").innerHTML = DISC.map((d) => '<button class="pill' + (d.soon ? " soon" : "") + '" type="button" data-disc="' + d.id + '" aria-pressed="' + (d.id === "all") + '">' + (d.id === "tennis" ? TENNIS : "") + esc(d.name) + "</button>").join("");
  $("#q")?.addEventListener("input", (e) => { state.q = e.target.value; render(); });
  $("#trending")?.addEventListener("click", (e) => { state.trending = !state.trending; e.currentTarget.setAttribute("aria-pressed", String(state.trending)); render(); });
  $("#disciplines")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-disc]"); if (!b) return;
    state.disc = b.dataset.disc;
    document.querySelectorAll("[data-disc]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  });
  $("#grid")?.addEventListener("click", (e) => { if (e.target.closest(".vote")) return; const c = e.target.closest(".card"); if (c) location.hash = "typ-" + c.dataset.id; });
  $("#grid")?.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("card")) location.hash = "typ-" + e.target.dataset.id; });

  // ---------- szczegóły ----------
  let detail = null, chartBook = null, chartObserver = null;
  const COLORS = ["#16a34a", "#2563eb"];
  const pct = (v) => Math.round(v * 100) + "%";
  function modelProbs(t) {
    const mp = t.snap.model_probabilities || {};
    let a = Number(mp.a), b = Number(mp.b);
    if (!Number.isFinite(a) && !Number.isFinite(b)) return null;
    if (a > 1 || b > 1) { a /= 100; b /= 100; }
    if (!Number.isFinite(b)) b = 1 - a; if (!Number.isFinite(a)) a = 1 - b;
    return { a, b };
  }
  function h2hHtml(t) {
    const h = t.snap.h2h || t.snap.head_to_head || t.snap.statistics?.h2h || null;
    const stats = t.snap.statistics && typeof t.snap.statistics === "object" ? t.snap.statistics : null;
    if (!h && !stats) return '<div class="placeholder">Brak H2H i statystyk dla tego typu.' + (t.raw.statistics_available === false ? " Statystyki są dostępne w planie PRO." : "") + '</div>';
    let out = "";
    if (h && typeof h === "object") {
      const wa = h.a_wins ?? h.wins_a ?? h.player_a_wins ?? h.a, wb = h.b_wins ?? h.wins_b ?? h.player_b_wins ?? h.b;
      if (wa != null && wb != null) out += '<div class="h2h-score"><b>' + flag(t.ca, t.a) + esc(last(t.a)) + '</b><strong>' + esc(wa) + ' – ' + esc(wb) + '</strong><b>' + esc(last(t.b)) + flag(t.cb, t.b) + '</b></div>';
      else out += '<p class="ai">' + esc(JSON.stringify(h)) + '</p>';
    } else if (h) out += '<p class="ai">' + esc(h) + '</p>';
    if (stats) out += '<table class="stats"><tbody>' + Object.entries(stats).filter(([k]) => k !== "h2h").slice(0, 8).map(([k, v]) => '<tr><td colspan="2">' + esc(k.replace(/_/g, " ")) + '</td><td>' + esc(typeof v === "object" ? JSON.stringify(v) : v) + '</td></tr>').join("") + '</tbody></table>';
    return out;
  }
  function openDetail(id) {
    const t = state.tips.find((x) => x.id === id);
    if (!t) { if (state.loaded) location.hash = ""; else showView("typy"); return; }
    detail = t; chartBook = t.mo?.books?.[0]?.provider || null;
    const p = modelProbs(t);
    const pickA = String(t.raw.selection_key || "").toLowerCase() === "player_a", pickB = String(t.raw.selection_key || "").toLowerCase() === "player_b";
    const probRow = (name, c, v, pick) => '<div class="prob-row' + (pick ? " pick" : "") + '">' + flag(c, name) + '<b>' + esc(name) + '</b><strong>' + pct(v) + '</strong><div class="bar"><i style="width:' + (v * 100).toFixed(1) + '%"></i></div></div>';
    const books = t.mo?.books || [];
    const v = $("#detail-view");
    v.innerHTML = '<button class="back" type="button" id="back"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>Typy</button>'
      + '<div class="d-head"><div><div class="d-tour">' + esc(t.tour) + '</div><h1 class="d-title">' + esc(t.title) + '</h1><div class="d-sub">' + esc(t.a + " – " + t.b) + (t.start ? ' · ' + esc(fmt(t.start)) : '') + '</div></div>'
      + '<div class="d-votes">' + voteButtons(t) + '</div></div>'
      + '<div class="d-grid"><div class="d-main"><article class="panel hero"><div class="hero-left">'
      + '<section><h3>Predykcja modelu <small>szansa na wygraną</small></h3>' + (p ? '<div class="prob">' + probRow(t.a, t.ca, p.a, pickA) + probRow(t.b, t.cb, p.b, pickB) + '</div>' : '<div class="placeholder">Predykcja modelu nie jest dostępna dla tego typu.</div>') + '</section>'
      + '<section><h3>Analiza</h3>' + (t.raw.analysis || t.raw.analysis_text ? '<p class="ai">' + esc(t.raw.analysis || t.raw.analysis_text) + '</p>' : '<div class="placeholder">Analiza pojawi się wkrótce.</div>') + '</section>'
      + '</div><div class="hero-chart">'
      + (books.length ? '<div class="chart-head"><div class="legend" id="legend"></div><div class="dd"><button class="dd-btn" id="dd-btn" type="button" aria-haspopup="listbox" aria-expanded="false"></button><div class="dd-list" id="dd-list" role="listbox" hidden>'
        + books.map((b) => '<button type="button" role="option" data-book="' + esc(b.provider) + '"><img class="logo" src="' + LOGO(b.provider) + '" alt="">' + esc(BOOK[b.provider] || b.provider) + '<small>' + odd(b.current) + '</small></button>').join("")
        + '</div></div></div><svg class="chart" id="chart" role="img" aria-label="Wykres ruchu kursów"></svg>'
        : '<div class="placeholder" style="margin:auto">' + (state.session ? "Dla tego typu nie ma kursów w bieżącym katalogu (mecz mógł się już odbyć)." : "Historia kursów jest dostępna po zalogowaniu.") + '</div>')
      + '</div></article>'
      + (t.mo?.dropping_alert?.active ? '<div class="signals"><div class="signal">' + DROP_ICON + '<div><b>Dropping alert</b><p>' + esc(t.mo.dropping_alert.books) + ' bukmacherów obniżyło kurs na to zdarzenie o co najmniej ' + esc(t.mo.dropping_alert.min_pct) + '%.</p></div></div></div>' : '')
      + '</div><aside class="d-side">'
      + '<article class="panel"><h3>H2H i statystyki</h3>' + h2hHtml(t) + '</article>'
      + '<article class="panel"><h3>Porównanie kursów <small>teraz vs otwarcie</small></h3>'
      + (books.length ? '<table class="cmp"><thead><tr><th>Zmiana</th><th>Kurs</th><th style="text-align:right">Bukmacher</th></tr></thead><tbody>'
        + books.map((b) => { const dir = b.current > b.open ? "up" : b.current < b.open ? "down" : "flat"; return '<tr><td><span class="arr ' + dir + '" title="Otwarcie ' + odd(b.open) + '">' + ARROW[dir] + (dir === "flat" ? "0%" : (b.change_pct > 0 ? "+" : "") + Number(b.change_pct).toFixed(1) + "%") + '</span></td><td>' + odd(b.current) + '</td><td><img class="logo" src="' + LOGO(b.provider) + '" alt="' + esc(BOOK[b.provider] || b.provider) + '" title="' + esc(BOOK[b.provider] || b.provider) + '"></td></tr>'; }).join("")
        + '</tbody></table>' : '<div class="placeholder">Brak kursów do porównania.</div>')
      + '</article></aside></div>';
    showView("detail");
    if (books.length) {
      drawChart();
      chartObserver?.disconnect(); chartObserver = new ResizeObserver(drawChart); chartObserver.observe($("#chart"));
    }
  }
  function drawChart() {
    const svg = $("#chart"); if (!detail || !svg) return;
    const books = detail.mo?.books || [];
    const b = books.find((x) => x.provider === chartBook) || books[0]; if (!b) return;
    $("#dd-btn").innerHTML = '<img class="logo" src="' + LOGO(b.provider) + '" alt="">' + esc(BOOK[b.provider] || b.provider) + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>';
    document.querySelectorAll("#dd-list [data-book]").forEach((x) => x.setAttribute("aria-selected", String(x.dataset.book === b.provider)));
    const m = String(detail.mo.market || "");
    const line = detail.mo.line != null ? String(detail.mo.line).replace(".", ",") : "";
    const labels = /WINNER/.test(m) ? [detail.a, detail.b] : ["Powyżej " + line, "Poniżej " + line];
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
    const df = new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    const ticks = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((k, i, a) => a.indexOf(k) === i);
    ticks.forEach((k, i) => { g += '<text x="' + x(pts[k].at) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle") + '">' + df.format(new Date(pts[k].at)) + '</text>'; });
    series.forEach((s, i) => {
      let d = "M" + x(s[0].at) + " " + y(s[0].v);
      for (let k = 1; k < s.length; k++) d += " H" + x(s[k].at) + " V" + y(s[k].v);
      g += '<path d="' + d + '" fill="none" stroke="' + COLORS[i] + '" stroke-width="2.2" stroke-linejoin="round"/>';
      const e = s[s.length - 1]; g += '<circle cx="' + x(e.at) + '" cy="' + y(e.v) + '" r="4" fill="' + COLORS[i] + '"/>';
    });
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.innerHTML = g;
    svg.setAttribute("aria-label", "Szansa wg kursu bez marży u " + (BOOK[b.provider] || b.provider) + ": " + labels.map((l, i) => l + " " + Math.round(series[i][series[i].length - 1].v * 100) + "%").join(", "));
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("#back")) { location.hash = ""; return; }
    const list = $("#dd-list");
    const ddb = e.target.closest("#dd-btn");
    if (ddb && list) { const open = list.hidden; list.hidden = !open; ddb.setAttribute("aria-expanded", String(open)); return; }
    const opt = e.target.closest("#dd-list [data-book]");
    if (opt) { chartBook = opt.dataset.book; list.hidden = true; $("#dd-btn").setAttribute("aria-expanded", "false"); drawChart(); return; }
    if (list && !list.hidden && !e.target.closest(".dd")) list.hidden = true;
  });

  // ---------- widoki i nawigacja ----------
  function showView(name) {
    $("#list-view").hidden = name !== "typy";
    $("#detail-view").hidden = name !== "detail";
    $("#community-view").hidden = name !== "community";
    document.querySelectorAll("[data-nav]").forEach((a) => { if (a.dataset.nav === (name === "detail" ? "typy" : name)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    if (name !== "detail") { chartObserver?.disconnect(); detail = null; }
    closeMenu();
    window.scrollTo(0, 0);
  }
  function route() {
    const m = location.hash.match(/^#typ-([0-9a-f-]{36})$/i);
    if (m) openDetail(m[1]);
    else if (location.hash === "#community") showView("community");
    else showView("typy");
  }
  window.addEventListener("hashchange", route);
  document.querySelectorAll("[data-nav]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); location.hash = a.dataset.nav === "community" ? "community" : ""; if (a.dataset.nav !== "community" && !location.hash) route(); }));

  // ---------- menu na telefonie ----------
  const side = $("#side");
  function closeMenu() { side?.classList.remove("open"); document.querySelector(".scrim")?.remove(); }
  $("#menu-open")?.addEventListener("click", () => { side.classList.add("open"); const s = document.createElement("div"); s.className = "scrim"; s.addEventListener("click", closeMenu); document.body.appendChild(s); });

  // ---------- panel użytkownika ----------
  const upMenu = $("#up-menu"), upToggle = $("#up-toggle"), modal = $("#settings");
  const setMenu = (open) => { if (!upMenu) return; upMenu.hidden = !open; upToggle.setAttribute("aria-expanded", String(open)); };
  upToggle?.addEventListener("click", () => setMenu(upMenu.hidden));
  document.addEventListener("click", (e) => { if (upMenu && !upMenu.hidden && !e.target.closest("#userpanel")) setMenu(false); });
  $("#up-settings")?.addEventListener("click", () => { setMenu(false); modal.hidden = false; $("#settings-close").focus(); });
  $("#settings-close")?.addEventListener("click", () => { modal.hidden = true; upToggle?.focus(); });
  modal?.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (modal) modal.hidden = true; setMenu(false); closeMenu(); const l = $("#dd-list"); if (l) l.hidden = true; } });
  const guestBtns = document.querySelectorAll("#up-guest .up-btn");
  guestBtns[0]?.addEventListener("click", () => { $("#auth-open-button")?.click(); document.querySelector('#auth-dialog [data-mode="login"]')?.click(); });
  guestBtns[1]?.addEventListener("click", () => { $("#auth-open-button")?.click(); document.querySelector('#auth-dialog [data-mode="signup"]')?.click(); });
  $("#up-logout")?.addEventListener("click", () => { setMenu(false); $("#auth-signout")?.click(); });
  $("#up-admin")?.addEventListener("click", () => { setMenu(false); $("#admin-console-button")?.click(); });
  const PLAN = { free: "FREE", premium: "PRO", pro: "PRO", admin: "ADMIN" };
  function renderUser() {
    const logged = !!state.session;
    $("#up-guest").hidden = logged; $("#up-user").hidden = !logged;
    if (!logged) return;
    const p = state.profile || {};
    const nick = p.display_name || state.session.user?.email?.split("@")[0] || "Konto";
    const plan = p.role === "admin" ? "admin" : (p.plan === "premium" || p.plan === "pro" ? "pro" : "free");
    $("#up-nick").textContent = nick;
    $("#up-avatar").textContent = nick.slice(0, 1).toUpperCase();
    const sa = $("#set-avatar"); if (sa) sa.textContent = nick.slice(0, 1).toUpperCase();
    const b = $("#up-plan"); b.textContent = PLAN[plan]; b.className = "badge " + plan;
    $("#set-plan").textContent = plan === "pro" ? "Twój plan: PRO." : plan === "admin" ? "Twój plan: Admin. Płatne plany PRO uruchomimy po testach serwisu." : "Twój plan: Free. Płatne plany PRO uruchomimy po testach serwisu.";
    $("#up-admin").hidden = p.role !== "admin";
  }

  // ---------- sesja ----------
  async function refreshSession() {
    try { state.session = await window.PredyktorAuth?.getSession?.() || null; } catch { state.session = null; }
    try { state.profile = state.session ? await window.PredyktorAuth?.getProfile?.() || null : null; } catch { state.profile = null; }
    renderUser();
  }
  let reloadTimer = null;
  const reload = () => { clearTimeout(reloadTimer); reloadTimer = setTimeout(async () => { await refreshSession(); load(); }, 150); };
  window.addEventListener("predyktor:auth", reload);
  window.addEventListener("predyktor:profile", (e) => { state.profile = e.detail?.profile || state.profile; renderUser(); });
  renderUser();
  render();
  (async () => {
    for (let i = 0; i < 40 && !window.PredyktorAuth; i++) await new Promise((r) => setTimeout(r, 50));
    await refreshSession();
    load();
  })();
}
