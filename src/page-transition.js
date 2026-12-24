"use strict";
// Płynne przejście między stroną logowania (/login/) a platformą (/) — 22.12.2026.
// Chrome, Edge, Safari 18.2+: przejście między dokumentami (View Transitions, @view-transition w CSS).
// Pozostałe przeglądarki: wygaszenie strony przed przejściem i rozjaśnienie po wczytaniu.
(() => {
  const root = document.documentElement;
  const native = "onpagereveal" in window;
  const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let frozen = false, navigating = false;
  // Oznaczenie przejścia między stronami (inne tempo niż przejścia widoków wewnątrz platformy).
  window.addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    root.classList.add("vt-page");
    e.viewTransition.finished.finally(() => root.classList.remove("vt-page"));
  });
  if (!native && !reduced()) {
    root.classList.add("pt-enter");
    window.addEventListener("load", () => setTimeout(() => root.classList.remove("pt-enter"), 400), { once: true });
  }
  window.OwlTransition = {
    get leaving() { return frozen || navigating; },
    // Zamraża stronę (nic się już nie przerysowuje) i przechodzi pod adres z animacją.
    go(url) {
      if (navigating) return; navigating = true;
      if (native || reduced()) { location.replace(url); return; }
      root.classList.add("pt-leave");
      setTimeout(() => location.replace(url), 220);
    },
    // Zwykłe wejście na stronę (zostaje w historii przeglądarki).
    open(url) { location.assign(url); },
    freeze() { frozen = true; },
  };
})();
