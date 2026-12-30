"use strict";
// Grafika newsa z szablonu (właściciel, 30.12.2026, 15:08–15:23): zdjęcie osoby, stałe tło dyscypliny, loga klubów. Napisy zawsze po angielsku, bez logo OwlTips.
// Składa ją przeglądarka na płótnie 1200 × 630. AI podaje tylko szablon i nazwy (POST /admin/ai/cover-card), nie zmienia zdjęć.
(() => {
  const W = 1200, H = 630, LIME = "#d2f51d", INK = "#f3f5f7", DIM = "#c3cad2", BG = "#0b0e12", RED = "#ff6b5e";
  const TITLE = { return: "Back in action", injury: "Injured", transfer: "Signed", preview: "" };
  /** Tła robi właściciel. Dyscyplina bez własnego pliku dostaje pustą halę. Nowe tło: plik w assets/ i wpis tutaj. */
  const BACK = { football: "start-stadium.webp", other: "login-stadium.webp" };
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
    const club = d.club || "", rival = n ? (n.home === club || !d.other ? (same(n.home, club) ? n.away : n.home) : d.other) : d.other || "";
    return { template: d.template, person: d.person || "", club, other: rival, big: TITLE[d.template], foot: d.template === "return" ? (rival ? "Next game: " + rival + (w ? ", " + w.date : "") : "") : d.template === "injury" ? (d.note ? "Expected return: " + d.note : "") : club && rival ? "Joins from " + rival : "" };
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
    if (f.template === "preview") {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b0e1280"); g.addColorStop(1, "#0b0e12d0"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (const [mid, logo, name] of [[250, img.club, f.club], [950, img.other, f.other]]) { if (logo) { const b = box(mid - 115, 130, 230, 230, logo); c.drawImage(logo, ...b); } text(c, name, mid, logo ? 392 : 235, 360, logo ? 40 : 56, 700, INK, { lines: 2, align: "center", track: -.015 }); }
      text(c, f.big || "vs", 600, 212, 300, 108, 800, LIME, { align: "center", track: -.04 }); text(c, f.foot, 600, 548, 1000, 28, 600, DIM, { align: "center" }); return;
    }
    const wide = !img.person, g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#0b0e12d9"); g.addColorStop(.5, "#0b0e1299"); g.addColorStop(1, wide ? "#0b0e1240" : "#0b0e1299"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!wide) { // Zdjęcie osoby jako osobny kadr ze ściętą krawędzią: bez udawania, że zrobiono je w tej hali.
      c.save(); c.beginPath(); c.moveTo(712, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(622, H); c.closePath(); c.clip(); cover(c, img.person, 622, 0, W - 622, H, f.fx ?? .5, f.fy ?? .15); c.restore();
      c.strokeStyle = LIME; c.lineWidth = 6; c.beginPath(); c.moveTo(712.4, -3); c.lineTo(621.6, H + 3); c.stroke();
    } else if (img.club) { const b = box(760, 135, 360, 360, img.club); c.drawImage(img.club, ...b); }
    const x = 64, max = 530; let y = 56;
    if (f.template === "transfer" && f.other) {
      const w = crest(c, img.other, f.other, x, y + 12, 112), a = x + w + 26; c.strokeStyle = LIME; c.lineWidth = 7; c.beginPath(); c.moveTo(a, y + 68); c.lineTo(a + 84, y + 68); c.moveTo(a + 64, y + 50); c.lineTo(a + 86, y + 68); c.lineTo(a + 64, y + 86); c.stroke(); crest(c, img.club, f.club, a + 114, y, 136);
    } else crest(c, wide ? null : img.club, f.club, x, y, 136);
    y = text(c, f.big, x, 214, max, 98, 800, f.template === "injury" ? RED : LIME, { lines: 2, track: -.035 }); text(c, f.person, x, y + 18, max, 40, 600, INK, { track: -.01 });
    const small = f.template === "return" && img.other ? (() => { const b = box(x, 512, 58, 58, img.other); c.drawImage(img.other, x, b[1], b[2], b[3]); return b[2] + 18; })() : 0;
    text(c, f.foot, x + small, 528, max - small - 20, 26, 500, DIM);
  }

  // ---------------- Obrazy ----------------
  async function bitmap(url, own = false) { const r = await fetch(url, own ? {} : { referrerPolicy: "origin" }); if (!r.ok) throw Error("obraz " + r.status); return createImageBitmap(await r.blob()); }
  const memo = new Map(), once = (k, make) => { if (!memo.has(k)) memo.set(k, make().catch((e) => { memo.delete(k); throw e; })); return memo.get(k); };
  const backdrop = (category) => { const f = BACK[category] || BACK.other; return once(f, () => bitmap("/assets/" + f, true)).catch(() => null); };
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
  /** host: { data(): news, apply(blob, credit, alt), failed(text) } z edytora newsa. */
  function mount(host) {
    const { $, esc, say, call } = window.OwlAdmin, note = (t, bad) => say($("post-card-note"), t, bad); let photos = [], at = 0, busy = 0, turn = 0, timer = null;
    const read = () => ({ template: $("post-card-kind").value, person: $("post-card-person").value.trim(), club: $("post-card-club").value.trim(), other: $("post-card-other").value.trim(), big: $("post-card-big").value.trim(), foot: $("post-card-foot").value.trim(), fx: Number($("post-card-x").value) / 100, fy: Number($("post-card-y").value) / 100 });
    const write = (f) => { for (const [k, v] of [["kind", f.template], ["person", f.person], ["club", f.club], ["other", f.other], ["big", f.big], ["foot", f.foot]]) $("post-card-" + k).value = v || ""; shape(); };
    function shape() { const k = $("post-card-kind").value, p = k === "preview"; $("post-card-person-row").hidden = p; $("post-card-club-l").textContent = p ? "Gospodarz" : k === "transfer" ? "Nowy klub" : "Klub"; $("post-card-other-l").textContent = p ? "Gość" : k === "transfer" ? "Stary klub" : "Następny rywal"; $("post-card-other-row").hidden = k === "injury"; $("post-card-big-l").textContent = p ? "Godzina" : "Duży napis"; const on = !p && photos.length > 0; $("post-card-crop").hidden = !on; $("post-card-next").hidden = !on || photos.length < 2; }
    async function render() {
      const mine = ++turn, f = read(), cat = host.data().category, p = f.template === "preview" ? null : photos[at]; shape(); const logos = $("post-card-logos").checked;
      const [back, person, club, other] = await Promise.all([backdrop(cat), p ? photo(p).catch(() => false) : null, logos ? logo(cat, f.club) : null, logos && f.template !== "injury" ? logo(cat, f.other) : null, document.fonts?.load(font(800, 100)), document.fonts?.load(font(600, 40))]); if (mine !== turn) return;
      if (person === false) note("Nie udało się pobrać tego zdjęcia. Wybierz inne.", true);
      const c = document.createElement("canvas"); draw(c, f, { back, person: person || null, club, other }); const blob = await new Promise((ok) => c.toBlob(ok, "image/webp", .88)); if (mine !== turn) return; if (blob?.type !== "image/webp") return note("Ta przeglądarka nie zapisuje WebP. Użyj Chrome, Edge albo Firefoksa.", true);
      const alt = f.template === "preview" ? [f.club, f.other].filter(Boolean).join(" – ") + ", grafika przed meczem" : [f.person, f.club].filter(Boolean).join(", ") + ", grafika"; host.apply(blob, person ? { ...p.credit, card: true } : null, alt.replace(/^, /, ""));
    }
    const soon = () => { clearTimeout(timer); timer = setTimeout(render, 250); };
    async function make(body, keep) {
      if (busy) return; busy = 1; const b = $("post-card-go"), again = $("post-card-find"), run = host.run(); b.disabled = again.disabled = true; note("Szukam zdjęcia, klubu i najbliższego meczu…");
      try {
        const d = await call("/admin/ai/cover-card", { body }); if (run !== host.run()) return; photos = d.photos || []; at = 0; $("post-card-x").value = 50; $("post-card-y").value = 15; $("post-card-form").hidden = false; const f = fields(d); write(keep ? { ...f, big: keep.big || f.big } : f); await render();
        note((d.failed ? "Wikimedia nie odpowiada, więc grafika jest bez zdjęcia. Spróbuj później. " : f.template !== "preview" && f.person && !photos.length ? "Nie ma zdjęcia, którego można użyć w grafice (CC BY, CC0 albo domena publiczna). " : d.old ? "Uwaga: zdjęcie sprzed przejścia do obecnego klubu, może być w starych barwach. " : "") + "Sprawdź osobę, kluby i datę przed publikacją.", !!(d.failed || d.old));
      } catch (e) { if (run === host.run()) note(e.message, true); } finally { busy = 0; b.disabled = again.disabled = false; }
    }
    $("post-card").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.id === "post-card-go") { const n = host.data(); if (n.title.length < 5) return note("Wpisz najpierw tytuł newsa.", true); return make({ title: n.title, lead: n.lead, body: n.body_md, category: n.category, hint: $("post-gen-hint").value.trim() }); }
      if (b.id === "post-card-find") { const f = read(); return make({ template: f.template, person: f.person, club: f.club, other: f.other, category: host.data().category }, null); }
      if (b.id === "post-card-next") { at = (at + 1) % photos.length; note("Zdjęcie " + (at + 1) + " z " + photos.length + (photos[at].taken ? ", zrobione: " + photos[at].taken : "") + "."); return render(); }
    });
    $("post-card").addEventListener("input", (e) => { if (e.target.id === "post-card-kind") { $("post-card-big").value = TITLE[e.target.value]; $("post-card-foot").value = ""; } soon(); });
    return { reset() { turn++; clearTimeout(timer); photos = []; at = 0; $("post-card-form").hidden = true; note(""); }, stop() { turn++; clearTimeout(timer); } };
  }
  window.OwlCard = { mount, draw, fields, when, BACK };
})();
