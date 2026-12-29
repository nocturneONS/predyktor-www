"use strict";
// Powiadomienia na stronie (23.12.2026): prostokąt w prawym dolnym rogu, na każdej podstronie, jak dawniej w Gadu-Gadu.
// Zdarzenia przychodzą jednym połączeniem (/feed), więc strona nie odpytuje serwera co chwilę. Typy bierzemy z platformy (window.OwlPlatform).
(() => {
  const FEED = "wss://predyktor-chat.psz3ola4.workers.dev/feed";
  const SEEN = "owltips-notify-seen";
  const SHOW_MS = 9000, GAP_MS = 1200, ODDS_PCT = 5;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  // Jedyne powiadomienie na stronie (właściciel, 28.12.2026, 10:39 i 10:54): obserwowany kurs zmienił się o min. 5%. Ma je każdy zalogowany, bez ustawień.
  // Obserwowany = kciuk w górę albo w dół, w Typach i przy kursach. Ślad zostaje w sekcji „Moje typy” i pod dzwonkiem (29.12.2026, 8:57), a do ich otwarcia przy dzwonku jest czerwona kropka.
  const P = () => window.OwlPlatform;

  // ---------- okienko ----------
  const ICON = {
    odds: '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>', drops: '<path d="M4 7l5 5 4-4 7 8"/><path d="M15 16h5v-5"/>',
  };
  const box = document.createElement("section"); box.className = "ntf-box"; box.setAttribute("aria-label", "Benachrichtigungen"); box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite");
  document.body.appendChild(box);
  const queue = []; let busy = false;
  const room = () => box.childElementCount < (matchMedia("(max-width:37.5em)").matches ? 1 : 3);
  function push(n) {
    queue.push(n); if (queue.length > 5) queue.splice(0, queue.length - 5);
    next();
  }
  function next() {
    if (busy || document.hidden || !queue.length || !room()) return;
    busy = true; draw(queue.shift()); setTimeout(() => { busy = false; next(); }, GAP_MS);
  }
  // Zmiana kursu obok kursów: spadek na czerwono, wzrost na zielono (właściciel, 26.12.2026, 23:39).
  const change = (n) => { if (!n.pct) return []; const x = document.createElement("em"); x.className = /^\+/.test(n.pct) ? "up" : "dn"; x.textContent = n.pct; return [" ", x]; };
  // Rysowana strzałka: znak „→” z czcionki zastępczej leży na dolnej linii.
  const ARR = '<svg class="ot-arr" viewBox="0 0 13 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="→"><path d="M1 4.500h11M8.500 1L12 4.500 8.500 8"/></svg>';
  const signed = (v) => (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1).replace(".", ",") + "%";
  function draw(n) {
    const el = document.createElement("article"); el.className = "ntf"; el.dataset.kind = n.kind;
    el.innerHTML = '<header><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n.icon] + "</svg><b></b><button type=\"button\" class=\"ntf-x\" aria-label=\"Benachrichtigung schließen\">×</button></header><a class=\"ntf-body\"><strong></strong><span></span></a>";
    el.querySelector("b").textContent = n.head; const line = el.querySelector("strong"); n.title.split(" → ").forEach((part, i) => { if (i) line.insertAdjacentHTML("beforeend", ARR); line.append(part); }); line.append(...change(n)); el.querySelector("span").textContent = n.text || "";
    const a = el.querySelector("a"); a.href = window.OwlRoute?.toPath(n.hash) || "/";
    let timer = null; const close = () => { clearTimeout(timer); if (el.classList.contains("out")) return; el.classList.add("out"); setTimeout(() => { el.remove(); next(); }, 220); };
    const wait = () => { clearTimeout(timer); timer = setTimeout(close, SHOW_MS); };
    el.addEventListener("mouseenter", () => clearTimeout(timer)); el.addEventListener("mouseleave", wait);
    el.addEventListener("focusin", () => clearTimeout(timer)); el.addEventListener("focusout", wait);
    el.querySelector(".ntf-x").addEventListener("click", close);
    a.addEventListener("click", close);
    box.appendChild(el); wait();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) next(); });

  // Po dawnym dzwonku i ustawieniach nic nie zostaje w przeglądarce.
  try { Object.keys(localStorage).filter((k) => k.startsWith("owltips-bell:") || k === "owltips-alive" || k === "owltips-notify").forEach((k) => localStorage.removeItem(k)); document.cookie = "owltips-session=; Path=/; Max-Age=0"; } catch { /* bez pamięci przeglądarki */ }

  // ---------- obserwowane kursy ----------
  // base i odds: kursy odniesienia, moved: ostatnia zmiana { id: [było, jest] }, unread: nieobejrzana zmiana. Osobno dla każdego konta w tej przeglądarce.
  let seen = null;
  const mine = () => { const uid = P()?.uid() || ""; if (seen?.uid !== uid) { const all = read(SEEN, {}); seen = { base: {}, odds: {}, moved: {}, unread: false, ...(!all.uid || all.uid === uid ? all : {}), uid }; } return seen; };
  const save = () => { write(SEEN, seen); window.dispatchEvent(new Event("owltips:watch")); };
  window.OwlWatch = { changes: () => mine().moved, unread: () => mine().unread, read: () => { queue.length = 0; if (mine().unread) box.replaceChildren(); if (mine().unread) { seen.unread = false; save(); } } };
  // Dzwonek: ostatnie 10 zmian obserwowanych kursów z 7 dni, od najnowszej. Otwarcie gasi kropkę.
  const bell = document.getElementById("bell-menu");
  function drawBell() {
    const list = (mine().log || []).filter((x) => x.key && Date.now() - x.at < 7 * 864e5), odd = P().odd; bell.replaceChildren();
    if (!list.length) { const p = document.createElement("p"); p.className = "bell-none"; p.textContent = "Keine neuen Benachrichtigungen. Vergib Daumen, und wir melden uns, wenn sich die Quoten dieser Ereignisse stark ändern."; bell.append(p); return; }
    for (const x of list) {
      const a = document.createElement("a"), b = document.createElement("b"), s = document.createElement("span"), t = document.createElement("small"); a.href = window.OwlRoute?.toPath("#my-tips") || "/";
      b.append(x.title + ": " + odd(x.was)); b.insertAdjacentHTML("beforeend", ARR); b.append(odd(x.now), ...change({ pct: signed((x.now - x.was) / x.was * 100) })); s.textContent = x.text || ""; t.textContent = P().ago(new Date(x.at).toISOString()); a.append(b, s, t); bell.append(a);
    }
  }
  bell?.addEventListener("beforetoggle", (e) => { if (e.newState === "open" && P()?.signedIn()) drawBell(); });
  bell?.addEventListener("toggle", (e) => { if (e.newState === "open") window.OwlWatch.read(); });
  bell?.addEventListener("click", (e) => { if (e.target.closest("a")) { bell.hidePopover(); document.querySelector("#side.open") && document.querySelector(".scrim")?.click(); } });
  // Pod kursem stoi sam rynek; mecz dopisujemy tylko tam, gdzie nie wynika z nazwy zakładu, np. „Powyżej 2,5” (właściciel, 29.12.2026, 20:01).
  const line = (n) => [n.market, n.title.includes(n.home) || n.title.includes(n.away) ? "" : n.home + " – " + n.away].filter(Boolean).join(", ");
  // Ten sam mecz i rynek: gdy kurs jednej strony spada, drugiej rośnie. Kciuki po obu stronach dają jedno powiadomienie na godzinę, nie dwa.
  const pairKey = (n) => [n.market, ...[n.home, n.away].map((x) => String(x).toLowerCase()).sort()].join("|");
  /** Zmiana liczona od kursu z chwili kciuka albo od ostatniego powiadomienia. Zwraca nowy punkt odniesienia. */
  function compare(id, was, now, n) {
    if (!(now > 1)) return was; if (!(was > 1)) return now;
    const pct = (now - was) / was * 100; if (Math.abs(pct) < ODDS_PCT) return was;
    const odd = P().odd, key = pairKey(n), text = line(n); seen.moved[id] = [was, now]; if ((seen.log || []).some((x) => x.key === key && x.id !== id && Date.now() - x.at < 36e5)) return now;
    seen.unread = true; seen.log = [{ id, key, was, now, title: n.title, text, at: Date.now() }, ...(seen.log || [])].slice(0, 10);
    push({ kind: "odds", icon: pct > 0 ? "odds" : "drops", head: pct > 0 ? "Beobachtete Quote gestiegen" : "Beobachtete Quote gefallen", title: n.title + ": " + odd(was) + " → " + odd(now), pct: signed(pct), text, hash: "#my-tips" });
    return now;
  }
  const forget = (kind, ids) => { for (const id of Object.keys(seen.moved)) if (id.includes("|") === kind && !ids.includes(id)) delete seen.moved[id]; };
  function onTips() {
    const p = P(); if (!p?.premium() || !p.tips().length) return; mine(); const base = {}, my = p.tips().filter((t) => t.my);
    for (const t of my) if (Date.parse(t.start) > Date.now()) { const v = compare(t.id, seen.base[t.id], Number(t.best?.odds), p.bet(t)); if (v) base[t.id] = v; }
    forget(false, my.map((t) => t.id)); seen.base = base; save();
  }
  // Market Edge, Value Bets i Dropping odds: porównujemy kurs u tego samego bukmachera. Pozycja, która zeszła z listy, czeka z zapamiętanym kursem do startu meczu.
  let last = Promise.resolve(); const onOdds = (fresh) => (last = last.then(() => checkOdds(fresh)).catch(() => {})); // jedno po drugim, żeby zmiana nie przyszła dwa razy
  async function checkOdds(fresh) {
    const p = P(); if (!p?.signedIn()) return; const w = await p.watched(fresh); if (!w) return; mine(); const odds = {};
    for (const id of w.ids) { const i = w.items.find((x) => x.id === id), was = seen.odds[id]; if (!i) { if (was) odds[id] = was; continue; }
      const by = was && i.books[was[0]] > 1 ? was[0] : i.provider, v = compare(id, was?.[0] === by ? was[1] : 0, Number(i.books[by]), i); if (v) odds[id] = [by, v]; }
    forget(true, w.ids); seen.odds = odds; save();
  }
  window.addEventListener("owltips:odds", (e) => onOdds(e.detail === "fresh"));
  // Pierwsze sprawdzenie po wejściu na stronę: łapie też zmiany z czasu, gdy strona była zamknięta. Plan bywa znany przed wczytaniem tego pliku, stąd kilka okazji.
  let primed = false; const prime = () => { if (!primed && P()?.signedIn()) { primed = true; onOdds(true); } };
  window.addEventListener("owltips:tips", () => { onTips(); prime(); }); window.addEventListener("owltips:premium", prime); window.addEventListener("predyktor:profile", () => setTimeout(prime, 0)); prime();

  // ---------- zdarzenia z serwera ----------
  let reload = null;
  // To samo połączenie niesie kropkę „nowe wpisy” na czacie, dlatego od 27.12.2026 ma je każdy zalogowany, także bez Premium.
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
})();
