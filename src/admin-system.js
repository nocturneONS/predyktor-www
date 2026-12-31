"use strict";
// Panel admina — Stan systemu (23.12.2026): diagram przepływu danych. Dane: GET /admin/system-status (tylko admin).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev", REFRESH_MS = 10 * 60e3; // rzadziej niż 5 minut, żeby baza mogła zasnąć
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ICON = { ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', warn: '<path d="M12 6v7M12 17.5v.01"/>', error: '<path d="m7 7 10 10M17 7 7 17"/>', unknown: '<path d="M6 12h12"/>' };
  const NAME = { ok: "Działa", warn: "Uwaga", error: "Błąd", unknown: "Brak danych" };
  const ROWS = [["sources", "Źródła danych"], ["storage", "Magazyn"], ["compute", "Obliczenia"], ["users", "Dla użytkowników"]];
  const BOOKS = ["sts", "efortuna", "lvbet", "superbet", "betfan", "betclic"];
  const icon = (s) => '<svg class="sys-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[s] + "</svg>";
  const time = (t) => new Date(t).toLocaleTimeString("pl-PL", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" });
  const day = (t) => new Date(t).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit" });
  const when = (t) => (!t ? "—" : day(t) === day(Date.now()) ? "dziś, " + time(t) : day(t) + ", " + time(t));
  const long = (s) => (s == null ? "—" : s < 60 ? s + " s" : Math.floor(s / 60) + " min " + (s % 60) + " s");
  const plural = (n, a, b, c) => n + " " + (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);
  let data = null, open = null, at = 0, busy = false;

  async function call() {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + "/admin/system-status", { cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token } });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d?.error?.message || "Błąd API (" + r.status + ")"); return d;
  }
  const history = (h) => h.every((s) => s === "unknown") ? "" : '<span class="sys-hist" aria-hidden="true">' + h.map((s, i) => '<i class="s-' + s + '" title="' + esc(day(Date.now() - (6 - i) * 86400e3) + ": " + NAME[s]) + '"></i>').join("") + "</span>";
  const node = (n) => '<button type="button" class="sys-node s-' + n.state + '" data-node="' + esc(n.id) + '" aria-expanded="' + (open === n.id) + '" aria-controls="sys-detail"><span class="sys-top">' + icon(n.state) + "<b>" + esc(n.label) + '</b></span><span class="sys-head"><span class="sys-sr">' + NAME[n.state] + ": </span>" + esc(n.headline) + "</span>" + history(n.history) + "</button>";

  function detail() {
    const box = $("sys-detail"), n = data?.nodes.find((x) => x.id === open); box.hidden = !n; if (!n) return;
    const name = (id) => data.nodes.find((x) => x.id === id)?.label || id, used = data.nodes.filter((x) => x.needs.includes(n.id)).map((x) => x.label);
    const books = BOOKS.every((b) => n.needs.includes(b)), needs = [...(books ? ["wszyscy bukmacherzy"] : []), ...n.needs.filter((x) => !(books && BOOKS.includes(x))).map(name)];
    const rows = [["Ostatnio", when(n.last_at)], ["Następnie", n.next_at ? when(n.next_at) : "na bieżąco"], ...(n.seconds == null ? [] : [["Czas trwania", long(n.seconds)]]), ...n.details, ["Zależy od", needs.join(", ") || "niczego"], ["Korzysta z tego", used.join(", ") || "nic"], ["Skąd wiemy", n.source]];
    box.innerHTML = '<div class="sys-dhead s-' + n.state + '">' + icon(n.state) + "<div><h3>" + esc(n.label) + "</h3><p>" + esc(n.headline) + '</p></div><button type="button" class="button secondary" data-sys-close>Zamknij</button></div>'
      + (n.affected_by.length ? '<p class="sys-msg s-warn">Przyczyna wyżej: ' + esc(n.affected_by.join(", ")) + "</p>" : "")
      + (n.error ? '<p class="sys-msg s-' + n.state + '">' + esc(n.error) + "</p>" : "") + (n.effect ? "<p><b>Skutek:</b> " + esc(n.effect) + "</p>" : "")
      + "<dl>" + rows.map(([k, v]) => "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl>"
      + (n.technical ? "<details><summary>Treść błędu</summary><code>" + esc(n.technical) + "</code></details>" : "")
      + (n.grafana ? '<p><a href="' + esc(n.grafana) + '" target="_blank" rel="noopener noreferrer">Otwórz w Grafanie</a></p>' : "");
  }
  // Linie tylko dla wybranego elementu: od tego, z czego korzysta, i do tego, co od niego zależy.
  function lines() {
    const svg = $("sys-lines"), map = $("sys-map"); if (!svg || !map) return; const n = data?.nodes.find((x) => x.id === open);
    map.classList.toggle("sys-focus", !!n); map.querySelectorAll(".sys-node").forEach((el) => el.classList.remove("rel"));
    if (!n || map.clientWidth < 640) { svg.innerHTML = ""; if (n) mark(n); return; }
    const box = map.getBoundingClientRect(); svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    const pos = (id) => { const r = map.querySelector('[data-node="' + id + '"]').getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, top: r.top - box.top, bottom: r.bottom - box.top }; };
    svg.innerHTML = mark(n).map(([a, b]) => { const p = pos(a), q = pos(b), down = q.top >= p.bottom, up = p.top >= q.bottom;
      const y1 = down || !up ? p.bottom : p.top, y2 = down ? q.top : up ? q.bottom : q.bottom, k = down ? (y2 - y1) / 2 : up ? (y2 - y1) / 2 : 26;
      const d = down || up ? "M" + p.x + " " + y1 + "C" + p.x + " " + (y1 + k) + " " + q.x + " " + (y2 - k) + " " + q.x + " " + y2 : "M" + p.x + " " + y1 + "C" + p.x + " " + (y1 + k) + " " + q.x + " " + (y2 + k) + " " + q.x + " " + y2;
      return '<path d="' + d + '"/><circle cx="' + q.x + '" cy="' + y2 + '" r="3.5"/>'; }).join("");
  }
  function mark(n) {
    const pairs = [...n.needs.map((a) => [a, n.id]), ...data.nodes.filter((x) => x.needs.includes(n.id)).map((x) => [n.id, x.id])];
    for (const id of new Set([n.id, ...pairs.flat()])) $("sys-map").querySelector('[data-node="' + id + '"]')?.classList.add("rel");
    return pairs;
  }
  function render() {
    const d = data, s = d.summary, bad = d.nodes.filter((n) => n.state === "error" && !n.affected_by.length), warn = d.nodes.filter((n) => n.state === "warn" && !n.affected_by.length);
    const main = bad.length ? "error" : warn.length || d.grafana.alerts.length ? "warn" : s.unknown ? "unknown" : "ok";
    const title = bad.length ? "Błąd: " + bad.map((n) => n.label).join(", ") : warn.length ? "Do sprawdzenia: " + warn.map((n) => n.label).join(", ") : main === "warn" ? "Alarm z Grafany" : s.unknown ? "Bez błędów, ale nie wszystko widać" : "Wszystko działa";
    const b = d.batch;
    $("sys-summary").className = "sys-summary s-" + main;
    $("sys-summary").innerHTML = icon(main) + "<div><h3>" + esc(title) + "</h3><p>" + ["Działa: " + s.ok, s.warn ? "uwagi: " + s.warn : "", s.error ? "błędy: " + s.error : "", s.unknown ? "brak danych: " + s.unknown : ""].filter(Boolean).join(" · ") + "</p></div><p>" + (b.running ? "Partia z " + time(b.last_slot) + " w trakcie" : b.finished_at ? "Partia kursów: " + when(b.finished_at) + ", " + long(b.seconds) : "Partia kursów: brak zapisu") + "<br>Następna: " + when(b.next_slot) + "</p>";
    const g = d.grafana, why = { missing_key: "Dostępność strony jest szara, bo w Cloudflare brakuje klucza GRAFANA_READ_TOKEN.", unauthorized: "Grafana odrzuciła klucz. Sprawdź, czy nie wygasł i czy ma rolę Viewer.", unreachable: "Grafana nie odpowiada, więc nie wiemy, czy strona jest dostępna." }[g.state];
    $("sys-alerts").innerHTML = (why ? '<p class="sys-msg s-unknown">' + esc(why) + "</p>" : "") + g.alerts.map((a) => '<p class="sys-msg s-' + (a.severity === "critical" ? "error" : "warn") + '"><b>' + esc(a.name) + "</b> " + esc(a.summary) + (a.since ? " Od: " + esc(when(a.since)) + "." : "") + "</p>").join("");
    const row = (key) => { const list = d.nodes.filter((n) => n.row === key); if (key !== "sources") return '<div class="sys-nodes">' + list.map(node).join("") + "</div>";
      return '<div class="sys-group" role="group" aria-label="Bukmacherzy"><span class="sys-glabel">Bukmacherzy, co 2 godziny</span><div class="sys-nodes books">' + list.filter((n) => BOOKS.includes(n.id)).map(node).join("") + '</div></div><div class="sys-nodes">' + list.filter((n) => !BOOKS.includes(n.id)).map(node).join("") + "</div>"; };
    $("sys-map").innerHTML = '<svg id="sys-lines" aria-hidden="true"></svg>' + ROWS.map(([k, l], i) => (i ? '<div class="sys-arrow" aria-hidden="true"></div>' : "") + '<section class="sys-row" aria-label="' + l + '"><h4>' + l + "</h4>" + row(k) + "</section>").join("");
    $("sys-limits").innerHTML = d.limits.map((l) => '<div class="sys-limit s-' + l.state + '"><span><b>' + esc(l.label) + "</b> " + esc(l.used.toLocaleString("pl-PL")) + " z " + esc(l.cap.toLocaleString("pl-PL")) + " " + esc(l.unit) + " (" + l.pct + '%)</span><span class="sys-bar"><i style="width:' + Math.min(100, Math.max(1, l.pct)) + '%"></i></span></div>').join("");
    $("sys-message").textContent = "Sprawdzono " + when(d.generated_at) + ". Odświeża się co 10 minut.";
    detail(); lines();
  }
  /** Drużyny bez koszulki (właściciel, 31.12.2026): listę liczy standings/logos.py w repo predyktor. */
  const SPORT = { football: "Piłka nożna", nba: "NBA", euroleague: "Euroliga", nhl: "NHL", nfl: "NFL", tennis: "Tenis", cs2: "CS2" };
  async function kits() {
    const box = $("sys-kits"); if (!box) return;
    try {
      const r = await fetch(API + "/standings?id=logos", { cache: "no-store" }), d = await r.json(); if (!r.ok || !d.teams) throw Error();
      const list = d.teams.missing; if (!Array.isArray(list)) throw Error();
      box.innerHTML = (d.teams.note ? '<p class="sys-msg s-warn">' + esc("Lista może być niepełna: " + d.teams.note + ".") + "</p>" : "")
        + (list.length ? '<ul class="sys-kits">' + list.map((m) => "<li><b>" + esc(m.name) + "</b> " + esc([SPORT[m.sport] || m.sport, m.league].filter((x, i, a) => x && a.indexOf(x) === i).join(", ")) + ": brakuje " + esc({ koszulka: "koszulki", kraj: "kraju" }[m.what] || "koszulki albo zapisu nazwy") + "</li>").join("") + "</ul>" : '<p class="sys-msg s-ok">Wszystkie drużyny mają ikony.</p>')
        + '<p class="review-meta">Stan z ' + esc(when(d.generated_at)) + ".</p>";
    } catch { box.innerHTML = '<p class="sys-msg s-unknown">Nie udało się pobrać listy braków. Spróbuj ponownie za chwilę.</p>'; }
  }
  async function load() {
    if (!$("sys-map") || busy) return; busy = true; void kits();
    const h = $("page-title"); if (h) h.textContent = "Stan systemu";
    if (!data) $("sys-message").textContent = "Sprawdzanie…";
    try { data = await call(); at = Date.now(); render(); }
    catch (e) { data = null; open = null; for (const id of ["sys-map", "sys-alerts", "sys-limits"]) $(id).innerHTML = ""; $("sys-detail").hidden = true; $("sys-message").textContent = "";
      $("sys-summary").className = "sys-summary s-error"; $("sys-summary").innerHTML = icon("error") + "<div><h3>Nie udało się sprawdzić stanu</h3><p>" + esc(e.message) + " Jeśli to się powtarza, nie działa serwer platformy albo baza danych.</p></div>"; }
    finally { busy = false; }
  }
  const visible = () => $("view-system")?.classList.contains("active") && !document.hidden;
  document.addEventListener("click", (e) => {
    if (e.target.closest('#admin-nav [data-view="system"]') || e.target.closest("#sys-refresh")) { load(); return; }
    const n = e.target.closest("#sys-map [data-node]"), close = e.target.closest("[data-sys-close]"); if (!n && !close) return;
    const was = open; open = close || open === n.dataset.node ? null : n.dataset.node;
    document.querySelectorAll("#sys-map [data-node]").forEach((el) => el.setAttribute("aria-expanded", String(el.dataset.node === open)));
    detail(); lines(); if (close) document.querySelector('#sys-map [data-node="' + was + '"]')?.focus(); else if (open) $("sys-detail").scrollIntoView({ block: "nearest" });
  });
  addEventListener("resize", () => { if (data && visible()) lines(); });
  setInterval(() => { if (data && visible() && Date.now() - at >= REFRESH_MS) load(); }, 60e3);
})();
