"use strict";
// Panel admina — Social media (24.12.2026): gotowe posty na X z typów, wyników i spadków kursów. Publikuje właściciel ręcznie.
// Uprawnienia sprawdza User API (/admin/social*); ten plik nie zawiera danych ani sekretów.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KIND = { tip: "Nowy typ", result: "Wynik", drop: "Spadek kursu" }, SPORT = { tennis: "Tenis", football: "Piłka nożna", nba: "NBA", nhl: "NHL", cs2: "CS2" };
  const when = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"; };
  const ERR = { item_not_found: "Tego posta nie ma już w kolejce: mecz się zaczął albo dane się zmieniły. Odśwież listę.", daily_limit: "Dzienny limit AI jest wykorzystany.", ai_rejected: "AI napisało zdanie, które nie przeszło kontroli. Spróbuj jeszcze raz.", ai_failed: "AI nie odpowiedziało. Spróbuj jeszcze raz." };
  let items = [], history = [], limit = 280, ai = false;
  const timers = new Map();
  // Tak liczy X: emoji i strzałki za 2, link za 23.
  const xLength = (text) => { let n = 0; for (const ch of text.replace(/https?:\/\/\S+/g, "x".repeat(23)).normalize("NFC")) { const c = ch.codePointAt(0); n += c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2; } return n; };
  const xLink = (text) => "https://x.com/intent/post?text=" + encodeURIComponent(text);
  async function call(path, options = {}) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { ...options, cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token, ...(options.body ? { "content-type": "application/json" } : {}) } });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(ERR[d.error] || d.message || "Błąd API (" + r.status + ")"); return d;
  }
  // Zapisy idą po kolei: serwer trzyma wszystko w jednym pliku, więc dwa naraz mogłyby się nadpisać.
  let chain = Promise.resolve();
  const patch = (body) => (chain = chain.catch(() => {}).then(() => call("/admin/social", { method: "PATCH", body: JSON.stringify(body) })));
  const drop = (key) => { clearTimeout(timers.get(key)?.id); timers.delete(key); };
  const flush = () => { for (const [key, t] of [...timers]) { drop(key); t.save(); } return chain.catch(() => {}); };
  const say = (t, err = false) => { const el = $("social-message"); if (el) { el.textContent = t; el.style.color = err ? "#dc2626" : ""; } };
  function card(i) {
    return '<article class="review-card social-card" data-key="' + esc(i.key) + '"><div class="review-top"><div><div class="review-title">' + esc(i.title) + '</div><div class="review-meta">' + esc(SPORT[i.sport] || i.sport) + (i.start_at ? " · start " + esc(when(i.start_at)) : "") + '</div></div><span class="pill">' + esc(KIND[i.kind] || i.kind) + "</span></div>"
      + '<textarea class="social-text" rows="8" lang="en" spellcheck="true" aria-label="Treść posta: ' + esc(i.title) + '">' + esc(i.text) + "</textarea>"
      + '<div class="social-row"><span class="social-count" role="status"></span><span class="social-tools">' + (i.variants.length > 1 ? '<button class="button secondary social-next" type="button">Inna wersja</button>' : "") + (ai ? '<button class="button secondary social-ai" type="button">Dopisz początek z AI</button>' : "") + '<button class="button secondary social-copy" type="button">Kopiuj</button></span></div>'
      + '<div class="review-actions"><button class="button secondary social-reject" type="button">Odrzuć</button><button class="button secondary social-done" type="button">Opublikowane</button><a class="button primary social-open" target="_blank" rel="noopener">Otwórz na X</a></div></article>';
  }
  function count(el) {
    const text = el.querySelector(".social-text").value.trim(), n = xLength(text), c = el.querySelector(".social-count"), a = el.querySelector(".social-open");
    c.textContent = n + "/" + limit + (n > limit ? ", skróć o " + (n - limit) : ""); c.dataset.over = String(n > limit); a.href = xLink(text);
    const t = el.querySelector(".social-text"); if (t.scrollHeight > t.clientHeight) t.style.height = t.scrollHeight + 4 + "px";
  }
  function draw() {
    const kind = $("social-kind")?.value || "", list = items.filter((i) => !kind || i.kind === kind);
    $("social-list").innerHTML = list.length ? list.map(card).join("") : '<div class="empty-state">' + (items.length ? "Brak propozycji tego rodzaju." : "Kolejka jest pusta. Propozycje pojawią się po dodaniu typu, rozliczeniu typu albo po spadku kursu.") + "</div>";
    document.querySelectorAll("#social-list .social-card").forEach(count);
    $("social-history").innerHTML = history.length ? '<table class="table"><tbody>' + history.map((h) => "<tr><td>" + esc(h.title) + '<br><small class="review-meta">' + esc(KIND[h.kind] || h.kind) + "</small></td><td>" + (h.status === "posted" ? "opublikowany" : "odrzucony") + "<br><small class=\"review-meta\">" + esc(when(h.at)) + '</small></td><td><button class="button secondary social-restore" type="button" data-key="' + esc(h.key) + '">Przywróć</button></td></tr>').join("") + "</tbody></table>" : '<p class="review-meta">Tu pojawią się posty oznaczone jako opublikowane lub odrzucone.</p>';
    const n = $("social-count"); if (n) n.textContent = String(items.length);
  }
  async function load(show = true) {
    if (!$("social-list")) return;
    if (show) { const h = $("page-title"); if (h) h.textContent = "Social media"; }
    try { await flush(); const d = await call("/admin/social"); items = d.items; history = d.history; limit = d.limit; ai = d.ai; draw(); say(d.drops_ok ? "" : "Nie udało się wczytać spadków kursów. Widać tylko typy i wyniki.", !d.drops_ok); }
    catch (e) { say(e.message, true); }
  }
  function keep(el, wait = 900) {
    const key = el.dataset.key, text = el.querySelector(".social-text").value.trim(), item = items.find((i) => i.key === key); if (item) item.text = text;
    drop(key); if (!text) return;
    const save = () => patch({ key, text }).catch((e) => say(e.message, true));
    timers.set(key, { save, id: setTimeout(() => { timers.delete(key); save(); }, wait) });
  }
  const put = (el, text) => { el.querySelector(".social-text").value = text; count(el); keep(el, 0); };
  document.addEventListener("input", (e) => { const el = e.target.closest?.(".social-text")?.closest(".social-card"); if (el) { count(el); keep(el); } });
  document.addEventListener("change", (e) => { if (e.target.id === "social-kind") draw(); });
  document.addEventListener("click", async (e) => {
    if (e.target.closest('[data-view="social"]') || e.target.closest("#social-refresh")) return void load();
    const open = e.target.closest(".social-open"); if (open) { open.closest(".social-card").classList.add("is-opened"); say("Post otwarty na X. Po publikacji kliknij „Opublikowane”."); return; }
    const b = e.target.closest(".social-next, .social-ai, .social-copy, .social-reject, .social-done, .social-restore"); if (!b) return;
    const el = b.closest(".social-card"), key = el?.dataset.key || b.dataset.key, item = items.find((i) => i.key === key), text = el?.querySelector(".social-text").value.trim();
    b.disabled = true;
    try {
      if (b.matches(".social-next")) { item.step = ((item.step ?? Math.max(0, item.variants.indexOf(text))) + 1) % item.variants.length; put(el, item.variants[item.step]); }
      else if (b.matches(".social-ai")) { say("AI pisze…"); const d = await call("/admin/social/ai", { method: "POST", body: JSON.stringify({ key }) }); put(el, d.text); say("Gotowe. Przeczytaj pierwsze zdanie przed publikacją."); }
      else if (b.matches(".social-copy")) { await navigator.clipboard.writeText(text); say("Skopiowano."); }
      else {
        drop(key);
        await patch({ key, status: b.matches(".social-done") ? "posted" : b.matches(".social-reject") ? "rejected" : "pending", ...(text ? { text } : {}) });
        await load(); say(b.matches(".social-done") ? "Oznaczono jako opublikowane." : b.matches(".social-reject") ? "Odrzucono." : "Przywrócono. Jeśli mecz już się zaczął, propozycja nie wróci na listę.");
      }
    } catch (err) { say(err.message, true); }
    finally { b.disabled = false; }
  });
  load(false);
})();
