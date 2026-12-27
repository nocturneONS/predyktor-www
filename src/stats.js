"use strict";
// Statystyki strony (25.12.2026): własne, bez cookies i bez zapisywania czegokolwiek w przeglądarce. Dane idą tylko do naszego serwera (workers/user-api/site-stats.ts).
// Nie liczymy redakcji (admin, moderator, redaktor) ani osób, których przeglądarka prosi o niezbieranie danych (Global Privacy Control, Do Not Track).
(() => {
  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1" || navigator.webdriver) return;
  const API = "https://predyktor-user-api.psz3ola4.workers.dev", IDLE = 60000, q = new URLSearchParams(location.search);
  let view = null, key = null, ms = 0, sent = 0, touched = Date.now(), first = true, run = 0;
  const post = (path, body) => fetch(API + path, { method: "POST", keepalive: true, credentials: "omit", headers: { "content-type": "text/plain" }, body: JSON.stringify(body) });
  // Sekcja i adres bez numerów typów i bez parametrów.
  function place() {
    if (/\/login\/?$/.test(location.pathname)) return ["login", "/login"];
    if (document.getElementById("clock")) return ["start", "/start"];
    const h = location.hash.slice(1), slug = window.__OWLTIPS_POST__?.slug;
    const own = window.__OWLTIPS_PAGE__; if (!h && own?.section) return [own.section, "/" + own.section + (own.id ? "/" + own.id : "")];
    if (!h) return slug ? ["post", "/news/" + slug] : ["news", window.__OWLTIPS_NEWS__?.path || "/"];
    if (/^tip-/.test(h)) return ["tips", "#tip"];
    const m = /^(strateg(?:ies|y)|calculators?|statistics|rankings|community|market-edge|value|dropping|tips|premium|settings|help)(?:-[a-z0-9-]+)?$/.exec(h); if (!m) return null;
    return [m[1] === "strategy" ? "strategies" : m[1] === "calculator" ? "calculators" : m[1], "#" + h];
  }
  function flush() { if (!view || ms - sent < 1000) return; sent = ms; post("/stats/time", { view, ms }).catch(() => {}); }
  async function track() {
    const plan = window.OwlPlatform ? window.OwlPlatform.plan() : "guest", p = place(); if (plan === null || plan === "staff" || !p) { if (plan !== null) { flush(); view = key = null; } return; }
    if (p[1] === key) return; flush(); const n = ++run; key = p[1]; view = null; ms = sent = 0;
    try {
      const r = await post("/stats/view", { section: p[0], path: p[1], plan, lang: (document.documentElement.dataset.lang || document.documentElement.lang).slice(0, 2), ...(first && { ref: document.referrer, source: q.get("utm_source"), campaign: q.get("utm_campaign") }) });
      first = false; const d = await r.json(); if (n === run) view = d.view;
    } catch { /* statystyki nigdy nie przeszkadzają stronie */ }
  }
  for (const t of ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"]) addEventListener(t, () => { touched = Date.now(); }, { passive: true, capture: true });
  setInterval(() => { if (!document.hidden && Date.now() - touched < IDLE) ms += 1000; }, 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); }); addEventListener("pagehide", flush);
  // Po zmianie adresu strona może jeszcze przekierować (np. konto Free z Typów na Premium), stąd krótka zwłoka.
  let wait = null; const soon = () => { clearTimeout(wait); wait = setTimeout(track, 400); }; addEventListener("hashchange", soon); addEventListener("predyktor:profile", soon);
  let tries = 0; const start = setInterval(() => { if (!window.OwlPlatform && document.getElementById("home-view") && tries++ < 20) return; if (window.OwlPlatform?.plan() === null && tries++ < 40) return; clearInterval(start); track(); }, 250);
})();
