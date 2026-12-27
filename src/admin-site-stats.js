"use strict";
// Panel admina — Statystyki strony (25.12.2026): ruch z własnego licznika bez cookies. Dane: GET /admin/site-stats (tylko admin).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev", $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (v) => Number(v || 0).toLocaleString("pl-PL"), pct = (a, b) => (b ? Math.round((a / b) * 100) : 0) + "%";
  const time = (v) => { const s = Math.round((v || 0) / 1000); return s < 60 ? s + " s" : Math.floor(s / 60) + " min " + String(s % 60).padStart(2, "0") + " s"; };
  const SECTION = { start: "Licznik do otwarcia", news: "Newsy", post: "Strona newsa", strategies: "Strategie", calculators: "Kalkulatory", statistics: "Statystyki", rankings: "Rankingi", community: "Społeczność", "market-edge": "Market Edge", value: "Value Bets", dropping: "Dropping odds", tips: "Typy", premium: "Premium", settings: "Ustawienia", help: "Pomoc", login: "Logowanie i rejestracja" };
  const DEVICE = { desktop: "Komputer", phone: "Telefon", tablet: "Tablet" }, PLAN = { guest: "Niezalogowani", free: "Free", premium: "Premium" };
  const names = (type) => { try { const d = new Intl.DisplayNames("pl", { type }); return (k) => { try { return d.of(k) || k; } catch { return k; } }; } catch { return (k) => k; } };
  const country = names("region"), langName = names("language"), language = (k) => k === "us" ? "angielski (USA)" : k === "en" ? "angielski (UK)" : langName(k), flag = (k) => '<span class="fi fi-' + esc(String(k).toLowerCase()) + '" aria-hidden="true"></span> ';
  const path = (k) => k === "/" ? "Newsy (strona główna)" : k === "/login" ? "Logowanie i rejestracja" : k === "#tip" ? "Szczegóły typu" : SECTION[String(k).slice(1)] || String(k).replace(/^#/, "");
  let run = 0;
  // Zmiana względem poprzedniego okresu tej samej długości.
  const change = (now, was) => !was ? "brak danych z poprzedniego okresu" : now === was ? "bez zmian" : (now > was ? "+" : "−") + Math.abs(Math.round((now - was) / was * 100)) + "% do poprzedniego okresu";
  const tile = (label, value, hint) => '<div class="metric"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong><small>' + esc(hint) + '</small></div>';
  function bars(title, rows, label, total, extra) {
    const max = Math.max(1, ...rows.map((r) => r.n));
    return '<section class="panel ss-box"><h3>' + esc(title) + '</h3>' + (rows.length ? '<ul class="ss-bars">' + rows.map((r) => '<li><span class="ss-l">' + label(r) + '</span><span class="ss-n">' + num(r.n) + '<small>' + esc(extra ? extra(r) : pct(r.n, total)) + '</small></span><i style="width:' + (r.n / max * 100).toFixed(1) + '%"></i></li>').join("") + '</ul>' : '<p class="review-meta">Brak danych.</p>') + '</section>';
  }
  function chart(series) {
    const max = Math.max(1, ...series.map((d) => d.views)), every = Math.ceil(series.length / 10), day = (d) => d.slice(8) + "." + d.slice(5, 7);
    return '<section class="panel ss-box"><h3>Ruch dzień po dniu</h3><p class="ss-key"><i></i> wyświetlenia <i class="on"></i> odwiedzający</p><div class="ss-chart" role="img" aria-label="Wyświetlenia i odwiedzający w kolejnych dniach, najwięcej wyświetleń: ' + max + '">'
      + series.map((d, i) => '<div title="' + day(d.day) + ": " + num(d.visitors) + " odwiedzających, " + num(d.visits) + " wizyt, " + num(d.views) + ' wyświetleń"><b style="height:' + (d.views / max * 100).toFixed(1) + '%"><u style="height:' + (d.views ? Math.min(100, d.visitors / d.views * 100) : 0).toFixed(1) + '%"></u></b><small>' + ((series.length - 1 - i) % every ? "" : day(d.day)) + '</small></div>').join("") + '</div></section>';
  }
  // Lista oczekujących (26.12.2026): liczby i plik z potwierdzonymi adresami. Adresy pobieramy dopiero po kliknięciu.
  const LANG_API = async (q = "") => { const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie."); const r = await fetch(API + "/admin/waitlist" + q, { cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token } }), d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.message || "Błąd API (" + r.status + ")"); return d; };
  async function waitlist() {
    const host = $("wl-admin"); if (!host) return;
    try { const d = await LANG_API(); host.innerHTML = '<div class="panel-head"><div><h3>Lista oczekujących</h3><p>Potwierdzone: <b>' + num(d.confirmed) + '</b>. Czekają na kliknięcie linku: ' + num(d.pending) + (d.queued ? ', w tym e-mail jeszcze nie wysłany: ' + num(d.queued) : '') + '. E-maile dziś: ' + num(d.mail_today) + ' z ' + num(d.mail_cap) + '.' + (d.langs.length ? ' Języki: ' + d.langs.map((x) => esc(language(x.k)) + ' ' + num(x.n)).join(', ') + '.' : '') + '</p></div>' + (d.confirmed ? '<button class="button secondary" type="button" id="wl-csv">Pobierz CSV</button>' : '') + '</div>'; }
    catch (e) { host.innerHTML = '<h3>Lista oczekujących</h3><p class="review-meta">' + esc(e.message) + '</p>'; }
  }
  async function csv(b) {
    b.disabled = true;
    try { const d = await LANG_API("?people=1"), text = "\ufeffe-mail,język,potwierdzono\r\n" + d.people.map((p) => [p.email, p.lang, new Date(p.confirmed).toISOString()].join(",")).join("\r\n"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = "owltips-lista-oczekujacych.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
    catch (e) { $("ss-message").textContent = e.message; } finally { b.disabled = false; }
  }
  async function load() {
    waitlist();
    const host = $("ss-body"), msg = $("ss-message"), n = ++run; if (!host) return; const h = $("page-title"); if (h) h.textContent = "Statystyki strony"; msg.textContent = "Ładowanie…";
    try {
      const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
      const r = await fetch(API + "/admin/site-stats?days=" + $("ss-days").value, { cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token } }), d = await r.json().catch(() => ({})); if (n !== run) return;
      if (!r.ok) throw Error(d.message || "Błąd API (" + r.status + ")"); const t = d.totals, p = d.previous, v = t.visits; msg.textContent = "";
      host.innerHTML = '<div class="metric-grid ss-metrics">' + tile("Teraz na stronie", num(d.now), "w ostatnich 5 minutach") + tile("Odwiedzający", num(t.visitors), change(t.visitors, p.visitors)) + tile("Wizyty", num(v), change(v, p.visits)) + tile("Wyświetlenia", num(t.views), change(t.views, p.views))
        + tile("Średni czas wizyty", time(v ? t.ms / v : 0), "aktywnego oglądania") + tile("Jedna strona i wyjście", pct(t.single, v), "wizyt z jednym wyświetleniem") + '</div>'
        + (v ? chart(d.series) + '<div class="ss-grid">'
          + bars("Skąd przychodzą", d.sources, (x) => esc(x.k === "direct" ? "Bezpośrednio lub nieznane" : x.k), v) + bars("Kraje", d.countries, (x) => flag(x.k) + esc(country(x.k)), v) + bars("Miasta (przybliżone)", d.cities, (x) => flag(x.country || "xx") + esc(x.k), v)
          + bars("Sekcje", d.sections, (x) => esc(SECTION[x.k] || x.k), t.views, (x) => "śr. " + time(x.avg_ms)) + bars("Podstrony", d.paths, (x) => esc(path(x.k)), t.views, (x) => "śr. " + time(x.avg_ms)) + bars("Pierwsza strona wizyty", d.landings, (x) => esc(path(x.k)), v)
          + bars("Kto odwiedza", d.plans, (x) => esc(PLAN[x.k] || x.k), v) + bars("Urządzenia", d.devices, (x) => esc(DEVICE[x.k] || x.k), v) + bars("Przeglądarki", d.browsers, (x) => esc(x.k), v) + bars("Systemy", d.systems, (x) => esc(x.k), v) + bars("Język strony", d.languages, (x) => esc(language(x.k)), v)
          + (d.campaigns.length ? bars("Kampanie (utm_campaign)", d.campaigns, (x) => esc(x.k), v) : "") + '</div>' : '<p class="placeholder">Brak wizyt w tym okresie. Liczymy od 25.12.2026; Twoich wejść i wejść redakcji nie liczymy.</p>');
    } catch (e) { if (n === run) { host.innerHTML = ""; msg.textContent = e.message; } }
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("#wl-csv"); if (b) return csv(b); if (e.target.closest('.nav-item[data-view="site-stats"]') || e.target.closest("#ss-refresh")) load(); });
  document.addEventListener("change", (e) => { if (e.target.id === "ss-days") load(); });
})();
