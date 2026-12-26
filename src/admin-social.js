"use strict";
// Redakcja → Social media (24.12.2026; cztery platformy od 25.12.2026, etap 1E): z jednego materiału teksty na X, Facebooka i scenariusze na TikToka i YouTube. Nic nie wysyła się samo; na Facebooku post wychodzi po kliknięciu i potwierdzeniu.
(() => {
  const { call, esc, $, when, say, SPORT, error, loading } = window.OwlAdmin;
  const KIND = { news: "News", tip: "Nowy typ", result: "Wynik typu", drop: "Spadek kursu" }, PLAT = { x: "X", facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube" }, HINT = { facebook: "post z linkiem", tiktok: "scenariusz, 25 sekund, i opis", youtube: "Short: tytuł, opis, scenariusz" };
  const OPEN = { facebook: "https://www.facebook.com/people/Owltips/61598030734505/", youtube: "https://www.youtube.com/@owltips", tiktok: "https://www.tiktok.com/@owltips3" }, FB_ERR = { already_posted: "Ten post jest już opublikowany. Odśwież listę.", facebook_not_configured: "Facebook nie jest jeszcze połączony.", facebook_token_expired: "Połączenie z Facebookiem wygasło. Administrator musi wpisać nowy klucz.",
    facebook_no_permission: "Facebook odmówił: klucz nie ma zgody na publikowanie na stronie.", facebook_duplicate: "Facebook odrzucił post, bo taki sam był przed chwilą. Zmień tekst.", facebook_limit: "Facebook chwilowo ogranicza publikowanie. Spróbuj później.", facebook_unknown: "Nie wiadomo, czy post wyszedł. Zajrzyj na Facebooka, zanim spróbujesz ponownie.", facebook_failed: "Facebook nie przyjął posta. Spróbuj ponownie albo skopiuj tekst." };
  let items = [], history = [], limit = 280, ai = false, fb = false, sel = null, failed = null, loaded = false, writing = false; const timers = new Map(), msg = (t, e) => say($("social-message"), t, e);
  // Tak liczy X: emoji i strzałki za 2, link za 23.
  const xLength = (text) => { let n = 0; for (const ch of text.replace(/https?:\/\/\S+/g, "x".repeat(23)).normalize("NFC")) { const c = ch.codePointAt(0); n += c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2; } return n; };
  // Zapisy idą po kolei: serwer trzyma wszystko w jednym pliku, więc dwa naraz mogłyby się nadpisać.
  let chain = Promise.resolve(); const patch = (body) => (chain = chain.catch(() => {}).then(() => call("/admin/social", { method: "PATCH", body })));
  const drop = (id) => { clearTimeout(timers.get(id)?.id); timers.delete(id); }, flush = () => { for (const [id, t] of [...timers]) { drop(id); t.save(); } return chain.catch(() => {}); };
  const shown = () => items.filter((i) => !$("social-kind").value || i.kind === $("social-kind").value), current = () => items.find((i) => i.key === sel), ready = (i) => Object.values(i.posts).filter((p) => p.status === "posted").length;
  function draw() {
    const list = shown(), n = $("social-count"); if (n && !failed) n.textContent = String(items.length); if (!list.some((i) => i.key === sel)) sel = list[0]?.key ?? null;
    if (failed && !items.length) { $("social-list").innerHTML = ""; $("social-item").innerHTML = error(failed, "social"); return; }
    $("social-list").innerHTML = list.map((i) => '<button type="button" data-key="' + esc(i.key) + '" aria-pressed="' + (i.key === sel) + '"><small>' + esc([KIND[i.kind], SPORT[i.sport]].filter(Boolean).join(", ")) + "</small><b>" + esc(i.title) + "</b><small>opublikowane: " + ready(i) + " z 4" + (i.start_at ? ", mecz " + esc(when(i.start_at)) : "") + "</small></button>").join("");
    drawItem(); $("social-history").innerHTML = history.length ? '<ul class="so-history">' + history.map((h) => "<li><span><b>" + esc(h.title) + "</b><small>" + esc(KIND[h.kind] || h.kind) + ", " + (h.status === "posted" ? "opublikowane na " + PLAT[h.platform || "x"] : "odrzucone") + ", " + esc(when(h.at)) + '</small></span><button class="ed-link" type="button" data-undo="' + esc(h.key) + '" data-p="' + esc(h.platform || "") + '">Przywróć</button></li>').join("") + "</ul>" : '<p class="ed-dim">Nie ma jeszcze żadnych decyzji.</p>';
  }
  function drawItem() {
    const i = current(), host = $("social-item"); if (!i) { host.innerHTML = '<div class="empty-state">' + (items.length ? "Brak materiałów tego rodzaju." : "Kolejka jest pusta. Materiały pojawią się po publikacji newsa lub typu, po rozliczeniu typu albo po spadku kursu.") + "</div>"; return; }
    host.innerHTML = '<div class="ed-row so-head"><h2>' + esc(i.title) + "</h2>" + (ai ? '<button class="button secondary" type="button" id="social-all"' + (writing ? " disabled" : "") + ">Napisz wszystkie z AI</button>" : "") + '<button class="button secondary" type="button" id="social-reject">Odrzuć materiał</button></div><div class="so-cards">' + Object.keys(PLAT).map((p) => { const q = i.posts[p], done = q.status === "posted";
      return '<section class="ed-box so-card" data-p="' + p + '" data-done="' + done + '"><div class="ed-row"><h3>' + PLAT[p] + '</h3><span class="ed-note so-count" role="status">' + (HINT[p] || "") + "</span></div>" + '<textarea lang="en" spellcheck="true" rows="' + (p === "x" || p === "facebook" ? 9 : 11) + '" aria-label="' + PLAT[p] + ": " + esc(i.title) + '"' + (done ? " readonly" : "") + ">" + esc(q.text) + "</textarea>"
        + '<div class="ed-row">' + (done ? '<span class="ed-state" data-state="live">Opublikowane</span><button class="ed-link" type="button" data-undo="' + esc(i.key) + '" data-p="' + p + '">Cofnij</button>' : (p === "x" ? '<a class="button primary so-open" target="_blank" rel="noopener">Otwórz na X</a>' : p === "facebook" && fb ? '<button class="button primary" type="button" data-so="publish">Opublikuj na Facebooku</button><button class="button secondary" type="button" data-so="copy">Kopiuj</button>' : '<button class="button primary" type="button" data-so="copy">Kopiuj</button>' + (OPEN[p] ? '<a class="button secondary" href="' + OPEN[p] + '" target="_blank" rel="noopener">Otwórz ' + PLAT[p] + '</a>' : "")) + (q.variants.length > 1 ? '<button class="button secondary" type="button" data-so="next">Inna wersja</button>' : "") + (ai ? '<button class="button secondary" type="button" data-so="ai">AI</button>' : "") + '<button class="button secondary" type="button" data-so="done">Opublikowane</button>') + "</div></section>"; }).join("") + '</div><p class="ed-dim">Opublikuj post sam, potem kliknij „Opublikowane”. <span class="ed-ai-use"></span></p>'; count();
  }
  function count() { const c = document.querySelector('#social-item [data-p="x"]'); if (!c) return; const text = c.querySelector("textarea").value.trim(), n = xLength(text); say(c.querySelector(".so-count"), n + " z " + limit + (n > limit ? " znaków, skróć o " + (n - limit) : " znaków"), n > limit); const a = c.querySelector(".so-open"); if (a) a.href = "https://x.com/intent/post?text=" + encodeURIComponent(text); }
  async function load() {
    if (!$("social-list")) return; if (!loaded) $("social-item").innerHTML = loading;
    try { await flush(); const d = await call("/admin/social"); items = d.items; history = d.history; limit = d.limit; ai = d.ai; fb = !!d.facebook; failed = null; msg([d.drops_ok ? "" : "Nie udało się wczytać spadków kursów.", d.news_waiting ? "Newsy bez angielskiego tłumaczenia: " + d.news_waiting + ". Pojawią się, gdy tłumaczenie będzie gotowe." : ""].filter(Boolean).join(" "), !d.drops_ok); }
    catch (e) { failed = e.message; if (items.length) msg(e.message, true); } loaded = true; draw();
  }
  function keep(i, p, text, wait = 900) { const id = i.key + "#" + p; i.posts[p].text = text; drop(id); if (!text) return; const save = () => patch({ key: i.key, platform: p, text }).catch((e) => msg(e.message, true)); timers.set(id, { save, id: setTimeout(() => { timers.delete(id); save(); }, wait) }); }
  const put = (i, p, text) => { keep(i, p, text, 0); if (i.key === sel) { const t = document.querySelector('#social-item [data-p="' + p + '"] textarea'); if (t) t.value = text; count(); } };
  async function write(i, p) { const d = await call("/admin/social/ai", { body: { key: i.key, platform: p } }); put(i, p, d.text); }
  document.addEventListener("input", (e) => { const c = e.target.closest?.("#social-item [data-p]"), i = current(); if (c && i) { keep(i, c.dataset.p, e.target.value.trim()); count(); } });
  document.addEventListener("change", (e) => { if (e.target.id === "social-kind") draw(); });
  document.addEventListener("click", async (e) => {
    const t = e.target; if (!t.closest?.("#view-social")) return; if (t.closest(".so-open")) return void msg("Po publikacji na X kliknij „Opublikowane”.");
    const b = t.closest("button"); if (!b) return; const i = current(), p = b.closest("[data-p]")?.dataset.p, d = b.dataset;
    if (b.id === "social-refresh" || d.retry) return void load(); if (d.key) { sel = d.key; draw(); if (innerWidth < 861) $("social-item").scrollIntoView({ block: "start" }); return; }
    b.disabled = true;
    try {
      if (d.undo) { await flush(); await patch({ key: d.undo, ...(d.p ? { platform: d.p } : {}), status: "pending" }); await load(); msg("Przywrócono. Jeśli mecz już się zaczął, materiał nie wróci na listę."); }
      else if (b.id === "social-reject") { for (const id of [...timers.keys()]) if (id.startsWith(i.key + "#")) drop(id); await patch({ key: i.key, status: "rejected" }); await load(); msg("Materiał odrzucony."); }
      else if (b.id === "social-all") {
        writing = true; const bad = []; for (const x of Object.keys(PLAT).filter((k) => i.posts[k].status !== "posted")) { msg("AI pisze: " + PLAT[x] + "…"); try { await write(i, x); } catch (err) { bad.push(PLAT[x]); if (err.code === "daily_limit") { msg(err.message, true); writing = false; return; } } } writing = false;
        msg(bad.length ? "Bez zmian zostały: " + bad.join(", ") + ". Tekst AI nie przeszedł kontroli. Resztę przeczytaj przed publikacją." : "Gotowe. Przeczytaj teksty przed publikacją.", bad.length);
      }
      else if (d.so === "next") { const q = i.posts[p]; q.step = ((q.step ?? Math.max(0, q.variants.indexOf(q.text))) + 1) % q.variants.length; put(i, p, q.variants[q.step]); }
      else if (d.so === "ai") { msg("AI pisze…"); await write(i, p); msg("Gotowe. Przeczytaj tekst przed publikacją."); }
      else if (d.so === "publish") {
        // Post jest od razu publiczny, dlatego drugie kliknięcie potwierdza.
        if (!d.sure) { d.sure = "1"; b.textContent = "Na pewno? Kliknij jeszcze raz"; setTimeout(() => { if (b.isConnected) { delete d.sure; b.textContent = "Opublikuj na Facebooku"; } }, 5000); return; }
        const text = i.posts[p].text.trim(); if (!text) return void msg("Wpisz tekst posta.", true); drop(i.key + "#" + p); await flush(); msg("Publikuję na Facebooku…");
        const r = await call("/admin/social/publish", { body: { key: i.key, platform: p, text } }); await load(); $("social-message").innerHTML = 'Opublikowane na Facebooku. <a href="' + esc(r.url) + '" target="_blank" rel="noopener">Zobacz post</a>';
      }
      else if (d.so === "copy") { await navigator.clipboard.writeText(i.posts[p].text); msg("Skopiowano. Wklej tekst na " + PLAT[p] + "."); }
      else if (d.so === "done") { drop(i.key + "#" + p); await patch({ key: i.key, platform: p, status: "posted", ...(i.posts[p].text ? { text: i.posts[p].text } : {}) }); await load(); msg("Oznaczono jako opublikowane na " + PLAT[p] + "."); }
    } catch (err) { msg(err.name === "NotAllowedError" ? "Przeglądarka nie pozwoliła skopiować. Zaznacz tekst i skopiuj go ręcznie." : FB_ERR[err.code] || err.message, true); } finally { b.disabled = false; }
  });
  document.querySelector('[data-view="social"]')?.addEventListener("click", load);
  load();
})();
