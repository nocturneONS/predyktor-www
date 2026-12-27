"use strict";
// Zakup Premium w stablecoinach (Etap 10, 25.12.2026). Adresy: #premium, #checkout-<plan>, #order-<id>.
// Cenę, kwotę i adres wpłaty podaje serwer; strona niczego nie liczy. Bez włączonych płatności (404) zostaje „Wkrótce”.
{
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PLAN_NAME = { month: "Premium monthly", year: "Premium yearly", lifetime: "Premium lifetime" };
  const PLAN_TIME = { month: "30 days of Premium", year: "365 days of Premium", lifetime: "Premium with no end date" };
  const NETWORK = { polygon: "Polygon", arbitrum: "Arbitrum One", base: "Base", "polygon-amoy": "Polygon Amoy", "arbitrum-sepolia": "Arbitrum Sepolia", "base-sepolia": "Base Sepolia" };
  const ERRORS = { already_lifetime: "You already have lifetime Premium.", too_many_orders: "You have too many open orders. Finish one of them or try again later.",
    asset_unavailable: "This currency is not available on this network right now. Choose another one.", plan_unavailable: "This plan is not available right now.", statement_outdated: "The consent text has changed. Read it and tick the box again.", consent_required: "Tick the consent box to place the order." };
  const OPEN = new Set(["pending", "confirming", "partially_paid"]);
  let ctx = null, enabled = null, options = null, pick = null, agreed = false, order = null, poll = null, clock = null, token = 0;

  const optionsPath = () => "/billing/options?lang=" + (document.documentElement.lang || "pl").slice(0, 2);
  // Link prowadzi do tej wersji językowej, którą serwer zapisze przy zamówieniu.
  const termsPath = () => (/^[a-z]{2}$/.test(options.terms.lang) && options.terms.lang !== "pl" ? "/" + options.terms.lang : "") + "/terms/";
  const privacyPath = () => { const l = document.documentElement.dataset.lang || document.documentElement.lang; return (l && l !== "pl" ? "/" + l : "") + "/privacy/"; };
  const network = (id) => NETWORK[id] || id;
  const usd = (cents) => (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100)) + " $";
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const host = () => $("#vip-view");
  const active = (t) => t === token;
  function stop() { token++; clearTimeout(poll); clearInterval(clock); poll = clock = null; return token; }

  /** 404 = płatności wyłączone, 401 = włączone, ale trzeba się zalogować. Przy innym błędzie nie obiecujemy zakupu. */
  async function available() {
    if (enabled !== null) return enabled;
    try { await ctx.request(optionsPath()).then((o) => { options = o; }); enabled = true; }
    catch (e) { if (e.status === 401) enabled = true; else if (e.status === 404) enabled = false; else return false; }
    return enabled;
  }
  const shell = (inner) => "<div class=\"co\"><a class=\"co-back\" href=\"#premium\"><span aria-hidden=\"true\">←</span> Premium plans</a>" + inner + '</div>';
  const message = (title, text, extra = "") => shell('<section class="co-card"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' + extra + '</section>');

  // ---------- wybór waluty i sieci ----------
  async function showCheckout(plan) {
    const t = stop();
    if (!ctx.signedIn()) { ctx.login("#checkout-" + plan); return; }
    host().innerHTML = shell("<section class=\"co-card\" aria-busy=\"true\"><p role=\"status\">Loading…</p></section>");
    const on = await available(); if (!active(t)) return;
    if (on && !options) { try { options = await ctx.request(optionsPath()); } catch { /* komunikat niżej */ } if (!active(t)) return; }
    const p = options?.plans?.find((x) => x.code === plan);
    if (!on || !p || !options.assets.length || !options.consent?.text || !options.terms) { host().innerHTML = message("Purchases are not available right now", "Try again later."); return; }
    pick = options.assets.some((a) => a.id === pick) ? pick : options.assets[0].id; agreed = false;
    renderCheckout(p);
  }
  function renderCheckout(p) {
    const chosen = options.assets.find((a) => a.id === pick), symbols = [...new Set(options.assets.map((a) => a.symbol))];
    const choice = (name, label, items) => '<fieldset class="co-pick"><legend>' + label + '</legend><div>' + items.map((i) => '<label><input type="radio" name="' + name + '" value="' + esc(i.value) + '"' + (i.on ? " checked" : "") + '><span>' + esc(i.text) + '</span></label>').join("") + '</div></fieldset>';
    host().innerHTML = shell('<section class="co-card"><h1>' + esc(PLAN_NAME[p.code]) + '</h1><p class="co-sum"><b>' + usd(p.price_cents) + '</b><span>' + esc(PLAN_TIME[p.code]) + '</span></p>'
      + '<form id="co-form">' + choice("symbol", "Currency", symbols.map((s) => ({ value: s, text: s, on: s === chosen.symbol })))
      + choice("asset", "Network", options.assets.filter((a) => a.symbol === chosen.symbol).map((a) => ({ value: a.id, text: network(a.network), on: a.id === pick })))
      + "<p class=\"co-note\">Choose the network you will really send from. You can pay from your own wallet or from an exchange.</p>"
      // Treść zgody przychodzi z serwera, bo dokładnie tę treść i wersję zapisujemy przy zamówieniu. Pole nigdy nie jest zaznaczone z góry.
      + '<label class="co-consent"><input type="checkbox" id="co-consent"' + (agreed ? " checked" : "") + ' aria-describedby="co-err"><span lang="' + esc(options.consent.lang) + '">' + esc(options.consent.text) + '</span></label>'
      + "<p class=\"co-note\">By placing the order, you accept the <a href=\"" + termsPath() + "\" target=\"_blank\" rel=\"noopener\">Terms of Service</a>. How we use your data: <a href=\"" + privacyPath() + "\" target=\"_blank\" rel=\"noopener\">Privacy Policy</a>.</p>"
      + "<p class=\"co-err\" id=\"co-err\" role=\"alert\"></p><button type=\"submit\" class=\"plan-btn main\">Order with obligation to pay</button></form>"
      + "<p class=\"co-note\">This is a one-time payment and it does not renew itself. If you already have Premium, we add the new period to the current one.</p></section>");
    const form = $("#co-form");
    form.addEventListener("change", (e) => {
      const name = e.target.name;
      if (name === "symbol") { const before = options.assets.find((a) => a.id === pick).network, same = options.assets.filter((a) => a.symbol === e.target.value); pick = (same.find((a) => a.network === before) || same[0]).id; renderCheckout(p); $('#co-form input[name="symbol"]:checked')?.focus(); }
      else if (name === "asset") pick = e.target.value;
      else if (e.target.id === "co-consent") { agreed = e.target.checked; e.target.removeAttribute("aria-invalid"); $("#co-err").textContent = ""; }
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); const b = form.querySelector("button"), t = token; if (b.disabled) return;
      if (!$("#co-consent").checked) { $("#co-err").textContent = ERRORS.consent_required; $("#co-consent").setAttribute("aria-invalid", "true"); $("#co-consent").focus(); return; }
      b.disabled = true; b.textContent = "Creating the order…"; $("#co-err").textContent = "";
      try { const r = await ctx.request("/billing/orders", { method: "POST", body: { plan: p.code, asset: pick, consent: true, consent_version: options.consent.version, terms_version: options.terms.version, lang: options.consent.lang } }); if (!active(t)) return; order = r.order; location.hash = "order-" + order.id; }
      catch (err) {
        if (!active(t)) return;
        if (err.code === "statement_outdated") { options = null; await showCheckout(p.code); if ($("#co-err")) $("#co-err").textContent = ERRORS[err.code]; return; }
        $("#co-err").textContent = ERRORS[err.code] || "The order could not be created. Try again."; b.disabled = false; b.textContent = "Order with obligation to pay"; }
    });
  }

  // ---------- zamówienie ----------
  async function showOrder(id) {
    const t = stop();
    if (!ctx.signedIn()) { ctx.login("#order-" + id); return; }
    if (order?.id === id) renderOrder();
    else { order = null; host().innerHTML = shell("<section class=\"co-card\" aria-busy=\"true\"><p role=\"status\">Loading…</p></section>"); }
    refresh(id, t);
  }
  async function refresh(id, t) {
    clearTimeout(poll);
    let failed = false;
    try {
      const next = (await ctx.request("/billing/orders/" + id)).order; if (!active(t)) return;
      const changed = !order || ["status", "received", "expires_at"].some((k) => order[k] !== next[k]), paid = order && order.status !== "paid" && next.status === "paid";
      order = next; if (changed) renderOrder(); if (paid) ctx.refreshProfile();
    } catch (e) {
      if (!active(t)) return; failed = true;
      if (e.status === 404) { host().innerHTML = message("There is no such order", "Check that you are signed in to the right account."); return; }
      if (!order) host().innerHTML = message("The order could not be loaded", "We will try again in a moment. If you have already sent the payment, it will not get lost.");
    }
    if (!failed && order.status === "paid") return;
    const fast = order && OPEN.has(order.status);
    poll = setTimeout(() => refresh(id, t), document.hidden ? 60000 : failed ? 20000 : fast ? 10000 : 60000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && poll && order) refresh(order.id, token); });

  /** Tylko sam adres: rozszerzone kody z kwotą i siecią wiele giełd i portfeli odczytuje błędnie. */
  // Biblioteka kodów QR wczytuje się dopiero przy zamówieniu, nie na każdej stronie. Zanim dojdzie, jest sam adres do skopiowania.
  let qrLoading = null;
  function qr(address) {
    if (typeof window.qrcode !== "function") {
      qrLoading ||= new Promise((ok) => { const s = document.createElement("script"); s.src = "/src/vendor/qrcode.min.js"; s.onload = ok; s.onerror = () => { qrLoading = null; }; document.head.append(s); }).then(() => { if (order) renderOrder(); });
      return "";
    }
    const q = window.qrcode(0, "M"); q.addData(address); q.make();
    return '<div class="co-qr">' + q.createSvgTag({ cellSize: 6, margin: 3, scalable: true, alt: "QR code with the payment address" }) + '</div>';
  }
  const copyRow = (label, shown, value, extra = "") => '<div class="co-row"><span class="co-label">' + label + '</span><div class="co-value"><b' + extra + '>' + shown + '</b><button type="button" class="co-copy" data-copy="' + esc(value) + "\" aria-label=\"Copy: " + label + "\">Copy</button></div></div>";
  function renderOrder() {
    clearInterval(clock); clock = null;
    const o = order, net = network(o.network), money = (v) => v + " " + o.symbol, test = /amoy|sepolia/.test(o.network);
    const title = { pending: "Waiting for your payment", confirming: "Payment found, confirming it", partially_paid: "Part of the amount is missing", paid: "Premium is active", expired: "The order has expired", manual_review: "We are checking the payment manually" }[o.status] || "Order";
    const text = { confirming: "There is nothing more you need to do. Confirmation usually takes a few minutes. You can close this page.",
      partially_paid: "We received {received} of {amount}. Send the missing amount to the same address.",
      paid: "Thank you. Your payment has arrived and Premium is now on your account.",
      expired: "Do not send money to this address any more. If your payment left earlier, we will still recognise it: come back here in a few minutes.",
      manual_review: "We received a payment that cannot be settled automatically, for example in another currency or on another network. Your money is not lost. Do not send it again." }[o.status] || "";
    const pay = o.status === "pending" || o.status === "partially_paid", due = o.status === "partially_paid" ? o.missing : o.amount;
    host().innerHTML = shell('<section class="co-card co-order" data-status="' + esc(o.status) + '"><p class="co-plan">' + esc(PLAN_NAME[o.plan] || "Premium") + '</p><h1 role="status">' + title + '</h1>'
      + (test ? "<p class=\"co-warn\">This is a test network. Do not send real money here.</p>" : "")
      + (text ? '<p>' + esc(fill(text, { received: money(o.received), amount: money(o.amount) })) + '</p>' : "")
      + (pay ? '<div class="co-pay">' + qr(o.address) + '<div class="co-rows">' + copyRow("Amount to pay", esc(money(due)), due, ' class="co-amount"')
        + "<div class=\"co-row\"><span class=\"co-label\">Network</span><div class=\"co-value\"><b class=\"co-net\">" + esc(net) + '</b></div></div>'
        + copyRow("Payment address", esc(o.address), o.address, ' class="co-addr"')
        + (o.status === "pending" ? "<p class=\"co-time\">Time left: <b id=\"co-clock\"></b></p>" : "") + '</div></div>'
        + '<ul class="co-rules"><li>' + esc(fill("Send only {symbol} and only on the {network} network. We cannot settle another currency or network automatically.", { symbol: o.symbol, network: net })) + '</li>'
        + "<li>An exchange may deduct its own fee. The full amount must reach the address.</li><li>The address is for this order only. Copy it from here, not from your wallet history.</li></ul>" : "")
      + (o.status === "paid" ? "<a class=\"plan-btn main co-go\" href=\"#tips\">See tips</a>" : o.status === "expired" ? '<a class="plan-btn main co-go" href="#checkout-' + esc(o.plan) + "\">Create a new order</a>" : "")
      + "<p class=\"co-note\">Order number: <span class=\"co-id\">" + esc(o.id) + '</span></p></section>');
    if (o.status === "pending") { const until = Date.parse(o.expires_at), t = token; const tick = () => {
      const left = Math.max(0, Math.floor((until - Date.now()) / 1000)), el = $("#co-clock"); if (el) el.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      if (!left) { clearInterval(clock); clock = null; refresh(o.id, t); } }; clock = setInterval(tick, 1000); tick(); }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-copy]"); if (!b || !host()?.contains(b)) return;
    const done = (ok) => { b.textContent = ok ? "Copied" : "Select and copy it"; setTimeout(() => { b.textContent = "Copy"; }, 1600); };
    navigator.clipboard?.writeText ? navigator.clipboard.writeText(b.dataset.copy).then(() => done(true), () => done(false)) : done(false);
  });

  // ---------- przyciski planów i wracanie do otwartego zamówienia ----------
  async function decorate() {
    const t = stop(), view = host(); if (!view) return;
    if (!await available() || !active(t)) return;
    if (!ctx.forever?.()) view.querySelectorAll("[data-plan]").forEach((b) => { b.disabled = false; (b.firstElementChild || b).textContent = ctx.signedIn() && ctx.isPremium() && b.dataset.plan !== "lifetime" ? "Extend" : "Buy"; });
    if (!ctx.signedIn()) return;
    try {
      const rows = (await ctx.request("/billing/orders")).orders.filter((o) => OPEN.has(o.status) || o.status === "manual_review"); if (!active(t) || !rows.length || view.querySelector(".co-open")) return;
      view.querySelector(".plans")?.insertAdjacentHTML("beforebegin", '<a class="co-open" href="#order-' + esc(rows[0].id) + "\"><span><b>You have an open order</b> " + esc(PLAN_NAME[rows[0].plan] || "Premium") + '</span><span aria-hidden="true">→</span></a>');
    } catch { /* lista jest dodatkiem */ }
  }
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-plan]"); if (b && !b.disabled && enabled) location.hash = "checkout-" + b.dataset.plan; });

  window.OwlCheckout = {
    init(c) { ctx = c; },
    plans: decorate,
    match: (hash) => /^#checkout-(month|year|lifetime)$/.test(hash) || /^#order-[0-9a-f-]{36}$/i.test(hash),
    open(hash) { const c = /^#checkout-(\w+)$/.exec(hash); c ? showCheckout(c[1]) : showOrder(hash.slice(7)); },
    leave: stop,
  };
}
