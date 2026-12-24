"use strict";
// Panel admina — silnik typów Market-First: propozycje (zatwierdź / odrzuć), ręczne „Dodaj typ”
// (wiele pozycji z jednego meczu), progi silnika, raport decyzji i wewnętrzna walidacja SHADOW.
// Uprawnienia sprawdza User API (/admin/picks*, /admin/tips*); ten plik nie zawiera danych ani sekretów.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const when = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"; };
  const pct = (v, d = 1) => (v === null || v === undefined || !Number.isFinite(Number(v))) ? "—" : (Number(v) * 100).toFixed(d) + "%";
  const pp = (v) => (v === null || v === undefined) ? "—" : (Number(v) >= 0 ? "+" : "") + Number(v).toFixed(1) + " pp";
  const odds = (v) => (v === null || v === undefined) ? "—" : Number(v).toFixed(2);
  const CAT = { PREMIUM: "PREMIUM", VALUE_CONFIRMED: "VALUE CONFIRMED", MARKET_DISAGREEMENT: "MARKET DISAGREEMENT", OBSERVATION: "OBSERVATION", MARKET_AGREEMENT: "MARKET AGREEMENT", NO_BET: "NO BET" };
  const STATUS = { pending: "do decyzji", approved: "zatwierdzona", rejected: "odrzucona", expired: "wygasła" };

  async function call(path, options = {}) {
    const session = await window.PredyktorAuth?.getSession?.();
    if (!session) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { ...options, cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + session.access_token, ...(options.body ? { "content-type": "application/json" } : {}) } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d?.error?.message || "Błąd API (" + r.status + ")");
    return d;
  }
  const say = (id, t, err = false) => { const el = $(id); if (el) { el.textContent = t; el.style.color = err ? "#fda4af" : ""; } };
  const title = (t) => { const h = $("page-title"); if (h) h.textContent = t; };
  const sideName = (row, key) => key === "player_a" ? row.player_a : key === "player_b" ? row.player_b : "—";

  // ---------------- Silnik AI (22.12.2026) ----------------
  // Szkic analizy z faktów typu; ostrzeżenia kontroli (liczby/nazwy spoza danych) pokazujemy przy polu — decyduje admin.
  function aiStatus(el, r) {
    if (!el) return;
    el.innerHTML = r.error ? '<span class="ai-err">' + esc(r.error) + "</span>"
      : esc((r.model || "AI") + (r.fallback ? " (zapasowy)" : "") + (r.ms ? " · " + (r.ms / 1000).toFixed(1).replace(".", ",") + " s" : ""))
        + (r.warnings?.length ? ' · <span class="ai-warn">Do sprawdzenia: ' + r.warnings.map(esc).join(" · ") + "</span>" : ' · <span class="ai-ok">kontrola OK</span>');
  }
  async function aiDraft(payload, textarea, statusEl, btn) {
    if (btn) btn.disabled = true;
    if (statusEl) statusEl.textContent = "Generuję…";
    try {
      const r = await call("/admin/ai/tip-analysis", { method: "POST", body: JSON.stringify(payload) });
      textarea.value = r.text || ""; aiStatus(statusEl, r);
    } catch (e) { aiStatus(statusEl, { error: e.message }); }
    finally { if (btn) btn.disabled = false; }
  }
  // Automatycznie: puste pola analizy w propozycjach „do decyzji” wypełniamy po kolei (bez równoległych wywołań).
  let aiQueue = Promise.resolve();
  function autoDraftProposals() {
    document.querySelectorAll("#pick-list [data-pick-id]").forEach((card) => {
      const ta = card.querySelector(".pick-analysis"); if (!ta || ta.value.trim()) return;
      aiQueue = aiQueue.then(() => document.body.contains(card) && !ta.value.trim() ? aiDraft({ proposal_id: card.dataset.pickId }, ta, card.querySelector(".ai-status"), card.querySelector(".pick-ai")) : null);
    });
  }
  async function loadAiSettings() {
    try {
      const d = await call("/admin/ai/settings");
      const sel = $("ai-model"); if (sel) sel.innerHTML = (d.models || []).map((m) => '<option value="' + esc(m.key) + '"' + (m.key === d.model ? " selected" : "") + ">" + esc(m.label) + "</option>").join("");
      const u = d.usage || {}; const el = $("ai-usage");
      if (el) el.textContent = "Dziś: " + Math.round(u.today || 0) + " z " + (u.cap || d.cap || 0) + " neuronów (darmowa pula Cloudflare, reset o 1:00 czasu polskiego).";
    } catch (e) { say("ai-message", e.message, true); }
  }

  // ---------------- Propozycje ----------------
  function proposalCard(p) {
    const d = p.decision || {}, c = d.chosen || {};
    const pending = p.status === "pending";
    const warn = (d.checks || []).filter((x) => !x.ok && !x.blocking);
    const premium = p.category === "PREMIUM";
    return '<article class="review-card pick-card" data-pick-id="' + esc(p.id) + '">'
      + '<div class="review-top"><div><div class="review-title">' + esc(sideName(p, p.selection_key)) + " wygra · " + esc(p.player_a) + " – " + esc(p.player_b) + "</div>"
      + '<div class="review-meta">' + esc(p.tournament_name || p.competition_label || "") + " · " + esc(when(p.scheduled_at)) + " · " + esc(d.segment || "") + "</div></div>"
      + '<div class="pick-badges"><span class="pill' + (premium ? " pick-premium" : "") + '">' + esc(CAT[p.category] || p.category) + "</span>"
      + (d.mode === "shadow" ? '<span class="pill warning">model niezwalidowany</span>' : "") + '<span class="pill">' + esc(STATUS[p.status] || p.status) + "</span></div></div>"
      + '<div class="pick-metrics">'
      + metric("Kurs", odds(c.best_odds), esc(c.best_provider || ""))
      + metric("EV", pct(c.ev), "ostrożne " + pct(c.ev_low))
      + metric("Model / rynek", pct(c.p_model) + " / " + pct(c.p_market), pp(c.deviation_pp))
      + metric("Bukmacherzy", String(d.market?.books ?? "—"), "mediana " + odds(c.market_median_odds))
      + metric("Min. kurs opłacalności", odds(p.min_odds_profitable), "poniżej — propozycja wygasa")
      + metric("Ruch 24 h", c.move_24h_pp === null || c.move_24h_pp === undefined ? "—" : pp(c.move_24h_pp), "konsensus dla tej strony")
      + "</div>"
      + '<div class="review-meta">' + (d.reasons || []).map(esc).join(" · ") + "</div>"
      + (warn.length ? '<div class="review-meta pick-warn">Do sprawdzenia: ' + warn.map((x) => esc(x.detail)).join(" · ") + "</div>" : "")
      + (c.hybrid ? '<div class="review-meta">Hybryda (eksperyment): ' + Object.entries(c.hybrid).map(([k, v]) => esc(k.replace("w", "w=0.")) + " " + pct(v)).join(" · ") + "</div>" : "")
      + (pending
        ? '<div class="tip-admin-grid"><label>Poziom dostępu<select class="select pick-tier"><option value="free"' + (premium ? "" : " selected") + '>Free</option><option value="premium"' + (premium ? " selected" : "") + '>PRO</option></select></label>'
          + '<label>Powód odrzucenia (wymagany przy odrzuceniu)<input class="pick-note" maxlength="500" placeholder="np. kontuzja, niepewny skład, kurs już nieosiągalny"></label></div>'
          + '<label>Analiza do typu<textarea class="pick-analysis" rows="5" maxlength="4000"></textarea></label>'
          + '<div class="ai-row"><button class="button secondary ai-gen pick-ai" type="button">Generuj ponownie</button><span class="ai-status" role="status"></span></div>'
          + '<div class="review-actions"><button class="button secondary pick-reject" type="button">Odrzuć</button><button class="button primary pick-approve" type="button">Zatwierdź i opublikuj</button></div>'
        : '<div class="review-meta">' + (p.status === "expired" ? "Wygasła: " + esc(p.expired_reason || "") : p.status === "rejected" ? "Odrzucona " + esc(when(p.reviewed_at)) + ": " + esc(p.review_note || "") : "Zatwierdzona " + esc(when(p.reviewed_at)) + (p.tip_id ? " · typ " + esc(p.tip_id.slice(0, 8)) : "")) + "</div>")
      + "</article>";
  }
  const metric = (label, value, sub) => '<div class="pick-metric"><span>' + esc(label) + "</span><b>" + value + "</b><small>" + sub + "</small></div>";

  // ---------------- Reguły spadków (24.12.2026) ----------------
  const SPORT = { tennis: "Tenis", football: "Piłka nożna", nba: "NBA", nhl: "NHL", cs2: "CS2" };
  let rules = [], tennisPending = 0;
  const count = () => { const c = $("pick-proposals-count"); if (c) c.textContent = String(tennisPending + rules.filter((r) => r.status === "pending").length); };
  function ruleCard(p) {
    const pending = p.status === "pending", dash = (v) => v == null ? "—" : String(v).replace(".", ",");
    const why = (p.evidence || []).map((e) => '<div class="rule-why"><b>' + esc(e.rule) + "</b> " + esc(e.text) + (e.signal ? "<small>Sygnał: " + esc(e.signal) + ", " + odds(e.open).replace(".", ",") + " → " + odds(e.current).replace(".", ",") + ", spadek " + dash(e.drop_pct) + "%</small>" : "")
      + '<ul class="rule-books">' + (e.books || []).map((b) => "<li>" + esc(BOOKS[b.provider] || b.provider) + " <span>" + odds(b.open).replace(".", ",") + " → " + odds(b.current).replace(".", ",") + "</span> <b>−" + dash(b.drop_pct) + "%</b></li>").join("") + "</ul>" + (e.note ? "<small>" + esc(e.note) + "</small>" : "") + "</div>").join("");
    const state = p.status === "expired" ? "Wygasła: " + (p.expired_reason || "") : p.status === "rejected" ? "Odrzucona " + when(p.reviewed_at) + (p.review_note ? ": " + p.review_note : "")
      : "Zatwierdzona " + when(p.reviewed_at) + (p.lapsed_at ? " · warunki przestały być spełnione, typ zdjęty z listy " + when(p.lapsed_at) : "");
    return '<article class="review-card rule-card" data-rule-id="' + esc(p.id) + '"><div class="review-top"><div><div class="review-title">' + esc(p.label) + '</div><div class="review-meta">' + esc(p.home) + " – " + esc(p.away) + "<br>" + esc(SPORT[p.sport] || p.sport) + (p.league && p.league !== SPORT[p.sport] ? " · " + esc(p.league) : "") + " · " + esc(when(p.start_at)) + "</div></div>"
      + '<div class="rule-odds"><b>' + odds(p.odds).replace(".", ",") + "</b><small>" + esc(BOOKS[p.odds_source] || p.odds_source) + "</small></div></div>" + why
      + (pending ? '<details class="rule-more"><summary>Analiza i poziom dostępu</summary><label>Poziom dostępu<select class="select rule-tier"><option value="free">Free</option><option value="premium">Premium</option></select></label><label>Analiza do typu<textarea class="rule-analysis" rows="4" maxlength="4000"></textarea></label><label>Powód odrzucenia (niewymagany)<input class="rule-note" maxlength="500"></label></details>'
        + '<div class="review-actions"><button class="button secondary rule-reject" type="button">Odrzuć</button><button class="button primary rule-approve" type="button">Zatwierdź i opublikuj</button></div>' : '<div class="review-meta">' + esc(state) + "</div>") + "</article>";
  }
  function drawRules() {
    const host = $("rule-list"); if (!host) return;
    const s = $("rule-sport")?.value || "", list = rules.filter((r) => !s || r.sport === s), pending = ($("pick-status")?.value || "pending") === "pending";
    $("rule-count").textContent = list.length ? "(" + list.length + ")" : "";
    host.innerHTML = list.length ? list.map(ruleCard).join("") : '<div class="empty-state">' + (pending ? "Brak propozycji. Kursy sprawdzamy co 2 godziny." : "Brak propozycji w tej kategorii.") + "</div>";
  }
  async function loadRules() {
    try { rules = (await call("/admin/rules?status=" + encodeURIComponent($("pick-status")?.value || "pending"))).proposals || []; drawRules(); if (($("pick-status")?.value || "pending") === "pending") count(); }
    catch (e) { $("rule-list").innerHTML = ""; say("rule-message", e.message, true); }
  }
  async function ruleAction(b) {
    const card = b.closest("[data-rule-id]"), id = card?.dataset.ruleId; card ? card.querySelectorAll(".review-actions button").forEach((x) => { x.disabled = true; }) : b.disabled = true;
    try {
      if (b.id === "rule-run") {
        say("rule-message", "Liczę…"); const r = await call("/admin/rules/run", { method: "POST" });
        say("rule-message", "Sprawdzone mecze: " + r.matches + ", propozycje: " + r.proposals + ", nowe: " + r.created + ", wygasłe: " + r.expired + "."); return loadRules();
      }
      if (b.classList.contains("rule-reject")) { await call("/admin/rules/" + id + "/reject", { method: "POST", body: JSON.stringify({ note: card.querySelector(".rule-note").value.trim() || null }) }); say("rule-message", "Propozycja odrzucona."); }
      else {
        const r = await call("/admin/rules/" + id + "/approve", { method: "POST", body: JSON.stringify({ access_tier: card.querySelector(".rule-tier").value, analysis_text: card.querySelector(".rule-analysis").value.trim() || null }) });
        say("rule-message", "Opublikowano: " + r.label + ", kurs " + odds(r.odds).replace(".", ",") + ".");
      }
      rules = rules.filter((x) => x.id !== id); drawRules(); count();
    } catch (e) { say("rule-message", e.message, true); card?.querySelectorAll(".review-actions button").forEach((x) => { x.disabled = false; }); }
    finally { if (!card) b.disabled = false; }
  }

  async function loadProposals() {
    title("Propozycje typów"); loadRules();
    const host = $("pick-list"); if (!host) return;
    const status = $("pick-status")?.value || "pending";
    host.innerHTML = '<div class="empty-state">Ładowanie…</div>';
    try {
      const d = await call("/admin/picks?status=" + encodeURIComponent(status));
      const items = d.proposals || [];
      host.innerHTML = items.length ? items.map(proposalCard).join("")
        : '<div class="empty-state">' + (status === "pending" ? "Brak propozycji. Silnik nie znalazł meczu z wartością — to normalne: brak wartości oznacza NO BET." : "Brak propozycji w tej kategorii.") + "</div>";
      if (status === "pending") { tennisPending = items.length; count(); autoDraftProposals(); }
      say("pick-message", d.mode === "shadow" ? "Tryb SHADOW: silnik nie jest jeszcze zwalidowany na historii kursów. Zatwierdzone typy dostają etykietę „model niezwalidowany” w danych publikacji." : "");
    } catch (e) { host.innerHTML = ""; say("pick-message", e.message, true); }
  }

  // ---------------- Dodaj typ ----------------
  let addEvent = null, addMarkets = [];
  const selLabel = (ev, m, s) => s.selection_key === "player_a" ? ev.player_a : s.selection_key === "player_b" ? ev.player_b
    : (s.selection_key === "over" ? "Powyżej " : "Poniżej ") + (m.line == null ? "" : String(Number(m.line)).replace(".", ",")) + (m.market_key.includes("SETS") ? " seta" : " gema");
  let searchTimer = null;
  // Piłka, NBA, NHL i CS2 (23.12.2026): cała lista meczów naraz, wyszukiwarka tylko ją zawęża. Kursy sprawdza i zapisuje serwer.
  const BOOKS = { sts: "STS", efortuna: "Fortuna", betclic: "Betclic", superbet: "Superbet", lvbet: "LV BET", betfan: "BETFAN" };
  const sport = () => $("add-tip-sport")?.value || "tennis";
  const plain = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  let sportMatches = [];
  function drawSportMatches() {
    const words = plain($("add-tip-search")?.value).split(/\s+/).filter(Boolean), sel = $("add-tip-event");
    const rows = sportMatches.map((m, i) => [m, i]).filter(([m]) => { const t = plain(m.home + " " + m.away + " " + m.league); return words.every((w) => t.includes(w)); });
    sel.innerHTML = '<option value="">' + (rows.length ? "Wybierz mecz (" + rows.length + ")" : sportMatches.length ? "Brak pasujących meczów" : "Brak nadchodzących meczów w bazie") + "</option>"
      + rows.map(([m, i]) => '<option value="' + i + '">' + esc(m.home) + " – " + esc(m.away) + " · " + esc(m.league) + " · " + esc(when(m.start_at)) + "</option>").join("");
    drawSportMarkets();
  }
  async function changeSport() {
    const s = sport(); addEvent = null; addMarkets = []; sportMatches = [];
    $("add-tip-markets").innerHTML = ""; $("add-tip-submit").disabled = true; $("add-tip-ai").disabled = true; $("add-tip-search").value = ""; say("add-tip-message", "");
    say("add-tip-engine", s === "tennis" ? "" : "Analizę wpisz sam: AI pisze na razie tylko o tenisie.");
    if (s === "tennis") { searchEvents(); return; }
    $("add-tip-event").innerHTML = '<option value="">Ładowanie meczów…</option>';
    try { const d = await call("/admin/tips/sport-matches?sport=" + s); if (sport() !== s) return; sportMatches = d.matches || []; drawSportMatches(); }
    catch (e) { $("add-tip-event").innerHTML = '<option value="">Nie udało się pobrać meczów</option>'; say("add-tip-message", e.message, true); }
  }
  function drawSportMarkets() {
    const chosen = $("add-tip-event").value, m = sportMatches[Number(chosen)], host = $("add-tip-markets");
    addEvent = null; addMarkets = []; $("add-tip-submit").disabled = true; host.innerHTML = "";
    if (chosen === "" || !m) return;
    addEvent = m; addMarkets = m.markets;
    host.innerHTML = addMarkets.map((k, mi) => '<div class="panel add-tip-market"><div class="panel-head"><div><h3>' + esc(k.name) + "</h3></div></div>"
      + k.selections.map((s, si) => '<div class="result-candidate"><label class="add-tip-choice"><input type="checkbox" class="add-tip-pick" data-m="' + mi + '" data-s="' + si + '"><span class="result-candidate-main"><b>' + esc(s.label) + (s.best ? " · najlepszy kurs " + odds(s.best.odds) + " (" + esc(BOOKS[s.best.provider] || s.best.provider) + ")" : "") + "</b><small>"
        + s.books.map((b) => esc(BOOKS[b.provider] || b.provider) + " " + odds(b.current)).join(" · ") + "</small></span></label>"
        + (!s.best ? '<span class="add-tip-odds"><input type="text" inputmode="decimal" class="add-tip-price" placeholder="Kurs" aria-label="Kurs: ' + esc(s.label) + '"><select class="select add-tip-book" aria-label="Bukmacher: ' + esc(s.label) + '">' + Object.entries(BOOKS).map(([v, n]) => '<option value="' + v + '">' + n + "</option>").join("") + "</select></span>" : "") + "</div>").join("") + "</div>").join("");
  }
  async function submitSportTip(box, k, s, tier, publish, analysis) {
    const body = { sport: sport(), match_key: addEvent.match_key, market_key: k.market_key, selection_key: s.selection_key, line_value: s.line, access_tier: tier, analysis_text: analysis || null, publish };
    if (!s.best) { // kursu nie ma w bazie (CS2)
      const row = box.closest(".result-candidate"), price = Number(row.querySelector(".add-tip-price").value.trim().replace(",", "."));
      if (!(price > 1)) throw Error("wpisz kurs większy niż 1");
      body.odds = price; body.odds_source = row.querySelector(".add-tip-book").value;
    }
    return call("/admin/tips/sport", { method: "POST", body: JSON.stringify(body) });
  }
  async function searchEvents() {
    if (sport() !== "tennis") return drawSportMatches();
    const q = ($("add-tip-search")?.value || "").trim();
    const sel = $("add-tip-event");
    if (q.length < 2) { sel.innerHTML = '<option value="">Wpisz nazwisko lub turniej…</option>'; return; }
    try {
      const d = await call("/admin/tips/events?q=" + encodeURIComponent(q));
      const evs = (d.events || []).filter((e) => Date.parse(e.scheduled_at) > Date.now() - 3600e3);
      sel.innerHTML = '<option value="">' + (evs.length ? "Wybierz mecz (" + evs.length + ")" : "Brak nadchodzących meczów") + "</option>"
        + evs.map((e) => '<option value="' + esc(e.event_id) + '">' + esc(e.player_a) + " – " + esc(e.player_b) + " · " + esc(e.tournament_name || e.competition_label || "") + " · " + esc(when(e.scheduled_at)) + "</option>").join("");
    } catch (e) { say("add-tip-message", e.message, true); }
  }
  async function loadMarkets() {
    if (sport() !== "tennis") return drawSportMarkets();
    const id = $("add-tip-event")?.value; const host = $("add-tip-markets");
    addEvent = null; addMarkets = []; $("add-tip-submit").disabled = true; host.innerHTML = ""; say("add-tip-engine", "");
    if (!id) return;
    host.innerHTML = '<div class="empty-state">Ładowanie rynków…</div>';
    try {
      const d = await call("/admin/tips/event-markets?event_id=" + encodeURIComponent(id));
      addEvent = d.event; addMarkets = d.markets || [];
      if (d.engine) say("add-tip-engine", "Ostatnia decyzja silnika: " + (CAT[d.engine.category] || d.engine.category) + (d.engine.selection_key ? " (" + sideName(d.event, d.engine.selection_key) + ")" : "") + " — " + (d.engine.reasons || []).join(" · "));
      if (!addMarkets.length) { host.innerHTML = '<div class="empty-state">' + (d.catalogue_found ? "Brak rynków z kursami dla tego meczu." : "Mecz nie ma kursów w aktualnym katalogu (katalog odświeża się co ok. 4 h).") + "</div>"; return; }
      host.innerHTML = addMarkets.map((m, mi) => '<div class="panel add-tip-market"><div class="panel-head"><div><h3>' + esc(m.name) + (m.line !== null ? " " + esc(m.line) : "") + "</h3><p>" + esc(m.market_key) + "</p></div></div>"
        + m.selections.map((s, si) => '<label class="result-candidate"><input type="checkbox" class="add-tip-pick" data-m="' + mi + '" data-s="' + si + '"><span class="result-candidate-main"><b>' + esc(selLabel(d.event, m, s)) + " · najlepszy kurs " + odds(s.best?.odds) + " (" + esc(s.best?.provider || "") + ")</b><small>"
          + s.books.map((b) => esc(b.provider) + " " + odds(b.current) + (b.open && b.open !== b.current ? " (otw. " + odds(b.open) + ")" : "")).join(" · ") + "</small></span></label>").join("")
        + "</div>").join("");
    } catch (e) { host.innerHTML = ""; say("add-tip-message", e.message, true); }
  }
  async function submitTips() {
    const picks = [...document.querySelectorAll(".add-tip-pick:checked")].map((x) => ({ x, m: addMarkets[Number(x.dataset.m)], s: addMarkets[Number(x.dataset.m)].selections[Number(x.dataset.s)] }));
    if (!addEvent || !picks.length) return;
    const tier = $("add-tip-tier").value, publish = $("add-tip-mode").value === "publish", analysis = $("add-tip-analysis").value.trim();
    const btn = $("add-tip-submit"); btn.disabled = true;
    const done = [], failed = [];
    for (const { x, m, s } of picks) {
      const label = s.label || selLabel(addEvent, m, s);
      try {
        if (sport() !== "tennis") {
          const r = await submitSportTip(x, m, s, tier, publish, analysis); x.checked = false;
          done.push(label + (r.duplicate ? " (już istniał)" : "")); continue;
        }
        const created = await call("/admin/tips", { method: "POST", body: JSON.stringify({
          event_id: addEvent.id, source_model_family: "manual", tip_type: "standard", market_key: m.market_key, selection_key: s.selection_key,
          line_value: m.line, access_tier: tier, analysis_text: analysis || null,
          publication_snapshot: { odds: s.best.odds, odds_source: s.best.provider, odds_observed_at: new Date().toISOString(), canonical_market_id: m.market_key, selection_label: label, source: "admin_manual" },
          idempotency_key: "manual:" + addEvent.id + ":" + m.market_key + ":" + (m.line ?? "") + ":" + s.selection_key,
        }) });
        const id = created?.tip?.id;
        if (publish && id && created.tip.status === "draft") await call("/admin/tips/" + encodeURIComponent(id) + "/publish", { method: "POST" });
        done.push(label + (created.duplicate ? " (już istniał)" : ""));
      } catch (e) { failed.push(label + ": " + e.message); }
    }
    say("add-tip-message", (done.length ? (publish ? "Opublikowano: " : "Zapisano jako robocze: ") + done.join(", ") + ". " : "") + (failed.length ? "Błędy: " + failed.join("; ") : ""), failed.length > 0);
    if (sport() === "tennis") document.querySelectorAll(".add-tip-pick:checked").forEach((x) => { x.checked = false; });
    btn.disabled = !document.querySelector(".add-tip-pick:checked");
  }

  // ---------------- Silnik: progi, decyzje, walidacja ----------------
  let cfg = null;
  const FIELDS = [
    ["min_ev", "Minimalne EV (VALUE)", "pct"], ["min_deviation_pp", "Min. odchylenie model–rynek (pp)", "num"], ["min_books", "Min. liczba bukmacherów", "int"],
    ["min_odds", "Kurs od", "num"], ["max_odds", "Kurs do", "num"], ["max_quote_age_hours", "Maks. wiek kursu (h)", "num"],
    ["max_prediction_age_hours", "Maks. wiek predykcji (h)", "num"], ["max_feature_missing_share", "Maks. udział brakujących cech", "pct"],
    ["outlier_pct", "Kurs odstający od mediany o", "pct"], ["adverse_move_pp", "Blokada: rynek przeciw stronie (pp / 24 h)", "num"],
    ["observation_pp", "OBSERVATION od (pp)", "num"], ["max_hours_ahead", "Analizuj mecze do (h przed startem)", "num"],
  ];
  const PREMIUM = [["min_ev", "PREMIUM: min. EV", "pct"], ["min_ev_low", "PREMIUM: min. EV ostrożne", "pct"], ["min_deviation_pp", "PREMIUM: min. odchylenie (pp)", "num"], ["min_books", "PREMIUM: min. bukmacherów", "int"]];
  const input = (name, label, kind, value) => '<label>' + esc(label) + '<input name="' + esc(name) + '" type="number" step="' + (kind === "int" ? "1" : "0.01") + '" value="' + esc(kind === "pct" ? (Number(value) * 100).toFixed(2).replace(/\.00$/, "") : value) + '" data-kind="' + kind + '"></label>';
  function drawConfig(d) {
    cfg = d.config;
    $("pick-config-meta").textContent = "Wersja " + cfg.version + (d.updated_at ? " · zmieniono " + when(d.updated_at) : "") + " · wartości procentowe wpisuj w %";
    const segs = Object.entries(cfg.segments).map(([s, v]) => '<label class="pick-seg"><span><input type="checkbox" name="seg_' + s + '_enabled"' + (v.enabled ? " checked" : "") + "> " + s + '</span><input name="seg_' + s + '_uncertainty" type="number" step="0.1" value="' + (v.uncertainty * 100).toFixed(1) + '" title="niepewność prognozy (pp)"></label>').join("");
    $("pick-config-form").innerHTML = '<div class="tip-admin-grid">'
      + '<label>Tryb<select name="mode" class="select"><option value="shadow"' + (cfg.mode === "shadow" ? " selected" : "") + '>SHADOW — model niezwalidowany</option><option value="live"' + (cfg.mode === "live" ? " selected" : "") + '>Zwalidowany (po pozytywnej walidacji)</option></select></label>'
      + FIELDS.map(([k, l, t]) => input(k, l, t, cfg[k])).join("") + PREMIUM.map(([k, l, t]) => input("premium_" + k, l, t, cfg.premium[k])).join("")
      + '<label class="pick-check"><input type="checkbox" name="require_conservative_ev"' + (cfg.require_conservative_ev ? " checked" : "") + "> VALUE wymaga EV ostrożnego ≥ 0</label>"
      + '<label class="pick-check"><input type="checkbox" name="premium_require_stable"' + (cfg.premium.require_stable ? " checked" : "") + "> PREMIUM wymaga tego samego wyniku w 2 kolejnych partiach</label>"
      + "</div><h4 class=\"pick-sub\">Segmenty: włączony i niepewność prognozy (pp)</h4><div class=\"pick-segs\">" + segs + "</div>"
      + '<div class="review-actions"><button class="button secondary" type="button" id="pick-config-reset">Przywróć domyślne</button><button class="button primary" type="submit">Zapisz progi</button></div>';
    $("pick-config-reset").onclick = () => drawConfig({ config: { ...d.defaults, version: cfg.version }, defaults: d.defaults, updated_at: d.updated_at });
  }
  function readConfig() {
    const f = $("pick-config-form"), out = { ...cfg, premium: { ...cfg.premium }, segments: JSON.parse(JSON.stringify(cfg.segments)) };
    const val = (el) => el.dataset.kind === "pct" ? Number(el.value) / 100 : el.dataset.kind === "int" ? Math.trunc(Number(el.value)) : Number(el.value);
    f.querySelectorAll("input[type=number]").forEach((el) => {
      if (el.name.startsWith("premium_")) out.premium[el.name.slice(8)] = val(el);
      else if (el.name.startsWith("seg_")) { const [, s] = el.name.split("_"); out.segments[s].uncertainty = Number(el.value) / 100; }
      else out[el.name] = val(el);
    });
    out.mode = f.querySelector("[name=mode]").value;
    out.require_conservative_ev = f.querySelector("[name=require_conservative_ev]").checked;
    out.premium.require_stable = f.querySelector("[name=premium_require_stable]").checked;
    Object.keys(out.segments).forEach((s) => { out.segments[s].enabled = f.querySelector('[name="seg_' + s + '_enabled"]').checked; });
    delete out.version;
    return out;
  }
  async function loadEngine() {
    title("Silnik typów");
    try { drawConfig(await call("/admin/picks/config")); } catch (e) { say("pick-engine-message", e.message, true); }
    loadAiSettings();
    loadDecisions(); loadReport();
  }
  async function loadDecisions() {
    const host = $("pick-decisions"); host.innerHTML = '<div class="empty-state">Ładowanie…</div>';
    try {
      const d = await call("/admin/picks/decisions");
      const run = (d.runs || [])[0];
      $("pick-runs").textContent = run ? "Ostatnie uruchomienie: " + when(run.started_at) + " (" + (run.source === "batch" ? "po partii kursów" : "ręcznie") + ") · mecze: " + run.events_evaluated + " · " + Object.entries(run.counts || {}).map(([k, v]) => (CAT[k] || k) + " " + v).join(", ") + (run.error ? " · błąd: " + run.error : "") : "Silnik jeszcze się nie uruchomił.";
      const rows = d.decisions || [];
      host.innerHTML = rows.length ? '<table class="stack"><thead><tr><th>Mecz</th><th>Start</th><th>Decyzja</th><th>Strona</th><th>Kurs</th><th>EV</th><th>Odchylenie</th><th>Powód</th></tr></thead><tbody>'
        + rows.map((r) => "<tr><td>" + esc(r.player_a) + " – " + esc(r.player_b) + "<br><small>" + esc(r.tournament_name || "") + "</small></td><td>" + esc(when(r.scheduled_at)) + '</td><td><span class="pill' + (r.category === "PREMIUM" || r.category === "VALUE_CONFIRMED" ? " pick-premium" : "") + '">' + esc(CAT[r.category] || r.category) + "</span></td><td>" + esc(sideName(r, r.selection_key)) + "</td><td>" + odds(r.best_odds) + (r.best_provider ? "<br><small>" + esc(r.best_provider) + "</small>" : "") + "</td><td>" + pct(r.ev) + "</td><td>" + (r.deviation_pp === null ? "—" : pp(r.deviation_pp)) + "</td><td><small>" + (r.reasons || []).map(esc).join("<br>") + "</small></td></tr>").join("")
        + "</tbody></table>" : '<div class="empty-state">Brak decyzji dla nadchodzących meczów.</div>';
    } catch (e) { host.innerHTML = ""; say("pick-engine-message", e.message, true); }
  }
  async function loadReport() {
    const host = $("pick-report"); host.innerHTML = '<div class="empty-state">Ładowanie…</div>';
    try {
      const d = await call("/admin/picks/report?days=" + ($("pick-report-days")?.value || "30"));
      const cats = Object.entries(d.categories || {});
      const f = d.forecasts || {};
      const num = (v, n = 4) => v === null || v === undefined ? "—" : Number(v).toFixed(n);
      host.innerHTML = '<p class="review-meta">Mecze rozegrane w okresie z decyzją silnika: ' + d.events + ", z wynikiem: " + d.settled + ". Stawka jednostkowa, kurs z pierwszej decyzji VALUE/PREMIUM; CLV względem mediany rynku w ostatniej partii przed startem.</p>"
        + (cats.length ? '<div class="table-wrap"><table><thead><tr><th>Kategoria</th><th>Typy</th><th>Rozliczone</th><th>Skuteczność</th><th>ROI</th><th>Śr. EV</th><th>Śr. CLV</th></tr></thead><tbody>'
          + cats.map(([k, c]) => "<tr><td>" + esc(CAT[k] || k) + "</td><td>" + c.picks + "</td><td>" + c.settled + "</td><td>" + pct(c.hit_rate) + "</td><td>" + pct(c.roi) + "</td><td>" + pct(c.avg_ev) + "</td><td>" + pct(c.avg_clv) + "</td></tr>").join("") + "</tbody></table></div>" : '<div class="empty-state">Za mało rozegranych meczów z decyzjami silnika.</div>')
        + '<div class="table-wrap"><table><thead><tr><th>Prognoza</th><th>Mecze</th><th>Brier (niżej = lepiej)</th><th>Log Loss</th></tr></thead><tbody>'
        + Object.entries(f).map(([k, v]) => "<tr><td>" + esc(k === "market" ? "Rynek" : k === "model" ? "Model" : "Hybryda " + k.replace("hybrid_w", "w=0.")) + "</td><td>" + v.n + "</td><td>" + num(v.brier) + "</td><td>" + num(v.log_loss) + "</td></tr>").join("") + "</tbody></table></div>";
    } catch (e) { host.innerHTML = ""; say("pick-engine-message", e.message, true); }
  }

  // ---------------- zdarzenia ----------------
  document.addEventListener("click", async (e) => {
    const ai = e.target.closest(".pick-ai, #add-tip-ai");
    if (ai) {
      if (ai.id === "add-tip-ai") {
        const x = document.querySelector(".add-tip-pick:checked"); if (!x || !addEvent) return;
        const m = addMarkets[Number(x.dataset.m)], s = m.selections[Number(x.dataset.s)];
        return aiDraft({ event_id: addEvent.id, market_key: m.market_key, selection_key: s.selection_key, line_value: m.line, odds: s.best?.odds ?? null, provider: s.best?.provider ?? null }, $("add-tip-analysis"), $("add-tip-ai-status"), ai);
      }
      const card = ai.closest("[data-pick-id]");
      return aiDraft({ proposal_id: card.dataset.pickId }, card.querySelector(".pick-analysis"), card.querySelector(".ai-status"), ai);
    }
    const rule = e.target.closest(".rule-approve, .rule-reject, #rule-run"); if (rule) return ruleAction(rule);
    const b = e.target.closest(".pick-approve, .pick-reject, #pick-run, #add-tip-submit");
    if (!b) return;
    if (b.id === "add-tip-submit") return submitTips();
    b.disabled = true;
    try {
      if (b.id === "pick-run") {
        say("pick-engine-message", "Silnik liczy…");
        const r = await call("/admin/picks/run", { method: "POST" });
        say("pick-engine-message", r.ok ? "Gotowe: mecze " + r.evaluated + ", nowe propozycje " + r.proposals_new + ", wygasłe " + r.proposals_expired + "." : "Błąd: " + (r.error || ""), !r.ok);
        loadDecisions(); return;
      }
      const card = b.closest("[data-pick-id]"), id = card.dataset.pickId;
      if (b.classList.contains("pick-reject")) {
        const note = card.querySelector(".pick-note").value.trim();
        if (!note) { say("pick-message", "Wpisz powód odrzucenia.", true); card.querySelector(".pick-note").focus(); return; }
        await call("/admin/picks/" + id + "/reject", { method: "POST", body: JSON.stringify({ note }) });
        say("pick-message", "Propozycja odrzucona.");
      } else {
        const r = await call("/admin/picks/" + id + "/approve", { method: "POST", body: JSON.stringify({ access_tier: card.querySelector(".pick-tier").value, analysis_text: card.querySelector(".pick-analysis").value.trim() || null }) });
        say("pick-message", "Typ opublikowany (" + (r.tip?.access_tier === "premium" ? "PRO" : "Free") + ").");
      }
      loadProposals();
    } catch (err) { say(b.id === "pick-run" ? "pick-engine-message" : "pick-message", err.message, true); }
    finally { b.disabled = false; }
  });
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "pick-config-form") return;
    e.preventDefault();
    try { const d = await call("/admin/picks/config", { method: "PUT", body: JSON.stringify({ config: readConfig() }) }); drawConfig({ config: d.config, defaults: cfg, updated_at: new Date().toISOString() }); say("pick-engine-message", "Progi zapisane (wersja " + d.config.version + "). Działają od następnego uruchomienia silnika."); }
    catch (err) { say("pick-engine-message", err.message, true); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "pick-status") loadProposals();
    if (e.target.id === "rule-sport") drawRules();
    if (e.target.id === "pick-report-days") loadReport();
    if (e.target.id === "add-tip-event") loadMarkets();
    if (e.target.classList?.contains("add-tip-pick")) { const any = !!document.querySelector(".add-tip-pick:checked"); $("add-tip-submit").disabled = !any; $("add-tip-ai").disabled = !any || sport() !== "tennis"; }
    if (e.target.id === "add-tip-sport") changeSport();
    if (e.target.id === "ai-model") call("/admin/ai/settings", { method: "PUT", body: JSON.stringify({ model: e.target.value }) }).then(() => say("ai-message", "Model zapisany.")).catch((err) => say("ai-message", err.message, true));
  });
  document.addEventListener("input", (e) => { if (e.target.id === "add-tip-search") { clearTimeout(searchTimer); searchTimer = setTimeout(searchEvents, 300); } });
  document.querySelector('[data-view="pick-proposals"]')?.addEventListener("click", loadProposals);
  document.querySelector('[data-view="pick-engine"]')?.addEventListener("click", loadEngine);
  document.querySelector('[data-view="add-tip"]')?.addEventListener("click", () => title("Dodaj typ"));
  Promise.all([call("/admin/picks?status=pending"), call("/admin/rules?status=pending")]).then(([a, b]) => { tennisPending = (a.proposals || []).length; if (!rules.length) rules = b.proposals || []; count(); }).catch(() => {});
})();
