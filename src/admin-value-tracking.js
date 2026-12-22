"use strict";
// Panel admina — Skuteczność Value Bets (22.12.2026). Dane: GET /admin/value-tracking (tylko admin).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = (v) => v === null || v === undefined ? "—" : String(v).replace(".", ",") + "%";
  const n2 = (v) => v === null || v === undefined ? "—" : Number(v).toFixed(2).replace(".", ",");
  const when = (ms) => Number.isFinite(ms) ? new Date(ms).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
  const MARKET = { TENNIS_MATCH_WINNER: "Zwycięzca", TENNIS_MATCH_TOTAL_GAMES: "Gemy", TENNIS_MATCH_TOTAL_SETS: "Sety" };
  const TYPE = { stale_bookmaker: "Spóźniony bukmacher", own_move: "Własny ruch" };
  const OUT = { won: "wygrany", lost: "przegrany", void: "zwrot" };
  const SEL = { player_a: "gracz A", player_b: "gracz B", over: "powyżej", under: "poniżej" };
  async function call(path) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token } });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d?.error?.message || "Błąd API (" + r.status + ")"); return d;
  }
  const tile = (label, value, hint) => '<div class="metric"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong>' + (hint ? '<small>' + esc(hint) + '</small>' : "") + '</div>';
  const groupTable = (title, rows, label) => '<h3 class="vt-h">' + esc(title) + '</h3><table class="table"><thead><tr><th></th><th>Sygnały</th><th>Rozliczone</th><th>Trafienia</th><th>Oczekiwane</th><th>ROI</th><th>Śr. EV</th><th>Śr. CLV</th><th>CLV &gt; 0</th></tr></thead><tbody>'
    + rows.map((g) => '<tr><td>' + esc(label(g.key)) + '</td><td>' + g.signals + '</td><td>' + g.settled + '</td><td>' + pct(g.hit_rate_pct) + '</td><td>' + pct(g.expected_hit_rate_pct) + '</td><td>' + pct(g.roi_pct) + '</td><td>' + pct(g.avg_ev_first_pct) + '</td><td>' + pct(g.avg_clv_pct) + '</td><td>' + pct(g.clv_positive_pct) + '</td></tr>').join("") + '</tbody></table>';
  async function load() {
    const host = $("vt-list"), sum = $("vt-summary"), msg = $("vt-message"); if (!host) return;
    const h = $("page-title"); if (h) h.textContent = "Skuteczność Value";
    msg.textContent = "Ładowanie…";
    try {
      const d = await call("/admin/value-tracking?days=" + encodeURIComponent($("vt-days")?.value || "30"));
      const t = d.total;
      msg.textContent = t.signals ? "" : "Brak sygnałów w tym okresie. Zapis ruszył 22.12.2026 — statystyka pojawi się po pierwszych meczach z sygnałami.";
      sum.innerHTML = '<div class="metric-grid vt-metrics">' + tile("Sygnały", t.signals, t.pending + " czeka na wynik")
        + tile("Trafienia", pct(t.hit_rate_pct), "oczekiwane " + pct(t.expected_hit_rate_pct)) + tile("ROI (stawka 1 j.)", pct(t.roi_pct), n2(t.profit_units) + " j. z " + t.settled)
        + tile("Śr. CLV", pct(t.avg_clv_pct), pct(t.clv_positive_pct) + " z CLV > 0") + tile("Lepszy od zamknięcia", pct(t.beat_close_pct), "kurs wzięty > kurs zamknięcia") + '</div>'
        + (t.signals ? groupTable("Według typu sygnału", d.by_type, (k) => TYPE[k] || k) + groupTable("Według rynku", d.by_market, (k) => MARKET[k] || k) + groupTable("Według bukmachera", d.by_provider, (k) => k) : "");
      const items = d.items || [];
      host.innerHTML = items.length ? '<h3 class="vt-h">Sygnały (do 300 najnowszych)</h3><table class="table"><thead><tr><th>Mecz</th><th>Start</th><th>Rynek</th><th>Bukmacher</th><th>Typ</th><th>Kurs</th><th>EV</th><th>Zamknięcie</th><th>CLV</th><th>Wynik</th></tr></thead><tbody>'
        + items.map((i) => '<tr><td>' + esc(i.home_player) + ' – ' + esc(i.away_player) + '<br><small class="review-meta">' + esc(i.tournament || "") + '</small></td><td>' + esc(when(i.event_start)) + '</td><td>'
          + esc(MARKET[i.market] || i.market) + (i.line !== null ? " " + esc(String(i.line).replace(".", ",")) : "") + ' · ' + esc(i.selection === "player_a" ? i.home_player : i.selection === "player_b" ? i.away_player : SEL[i.selection] || i.selection) + '</td><td>' + esc(i.provider) + '</td><td>' + esc(TYPE[i.signal_type] || i.signal_type)
          + '</td><td>' + n2(i.odds_first) + '</td><td>' + pct(i.ev_first) + '</td><td>' + (i.close_odds ? n2(i.close_odds) : "—") + '</td><td>' + pct(i.clv_pct) + '</td><td>' + esc(OUT[i.outcome] || "czeka") + '</td></tr>').join("") + '</tbody></table>' : "";
    } catch (e) { msg.textContent = e.message; sum.innerHTML = ""; host.innerHTML = ""; }
  }
  document.addEventListener("click", (e) => { if (e.target.closest('[data-view="value-tracking"]') || e.target.closest("#vt-refresh")) load(); });
  document.addEventListener("change", (e) => { if (e.target.id === "vt-days") load(); });
})();
