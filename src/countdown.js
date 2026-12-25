"use strict";
// Licznik do otwarcia (26.12.2026). Czas i datę podaje serwer (data-now, data-open), więc źle ustawiony zegar w urządzeniu niczego nie zmienia.
(() => {
  const root = document.documentElement, open = Number(root.dataset.open) || Date.parse("2027-01-13T23:00:01Z"), skew = (Number(root.dataset.now) || Date.now()) - Date.now(), t0 = performance.now(), base = Date.now() + skew;
  const cells = Object.fromEntries([...document.querySelectorAll("[data-u]")].map((el) => [el.dataset.u, el])), $ = (id) => document.getElementById(id);
  // performance.now() liczy dalej, gdy ktoś przestawi zegar; po uśpieniu urządzenia czas bierzemy z zegara, jeśli jest dalej.
  const now = () => Math.max(base + performance.now() - t0, Date.now() + skew > base ? Date.now() + skew : 0);
  let done = false;
  // Losowy odstęp, żeby wszyscy nie weszli w tej samej chwili. Gdy serwer jeszcze pokazuje licznik, strona próbuje ponownie sama.
  const enter = () => { done = true; $("wl-open").hidden = true; $("opening").hidden = false; setTimeout(() => location.reload(), 800 + Math.random() * 5000); };
  function tick() {
    const left = Math.max(0, Math.ceil((open - now()) / 1000)), v = { d: Math.floor(left / 86400), h: Math.floor(left / 3600) % 24, m: Math.floor(left / 60) % 60, s: left % 60 };
    for (const k in v) { const t = String(v[k]).padStart(2, "0"); if (cells[k].textContent !== t) cells[k].textContent = t; }
    if (!left && !done) enter(); if (!done) setTimeout(tick, 1000 - (now() % 1000) + 5);
  }
  tick(); document.addEventListener("visibilitychange", () => { if (!document.hidden && !done && open <= now()) tick(); });
})();
