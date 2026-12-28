"use strict";
// Adresy sekcji bez „#” (właściciel, 28.12.2026, 11:18): owltips.app/dashboard zamiast owltips.app/#dashboard.
// W kodzie sekcja ma krótką nazwę ("#tips", "#tip-<id>", "#rankings-nba"), a w pasku przeglądarki zwykły adres (/tips, /tips/<id>, /rankings/nba). Tu jest jedyna zamiana jednego na drugie.
// Dawne adresy z „#” (zakładki, wysłane linki) przechodzą na nowe. Serwer oddaje pod tymi adresami tę samą platformę: functions/_app.js.
(() => {
  const FIXED = { dashboard: "dashboard", tips: "tips", "market-edge": "market-edge", value: "value-bets", dropping: "dropping-odds", "my-tips": "my-tips", premium: "premium", help: "help" };
  const NAMES = Object.fromEntries(Object.entries(FIXED).map(([k, v]) => [v, k]));
  const LANG = document.documentElement.dataset.lang || document.documentElement.lang || "pl", BASE = /^\/[a-z]{2}\/news(\/|$)/.test(location.pathname) ? location.pathname : "/news";
  // Dawne polskie nazwy sekcji (do 24.12.2026).
  const OLD_ROUTE = { typy: "tips", typ: "tip", strategie: "strategies", strategia: "strategy", tabele: "rankings", statystyki: "premium", statistics: "premium", ustawienia: "settings", pomoc: "help", vip: "premium" };
  const OLD_STRATEGY = { "arbitraz-bukmacherski": "arbitrage-betting", "gole-w-koncowce": "late-goals", "kryterium-kellyego": "kelly-criterion", "zaklady-na-underdogow": "underdog-betting", "zarzadzanie-bankrollem": "bankroll-management", "system-dalemberta": "dalembert-system", "system-fibonacciego": "fibonacci-system" };
  function englishHash(hash) {
    const m = /^#([a-z]+)(?:-(.+))?$/i.exec(hash), to = m && Object.hasOwn(OLD_ROUTE, m[1]) && OLD_ROUTE[m[1]]; if (!to) return hash;
    return "#" + to + (m[2] && to !== "premium" ? "-" + (to === "strategy" && Object.hasOwn(OLD_STRATEGY, m[2]) ? OLD_STRATEGY[m[2]] : m[2]) : "");
  }
  /** "#tips" → "/tips". Null: to nie jest sekcja. Pusta nazwa to strona główna. */
  function toPath(name) {
    const h = String(name || "").replace(/^#/, ""); if (!h) return BASE; if (Object.hasOwn(FIXED, h)) return "/" + FIXED[h]; let m;
    if ((m = /^tip-([0-9a-f-]{36})$/i.exec(h))) return "/tips/" + m[1];
    if ((m = /^(rankings|settings|admin|editorial)(?:-([a-z0-9-]+))?$/.exec(h))) return "/" + m[1] + (m[2] ? "/" + m[2] : "");
    if ((m = /^checkout-(month|year|lifetime)$/.exec(h))) return "/checkout/" + m[1];
    if ((m = /^order-([0-9a-f-]{36})$/i.exec(h))) return "/order/" + m[1];
    if ((m = /^(strategies|calculators|(?:strategy|calculator)-([a-z0-9-]+))$/.exec(h))) return "/" + LANG + "/" + (h[0] === "s" ? "strategies" : "calculators") + (m[2] ? "/" + m[2] : "");
    return null;
  }
  /** "/tips" → "#tips". Null: to nie jest sekcja platformy, "" to strona główna albo lista newsów. */
  function fromPath(path) {
    const p = String(path || "").replace(/[?#].*$/, "").replace(/\/+$/, "") || "/"; if (p === "/" || p === "/news" || p === BASE.replace(/\/+$/, "")) return ""; let m;
    if (Object.hasOwn(NAMES, p.slice(1))) return "#" + NAMES[p.slice(1)];
    if ((m = /^\/tips\/([0-9a-f-]{36})$/i.exec(p))) return "#tip-" + m[1];
    if ((m = /^\/(rankings|settings|admin|editorial)(?:\/([a-z0-9-]+))?$/.exec(p))) return "#" + m[1] + (m[2] ? "-" + m[2] : "");
    if ((m = /^\/(checkout|order)\/([0-9a-z-]+)$/i.exec(p))) return "#" + m[1] + "-" + m[2];
    if ((m = /^\/([a-z]{2})\/(strategies|calculators)(?:\/([a-z0-9-]+))?$/.exec(p)) && m[1] === LANG) return m[3] ? "#" + (m[2] === "strategies" ? "strategy" : "calculator") + "-" + m[3] : "#" + m[2];
    return null;
  }
  const changed = () => window.dispatchEvent(new Event("owltips:route"));
  const move = (how, name) => { const to = toPath(name); if (!to) return; if (to === location.pathname) { if (how === "replaceState" && location.search) history.replaceState(history.state, "", to); return; } history[how](null, "", to); if (how === "pushState") changed(); };
  // Link z dawnym adresem: "#typy", "#tips". Inne znaki po „#” (np. powrót z logowania) zostają nietknięte.
  function legacy() {
    // Usunięte sekcje (28.12.2026) prowadzą na stronę główną.
    if (/^#(?:community|promotions?|promocj[ea]|spolecznosc)(?:-|$)/.test(location.hash)) { history.replaceState(history.state, "", location.pathname + location.search); return true; }
    const h = englishHash(location.hash), to = h.length > 1 ? toPath(h) : null; if (!to) return false; history.replaceState(history.state, "", to + location.search); return true;
  }
  legacy();
  // Wiadomości mają swój adres jak inne sekcje (właściciel, 28.12.2026, 11:44). Parametry, np. powrót z logowania, zostają.
  if (location.pathname === "/") history.replaceState(history.state, "", "/news" + location.search + location.hash);
  window.OwlRoute = {
    get hash() { return fromPath(location.pathname) || ""; }, toPath, fromPath, changed,
    /** Nowy wpis w historii. Ten sam adres nic nie zmienia, tak jak dawniej ponowne ustawienie tego samego „#”. */
    go: (name) => move("pushState", name),
    /** Podmiana adresu bez nowego wpisu i bez przerysowania. */
    replace: (name) => move("replaceState", name),
  };
  addEventListener("popstate", changed);
  addEventListener("hashchange", () => { if (legacy()) changed(); });
  // Zwykłe linki do sekcji otwierają się bez wczytywania strony od nowa.
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]"); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target === "_blank" || a.origin !== location.origin || !document.getElementById("home-view")) return;
    const to = a.hash.length > 1 ? null : fromPath(a.pathname); if (!to) return; e.preventDefault();
    if (a.pathname === location.pathname) changed(); else { history.pushState(null, "", a.pathname); changed(); }
  });
})();
