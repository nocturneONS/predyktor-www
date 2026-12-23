"use strict";
// Żywe oczy sowy w logo (23.12.2026): tęczówka stoi w miejscu, źrenica podąża za kursorem lub dotykiem.
// Nakładka na zwykły plik logo: bez tego skryptu zostaje samo logo. Współrzędne z viewBox 156 230 712 564.
(() => {
  const EYES = [[392.5, 505.3], [632.2, 505.3]], IRIS = 40.5, PUPIL = 18, WIDE = 22, EDGE = 4;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const owls = [...document.querySelectorAll("[data-owl-eyes]")].map((el) => {
    el.style.position = "relative";
    el.insertAdjacentHTML("beforeend", '<svg viewBox="156 230 712 564" aria-hidden="true" focusable="false" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">' + EYES.map(([x, y]) =>
      '<g transform="translate(' + x + " " + y + ')"><path d="M-30 4Q0 20 30 4" fill="none" style="stroke:var(--owl-line,#0b0e12)" stroke-width="6" stroke-linecap="round"/><g data-lid><circle r="' + IRIS + '" fill="#fff"/><g data-pupil><circle r="' + PUPIL + '" fill="#0b0e12"/><circle cx="-6" cy="-7" r="4.5" fill="#fff"/></g></g></g>').join("") + "</svg>");
    return { el, lids: [...el.querySelectorAll("[data-lid]")], eyes: [...el.querySelectorAll("[data-pupil]")].map((n) => ({ n, dot: n.firstChild, x: 0, y: 0, r: PUPIL })) };
  });
  if (!owls.length) return;
  let mouse = null, lid = 1, blinkAt = 0, frame = 0;
  // Sowa nie podgląda: zamyka oczy, gdy wpisywane jest ukryte hasło.
  const shy = () => document.activeElement?.matches?.('input[type="password"]') === true;
  const wake = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(draw); };
  function draw(now) {
    frame = 0; let moving = false;
    const p = blinkAt ? (now - blinkAt) / 180 : 1, blinking = p < 1, open = shy() ? 0 : blinking ? Math.abs(1 - 2 * Math.max(0, p)) : 1;
    lid = blinking || still.matches ? open : lid + (open - lid) * 0.35; if (Math.abs(open - lid) < 0.01) lid = open; else moving = true;
    if (blinking) moving = true; else blinkAt = 0;
    for (const o of owls) {
      const box = o.el.getBoundingClientRect(); if (!box.width) continue;
      const k = 712 / box.width;
      o.eyes.forEach((e, i) => {
        let tx = 0, ty = 0, tr = PUPIL;
        if (mouse && !still.matches) {
          const dx = (mouse.x - box.left) * k + 156 - EYES[i][0], dy = (mouse.y - box.top) * k + 230 - EYES[i][1], d = Math.hypot(dx, dy) || 1;
          tr = d < 170 ? WIDE : PUPIL; const reach = (IRIS - tr - EDGE) * Math.min(1, d / 260); tx = dx / d * reach; ty = dy / d * reach;
        }
        const s = still.matches ? 1 : 0.18; e.x += (tx - e.x) * s; e.y += (ty - e.y) * s; e.r += (tr - e.r) * s;
        if (Math.abs(tx - e.x) + Math.abs(ty - e.y) + Math.abs(tr - e.r) > 0.05) moving = true;
        e.n.setAttribute("transform", "translate(" + e.x.toFixed(2) + " " + e.y.toFixed(2) + ")"); e.dot.setAttribute("r", e.r.toFixed(2));
      });
      o.lids.forEach((n) => { n.setAttribute("transform", "scale(1 " + Math.max(0.001, lid).toFixed(3) + ")"); n.style.opacity = lid < 0.04 ? 0 : 1; });
    }
    if (moving) wake();
  }
  const look = (e) => { mouse = { x: e.clientX, y: e.clientY }; wake(); };
  addEventListener("pointermove", look, { passive: true }); addEventListener("pointerdown", look, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { mouse = null; wake(); });
  // Klik zmienia też typ pola („Pokaż hasło”), więc sprawdzamy po nim.
  for (const type of ["focusin", "focusout", "click"]) document.addEventListener(type, () => setTimeout(wake, 0));
  document.addEventListener("visibilitychange", wake);
  (function next() { setTimeout(() => { if (!document.hidden && !still.matches && !shy()) { blinkAt = performance.now(); wake(); } next(); }, 3000 + Math.random() * 4500); })();
  wake();
})();
