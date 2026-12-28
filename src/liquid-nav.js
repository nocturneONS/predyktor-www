// Przesuwane tło zaznaczonej pozycji w górnym menu, w lewym menu, przy czacie i konfiguracji oraz przy dzwonku i awatarze (właściciel, 28.12.2026, 09:55 i 10:02).
// Kształt się nie wygina: ta sama pastylka jedzie na nowe miejsce. Warstwa .nav-ink to kopia napisów i ikon w kolorze „na tle”,
// przycięta do pastylki, więc kolor zmienia się dokładnie na jej krawędzi. Zmieniamy tylko clip-path; ruch robi CSS.
(() => {
  "use strict";
  const phone = matchMedia("(max-width:860px)");
  function slide(box, current, pick = "a,button") {
    if (!box) return;
    const items = [...box.querySelectorAll(pick)], ink = document.createElement("div"); ink.className = "nav-ink"; ink.setAttribute("aria-hidden", "true");
    const copies = items.map((el) => { const s = document.createElement("span"), icon = el.querySelector("svg"); if (el.id !== "up-toggle") s.append(icon ? icon.cloneNode(true) : el.textContent.trim()); /* awatar nie ma kopii, leży nad pastylką */ ink.append(s); return s; });
    box.append(ink); let shown = false;
    function place(jump) {
      box.classList.toggle("liquid", !phone.matches); if (phone.matches) { shown = false; return; }
      const b = box.getBoundingClientRect(), x0 = b.left + box.clientLeft, y0 = b.top + box.clientTop; let at = null;
      items.forEach((el, i) => { const r = el.getBoundingClientRect(), s = copies[i].style, x = r.left - x0, y = r.top - y0; s.display = r.width ? "" : "none";
        s.left = x + "px"; s.top = y + "px"; s.width = r.width + "px"; s.height = r.height + "px"; if (el === current() && r.width) at = [y, box.clientWidth - x - r.width, box.clientHeight - y - r.height, x]; });
      if (!at) { ink.style.opacity = "0"; shown = false; return; }
      if (jump || !shown) { ink.style.transition = "none"; ink.style.opacity = shown || jump ? "1" : "0"; }
      ink.style.clipPath = "inset(" + at.map((v) => v.toFixed(2) + "px").join(" ") + " round 999px)";
      if (jump || !shown) { void ink.offsetWidth; ink.style.transition = ""; } // pierwsze pokazanie: pastylka pojawia się na miejscu, nie jedzie przez całe menu
      ink.style.opacity = "1"; shown = true;
    }
    new MutationObserver(() => place()).observe(box, { attributes: true, attributeFilter: ["aria-current", "aria-expanded"], subtree: true });
    new ResizeObserver(() => place(true)).observe(box); // czcionka, szerokość okna, pozycje widoczne po zalogowaniu
    phone.addEventListener("change", () => place(true)); place(true);
  }
  const link = (box) => () => box.querySelector("a[aria-current=page]");
  const top = document.getElementById("top-nav"), left = document.querySelector(".user-nav"), foot = document.querySelector(".side-foot .nav");
  slide(top, link(top)); slide(left, link(left)); slide(foot, () => foot.querySelector("#cfg-btn[aria-expanded=true]") || foot.querySelector("[aria-expanded=true]"));
  const user = document.getElementById("top-tube"); slide(user, () => user.querySelector(":is(#bell-btn,#up-toggle)[aria-expanded=true]"), "#bell-btn,#up-toggle");
})();
