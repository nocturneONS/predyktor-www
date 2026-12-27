"use strict";
// Powiadomienia na stronie (23.12.2026): prostokąt w prawym dolnym rogu, na każdej podstronie, jak dawniej w Gadu-Gadu.
// Zdarzenia przychodzą jednym połączeniem (/feed), więc strona nie odpytuje serwera co chwilę. Typy bierzemy z platformy (window.OwlPlatform).
(() => {
  const FEED = "wss://predyktor-chat.psz3ola4.workers.dev/feed";
  const KEY = "owltips-notify", SEEN = "owltips-notify-seen";
  const SHOW_MS = 9000, GAP_MS = 1200, ODDS_PCT = 5, VOTES_EVERY = 60000;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const KINDS = ["tips", "odds", "drops", "votes"];
  const prefs = { on: true, ...Object.fromEntries(KINDS.map((k) => [k, true])), ...read(KEY, {}) };
  const wants = (k) => prefs.on && prefs[k];
  const P = () => window.OwlPlatform;
  const same = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();

  // ---------- okienko ----------
  const ICON = {
    tips: '<path d="M4 6h16v4a2 2 0 000 4v4H4v-4a2 2 0 000-4z"/><path d="M9 12l2 2 4-4"/>',
    odds: '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>', drops: '<path d="M4 7l5 5 4-4 7 8"/><path d="M15 16h5v-5"/>', votes: '<path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88zM7 10v12"/>',
  };
  const box = document.createElement("section"); box.className = "ntf-box"; box.setAttribute("aria-label", "Benachrichtigungen"); box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite");
  document.body.appendChild(box);
  const queue = []; let busy = false;
  const room = () => box.childElementCount < (matchMedia("(max-width:600px)").matches ? 1 : 3);
  function push(n) {
    if (!wants(n.kind)) return;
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
    el.innerHTML = '<header><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n.icon || n.kind] + "</svg><b></b><button type=\"button\" class=\"ntf-x\" aria-label=\"Benachrichtigung schließen\">×</button></header><a class=\"ntf-body\"><strong></strong><span></span></a>";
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
  const bellKey = () => "owltips-bell:" + (P()?.uid() || ""), bell = () => ({ items: [], seen: 0, ...read(bellKey(), {}) });
  function remember(n) { if (!P()?.uid()) return; const b = bell(); b.items = [{ kind: n.kind, icon: n.icon, head: n.kind === "drops" && n.pct ? "" : n.head, title: n.title, pct: n.pct, text: n.text, hash: n.hash, t: Date.now() }, ...b.items].slice(0, 20); if (!bellPop.hidden) b.seen = Date.now(); write(bellKey(), b); drawBell(); }
  function drawBell() {
    if (!bellBtn) return; const b = P()?.uid() ? bell() : { items: [], seen: 0 }, n = b.items.filter((i) => i.t > b.seen).length;
    bellCount.hidden = !n; bellCount.textContent = n > 9 ? "9+" : n; bellBtn.setAttribute("aria-label", "Benachrichtigungen" + (n ? ": " + n : ""));
    if (bellPop.hidden) return; bellPop.replaceChildren();
    const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }, head = el("div", "bell-head"); head.append(el("b", "", "Benachrichtigungen"));
    if (b.items.length) { const c = el("button", "", "Leeren"); c.type = "button"; c.dataset.bell = "clear"; head.append(c); } bellPop.append(head);
    if (!P()?.premium()) { bellPop.append(el("p", "", "Benachrichtigungen zu Tipps und Quotenrückgängen gehören zum Premium-Tarif.")); const a = el("a", "bell-more", "Premium ansehen"); a.href = "#premium"; bellPop.append(a); return; }
    if (!prefs.on) bellPop.append(el("p", "", "Benachrichtigungen sind ausgeschaltet. Du kannst sie in den Einstellungen einschalten.")); else if (!b.items.length) bellPop.append(el("p", "", "Nichts Neues. Benachrichtigungen erscheinen hier, solange du die Seite geöffnet hast."));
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

  // ---------- typy: nowe, zmiana kursu ----------
  // „Obserwuje typ” w tekstach powiadomień to kciuk w górę (nazwa od właściciela, 26.12.2026, 18:42).
  const seen = { tips: null, base: {}, ...read(SEEN, {}) };
  const saveSeen = () => { const live = new Set((P()?.tips() || []).map((t) => t.id)); delete seen.start; for (const id of Object.keys(seen.base)) if (!live.has(id)) delete seen.base[id]; write(SEEN, seen); };
  const match = (t) => t.a + " – " + t.b;
  function onTips() {
    const p = P(); if (!p || !p.signedIn()) return;
    const tips = p.tips().filter((t) => Date.parse(t.start) > Date.now());
    // Nowe typy. Przy pierwszej wizycie tylko zapamiętujemy, co już jest.
    if (seen.tips) {
      const fresh = tips.filter((t) => !seen.tips.includes(t.id) && !same(t.raw?.author, p.me()));
      if (fresh.length > 2) push({ kind: "tips", head: "Neue Tipps", title: fresh.length < 5 ? fresh.length + " neue Tipps warten auf deine Stimme" : fresh.length + " neue Tipps warten auf deine Stimme", text: fresh.slice(0, 3).map(match).join(", "), hash: "#tips" });
      else fresh.forEach((t) => push({ kind: "tips", head: t.raw?.author ? t.raw.author + " hat einen neuen Tipp hinzugefügt" : "Neuer Tipp", title: t.title, text: match(t) + (t.best ? ", Quote " + p.odd(t.best.odds) : ""), hash: "#tip-" + t.id }));
    }
    seen.tips = tips.map((t) => t.id);
    // Kurs typu, któremu dano kciuk w górę: zmiana o min. 5% od kursu z chwili głosu albo od ostatniego powiadomienia.
    for (const t of tips) {
      const now = Number(t.best?.odds); if (t.my !== "up") { delete seen.base[t.id]; continue; } if (!(now > 1)) continue;
      const was = seen.base[t.id]; if (!was) { seen.base[t.id] = now; continue; }
      const pct = (now - was) / was * 100; if (Math.abs(pct) < ODDS_PCT) continue;
      seen.base[t.id] = now;
      push({ kind: "odds", icon: pct > 0 ? "odds" : "drops", head: pct > 0 ? "Die Quote deines Tipps ist gestiegen" : "Die Quote deines Tipps ist gefallen", title: t.title + ": " + p.odd(was) + " → " + p.odd(now), pct: signed(pct), text: match(t), hash: "#tip-" + t.id });
    }
    saveSeen();
  }
  window.addEventListener("owltips:tips", onTips);

  // ---------- zdarzenia z serwera ----------
  let votes = [], votesTimer = null, lastVotes = 0, reload = null;
  function flushVotes() {
    votesTimer = null; const p = P(), list = votes; votes = []; if (!p || !list.length) return; lastVotes = Date.now();
    const known = list.map((v) => ({ ...v, t: p.tips().find((t) => t.id === v.tip_id) })).filter((v) => v.t && Date.parse(v.t.start) > Date.now()); if (!known.length) return;
    const v = known[known.length - 1], others = new Set(known.map((x) => x.nick)).size - 1;
    push({ kind: "votes", head: "Jemand beobachtet einen Tipp", title: (others ? "{nick} und {n} weitere beobachten den Tipp „{typ}“" : "{nick} beobachtet den Tipp „{typ}“").replace("{nick}", () => v.nick).replace("{n}", others).replace("{typ}", () => v.t.title), text: match(v.t), hash: "#tip-" + v.t.id });
  }
  function onDrops(items) {
    const p = P(); if (!p) return; const live = (items || []).filter((d) => Date.parse(d.start) > Date.now());
    live.slice(0, 2).forEach((d) => push({ kind: "drops", head: "Dropping odds", title: p.dropLabel(d) + ": " + p.odd(d.from) + " → " + p.odd(d.to), pct: signed(-Math.abs(Number(d.pct))),
      text: d.home + " – " + d.away, hash: "#dropping" }));
    if (live.length > 2) push({ kind: "drops", head: "Dropping odds", title: live.length === 3 ? "Noch ein Quotenrückgang" : "Weitere " + (live.length - 2) + " Quotenrückgänge", text: "Ganze Liste ansehen", hash: "#dropping" });
  }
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
      if (d.type === "vote" && wants("votes") && !same(d.nick, P()?.me())) { votes.push({ nick: String(d.nick), tip_id: String(d.tip_id) }); votesTimer ??= setTimeout(flushVotes, Math.max(4000, VOTES_EVERY - (Date.now() - lastVotes))); }
      if (d.type === "drops") onDrops(d.items);
      // Świeże typy i kursy. Karty odświeżają się w różnych chwilach, żeby nie pytać serwera wszystkie naraz.
      if (d.type === "tips" || d.type === "odds") { clearTimeout(reload); reload = setTimeout(() => P()?.reload(), 1000 + Math.random() * (d.type === "tips" ? 4000 : 30000)); }
    };
    s.onclose = () => { if (ws === s) ws = null; timer = setTimeout(connect, Math.min(300000, 5000 * 2 ** tries++)); };
  }
  setInterval(() => { if (ws?.readyState === 1) ws.send("ping"); }, 240000);
  setTimeout(connect, 3000); window.addEventListener("owltips:premium", () => setTimeout(connect, 0)); window.addEventListener("predyktor:profile", () => setTimeout(connect, 0));

  // ---------- Ustawienia → Powiadomienia ----------
  const form = document.getElementById("ntf-form"); if (!form) return;
  const sync = () => { for (const k of ["on", ...KINDS]) { const i = form.elements["ntf_" + k]; i.checked = prefs[k]; if (k !== "on") i.disabled = !prefs.on; } };
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("change", (e) => {
    if (e.target.name === "ntf_show") { P()?.saveShowVotes(e.target.checked); return; }
    const k = e.target.name.slice(4); if (!(k in prefs)) return; prefs[k] = e.target.checked; write(KEY, prefs); sync();
    if (!prefs.on) { queue.length = 0; box.replaceChildren(); }
  });
  document.getElementById("ntf-test")?.addEventListener("click", () => { if (prefs.on) draw({ kind: "tips", head: "Beispiel", title: "So sehen Benachrichtigungen aus", text: "Sie verschwinden nach ein paar Sekunden von selbst.", hash: "#settings-notifications" }); });
  window.addEventListener("predyktor:profile", (e) => { const v = e.detail?.settings?.show_votes; if (typeof v === "boolean") form.elements.ntf_show.checked = v; });
  sync();
})();
