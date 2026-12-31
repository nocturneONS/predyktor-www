"use strict";
// Redakcja → Typy → Lista typów (25.12.2026, etap 1D): szkice, opublikowane, rozliczone i wycofane. Każda zmiana opublikowanego typu i każde rozliczenie zostają w historii.
(() => {
  const { call, esc, $, day, odds, say, plain, SPORT, BOOK, error, loading } = window.OwlAdmin;
  const STATUS = { draft: "Szkic", published: "Opublikowany", settled: "Rozliczony", void: "Unieważniony", withdrawn: "Wycofany" }, RESULT = { won: "Trafiony", lost: "Nietrafiony", void: "Zwrot", unresolved: "Nierozstrzygnięty" };
  let rows = [], tab = "all", failed = null, loaded = false, open = null; const msg = (t, e) => say($("tl-message"), t, e);
  const group = (t) => (t.status === "void" ? "withdrawn" : t.status), last = (v) => String(v || "").trim().split(/\s+/).pop();
  function label(t) {
    if (t.publication_snapshot?.selection_label && t.sport !== "tennis") return t.publication_snapshot.selection_label; const k = String(t.selection_key), m = String(t.market_key), line = t.line_value == null ? "" : String(Number(t.line_value)).replace(".", ",");
    if (k === "player_a") return last(t.player_a) + " wygra"; if (k === "player_b") return last(t.player_b) + " wygra"; if (/^(over|under)$/.test(k) && line) return (k === "over" ? "Powyżej " : "Poniżej ") + line + (/SETS/.test(m) ? " seta" : /GAMES/.test(m) ? " gema" : "");
    return t.publication_snapshot?.selection_label || k;
  }
  async function load() {
    const host = $("tl-list"); if (!host) return; if (!loaded) host.innerHTML = loading;
    try { rows = (await call("/admin/tips?status=all&limit=200")).tips || []; failed = null; } catch (e) { failed = e.message; }
    loaded = true; draw();
    try { community(await call("/admin/community")); } catch { $("tl-cs").textContent = "Nie udało się pobrać progu."; }
  }
  // Próg typów społeczności działa od razu: po zapisie serwer sprawdza zakłady, które już go spełniają.
  function community(c) { if (document.activeElement?.id !== "tl-min") $("tl-min").value = c.min_votes; if (document.activeElement?.id !== "tl-share") $("tl-share").value = c.min_share; $("tl-cs").textContent = "Trafione " + c.won + ", nietrafione " + c.lost + ", zwroty " + c.void + "."; }
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "tl-comm") return; e.preventDefault(); const b = e.target.querySelector("button"); b.disabled = true;
    try { const c = await call("/admin/community", { method: "PUT", body: { min_votes: Number($("tl-min").value), min_share: Number($("tl-share").value) } }); $("tl-min").value = c.min_votes; $("tl-share").value = c.min_share; await load(); msg("Zapisane: co najmniej " + c.min_votes + " głosów i " + c.min_share + "% po jednej stronie."); } catch (x) { msg(x.message, true); } finally { b.disabled = false; }
  });
  function forms(t) {
    if (open?.id !== t.id) return ""; const area = '<label class="ed-field">Analiza<textarea class="tl-text" rows="7" maxlength="4000">' + esc(t.analysis_text || "") + "</textarea></label>", end = (text, kind = "primary") => '<div class="ed-row"><button class="button ' + kind + '" type="button" data-do="save">' + text + '</button><button class="button secondary" type="button" data-do="close">Anuluj</button></div>';
    if (open.what === "text") return '<div class="tl-form">' + area + (t.status === "draft" ? end("Zapisz szkic") : '<label class="ed-field">Powód zmiany, widoczny w historii<input class="tl-reason" maxlength="500"></label>' + end("Zapisz zmianę")) + "</div>";
    if (open.what === "withdraw") return '<div class="tl-form"><label class="ed-field">Powód wycofania, widoczny w historii typów<input class="tl-reason" maxlength="500"></label>' + end("Wycofaj typ") + "</div>";
    return '<div class="tl-form"><p class="ed-dim">Typy rozliczają się same po wynikach. Ręcznie tylko wtedy, gdy wynik jest niepewny albo błędny.</p><div class="tl-cols"><label class="ed-field">Wynik typu<select class="select tl-result"><option value="won">Trafiony</option><option value="lost">Nietrafiony</option><option value="void">Zwrot</option><option value="unresolved">Nierozstrzygnięty</option></select></label><label class="ed-field tl-void" hidden>Powód zwrotu<select class="select tl-void-reason"><option value="retirement">Krecz</option><option value="walkover">Walkower</option><option value="cancelled">Mecz odwołany</option><option value="other">Inny</option></select></label><label class="ed-field">Skąd znasz wynik<input class="tl-source" maxlength="80" placeholder="np. strona ATP"></label></div><label class="ed-field">Uwagi, niewymagane<input class="tl-reason" maxlength="500"></label>' + end(t.settlement_result ? "Popraw rozliczenie" : "Rozlicz") + "</div>";
  }
  function draw() {
    for (const b of document.querySelectorAll("#tl-tabs [data-tab]")) { b.setAttribute("aria-pressed", String(b.dataset.tab === tab)); b.querySelector("span").textContent = failed && !rows.length ? "" : rows.filter((t) => b.dataset.tab === "all" || group(t) === b.dataset.tab).length; }
    const host = $("tl-list"); if (failed && !rows.length) { host.innerHTML = error(failed, "tips"); return; }
    const q = plain($("tl-q").value).split(/\s+/).filter(Boolean), sport = $("tl-sport").value, list = rows.filter((t) => (tab === "all" || group(t) === tab) && (!sport || t.sport === sport) && q.every((w) => plain([t.player_a, t.player_b, t.tournament_name, t.competition_label, label(t)].join(" ")).includes(w)));
    if (!list.length) { host.innerHTML = '<div class="empty-state">' + (q.length || sport ? 'Nic nie pasuje do wyszukiwania i filtrów. <button class="ed-link" type="button" id="tl-clear">Wyczyść</button>' : tab === "all" ? "Nie ma jeszcze żadnych typów." : "Brak typów w tym stanie.") + "</div>"; return; }
    host.innerHTML = '<div class="tl-list">' + list.map((t) => { const s = t.publication_snapshot || {}, future = Date.parse(t.scheduled_at) > Date.now(), res = t.settlement_result, link = (what, text, main) => '<button class="ed-link' + (main ? " main" : "") + '" type="button" data-open="' + what + '">' + text + "</button>";
      return '<article class="ed-box tl-item" data-id="' + esc(t.id) + '"><div class="tl-top"><div><b>' + esc(label(t)) + (s.source === "community" ? ' <span class="ed-state">Społeczność' + (s.community_side === "down" ? ": NIE" : "") + "</span>" : "") + "</b><span>" + esc(t.player_a || "") + " – " + esc(t.player_b || "") + "</span><small>" + esc(SPORT[t.sport] || t.sport) + ", " + esc(t.tournament_name || t.competition_label || "") + ", " + esc(day(t.scheduled_at)) + '</small></div><div class="tl-right"><span class="ed-state" data-state="' + (res || t.status) + '">' + esc(t.status === "settled" ? RESULT[res] || "Rozliczony" : STATUS[t.status] || t.status) + "</span><b>" + odds(typeof s.odds === "number" || typeof s.odds === "string" ? s.odds : null) + "</b><small>" + esc(BOOK[s.odds_source] || "") + "</small></div></div>"
        + (t.analysis_text && open?.id !== t.id ? '<p class="tl-an">' + esc(t.analysis_text) + "</p>" : "") + (open?.id === t.id ? forms(t) : '<div class="ed-acts">' + (t.status === "draft" && future ? '<button class="ed-link main" type="button" data-do="publish">Opublikuj</button>' : "") + (t.status === "draft" || (t.status === "published" && future) ? link("text", t.analysis_text ? "Popraw analizę" : "Dodaj analizę") : "") + (["published", "settled"].includes(t.status) && !future ? link("settle", res ? "Popraw rozliczenie" : "Rozlicz ręcznie") : "") + (["draft", "published"].includes(t.status) ? link("withdraw", "Wycofaj") : "") + "</div>") + "</article>"; }).join("") + "</div>";
  }
  async function act(b, t, box) {
    const reason = box.querySelector(".tl-reason")?.value.trim(); let done;
    if (b.dataset.do === "publish") { await call("/admin/tips/" + t.id + "/publish", { body: {} }); done = "Typ opublikowany."; }
    else if (open.what === "text") {
      const text = box.querySelector(".tl-text").value.trim(); if (t.status !== "draft" && !reason) throw Error("Wpisz powód zmiany.");
      if (t.status === "draft") await call("/admin/tips/" + t.id, { method: "PATCH", body: { analysis_text: text } }); else await call("/admin/tips/" + t.id + "/correction", { body: { changes: { analysis_text: text || null }, reason } }); done = "Analiza zapisana.";
    } else if (open.what === "withdraw") { if (!reason) throw Error("Wpisz powód wycofania."); await call("/admin/tips/" + t.id + "/withdraw", { body: { reason } }); done = "Typ wycofany."; }
    else {
      const result = box.querySelector(".tl-result").value, source = box.querySelector(".tl-source").value.trim(); if (!source) throw Error("Podaj, skąd znasz wynik.");
      if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Potwierdź: " + RESULT[result].toLowerCase(); return null; }
      await call("/admin/tips/" + t.id + "/settlement", { body: { result, source, reason: reason || null, official_result: {}, ...(result === "void" ? { void_reason: box.querySelector(".tl-void-reason").value } : {}) } }); done = "Rozliczenie zapisane.";
    }
    return done;
  }
  document.addEventListener("click", async (e) => {
    const t = e.target; if (!t.closest?.("#view-published-tips")) return; const b = t.closest("button"); if (!b) return; const d = b.dataset;
    if (d.retry) { loaded = false; return load(); } if (b.id === "tl-refresh") return load(); if (b.id === "tl-clear") { $("tl-q").value = $("tl-sport").value = ""; return draw(); }
    if (d.tab) { tab = d.tab; open = null; msg(""); return draw(); }
    const box = b.closest("[data-id]"), tip = rows.find((x) => x.id === box?.dataset.id); if (!tip) return;
    if (d.open) { open = { id: tip.id, what: d.open }; msg(""); draw(); document.querySelector('[data-id="' + CSS.escape(tip.id) + '"] :is(textarea,input,select)')?.focus(); return; }
    if (d.do === "close") { open = null; return draw(); }
    b.disabled = true; try { const done = await act(b, tip, box); if (done) { open = null; await load(); msg(done); } } catch (x) { msg(x.message, true); } finally { b.disabled = false; }
  });
  document.addEventListener("change", (e) => { const t = e.target; if (t.id === "tl-sport") return draw(); if (t.classList?.contains("tl-result")) { const f = t.closest(".tl-form"), s = f.querySelector('[data-do="save"]'); f.querySelector(".tl-void").hidden = t.value !== "void"; if (s.dataset.sure) { delete s.dataset.sure; s.textContent = "Rozlicz"; } } });
  document.addEventListener("input", (e) => { if (e.target.id === "tl-q") draw(); });
  document.querySelector('[data-view="published-tips"]')?.addEventListener("click", load);
})();
