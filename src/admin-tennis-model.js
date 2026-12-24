"use strict";
// Panel admina — Model tenisa (24.12.2026): prosty model obok obecnych. Dane: GET /admin/tennis-model (tylko admin).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v, d = 1) => v === null || v === undefined ? "—" : Number(v).toFixed(d).replace(".", ",");
  const pct = (v, d = 1) => v === null || v === undefined ? "—" : num(v, d) + "%";
  const when = (iso) => new Date(iso).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const NAME = { simple: "Prosty (Elo + ranking)", v1: "Starszy model", v2: "Nowszy model (Market Edge)", market: "Kursy" };
  const SURFACE = { Hard: "twarda", Clay: "mączka", Grass: "trawa", Carpet: "dywan" };
  async function call(path) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token } });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d?.error?.message || "Błąd API (" + r.status + ")"); return d;
  }
  const table = (head, rows, cls) => '<div class="table-wrap' + (cls ? " " + cls : "") + '"><table class="table"><thead><tr>' + head.map((h) => "<th>" + esc(h) + "</th>").join("") + "</tr></thead><tbody>" + rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
  const compare = (title, c) => '<h3 class="vt-h">' + esc(title) + " · mecze: " + c.matches + ", rozliczone: " + c.settled + "</h3>"
    + (c.matches ? table(["", "Odległość od kursów", "Trafiony zwycięzca", "Błąd (logloss)"], c.lines.map((l) => ["<b>" + esc(NAME[l.name]) + "</b>", l.gap_pp === null ? "—" : num(l.gap_pp) + " pp", pct(l.hit_pct), num(l.logloss, 3)])) : '<p class="review-meta">Jeszcze brak wspólnych meczów.</p>');
  // Wiersz od strony zawodnika, którego model ceni wyżej niż bukmacherzy.
  const side = (r) => {
    const a = r.diff_pp === null ? r.simple >= 0.5 : r.diff_pp >= 0, p = (v) => v === null || v === undefined ? null : 100 * (a ? v : 1 - v);
    return { player: a ? r.player_a : r.player_b, rival: a ? r.player_b : r.player_a, simple: p(r.simple), market: p(r.market), open: p(r.open), v1: p(r.v1), v2: p(r.v2), diff: r.diff_pp === null ? null : Math.abs(r.diff_pp), won: r.won_a === null ? null : r.won_a === a };
  };
  const HEAD = ["Zawodnik", "Model", "Kursy teraz", "Różnica", "Kursy na otwarciu", "Starszy", "Nowszy", "Start"];
  const cells = (r, min) => {
    const s = side(r), big = s.diff !== null && s.diff >= min;
    return ["<b>" + esc(s.player) + "</b> – " + esc(s.rival) + '<br><small class="review-meta">' + esc([r.tournament, SURFACE[r.surface] || "bez nawierzchni"].filter(Boolean).join(" · ")) + "</small>", pct(s.simple, 0),
      pct(s.market, 0) + (r.books ? '<br><small class="review-meta">bukmacherzy: ' + r.books + "</small>" : ""), s.diff === null ? "—" : big ? '<span class="pill warning">+' + num(s.diff) + " pp</span>" : "+" + num(s.diff) + " pp", pct(s.open, 0), pct(s.v1, 0), pct(s.v2, 0), esc(when(r.start_at))];
  };
  function render(d) {
    const byDiff = [...d.upcoming].sort((a, b) => Math.abs(b.diff_pp ?? -1) - Math.abs(a.diff_pp ?? -1));
    $("tm-summary").innerHTML = compare("Prosty i starszy model", d.all) + compare("Wszystkie trzy modele", d.with_v2)
      + '<h3 class="vt-h">Gdy model różni się od kursów: kto miał rację</h3>'
      + table(["Różnica", "Mecze", "Model dawał", "Kursy dawały", "Wygrało"], d.anomalies.map((x) => [x.to ? x.from + "–" + x.to + " pp" : "od " + x.from + " pp", x.n, pct(x.model_pct), pct(x.market_pct), "<b>" + pct(x.won_pct) + "</b>"]));
    $("tm-upcoming").innerHTML = '<h3 class="vt-h">Nadchodzące, od największej różnicy</h3>' + (byDiff.length ? table(HEAD, byDiff.map((r) => cells(r, d.min_diff_pp)), "tm-wide") : '<p class="review-meta">Brak nadchodzących meczów z prognozą.</p>');
    $("tm-settled").innerHTML = '<h3 class="vt-h">Rozliczone (do 100 najnowszych)</h3>' + (d.settled.length ? table([...HEAD, "Wynik"], d.settled.map((r) => [...cells(r, d.min_diff_pp), side(r).won ? "wygrał" : "przegrał"]), "tm-wide") : '<p class="review-meta">Jeszcze brak rozliczonych meczów.</p>');
  }
  const clear = () => ["tm-upcoming", "tm-summary", "tm-settled"].forEach((id) => { $(id).innerHTML = ""; });
  async function load() {
    const msg = $("tm-message"); if (!msg) return;
    const h = $("page-title"); if (h) h.textContent = "Model tenisa";
    msg.textContent = "Ładowanie…";
    try {
      const d = await call("/admin/tennis-model");
      if (!d.ready) { msg.textContent = "Prosty model nie jest jeszcze uruchomiony."; clear(); return; }
      msg.textContent = ""; render(d);
    } catch (e) { msg.textContent = e.message; clear(); }
  }
  document.addEventListener("click", (e) => { if (e.target.closest('[data-view="tennis-model"]') || e.target.closest("#tm-refresh")) load(); });
})();
