"use strict";
// Panel admina — Piłka, tryb próbny (23.12.2026). Dane: GET /admin/football (tylko admin).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const p0 = (v) => Math.round(Number(v) * 100) + "%";
  const pct = (v) => v === null || v === undefined ? "—" : String(v).replace(".", ",") + "%";
  const odd = (v) => v === null || v === undefined ? "—" : Number(v).toFixed(2);
  const when = (t) => new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const LEAGUE = { E0: "Anglia · Premier League", E1: "Anglia · Championship", SC0: "Szkocja · Premiership", D1: "Niemcy · Bundesliga", I1: "Włochy · Serie A", SP1: "Hiszpania · LaLiga", F1: "Francja · Ligue 1", N1: "Holandia · Eredivisie", B1: "Belgia · Pro League", P1: "Portugalia · Primeira Liga", T1: "Turcja · Süper Lig", G1: "Grecja · Super League" };
  const TYPE = { market_against_model: "Kursy przeciw modelowi", odds_drop: "Spadek kursu" };
  const BOOK = { superbet: "Superbet", sts: "STS", efortuna: "Fortuna", lvbet: "LVBet", betfan: "BETFAN", betclic: "Betclic" };
  const book = (id) => id ? " " + (BOOK[id] || id) : "";
  const MARKET = { "1x2": "Zwycięzca", goals: "Gole 2,5", btts: "Obie strzelą" };
  const pickName = (pick, m) => ({ home: m.home, away: m.away, over25: "powyżej 2,5", under25: "poniżej 2,5", btts_yes: "obie strzelą", btts_no: "nie obie strzelą" }[pick] || pick);
  const prob = (m, k) => Number(m["p_" + k]);
  const best = (m, a, b) => prob(m, a) >= prob(m, b) ? a : b;
  async function call(path) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token } });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d?.error?.message || "Błąd API (" + r.status + ")"); return d;
  }
  const match = (m) => '<strong>' + esc(m.home) + ' – ' + esc(m.away) + '</strong><br><small class="review-meta">' + esc(LEAGUE[m.league] || m.league) + (m.providers?.length > 1 ? " · bukmacherzy: " + m.providers.length : "") + '</small>';
  function cell(m, a, b) {
    const k = best(m, a, b), o = m.odds?.[k];
    return '<td' + (prob(m, k) >= 0.6 ? ' class="fb-strong"' : "") + '>' + esc(pickName(k, m)) + ' <b>' + p0(prob(m, k)) + '</b><br><small class="review-meta">kurs ' + (o && o.active ? odd(o.price) + esc(book(o.provider)) : "—") + '</small></td>';
  }
  function signal(s, m) {
    const d = s.detail || {};
    const why = s.type === "odds_drop" ? odd(d.from) + " → " + odd(d.to) : "model " + p0(d.model) + ", kursy " + p0(d.market);
    return '<span class="fb-signal">' + esc(TYPE[s.type] || s.type) + ': <b>' + esc(pickName(s.pick, m)) + '</b> @ ' + odd(s.price) + esc(book(s.provider)) + '<small class="review-meta"> (' + esc(why) + ')</small></span>';
  }
  const table = (head, rows) => '<table class="table"><thead><tr>' + head.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table>";
  function render(d) {
    const only = $("fb-signals").checked, list = d.upcoming.filter((m) => !only || m.signals?.length);
    const last = d.upcoming.reduce((t, m) => Math.max(t, Date.parse(m.predicted_at)), 0);
    $("fb-message").textContent = d.upcoming.length ? "Prognozy na " + d.upcoming.length + " meczów, przeliczone " + when(last) + "." + (d.waiting ? " Na wynik czeka: " + d.waiting + "." : "") : "Brak prognoz na nadchodzące mecze.";
    $("fb-upcoming").innerHTML = list.length ? table(["Mecz", "Start", "Zwycięzca", "Gole", "Obie strzelą", "Sygnały"], list.map((m) => "<tr><td>" + match(m) + "</td><td>" + esc(when(m.start_at)) + "</td>" + cell(m, "home", "away") + cell(m, "over25", "under25") + cell(m, "btts_yes", "btts_no") + "<td>" + (m.signals?.map((s) => signal(s, m)).join("") || "—") + "</td></tr>"))
      : '<div class="empty-state">' + (only ? "Brak meczów z sygnałem." : "Brak meczów.") + "</div>";
    const done = d.accuracy.some((a) => a.n);
    $("fb-stats").innerHTML = !done && !d.signals.length ? '<div class="empty-state">Skuteczność pojawi się po pierwszych rozliczonych meczach.</div>'
      : (done ? table(["Rynek", "Pewność modelu", "Mecze", "Trafione", "Oczekiwane"], d.accuracy.filter((a) => a.n).map((a) => "<tr><td>" + esc(MARKET[a.market]) + "</td><td>" + (a.min_pct ? "od " + a.min_pct + "%" : "wszystkie") + "</td><td>" + a.n + "</td><td>" + pct(a.hit_pct) + "</td><td>" + pct(a.expected_pct) + "</td></tr>")) : "")
        + (d.signals.length ? '<h3 class="vt-h">Sygnały, stawka 1 j. po kursie z chwili wykrycia, bez podatku</h3>' + table(["Sygnał", "Wszystkie", "Rozliczone", "Wygrane", "Wynik", "ROI"], d.signals.map((s) => "<tr><td>" + esc(TYPE[s.type] || s.type) + "</td><td>" + s.n + "</td><td>" + s.settled + "</td><td>" + s.won + "</td><td>" + (s.settled ? String(s.profit_units).replace(".", ",") + " j." : "—") + "</td><td>" + pct(s.roi_pct) + "</td></tr>")) : "");
    const diff = (d.differences || []).filter((x) => x.n);
    if (diff.length) $("fb-stats").innerHTML += '<h3 class="vt-h">Różnica model–bukmacher: kto był bliżej wyniku</h3>' + table(["Różnica", "Rozliczone", "Model", "Bukmacherzy", "Naprawdę"], diff.map((x) => "<tr><td>" + (x.sign === "plus" ? "Model wyżej" : "Bukmacher wyżej") + (x.to ? " " + x.from + "–" + x.to + " pp" : " od " + x.from + " pp") + "</td><td>" + x.n + "</td><td>" + pct(x.model_pct) + "</td><td>" + pct(x.market_pct) + "</td><td><b>" + pct(x.hit_pct) + "</b></td></tr>"));
    $("fb-settled").innerHTML = d.settled.length ? table(["Mecz", "Start", "Wynik", "Zwycięzca", "Gole", "Obie strzelą"], d.settled.map((m) => {
      const hit = { home: m.hg > m.ag, away: m.ag > m.hg, over25: m.hg + m.ag > 2, under25: m.hg + m.ag < 3, btts_yes: m.hg > 0 && m.ag > 0, btts_no: !(m.hg > 0 && m.ag > 0) };
      const c = (a, b) => { const k = best(m, a, b); return "<td>" + esc(pickName(k, m)) + " " + p0(prob(m, k)) + '<br><small class="' + (hit[k] ? "fb-won" : "fb-lost") + '">' + (hit[k] ? "trafiony" : "nietrafiony") + "</small></td>"; };
      return "<tr><td>" + match(m) + "</td><td>" + esc(when(m.start_at)) + "</td><td><b>" + m.hg + ":" + m.ag + "</b></td>" + c("home", "away") + c("over25", "under25") + c("btts_yes", "btts_no") + "</tr>";
    })) : '<div class="empty-state">Brak rozliczonych meczów.</div>';
  }
  let data = null;
  async function load() {
    if (!$("fb-upcoming")) return;
    const h = $("page-title"); if (h) h.textContent = "Piłka";
    $("fb-message").textContent = "Ładowanie…";
    try { data = await call("/admin/football"); render(data); }
    catch (e) { data = null; $("fb-message").textContent = e.message; for (const id of ["fb-upcoming", "fb-stats", "fb-settled"]) $(id).innerHTML = ""; }
  }
  document.addEventListener("click", (e) => { if (e.target.closest('#admin-nav [data-view="football"]') || e.target.closest("#fb-refresh")) load(); });
  document.addEventListener("change", (e) => { if (e.target.id === "fb-signals" && data) render(data); });
})();
