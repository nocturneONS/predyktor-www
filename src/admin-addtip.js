"use strict";
// Redakcja → Typy → Dodaj typ (25.12.2026, etap 1D): mecz, zakład, analiza i podgląd na jednym ekranie. Kurs i dane meczu sprawdza jeszcze raz serwer.
(() => {
  const { call, esc, $, day, odds, say, plain, SPORT, ICON, BOOK, error, loading } = window.OwlAdmin;
  let sport = "tennis", matches = [], ev = null, markets = [], picks = [], all = false, group = "", ai = null, run = 0, timer = null, busy = false;
  const pair = (x, sep = " – ") => (x.away ? x.home + sep + x.away : x.home); // Formuła 1 ma samą nazwę wyścigu
  const tennis = () => sport === "tennis", msg = (t, e) => say($("at-message"), t, e);
  const name = (m, s) => s.label || (s.selection_key === "player_a" ? ev.home + " wygra" : s.selection_key === "player_b" ? ev.away + " wygra" : (s.selection_key === "over" ? "Powyżej " : "Poniżej ") + (m.line == null ? "" : String(Number(m.line)).replace(".", ",")) + (m.market_key.includes("SETS") ? " seta" : " gema"));
  function drawSports() { $("at-sports").innerHTML = Object.entries(SPORT).map(([k, n]) => '<button type="button" data-sport="' + k + '" aria-pressed="' + (k === sport) + '">' + (ICON[k] ? '<img src="/assets/sport-' + ICON[k] + '.webp" alt="" width="24" height="24">' : "") + esc(n) + "</button>").join(""); }
  async function loadMatches() {
    const mine = ++run, host = $("at-matches"), q = $("at-q").value.trim(); if (tennis() || !matches.length) host.innerHTML = loading;
    try {
      if (tennis()) { const d = await call("/admin/tips/events" + (q.length >= 2 ? "?q=" + encodeURIComponent(q) : "")); if (mine !== run) return; matches = (d.events || []).map((e) => ({ id: e.event_id, home: e.player_a, away: e.player_b, league: e.tournament_name || e.competition_label || "Tenis", start: e.scheduled_at })); }
      else if (!matches.length) { const d = await call("/admin/tips/sport-matches?sport=" + sport); if (mine !== run) return; matches = (d.matches || []).map((m) => ({ ...m, id: m.match_key, start: m.start_at })); }
      drawMatches();
    } catch (e) { if (mine === run) host.innerHTML = error(e.message, "matches"); }
  }
  function drawMatches() {
    const words = plain($("at-q").value).split(/\s+/).filter(Boolean), rows = matches.filter((m) => Date.parse(m.start) > Date.now() && (tennis() || words.every((w) => plain(m.home + " " + m.away + " " + m.league).includes(w))));
    $("at-matches").innerHTML = rows.length ? rows.slice(0, 40).map((m) => '<button type="button" data-match="' + esc(m.id) + '"><b>' + esc(pair(m)) + "</b><small>" + esc(m.league) + ", " + esc(day(m.start)) + "</small></button>").join("") + (rows.length > 40 ? '<p class="ed-dim">Pokazujemy 40 z ' + rows.length + " meczów. Wpisz nazwę, żeby zawęzić listę.</p>" : "") : '<div class="empty-state">' + (words.length ? "Nie ma takiego meczu w ofercie." : "Brak nadchodzących meczów w tej dyscyplinie.") + "</div>";
  }
  async function choose(id) {
    const m = matches.find((x) => String(x.id) === id); if (!m) return; ev = m; markets = []; picks = []; all = false; group = ""; $("at-bq").value = ""; ai = null; $("at-text").value = ""; say($("at-ai-note"), ""); msg(""); draw(); $("at-engine").textContent = "";
    if (!tennis()) {
      markets = m.markets; draw(); if (!/^(nba|nfl|nhl)$/.test(sport)) return;
      // Zakłady na zawodników są tylko w odpowiedzi dla jednego meczu; zakłady na mecz widać od razu.
      const mine = ++run; $("at-engine").textContent = "Wczytuję zakłady na zawodników…";
      try { const d = await call("/admin/tips/sport-matches?sport=" + sport + "&match_key=" + encodeURIComponent(m.id)); if (mine !== run) return; const more = (d.matches?.[0]?.markets || []).filter((x) => /^(NBA|NFL|NHL)_PLAYER_/.test(x.market_key)); markets = m.markets.concat(more); $("at-engine").textContent = more.length ? (sport === "nba" ? "Wynik typu na zawodnika wpisujesz ręcznie w Liście typów." : "Typ na zawodnika rozliczy się sam, zwykle następnego dnia.") : "Bukmacherzy nie mają jeszcze zakładów na zawodników w tym meczu."; draw(); }
      catch (e) { if (mine === run) $("at-engine").textContent = "Nie udało się wczytać zakładów na zawodników: " + e.message; }
      return;
    }
    const mine = ++run; $("at-bets").innerHTML = loading;
    try {
      const d = await call("/admin/tips/event-markets?event_id=" + encodeURIComponent(m.id)); if (mine !== run) return; markets = d.markets || [];
      if (d.engine?.reasons?.length) $("at-engine").textContent = "Silnik o tym meczu: " + d.engine.reasons.join(", ") + ".";
      draw(); if (!markets.length) $("at-bets").innerHTML = '<div class="empty-state">' + (d.catalogue_found ? "Żaden bukmacher nie ma teraz kursów na ten mecz." : "Tego meczu nie ma w aktualnych kursach. Odświeżamy je co około 2 godziny.") + "</div>";
    } catch (e) { if (mine === run) $("at-bets").innerHTML = error(e.message, "markets"); }
  }
  const flat = () => markets.flatMap((m, mi) => m.selections.map((s, si) => ({ m, s, id: mi + "." + si })));
  const priceOf = (p) => (p.s.best ? { odds: p.s.best.odds, book: p.s.best.provider } : { odds: Number(String(p.price || "").replace(",", ".")), book: p.book });
  const ready = (p) => priceOf(p).odds > 1 && priceOf(p).odds <= 1000 && !!priceOf(p).book;
  function draw() {
    $("at-chosen").hidden = !ev; $("at-find").hidden = !!ev; $("at-bets-box").hidden = !ev; $("at-text-box").hidden = $("at-side").hidden = !picks.length;
    if (!ev) return; $("at-chosen").innerHTML = "<div><b>" + esc(pair(ev)) + "</b><small>" + esc(ev.league) + ", " + esc(day(ev.start)) + '</small></div><button class="button secondary" type="button" id="at-change">Zmień mecz</button>';
    const every = flat(), names = [...new Set(every.map((x) => x.m.name).filter(Boolean))], words = plain($("at-bq").value).split(/\s+/).filter(Boolean);
    $("at-bf").hidden = every.length <= 11; $("at-bm").hidden = names.length < 2; $("at-bm").innerHTML = '<option value="">Wszystkie zakłady</option>' + names.map((n) => '<option' + (n === group ? " selected" : "") + ">" + esc(n) + "</option>").join("");
    const chosen = (x) => picks.some((p) => p.id === x.id), list = every.filter((x) => chosen(x) || ((!group || x.m.name === group) && words.every((w) => plain(name(x.m, x.s) + " " + (x.m.name || "")).includes(w)))), top = words.length || group ? 60 : 11, show = all ? list : list.filter((x, i) => i < top || chosen(x));
    if (every.length && !list.length) $("at-bets").innerHTML = '<div class="empty-state">Nie ma takiego zakładu w tym meczu.</div>';
    if (list.length) $("at-bets").innerHTML = '<div class="at-bets">' + show.map((x) => { const on = picks.find((p) => p.id === x.id); return '<div class="at-bet' + (on ? " on" : "") + '"><button type="button" data-bet="' + x.id + '" aria-pressed="' + !!on + '" title="' + esc(x.s.books.map((b) => (BOOK[b.provider] || b.provider) + " " + odds(b.current)).join(", ")) + '"><b>' + esc(name(x.m, x.s)) + "</b><small>" + (x.s.best ? odds(x.s.best.odds) + ", " + esc(BOOK[x.s.best.provider] || x.s.best.provider) : "brak kursu w bazie") + "</small></button>"
      + (on && !x.s.best ? '<div class="ed-row"><input inputmode="decimal" data-price="' + x.id + '" value="' + esc(on.price || "") + '" placeholder="Kurs" aria-label="Kurs"><select class="select" data-book="' + x.id + '" aria-label="Bukmacher">' + Object.entries(BOOK).map(([k, n]) => '<option value="' + k + '"' + (k === on.book ? " selected" : "") + ">" + n + "</option>").join("") + "</select></div>" : "") + "</div>"; }).join("") + "</div>" + (show.length < list.length ? '<button class="ed-link" type="button" id="at-all">Pokaż wszystkie zakłady (' + list.length + ")</button>" : "");
    side();
  }
  function side() {
    if (!picks.length) return; const text = $("at-text").value.trim(), started = Date.parse(ev.start) <= Date.now(), bad = picks.some((p) => !ready(p));
    $("at-cards").innerHTML = picks.map((p) => { const o = priceOf(p); return '<article class="ed-box at-card"><span>' + esc(ev.league) + "</span><h3>" + esc(name(p.m, p.s)) + "</h3><p>" + esc(pair(ev, " vs. ")) + "<small>" + esc(day(ev.start)) + "</small></p><div><b>" + (o.odds > 1 ? odds(o.odds) : "—") + "</b><span>" + esc(BOOK[o.book] || o.book || "") + "</span></div></article>"; }).join("");
    const books = Math.min(...picks.map((p) => p.s.books.length)), row = (ok, t) => '<li data-ok="' + ok + '">' + t + "</li>";
    $("at-checks").innerHTML = row(!started, started ? "Mecz już się zaczął" : "Mecz jeszcze się nie zaczął") + row(!bad, bad ? "Wpisz kurs i wybierz bukmachera" : books ? "Kurs od " + books + (books === 1 ? " bukmachera" : " bukmacherów") : "Kurs wpisany ręcznie")
      + (!text ? row(false, "Brak analizy. Typ wyjdzie bez uzasadnienia") : ai ? (ai.text === text ? row(!ai.warnings.length, ai.warnings.length ? "Analiza AI wymaga sprawdzenia" : "Liczby w analizie zgadzają się z danymi") : row(false, "Tekst zmieniony po szkicu AI. Sprawdź liczby")) : row(true, "Analiza wpisana ręcznie"));
    $("at-publish").textContent = picks.length > 1 ? "Opublikuj typy (" + picks.length + ")" : "Opublikuj typ"; $("at-publish").disabled = $("at-draft").disabled = busy || started || bad;
  }
  async function draftText() {
    const p = picks[0], b = $("at-ai"), mine = run; b.disabled = true; say($("at-ai-note"), "AI pisze analizę…");
    try {
      const d = await call("/admin/ai/tip-analysis", { body: tennis() ? { event_id: ev.id, market_key: p.m.market_key, selection_key: p.s.selection_key, line_value: p.m.line, odds: p.s.best?.odds ?? null, provider: p.s.best?.provider ?? null } : { sport, match_key: ev.id, market_key: p.m.market_key, selection_key: p.s.selection_key, line_value: p.s.line } });
      if (mine !== run || picks[0] !== p) return; $("at-text").value = d.text; ai = { text: d.text.trim(), warnings: d.warnings || [] };
      say($("at-ai-note"), "Na podstawie: " + (d.used?.join(", ") || "danych meczu") + ". " + (d.warnings?.length ? "Do sprawdzenia: " + d.warnings.join(". ") : "Liczby i nazwy sprawdzone."), d.warnings?.length); side();
    } catch (e) { if (mine === run) say($("at-ai-note"), e.code === "not_enough_data" && tennis() ? "Mamy za mało danych o tych zawodnikach. Napisz analizę ręcznie." : e.message, true); } finally { b.disabled = false; }
  }
  async function submit(publish) {
    if (busy) return; busy = true; side(); const done = [], failed = [], analysis = $("at-text").value.trim() || null;
    for (const p of [...picks]) {
      const label = name(p.m, p.s);
      try {
        let dup;
        if (tennis()) {
          const r = await call("/admin/tips", { body: { event_id: ev.id, source_model_family: "manual", tip_type: "standard", market_key: p.m.market_key, selection_key: p.s.selection_key, line_value: p.m.line, access_tier: "premium", analysis_text: analysis,
            publication_snapshot: { odds: p.s.best.odds, odds_source: p.s.best.provider, odds_observed_at: new Date().toISOString(), canonical_market_id: p.m.market_key, selection_label: label, source: "admin_manual" }, idempotency_key: "manual:" + ev.id + ":" + p.m.market_key + ":" + (p.m.line ?? "") + ":" + p.s.selection_key } });
          dup = r.duplicate; if (publish && r.tip?.status === "draft") { if (dup && analysis) await call("/admin/tips/" + r.tip.id, { method: "PATCH", body: { analysis_text: analysis } }); await call("/admin/tips/" + r.tip.id + "/publish", { body: {} }); dup = false; }
        } else {
          const o = priceOf(p), r = await call("/admin/tips/sport", { body: { sport, match_key: ev.id, market_key: p.m.market_key, selection_key: p.s.selection_key, line_value: p.s.line, access_tier: "premium", analysis_text: analysis, publish, ...(p.s.best ? {} : { odds: o.odds, odds_source: o.book }) } }); dup = r.duplicate;
        }
        done.push(label + (dup ? " (był już na liście)" : "")); picks = picks.filter((x) => x !== p);
      } catch (e) { failed.push(label + ": " + e.message); }
    }
    busy = false; if (!failed.length) { ev = null; picks = []; ai = null; $("at-text").value = ""; loadMatches(); } draw(); side();
    msg((done.length ? (publish ? "Opublikowano: " : "Zapisano szkic: ") + done.join(", ") + ". " : "") + (failed.length ? "Nie udało się. " + failed.join(" ") : ""), failed.length); $("at-message").scrollIntoView({ block: "nearest" });
  }
  document.addEventListener("click", (e) => {
    const t = e.target; if (!t.closest?.("#view-add-tip")) return; const b = t.closest("button"); if (!b) return; const d = b.dataset;
    if (d.sport) { if (d.sport === sport && !ev) return; sport = d.sport; matches = []; ev = null; picks = []; markets = []; run++; $("at-q").value = ""; msg(""); drawSports(); draw(); return loadMatches(); }
    if (d.match) return choose(d.match); if (d.retry === "matches") return loadMatches(); if (d.retry === "markets") return choose(String(ev.id));
    if (b.id === "at-change") { ev = null; picks = []; run++; draw(); return matches.length ? drawMatches() : loadMatches(); }
    if (b.id === "at-all") { all = true; return draw(); }
    if (d.bet) { const i = picks.findIndex((p) => p.id === d.bet), first = !picks.length; if (i >= 0) picks.splice(i, 1); else { const x = flat().find((f) => f.id === d.bet); picks.push({ ...x, book: "sts", price: "" }); } draw(); if (first) $("at-text-box").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); return; }
    if (b.id === "at-ai") return draftText(); if (b.id === "at-publish") return submit(true); if (b.id === "at-draft") return submit(false);
  });
  document.addEventListener("input", (e) => { const t = e.target; if (t.id === "at-bq") { all = false; draw(); } if (t.id === "at-q") { clearTimeout(timer); timer = setTimeout(() => (tennis() ? loadMatches() : drawMatches()), tennis() ? 300 : 0); } if (t.id === "at-text") side(); if (t.dataset?.price) { picks.find((p) => p.id === t.dataset.price).price = t.value; side(); } });
  document.addEventListener("change", (e) => { const t = e.target; if (t.id === "at-bm") { group = t.value; all = false; return draw(); } if (t.dataset?.book && t.closest("#view-add-tip")) { picks.find((p) => p.id === t.dataset.book).book = t.value; side(); } });
  document.querySelector('[data-view="add-tip"]')?.addEventListener("click", () => { drawSports(); if (!ev) { if (!tennis()) matches = []; loadMatches(); } });
})();
