/* Owltips — własne dymki zamiast domyślnych podpowiedzi przeglądarki (21.12.2026).
   Każdy element z atrybutem title dostaje dymek w stylu strony (mysz, dotyk długi i klawiatura).
   Tekst przenosimy do data-tip, żeby przeglądarka nie pokazywała własnego dymka. */
(function () {
  "use strict";
  let tip = null, current = null, timer = null;
  function ensure() {
    if (tip) return tip;
    tip = document.createElement("div");
    tip.className = "ot-tip"; tip.setAttribute("role", "tooltip"); tip.id = "ot-tip"; tip.hidden = true;
    document.body.appendChild(tip);
    return tip;
  }
  // Zoom strony (html{zoom:.9} na komputerach) — współrzędne z getBoundingClientRect przeliczamy na px dymka.
  const zoom = () => parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  // Lewe menu na komputerze to same ikony: nazwa linku jest w dymku po prawej (26.12.2026). Na telefonie nazwy widać.
  const RAIL = ".side .nav a,.side .nav-btn,.side .up-toggle", inRail = (el) => el.matches(RAIL), wide = matchMedia("(min-width:861px)");
  function adopt(el) {
    if (inRail(el)) return wide.matches && el.getAttribute("aria-expanded") !== "true" ? el.getAttribute("aria-label") || [...el.childNodes].filter((n) => !n.classList?.contains("sr-only")).map((n) => n.textContent).join("").trim() : ""; // dopisek „nowe pozycje” jest tylko dla czytników ekranu
    const t = el.getAttribute("title");
    if (t) { el.dataset.tip = t; el.removeAttribute("title"); if (!el.hasAttribute("aria-label") && !el.textContent.trim()) el.setAttribute("aria-label", t); }
    return el.dataset.tip || "";
  }
  function show(el) {
    const text = adopt(el); if (!text || !el.isConnected) return;
    const t = ensure(); current = el;
    // Strzałka zmiany kursu („1.65 → 1.95”) jest rysowana: znak z czcionki zastępczej leżał na dolnej linii.
    t.textContent = ""; text.split(" → ").forEach((part, i) => { if (i) t.insertAdjacentHTML("beforeend", '<svg class="ot-arr" viewBox="0 0 13 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="→"><path d="M1 4.5h11M8.5 1L12 4.5 8.5 8"/></svg>'); t.append(part); });
    t.hidden = false; t.dataset.place = "top";
    if (!inRail(el)) el.setAttribute("aria-describedby", "ot-tip");
    const z = zoom(), r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    const vw = innerWidth / z, vh = innerHeight / z;
    const left = Math.max(8, Math.min(vw - w - 8, (r.left + r.width / 2) / z - w / 2));
    let top = r.top / z - h - 8;
    if (top < 8) { top = r.bottom / z + 8; t.dataset.place = "bottom"; }
    if (top + h > vh - 8) top = Math.max(8, vh - h - 8);
    if (inRail(el)) { t.dataset.place = "right"; t.style.left = r.right / z + 10 + "px"; t.style.top = (r.top + r.height / 2) / z - h / 2 + "px"; requestAnimationFrame(() => t.classList.add("on")); return; }
    t.style.left = left + "px"; t.style.top = top + "px";
    t.style.setProperty("--arrow-x", Math.max(10, Math.min(w - 10, (r.left + r.width / 2) / z - left)) + "px");
    requestAnimationFrame(() => t.classList.add("on"));
  }
  function hide() {
    clearTimeout(timer);
    if (current) current.removeAttribute("aria-describedby");
    current = null;
    if (tip) { tip.classList.remove("on"); tip.hidden = true; }
  }
  window.addEventListener("owltips:route", hide);
  const target = (e) => e.target instanceof Element ? e.target.closest("[title],[data-tip]," + RAIL) : null;
  document.addEventListener("pointerover", (e) => {
    if (current && !current.isConnected) hide();   // element zniknął razem z przerysowaną listą
    const el = target(e); if (!el || el === current) return;
    adopt(el); clearTimeout(timer);
    timer = setTimeout(() => show(el), e.pointerType === "touch" ? 0 : 250);
  });
  document.addEventListener("pointerout", (e) => {
    if (e.pointerType === "touch") return;   // po dotknięciu dymek zostaje do następnego dotknięcia albo przewinięcia
    const el = target(e); if (!el) return;
    if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;
    hide();
  });
  document.addEventListener("focusin", (e) => { const el = target(e); if (el && (!inRail(el) || el.matches(":focus-visible:not(.quiet)"))) show(el); });
  document.addEventListener("focusout", hide);
  document.addEventListener("scroll", hide, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
  document.addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch" || !target(e)) hide(); });
})();
