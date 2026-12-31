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
      const r = await window.OwlAdmin.call("/admin/ai/tip-analysis", { body: payload });
      textarea.value = r.text || ""; textarea.rows = 8; aiStatus(statusEl, r);
    } catch (e) { aiStatus(statusEl, { error: e.code === "not_enough_data" && !/^Brak/.test(e.message) ? "Mamy za mało danych o tym meczu. Napisz analizę ręcznie." : e.message }); }
    finally { if (btn) btn.disabled = false; }
  }
  // Automatycznie: puste pola analizy w propozycjach „do decyzji” wypełniamy po kolei (bez równoległych wywołań).
  // Od 31.12.2026 dopiero wtedy, gdy karta pojawi się na ekranie: Redakcja otwiera typy razem z newsami, a limit AI jest wspólny.
  let aiQueue = Promise.resolve(), seen = null;
  function autoDraftProposals() {
    seen?.disconnect(); seen = new IntersectionObserver((list) => list.forEach((x) => {
      if (!x.isIntersecting) return; const card = x.target, ta = card.querySelector(".pick-analysis"); seen.unobserve(card); if (!ta || ta.value.trim()) return;
      aiQueue = aiQueue.then(() => document.body.contains(card) && !ta.value.trim() ? aiDraft({ proposal_id: card.dataset.pickId }, ta, card.querySelector(".ai-status"), card.querySelector(".pick-ai")) : null);
    }));
    document.querySelectorAll("#pick-list [data-pick-id]").forEach((card) => seen.observe(card));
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
        ? '<label>Analiza do typu<textarea class="pick-analysis" rows="5" maxlength="4000"></textarea></label>'
          + '<div class="ai-row"><button class="button secondary ai-gen pick-ai" type="button">Generuj ponownie</button><span class="ai-status" role="status"></span></div>'
          + '<div class="review-actions"><button class="button secondary pick-reject" type="button">Odrzuć</button><button class="button primary pick-approve" type="button">Zatwierdź i opublikuj</button></div>'
        : '<div class="review-meta">' + (p.status === "expired" ? "Wygasła: " + esc(p.expired_reason || "") : p.status === "rejected" ? "Odrzucona " + esc(when(p.reviewed_at)) + (p.review_note ? ": " + esc(p.review_note) : "") : "Zatwierdzona " + esc(when(p.reviewed_at)) + (p.tip_id ? " · typ " + esc(p.tip_id.slice(0, 8)) : "")) + "</div>")
      + "</article>";
  }
  const metric = (label, value, sub) => '<div class="pick-metric"><span>' + esc(label) + "</span><b>" + value + "</b><small>" + sub + "</small></div>";

  // ---------------- Reguły spadków (24.12.2026) ----------------
  const SPORT = { football: "Piłka nożna", tennis: "Tenis", nba: "NBA", euroleague: "Euroliga", nhl: "NHL", f1: "Formuła 1", nfl: "NFL", cs2: "CS2" };
  let rules = [], tennisPending = 0;
  const count = () => { const c = $("pick-proposals-count"); if (c) c.textContent = String(tennisPending + rules.filter((r) => r.status === "pending").length); };
  // GPT (30.12.2026, 17:19; 31.12, 11:47 zamiast Gemini): warstwa decyzyjna. Opinia jest na karcie przed decyzją i układa listę, ale publikuje tylko człowiek.
  const REASON = { injury: "Kontuzja lub skład", news: "News przeciw typowi", weak: "Słaby sygnał", odds: "Zły kurs", data: "Za mało danych", duplicate: "Podobny typ już jest", other: "Inny powód" }, TRUST = { official: "oficjalne", confirmed: "potwierdzone", unconfirmed: "niepotwierdzone" };
  const RESULT = { won: "wygrana", lost: "przegrana", void: "zwrot" }, VERDICT_AI = { publish: "Poleca", reject: "Odradza", check: "Do sprawdzenia" }, PLACE = { publish: 0, check: 1, none: 2, reject: 3 }, verdictOf = (p) => (VERDICT_AI[p.ai?.verdict] ? p.ai.verdict : "none");
  let editor = null, fade = null;
  const opinion = (ai) => VERDICT_AI[ai?.verdict] ? "GPT: " + VERDICT_AI[ai.verdict].toLowerCase() + (ai.verdict !== "publish" && ai.reason ? " (" + (REASON[ai.reason] || REASON.other).toLowerCase() + ")" : "") + (ai.why ? ". " + ai.why.replace(/\.+$/, "") : "") + "." : "";
  const aiBox = (p) => verdictOf(p) === "none" ? (editor?.on ? '<div class="rule-why rule-ai-box"><b>GPT</b><small>Bez opinii. Ocenia mecze z najbliższych 3 dni, po każdej partii kursów.</small></div>' : "")
    : '<div class="rule-why rule-ai-box" data-verdict="' + verdictOf(p) + '"><b>GPT: ' + VERDICT_AI[p.ai.verdict] + "</b> " + esc(p.ai.why || "") + "<small>" + esc([p.ai.verdict !== "publish" && p.ai.reason ? REASON[p.ai.reason] || REASON.other : "", "pewność " + Number(p.ai.sure || 0) + "%", p.ai_at ? when(p.ai_at) : ""].filter(Boolean).join(" · ")) + "</small></div>";
  const newsBox = (p) => !p.news ? "" : '<div class="rule-why"><b>Newsy o meczu</b>' + (p.news.length ? '<ul class="rule-news">' + p.news.map((n) => '<li><a href="' + esc(/^https:\/\//.test(n.url) ? n.url : "#") + '" target="_blank" rel="noopener">' + esc(n.title) + "</a><small>" + esc([n.source, n.at ? when(n.at) : "", TRUST[n.trust] || ""].filter(Boolean).join(" · ")) + "</small></li>").join("") + "</ul>" : "<small>Nasi informatorzy nic o nim nie pisali w ostatnich 4 dniach.</small>") + "</div>";
  // Odrzucenie to jedno kliknięcie (właściciel, 27.12.2026). Powód jest wskazówką dla GPT i można go pominąć.
  const rejectedCard = (p, ai) => '<div class="review-title">Odrzucone: ' + esc(p?.label || "") + '</div><div class="review-meta">' + esc(opinion(ai) || "Zapisane jako wskazówka dla GPT.") + '</div><div class="ed-why" role="group" aria-label="Powód dla GPT, nieobowiązkowy">' + Object.entries(REASON).map(([k, v]) => '<button type="button" data-rule-why="' + k + '">' + v + "</button>").join("") + '<button type="button" class="ed-link" data-rule-why="">Pomiń</button></div>';
  async function ruleWhy(b) {
    const card = b.closest("[data-rule-id]"), next = card.nextElementSibling || card.previousElementSibling;
    if (b.dataset.ruleWhy) { card.querySelectorAll("button").forEach((x) => { x.disabled = true; }); try { await call("/admin/rules/" + card.dataset.ruleId + "/reject", { method: "POST", body: JSON.stringify({ reason: b.dataset.ruleWhy }) }); toast("Powód zapisany."); } catch (e) { card.querySelectorAll("button").forEach((x) => { x.disabled = false; }); return plainSay(e.message, true); } }
    card.remove(); if (!$("rule-list").children.length) drawRules(); else next?.querySelector("button")?.focus({ preventScroll: true });
  }
  function drawEditor() {
    const box = $("rule-editor"), e = editor; if (!box) return; box.hidden = !e; if (!e) return;
    const usd = (v) => Number(v).toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), part = (k, name) => { const r = (e.results || []).find((x) => x.verdict === k); return r ? name + ": " + r.won + " z " + r.bets + " wygranych, wynik " + sg(r.profit) + " przy stawce 1" : ""; };
    const done = [part("publish", "chciał publikować"), part("reject", "chciał odrzucić"), part("check", "kazał sprawdzić")].filter(Boolean).join("; ");
    box.textContent = "Twoje decyzje: " + e.decided + (e.decided ? ", w tym zatwierdzone: " + e.approved : "") + ". " + (e.judged ? "GPT miał to samo zdanie w " + e.agree + " z " + e.judged + " ocenionych. " : e.on ? "Zgodność z GPT pokażemy po pierwszych decyzjach. " : "") + (done ? "Rozliczone propozycje, które " + done + ". " : "")
      + (e.on ? "Koszt GPT w tym miesiącu: " + usd(e.usd) + " z " + usd(e.usd_cap) + " USD." : "GPT nie ma jeszcze klucza, więc na razie zapisujemy same decyzje.");
  }
  // Po decyzji dymek na dole: komunikat nad listą byłby poza ekranem.
  const toast = (t) => { clearTimeout(fade); say("rule-message", t); $("rule-message").classList.add("ed-toast"); fade = setTimeout(() => { say("rule-message", ""); $("rule-message").classList.remove("ed-toast"); }, 9000); };
  const plainSay = (t, err) => { clearTimeout(fade); $("rule-message").classList.remove("ed-toast"); say("rule-message", t, err); };
  function ruleCard(p) {
    const pending = p.status === "pending", dash = (v) => v == null ? "—" : String(v).replace(".", ",");
    const why = (p.evidence || []).map((e) => '<div class="rule-why"><b>' + esc(e.rule) + "</b> " + esc(e.text) + (e.signal ? "<small>Sygnał: " + esc(e.signal) + ", " + odds(e.open).replace(".", ",") + " → " + odds(e.current).replace(".", ",") + ", spadek " + dash(e.drop_pct) + "%</small>" : "")
      + (!(e.books || []).length ? "" : '<ul class="rule-books">' + e.books.map((b) => "<li>" + esc(BOOKS[b.provider] || b.provider) + " <span>" + odds(b.open).replace(".", ",") + " → " + odds(b.current).replace(".", ",") + "</span> <b>−" + dash(b.drop_pct) + "%</b></li>").join("") + "</ul>") + (e.note ? "<small>" + esc(e.note) + "</small>" : "") + "</div>").join("");
    const state = p.status === "expired" ? "Wygasła: " + (p.expired_reason || "") : p.status === "rejected" ? "Odrzucona " + when(p.reviewed_at) + (p.review_reason ? ", dla GPT: " + REASON[p.review_reason].toLowerCase() : "") + (p.review_note ? ": " + p.review_note : "")
      : "Zatwierdzona " + when(p.reviewed_at) + (p.lapsed_at ? " · warunki przestały być spełnione, typ zdjęty z listy " + when(p.lapsed_at) : "");
    return '<article class="review-card rule-card" data-rule-id="' + esc(p.id) + '"><div class="review-top"><div><div class="review-title">' + esc(p.label) + '</div><div class="review-meta">' + esc(p.home) + " – " + esc(p.away) + "<br>" + esc(SPORT[p.sport] || p.sport) + (p.league && p.league !== SPORT[p.sport] ? " · " + esc(p.league) : "") + " · " + esc(when(p.start_at)) + "</div></div>"
      + '<div class="rule-odds"><b>' + odds(p.odds).replace(".", ",") + "</b><small>" + esc(BOOKS[p.odds_source] || p.odds_source) + "</small></div></div>" + (pending ? aiBox(p) : "") + why + newsBox(p)
      + (pending ? '<div class="rule-text"><div class="ai-row"><b>Analiza do typu</b><button class="button secondary rule-ai" type="button">Napisz z AI</button></div><textarea class="rule-analysis" rows="4" maxlength="4000" aria-label="Analiza do typu"></textarea><span class="ai-status" role="status"></span></div>'
        + '<div class="review-actions"><button class="button secondary rule-reject" type="button">Odrzuć</button><button class="button primary rule-approve" type="button">Zatwierdź i opublikuj</button></div>' : '<div class="review-meta">' + esc(state) + (p.result ? "<br>Wynik: " + RESULT[p.result] : "") + (p.ai ? "<br>" + esc(opinion(p.ai)) : "") + "</div>") + "</article>";
  }
  // Zwykła strona bez przewijanych okienek (właściciel, 31.12.2026, 21:26): 10 kart, kolejne po kliknięciu, dokładane pod spodem, żeby nie zgubić pisanych analiz.
  const PORTION = 10; let queue = [];
  function moreRules(add = false) {
    const have = new Set([...document.querySelectorAll("#rule-list [data-rule-id]")].map((x) => x.dataset.ruleId)), left = queue.filter((r) => !have.has(r.id) && rules.includes(r)), next = add ? left.slice(0, PORTION) : [];
    if (next.length) $("rule-list").insertAdjacentHTML("beforeend", next.map(ruleCard).join(""));
    const n = left.length - next.length, b = $("rule-more"); b.hidden = !n; b.textContent = "Pokaż więcej (" + n + ")";
  }
  function drawRules() {
    const host = $("rule-list"); if (!host) return; drawEditor();
    const s = $("rule-sport")?.value || "", v = $("rule-verdict")?.value || "", pending = ($("pick-status")?.value || "pending") === "pending";
    // Do decyzji: najpierw polecane, na końcu odradzane; w grupie najbliższy mecz.
    const list = rules.filter((r) => (!s || r.sport === s) && (!v || verdictOf(r) === v)); if (pending) list.sort((a, b) => PLACE[verdictOf(a)] - PLACE[verdictOf(b)] || Date.parse(a.start_at) - Date.parse(b.start_at));
    $("rule-count").textContent = list.length ? "(" + list.length + ")" : "";
    queue = list; host.innerHTML = list.length ? list.slice(0, PORTION).map(ruleCard).join("") : '<div class="empty-state">' + (pending ? "Brak propozycji. Kursy sprawdzamy co 2 godziny." : "Brak propozycji w tej kategorii.") + "</div>"; moreRules();
  }
  // ---------------- Silniki predykcji (30.12.2026): egzamin, próba na żywo, włącznik propozycji ----------------
  const MODEL_NAME = { euroleague: "Euroliga", nhl: "Hokej", f1: "Formuła 1", nfl: "NFL", cs2: "Counter-Strike" }, VERDICT = { worse: "Gorszy od kursów", unproven: "Bez przewagi nad kursami", no_odds: "Brak porównania z kursami" };
  const n1 = (v) => Number(v).toFixed(1).replace(".", ","), sg = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + n1(Math.abs(v)), row = (name, v) => '<div class="model-row"><span>' + name + "</span><b>" + v + "</b></div>";
  let models = [];
  function modelCard(m) {
    const x = m.exam, t = m.trial, r = x.rule, done = t?.settled || 0;
    return '<article class="review-card model-card" data-model="' + esc(m.sport) + '"><div class="review-top"><div><div class="review-title">' + esc(MODEL_NAME[m.sport] || m.sport) + '</div><div class="review-meta">' + esc(VERDICT[x.verdict] || "") + '</div></div><button class="button ' + (m.enabled ? "secondary" : "primary") + ' model-switch" type="button" aria-pressed="' + m.enabled + '">' + (m.enabled ? "Wyłącz propozycje" : "Włącz propozycje") + "</button></div>"
      + '<div class="rule-why"><b>Egzamin</b> ' + esc(x.period) + ", " + (m.sport === "f1" ? "wyścigi: " : "mecze: ") + x.matches.toLocaleString("pl-PL") + (x.accuracy == null ? "" : row("Trafiony zwycięzca", n1(x.accuracy) + "%")) + (x.bookmakers == null ? "" : row("Faworyt kursów", n1(x.bookmakers) + "%"))
      + (r ? row("Zakłady według zasad", r.bets) + row("Model dawał / było", n1(r.model) + "% / " + n1(r.happened) + "%") + row("Zwrot", sg(r.return_pct) + "%") : "") + "<small>" + esc(x.note) + "</small></div>"
      + '<div class="rule-why"><b>Próba na żywo</b> ' + (t ? "od " + esc(when(t.since)) : "bez zakładów") + (t ? row("Zapisane zakłady", t.bets) + row("Rozliczone", done) : "")
      + (done ? row("Wygrane", t.won + " (" + n1(100 * t.won / done) + "%)") + row("Model / kursy dawały", n1(100 * t.p_model) + "% / " + n1(100 * t.p_market) + "%") + row("Wynik przy stawce 1", sg(t.profit)) : "") + (t?.moved != null ? row("Zmiana szansy w kursach do meczu", sg(100 * t.moved) + " pp") : "")
      + (m.open.length ? '<details><summary>Czekają na mecz: ' + m.open.length + '</summary><ul class="model-open">' + m.open.map((o) => "<li><b>" + esc(o.label) + "</b><span>" + esc(o.home) + (o.away ? " – " + esc(o.away) : "") + ", " + esc(when(o.start_at)) + "<br>kurs " + odds(o.odds).replace(".", ",") + " " + esc(BOOKS[o.odds_source] || o.odds_source) + ", model " + n1(100 * o.p_model) + "%, kursy " + n1(100 * o.p_market) + "%</span></li>").join("") + "</ul></details>" : "") + "</div></article>";
  }
  async function loadModels() {
    const host = $("model-list"); if (!host) return;
    try { models = (await call("/admin/models")).models || []; host.innerHTML = models.map(modelCard).join(""); } catch (e) { host.innerHTML = ""; say("model-message", e.message, true); }
  }
  async function modelSwitch(b) {
    const sport = b.closest("[data-model]").dataset.model, on = !models.find((m) => m.sport === sport)?.enabled; b.disabled = true;
    try { await call("/admin/models/" + sport, { method: "POST", body: JSON.stringify({ enabled: on }) }); await loadModels(); say("model-message", MODEL_NAME[sport] + ": " + (on ? "propozycje włączone. Pojawią się po najbliższej partii kursów albo po „Policz teraz”." : "propozycje wyłączone. Czekające znikną po najbliższej partii kursów.")); }
    catch (e) { say("model-message", e.message, true); b.disabled = false; }
  }
  async function loadRules() {
    try { const r = await call("/admin/rules?status=" + encodeURIComponent($("pick-status")?.value || "pending")); rules = r.proposals || []; editor = r.editor || null; drawRules(); if (($("pick-status")?.value || "pending") === "pending") count(); }
    catch (e) { $("rule-list").innerHTML = ""; plainSay(e.message, true); }
  }
  async function ruleAction(b) {
    const card = b.closest("[data-rule-id]"), id = card?.dataset.ruleId; card ? card.querySelectorAll(".review-actions button").forEach((x) => { x.disabled = true; }) : b.disabled = true;
    try {
      if (b.id === "rule-run") {
        plainSay("Liczę…"); const r = await call("/admin/rules/run", { method: "POST" });
        plainSay("Sprawdzone mecze: " + r.matches + ", propozycje: " + r.proposals + ", nowe: " + r.created + ", wygasłe: " + r.expired + "."); return loadRules();
      }
      const no = b.classList.contains("rule-reject"), p = rules.find((x) => x.id === id); let r;
      if (no) r = await call("/admin/rules/" + id + "/reject", { method: "POST", body: "{}" });
      else {
        r = await call("/admin/rules/" + id + "/approve", { method: "POST", body: JSON.stringify({ access_tier: "premium", analysis_text: card.querySelector(".rule-analysis").value.trim() || null }) });
        toast(("Opublikowano: " + r.label + ", kurs " + odds(r.odds).replace(".", ",") + ". " + opinion(r.ai)).trim());
      }
      if (editor) { editor.decided++; if (!no) editor.approved++; }
      rules = rules.filter((x) => x.id !== id); if (no) { card.innerHTML = rejectedCard(p, r.proposal?.ai); card.querySelector("button").focus({ preventScroll: true }); $("rule-count").textContent = rules.length ? "(" + rules.length + ")" : ""; } else if (card.parentElement?.querySelectorAll("[data-rule-id]").length > 1) { card.remove(); $("rule-count").textContent = rules.length ? "(" + rules.length + ")" : ""; } else drawRules(); drawEditor(); count(); // reszta kart zostaje, żeby nie zgubić pisanych analiz
    } catch (e) { plainSay(e.message, true); card?.querySelectorAll(".review-actions button").forEach((x) => { x.disabled = false; }); }
    finally { if (!card) b.disabled = false; }
  }

  async function loadProposals() {
    title("Propozycje typów"); loadModels(); loadRules();
    const host = $("pick-list"); if (!host) return;
    const status = $("pick-status")?.value || "pending";
    try {
      const d = await call("/admin/picks?status=" + encodeURIComponent(status));
      const items = d.proposals || []; $("pick-box").hidden = !items.length;
      host.innerHTML = items.length ? items.map(proposalCard).join("")
        : '<div class="empty-state">' + (status === "pending" ? "Brak propozycji. Silnik nie znalazł meczu z wartością — to normalne: brak wartości oznacza NO BET." : "Brak propozycji w tej kategorii.") + "</div>";
      if (status === "pending") { tennisPending = items.length; count(); autoDraftProposals(); }
      say("pick-message", d.mode === "shadow" ? "Tryb SHADOW: silnik nie jest jeszcze zwalidowany na historii kursów. Zatwierdzone typy dostają etykietę „model niezwalidowany” w danych publikacji." : "");
    } catch (e) { host.innerHTML = ""; $("pick-box").hidden = false; say("pick-message", e.message, true); }
  }

  // „Dodaj typ” ma osobny plik: src/admin-addtip.js (25.12.2026).
  const BOOKS = { sts: "STS", efortuna: "Fortuna", betclic: "Betclic", superbet: "Superbet", lvbet: "LV BET", betfan: "BETFAN" };

  // ---------------- zdarzenia ----------------
  document.addEventListener("click", async (e) => {
    const ai = e.target.closest(".pick-ai");
    if (ai) {
      const card = ai.closest("[data-pick-id]");
      return aiDraft({ proposal_id: card.dataset.pickId }, card.querySelector(".pick-analysis"), card.querySelector(".ai-status"), ai);
    }
    const draft = e.target.closest(".rule-ai");
    if (draft) { const card = draft.closest("[data-rule-id]"); return aiDraft({ rule_id: card.dataset.ruleId }, card.querySelector(".rule-analysis"), card.querySelector(".ai-status"), draft); }
    const sw = e.target.closest(".model-switch"); if (sw) return modelSwitch(sw);
    const why = e.target.closest("[data-rule-why]"); if (why) return ruleWhy(why);
    if (e.target.id === "rule-more") return moreRules(true);
    const rule = e.target.closest(".rule-approve, .rule-reject, #rule-run"); if (rule) return ruleAction(rule);
    const b = e.target.closest(".pick-approve, .pick-reject");
    if (!b) return;
    b.disabled = true;
    try {
      const card = b.closest("[data-pick-id]"), id = card.dataset.pickId;
      if (b.classList.contains("pick-reject")) {
        await call("/admin/picks/" + id + "/reject", { method: "POST", body: "{}" });
        toast("Propozycja odrzucona.");
      } else {
        await call("/admin/picks/" + id + "/approve", { method: "POST", body: JSON.stringify({ access_tier: "premium", analysis_text: card.querySelector(".pick-analysis").value.trim() || null }) });
        toast("Typ opublikowany.");
      }
      loadProposals();
    } catch (err) { say("pick-message", err.message, true); }
    finally { b.disabled = false; }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "pick-status") loadProposals();
    if (e.target.id === "rule-sport" || e.target.id === "rule-verdict") drawRules();
  });
  document.querySelector('[data-view="pick-proposals"]')?.addEventListener("click", loadProposals);
})();
