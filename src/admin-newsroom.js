"use strict";
// Redakcja → Newsy (25.12.2026, etap 1B, 1C, 1F): jedna lista od propozycji po archiwum, edytor z podglądem i asystentem AI.
// Szkic zapisuje się sam na serwerze, a zmiany w newsie zaplanowanym lub widocznym na stronie tylko w tej przeglądarce, do kliknięcia przycisku. AI tylko proponuje.
(() => {
  const { API, call, esc, $, when, day, say, plain, CATEGORY, SPORT_CATEGORY, error, loading } = window.OwlAdmin;
  // Kategorie widoczne na stronie (właściciel, 26.12.2026, 22:14). Dyscyplina zostaje w edytorze, bo dopasowuje typ do newsa.
  const TOPIC = { injury: "Zawodnicy", transfer: "Transfery", coach: "Trenerzy" };
  const PL = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
  const slugify = (s) => String(s || "").toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => PL[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  const live = (p) => p?.status === "published" || (p?.status === "scheduled" && Date.parse(p.publish_at) <= Date.now());
  const stateOf = (p) => (p.status === "archived" ? "archive" : live(p) ? "live" : p.status === "scheduled" ? "wait" : "draft");
  const STATE = { proposal: "Propozycja", draft: "Szkic", wait: "Zaplanowany", live: "Na stronie", archive: "Archiwum" };
  // Sieć informatorów (30.12.2026): ile niezależnych źródeł stoi za propozycją i co daje pierwszeństwo.
  const TRUST = { official: "Oficjalne", confirmed: "Potwierdzone", single: "Jedno źródło", unconfirmed: "Niepotwierdzone" };
  const noteOf = (n) => { const left = Math.max(0, Math.round((Date.parse(n.expires_at) - Date.now()) / 36e5)); return [when(n.published_at), n.soon ? "gra " + when(n.soon.start_at) + ": " + n.soon.home + " – " + n.soon.away : "", n.expires_at ? "zniknie za " + (left < 1 ? "mniej niż godzinę" : left + " godz.") : ""].filter(Boolean).join(" · "); };
  let fade = null; const msg = (t, err) => { clearTimeout(fade); $("nr-message").classList.remove("ed-toast"); say($("nr-message"), t, err); };
  // Po decyzji dymek na dole: komunikat nad listą przesuwałby wiersze pod palcem.
  const toast = (t) => { msg(t); $("nr-message").classList.add("ed-toast"); fade = setTimeout(() => msg(""), 8000); };

  // ---------------- Lista ----------------
  // Newsy pisze i zatwierdza redakcja, bez ocen AI (właściciel, 30.12.2026, 17:19). Nad propozycjami widać tylko zużycie X.
  let insiders = null;
  function drawInsiders() {
    const p = $("nr-editor"), x = insiders; p.hidden = tab !== "proposal" || !x; if (p.hidden) return; const usd = (v) => v.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    p.textContent = "Insiderzy na X w tym miesiącu: odczytane posty " + x.posts + ", do redakcji " + x.kept + ", koszt " + usd(x.usd) + " z " + usd(x.usd_cap) + " USD." + (x.error ? " X odmówił odczytu (" + x.error.replace("x:", "") + "), spróbujemy później." : "") + (x.refused.length ? " Konto się nie zgadza, nie czytamy: " + x.refused.join(", ") + "." : "");
  }
  async function decide(id, body, done) {
    try { await call("/admin/news/" + id + "/review", { body }); done(); draw(); if (body.decision !== "unchoose") toast(body.decision === "choose" ? "Zapisane: nadaje się." : "Odrzucone."); else msg(""); } catch (x) { draw(); msg(x.message, true); }
  }
  let rows = [], limit = 25, tab = "proposal", failed = null, loaded = false; const picked = new Set();
  async function load() {
    const host = $("nr-list"); if (!host) return; if (!loaded) host.innerHTML = loading;
    try {
      const [queue, posts] = await Promise.all([call("/admin/news?status=pending&limit=200"), call("/admin/news/posts?status=all")]);
      insiders = queue.x || null;
      rows = [...(queue.items || []).map((n, i) => ({ id: n.id, state: "proposal", title: n.title_pl || n.title, category: SPORT_CATEGORY[n.sport] || null, topic: n.topic || "", source: n.source, url: n.url, at: n.published_at, rank: i, trust: n.trust, chosen: n.chosen, mentions: n.mentions?.length ? n.mentions.filter((m, k, all) => all.findIndex((x) => x.source === m.source) === k) : [{ source: n.source, url: n.url }], note: noteOf(n), text: [n.title, n.description, ...(n.mentions || []).map((m) => m.source)].join(" ") })),
        ...(posts.posts || []).map((p) => { const st = stateOf(p); return { id: p.id, state: st, title: p.title, category: p.category, topic: p.topic || "", source: p.source_items?.[0]?.source || "", at: p.updated_at, pub: p.publish_at || p.published_at, slug: p.slug, text: (p.tags || []).join(" "),
          public: st === "live" || (st === "archive" && !!p.published_at), note: st === "live" ? "na stronie od " + day(p.publish_at || p.published_at) : st === "wait" ? "wyjdzie " + day(p.publish_at) : st === "archive" ? (p.published_at ? "adres dalej działa" : "schowany szkic") : "zapisany " + when(p.updated_at) }; })];
      failed = null; for (const id of [...picked]) if (!rows.some((r) => r.id === id)) picked.delete(id);
    } catch (e) { failed = e.message; }
    loaded = true; draw(); usage();
  }
  // Czynności jako ikony (26.12.2026): nazwa w dymku i dla czytników ekranu. Tabler Icons, MIT.
  const ICONS = {check: '<path d="M5 12l5 5l10 -10" />', add: '<path /><path d="M12 5l0 14" /><path d="M5 12l14 0" />', edit: '<path /><path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4" /><path d="M13.5 6.5l4 4" />', reject: '<path /><path d="M18 6l-12 12" /><path d="M6 6l12 12" />', archive: '<path /><path d="M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2" /><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-10" /><path d="M10 12l4 0" />', restore: '<path /><path d="M3.06 13a9 9 0 1 0 .49 -4.087" /><path d="M3 4.001v5h5" /><path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />', open: '<path /><path d="M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6" /><path d="M11 13l9 -9" /><path d="M15 4h5v5" />'};
  const icon = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[k] + "</svg>";
  const iconBtn = (k, name, attr, r) => '<button class="ed-ico" type="button" ' + attr + '="' + esc(r.id) + '" title="' + name + '" aria-label="' + name + ": " + esc(r.title) + '">' + icon(k) + "</button>";
  function draw() {
    const count = (s) => rows.filter((r) => (s === "all" ? r.state !== "archive" : r.state === s)).length;
    for (const b of document.querySelectorAll("#nr-tabs [data-tab]")) { b.setAttribute("aria-pressed", String(b.dataset.tab === tab)); b.querySelector("span").textContent = failed && !rows.length ? "" : count(b.dataset.tab); }
    drawInsiders(); const c = $("news-review-count"); if (c && !failed) c.textContent = String(count("proposal"));
    const host = $("nr-list"); if (failed && !rows.length) { host.innerHTML = error(failed, "news"); return; }
    const q = plain($("nr-q").value).split(/\s+/).filter(Boolean), cat = $("nr-cat").value, disc = $("nr-disc").value, sort = $("nr-sort").value;
    const list = rows.filter((r) => (tab === "all" ? r.state !== "archive" : r.state === tab) && (!cat || r.topic === cat) && (!disc || r.category === disc) && q.every((w) => plain(r.title + " " + r.source + " " + r.text).includes(w)))
      // Newsy widoczne na stronie zawsze pierwsze, od najnowszego (26.12.2026); reszta według wybranego sortowania.
      // Propozycje na swojej zakładce od najważniejszych (kolejność z serwera), chyba że wybrano inne sortowanie.
      .sort((a, b) => (tab === "proposal" ? Number(!!b.chosen) - Number(!!a.chosen) : 0) || (tab === "proposal" && sort === "at" ? a.rank - b.rank : 0) || (b.state === "live") - (a.state === "live") || (a.state === "live" ? Date.parse(b.pub || 0) - Date.parse(a.pub || 0) : 0) || Date.parse((sort === "pub" ? b.pub : b.at) || 0) - Date.parse((sort === "pub" ? a.pub : a.at) || 0));
    const many = picked.size; $("nr-picked").hidden = !many; if (many) $("nr-picked-text").textContent = "Zaznaczone propozycje: " + many + (many > 5 ? ". Naraz można połączyć najwyżej 5." : ""); $("nr-picked-go").disabled = many > 5;
    const more = $("nr-more"); more.hidden = list.length <= limit; more.textContent = "Pokaż więcej (" + (list.length - limit) + ")";
    if (!list.length) { host.innerHTML = '<div class="empty-state">' + (q.length || cat || disc ? "Nic nie pasuje do wyszukiwania i filtrów. <button class=\"ed-link\" type=\"button\" id=\"nr-clear\">Wyczyść</button>" : { all: "Nie ma jeszcze żadnych newsów. Pobierz propozycje albo napisz pierwszy news.", proposal: "Brak nowych propozycji. Źródła czytamy co kilka minut. Wiadomości o zawodnikach znikają po dobie, pozostałe po 2 dniach.", draft: "Nie masz szkiców.", wait: "Nic nie jest zaplanowane.", live: "Na stronie nie ma jeszcze newsów.", archive: "Archiwum jest puste." }[tab]) + "</div>"; return; }
    const act = (r) => r.state === "proposal" ? iconBtn("check", r.chosen ? "Cofnij: nadaje się" : "Nadaje się", 'aria-pressed="' + !!r.chosen + '" data-choose', r) + iconBtn("add", "Napisz news", "data-write", r) + iconBtn("reject", "Odrzuć", "data-reject", r)
      : (r.state === "archive" ? iconBtn("restore", "Przywróć", "data-restore-post", r) : iconBtn("edit", "Edytuj", "data-edit", r)) + (r.public ? '<a class="ed-ico" href="/pl/news/' + esc(r.slug) + '" target="_blank" rel="noopener" title="Otwórz na stronie" aria-label="Otwórz na stronie: ' + esc(r.title) + '">' + icon("open") + "</a>" : "") + (r.state === "archive" ? "" : iconBtn("archive", "Archiwizuj", "data-archive", r));
    host.innerHTML = '<table class="ed-table"><thead><tr><th scope="col">News</th><th scope="col">Kategoria i źródło</th><th scope="col">Stan</th><th scope="col">Czynności</th></tr></thead><tbody>' + list.slice(0, limit).map((r) => '<tr><th scope="row"><div class="ed-title">' + (r.state === "proposal" ? '<input type="checkbox" data-pick="' + esc(r.id) + '"' + (picked.has(r.id) ? " checked" : "") + ' aria-label="Zaznacz: ' + esc(r.title) + '">' : "") + "<span>" + (r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.title) + "</a>" : r.state === "archive" ? "<b>" + esc(r.title) + "</b>" : '<button type="button" class="ed-open" data-edit="' + esc(r.id) + '">' + esc(r.title) + "</button>") + "<small>" + esc(r.note) + "</small>" + "</span></div></th>"
      + '<td data-l="Źródło"><b>' + esc(TOPIC[r.topic] || "Bez kategorii") + "</b><span>" + (r.mentions ? r.mentions.slice(0, 2).map((m) => /^https:\/\//.test(m.url) ? '<a href="' + esc(m.url) + '" target="_blank" rel="noopener">' + esc(m.source) + "</a>" : esc(m.source)).join(", ") + (r.mentions.length > 2 ? ' <em title="' + esc(r.mentions.slice(2).map((m) => m.source).join(", ")) + '">+' + (r.mentions.length - 2) + "</em>" : "") : esc(r.source || "—")) + '</span></td><td><span class="ed-state" data-state="' + r.state + '"' + (r.trust ? ' data-trust="' + esc(r.trust) + '"' : "") + ">" + (TRUST[r.trust] || STATE[r.state]) + '</span></td><td class="ed-acts"><div>' + act(r) + "</div></td></tr>").join("") + "</tbody></table>";
  }
  async function usage() {
    try { const u = (await call("/admin/ai/settings")).usage || {}, p = u.cap ? Math.min(100, Math.round(u.today / u.cap * 100)) : null; document.querySelectorAll(".ed-ai-use").forEach((x) => { x.textContent = p === null ? "" : "AI: zużyte " + p + "% dziennego limitu"; }); } catch { /* licznik jest dodatkiem */ }
  }

  // ---------------- Edytor: stan i zapis ----------------
  let post = null, sources = [], candidates = [], coverBlob = null, clean = "", run = 0, timer = null, chain = Promise.resolve(), opened = false;
  const body = () => window.OwlPost.read($("post-body"));
  const form = () => { const ev = $("post-event"); return { cover_credit: credit, title: $("post-title").value.trim(), slug: $("post-slug").value || slugify($("post-title").value), lead: $("post-lead").value.trim(), body_md: body(), category: $("post-cat").value || null, topic: $("post-topic").value, unconfirmed: $("post-unconfirmed").checked, seo_title: $("post-seo").value.trim(), meta_description: $("post-meta").value.trim(),
    tags: $("post-tags").value.split(",").map((t) => t.trim()).filter(Boolean), cover_alt: $("post-alt").value.trim(), event_id: ev.value || null, match_label: ev.value ? ev.selectedOptions[0]?.textContent : null, source_items: sources }; };
  const snap = () => JSON.stringify(form()), dirty = () => opened && (snap() !== clean || !!coverBlob);
  const keepKey = (id = post?.id) => "owltips-post:" + (id || "new");
  const keep = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, drop(k) { try { localStorage.removeItem(k); } catch {} } };
  const clock = (t = Date.now()) => new Date(t).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
  const localInput = (iso) => { const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const state = (t) => { $("post-state").textContent = t; };
  const draftNow = () => !["published", "scheduled"].includes(post?.status);
  function drawState() {
    const on = live(post), wait = !on && post?.status === "scheduled", b = $("post-badge"), open = !$("post-when-row").hidden;
    b.dataset.state = on ? "live" : wait ? "wait" : "draft"; b.textContent = on ? "Na stronie od " + day(post.publish_at || post.published_at) : wait ? "Zaplanowany na " + day(post.publish_at) : "Szkic, nie widać go na stronie";
    $("post-plan").hidden = on || wait; $("post-plan").setAttribute("aria-expanded", String(open)); $("post-now").hidden = !wait;
    $("post-publish").textContent = on ? "Zapisz zmiany na stronie" : wait ? "Zapisz zmiany i termin" : open ? "Zaplanuj publikację" : $("post-x").checked ? "Dodaj news i otwórz X" : "Dodaj news"; drawX();
    $("post-off").hidden = !(on || wait); $("post-off").textContent = on ? "Zdejmij ze strony" : "Cofnij do szkicu"; $("post-open").hidden = !on; if (post?.slug) $("post-open").href = "/pl/news/" + post.slug;
    // Adres raz pokazanego newsa się nie zmienia: prowadzą do niego linki i wyszukiwarki.
    $("post-slug").readOnly = on || Date.parse(post?.published_at) <= Date.now();
  }
  function counters() {
    const t = $("post-seo").value || $("post-title").value, d = $("post-meta").value || $("post-lead").value;
    $("post-serp").innerHTML = '<span class="serp-url">owltips.app › pl › news › ' + esc($("post-slug").value || slugify($("post-title").value) || "adres") + '</span><span class="serp-title">' + esc(t || "Tytuł newsa") + '</span><span class="serp-desc">' + esc(d || "Tu pojawi się opis.") + "</span>";
    for (const [id, max] of [["post-title", 70], ["post-seo", 60], ["post-meta", 155]]) { const c = $(id + "-count"), n = $(id).value.length; c.textContent = n + " z " + max; c.dataset.over = String(n > max); }
    $("post-body").dataset.empty = String(!$("post-body").textContent.trim() && !$("post-body").querySelector("img"));
  }
  function changed() {
    counters(); drawState(); clearTimeout(timer); if (!dirty()) return; $("post-restore").hidden = true;
    keep.set(keepKey(), { t: Date.now(), form: form() }); const auto = draftNow();
    state(auto ? "Zapisuję…" : live(post) ? "Zmiany niezapisane. Na stronie jest poprzednia wersja." : "Zmiany niezapisane."); if (auto) timer = setTimeout(autosave, 2500);
  }
  async function autosave() {
    clearTimeout(timer); if (!dirty() || !draftNow()) return;
    if ($("post-title").value.trim().length < 5) { state("Szkic zapisze się, gdy wpiszesz tytuł."); return; }
    try { if (await save()) state("Szkic zapisany o " + clock()); } catch (e) { state("Szkic zapisany tylko w tej przeglądarce. " + e.message); }
  }
  const leave = () => (clearTimeout(timer), autosave());
  /** Zapisy idą po kolei. Zwraca false, gdy w tym czasie otwarto inny news. */
  function save() {
    const mine = run;
    return (chain = chain.catch(() => {}).then(async () => {
      if (mine !== run) return false; const data = form(), sent = snap(), before = keepKey(), blob = coverBlob;
      let r = await call("/admin/news/posts" + (post?.id ? "/" + post.id : ""), { method: post?.id ? "PUT" : "POST", body: data }); if (mine === run) post = r.post;
      if (blob) { r = await call("/admin/news/posts/" + r.post.id + "/cover", { method: "POST", body: blob, headers: { "content-type": "image/webp" } }); if (mine === run) { post = r.post; if (coverBlob === blob) coverBlob = null; } }
      if (mine !== run) return false; clean = sent; keep.drop(before); if (dirty()) keep.set(keepKey(), { t: Date.now(), form: form() }); drawState(); return true;
    }));
  }
  const showEditor = (on) => { opened = on; $("nr-home").hidden = on; $("post-editor").hidden = !on; $("admin-view")?.classList.toggle("ed-writing", on); if (!on) resetX(); if (on) scrollTo({ top: 0 }); };
  function drawSources() { $("post-sources").innerHTML = sources.map((s, i) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.source) + '</a><button class="ed-link" type="button" data-src-off="' + i + '" aria-label="Usuń źródło ' + esc(s.source) + '">Usuń</button></li>').join("") || '<li class="ed-dim">Dodaj źródło, np. Sky Sports. Bez niego news się nie opublikuje.</li>'; $("post-src-form").hidden = sources.length > 0; }
  function put(f) { for (const [id, v] of [["post-title", f.title], ["post-lead", f.lead], ["post-seo", f.seo_title], ["post-meta", f.meta_description], ["post-tags", (f.tags || []).join(", ")], ["post-alt", f.cover_alt], ["post-cat", f.category], ["post-topic", TOPIC[f.topic] ? f.topic : ""]]) $(id).value = v || ""; $("post-unconfirmed").checked = f.unconfirmed === true; if (!$("post-slug").readOnly) $("post-slug").value = f.slug || ""; $("post-body").innerHTML = window.OwlPost.render(f.body_md); }
  function fill(p) {
    post = p || null; run++; clearTimeout(timer); coverBlob = null; credit = p?.cover_credit || null; photoTopic = ""; resetShots(); ideas = null; $("post-ideas").hidden = true; $("post-ai-result").hidden = true; showEditor(true); sources = (p?.source_items || sources).slice(); $("post-slug").readOnly = false;
    const evs = candidates.length ? candidates : p?.event_id ? [{ event_id: p.event_id, label: p.match_label || p.event_id }] : [];
    $("post-event").innerHTML = '<option value="">Bez powiązania z meczem</option>' + evs.map((c) => '<option value="' + esc(c.event_id) + '"' + (c.event_id === p?.event_id ? " selected" : "") + ">" + esc(c.label) + "</option>").join(""); $("post-event").closest("label").hidden = !evs.length;
    put(p || {}); drawSources(); $("post-slug").dataset.touched = p?.slug && p.slug !== slugify(p.title) ? "1" : "";
    const img = $("post-cover-preview"); if (p?.cover_key) { img.src = API + "/news/cover/" + p.cover_key.split("/").pop(); img.hidden = false; } else { img.removeAttribute("src"); img.hidden = true; } $("post-cover").value = "";
    const wait = p?.status === "scheduled" && !live(p); $("post-when").value = wait ? localInput(p.publish_at) : ""; $("post-when-row").hidden = !wait; $("post-redraft").hidden = !sources.some((s) => /^[0-9a-f]{24}$/.test(s.id));
    clean = snap(); counters(); drawState(); state(p?.id ? "" : "Szkic zapisze się sam."); msg(""); offer(); translations();
  }
  function offer() {
    const k = keep.get(keepKey()), box = $("post-restore"); box.hidden = true; if (!k?.form) return;
    if (JSON.stringify(k.form) === clean || k.t <= Date.parse(post?.updated_at || 0)) { keep.drop(keepKey()); return; }
    box.hidden = false; box.firstElementChild.textContent = "W tej przeglądarce są niezapisane zmiany z " + when(new Date(k.t).toISOString()) + ".";
  }
  function restore(yes) { const f = keep.get(keepKey())?.form; $("post-restore").hidden = true; if (!yes || !f) { keep.drop(keepKey()); return; } put(f); if (Array.isArray(f.source_items)) { sources = f.source_items; drawSources(); } changed(); }
  // ---------------- Post na X (właściciel, 31.12.2026, 21:09) ----------------
  // Publikuje człowiek: po dodaniu newsa otwiera się X z gotowym postem i linkiem. Konto jest po angielsku.
  const X_MAX = 280, OPENING = Date.parse("2027-01-13T23:00:01Z"), xNote = (t, err) => say($("post-x-note"), t, err);
  const xLength = (text) => { let n = 0; for (const ch of text.replace(/https?:\/\/\S+/g, "x".repeat(23)).normalize("NFC")) { const c = ch.codePointAt(0); n += c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2; } return n; }; // tak liczy X: emoji za 2, link za 23
  const xUrl = () => "https://owltips.app/us/news/" + (post?.slug || $("post-slug").value || slugify($("post-title").value)), xPost = () => $("post-x-text").value.trim() + "\n\n" + xUrl(), xIntent = () => "https://x.com/intent/post?text=" + encodeURIComponent(xPost());
  function drawX() {
    const on = $("post-x").checked, text = $("post-x-text").value.trim(), n = text ? xLength(xPost()) : 0, open = $("post-x-open"); $("post-x-form").hidden = !on; if (!on) return;
    $("post-x-count").textContent = n + " z " + X_MAX; $("post-x-count").dataset.over = String(n > X_MAX); $("post-x-link").textContent = "Na końcu dodamy link: " + xUrl().slice(8) + (Date.now() < OPENING ? " (do 14 stycznia pokazuje licznik)" : "") + ".";
    open.hidden = !live(post) || !text; if (!open.hidden) open.href = xIntent();
  }
  function resetX() { $("post-x").checked = false; $("post-x-text").value = ""; xNote(""); drawX(); }
  async function writeX() {
    const mine = run, b = $("post-x-ai"), f = form(); if ((f.title + f.lead + f.body_md).length < 60) { xNote("Najpierw napisz news, potem AI przygotuje post."); return; }
    b.disabled = true; xNote("AI pisze…"); try { const d = await call("/admin/ai/x-post", { body: { title: f.title, lead: f.lead, body: f.body_md, unconfirmed: f.unconfirmed } }); if (mine !== run) return; $("post-x-text").value = d.text; xNote("Przeczytaj przed publikacją."); drawX(); usage(); } catch (e) { if (mine === run) xNote(e.message + " Możesz napisać post ręcznie.", true); } finally { b.disabled = false; }
  }
  addEventListener("beforeunload", (e) => { if (dirty()) e.preventDefault(); });
  async function toList() { await leave(); run++; showEditor(false); load(); }

  // ---------------- Tłumaczenia ----------------
  const EN = { title: "Tytuł", lead: "Wstęp", body_md: "Treść", seo_title: "Tytuł w Google", meta_description: "Opis w Google", cover_alt: "Opis zdjęcia" };
  async function translations(r = null) {
    const id = post?.id, note = $("post-en-state"); $("post-en").hidden = !(id && !draftNow()); if ($("post-en").hidden || (!r && !$("post-en").open)) return;
    try {
      const d = r || await call("/admin/news/posts/" + id + "/translation?lang=" + $("post-en-lang").value); if (post?.id !== id || d.lang !== $("post-en-lang").value) return;
      note.textContent = !d.fields ? "Tłumaczenia jeszcze nie ma. Zwykle powstaje w ciągu minuty od publikacji. Możesz też wpisać je ręcznie." : d.edited ? "Poprawione ręcznie." : "Przetłumaczone automatycznie, liczby i nazwiska sprawdzone.";
      $("post-en-fields").innerHTML = d.keys.map((k) => "<label>" + esc(EN[k] || k) + '<textarea data-en="' + esc(k) + '" rows="' + (k === "body_md" ? 12 : 2) + '">' + esc(d.fields?.[k] || "") + "</textarea></label>").join("");
    } catch (e) { note.textContent = e.message; }
  }

  // ---------------- Zdjęcia ----------------
  /** Własne zdjęcie: zmniejszone i zapisane jako WebP w przeglądarce. crop: kadr 1200×630 na zdjęcie główne. */
  async function webp(file, crop, focus = .5) {
    if (!file || !/^image\//.test(file.type)) throw Error("Wybierz plik ze zdjęciem.");
    let bmp; try { bmp = await createImageBitmap(file); } catch { throw Error("Nie udało się otworzyć tego zdjęcia. Zapisz je jako JPG albo PNG."); }
    const W = crop ? 1200 : Math.min(1400, bmp.width), H = crop ? 630 : Math.round(bmp.height * W / bmp.width), k = Math.max(W / bmp.width, H / bmp.height), sw = W / k, sh = H / k, c = document.createElement("canvas"); c.width = W; c.height = H;
    c.getContext("2d").drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) * focus, sw, sh, 0, 0, W, H);
    for (const quality of [.85, .7, .5]) { const b = await new Promise((ok) => c.toBlob(ok, "image/webp", quality)); if (b?.type !== "image/webp") throw Error("Ta przeglądarka nie zapisuje WebP. Użyj Chrome, Edge albo Firefoksa."); if (b.size < 1_450_000) return { blob: b, small: bmp.width < 1200, tall: bmp.height - sh > 12 }; }
    throw Error("Zdjęcie jest za duże. Wybierz mniejsze.");
  }
  async function pickCover(file) { card.stop(); try { const { blob, small } = await webp(file, true); coverBlob = blob; const img = $("post-cover-preview"); img.src = URL.createObjectURL(blob); img.hidden = false; shown = null; credit = null; drawShots(); msg(small ? "Zdjęcie jest węższe niż 1200 px, więc może być nieostre." : ""); changed(); } catch (e) { msg(e.message, true); } }
  // Zdjęcie główne (26.12.2026): news o osobie lub klubie dostaje zdjęcia na wolnej licencji z Wikimedia Commons, inny obraz AI. Kolejne kliknięcie daje następne.
  let shots = [], genAlt = "", generating = false, shown = null, credit = null;
  const genNote = (t, err) => say($("post-gen-note"), t, err);
  function drawShots() {
    $("post-gen").textContent = shots.length ? "Pokaż inne zdjęcie" : "Generuj z AI"; $("post-gen-list").hidden = shots.length < 2;
    $("post-gen-list").innerHTML = shots.map((s, i) => '<button type="button" data-shot="' + i + '" aria-pressed="' + (s === shown) + '" aria-label="Zdjęcie ' + (i + 1) + ": " + esc(s.alt) + '"><img src="' + esc(s.url) + '" alt="" loading="lazy" referrerpolicy="origin"></button>').join("");
    // Kadr w pionie da się przesunąć tylko wtedy, gdy zdjęcie jest wyższe niż 1200 × 630.
    $("post-focus-row").hidden = !shown?.tall; if (shown) $("post-focus").value = String(Math.round(shown.focus * 100)); drawCredit();
  }
  const creditHtml = (c) => 'Fot. <a href="' + esc(c.source) + '" target="_blank" rel="noopener">' + esc(c.author) + "</a>, " + (c.license_url ? '<a href="' + esc(c.license_url) + '" target="_blank" rel="noopener">' + esc(c.license) + "</a>" : esc(c.license)) + ", Wikimedia Commons, " + (c.card ? "zdjęcie przycięte i połączone z grafiką" : "zdjęcie przycięte");
  function drawCredit() { const p = $("post-credit"); p.hidden = !credit; p.innerHTML = credit ? creditHtml(credit) + "." : ""; }
  function resetShots() { for (const s of shots) if (s.local) URL.revokeObjectURL(s.url); shots = []; shown = null; genAlt = ""; genNote(""); $("post-gen-hint").value = ""; $("post-gen-mode").value = "auto"; card.reset(); drawShots(); }
  /** Grafika z szablonu (src/admin-cover-card.js) zastępuje zdjęcie główne tak samo jak zdjęcie z listy. */
  const card = window.OwlCard.mount({ data: form, run: () => run, apply(blob, by, alt) {
    const img = $("post-cover-preview"), field = $("post-alt"); if (img.src.startsWith("blob:") && !shots.some((x) => x.url === img.src)) URL.revokeObjectURL(img.src); coverBlob = blob; credit = by; shown = null; img.src = URL.createObjectURL(blob); img.hidden = false; $("post-cover").value = "";
    if (!field.value.trim() || field.value === genAlt) { field.value = alt; genAlt = alt; } drawShots(); changed();
  } });
  function addShot(s) { shots.push(s); while (shots.length > 12) { const i = shots.findIndex((x) => x !== shown && x !== s), old = shots.splice(i, 1)[0]; if (old.local) URL.revokeObjectURL(old.url); } }
  async function useShot(s, focus = s.focus) {
    card.stop(); const mine = run; if (!s.src) { const r = await fetch(s.url, { referrerPolicy: "origin" }).catch(() => null); if (!r?.ok) throw Error("Nie udało się pobrać tego zdjęcia. Wybierz inne."); s.src = await r.blob(); }
    const { blob, tall } = await webp(s.src, true, focus); if (mine !== run) return;
    s.focus = focus; s.tall = tall; s.used = true; shown = s; credit = s.credit || null; coverBlob = blob; const img = $("post-cover-preview"), alt = $("post-alt"); if (img.src.startsWith("blob:") && !shots.some((x) => x.url === img.src)) URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(blob); img.hidden = false; $("post-cover").value = "";
    // Opis podmieniamy tylko wtedy, gdy jest pusty albo pochodzi z poprzedniego zdjęcia z tej listy.
    if (!alt.value.trim() || alt.value === genAlt) { alt.value = s.alt; genAlt = s.alt; } drawShots(); changed();
  }
  const useOrTell = (s, focus) => useShot(s, focus).catch((e) => genNote(e.message, true));
  let photoTopic = "";
  async function generateCover() {
    if (generating) return; if ($("post-title").value.trim().length < 5) { genNote("Wpisz najpierw tytuł newsa.", true); $("post-title").focus(); return; }
    const mine = run, b = $("post-gen"), mode = $("post-gen-mode").value, topic = [mode, $("post-title").value.trim(), $("post-gen-hint").value.trim()].join("|"), next = mode === "ai" || topic !== photoTopic ? null : shots.find((s) => s.credit && !s.used);
    generating = true; b.disabled = true; b.textContent = next || mode === "photo" ? "Szukam zdjęcia…" : "Szukam lub tworzę zdjęcie…"; genNote(next ? "" : "Trwa to zwykle od kilku do kilkudziesięciu sekund.");
    try {
      if (next) { await useShot(next); if (mine === run) genNote("Zdjęcie na wolnej licencji. Podpis z autorem pokaże się pod newsem."); return; }
      // Zdjęcia tej osoby już się skończyły: w trybie automatycznym robimy obraz AI.
      const out = topic === photoTopic; if (out && mode === "photo") { genNote("To już wszystkie zdjęcia. Wybierz jedno z miniatur albo obraz AI."); return; }
      const f = form(), d = await call("/admin/ai/cover", { body: { mode: out ? "ai" : mode, title: f.title, lead: f.lead, body: f.body_md, category: f.category, hint: $("post-gen-hint").value.trim(), quality: $("post-gen-best").checked ? "best" : "fast", avoid: shots.map((s) => s.scene).filter(Boolean) } }); if (mine !== run) return;
      if (d.kind === "photos") {
        photoTopic = topic; const fresh = d.photos.map((p) => ({ url: p.url, alt: d.label, credit: p.credit, focus: p.height > p.width ? .15 : .3 })); shots = shots.filter((s) => !s.credit || s === shown); fresh.forEach(addShot);
        await useShot(fresh[0]); if (mine === run) genNote(d.label + (d.description ? " (" + d.description + ")" : "") + ". Znalezione zdjęcia: " + d.photos.length + ". Sprawdź, czy to właściwa osoba lub klub."); return;
      }
      const [, type, data] = /^data:(image\/[a-z]+);base64,(.+)$/s.exec(d.image) || []; if (!data) throw Error("Nie udało się odczytać zdjęcia. Spróbuj jeszcze raz.");
      const src = new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type }), s = { src, url: URL.createObjectURL(src), local: true, alt: d.alt, scene: d.scene, focus: .5 }; addShot(s); await useShot(s);
      if (mine === run) genNote((d.subject && mode === "auto" && !out ? "Nie ma wolnych zdjęć: " + d.subject + ". To obraz AI. " : "Obraz AI. ") + "Sprawdź napisy, herby i szczegóły, bo AI często je przekręca.");
    } catch (e) { if (mine === run) genNote(e.message, true); } finally { generating = false; b.disabled = false; drawShots(); }
  }
  let range = null; // ostatnie zaznaczenie w treści
  async function pickImage(file) {
    const mine = run;
    try {
      const { blob } = await webp(file, false); msg("Wysyłam zdjęcie…"); if (!post?.id && !(await saveOrTell())) return;
      const { name } = await call("/admin/news/posts/" + post.id + "/image", { method: "POST", body: blob, headers: { "content-type": "image/webp" } }); if (mine !== run) return;
      insert('<figure><img src="' + API + "/news/cover/" + esc(name) + '" alt=""></figure><p><br></p>'); msg("Zdjęcie jest w treści. Kliknij je, aby wpisać opis."); changed();
    } catch (e) { msg(e.message, true); }
  }
  async function saveOrTell() { if ($("post-title").value.trim().length < 5) { msg("Najpierw wpisz tytuł, żeby zapisać szkic.", true); return false; } return save(); }

  // ---------------- Treść: formatowanie ----------------
  document.addEventListener("selectionchange", () => { const s = getSelection(), b = $("post-body"); if (!opened || !b || !s.rangeCount) return; if (b.contains(s.anchorNode)) { range = s.getRangeAt(0).cloneRange(); marks(); } });
  const back = () => { const b = $("post-body"); b.focus(); if (range && b.contains(range.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } };
  // execCommand jest stare, ale działa w każdej przeglądarce i zachowuje cofanie (Ctrl+Z).
  const cmd = (name, value) => document.execCommand(name, false, value), insert = (html) => { back(); cmd("insertHTML", html); };
  const inside = (sel) => { const n = range?.startContainer, e = n?.nodeType === 1 ? n : n?.parentElement, hit = e?.closest(sel); return hit && $("post-body").contains(hit) && hit !== $("post-body") ? hit : null; };
  function marks() { for (const [k, sel] of [["h2", "h2"], ["bold", "strong,b"], ["list", "ul"], ["quote", "blockquote"], ["link", "a"]]) document.querySelector('#post-tools [data-fmt="' + k + '"]')?.setAttribute("aria-pressed", String(!!inside(sel))); }
  function format(kind) {
    back(); if (kind === "bold") cmd("bold"); else if (kind === "h2") cmd("formatBlock", inside("h2") ? "p" : "h2"); else if (kind === "quote") cmd("formatBlock", inside("blockquote") ? "p" : "blockquote"); else if (kind === "list") cmd("insertUnorderedList");
    else if (kind === "link") { const a = inside("a"); if (!a && (!range || range.collapsed)) { msg("Najpierw zaznacz słowa, które mają być linkiem.", true); return; } $("post-link").hidden = false; $("post-link-url").value = a?.getAttribute("href") || ""; $("post-link-off").hidden = !a; $("post-link-url").focus(); return; }
    else if (kind === "image") { $("post-image").click(); return; }
    changed(); marks();
  }
  function link(off) {
    const url = $("post-link-url").value.trim().replace(/^https?:\/\/owltips\.app(?=\/)/, ""); const a = inside("a");
    if (!off && !/^(https:\/\/[^\s()]+|\/(?!\/)[^\s()]*)$/.test(url)) { msg("Link musi zaczynać się od https:// albo, w naszej stronie, od /news/.", true); return; }
    if (a) { const r = document.createRange(); r.selectNodeContents(a); range = r; } back(); cmd(off ? "unlink" : "createLink", url); $("post-link").hidden = true; msg(""); changed();
  }

  // ---------------- Asystent AI ----------------
  let ideas = null, edit = null;
  const context = () => { const f = form(); return { title: f.title, lead: f.lead, body: f.body_md, source_ids: sources.map((s) => s.id).filter((x) => /^[0-9a-f]{24}$/.test(x)) }; };
  const warn = (w) => (w?.length ? "Do sprawdzenia: " + w.join(". ") : "Liczby i nazwy zgadzają się z tekstem i źródłem.");
  async function aiEdit(action, button) {
    if (!range || range.collapsed || !$("post-body").contains(range.commonAncestorContainer)) { msg("Zaznacz fragment treści, który AI ma zmienić.", true); return; }
    const at = range.cloneRange(), box = document.createElement("div"); box.append(at.cloneContents()); const text = window.OwlPost.read(box); if (text.length > 3000) { msg("Zaznacz najwyżej 3000 znaków.", true); return; }
    const mine = run, out = $("post-ai-result"); document.querySelectorAll("#post-ai-bar button").forEach((b) => { b.disabled = true; b.setAttribute("aria-pressed", String(b === button)); }); out.hidden = false; $("post-ai-text").textContent = "AI pisze…"; $("post-ai-note").textContent = ""; $("post-ai-use").disabled = true; msg("");
    try { const d = await call("/admin/ai/edit", { body: { action, text, ...context() } }); if (mine !== run) return; edit = { at, text: d.text }; $("post-ai-text").innerHTML = window.OwlPost.render(d.text); say($("post-ai-note"), warn(d.warnings), d.warnings?.length); $("post-ai-use").disabled = false; usage(); }
    catch (e) { if (mine === run) { out.hidden = true; msg(e.message, true); } }
    finally { document.querySelectorAll("#post-ai-bar button").forEach((b) => { b.disabled = false; }); }
  }
  function useEdit(yes) {
    if (yes && edit) { if (!$("post-body").contains(edit.at.commonAncestorContainer)) { msg("Tekst w tym miejscu już się zmienił. Zaznacz go jeszcze raz.", true); } else { range = edit.at; const html = window.OwlPost.render(edit.text), one = /^<p>([\s\S]*)<\/p>$/.exec(html); insert(one && !one[1].includes("<p>") ? one[1] : html); changed(); } }
    edit = null; $("post-ai-result").hidden = true; document.querySelectorAll("#post-ai-bar button").forEach((b) => b.setAttribute("aria-pressed", "false"));
  }
  async function aiFields(b) {
    const mine = run; b.disabled = true; msg("AI przygotowuje propozycje…");
    try { const d = await call("/admin/ai/fields", { body: context() }); if (mine !== run) return; ideas = d.ideas; drawIdeas(d.warnings); msg(""); usage(); } catch (e) { if (mine === run) msg(e.message, true); } finally { b.disabled = false; }
  }
  function drawIdeas(w) {
    const row = (k, label, v) => (v ? '<div class="ed-idea"><span>' + label + "</span><p>" + esc(v) + '</p><button class="button secondary" type="button" data-idea="' + k + '">Wstaw</button></div>' : "");
    $("post-ideas").hidden = false; $("post-ideas").innerHTML = '<div class="ed-row"><h3>Propozycje AI</h3><button class="ed-link" type="button" data-idea="close">Zamknij</button></div>' + ideas.titles.map((t, i) => row("title:" + i, i ? "" : "Tytuł", t)).join("") + row("lead", "Wstęp", ideas.lead) + row("seo_title", "Tytuł w Google", ideas.seo_title) + row("meta_description", "Opis w Google", ideas.meta_description) + row("category", "Dyscyplina", CATEGORY[ideas.category]) + row("tags", "Tagi", ideas.tags.join(", ")) + '<p class="ed-note" data-error="' + !!w?.length + '">' + esc(warn(w)) + "</p>";
  }
  function useIdea(k, b) {
    if (k === "close") { $("post-ideas").hidden = true; return; } const [f, i] = k.split(":");
    const id = { title: "post-title", lead: "post-lead", seo_title: "post-seo", meta_description: "post-meta", category: "post-cat", tags: "post-tags" }[f]; $(id).value = f === "title" ? ideas.titles[i] : f === "tags" ? ideas.tags.join(", ") : ideas[f];
    if (f === "title" && !$("post-slug").readOnly && !$("post-slug").dataset.touched) $("post-slug").value = slugify($("post-title").value); b.textContent = "Wstawione"; b.disabled = true; changed();
  }
  /** Z czego powstał szkic. Długość bierze się z faktów, więc przy małej ich liczbie mówimy, jak je dołożyć. */
  const stuff = (m) => !m ? "" : "Materiał: źródła: " + m.sources + ", dodane dane z naszej bazy i Wikidata: " + m.facts.length + ". " + (m.thin ? "Mało faktów, dlatego tekst jest krótki. Zaznacz kilka propozycji o tej samej sprawie albo dopisz znane fakty ręcznie. " : "") + (m.facts.length ? "Sprawdź te dane: " + m.facts.join(" ") + " " : "");
  /** Szkic z 1–5 propozycji. Gdy AI zawiedzie, edytor zostaje otwarty ze źródłem. */
  async function aiDraft(ids) {
    if (!post) { sources = rows.filter((r) => ids.includes(r.id)).map((r) => ({ id: r.id, source: r.source, url: r.url, title: r.title })); const from = rows.find((r) => r.id === ids[0]); fill(null); $("post-cat").value = from?.category || ""; $("post-topic").value = TOPIC[from?.topic] ? from.topic : ""; $("post-unconfirmed").checked = from?.trust === "unconfirmed"; clean = snap(); }
    const mine = run; msg("AI pisze szkic…"); $("post-redraft").disabled = true;
    try {
      const r = await call("/admin/ai/news-draft", { body: { item_ids: ids } }); if (mine !== run) return; const d = r.draft; sources = r.source_items?.length ? r.source_items : sources; candidates = r.candidates || [];
      const base = post; fill({ ...(base || {}), ...d, slug: base?.slug || d.slug || slugify(d.title), category: base?.category || d.category || $("post-cat").value, topic: base?.topic || $("post-topic").value, unconfirmed: base?.unconfirmed ?? $("post-unconfirmed").checked, source_items: sources, event_id: base?.event_id || candidates[0]?.event_id || null }); post = base; drawState();
      clean = ""; changed(); if (d.alt_titles?.length) { ideas = { titles: d.alt_titles, lead: "", seo_title: "", meta_description: "", category: null, tags: [] }; drawIdeas(r.warnings); } msg("Szkic gotowy. " + stuff(r.material) + warn(r.warnings), r.warnings?.length || r.material?.thin); usage();
    } catch (e) { if (mine === run) msg(e.message + " Możesz napisać news ręcznie.", true); } finally { $("post-redraft").disabled = false; }
  }

  // ---------------- Podgląd ----------------
  function preview() {
    const f = form(), theme = document.documentElement.dataset.theme || "light", css = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.outerHTML.replace(/href="\//, 'href="' + location.origin + "/")).join(""), img = $("post-cover-preview");
    const html = '<!doctype html><html lang="pl" data-theme="' + theme + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">' + css + '<style>body{padding:16px;background:var(--bg)}main{max-width:900px;margin:0 auto}a{pointer-events:none}</style></head><body><main><article class="post-article"><nav class="post-crumbs">Newsy</nav><h1>' + esc(f.title || "Bez tytułu") + '</h1><p class="post-meta"><span>' + new Date(post?.publish_at || Date.now()).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" }) + "</span>" + (sources.length ? '<span class="post-source">Źródło: ' + sources.map((s) => "<a>" + esc(s.source) + "</a>").join(", ") + "</span>" : "") + "</p>" + (img.hidden ? "" : '<img class="post-cover" src="' + esc(img.src) + '" alt="">' + (credit ? '<p class="post-credit">' + creditHtml(credit) + "</p>" : "")) + (f.lead ? '<p class="post-lead">' + esc(f.lead) + "</p>" : "") + '<div class="post-body">' + window.OwlPost.render(f.body_md) + "</div>"
      + (f.tags.length ? '<p class="post-tags">' + f.tags.map((t) => "<span>" + esc(t) + "</span>").join("") + "</p>" : "") + "</article></main></body></html>";
    const dialog = $("post-preview"); dialog.querySelector("iframe").srcdoc = html; size("desk"); dialog.showModal();
  }
  const size = (s) => { $("post-preview").dataset.size = s; $("post-preview").querySelectorAll("[data-size-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sizeSet === s))); };

  // ---------------- Zdarzenia ----------------
  async function publish(b) {
    const on = live(post), wait = !on && post?.status === "scheduled", v = $("post-when-row").hidden ? "" : $("post-when").value, x = $("post-x").checked && !on && (b.id === "post-now" || (b.id === "post-publish" && $("post-when-row").hidden));
    if (x && (!$("post-x-text").value.trim() || xLength(xPost()) > X_MAX)) { msg($("post-x-text").value.trim() ? "Post na X jest za długi. Skróć go." : "Wpisz post na X albo odznacz „Dodaj też na X”.", true); $("post-x-text").focus(); return; }
    // Karta otwiera się od razu przy kliknięciu, bo po zapisie przeglądarka by ją zablokowała. Gdy news się nie doda, karta się zamyka.
    let tab = x ? window.open("", "_blank") : null; if (tab) { try { tab.document.title = "X"; tab.document.body.textContent = "Dodaję news, za chwilę otworzy się X…"; tab.opener = null; } catch { /* sam napis */ } }
    b.disabled = true; clearTimeout(timer);
    try {
      if (b.id === "post-off") { if (dirty()) await save(); fill((await call("/admin/news/posts/" + post.id + "/unpublish", { body: {} })).post); msg(on ? "News zdjęty ze strony. Został jako szkic." : "News nie jest już zaplanowany. Został jako szkic."); return; }
      if (b.id === "post-publish" && !on && !$("post-when-row").hidden && !v) { msg("Wybierz dzień i godzinę publikacji.", true); return; }
      if (!(await saveOrTell())) return;
      if (on) { fill(post); msg("Zmiany są na stronie. Data publikacji została ta sama."); return; }
      const r = await call("/admin/news/posts/" + post.id + "/publish", { body: { publish_at: b.id === "post-now" || !v ? "now" : new Date(v).toISOString() } });
      fill(r.post); if (x && live(post)) { if (tab) { tab.location.href = xIntent(); tab = null; msg("News jest na stronie. X otworzył się w nowej karcie."); } else msg("News jest na stronie. Przeglądarka zablokowała nową kartę, kliknij „Otwórz na X” pod treścią."); return; }
      msg(live(post) ? "News jest na stronie." : wait ? "Zapisano. Wyjdzie " + day(post.publish_at) + "." : "Zaplanowano na " + day(post.publish_at) + ".");
    } catch (e) { msg(e.message, true); } finally { b.disabled = false; tab?.close(); }
  }
  async function move(id, action, done) { try { await call("/admin/news/posts/" + id + "/" + action, { body: {} }); await load(); msg(done); } catch (e) { msg(e.message, true); } }
  let asked = null; // drugie kliknięcie potwierdza zdjęcie ze strony do archiwum
  document.addEventListener("click", async (e) => {
    const t = e.target; if (!t.closest?.("#view-news")) return; const hit = (s) => t.closest(s);
    if (hit('[data-retry="news"]')) { loaded = false; return load(); }
    if (hit("#nr-tabs [data-tab]")) { tab = hit("[data-tab]").dataset.tab; limit = 25; msg(""); return draw(); }
    if (hit("#nr-clear")) { $("nr-q").value = ""; $("nr-cat").value = ""; $("nr-disc").value = ""; return draw(); }
    if (hit("#nr-new")) { sources = []; candidates = []; return fill(null); }
    const b = hit("button"); if (!b) return; const d = b.dataset;
    if (b.id === "nr-more") { limit += 25; return draw(); }
    if (b.id === "nr-collect") { b.disabled = true; msg("Pobieram propozycje…"); try { const r = await call("/admin/news/collect", { body: {} }); await load(); msg("Nowe propozycje: " + (r.new ?? 0) + "." + (r.errors?.length ? " Nie odpowiedziały: " + r.errors.join(", ") + "." : "")); } catch (x) { msg(x.message, true); } finally { b.disabled = false; } return; }
    if (d.write) { post = null; candidates = []; return aiDraft([d.write]); }
    if (b.id === "nr-picked-go") { post = null; candidates = []; const ids = [...picked]; picked.clear(); return aiDraft(ids); }
    if (b.id === "nr-picked-off") { picked.clear(); return draw(); }
    if (d.reject) { b.disabled = true; return decide(d.reject, { decision: "reject" }, () => { rows = rows.filter((r) => r.id !== d.reject); picked.delete(d.reject); }); }
    if (d.choose) { const r = rows.find((x) => x.id === d.choose); b.disabled = true; return decide(d.choose, { decision: r?.chosen ? "unchoose" : "choose" }, () => { if (r) r.chosen = !r.chosen; }); }
    if (d.edit) { b.disabled = true; try { const r = await call("/admin/news/posts/" + d.edit); candidates = []; sources = []; fill(r.post); } catch (x) { msg(x.message, true); } finally { b.disabled = false; } return; }
    if (d.archive) { const r = rows.find((x) => x.id === d.archive); if (r?.state === "live" && asked !== b) { asked = b; b.textContent = "Na pewno?"; b.classList.add("sure"); setTimeout(() => { if (asked === b) { asked = null; b.innerHTML = icon("archive"); b.classList.remove("sure"); } }, 4000); return; } asked = null; b.disabled = true; return move(d.archive, "archive", r?.public ? "News jest w archiwum. Zniknął z list, a jego adres dalej działa." : "Szkic jest w archiwum."); }
    if (d.restorePost) { b.disabled = true; return move(d.restorePost, "restore", "Przywrócono."); }
    if (b.id === "post-back") return toList();
    if (d.fmt) return format(d.fmt);
    if (b.id === "post-link-ok") return link(false); if (b.id === "post-link-off") return link(true); if (b.id === "post-link-no") { $("post-link").hidden = true; return; }
    if (d.ai) { if (d.ai === "tone") { const on = $("post-tones").hidden; $("post-tones").hidden = !on; b.setAttribute("aria-expanded", String(on)); return; } return aiEdit(d.ai, b); }
    if (b.id === "post-ai-use") return useEdit(true); if (b.id === "post-ai-no") return useEdit(false);
    if (b.id === "post-x-ai") return writeX();
    if (b.id === "post-gen") return generateCover(); if (d.shot) return useOrTell(shots[Number(d.shot)]);
    if (b.id === "post-suggest") return aiFields(b); if (d.idea) return useIdea(d.idea, b);
    if (b.id === "post-redraft") { if (body() && asked !== b) { asked = b; b.textContent = "Zastąpić obecny tekst?"; setTimeout(() => { if (asked === b) { asked = null; b.textContent = "Napisz od nowa z AI"; } }, 4000); return; } asked = null; b.textContent = "Napisz od nowa z AI"; return aiDraft(sources.map((s) => s.id).filter((x) => /^[0-9a-f]{24}$/.test(x))); }
    if (d.srcOff) { sources.splice(+d.srcOff, 1); drawSources(); return changed(); }
    if (b.id === "post-src-add") { const source = $("post-src-name").value.trim(), url = $("post-src-url").value.trim(); if (!source || !/^https:\/\/[^\s"<>]+$/.test(url)) { msg("Podaj nazwę źródła i link zaczynający się od https://.", true); return; } sources.push({ id: "", source, url, title: "" }); $("post-src-name").value = $("post-src-url").value = ""; msg(""); drawSources(); return changed(); }
    if (d.restore) return restore(d.restore === "1");
    if (b.id === "post-show") return preview(); if (d.sizeSet) return size(d.sizeSet); if (d.close) return $("post-preview").close();
    if (b.id === "post-plan") { const row = $("post-when-row"); row.hidden = !row.hidden; if (row.hidden) $("post-when").value = ""; else { if (!$("post-when").value) { const n = new Date(Date.now() + 3600e3); n.setMinutes(0); $("post-when").value = localInput(n); } $("post-when").focus(); } return drawState(); }
    if (["post-publish", "post-now", "post-off"].includes(b.id)) return publish(b);
    if (b.id === "post-en-save") { const fields = Object.fromEntries([...document.querySelectorAll("#post-en-fields [data-en]")].map((x) => [x.dataset.en, x.value.trim()])); if (Object.values(fields).some((v) => !v)) { $("post-en-state").textContent = "Uzupełnij wszystkie pola."; return; } try { translations(await call("/admin/news/posts/" + post.id + "/translation?lang=" + $("post-en-lang").value, { method: "PUT", body: { fields } })); } catch (x) { $("post-en-state").textContent = x.message; } }
  });
  // Zaznaczenie w treści nie znika po kliknięciu przycisku.
  document.addEventListener("mousedown", (e) => { if (e.target.closest?.("#post-tools button, #post-ai-bar button")) e.preventDefault(); });
  document.addEventListener("input", (e) => {
    const t = e.target; if (t.id === "nr-q") { limit = 25; return draw(); } if (t.id === "post-x-text") return drawX(); if (!opened || !t.closest?.("#post-editor") || t.closest("#post-x-box, #post-en, #post-src-form, #post-link, .ed-gen, #post-focus-row") || t.type === "file") return;
    if (t.id === "post-title" && !$("post-slug").readOnly && !$("post-slug").dataset.touched) $("post-slug").value = slugify(t.value); if (t.id === "post-slug") { t.dataset.touched = "1"; t.value = t.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"); } changed();
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (t.id === "nr-cat" || t.id === "nr-disc" || t.id === "nr-sort") { limit = 25; return draw(); } if (t.dataset?.pick) { if (t.checked) picked.add(t.dataset.pick); else picked.delete(t.dataset.pick); return draw(); }
    if (t.id === "post-x") { drawState(); if (t.checked && !$("post-x-text").value.trim()) writeX(); return; }
    if (t.id === "post-focus") return void (shown && useOrTell(shown, Number(t.value) / 100)); if (t.id === "post-cover") return void pickCover(t.files?.[0]); if (t.id === "post-image") { pickImage(t.files?.[0]); t.value = ""; return; } if (t.id === "post-en-lang") return void translations(); if (["post-event", "post-cat", "post-topic"].includes(t.id)) changed();
  });
  const area = $("post-body");
  area.addEventListener("paste", (e) => { e.preventDefault(); const text = e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").trim(); cmd("insertHTML", text.split(/\n{2,}/).length > 1 ? text.split(/\n{2,}/).map((p) => "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>").join("") : esc(text).replace(/\n/g, "<br>")); });
  area.addEventListener("focus", () => { cmd("defaultParagraphSeparator", "p"); if (!area.firstElementChild) { area.innerHTML = "<p><br></p>"; } });
  area.addEventListener("drop", (e) => e.preventDefault());
  // Kliknięte zdjęcie: opis i usunięcie w pasku pod treścią.
  area.addEventListener("click", (e) => { const img = e.target.closest("img"), box = $("post-img-edit"); box.hidden = !img; if (img) { box.__img = img; $("post-img-alt").value = img.alt; $("post-img-alt").focus(); } });
  $("post-img-alt").addEventListener("input", (e) => { const img = $("post-img-edit").__img; if (img) { img.alt = e.target.value; changed(); } });
  $("post-img-off").addEventListener("click", () => { const img = $("post-img-edit").__img; (img?.closest("figure") || img)?.remove(); $("post-img-edit").hidden = true; changed(); });
  $("post-en").addEventListener("toggle", () => translations());
  document.addEventListener("keydown", (e) => { if (opened && (e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); if (draftNow()) autosave(); } });
  document.querySelector('[data-view="news"]')?.addEventListener("click", () => { if (!opened) load(); });
})();
