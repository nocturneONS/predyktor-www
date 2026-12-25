"use strict";
// Panel admina — Płatności (25.12.2026): zamówienia Premium, wpłaty, zgody i ręczne sprawdzanie. Dane: /admin/billing/* (tylko admin).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev", LIMIT = 11137.5;
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const when = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"; };
  const PLAN = { month: "Miesiąc", year: "Rok", lifetime: "Dożywotni" };
  const STATUS = { pending: "Czeka na wpłatę", confirming: "Potwierdzanie", partially_paid: "Niepełna wpłata", paid: "Opłacone", expired: "Wygasło", manual_review: "Do sprawdzenia" };
  const REVIEW = { wrong_asset: "Wpłata w innej walucie albo sieci", overpaid: "Nadpłata", underpaid: "Niedopłata po terminie", already_lifetime: "Konto ma już Premium dożywotni", account_deleted: "Konto zostało usunięte", reorg_after_paid: "Wpłata zniknęła z sieci po nadaniu Premium" };
  const EVENT = { created: "Zamówienie utworzone", transfer_detected: "Wpłata wykryta", transfer_confirmed: "Wpłata potwierdzona", transfer_reorged: "Wpłata zniknęła z sieci", status: "Zmiana statusu", paid: "Premium nadane", paid_order_changed: "Zmiana po opłaceniu", referral_reward_failed: "Nagroda za polecenie nie powiodła się", admin_grant: "Premium nadane ręcznie", admin_close: "Sprawdzone przez admina", confirmation_sent: "E-mail z potwierdzeniem wysłany", confirmation_failed: "E-mail z potwierdzeniem nie wyszedł" };
  const TRANSFER = { detected: "wykryta", confirmed: "potwierdzona", reorged: "zniknęła z sieci" };
  const NETWORK = { polygon: "Polygon", arbitrum: "Arbitrum One", base: "Base", "polygon-amoy": "Polygon Amoy (test)", "arbitrum-sepolia": "Arbitrum Sepolia (test)", "base-sepolia": "Base Sepolia (test)" };
  const EXPLORER = { 137: "https://polygonscan.com", 42161: "https://arbiscan.io", 8453: "https://basescan.org", 80002: "https://amoy.polygonscan.com", 421614: "https://sepolia.arbiscan.io", 84532: "https://sepolia.basescan.org" };
  let rows = [], open = null, run = 0;

  async function call(path, body) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { cache: "no-store", method: body ? "POST" : "GET", headers: { accept: "application/json", authorization: "Bearer " + s.access_token, ...(body && { "content-type": "application/json" }) }, body: body && JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = Error(d?.error?.message || "Błąd API (" + r.status + ")"); e.status = r.status; throw e; } return d;
  }
  const needs = (o) => o.review_reason && !o.reviewed_at;
  const tile = (label, value, hint) => '<div class="metric"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong><small>' + esc(hint) + '</small></div>';

  // Kasa: pierwsze adresy z klucza publicznego. Porównuje się je z ekranem Trezora, zanim klienci zaczną płacić.
  async function wallet() {
    const host = $("bl-wallet"); if (!host) return;
    try {
      const d = await call("/admin/billing/wallet"), mode = { off: "Płatności są wyłączone.", admin: "Próba: płatności widzi tylko admin.", all: "Płatności są włączone dla wszystkich." }[d.mode];
      host.innerHTML = '<h3>Kasa</h3><p class="review-meta">' + esc(mode) + '</p>' + (d.problem === "missing" ? '<p>Klucz publiczny kasy nie jest jeszcze wpisany.</p>' : d.problem ? '<p style="color:var(--down)">Klucz publiczny kasy jest nieprawidłowy. Wpisz klucz konta m/44\'/60\'/0\', zaczyna się od „xpub”.</p>'
        : '<p>Porównaj te adresy z ekranem Trezora Model T. Jeśli choć jeden się różni, nie włączaj płatności.</p><ol class="bl-wallet">' + d.addresses.map((a) => '<li><span class="bl-mono">' + esc(a.address) + '</span><br><small class="review-meta">' + esc(a.path) + '</small></li>').join("") + '</ol>');
    } catch (e) { host.innerHTML = '<p class="review-meta">' + esc(e.message) + '</p>'; }
  }
  async function load() {
    const list = $("bl-list"), msg = $("bl-message"), n = ++run; if (!list) return;
    const h = $("page-title"); if (h) h.textContent = "Płatności";
    msg.textContent = "Ładowanie…"; wallet();
    try {
      const d = await call("/admin/billing/orders?filter=" + encodeURIComponent($("bl-filter").value) + "&q=" + encodeURIComponent($("bl-q").value.trim())); if (n !== run) return;
      rows = d.orders; const s = d.summary; $("billing-review-count").textContent = s.review; msg.textContent = rows.length === 200 ? "Pokazujemy 200 najnowszych. Użyj wyszukiwania, żeby znaleźć starsze." : "";
      $("bl-summary").innerHTML = '<div class="metric-grid bl-metrics">' + tile("Do sprawdzenia", s.review, "zamówienia, które czekają na Twoją decyzję") + tile("Opłacone w tym kwartale", s.quarter_count, "zamówień")
        + tile("Sprzedaż w tym kwartale", s.quarter_usd.replace(".", ",") + " $", "Limit bez firmy w 2027 r. to " + LIMIT.toLocaleString("pl-PL", { minimumFractionDigits: 2 }) + " zł na kwartał. Kwotę w złotych policz z księgowym.") + '</div>'
        // Kopia powstaje co 6 godzin; po 13 godzinach ciszy coś jest nie tak.
        + '<p class="review-meta"' + (Date.now() - Date.parse(s.last_backup_at || 0) > 13 * 3600e3 ? ' style="color:var(--down)">Uwaga: brak świeżej kopii księgi. ' : '>') + 'Ostatnia kopia księgi poza bazą: ' + esc(when(s.last_backup_at)) + '</p>'
        + (s.unconfirmed ? '<p class="review-meta" style="color:var(--down)">Bez e-maila z potwierdzeniem: ' + esc(s.unconfirmed) + '. Kolejne próby robią się same co 6 godzin.</p>' : "");
      draw();
    } catch (e) { if (n !== run) return; rows = []; list.innerHTML = $("bl-summary").innerHTML = ""; $("billing-review-count").textContent = "0"; msg.textContent = e.status === 404 ? "Płatności są wyłączone. Lista pojawi się po ich uruchomieniu." : e.message; }
  }
  function draw() {
    $("bl-list").innerHTML = rows.length ? '<table class="table"><thead><tr><th>Klient</th><th>Plan</th><th>Kwota</th><th>Dotarło</th><th>Status</th><th>Utworzone</th><th></th></tr></thead><tbody>'
      + rows.map((o) => '<tr><td>' + esc(o.nickname || "bez pseudonimu") + '<br><small class="review-meta">' + esc(o.email || "konto usunięte") + '</small></td><td>' + esc(PLAN[o.plan] || o.plan) + '</td><td>' + esc(o.amount + " " + o.symbol) + '<br><small class="review-meta">' + esc(NETWORK[o.network] || o.network) + '</small></td><td>' + esc(o.received) + '</td><td><span class="pill' + (needs(o) ? " warning" : o.status === "paid" ? " pick-premium" : "") + '">' + esc(STATUS[o.status] || o.status) + '</span>'
        + (o.review_reason ? '<br><small class="review-meta">' + esc(REVIEW[o.review_reason] || o.review_reason) + (o.reviewed_at ? ", sprawdzone" : "") + '</small>' : "") + (o.late ? '<br><small class="review-meta">Wpłata po terminie</small>' : "") + '</td><td>' + esc(when(o.created_at)) + '</td><td><button type="button" class="button secondary" data-bl-open="' + esc(o.id) + '" aria-expanded="' + (open === o.id) + '">' + (open === o.id ? "Zwiń" : "Szczegóły") + '</button></td></tr>'
        + (open === o.id ? '<tr class="bl-detail"><td colspan="7"><div id="bl-detail"><p class="review-meta">Ładowanie…</p></div></td></tr>' : "")).join("") + '</tbody></table>'
      : '<p class="placeholder">' + ($("bl-q").value.trim() ? "Nic nie znaleziono." : $("bl-filter").value === "review" ? "Nic nie czeka na sprawdzenie." : "Brak zamówień.") + '</p>';
    if (open && rows.some((o) => o.id === open)) detail(open);
  }
  async function detail(id) {
    const o = rows.find((x) => x.id === id);
    try {
      const d = await call("/admin/billing/orders/" + id), host = $("bl-detail"); if (!host || open !== id) return;
      const tx = (t) => { const base = EXPLORER[t.chain_id], short = esc(t.tx_hash.slice(0, 10) + "…" + t.tx_hash.slice(-6)); return base && /^0x[0-9a-f]{64}$/.test(t.tx_hash) ? '<a href="' + base + "/tx/" + t.tx_hash + '" target="_blank" rel="noopener noreferrer">' + short + '</a>' : short; };
      const canGrant = o.status !== "paid" && d.transfers.some((t) => t.status === "confirmed");
      host.innerHTML = '<div class="bl-cols"><div><h3>Zamówienie</h3><dl><dt>Numer</dt><dd class="bl-mono">' + esc(o.id) + '</dd><dt>Adres wpłaty nr ' + esc(o.address_index) + '</dt><dd class="bl-mono">' + esc(o.address) + '</dd><dt>Ważne do</dt><dd>' + esc(when(o.expires_at)) + '</dd><dt>Opłacone</dt><dd>' + esc(when(o.paid_at)) + '</dd></dl>'
        + '<h3>Wpłaty</h3>' + (d.transfers.length ? '<ul>' + d.transfers.map((t) => '<li>' + esc(t.amount + " " + (t.symbol || "?") + ", " + (NETWORK[t.network] || "sieć " + t.chain_id) + ", " + TRANSFER[t.status]) + (t.kind === "wrong_asset" ? " (inna waluta albo sieć)" : "") + '<br><small class="review-meta">' + esc(when(t.block_time)) + ' · ' + tx(t) + '</small></li>').join("") + '</ul>' : '<p class="review-meta">Brak wpłat.</p>') + '</div>'
        + '<div><h3>Zgody klienta</h3>' + (d.consents.length ? '<ul>' + d.consents.map((c) => '<li><b>' + (c.kind === "terms" ? "Regulamin" : "Dostarczenie przed upływem 14 dni") + '</b><br><small class="review-meta">' + esc(when(c.accepted_at) + " · wersja " + c.version + " · język " + c.lang) + '</small>' + (c.body ? '<br><span class="bl-quote">' + esc(c.body) + '</span>' : "") + '</li>').join("") + '</ul>' : '<p class="review-meta">Brak zapisanych zgód.</p>')
        + '<h3>E-mail z potwierdzeniem</h3><p class="review-meta">' + (d.confirmation?.sent_at ? "Wysłany " + esc(when(d.confirmation.sent_at)) : d.confirmation ? "Nie wyszedł, prób: " + esc(d.confirmation.attempts) + (d.confirmation.last_error ? " (" + esc(d.confirmation.last_error) + ")" : "") : "Jeszcze niewysłany.") + '</p>'
        + '<h3>Historia</h3><ul>' + d.events.map((e) => '<li>' + esc(EVENT[e.type] || e.type) + (e.data?.note ? ": " + esc(e.data.note) : "") + ' <small class="review-meta">' + esc(when(e.created_at)) + '</small></li>').join("") + '</ul></div></div>'
        + (needs(o) || canGrant ? '<form class="bl-form" id="bl-form"><label>Powód decyzji<input type="text" id="bl-note" maxlength="500" required autocomplete="off"></label><div class="news-admin-actions">' + (needs(o) ? '<button type="submit" class="button secondary" value="close">Oznacz jako sprawdzone</button>' : "") + (canGrant ? '<button type="submit" class="button primary" value="grant">Nadaj Premium</button>' : "") + '</div><p class="review-meta" id="bl-form-msg" role="status">„Sprawdzone” nie zmienia dostępu klienta. Zwrotu pieniędzy panel nie wysyła: robisz go sam z Trezora.</p></form>'
          : o.reviewed_at ? '<p class="review-meta">Sprawdzone ' + esc(when(o.reviewed_at)) + ": " + esc(o.review_note) + '</p>' : "");
      $("bl-form")?.addEventListener("submit", (e) => { e.preventDefault(); decide(id, e.submitter?.value); });
    } catch (e) { const host = $("bl-detail"); if (host && open === id) host.innerHTML = '<p class="review-meta">' + esc(e.message) + '</p>'; }
  }
  async function decide(id, action) {
    const o = rows.find((x) => x.id === id), note = $("bl-note").value.trim(), msg = $("bl-form-msg"), buttons = [...$("bl-form").querySelectorAll("button")];
    if (!action || !note) { msg.textContent = "Wpisz krótki powód."; return; }
    if (action === "grant" && !confirm("Nadać Premium (" + (PLAN[o.plan] || o.plan) + ") klientowi " + (o.email || o.id) + "? Dotarło " + o.received + " z " + o.amount + " " + o.symbol + ".")) return;
    buttons.forEach((b) => { b.disabled = true; }); msg.textContent = "Zapisywanie…";
    try { await call("/admin/billing/orders/" + id + "/resolve", { action, note }); open = null; await load(); $("bl-message").textContent = action === "grant" ? "Premium nadane." : "Oznaczono jako sprawdzone."; }
    catch (e) { msg.textContent = e.message; buttons.forEach((b) => { b.disabled = false; }); }
  }
  let typing = null;
  document.addEventListener("click", (e) => {
    if (e.target.closest('.nav-item[data-view="billing"]') || e.target.closest("#bl-refresh")) load();
    const b = e.target.closest("[data-bl-open]"); if (b) { open = open === b.dataset.blOpen ? null : b.dataset.blOpen; draw(); document.querySelector('[data-bl-open="' + b.dataset.blOpen + '"]')?.focus(); }
  });
  document.addEventListener("change", (e) => { if (e.target.id === "bl-filter") load(); });
  document.addEventListener("input", (e) => { if (e.target.id === "bl-q") { clearTimeout(typing); typing = setTimeout(load, 400); } });
})();
