"use strict";
// Panel admina — Informacje prasowe: kolejka, publikacja z własnym streszczeniem, odrzucenie.
// Uprawnienia sprawdza User API (/admin/news*), ten plik nie zawiera danych ani sekretów.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TYPES = { injury: "Kontuzja", withdrawal: "Wycofanie", walkover: "Walkower", schedule: "Zmiana terminu lub miejsca", coach: "Zmiana trenera", organizer: "Komunikat organizatora", suspension: "Zawieszenie", transfer: "Transfer", other: "Inne" };
  const SPORTS = { tennis: "Tenis", football: "Piłka nożna", nba: "NBA", nhl: "NHL" };
  const when = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"; };
  async function call(path, options = {}) {
    const session = await window.PredyktorAuth?.getSession?.();
    if (!session) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { ...options, cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + session.access_token, ...(options.body ? { "content-type": "application/json" } : {}) } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d?.error?.code === "summary_length" ? "summary_length" : (d?.error?.message || d?.message || "Błąd API (" + r.status + ")"));
    return d;
  }
  const msg = (t, err = false) => { const el = $("news-admin-message"); if (el) { el.textContent = t; el.style.color = err ? "#fda4af" : ""; } };
  function card(n) {
    const pending = n.status === "pending";
    const cands = Array.isArray(n.candidates) ? n.candidates : [];
    const typeSel = '<select class="select news-type">' + Object.entries(TYPES).map(([k, v]) => '<option value="' + k + '"' + ((n.type || n.suggested_type) === k ? " selected" : "") + ">" + esc(v) + "</option>").join("") + "</select>";
    const matchSel = '<select class="select news-match"><option value="">Bez powiązania z meczem</option>' + cands.map((c, i) => '<option value="' + esc(c.event_id) + '"' + (i === 0 ? " selected" : "") + ">" + esc(c.label) + " · " + esc(when(c.event_start)) + "</option>").join("") + "</select>";
    return '<article class="review-card" data-news-id="' + esc(n.id) + '">'
      + '<div class="review-top"><div><div class="review-title">' + (pending ? '<input type="checkbox" class="news-pick" aria-label="Zaznacz do wpisu"> ' : "") + '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + esc(n.title) + "</a></div>"
      + '<div class="review-meta"><b>' + esc(SPORTS[n.sport] || "Tenis") + "</b> · " + esc(n.source) + " · "+ esc(when(n.published_at)) + " · sugerowany typ: " + esc(TYPES[n.suggested_type] || "Inne") + "</div></div></div>"
      + (n.description ? '<div class="review-meta">Opis ze źródła (tylko do wglądu, nie publikujemy): ' + esc(n.description) + "</div>" : "")
      + (pending
        ? '<div class="tip-admin-grid"><label>Typ wpisu' + typeSel + "</label><label>Mecz" + matchSel + "</label></div>"
          + '<label>Twoje streszczenie (10–400 znaków, własnymi słowami)<textarea class="news-summary-input" rows="3" maxlength="400" placeholder="Np. Moriya zgłosił uraz kostki po treningu; start w meczu z Sharipovem niepewny."></textarea></label>'
          + '<div class="review-actions"><button class="button secondary news-reject" type="button">Odrzuć</button><button class="button primary news-ai-post" type="button">Napisz wpis z AI</button><button class="button primary news-publish" type="button">Opublikuj i wyślij alert</button></div>'
        : '<div class="review-meta">' + (n.status === "published" ? "Opublikowano " + esc(when(n.reviewed_at)) + (n.match_label ? " · " + esc(n.match_label) : "") + " · " + esc(TYPES[n.type] || "") + "<br>" + esc(n.summary) : "Odrzucono") + "</div>")
      + "</article>";
  }
  async function load() {
    const host = $("news-admin-list"); if (!host) return;
    const status = $("news-status")?.value || "pending";
    try {
      const sport = $("news-sport")?.value || "";
      const d = await call("/admin/news?limit=100&status=" + encodeURIComponent(status) + (sport ? "&sport=" + sport : ""));
      const items = d.items || [], counts = d.counts || {}, total = Object.values(counts).reduce((a, b) => a + b, 0);
      for (const o of $("news-sport")?.options || []) o.textContent = (SPORTS[o.value] || "Wszystkie dyscypliny") + " (" + (o.value ? counts[o.value] || 0 : total) + ")";
      host.innerHTML = items.length ? items.map(card).join("") : '<p class="review-meta">Brak wpisów w tej kategorii.</p>';
      if (status === "pending") { const c = $("news-review-count"); if (c) c.textContent = String(total); }
      msg("");
    } catch (e) { msg(e.message, true); }
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest(".news-publish, .news-reject, #news-collect");
    if (!b) return;
    b.disabled = true;
    try {
      if (b.id === "news-collect") {
        msg("Pobieranie kanałów…");
        const r = await call("/admin/news/collect", { method: "POST" });
        await load();
        msg("Pobrano kanały: " + (r.feeds ?? 0) + ", nowe wpisy w kolejce: " + (r.new ?? 0) + (Array.isArray(r.errors) && r.errors.length ? ". Błędy: " + r.errors.join(", ") : "."));
        return;
      }
      const card = b.closest("[data-news-id]");
      const id = card.dataset.newsId;
      const publish = b.classList.contains("news-publish");
      const body = { decision: publish ? "publish" : "reject", type: card.querySelector(".news-type")?.value, event_id: card.querySelector(".news-match")?.value || null, summary: card.querySelector(".news-summary-input")?.value || "" };
      const r = await call("/admin/news/" + encodeURIComponent(id) + "/review", { method: "POST", body: JSON.stringify(body) });
      await load();
      msg(publish ? "Opublikowano." + (r.alert?.sent != null ? " Alert wysłany do " + r.alert.sent + " odbiorców." : "") : "Odrzucono.");
    } catch (err) { msg(err.message === "summary_length" ? "Streszczenie musi mieć 10–400 znaków." : err.message, true); }
    finally { b.disabled = false; }
  });
  document.addEventListener("change", (e) => { if (e.target.id === "news-status" || e.target.id === "news-sport") load(); });
  document.querySelector('[data-view="news"]')?.addEventListener("click", load);
  load();
})();
