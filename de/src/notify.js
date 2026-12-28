"use strict";
// Powiadomienia na stronie (23.12.2026): prostokąt w prawym dolnym rogu, na każdej podstronie, jak dawniej w Gadu-Gadu.
// Zdarzenia przychodzą jednym połączeniem (/feed), więc strona nie odpytuje serwera co chwilę. Typy bierzemy z platformy (window.OwlPlatform).
(() => {
  const FEED = "wss://predyktor-chat.psz3ola4.workers.dev/feed";
  const KEY = "owltips-notify", SEEN = "owltips-notify-seen";
  const SHOW_MS = 9000, GAP_MS = 1200, ODDS_PCT = 5;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  // Jedyne powiadomienie na stronie (właściciel, 28.12.2026, 10:39): obserwowany kurs zmienił się o min. 5%. Obserwowany = kciuk w górę albo w dół, w Typach i przy kursach.
  // Dawne ustawienie „Włączone” (on) nadal gasi całość.
  const saved = read(KEY, {}), prefs = { odds: saved.on !== false && saved.odds !== false };
  const P = () => window.OwlPlatform;

  // ---------- okienko ----------
  const ICON = {
    odds: '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>', drops: '<path d="M4 7l5 5 4-4 7 8"/><path d="M15 16h5v-5"/>',
  };
  const box = document.createElement("section"); box.className = "ntf-box"; box.setAttribute("aria-label", "Benachrichtigungen"); box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite");
  document.body.appendChild(box);
  const queue = []; let busy = false;
  const room = () => box.childElementCount < (matchMedia("(max-width:600px)").matches ? 1 : 3);
  function push(n) {
    if (!prefs.odds) return;
    remember(n);
    queue.push(n); if (queue.length > 5) queue.splice(0, queue.length - 5);
    next();
  }
  function next() {
    if (busy || document.hidden || !queue.length || !room()) return;
    busy = true; draw(queue.shift()); setTimeout(() => { busy = false; next(); }, GAP_MS);
  }
  // Zmiana kursu obok kursów: spadek na czerwono, wzrost na zielono (właściciel, 26.12.2026, 23:39).
  const change = (n) => { if (!n.pct) return []; const x = document.createElement("em"); x.className = /^\+/.test(n.pct) ? "up" : "dn"; x.textContent = n.pct; return [" ", x]; };
  const signed = (v) => (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1).replace(".", ",") + "%";
  function draw(n) {
    const el = document.createElement("article"); el.className = "ntf"; el.dataset.kind = n.kind;
    el.innerHTML = '<header><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n.icon] + "</svg><b></b><button type=\"button\" class=\"ntf-x\" aria-label=\"Benachrichtigung schließen\">×</button></header><a class=\"ntf-body\"><strong></strong><span></span></a>";
    el.querySelector("b").textContent = n.head; el.querySelector("strong").append(n.title, ...change(n)); el.querySelector("span").textContent = n.text || "";
    const a = el.querySelector("a"); a.href = "/" + n.hash;
    let timer = null; const close = () => { clearTimeout(timer); if (el.classList.contains("out")) return; el.classList.add("out"); setTimeout(() => { el.remove(); next(); }, 220); };
    const wait = () => { clearTimeout(timer); timer = setTimeout(close, SHOW_MS); };
    el.addEventListener("mouseenter", () => clearTimeout(timer)); el.addEventListener("mouseleave", wait);
    el.addEventListener("focusin", () => clearTimeout(timer)); el.addEventListener("focusout", wait);
    el.querySelector(".ntf-x").addEventListener("click", close);
    a.addEventListener("click", (e) => { if (document.getElementById("detail-view") && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); location.hash = n.hash; } close(); });
    box.appendChild(el); wait();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) next(); });

  // ---------- dzwonek w górnym pasku (25.12.2026): 20 ostatnich powiadomień z tej przeglądarki, osobno dla każdego konta ----------
  const bellBtn = document.getElementById("bell-btn"), bellPop = document.getElementById("bell-pop"), bellCount = document.getElementById("bell-count");
  // Lista trwa jedną sesję (26.12.2026, 21:37). Koniec sesji to wylogowanie (src/auth.js) albo zamknięcie przeglądarki: znika wtedy plik cookie sesji.
  // Przeglądarka, która po starcie przywraca karty, zostawia go, dlatego sesję kończy też 30 minut bez otwartej strony.
  const ALIVE = "owltips-alive", alive = () => write(ALIVE, Date.now());
  (() => {
    const last = Number(read(ALIVE, 0)), cookie = !navigator.cookieEnabled || /(?:^|; )owltips-session=1/.test(document.cookie);
    if (!cookie || (last && Date.now() - last > 30 * 60000)) try { Object.keys(localStorage).filter((k) => k.startsWith("owltips-bell:")).forEach((k) => localStorage.removeItem(k)); } catch {}
    document.cookie = "owltips-session=1; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; secure" : "");
    alive(); setInterval(alive, 60000); window.addEventListener("pagehide", alive);
  })();
  const bellKey = () => "owltips-bell:" + (P()?.uid() || ""), bell = () => { const b = { items: [], seen: 0, ...read(bellKey(), {}) }; b.items = b.items.filter((i) => i.kind === "odds"); return b; };
  function remember(n) { if (!P()?.uid()) return; const b = bell(); b.items = [{ kind: n.kind, icon: n.icon, head: n.head, title: n.title, pct: n.pct, text: n.text, hash: n.hash, t: Date.now() }, ...b.items].slice(0, 20); if (!bellPop.hidden) b.seen = Date.now(); write(bellKey(), b); drawBell(); }
  function drawBell() {
    if (!bellBtn) return; const b = P()?.uid() ? bell() : { items: [], seen: 0 }, n = b.items.filter((i) => i.t > b.seen).length;
    bellCount.hidden = !n; bellCount.textContent = n > 9 ? "9+" : n; bellBtn.setAttribute("aria-label", "Benachrichtigungen" + (n ? ": " + n : ""));
    if (bellPop.hidden) return; bellPop.replaceChildren();
    const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }, head = el("div", "bell-head"); head.append(el("b", "", "Benachrichtigungen"));
    if (b.items.length) { const c = el("button", "", "Leeren"); c.type = "button"; c.dataset.bell = "clear"; head.append(c); } bellPop.append(head);
    if (!P()?.premium()) { bellPop.append(el("p", "", "Benachrichtigungen über Quotenänderungen gibt es mit Premium.")); const a = el("a", "bell-more", "Premium ansehen"); a.href = "#premium"; bellPop.append(a); return; }
    if (!prefs.odds) bellPop.append(el("p", "", "Benachrichtigungen sind ausgeschaltet. Du kannst sie in den Einstellungen einschalten.")); else if (!b.items.length) bellPop.append(el("p", "", "Nichts Neues. Benachrichtigungen erscheinen hier, solange du die Seite geöffnet hast."));
    const list = el("ul"); for (const i of b.items) { const li = el("li"), a = el("a"); a.href = "/" + String(i.hash || "#"); a.dataset.hash = i.hash || ""; const st = el("strong", "", i.title); st.append(...change(i)); if (i.head) a.append(el("small", "", i.head)); a.append(st, el("span", "", i.text)); const t = el("time", "", new Date(i.t).toLocaleDateString("de-DE", { day: "numeric", month: "long" }) + ", " + new Date(i.t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })); a.append(t); li.append(a); list.append(li); }
    if (b.items.length) bellPop.append(list); const s = el("a", "bell-more", "Benachrichtigungen einstellen"); s.href = "#settings-notifications"; bellPop.append(s);
  }
  function bellOpen(on) { if (!bellPop || bellPop.hidden === !on) return; bellPop.hidden = !on; bellBtn.setAttribute("aria-expanded", String(on)); if (on && P()?.uid()) { const b = bell(); b.seen = Date.now(); write(bellKey(), b); } drawBell(); }
  bellBtn?.addEventListener("click", () => bellOpen(bellPop.hidden));
  bellPop?.addEventListener("click", (e) => { if (e.target.closest("[data-bell=clear]")) { write(bellKey(), { items: [], seen: Date.now() }); drawBell(); return; }
    const a = e.target.closest("a"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); bellOpen(false); location.hash = a.dataset.hash ?? a.getAttribute("href"); });
  // Klik w środku może wcześniej przebudować listę, dlatego sprawdzamy ścieżkę zdarzenia, a nie bieżące drzewo.
  document.addEventListener("click", (e) => { if (!e.composedPath().includes(document.getElementById("bell"))) bellOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && bellPop && !bellPop.hidden) { bellOpen(false); bellBtn.focus(); } });
  window.addEventListener("owltips:premium", drawBell);
  setTimeout(drawBell, 0);

  // ---------- obserwowane kursy ----------
  const seen = { base: {}, odds: {}, ...read(SEEN, {}) }; delete seen.tips; delete seen.start;
  const match = (a, b) => a + " – " + b;
  /** Zmiana liczona od kursu z chwili kciuka albo od ostatniego powiadomienia. Zwraca nowy punkt odniesienia. */
  function compare(was, now, n) {
    if (!(now > 1)) return was; if (!(was > 1)) return now;
    const pct = (now - was) / was * 100; if (Math.abs(pct) < ODDS_PCT) return was;
    const odd = P().odd; push({ kind: "odds", icon: pct > 0 ? "odds" : "drops", head: pct > 0 ? "Beobachtete Quote gestiegen" : "Beobachtete Quote gefallen", title: n.title + ": " + odd(was) + " → " + odd(now), pct: signed(pct), text: n.text, hash: n.hash });
    return now;
  }
  function onTips() {
    const p = P(); if (!p?.premium() || !p.tips().length) return; const base = {};
    for (const t of p.tips()) if (t.my && Date.parse(t.start) > Date.now()) { const v = compare(seen.base[t.id], Number(t.best?.odds), { title: t.title, text: match(t.a, t.b), hash: "#tip-" + t.id }); if (v) base[t.id] = v; }
    seen.base = base; write(SEEN, seen);
  }
  // Market Edge, Value Bets i Dropping odds: porównujemy kurs u tego samego bukmachera. Pozycja, która zeszła z listy, czeka z zapamiętanym kursem do startu meczu.
  let last = Promise.resolve(); const onOdds = (fresh) => (last = last.then(() => checkOdds(fresh)).catch(() => {})); // jedno po drugim, żeby zmiana nie przyszła dwa razy
  async function checkOdds(fresh) {
    const p = P(); if (!p?.premium()) return; const w = await p.watched(fresh); if (!w) return; const odds = {};
    for (const id of w.ids) { const i = w.items.find((x) => x.id === id), was = seen.odds[id]; if (!i) { if (was) odds[id] = was; continue; }
      const by = was && i.books[was[0]] > 1 ? was[0] : i.provider, v = compare(was?.[0] === by ? was[1] : 0, Number(i.books[by]), i); if (v) odds[id] = [by, v]; }
    seen.odds = odds; write(SEEN, seen);
  }
  window.addEventListener("owltips:odds", (e) => onOdds(e.detail === "fresh"));
  // Pierwsze sprawdzenie po wejściu na stronę: łapie też zmiany z czasu, gdy strona była zamknięta. Plan bywa znany przed wczytaniem tego pliku, stąd kilka okazji.
  let primed = false; const prime = () => { if (!primed && P()?.premium()) { primed = true; onOdds(true); } };
  window.addEventListener("owltips:tips", () => { onTips(); prime(); }); window.addEventListener("owltips:premium", prime); window.addEventListener("predyktor:profile", () => setTimeout(prime, 0)); prime();

  // ---------- zdarzenia z serwera ----------
  let reload = null;
  // To samo połączenie niesie kropkę „nowe wpisy” na czacie, dlatego od 27.12.2026 ma je każdy zalogowany, także z wyłączonymi powiadomieniami.
  let ws = null, tries = 0, timer = null;
  window.OwlFeed = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  function connect() {
    clearTimeout(timer); if (ws || !P()?.signedIn()) return;
    let s; try { s = new WebSocket(FEED); } catch { return; } ws = s;
    s.onopen = async () => { tries = 0; try { const u = await window.PredyktorAuth?.getSession?.(); if (u?.access_token && s.readyState === 1) s.send(JSON.stringify({ type: "auth", token: u.access_token })); } catch {} };
    s.onmessage = (ev) => {
      let d; try { d = JSON.parse(ev.data); } catch { return; }
      if (d.type === "chat") { P()?.chat(d); return; }
      // Świeże typy i kursy. Karty odświeżają się w różnych chwilach, żeby nie pytać serwera wszystkie naraz.
      if (d.type === "tips" || d.type === "odds") { clearTimeout(reload); reload = setTimeout(() => P()?.reload(), 1000 + Math.random() * (d.type === "tips" ? 4000 : 30000)); }
    };
    s.onclose = () => { if (ws === s) ws = null; timer = setTimeout(connect, Math.min(300000, 5000 * 2 ** tries++)); };
  }
  setInterval(() => { if (ws?.readyState === 1) ws.send("ping"); }, 240000);
  setTimeout(connect, 3000); window.addEventListener("owltips:premium", () => setTimeout(connect, 0)); window.addEventListener("predyktor:profile", () => setTimeout(connect, 0));

  // ---------- Ustawienia → Powiadomienia ----------
  const form = document.getElementById("ntf-form"); if (!form) return;
  form.elements.ntf_odds.checked = prefs.odds;
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("change", (e) => { prefs.odds = e.target.checked; write(KEY, { odds: prefs.odds }); if (!prefs.odds) { queue.length = 0; box.replaceChildren(); } drawBell(); });
})();
