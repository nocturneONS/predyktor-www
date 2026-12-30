"use strict";
// Grafika newsa z szablonu (właściciel, 30.12.2026, 15:08–15:23): zdjęcie osoby, stałe tło dyscypliny, loga klubów. Napisy zawsze po angielsku, bez logo OwlTips.
// Składa ją przeglądarka na płótnie 1200 × 630. AI podaje szablon, nazwy i napisy (POST /admin/ai/cover-card), nie zmienia zdjęć.
// Szablon to tylko punkt wyjścia (właściciel, 15:43): każdy element można ukryć, zmienić albo usunąć, ręcznie lub poleceniem dla AI.
(() => {
  const W = 1200, H = 630, LIME = "#d2f51d", INK = "#f3f5f7", DIM = "#c3cad2", BG = "#0b0e12", RED = "#ff6b5e";
  const TITLE = { return: "Back in action", injury: "Injured", transfer: "Signed", preview: "", free: "" };
  /** Tła robi właściciel (30.12.2026, 15:43), jedno na dyscyplinę: assets/cover-<dyscyplina>.webp, lekko rozmyte, żeby napisy na bandach nie były czytelne. */
  const BACK = Object.fromEntries(["football", "basketball", "hockey", "tennis", "nfl", "f1", "esport"].map((k) => [k, "cover-" + k + ".webp"])); BACK.other = "login-stadium.webp";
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
    if (img.back) cover(c, img.back, 0, 0, W, H);
    const tone = f.color === "white" ? INK : f.color === "red" ? RED : f.color === "lime" || f.template !== "injury" ? LIME : RED, scale = { s: .78, l: 1.22 }[f.size] || 1;
    if (f.template === "preview") {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b0e1280"); g.addColorStop(1, "#0b0e12d0"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (const [mid, logo, name] of [[250, img.club, f.club], [950, img.other, f.other]]) { if (logo) { const b = box(mid - 115, 130, 230, 230, logo); c.drawImage(logo, ...b); } text(c, name, mid, logo ? 392 : 235, 360, logo ? 40 : 56, 700, INK, { lines: 2, align: "center", track: -.015 }); }
      text(c, f.big, 600, 266 - 54 * scale, 340, 108 * scale, 800, tone, { align: "center", track: -.04 }); text(c, f.foot, 600, 548, 1000, 28, 600, DIM, { align: "center" }); return;
    }
    const wide = !img.person, left = !wide && f.side === "left"; // left: zdjęcie po lewej, napisy po prawej
    const g = c.createLinearGradient(left ? W : 0, 0, left ? 0 : W, 0); g.addColorStop(0, "#0b0e12d9"); g.addColorStop(.5, "#0b0e1299"); g.addColorStop(1, wide ? "#0b0e1240" : "#0b0e1299"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!wide) { // Zdjęcie osoby jako osobny kadr ze ściętą krawędzią: bez udawania, że zrobiono je w tej hali.
      const top = left ? 488 : 712, low = left ? 578 : 622, edge = left ? 0 : W, x0 = left ? 0 : 622;
      c.save(); c.beginPath(); c.moveTo(top, 0); c.lineTo(edge, 0); c.lineTo(edge, H); c.lineTo(low, H); c.closePath(); c.clip(); cover(c, img.person, x0, 0, 578, H, f.fx ?? .5, f.fy ?? .15); c.restore();
      c.strokeStyle = LIME; c.lineWidth = 6; c.beginPath(); c.moveTo(top, -3); c.lineTo(low, H + 3); c.stroke();
    }
    const duo = f.template === "transfer" && f.other && f.club && f.showOther !== false && f.showClub !== false, huge = wide && img.club && !duo; if (huge) { const b = box(760, 135, 360, 360, img.club); c.drawImage(img.club, ...b); }
    const x = left ? 624 : 64, max = left ? 512 : !wide ? 530 : huge ? 640 : 1060; let y = 56, used = 0;
    if (duo) {
      const w = crest(c, img.other, f.other, x, y + 12, 112), a = x + w + 26; c.strokeStyle = LIME; c.lineWidth = 7; c.beginPath(); c.moveTo(a, y + 68); c.lineTo(a + 84, y + 68); c.moveTo(a + 64, y + 50); c.lineTo(a + 86, y + 68); c.lineTo(a + 64, y + 86); c.stroke(); crest(c, img.club, f.club, a + 114, y, 136); used = 1;
    } else if (f.showClub !== false && f.club) { crest(c, huge ? null : img.club, f.club, x, y, 136); used = 1; }
    // Ukryty herb albo pusty napis nie zostawia dziury: reszta podchodzi wyżej lub niżej.
    y = used ? 214 : 150; if (f.big) y = text(c, f.big, x, y, max, 98 * scale, 800, tone, { lines: 2, track: -.035 }) + 18; text(c, f.person, x, y, max, f.big ? 40 : 76, f.big ? 600 : 800, INK, { lines: f.big ? 1 : 2, track: -.01 });
    const small = f.template === "return" && img.other && f.foot ? (() => { const b = box(x, 512, 58, 58, img.other); c.drawImage(img.other, x, b[1], b[2], b[3]); return b[2] + 18; })() : 0;
    text(c, f.foot, x + small, 528, max - small - 20, 26, 500, DIM);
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
  const TEXTS = ["person", "club", "other", "big", "foot"], PICKS = { kind: "template", back: "back", side: "side", size: "size", color: "color" }, SHOW = { photo: "showPhoto", clublogo: "showClub", otherlogo: "showOther" };
  /** Pola z odpowiedzi AI → pola formularza. */
  const PATCH = { person: "person", club: "club", other: "other", big: "big", foot: "foot", show_photo: "showPhoto", show_club: "showClub", show_other: "showOther", back: "back", side: "side", size: "size", color: "color", photo_x: "fx", photo_y: "fy" };
  const START = { back: "auto", side: "right", size: "m", color: "auto", showPhoto: true, showClub: true, showOther: true, fx: .5, fy: .15 };
  const apply = (f, patch) => { const out = { ...f }; for (const [k, v] of Object.entries(patch || {})) if (PATCH[k]) out[PATCH[k]] = /^photo_/.test(k) ? v / 100 : v; return out; };
  /** Stan grafiki dla AI: to samo, co widzi redaktor. */
  const toState = (f) => Object.fromEntries(Object.entries(PATCH).map(([k, v]) => [k, /^photo_/.test(k) ? Math.round(f[v] * 100) : f[v]]));
  /** host: { data(): news, run(): numer otwartego newsa, apply(blob, credit, alt) } z edytora newsa. */
  function mount(host) {
    const { $, say, call } = window.OwlAdmin, note = (t, bad) => say($("post-card-note"), t, bad), el = (k) => $("post-card-" + k); let photos = [], at = 0, busy = 0, turn = 0, timer = null, past = [], last = "";
    const read = () => { const f = { fx: Number(el("x").value) / 100, fy: Number(el("y").value) / 100 }; for (const k of TEXTS) f[k] = el(k).value.trim(); for (const [k, v] of Object.entries(PICKS)) f[v] = el(k).value; for (const [k, v] of Object.entries(SHOW)) f[v] = el(k).checked; return f; };
    const write = (f) => { for (const k of TEXTS) el(k).value = f[k] || ""; for (const [k, v] of Object.entries(PICKS)) el(k).value = f[v]; for (const [k, v] of Object.entries(SHOW)) el(k).checked = f[v] !== false; el("x").value = Math.round(f.fx * 100); el("y").value = Math.round(f.fy * 100); shape(); };
    function shape() {
      const k = el("kind").value, p = k === "preview", on = !p && photos.length > 0, seen = on && el("photo").checked; el("person-row").hidden = p; el("club-l").textContent = p ? "Gospodarz" : k === "transfer" ? "Nowy klub" : "Klub"; el("other-l").textContent = p ? "Gość" : k === "transfer" ? "Stary klub" : k === "return" ? "Następny rywal" : "Drugi klub";
      el("other-row").hidden = el("otherlogo-row").hidden = k === "injury" || k === "free"; el("big-l").textContent = p ? "Godzina" : "Duży napis"; el("photo-row").hidden = !on; el("crop").hidden = el("side-row").hidden = !seen; el("next").hidden = !seen || photos.length < 2; el("undo").disabled = !past.length;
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
      const run = host.run(), d = await call("/admin/ai/cover-card", { body }); if (run !== host.run()) return; photos = d.photos || []; at = 0; el("form").hidden = false; const f = { ...START, ...fields(d) }; write(keep ? { ...f, ...keep, fx: START.fx, fy: START.fy } : f); await render(); const now = read();
      note((d.failed ? "Wikimedia nie odpowiada, więc grafika jest bez zdjęcia. Spróbuj później. " : now.template !== "preview" && now.person && !photos.length ? "Nie ma zdjęcia, którego można użyć w grafice (CC BY, CC0 albo domena publiczna). " : d.old ? "Uwaga: zdjęcie sprzed przejścia do obecnego klubu, może być w starych barwach. " : "") + "Sprawdź osobę, kluby i datę przed publikacją.", !!(d.failed || d.old));
    }
    async function work(text, job) { if (busy) return; const run = host.run(); lock(true); note(text); try { await job(); } catch (e) { if (run === host.run()) note(e.message, true); } finally { lock(false); shape(); } }
    const given = (f) => ({ template: f.template, person: f.person, club: f.club, other: f.other, category: host.data().category });
    async function command() {
      const text = el("cmd").value.trim(); if (text.length < 3) return note("Napisz, co zmienić, np. „usuń zdjęcie zawodnika”.", true);
      await work("Zmieniam grafikę…", async () => {
        const run = host.run(), before = read(), { patch } = await call("/admin/ai/cover-card", { body: { command: text, state: toState(before) } }); if (run !== host.run()) return;
        if (!Object.keys(patch || {}).length) return note("Tego polecenia nie umiem wykonać. Mogę zmienić napisy, nazwy, zdjęcie, loga, tło, układ, wielkość i kolor.", true);
        const f = apply(before, patch); el("cmd").value = "";
        if (patch.person && patch.person !== before.person && f.template !== "preview") return find(given(f), f); // inna osoba: nowe zdjęcia, reszta zostaje
        if (patch.next_photo && photos.length > 1) at = (at + 1) % photos.length; write(f); await render(); note(patch.show_photo && !photos.length ? "Nie mam zdjęcia tej osoby. Użyj „Szukaj ponownie dla tych nazw”." : patch.next_photo && photos.length < 2 ? "Nie ma innego zdjęcia tej osoby." : "Gotowe. Sprawdź, czy o to chodziło; „Cofnij” przywraca poprzednią wersję.");
      });
    }
    $("post-card").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.id === "post-card-go") { const n = host.data(); if (n.title.length < 5) return note("Wpisz najpierw tytuł newsa.", true); return work("Szukam zdjęcia, klubu i najbliższego meczu…", () => find({ title: n.title, lead: n.lead, body: n.body_md, category: n.category, hint: $("post-gen-hint").value.trim() })); }
      if (b.id === "post-card-find") { const f = read(); return work("Szukam zdjęcia i najbliższego meczu…", () => find(given(f), { back: f.back, side: f.side, size: f.size, color: f.color, showClub: f.showClub, showOther: f.showOther, ...(f.template === "preview" ? {} : { big: f.big }) })); }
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
