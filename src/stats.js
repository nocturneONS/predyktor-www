"use strict";
// Statystyki strony (25.12.2026): własne, bez cookies i bez zapisywania czegokolwiek w przeglądarce. Dane idą tylko do naszego serwera (workers/user-api/site-stats.ts).
// Nie liczymy redakcji (admin, moderator, redaktor) ani osób, których przeglądarka prosi o niezbieranie danych (Global Privacy Control, Do Not Track).
(() => {
  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1" || navigator.webdriver) return;
  const API = "https://predyktor-user-api.psz3ola4.workers.dev", IDLE = 60000, q = new URLSearchParams(location.search);
  let view = null, key = null, ms = 0, sent = 0, touched = Date.now(), first = true, run = 0;
  const post = (path, body) => fetch(API + path, { method: "POST", keepalive: true, credentials: "omit", headers: { "content-type": "text/plain" }, body: JSON.stringify(body) });
  // Dyscyplina (27.12.2026): z otwartego typu albo rankingu, a w Market Edge, Value Bets i Dropping odds z filtra. Zapisujemy ją przy wyświetleniu, bez osoby.
  const TABLE = { atp: "tennis", wta: "tennis", nba: "nba", nhl: "nhl", cs2: "cs2" };
  function sportOf(path) {
    const tip = /^\/tips\/(.+)$/.exec(path); if (tip) return window.OwlPlatform?.tips?.().find((t) => t.id === tip[1])?.sport;
    const t = /^#rankings-(.+)$/.exec(path); return t ? TABLE[t[1]] || "football" : undefined;
  }
  const sport = (name) => { if (view && name) post("/stats/sport", { view, sport: name }).catch(() => {}); };
  // Sekcja i adres bez parametrów. Strategie i kalkulatory mają jeden zapis, niezależnie od tego, którym adresem ktoś wszedł.
  function place() {
    if (/\/login\/?$/.test(location.pathname)) return ["login", "/login"];
    if (document.getElementById("clock")) return ["start", "/start"];
    const h = (window.OwlRoute?.hash || "").slice(1), slug = window.__OWLTIPS_POST__?.slug;
    const own = window.__OWLTIPS_PAGE__; if (!h && own?.section) return [own.section, "/" + own.section + (own.id ? "/" + own.id : "")];
    if (!h) return slug ? ["post", "/news/" + slug] : ["news", window.__OWLTIPS_NEWS__?.path || "/"];
    const tip = /^tip-([0-9a-f-]{36})$/i.exec(h); if (tip) return ["tips", "/tips/" + tip[1].toLowerCase()];
    const learn = /^(strateg(?:ies|y)|calculators?)(?:-([a-z0-9-]+))?$/.exec(h); if (learn) { const s = learn[1][0] === "s" ? "strategies" : "calculators"; return [s, "/" + s + (learn[2] ? "/" + learn[2] : "")]; }
    const m = /^(statistics|rankings|community|market-edge|value|dropping|dashboard|tips|premium|settings|help)(?:-[a-z0-9-]+)?$/.exec(h); if (!m) return null;
    return [m[1], "#" + h];
  }
  function flush() { if (!view || ms - sent < 1000) return; sent = ms; post("/stats/time", { view, ms }).catch(() => {}); }
  async function track() {
    const plan = window.OwlPlatform ? window.OwlPlatform.plan() : "guest", p = place(); if (plan === null || plan === "staff" || !p) { if (plan !== null) { flush(); view = key = null; } return; }
    if (p[1] === key) return; flush(); const n = ++run; key = p[1]; view = null; ms = sent = 0; const known = sportOf(key);
    try {
      const r = await post("/stats/view", { section: p[0], path: p[1], plan, sport: known, lang: (document.documentElement.dataset.lang || document.documentElement.lang).slice(0, 2), ...(first && { ref: document.referrer, source: q.get("utm_source"), campaign: q.get("utm_campaign") }) });
      first = false; const d = await r.json(); if (n === run) { view = d.view; if (!known && /^\/tips\//.test(key)) setTimeout(() => { if (n === run) sport(sportOf(key)); }, 4000); } // lista typów mogła się jeszcze nie wczytać
    } catch { /* statystyki nigdy nie przeszkadzają stronie */ }
  }
  for (const t of ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"]) addEventListener(t, () => { touched = Date.now(); }, { passive: true, capture: true });
  setInterval(() => { if (!document.hidden && Date.now() - touched < IDLE) ms += 1000; }, 1000);
  document.addEventListener("change", (e) => { if (/^(vb|lb|do)-sport$/.test(e.target?.id)) sport(e.target.value); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); }); addEventListener("pagehide", flush);
  // Po zmianie adresu strona może jeszcze przekierować (np. konto Free z Typów na Premium), stąd krótka zwłoka.
  let wait = null; const soon = () => { clearTimeout(wait); wait = setTimeout(track, 400); }; addEventListener("owltips:route", soon); addEventListener("predyktor:profile", soon);
  let tries = 0; const start = setInterval(() => { if (!window.OwlPlatform && document.getElementById("home-view") && tries++ < 20) return; if (window.OwlPlatform?.plan() === null && tries++ < 40) return; clearInterval(start); track(); }, 250);
})();
