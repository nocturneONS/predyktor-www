"use strict";
// Grafika newsa z szablonu (właściciel, 30.12.2026, 15:08–15:23): zdjęcie osoby, stałe tło dyscypliny, loga klubów. Napisy zawsze po angielsku, bez logo OwlTips.
// Składa ją przeglądarka na płótnie 1200 × 630. AI podaje szablon, nazwy i napisy (POST /admin/ai/cover-card), nie zmienia zdjęć.
// Szablon to tylko punkt wyjścia (właściciel, 15:43): każdy element można ukryć, zmienić albo usunąć, ręcznie lub poleceniem dla AI.
(() => {
  const W = 1200, H = 630, LIME = "#d2f51d", INK = "#f3f5f7", DIM = "#c3cad2", BG = "#0b0e12", RED = "#ff6b5e";
  const TITLE = { return: "Back in action", injury: "Injured", transfer: "Signed", preview: "", free: "" };
  /** Tła robi właściciel (30.12.2026, 15:43), jedno na dyscyplinę: assets/arena-<dyscyplina>.webp. Ostre (16:59); rozmycie włącza redaktor, robi je płótno. */
  const BACK = Object.fromEntries(["football", "basketball", "hockey", "tennis", "nfl", "f1", "esport"].map((k) => [k, "arena-" + k + ".webp"])); BACK.other = "login-stadium.webp";
  const SPORTS = { football: ["football"], basketball: ["nba", "euroleague"], hockey: ["nhl"], nfl: ["nfl"] };
  /** Data meczu: ligi z USA według czasu nowojorskiego, reszta według środkowoeuropejskiego. */
  function when(iso, sport, league) {
    const t = Date.parse(iso || ""); if (!Number.isFinite(t)) return { date: "", time: "" }; const us = /^(nba|nhl|nfl)$/.test(sport) || league === "MLS", timeZone = us ? "America/New_York" : "Europe/Warsaw", d = new Date(t);
    const summer = new Date(d.toLocaleString("en-US", { timeZone })) - new Date(d.toLocaleString("en-US", { timeZone: "UTC" })) === 7200e3;
    return { date: d.toLocaleDateString("en-US", { timeZone, weekday: "short", month: "short", day: "numeric" }), time: d.toLocaleTimeString("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }), zone: us ? "ET" : summer ? "CEST" : "CET" };
  }
  /** Dane z serwera → pola formularza. */
  function fields(d) {
    const n = d.next, w = n ? when(n.start_at, n.sport, n.league) : null;
    if (d.template === "preview") return { template: "preview", person: "", club: n?.home || d.club || "", other: n?.away || d.other || "", big: w?.time || "", foot: n ? [w.date + " (" + w.zone + ")", n.league].filter(Boolean).join(", ") : "" };
    const club = d.club || "", rival = d.template === "free" ? d.other || "" : n ? (n.home === club || !d.other ? (same(n.home, club) ? n.away : n.home) : d.other) : d.other || "";
    const line = d.template === "return" && rival ? "Next game: " + rival + (w ? ", " + w.date : "") : d.template === "injury" && d.note ? "Expected return: " + d.note : d.template === "transfer" && club && rival ? "Joins from " + rival : "";
    return { template: d.template, person: d.person || "", club, other: rival, big: d.big || TITLE[d.template], foot: line || d.foot || "" };
  }
  const plain = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, ""), same = (a, b) => plain(a) === plain(b) || plain(a).includes(plain(b)) || plain(b).includes(plain(a));
  const box = (x, y, w, h, img) => { const k = Math.min(w / img.width, h / img.height); return [x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k]; };
  function cover(c, img, x, y, w, h, fx = .5, fy = .5) { const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k; c.drawImage(img, (img.width - sw) * fx, (img.height - sh) * fy, sw, sh, x, y, w, h); }
  const font = (weight, size) => weight + " " + size + "px Inter, system-ui, sans-serif";
  /** Tekst w jednym lub dwóch wierszach, zmniejszany do szerokości. Zwraca dolną krawędź. */
  function text(c, s, x, y, max, size, weight, color, { lines = 1, align = "left", track = 0 } = {}) {
    if (!s) return y; c.fillStyle = color; c.textAlign = align; c.textBaseline = "alphabetic"; let rows;
    for (; ; size -= 2) {
      c.font = font(weight, size); if ("letterSpacing" in c) c.letterSpacing = track * size + "px"; rows = [""];
      for (const word of String(s).split(/\s+/)) { const last = rows.length - 1, next = (rows[last] ? rows[last] + " " : "") + word; if (rows[last] && c.measureText(next).width > max && rows.length < lines) rows.push(word); else rows[last] = next; }
      if (size <= 20 || rows.every((r) => c.measureText(r).width <= max)) break;
    }
    rows.forEach((r, i) => c.fillText(r, x, y + size * (.78 + i * 1.02), max)); if ("letterSpacing" in c) c.letterSpacing = "0px"; return y + size * (rows.length * 1.02 - .02);
  }
  /** Logo w polu; bez logo sama nazwa klubu. */
  function crest(c, logo, name, x, y, size, align = "left") {
    if (logo) { const b = box(x, y, size, size, logo); c.drawImage(logo, align === "left" ? x : b[0], b[1], b[2], b[3]); return (align === "left" ? b[2] : size); }
    if (!name) return 0; c.font = font(700, 34); const w = Math.min(230, c.measureText(name).width + 6); text(c, name, x, y + size / 2 - 24, 230, 34, 700, INK, { lines: 2, track: -.01 }); return w;
  }
  function draw(canvas, f, img) {
    const c = canvas.getContext("2d"); canvas.width = W; canvas.height = H; c.fillStyle = BG; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = "high";
    if (img.back) { if (f.blur) c.filter = "blur(4px)"; cover(c, img.back, f.blur ? -12 : 0, f.blur ? -7 : 0, f.blur ? W + 24 : W, f.blur ? H + 14 : H); c.filter = "none"; }
    const plain = f.showText === false; // bez napisów: samo tło, zdjęcie i loga, bez przyciemnienia
    const tone = f.color === "white" ? INK : f.color === "red" ? RED : f.color === "lime" || f.template !== "injury" ? LIME : RED, scale = { s: .78, l: 1.22 }[f.size] || 1;
    if (f.template === "preview") {
      if (!plain) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b0e1280"); g.addColorStop(1, "#0b0e12d0"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      for (const [mid, logo, name] of [[250, img.club, f.club], [950, img.other, f.other]]) { if (logo) { const b = box(mid - 115, plain ? 200 : 130, 230, 230, logo); c.drawImage(logo, ...b); } if (!plain) text(c, name, mid, logo ? 392 : 235, 360, logo ? 40 : 56, 700, INK, { lines: 2, align: "center", track: -.015 }); }
      if (plain) return; text(c, f.big, 600, 266 - 54 * scale, 340, 108 * scale, 800, tone, { align: "center", track: -.04 }); text(c, f.foot, 600, 548, 1000, 28, 600, DIM, { align: "center" }); return;
    }
    const wide = !img.person, left = !wide && f.side === "left", mid = f.align === "center"; // left: zdjęcie po lewej, napisy po prawej
    if (!plain) { const g = c.createLinearGradient(left ? W : 0, 0, left ? 0 : W, 0); if (mid && wide) g.addColorStop(0, "#0b0e12a6"), g.addColorStop(1, "#0b0e12a6"); else g.addColorStop(0, "#0b0e12d9"), g.addColorStop(.5, "#0b0e1299"), g.addColorStop(1, wide ? "#0b0e1240" : "#0b0e1299"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (!wide) { // Zdjęcie osoby jako osobny kadr ze ściętą krawędzią: bez udawania, że zrobiono je w tej hali.
      const top = left ? 488 : 712, low = left ? 578 : 622, edge = left ? 0 : W, x0 = left ? 0 : 622;
      c.save(); c.beginPath(); c.moveTo(top, 0); c.lineTo(edge, 0); c.lineTo(edge, H); c.lineTo(low, H); c.closePath(); c.clip(); cover(c, img.person, x0, 0, 578, H, f.fx ?? .5, f.fy ?? .15); c.restore();
      c.strokeStyle = LIME; c.lineWidth = 6; c.beginPath(); c.moveTo(top, -3); c.lineTo(low, H + 3); c.stroke();
    }
    const duo = f.template === "transfer" && f.other && f.club && f.showOther !== false && f.showClub !== false, huge = wide && !mid && !plain && img.club && !duo; if (huge) { const b = box(760, 135, 360, 360, img.club); c.drawImage(img.club, ...b); }
    // Na środku i bez zdjęcia: szerokość 780, bo miniatura na liście newsów obcina boki.
    const max = left ? 512 : !wide ? (mid ? 500 : 530) : mid ? 780 : huge ? 640 : 1060, x = left ? 624 : mid && wide ? 210 : 64, cx = x + max / 2, tx = mid ? cx : x, opt = mid ? { align: "center" } : {}, word = (s) => (plain ? "" : s);
    const has = f.showClub !== false && f.club && (img.club && !huge || !plain), club = huge ? null : img.club, big = word(f.big), name = word(f.person), foot = word(f.foot), H1 = { lines: 2, track: -.035, ...opt }, H2 = { lines: big ? 1 : 2, track: -.01, ...opt }, nameSize = big ? 40 : 76;
    const size = (logo, name, s) => { if (logo) return box(0, 0, s, s, logo)[2]; c.font = font(700, 34); return plain ? 0 : Math.min(230, c.measureText(name).width + 6); };
    const crests = (y) => {
      if (duo) { const a = size(img.other, f.other, 112), b = size(img.club, f.club, 136), x1 = mid ? cx - (a + b + 138) / 2 : x, p = x1 + a + 26; if (!a || !b) return; crest(c, img.other, f.other, x1, y + 12, 112); c.strokeStyle = LIME; c.lineWidth = 7; c.beginPath(); c.moveTo(p, y + 68); c.lineTo(p + 84, y + 68); c.moveTo(p + 64, y + 50); c.lineTo(p + 86, y + 68); c.lineTo(p + 64, y + 86); c.stroke(); crest(c, img.club, f.club, p + 112, y, 136); }
      else if (has) crest(c, club, f.club, mid ? cx - size(club, f.club, 136) / 2 : x, y, 136);
    };
    const words = (y) => { if (big) y = text(c, big, tx, y, max, 98 * scale, 800, tone, H1) + 18; return name ? text(c, name, tx, y, max, nameSize, big ? 600 : 800, INK, H2) : y; };
    // Ukryty herb albo pusty napis nie zostawia dziury. Na środku mierzymy wysokość napisów poza kadrem i wyrównujemy blok także w pionie.
    const used = duo || has; let y = used ? 56 : 150; if (mid || plain) { const h = (used ? 158 : 0) + (words(H + 2000) - H - 2000); y = Math.max(40, ((foot ? 510 : H) - h) / 2); if (plain) y = (H - 136) / 2; }
    if (used) crests(y); words(used ? y + 158 : y);
    const small = f.template === "return" && img.other && (foot || plain) && f.showOther !== false ? box(0, 0, 58, 58, img.other) : null, gap = small ? small[2] + 18 : 0; c.font = font(500, 26); const fx = mid ? cx - (Math.min(max, gap + c.measureText(foot).width)) / 2 : x;
    if (small && !plain) c.drawImage(img.other, fx, 512 + small[1], small[2], small[3]); text(c, foot, fx + gap, 528, max - gap, 26, 500, DIM);
  }

  // ---------------- Obrazy ----------------
  async function bitmap(url, own = false) { const r = await fetch(url, own ? {} : { referrerPolicy: "origin" }); if (!r.ok) throw Error("obraz " + r.status); return createImageBitmap(await r.blob()); }
  const memo = new Map(), once = (k, make) => { if (!memo.has(k)) memo.set(k, make().catch((e) => { memo.delete(k); throw e; })); return memo.get(k); };
  const backdrop = (category) => { if (category === "none") return null; const f = BACK[category] || BACK.other; return once(f, () => bitmap("/assets/" + f, true)).catch(() => null); };
  /** Logo z listy strony. Ciemne znaki na ciemnym tle bieleją tak samo jak w ciemnym motywie. */
  async function logo(category, name) {
    if (!name || !window.OwlTeamLogo) return null; let hit = null; for (const s of SPORTS[category] || []) if ((hit = await window.OwlTeamLogo(s, name))) break; if (!hit) return null;
    return once(hit[0], async () => {
      const img = await bitmap(hit[0].replace(/\/\d+px-/, "/330px-")).catch(() => bitmap(hit[0])); if (!hit[5]) return img;
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d"); x.filter = hit[5] === 2 ? "invert(1) hue-rotate(180deg)" : "brightness(0) invert(1)"; x.drawImage(img, 0, 0); return c;
    }).catch(() => null);
  }
  const photo = (p) => once(p.url, () => bitmap(p.url));

  // ---------------- Panel ----------------
  const TEXTS = ["person", "club", "other", "big", "foot"], PICKS = { kind: "template", back: "back", side: "side", size: "size", color: "color", align: "align" }, SHOW = { text: "showText", blur: "blur", photo: "showPhoto", clublogo: "showClub", otherlogo: "showOther" };
  /** Pola z odpowiedzi AI → pola formularza. */
  const PATCH = { show_text: "showText", blur: "blur", align: "align", person: "person", club: "club", other: "other", big: "big", foot: "foot", show_photo: "showPhoto", show_club: "showClub", show_other: "showOther", back: "back", side: "side", size: "size", color: "color", photo_x: "fx", photo_y: "fy" };
  const START = { align: "left", showText: true, blur: false, back: "auto", side: "right", size: "m", color: "auto", showPhoto: true, showClub: true, showOther: true, fx: .5, fy: .15 };
  const apply = (f, patch) => { const out = { ...f }; for (const [k, v] of Object.entries(patch || {})) if (PATCH[k]) out[PATCH[k]] = /^photo_/.test(k) ? v / 100 : v; return out; };
  /** Stan grafiki dla AI: to samo, co widzi redaktor. */
  const toState = (f) => Object.fromEntries(Object.entries(PATCH).map(([k, v]) => [k, /^photo_/.test(k) ? Math.round(f[v] * 100) : f[v]]));
  /** host: { data(): news, run(): numer otwartego newsa, apply(blob, credit, alt) } z edytora newsa. */
  function mount(host) {
    const { $, say, call } = window.OwlAdmin, note = (t, bad) => say($("post-card-note"), t, bad), el = (k) => $("post-card-" + k); let photos = [], at = 0, busy = 0, turn = 0, timer = null, past = [], last = "";
    const read = () => { const f = { fx: Number(el("x").value) / 100, fy: Number(el("y").value) / 100 }; for (const k of TEXTS) f[k] = el(k).value.trim(); for (const [k, v] of Object.entries(PICKS)) f[v] = el(k).value; for (const [k, v] of Object.entries(SHOW)) f[v] = el(k).checked; return f; };
    const write = (f) => { for (const k of TEXTS) el(k).value = f[k] || ""; for (const [k, v] of Object.entries(PICKS)) el(k).value = f[v]; for (const [k, v] of Object.entries(SHOW)) el(k).checked = !!(f[v] ?? START[v]); el("x").value = Math.round(f.fx * 100); el("y").value = Math.round(f.fy * 100); shape(); };
    function shape() {
      const k = el("kind").value, p = k === "preview", on = !p && photos.length > 0, seen = on && el("photo").checked; el("person-row").hidden = p; el("club-l").textContent = p ? "Gospodarz" : k === "transfer" ? "Nowy klub" : "Klub"; el("other-l").textContent = p ? "Gość" : k === "transfer" ? "Stary klub" : k === "return" ? "Następny rywal" : "Drugi klub";
      el("other-row").hidden = el("otherlogo-row").hidden = k === "injury" || k === "free"; el("big-l").textContent = p ? "Godzina" : "Duży napis"; el("photo-row").hidden = !on; el("align-row").hidden = p; for (const x of ["big-row", "foot-row", "size-row", "color-row"]) el(x).hidden = !el("text").checked; if (!el("text").checked) el("align-row").hidden = true; el("crop").hidden = el("side-row").hidden = !seen; el("next").hidden = !seen || photos.length < 2; el("undo").disabled = !past.length;
    }
    /** Krok do cofnięcia: stan sprzed zmiany, razem ze zdjęciami. */
    const remember = () => { const now = JSON.stringify([read(), at]); if (now === last) return; if (last) { const [f, n] = JSON.parse(last); past.push({ f, at: n, photos: kept }); if (past.length > 30) past.shift(); } last = now; kept = photos; }; let kept = photos;
    async function render() {
      const mine = ++turn; remember(); shape(); const f = read(), cat = f.back === "auto" ? host.data().category : f.back, sport = host.data().category, p = f.template === "preview" || !f.showPhoto ? null : photos[at];
      const [back, person, club, other] = await Promise.all([backdrop(cat), p ? photo(p).catch(() => false) : null, f.showClub ? logo(sport, f.club) : null, f.showOther && !/^(injury|free)$/.test(f.template) ? logo(sport, f.other) : null, document.fonts?.load(font(800, 100)), document.fonts?.load(font(600, 40))]); if (mine !== turn) return;
      if (person === false) note("Nie udało się pobrać tego zdjęcia. Wybierz inne.", true);
      const c = document.createElement("canvas"); draw(c, f, { back, person: person || null, club, other }); const blob = await new Promise((ok) => c.toBlob(ok, "image/webp", .88)); if (mine !== turn) return; if (blob?.type !== "image/webp") return note("Ta przeglądarka nie zapisuje WebP. Użyj Chrome, Edge albo Firefoksa.", true);
      const alt = f.template === "preview" ? [f.club, f.other].filter(Boolean).join(" – ") + ", grafika przed meczem" : [f.person, f.club].filter(Boolean).join(", ") + ", grafika"; host.apply(blob, person ? { ...p.credit, card: true } : null, alt.replace(/^, /, ""));
    }
    const soon = () => { clearTimeout(timer); timer = setTimeout(render, 250); };
    const lock = (on) => { busy = on ? 1 : 0; for (const k of ["go", "find", "do"]) el(k).disabled = on; };
    /** keep: poprawki redaktora, które zostają po szukaniu od nowa. */
    async function find(body, keep) {
      const run = host.run(), d = await call("/admin/ai/cover-card", { body }); if (run !== host.run()) return; photos = d.photos || []; at = 0; el("form").hidden = false; const f = { ...START, ...fields(d) }; if (!photos.length) f.align = "center"; // bez zdjęcia napisy na środku: miniatury ich nie obcinają
      write(keep ? { ...f, ...keep, fx: START.fx, fy: START.fy } : f); await render(); const now = read();
      note((d.failed ? "Wikimedia nie odpowiada, więc grafika jest bez zdjęcia. Spróbuj później. " : now.template !== "preview" && now.person && !photos.length ? "Nie ma zdjęcia, którego można użyć w grafice (CC BY, CC0 albo domena publiczna). " : d.old ? "Uwaga: zdjęcie sprzed przejścia do obecnego klubu, może być w starych barwach. " : "") + "Sprawdź osobę, kluby i datę przed publikacją.", !!(d.failed || d.old));
    }
    async function work(text, job) { if (busy) return; const run = host.run(); lock(true); note(text); try { await job(); } catch (e) { if (run === host.run()) note(e.message, true); } finally { lock(false); shape(); } }
    const given = (f) => ({ template: f.template, person: f.person, club: f.club, other: f.other, category: host.data().category });
    async function command() {
      const text = el("cmd").value.trim(); if (text.length < 3) return note("Napisz, co zmienić, np. „usuń zdjęcie zawodnika”.", true);
      await work("Zmieniam grafikę…", async () => {
        const run = host.run(), before = read(), { patch } = await call("/admin/ai/cover-card", { body: { command: text, state: toState(before) } }); if (run !== host.run()) return;
        if (!Object.keys(patch || {}).length) return note("Tego polecenia nie umiem wykonać. Mogę zmienić napisy, ich położenie, wielkość i kolor, nazwy, zdjęcie, loga, tło i jego rozmycie.", true);
        const f = apply(before, patch); el("cmd").value = "";
        if (patch.person && patch.person !== before.person && f.template !== "preview") return find(given(f), f); // inna osoba: nowe zdjęcia, reszta zostaje
        if (patch.next_photo && photos.length > 1) at = (at + 1) % photos.length; write(f); await render(); note(patch.show_photo && !photos.length ? "Nie mam zdjęcia tej osoby. Użyj „Szukaj ponownie dla tych nazw”." : patch.next_photo && photos.length < 2 ? "Nie ma innego zdjęcia tej osoby." : "Gotowe. Sprawdź, czy o to chodziło; „Cofnij” przywraca poprzednią wersję.");
      });
    }
    $("post-card").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.id === "post-card-go") { const n = host.data(); if (n.title.length < 5) return note("Wpisz najpierw tytuł newsa.", true); return work("Szukam zdjęcia, klubu i najbliższego meczu…", () => find({ title: n.title, lead: n.lead, body: n.body_md, category: n.category, hint: $("post-gen-hint").value.trim() })); }
      if (b.id === "post-card-find") { const f = read(); return work("Szukam zdjęcia i najbliższego meczu…", () => find(given(f), { back: f.back, side: f.side, size: f.size, color: f.color, align: f.align, showText: f.showText, blur: f.blur, showClub: f.showClub, showOther: f.showOther, ...(f.template === "preview" ? {} : { big: f.big }) })); }
      if (b.id === "post-card-do") return command();
      if (b.id === "post-card-next") { at = (at + 1) % photos.length; note("Zdjęcie " + (at + 1) + " z " + photos.length + (photos[at].taken ? ", zrobione: " + photos[at].taken : "") + "."); return render(); }
      if (b.id === "post-card-undo" && past.length) { clearTimeout(timer); const p = past.pop(); photos = kept = p.photos; at = p.at; write(p.f); last = JSON.stringify([read(), at]); note("Cofnięto."); return render(); }
    });
    $("post-card").addEventListener("keydown", (e) => { if (e.target.id === "post-card-cmd" && e.key === "Enter") { e.preventDefault(); command(); } });
    $("post-card").addEventListener("input", (e) => { if (e.target.id === "post-card-cmd") return; if (e.target.id === "post-card-kind" && Object.values(TITLE).includes(el("big").value.trim())) el("big").value = TITLE[e.target.value]; soon(); });
    return { reset() { turn++; clearTimeout(timer); photos = kept = []; at = 0; past = []; last = ""; el("form").hidden = true; el("cmd").value = ""; note(""); }, stop() { turn++; clearTimeout(timer); } };
  }
  window.OwlCard = { mount, draw, fields, when, apply, toState, BACK, START };
})();
