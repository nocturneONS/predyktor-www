// Płynne tło zaznaczonego linku w górnym menu (właściciel, 28.12.2026, 09:32): jak rtęć w szklanej rurce.
// Warstwa .nav-ink to kopia napisów w kolorze „na rtęci”, przycięta do kształtu kropli. Kropla ma dwa końce na osobnych sprężynach:
// przedni rusza pierwszy, tylny dogania, a między nimi robi się przewężenie. Zmieniamy tylko clip-path, więc układ strony się nie przelicza.
(() => {
  "use strict";
  const nav = document.getElementById("top-nav"); if (!nav || !CSS.supports("clip-path", 'path("M0 0L1 0L1 1Z")')) return;
  const phone = matchMedia("(max-width:860px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const ink = document.createElement("div"); ink.className = "nav-ink"; ink.setAttribute("aria-hidden", "true");
  ink.append(...[...nav.querySelectorAll("a")].map((a) => { const s = document.createElement("span"); s.dataset.copy = a.dataset.nav; s.textContent = a.textContent.trim(); return s; }));
  nav.append(ink);
  const FAST = [340, 27], SLOW = [165, 22], VOL = [210, 27]; // sprężystość i tłumienie
  const s = { l: 0, r: 0, v: 0, vl: 0, vr: 0, vv: 0 }; let to = { l: 0, r: 0, v: 0 }, raf = 0, last = 0, box = null, placed = false;
  const active = () => nav.querySelector("a[aria-current=page]");
  function measure() {
    const a = active(), on = a && a.offsetWidth; if (!box && !on) return false;
    if (on) { box = { y: a.offsetTop + a.offsetHeight / 2, h: a.offsetHeight / 2 }; to = { l: a.offsetLeft, r: a.offsetLeft + a.offsetWidth, v: 1 }; } else to = { ...to, v: 0 };
    return true;
  }
  /** Kształt: półkola na końcach, a w środku przewężenie tym większe, im bardziej kropla jest rozciągnięta. */
  function shape() {
    const v = Math.max(0, s.v); if (v < .02) return "inset(50%)";
    const mid = (s.l + s.r) / 2, half = Math.max(4, (s.r - s.l) / 2) * Math.min(1, v), l = Math.max(2, mid - half), r = Math.min(nav.clientWidth - 2, mid + half), h = Math.min(box.h * Math.min(1, v), half);
    const long = Math.max(0, (r - l) / Math.max(1, to.r - to.l) - 1), pinch = Math.min(.62, long * .5 / (1 + long * .45)), top = [], N = 44;
    for (let i = 0; i <= N; i++) {
      const u = (1 - Math.cos(Math.PI * i / N)) / 2, x = l + (r - l) * u, d = Math.min(x - l, r - x);
      const cap = d < h ? Math.sqrt(Math.max(0, h * h - (h - d) * (h - d))) : h; top.push([x, cap * (1 - pinch * Math.sin(Math.PI * u) ** 2)]);
    }
    const p = (x, y) => x.toFixed(2) + " " + y.toFixed(2);
    return 'path("M' + top.map(([x, y]) => p(x, box.y - y)).join("L") + "L" + top.reverse().map(([x, y]) => p(x, box.y + y)).join("L") + 'Z")';
  }
  const draw = () => { ink.style.clipPath = shape(); };
  function rest() { cancelAnimationFrame(raf); raf = 0; Object.assign(s, to, { vl: 0, vr: 0, vv: 0 }); draw(); }
  function tick(now) {
    let dt = Math.min(.034, (now - last) / 1000); last = now; const right = to.l + to.r > s.l + s.r;
    for (; dt > 0; dt -= .004) { const h = Math.min(.004, dt), step = (x, vel, goal, [k, c]) => { s[vel] += ((goal - s[x]) * k - s[vel] * c) * h; s[x] += s[vel] * h; };
      step("l", "vl", to.l, right ? SLOW : FAST); step("r", "vr", to.r, right ? FAST : SLOW); step("v", "vv", to.v, VOL); }
    if (Math.abs(to.l - s.l) + Math.abs(to.r - s.r) < .3 && Math.abs(to.v - s.v) < .005 && Math.abs(s.vl) + Math.abs(s.vr) < 4) return rest();
    draw(); raf = requestAnimationFrame(tick);
  }
  function move(jump) {
    nav.classList.toggle("liquid", !phone.matches); if (phone.matches || !measure()) return;
    if (jump || calm.matches || !placed || document.hidden) { placed = true; return rest(); }
    if (s.v < .05) Object.assign(s, { l: to.l, r: to.r, vl: 0, vr: 0 }); // kropli nie było: wyrasta w nowym miejscu
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  new MutationObserver(() => move()).observe(nav, { attributes: true, attributeFilter: ["aria-current"], subtree: true });
  new ResizeObserver(() => move(true)).observe(nav); // czcionka, szerokość okna, pojawienie się Dashboardu po zalogowaniu
  phone.addEventListener("change", () => move(true)); move(true);
})();
