"use strict";
// Rozwijane listy w stylu strony (24.12.2026). Pole <select> zostaje prawdziwe (wartość, formularze, zdarzenia change),
// własna jest tylko lista po otwarciu myszą albo klawiaturą. Na dotyk otwiera się lista systemowa, wygodniejsza na telefonie.
(() => {
  const box = document.createElement("div"); box.className = "sel-pop"; box.id = "sel-pop"; box.tabIndex = -1; box.hidden = true; box.setAttribute("role", "listbox"); document.body.append(box);
  let sel = null, rows = [], at = -1, typed = "", typedAt = 0, touch = false;
  const usable = (el) => el instanceof HTMLSelectElement && !el.multiple && !(el.size > 1) && !el.disabled;
  const mark = (i, scroll = true) => {
    rows[at]?.el.classList.remove("on"); at = i; const r = rows[i]; if (!r) { box.removeAttribute("aria-activedescendant"); return; }
    r.el.classList.add("on"); box.setAttribute("aria-activedescendant", r.el.id); if (scroll) r.el.scrollIntoView({ block: "nearest" });
  };
  function place() {
    // Lista ma dokładnie szerokość pola (właściciel, 28.12.2026, 13:15); w nagłówku tabeli szerokość kolumny. Dłuższe pozycje zawijają się.
    const b = sel.getBoundingClientRect(), th = sel.closest("th"), base = th ? th.getBoundingClientRect() : b, vw = document.documentElement.clientWidth, vh = window.innerHeight, below = vh - b.bottom - 14, above = b.top - 14, w = th ? Math.max(base.width, 130) : base.width;
    box.style.width = w + "px"; box.style.maxHeight = "none";
    const want = Math.min(box.scrollHeight + 2, 340), up = below < want && above > below; box.style.maxHeight = Math.max(120, Math.min(340, up ? above : below)) + "px";
    const p = box.getBoundingClientRect(); box.style.left = Math.max(8, Math.min(base.left, vw - p.width - 8)) + "px"; box.style.top = (up ? b.top - p.height - 6 : b.bottom + 6) + "px";
  }
  function open(el) {
    if (sel) close(false);
    // Lista otwarta z okienka (popover) musi być w nim: okienko leży nad całą stroną i zasłaniałoby listę, a klik w nią by je zamykał.
    const host = el.closest("[popover]") || document.body; if (box.parentElement !== host) host.append(box);
    sel = el; rows = []; box.textContent = ""; box.style.left = box.style.top = "0";
    const add = (o, i) => {
      const d = document.createElement("div"); d.setAttribute("role", "option"); d.id = "sel-opt-" + i; d.className = "sel-opt"; d.textContent = o.dataset.all || o.textContent; // „Dyscyplina” w polu, „Wszystkie” na liście
      d.setAttribute("aria-selected", String(o.selected));
      if (o.disabled || o.parentElement.disabled) d.setAttribute("aria-disabled", "true"); else rows.push({ el: d, i });
      d.dataset.row = String(o.disabled ? -1 : rows.length - 1); box.append(d);
    };
    let group = null;
    [...el.options].forEach((o, i) => {
      if (o.hidden) return;
      const g = o.parentElement instanceof HTMLOptGroupElement ? o.parentElement : null;
      if (g && g !== group) { const h = document.createElement("div"); h.className = "sel-group"; h.textContent = g.label; h.setAttribute("role", "presentation"); box.append(h); }
      group = g; add(o, i);
    });
    box.setAttribute("aria-label", el.getAttribute("aria-label") || document.getElementById(el.getAttribute("aria-labelledby"))?.textContent || el.labels?.[0]?.firstChild?.textContent?.trim() || "Auswählen"); box.hidden = false; el.classList.add("sel-open"); place();
    mark(rows.findIndex((r) => r.i === el.selectedIndex)); box.focus({ preventScroll: true });
  }
  function close(back = true) { if (!sel) return; const el = sel; sel = null; box.hidden = true; el.classList.remove("sel-open"); if (back) el.focus({ preventScroll: true }); }
  function pick(n) {
    const r = rows[n], el = sel; if (!r || !el) return; const changed = el.selectedIndex !== r.i; close();
    if (changed) { el.selectedIndex = r.i; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  // Ramka fokusu tylko przy obsłudze klawiaturą (26.12.2026).
  const byPointer = (el, on) => { if (usable(el)) el.classList.toggle("sel-mouse", on); };
  box.addEventListener("pointerdown", () => byPointer(sel, true));
  document.addEventListener("keydown", (e) => { byPointer(sel || e.target, false); if (e.key === "Tab") document.documentElement.classList.add("by-tab"); }, true);
  document.addEventListener("pointerdown", (e) => { document.documentElement.classList.remove("by-tab"); byPointer(e.target, true); touch = e.pointerType === "touch"; if (sel && !box.contains(e.target) && e.target !== sel) close(false); }, true);
  // Lista systemowa (dotyk) czyta nazwy wprost z pola, więc na czas wyboru „Dyscyplina” zmienia się w „Wszystkie”.
  document.addEventListener("pointerdown", (e) => {
    const el = e.target, o = touch && usable(el) ? el.options[0] : null; if (!o?.dataset.all) return; const name = o.textContent; o.textContent = o.dataset.all;
    const back = () => { o.textContent = name; ["change", "blur", "pointercancel"].forEach((t) => el.removeEventListener(t, back)); }; ["change", "blur", "pointercancel"].forEach((t) => el.addEventListener(t, back));
  }, true);
  document.addEventListener("mousedown", (e) => {
    if (box.contains(e.target)) { e.preventDefault(); return; }
    if (touch || e.button || !usable(e.target)) return;
    e.preventDefault(); if (sel === e.target) close(); else open(e.target);
  }, true);
  document.addEventListener("keydown", (e) => { if (!sel && usable(e.target) && !e.ctrlKey && !e.metaKey && [" ", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); open(e.target); } }, true);
  box.addEventListener("click", (e) => { const o = e.target.closest(".sel-opt"); if (o && o.dataset.row !== "-1") pick(Number(o.dataset.row)); });
  box.addEventListener("pointermove", (e) => { const o = e.target.closest(".sel-opt"); if (o && o.dataset.row !== "-1" && Number(o.dataset.row) !== at) mark(Number(o.dataset.row), false); });
  box.addEventListener("keydown", (e) => {
    const n = rows.length, go = { ArrowDown: Math.min(n - 1, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: n - 1, PageDown: Math.min(n - 1, at + 8), PageUp: Math.max(0, at - 8) }[e.key];
    if (go !== undefined) mark(go);
    else if (e.key === "Enter" || (e.key === " " && Date.now() - typedAt > 800)) pick(at);
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") { close(); return; }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      typed = Date.now() - typedAt > 800 ? e.key : typed + e.key; typedAt = Date.now(); const q = typed.toLocaleLowerCase("pl"), from = typed.length > 1 ? at : at + 1;
      for (let k = 0; k < n; k++) { const i = (from + k + n) % n; if (rows[i].el.textContent.trim().toLocaleLowerCase("pl").startsWith(q)) { mark(i); break; } }
    } else return;
    e.preventDefault(); e.stopPropagation();
  });
  box.addEventListener("blur", () => { if (sel) close(false); });
  window.addEventListener("scroll", (e) => { if (sel && e.target !== box) close(false); }, true);
  window.addEventListener("resize", () => close(false)); window.addEventListener("owltips:route", () => close(false));
})();
