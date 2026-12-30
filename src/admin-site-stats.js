"use strict";
// Panel admina — Statystyki. Ruch i treści z własnego licznika bez cookies (25.12.2026), od 27.12.2026 (etap 10) także konta i aktywność, własny zakres dat i zawężanie po kliknięciu.
// Dane: GET /admin/site-stats, /admin/account-stats, /admin/activity-stats, /admin/waitlist (tylko admin).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev", $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v) => Number(v || 0).toLocaleString("pl-PL"), pct = (a, b) => (b ? Math.round((a / b) * 100) : 0) + "%";
  const time = (v) => { const s = Math.round((v || 0) / 1000); return s < 60 ? s + " s" : Math.floor(s / 60) + " min " + String(s % 60).padStart(2, "0") + " s"; };
  const SECTION = { start: "Licznik do otwarcia", news: "Newsy", post: "Strona newsa", strategies: "Strategie", calculators: "Kalkulatory", statistics: "Statystyki", rankings: "Rankingi", "market-edge": "Market Edge", value: "Value Bets", dropping: "Dropping odds", dashboard: "Dashboard", tips: "Typy", premium: "Premium", settings: "Ustawienia", help: "Pomoc", login: "Logowanie i rejestracja" };
  const DEVICE = { desktop: "Komputer", phone: "Telefon", tablet: "Tablet" }, PLAN = { guest: "Niezalogowani", free: "Free", premium: "Premium" }, SPORT = { football: "Piłka nożna", tennis: "Tenis", nba: "NBA", euroleague: "Euroliga", nhl: "NHL", f1: "Formuła 1", nfl: "NFL", cs2: "CS2" };
  const TABLE = { atp: "ATP", wta: "WTA", ekstraklasa: "Ekstraklasa", "premier-league": "Premier League", laliga: "LaLiga", "serie-a": "Serie A", bundesliga: "Bundesliga", "ligue-1": "Ligue 1", championship: "Championship", eredivisie: "Eredivisie", "liga-portugal": "Liga Portugal", jupiler: "Jupiler Pro League", "super-lig": "Süper Lig", "super-league": "Super League", premiership: "Premiership", mls: "MLS", nba: "NBA", euroleague: "Euroliga", nhl: "NHL", f1: "Formuła 1", nfl: "NFL", cs2: "CS2" };
  const names = (type) => { try { const d = new Intl.DisplayNames("pl", { type }); return (k) => { try { return d.of(k) || k; } catch { return k; } }; } catch { return (k) => k; } };
  const country = names("region"), langName = names("language"), language = (k) => k === "us" ? "angielski (USA)" : k === "en" ? "angielski (UK, usunięty)" : langName(k), flag = (k) => '<span class="fi fi-' + esc(String(k).toLowerCase()) + '" aria-hidden="true"></span> ';
  const source = (k) => k === "direct" ? "Bezpośrednio lub nieznane" : k;
  const titles = new Map();
  function path(k) {
    k = String(k); if (titles.has(k)) return titles.get(k);
    const learn = /^\/(strategies|calculators)\/(.+)$/.exec(k); if (learn) return learn[1] === "strategies" ? window.OWLTIPS_STRATEGIES?.items?.find((s) => s.id === learn[2])?.title || learn[2] : window.OwlCalc?.meta(learn[2])?.title || learn[2];
    const t = /^#rankings-(.+)$/.exec(k); if (t) return "Ranking: " + (TABLE[t[1]] || t[1]);
    return k === "/" || k === "/news" ? "Newsy (strona główna)" : k === "/login" ? "Logowanie i rejestracja" : /^\/tips\//.test(k) || k === "#tip" ? "Szczegóły typu" : SECTION[k.slice(1)] || k.replace(/^#/, "");
  }
  const FILTER = { source: ["Źródło", source], campaign: ["Kampania", String], country: ["Kraj", country], city: ["Miasto", String], landing: ["Pierwsza strona", path], device: ["Urządzenie", (k) => DEVICE[k] || k], browser: ["Przeglądarka", String], os: ["System", String], lang: ["Język", language], plan: ["Kto", (k) => PLAN[k] || k], section: ["Sekcja", (k) => SECTION[k] || k], path: ["Podstrona", path] };
  const NOTE = { traffic: "Własny licznik bez cookies. Nie liczy admina, moderatorów, redaktorów ani botów. Odwiedzający to suma osób z każdego dnia, bo tej samej osoby nie łączymy między dniami. Miasto jest przybliżone.",
    accounts: "Liczymy konta, które istnieją dziś, więc usunięte znikają też z dawnych dni. Zalogowani: osoby policzone danego dnia, bez zespołu.",
    content: "Dyscypliny liczymy od 27.12.2026: otwarty typ, ranking albo sport wybrany w filtrze Market Edge, Value Bets i Dropping odds. Kto ogląda wszystkie sporty bez filtra, nie jest tu doliczony.",
    activity: "Kciuki, które ktoś wycofał, nie są liczone. Kciuk zmieniony na przeciwny zostaje pod dniem oddania.", waitlist: "" };
  let run = 0, tab = "traffic", filters = {};
  // Zmiana względem poprzedniego okresu tej samej długości.
  const change = (now, was) => !was ? "brak danych z poprzedniego okresu" : now === was ? "bez zmian" : (now > was ? "+" : "−") + Math.abs(Math.round((now - was) / was * 100)) + "% do poprzedniego okresu";
  const tile = (label, value, hint) => '<div class="metric"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong><small>' + esc(hint) + '</small></div>', tiles = (list) => '<div class="metric-grid ss-metrics">' + list.join("") + '</div>';
  // key: po czym zawęża kliknięcie w pozycję (bez niego pozycje są zwykłym tekstem).
  function bars(title, rows, label, total, extra, key) {
    const max = Math.max(1, ...rows.map((r) => r.n));
    return '<section class="panel ss-box"><h3>' + esc(title) + '</h3>' + (rows.length ? '<ul class="ss-bars">' + rows.map((r) => { const name = label(r), l = key ? '<button type="button" class="ss-l" data-ss-filter="' + key + '" data-value="' + esc(r.k) + '"' + (filters[key] === String(r.k) ? ' aria-pressed="true"' : "") + ' title="Pokaż tylko te wizyty">' + name + '</button>' : '<span class="ss-l" title="' + name.replace(/<[^>]+>/g, "").trim() + '">' + name + '</span>';
      return '<li>' + l + '<span class="ss-n">' + num(r.n) + '<small>' + esc(extra ? extra(r) : pct(r.n, total)) + '</small></span><i style="width:' + (r.n / max * 100).toFixed(1) + '%"></i></li>'; }).join("") + '</ul>' : '<p class="review-meta">Brak danych.</p>') + '</section>';
  }
  const dm = (d) => d.slice(8) + "." + d.slice(5, 7), MONTHS = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
  // list: {day, all, on, was, tip}. all to cały słupek, on jego pełny kolor, was kreska z poprzedniego okresu. Powyżej 92 dni sumujemy tygodniami.
  function chart(title, keys, list, how = "sum") {
    if (list.length > 92) { const w = []; for (let i = 0; i < list.length; i += 7) { const p = list.slice(i, i + 7), s = (k) => how === "last" ? p[p.length - 1][k] : p.reduce((a, d) => a + (d[k] || 0), 0); w.push({ day: p[0].day, end: p[p.length - 1].day, all: s("all"), on: s("on"), was: p[0].was == null ? null : s("was"), tip: p[0].tip }); } list = w; }
    const max = Math.max(1, ...list.map((d) => Math.max(d.all, d.was || 0))), every = Math.ceil(list.length / 10);
    return '<section class="panel ss-box ss-wide"><h3>' + esc(title) + '</h3><p class="ss-key">' + keys.map(([c, t]) => '<i class="' + c + '"></i> ' + esc(t)).join(" ") + '</p><div class="ss-chart" role="img" aria-label="' + esc(title) + ". Najwięcej: " + num(max) + '">'
      + list.map((d, i) => '<div title="' + esc(dm(d.day) + (d.end ? "–" + dm(d.end) : "") + ": " + d.tip(d)) + '"><span>' + (d.was != null ? '<s style="bottom:' + (d.was / max * 100).toFixed(1) + '%"></s>' : "") + '<b style="height:' + (d.all / max * 100).toFixed(1) + '%"><u style="height:' + (d.all ? Math.min(100, d.on / d.all * 100) : 0).toFixed(1) + '%"></u></b></span><small>' + ((list.length - 1 - i) % every ? "" : list.length > 45 && d.end ? Number(d.day.slice(8)) + " " + MONTHS[d.day.slice(5, 7) - 1] : dm(d.day)) + '</small></div>').join("") + '</div></section>';
  }
  const grid = (...list) => '<div class="ss-grid">' + list.filter(Boolean).join("") + '</div>', avg = (x) => "śr. " + time(x.avg_ms);
  async function api(route) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + route, { cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token } }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.message || "Błąd API (" + r.status + ")"); return d;
  }
  // null: własny zakres jest jeszcze niepełny.
  function range() { const v = $("ss-days").value; if (v !== "custom") return "days=" + v; const a = $("ss-from").value, b = $("ss-to").value; return a && b ? "from=" + a + "&to=" + b : null; }
  const site = (r, f = filters) => api("/admin/site-stats?" + r + Object.entries(f).map(([k, v]) => "&" + k + "=" + encodeURIComponent(v)).join("")).then((d) => { for (const p of [...(d.content?.posts || []), ...(d.content?.tips || [])]) if (p.title) titles.set(p.k, p.title); return d; });
  const EMPTY = () => '<p class="placeholder">' + (Object.keys(filters).length ? "Brak wizyt pasujących do filtrów w tym okresie." : "Brak wizyt w tym okresie. Liczymy od 25.12.2026; Twoich wejść i wejść redakcji nie liczymy.") + '</p>';
  const VIEW = {
    async traffic(r) {
      const d = await site(r), t = d.totals, p = d.previous, v = t.visits, wasTime = p.visits ? p.ms / p.visits : 0;
      return tiles([tile("Teraz na stronie", num(d.now), "w ostatnich 5 minutach"), tile("Odwiedzający", num(t.visitors), change(t.visitors, p.visitors)), tile("Wizyty", num(v), change(v, p.visits)), tile("Wyświetlenia", num(t.views), change(t.views, p.views)),
        tile("Średni czas wizyty", time(v ? t.ms / v : 0), wasTime ? "poprzednio " + time(wasTime) : "aktywnego oglądania"), tile("Jedna strona i wyjście", pct(t.single, v), p.visits ? "poprzednio " + pct(p.single, p.visits) : "wizyt z jednym wyświetleniem")])
        + (v ? chart("Ruch dzień po dniu", [["", "wyświetlenia"], ["on", "odwiedzający"], ...(p.views ? [["was", "wyświetlenia w poprzednim okresie"]] : [])], d.series.map((x, i) => ({ day: x.day, all: x.views, on: x.visitors, was: p.views ? d.series_before[i].views : null, tip: (y) => num(y.on) + " odwiedzających, " + num(y.all) + " wyświetleń" + (y.was == null ? "" : ", poprzednio " + num(y.was)) })))
        + grid(bars("Skąd przychodzą", d.sources, (x) => esc(source(x.k)), v, null, "source"), bars("Kraje", d.countries, (x) => flag(x.k) + esc(country(x.k)), v, null, "country"), bars("Miasta (przybliżone)", d.cities, (x) => flag(x.country || "xx") + esc(x.k), v, null, "city"),
          bars("Pierwsza strona wizyty", d.landings, (x) => esc(path(x.k)), v, null, "landing"), bars("Kto odwiedza", d.plans, (x) => esc(PLAN[x.k] || x.k), v, null, "plan"), bars("Urządzenia", d.devices, (x) => esc(DEVICE[x.k] || x.k), v, null, "device"),
          bars("Przeglądarki", d.browsers, (x) => esc(x.k), v, null, "browser"), bars("Systemy", d.systems, (x) => esc(x.k), v, null, "os"), bars("Język strony", d.languages, (x) => esc(language(x.k)), v, null, "lang"), d.campaigns.length && bars("Kampanie (utm_campaign)", d.campaigns, (x) => esc(x.k), v, null, "campaign")) : EMPTY());
    },
    async content(r) {
      const d = await site(r), c = d.content, all = d.sports.reduce((s, x) => s + x.n, 0);
      if (!d.totals.views) return EMPTY();
      return grid(bars("Sekcje", d.sections, (x) => esc(SECTION[x.k] || x.k), d.totals.views, avg, "section"), bars("Dyscypliny", d.sports, (x) => esc(SPORT[x.k] || x.k), all), bars("Dyscypliny w sekcjach", d.sports_by_section, (x) => esc((SPORT[x.k] || x.k) + ", " + (SECTION[x.section] || x.section)), all),
        bars("Najczęściej czytane newsy", c.posts, (x) => esc(path(x.k)), 0, avg, "path"), bars("Najczęściej otwierane typy", c.tips, (x) => esc(path(x.k)), 0, avg, "path"), bars("Strategie", c.strategies, (x) => esc(path(x.k)), 0, avg, "path"), bars("Kalkulatory", c.calculators, (x) => esc(path(x.k)), 0, avg, "path"),
        bars("Rankingi i tabele", c.rankings, (x) => esc(path(x.k).replace("Ranking: ", "")), 0, avg, "path"), bars("Wszystkie podstrony", d.paths, (x) => esc(path(x.k)), d.totals.views, avg, "path"));
    },
    async accounts(r) {
      const [d, s] = await Promise.all([api("/admin/account-stats?" + r), site(r, {})]);
      return tiles([tile("Wszystkie konta", num(d.total), "istniejące dziś"), tile("Nowe konta", num(d.new), change(d.new, d.new_before)), tile("Premium", num(d.premium), pct(d.premium, d.total) + " kont, bez zespołu"), tile("Free", num(d.free), pct(d.free, d.total) + " kont"), tile("Zespół", num(d.staff), "admin, redaktorzy, moderatorzy"), tile("Zablokowane", num(d.suspended), "zablokowane konta")])
        + chart("Nowe konta dzień po dniu", [["on", "nowe konta"]], d.series.map((x) => ({ day: x.day, all: x.new, on: x.new, tip: (y) => "nowe konta: " + num(y.all) })))
        + chart("Wszystkie konta", [["on", "konta razem"]], d.series.map((x) => ({ day: x.day, all: x.total, on: x.total, tip: (y) => "konta razem: " + num(y.all) })), "last")
        + chart("Zalogowani na stronie", [["", "Free"], ["on", "Premium"]], s.signed_in.map((x) => ({ day: x.day, all: x.free + x.premium, on: x.premium, tip: (y) => num(y.all - y.on) + " Free, " + num(y.on) + " Premium" })))
        + grid(bars("Język kont", d.languages, (x) => esc(language(x.k)), d.languages.reduce((a, x) => a + x.n, 0)));
    },
    async activity(r) {
      const d = await api("/admin/activity-stats?" + r), NAME = { edge: "Market Edge", late: "Value Bets", drop: "Dropping odds", tips: "Typy" }, REF = { registered: "Bez zakupu", rewarded: "Kupili Premium, nagroda przyznana", revoked: "Cofnięte" }, invited = d.referrals.reduce((a, x) => a + x.n, 0);
      return tiles([tile("Kciuki", num(d.votes), change(d.votes, d.votes_before)), tile("Konta z polecenia", num(invited), "zarejestrowane w tym okresie")])
        + chart("Kciuki dzień po dniu", [["on", "oddane kciuki"]], d.series.map((x) => ({ day: x.day, all: x.n, on: x.n, tip: (y) => "kciuki: " + num(y.all) })))
        + grid(bars("Kciuki w sekcjach", d.sections, (x) => esc(NAME[x.k] || x.k), d.votes, (x) => num(x.up) + " w górę, " + num(x.down) + " w dół"), bars("Polecenia", d.referrals, (x) => esc(REF[x.k] || x.k), invited));
    },
    // Lista oczekujących (26.12.2026): liczby i plik z potwierdzonymi adresami. Adresy pobieramy dopiero po kliknięciu.
    async waitlist() {
      const d = await api("/admin/waitlist");
      return tiles([tile("Potwierdzone", num(d.confirmed), "dostaną wiadomość o otwarciu"), tile("Czekają na kliknięcie", num(d.pending), d.queued ? "w tym e-mail niewysłany: " + num(d.queued) : "link z e-maila jest nieużyty"), tile("E-maile dziś", num(d.mail_today), "limit dzienny " + num(d.mail_cap))])
        + grid(bars("Języki", d.langs, (x) => esc(language(x.k)), d.confirmed)) + (d.confirmed ? '<p><button class="button secondary" type="button" id="wl-csv">Pobierz CSV</button></p>' : "");
    },
  };
  async function csv(b) {
    b.disabled = true;
    try { const d = await api("/admin/waitlist?people=1"), text = "\ufeffe-mail,język,potwierdzono\r\n" + d.people.map((p) => [p.email, p.lang, new Date(p.confirmed).toISOString()].join(",")).join("\r\n"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = "owltips-lista-oczekujacych.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
    catch (e) { $("ss-message").textContent = e.message; } finally { b.disabled = false; }
  }
  function chips() {
    const box = $("ss-filters"), on = tab === "traffic" || tab === "content", list = Object.entries(filters); box.hidden = !on || !list.length;
    box.innerHTML = list.map(([k, v]) => '<button type="button" class="ss-chip" data-ss-off="' + k + '"><span>' + esc(FILTER[k][0]) + ":</span> " + esc(FILTER[k][1](v)) + '<b aria-hidden="true">×</b><span class="sr-only">, usuń filtr</span></button>').join("") + (list.length > 1 ? '<button type="button" class="ss-chip ss-all" data-ss-off="*">Wyczyść</button>' : "");
  }
  async function load() {
    const host = $("ss-body"), msg = $("ss-message"), n = ++run; if (!host) return; const h = $("page-title"); if (h) h.textContent = "Statystyki";
    for (const b of document.querySelectorAll("[data-ss-tab]")) b.setAttribute("aria-pressed", String(b.dataset.ssTab === tab));
    $("ss-custom").hidden = $("ss-days").value !== "custom"; $("ss-range").classList.toggle("ss-now", tab === "waitlist"); $("ss-note").textContent = NOTE[tab]; chips();
    const r = range(); if (!r && tab !== "waitlist") { msg.textContent = "Wybierz datę początku i końca."; return; }
    msg.textContent = "Ładowanie…"; host.setAttribute("aria-busy", "true");
    try { const html = await VIEW[tab](r); if (n !== run) return; msg.textContent = ""; host.innerHTML = html; chips(); }
    catch (e) { if (n === run) { host.innerHTML = '<button type="button" class="button secondary" data-ss-retry>Spróbuj ponownie</button>'; msg.textContent = e.message; } }
    finally { if (n === run) host.removeAttribute("aria-busy"); }
  }
  document.addEventListener("click", (e) => {
    const t = (s) => e.target.closest?.(s); let b;
    if (b = t("#wl-csv")) csv(b);
    else if (b = t("[data-ss-tab]")) { tab = b.dataset.ssTab; $("ss-body").innerHTML = ""; load(); }
    else if (b = t("[data-ss-filter]")) { const k = b.dataset.ssFilter, v = b.dataset.value; if (filters[k] === v) delete filters[k]; else filters[k] = v; load(); }
    else if (b = t("[data-ss-off]")) { if (b.dataset.ssOff === "*") filters = {}; else delete filters[b.dataset.ssOff]; load(); }
    else if (t('.nav-item[data-view="site-stats"]') || t("#ss-refresh") || t("[data-ss-retry]")) load();
  });
  document.addEventListener("change", (e) => {
    if (!/^ss-(days|from|to)$/.test(e.target?.id)) return;
    if (e.target.id === "ss-days" && e.target.value === "custom" && !$("ss-from").value) { const d = (n) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(Date.now() - n * 864e5); $("ss-from").value = d(13); $("ss-to").value = d(0); $("ss-from").max = $("ss-to").max = d(0); }
    load();
  });
})();
