"use strict";
// Panel admina — Wpisy (22.12.2026): newsy jako wpisy blogowe. Szkic z AI („Generuj z AI”), redakcja,
// pola SEO, zdjęcie wyróżniające (tylko własne: kadrowane w przeglądarce do 1200×630, WebP), harmonogram publikacji.
// Uprawnienia sprawdza User API (/admin/news/posts*, /admin/ai/news-draft); ten plik nie zawiera danych ani sekretów.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const when = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"; };
  const STATUS = { draft: "szkic", scheduled: "zaplanowany", published: "opublikowany" };
  const PL = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
  const slugify = (s) => String(s || "").toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => PL[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  async function call(path, options = {}) {
    const session = await window.PredyktorAuth?.getSession?.();
    if (!session) throw Error("Zaloguj się ponownie.");
    const headers = { accept: "application/json", authorization: "Bearer " + session.access_token, ...(options.headers || {}) };
    if (options.body && !headers["content-type"]) headers["content-type"] = "application/json";
    const r = await fetch(API + path, { ...options, cache: "no-store", headers });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d?.error?.message || "Błąd API (" + r.status + ")");
    return d;
  }
  const say = (t, err = false) => { const el = $("post-message"); if (el) { el.textContent = t; el.style.color = err ? "#dc2626" : ""; } };
  let post = null;        // edytowany wpis (z serwera albo nowy)
  let sources = [];       // newsy z kolejki użyte do szkicu
  let candidates = [];    // mecze z oferty dopasowane do newsów
  let coverBlob = null;   // nowe zdjęcie do wysłania po zapisie

  // ---------------- Lista wpisów ----------------
  async function loadPosts() {
    const host = $("post-list"); if (!host) return;
    const h = $("page-title"); if (h) h.textContent = "Wpisy";
    try {
      const d = await call("/admin/news/posts?status=" + encodeURIComponent($("post-status")?.value || "all"));
      const items = d.posts || [];
      host.innerHTML = items.length ? '<table class="table"><thead><tr><th>Tytuł</th><th>Status</th><th>Publikacja</th><th></th></tr></thead><tbody>'
        + items.map((p) => '<tr><td>' + esc(p.title) + '<br><small class="review-meta">/news/' + esc(p.slug) + '</small></td><td>' + esc(STATUS[p.status] || p.status) + '</td><td>' + esc(p.publish_at ? when(p.publish_at) : "—") + '</td><td><button class="button secondary post-edit" type="button" data-id="' + esc(p.id) + '">Edytuj</button></td></tr>').join("")
        + '</tbody></table>' : '<p class="review-meta">Brak wpisów. Zacznij od newsa w zakładce Kolejka („Napisz wpis z AI”) albo od pustego wpisu.</p>';
    } catch (e) { host.innerHTML = '<p class="review-meta">' + esc(e.message) + '</p>'; }
  }

  // ---------------- Edytor ----------------
  // Bezpieczne pisanie (25.12.2026, etap 1A): szkic zapisuje się sam na serwerze, a zmiany we wpisie zaplanowanym lub widocznym na stronie tylko w tej przeglądarce, do kliknięcia przycisku.
  let clean = "", run = 0, timer = null, chain = Promise.resolve();
  const live = (p = post) => p?.status === "published" || (p?.status === "scheduled" && Date.parse(p.publish_at) <= Date.now());
  const snap = () => { const { source_items, ai_model, ...form } = readForm(); return JSON.stringify(form); };
  const dirty = () => !$("post-editor")?.hidden && (snap() !== clean || !!coverBlob);
  const keepKey = (id = post?.id) => "owltips-post:" + (id || "new");
  const keep = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, drop(k) { try { localStorage.removeItem(k); } catch {} } };
  const clock = (t = Date.now()) => new Date(t).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
  const localInput = (iso) => { const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const state = (t) => { $("post-state").textContent = t; };
  function drawState() {
    const on = live(), wait = !on && post?.status === "scheduled", b = $("post-badge"), date = !!$("post-when").value;
    b.dataset.state = on ? "live" : wait ? "wait" : "draft"; b.textContent = on ? "Na stronie od " + when(post.publish_at || post.published_at) : wait ? "Zaplanowany na " + when(post.publish_at) : "Szkic, nie widać go na stronie";
    $("post-when-row").hidden = on; $("post-when-row").firstElementChild.textContent = wait ? "Termin publikacji" : "Termin publikacji (puste = od razu)";
    $("post-save").hidden = on; $("post-save").textContent = wait ? "Opublikuj teraz" : "Zapisz szkic";
    $("post-publish").textContent = on ? "Zapisz zmiany na stronie" : wait ? "Zapisz zmiany i termin" : date ? "Zaplanuj" : "Opublikuj teraz";
    $("post-unpublish").hidden = !(on || wait); $("post-unpublish").textContent = on ? "Zdejmij ze strony" : "Cofnij do szkicu";
    $("post-open").hidden = !on; if (post?.slug) $("post-open").href = "/news/" + post.slug;
    // Adres raz pokazanego wpisu się nie zmienia: prowadzą do niego linki i wyszukiwarki.
    $("post-slug").readOnly = on || Date.parse(post?.published_at) <= Date.now();
  }
  function changed() {
    preview(); drawState(); clearTimeout(timer); if (!dirty()) return; $("post-restore").hidden = true;
    keep.set(keepKey(), { t: Date.now(), form: JSON.parse(snap()) });
    const auto = !["published", "scheduled"].includes(post?.status);
    state(auto ? "Zapisuję…" : live() ? "Zmiany niezapisane. Na stronie jest poprzednia wersja." : "Zmiany niezapisane."); if (auto) timer = setTimeout(autosave, 2500);
  }
  async function autosave() {
    clearTimeout(timer); if (!dirty() || ["published", "scheduled"].includes(post?.status)) return;
    if ($("post-title").value.trim().length < 5) { state("Szkic zapisze się, gdy wpiszesz tytuł."); return; }
    try { const fresh = !post?.id; if (await save()) { state("Szkic zapisany o " + clock() + "."); if (fresh) loadPosts(); } }
    catch (e) { state("Szkic zapisany tylko w tej przeglądarce. " + e.message); }
  }
  // Przed otwarciem innego wpisu: szkic dopisuje się na serwerze, reszta czeka w przeglądarce.
  const leave = () => (clearTimeout(timer), autosave());
  function offer() {
    const k = keep.get(keepKey()), box = $("post-restore"); box.hidden = true; if (!k?.form) return;
    if (JSON.stringify(k.form) === clean || k.t <= Date.parse(post?.updated_at || 0)) { keep.drop(keepKey()); return; }
    box.hidden = false; box.firstElementChild.textContent = "W tej przeglądarce są niezapisane zmiany z " + when(new Date(k.t).toISOString()) + ".";
  }
  function restore(yes) {
    const f = keep.get(keepKey())?.form; $("post-restore").hidden = true; if (!yes || !f) { keep.drop(keepKey()); return; }
    for (const [id, v] of [["post-title", f.title], ["post-slug", f.slug], ["post-lead", f.lead], ["post-body", f.body_md], ["post-seo", f.seo_title], ["post-meta", f.meta_description], ["post-tags", (f.tags || []).join(", ")], ["post-alt", f.cover_alt]]) if (!(id === "post-slug" && $(id).readOnly)) $(id).value = v || "";
    changed();
  }
  window.addEventListener("beforeunload", (e) => { if (dirty()) e.preventDefault(); });
  function counter(id, max) { const el = $(id), c = $(id + "-count"); if (el && c) { const n = el.value.length; c.textContent = n + "/" + max; c.dataset.over = String(n > max); } }
  function preview() {
    const t = $("post-seo").value || $("post-title").value, d = $("post-meta").value || $("post-lead").value, s = $("post-slug").value || slugify($("post-title").value);
    $("post-serp").innerHTML = '<span class="serp-url">owltips.app › news › ' + esc(s) + '</span><span class="serp-title">' + esc(t || "Tytuł wpisu") + '</span><span class="serp-desc">' + esc(d || "Opis meta pojawi się w wynikach Google.") + '</span>';
    counter("post-seo", 60); counter("post-meta", 155); counter("post-title", 70);
  }
  function fill(p, extra = {}) {
    post = p || null; run++; clearTimeout(timer);
    $("post-editor").hidden = false;
    $("post-title").value = p?.title || ""; $("post-slug").value = p?.slug || ""; $("post-lead").value = p?.lead || "";
    $("post-body").value = p?.body_md || ""; $("post-seo").value = p?.seo_title || ""; $("post-meta").value = p?.meta_description || "";
    $("post-tags").value = (p?.tags || []).join(", "); $("post-alt").value = p?.cover_alt || "";
    $("post-alts").innerHTML = (extra.alt_titles || []).map((t) => '<button type="button" class="pill post-alt-title">' + esc(t) + '</button>').join("");
    const evs = candidates.length ? candidates : p?.event_id ? [{ event_id: p.event_id, label: p.match_label || p.event_id }] : [];
    $("post-event").innerHTML = '<option value="">Bez powiązania z meczem</option>' + evs.map((c) => '<option value="' + esc(c.event_id) + '"' + (c.event_id === p?.event_id ? " selected" : "") + ">" + esc(c.label) + "</option>").join("");
    $("post-sources").innerHTML = (p?.source_items || sources).map((s) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.source) + ": " + esc(s.title) + "</a></li>").join("") || "<li>Brak — dodaj wpis z kolejki newsów, aby podać źródło.</li>";
    coverBlob = null;
    const img = $("post-cover-preview");
    if (p?.cover_key) { img.src = API + "/news/cover/" + p.cover_key.split("/").pop(); img.hidden = false; } else { img.removeAttribute("src"); img.hidden = true; }
    $("post-when").value = p?.status === "scheduled" && !live(p) ? localInput(p.publish_at) : ""; $("post-cover").value = "";
    $("post-slug").dataset.touched = p?.slug && p.slug !== slugify(p.title) ? "1" : "";
    clean = snap(); drawState(); state(p?.id ? "" : "Szkic zapisze się sam."); offer();
    $("post-ai").hidden = !(p?.source_items?.length || sources.length);
    preview(); loadEnglish();
    $("post-editor").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  // Tłumaczenia (24.12.2026): powstają same po publikacji; poprawka obowiązuje do następnej zmiany polskiego tekstu.
  const EN_FIELDS = { title: "Tytuł", lead: "Lead", body_md: "Treść", seo_title: "Tytuł SEO", meta_description: "Opis meta", cover_alt: "Tekst alternatywny zdjęcia" };
  async function loadEnglish(r = null) {
    const id = post?.id, state = $("post-en-state"); $("post-en").hidden = !(id && ["published", "scheduled"].includes(post.status)); if ($("post-en").hidden) return;
    try {
      const d = r || await call("/admin/news/posts/" + id + "/translation?lang=" + $("post-en-lang").value); if (post?.id !== id || d.lang !== $("post-en-lang").value) return;
      state.textContent = !d.fields ? "Tłumaczenia jeszcze nie ma. Powstaje zwykle w ciągu minuty od publikacji; do tego czasu czytelnik widzi polski tekst. Możesz też wpisać je ręcznie." : d.edited ? "Poprawione ręcznie." : "Przetłumaczone automatycznie, liczby i nazwiska sprawdzone.";
      $("post-en-fields").innerHTML = d.keys.map((k) => '<label>' + esc(EN_FIELDS[k] || k) + '<textarea data-en="' + esc(k) + '" rows="' + (k === "body_md" ? 12 : 2) + '">' + esc(d.fields?.[k] || "") + '</textarea></label>').join("");
    } catch (e) { state.textContent = e.message; }
  }
  function readForm() {
    const ev = $("post-event");
    return {
      title: $("post-title").value, slug: $("post-slug").value || slugify($("post-title").value), lead: $("post-lead").value, body_md: $("post-body").value,
      seo_title: $("post-seo").value, meta_description: $("post-meta").value, tags: $("post-tags").value.split(",").map((t) => t.trim()).filter(Boolean),
      cover_alt: $("post-alt").value, event_id: ev.value || null, match_label: ev.value ? ev.selectedOptions[0]?.textContent : null,
      source_items: post?.source_items?.length ? post.source_items : sources, ai_model: post?.ai_model || null,
    };
  }
  // Zapisy idą po kolei. Zwraca false, gdy w tym czasie otwarto inny wpis.
  function save() {
    const mine = run;
    return (chain = chain.catch(() => {}).then(async () => {
      if (mine !== run) return false;
      const body = readForm(), sent = snap(), before = keepKey(), blob = coverBlob;
      let r = post?.id ? await call("/admin/news/posts/" + post.id, { method: "PUT", body: JSON.stringify(body) })
        : await call("/admin/news/posts", { method: "POST", body: JSON.stringify(body) });
      if (mine === run) post = r.post;
      if (blob) { r = await call("/admin/news/posts/" + r.post.id + "/cover", { method: "POST", body: blob, headers: { "content-type": "image/webp" } }); if (mine === run) { post = r.post; if (coverBlob === blob) coverBlob = null; } }
      if (mine !== run) return false;
      clean = sent; keep.drop(before); if (dirty()) keep.set(keepKey(), { t: Date.now(), form: JSON.parse(snap()) }); drawState(); return true;
    }));
  }
  async function aiDraft(ids) {
    $("post-editor").hidden = false; say("Generuję szkic wpisu…");
    const btn = $("post-ai"); if (btn) btn.disabled = true;
    try {
      const r = await call("/admin/ai/news-draft", { method: "POST", body: JSON.stringify({ item_ids: ids }) });
      sources = r.source_items || []; candidates = r.candidates || [];
      const d = r.draft || {};
      fill({ ...(post || {}), title: d.title, slug: post?.slug || d.slug || slugify(d.title), lead: d.lead, body_md: d.body_md, seo_title: d.seo_title, meta_description: d.meta_description, tags: d.tags, source_items: sources, ai_model: r.model, event_id: post?.event_id || candidates[0]?.event_id || null }, { alt_titles: d.alt_titles });
      clean = ""; changed(); // szkic z AI jest jeszcze niezapisany
      say((r.model || "AI") + " · " + ((r.ms || 0) / 1000).toFixed(1).replace(".", ",") + " s" + (r.players?.length ? " · nazwiska z bazy: " + r.players.join(", ") : "") + (r.warnings?.length ? " · Do sprawdzenia: " + r.warnings.join(" · ") : " · kontrola OK"), !!r.warnings?.length);
    } catch (e) { say(e.message, true); }
    finally { if (btn) btn.disabled = false; }
  }
  // Zdjęcie: kadr środka do 1200×630 (proporcja kart w social media), WebP ~85%.
  async function pickCover(file) {
    if (!file || !/^image\//.test(file.type)) return;
    const bmp = await createImageBitmap(file);
    const W = 1200, H = 630, r = Math.max(W / bmp.width, H / bmp.height);
    const sw = W / r, sh = H / r, sx = (bmp.width - sw) / 2, sy = (bmp.height - sh) / 2;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    c.getContext("2d").drawImage(bmp, sx, sy, sw, sh, 0, 0, W, H);
    coverBlob = await new Promise((res) => c.toBlob(res, "image/webp", 0.85));
    if (!coverBlob || coverBlob.type !== "image/webp") { coverBlob = null; say("Ta przeglądarka nie zapisuje WebP — użyj Chrome, Edge lub Firefox.", true); return; }
    const img = $("post-cover-preview"); img.src = URL.createObjectURL(coverBlob); img.hidden = false;
    say("Zdjęcie przycięte do 1200×630 (" + Math.round(coverBlob.size / 1024) + " KB). Zapisze się razem z wpisem." + (bmp.width < 1200 ? " Uwaga: oryginał węższy niż 1200 px — może być nieostry." : "")); changed();
  }

  document.addEventListener("click", async (e) => {
    const t = e.target;
    const fromQueue = t.closest(".news-ai-post");
    if (fromQueue || t.closest("#news-ai-selected")) {
      const ids = fromQueue ? [fromQueue.closest("[data-news-id]").dataset.newsId] : [...document.querySelectorAll(".news-pick:checked")].map((x) => x.closest("[data-news-id]").dataset.newsId);
      if (!ids.length) return;
      await leave(); fill(null); sources = []; candidates = [];
      document.querySelector('[data-admin-view="news-posts"]')?.click();
      setTimeout(() => aiDraft(ids), 50);
      return;
    }
    if (t.closest("#post-new")) { await leave(); sources = []; candidates = []; fill(null); say(""); return; }
    const back = t.closest("[data-restore]"); if (back) { restore(back.dataset.restore === "1"); return; }
    const ed = t.closest(".post-edit");
    if (ed) { try { await leave(); const r = await call("/admin/news/posts/" + ed.dataset.id); sources = []; candidates = []; fill(r.post); say(""); } catch (err) { say(err.message, true); } return; }
    const alt = t.closest(".post-alt-title"); if (alt) { $("post-title").value = alt.textContent; changed(); return; }
    if (t.closest("#post-ai")) { const ids = (post?.source_items?.length ? post.source_items : sources).map((s) => s.id).filter(Boolean); if (ids.length) aiDraft(ids); return; }
    if (t.closest("#post-en-reload")) { loadEnglish(); return; }
    if (t.closest("#post-en-save")) {
      const fields = Object.fromEntries([...document.querySelectorAll("#post-en-fields [data-en]")].map((x) => [x.dataset.en, x.value.trim()]));
      if (Object.values(fields).some((v) => !v)) { $("post-en-state").textContent = "Uzupełnij wszystkie pola."; return; }
      try { await loadEnglish(await call("/admin/news/posts/" + post.id + "/translation?lang=" + $("post-en-lang").value, { method: "PUT", body: JSON.stringify({ fields }) })); } catch (err) { $("post-en-state").textContent = err.message; }
      return;
    }
    const b = t.closest("#post-save, #post-publish, #post-unpublish");
    if (!b) return;
    b.disabled = true; clearTimeout(timer);
    try {
      const on = live(), wait = !on && post?.status === "scheduled";
      if (b.id === "post-unpublish") { if (dirty()) await save(); const r = await call("/admin/news/posts/" + post.id + "/unpublish", { method: "POST", body: "{}" }); fill(r.post); say(on ? "Wpis zdjęty ze strony. Został jako szkic." : "Wpis nie jest już zaplanowany. Został jako szkic."); }
      else {
        const v = $("post-when").value; if (!(await save())) return;
        if (on) { fill(post); say("Zmiany są na stronie. Data publikacji została ta sama."); }
        else if (b.id === "post-save" && !wait) { state("Szkic zapisany o " + clock() + "."); say(""); }
        else {
          const at = b.id === "post-save" || !v ? "now" : new Date(v).toISOString();
          const r = await call("/admin/news/posts/" + post.id + "/publish", { method: "POST", body: JSON.stringify({ publish_at: at }) });
          fill(r.post); say(live() ? "Opublikowano" + (r.alert?.sent != null ? " — alert wysłany do " + r.alert.sent + " odbiorców." : ".") : "Zaplanowano na " + when(r.post.publish_at) + ".");
        }
      }
      loadPosts();
    } catch (err) { say(err.message, true); }
    finally { b.disabled = false; }
  });
  document.addEventListener("input", (e) => {
    if (!e.target.closest?.("#post-editor")) return;
    if (e.target.closest("#post-en")) return;
    if (e.target.id === "post-title" && !$("post-slug").readOnly && !$("post-slug").dataset.touched) $("post-slug").value = slugify(e.target.value);
    if (e.target.id === "post-slug") e.target.dataset.touched = "1";
    changed();
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "post-cover") pickCover(e.target.files?.[0]);
    if (e.target.id === "post-status") loadPosts();
    if (e.target.id === "post-en-lang") loadEnglish();
    if (e.target.id === "post-event" || e.target.id === "post-when") changed();
  });
  document.querySelector('[data-view="news-posts"]')?.addEventListener("click", loadPosts);
})();
