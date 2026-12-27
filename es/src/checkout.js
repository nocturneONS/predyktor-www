"use strict";
// Zakup Premium w stablecoinach (Etap 10, 25.12.2026). Adresy: #premium, #checkout-<plan>, #order-<id>.
// Cenę, kwotę i adres wpłaty podaje serwer; strona niczego nie liczy. Bez włączonych płatności (404) zostaje „Wkrótce”.
{
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PLAN_NAME = { month: "Premium mensual", year: "Premium anual", lifetime: "Premium de por vida" };
  const PLAN_TIME = { month: "30 días de Premium", year: "365 días de Premium", lifetime: "Premium sin fecha de fin" };
  const NETWORK = { polygon: "Polygon", arbitrum: "Arbitrum One", base: "Base", "polygon-amoy": "Polygon Amoy", "arbitrum-sepolia": "Arbitrum Sepolia", "base-sepolia": "Base Sepolia" };
  const ERRORS = { already_lifetime: "Ya tienes Premium de por vida.", too_many_orders: "Tienes demasiados pedidos abiertos. Termina uno de ellos o inténtalo más tarde.",
    asset_unavailable: "Esta moneda no está disponible ahora en esta red. Elige otra.", plan_unavailable: "Este plan no está disponible ahora.", statement_outdated: "El texto del consentimiento ha cambiado. Léelo y marca la casilla de nuevo.", consent_required: "Marca la casilla de consentimiento para hacer el pedido." };
  const OPEN = new Set(["pending", "confirming", "partially_paid"]);
  let ctx = null, enabled = null, options = null, pick = null, agreed = false, order = null, poll = null, clock = null, token = 0;

  const optionsPath = () => "/billing/options?lang=" + (document.documentElement.lang || "pl").slice(0, 2);
  // Link prowadzi do tej wersji językowej, którą serwer zapisze przy zamówieniu.
  const termsPath = () => (/^[a-z]{2}$/.test(options.terms.lang) && options.terms.lang !== "pl" ? "/" + options.terms.lang : "") + "/terms/";
  const privacyPath = () => { const l = document.documentElement.dataset.lang || document.documentElement.lang; return (l && l !== "pl" ? "/" + l : "") + "/privacy/"; };
  const network = (id) => NETWORK[id] || id;
  const usd = (cents) => (cents % 100 ? (cents / 100).toFixed(2).replace(".", ",") : String(cents / 100)) + " $";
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
  const shell = (inner) => "<div class=\"co\"><a class=\"co-back\" href=\"#premium\"><span aria-hidden=\"true\">←</span> Planes Premium</a>" + inner + '</div>';
  const message = (title, text, extra = "") => shell('<section class="co-card"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' + extra + '</section>');

  // ---------- wybór waluty i sieci ----------
  async function showCheckout(plan) {
    const t = stop();
    if (!ctx.signedIn()) { ctx.login("#checkout-" + plan); return; }
    host().innerHTML = shell("<section class=\"co-card\" aria-busy=\"true\"><p role=\"status\">Cargando…</p></section>");
    const on = await available(); if (!active(t)) return;
    if (on && !options) { try { options = await ctx.request(optionsPath()); } catch { /* komunikat niżej */ } if (!active(t)) return; }
    const p = options?.plans?.find((x) => x.code === plan);
    if (!on || !p || !options.assets.length || !options.consent?.text || !options.terms) { host().innerHTML = message("La compra no está disponible ahora", "Inténtalo más tarde."); return; }
    pick = options.assets.some((a) => a.id === pick) ? pick : options.assets[0].id; agreed = false;
    renderCheckout(p);
  }
  function renderCheckout(p) {
    const chosen = options.assets.find((a) => a.id === pick), symbols = [...new Set(options.assets.map((a) => a.symbol))];
    const choice = (name, label, items) => '<fieldset class="co-pick"><legend>' + label + '</legend><div>' + items.map((i) => '<label><input type="radio" name="' + name + '" value="' + esc(i.value) + '"' + (i.on ? " checked" : "") + '><span>' + esc(i.text) + '</span></label>').join("") + '</div></fieldset>';
    host().innerHTML = shell('<section class="co-card"><h1>' + esc(PLAN_NAME[p.code]) + '</h1><p class="co-sum"><b>' + usd(p.price_cents) + '</b><span>' + esc(PLAN_TIME[p.code]) + '</span></p>'
      + '<form id="co-form">' + choice("symbol", "Moneda", symbols.map((s) => ({ value: s, text: s, on: s === chosen.symbol })))
      + choice("asset", "Red", options.assets.filter((a) => a.symbol === chosen.symbol).map((a) => ({ value: a.id, text: network(a.network), on: a.id === pick })))
      + "<p class=\"co-note\">Elige la red desde la que enviarás de verdad. Puedes pagar desde tu propia cartera o desde un exchange.</p>"
      // Treść zgody przychodzi z serwera, bo dokładnie tę treść i wersję zapisujemy przy zamówieniu. Pole nigdy nie jest zaznaczone z góry.
      + '<label class="co-consent"><input type="checkbox" id="co-consent"' + (agreed ? " checked" : "") + ' aria-describedby="co-err"><span lang="' + esc(options.consent.lang) + '">' + esc(options.consent.text) + '</span></label>'
      + "<p class=\"co-note\">Al hacer el pedido, aceptas los <a href=\"" + termsPath() + "\" target=\"_blank\" rel=\"noopener\">términos del servicio</a>. Cómo usamos tus datos: <a href=\"" + privacyPath() + "\" target=\"_blank\" rel=\"noopener\">Política de privacidad</a>.</p>"
      + "<p class=\"co-err\" id=\"co-err\" role=\"alert\"></p><button type=\"submit\" class=\"plan-btn main\">Pedido con obligación de pago</button></form>"
      + "<p class=\"co-note\">El pago es único y no se renueva solo. Si ya tienes Premium, sumamos el nuevo periodo al actual.</p></section>");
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
      b.disabled = true; b.textContent = "Creando el pedido…"; $("#co-err").textContent = "";
      try { const r = await ctx.request("/billing/orders", { method: "POST", body: { plan: p.code, asset: pick, consent: true, consent_version: options.consent.version, terms_version: options.terms.version, lang: options.consent.lang } }); if (!active(t)) return; order = r.order; location.hash = "order-" + order.id; }
      catch (err) {
        if (!active(t)) return;
        if (err.code === "statement_outdated") { options = null; await showCheckout(p.code); if ($("#co-err")) $("#co-err").textContent = ERRORS[err.code]; return; }
        $("#co-err").textContent = ERRORS[err.code] || "No se pudo crear el pedido. Inténtalo de nuevo."; b.disabled = false; b.textContent = "Pedido con obligación de pago"; }
    });
  }

  // ---------- zamówienie ----------
  async function showOrder(id) {
    const t = stop();
    if (!ctx.signedIn()) { ctx.login("#order-" + id); return; }
    if (order?.id === id) renderOrder();
    else { order = null; host().innerHTML = shell("<section class=\"co-card\" aria-busy=\"true\"><p role=\"status\">Cargando…</p></section>"); }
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
      if (e.status === 404) { host().innerHTML = message("No existe ese pedido", "Comprueba que estás en la cuenta correcta."); return; }
      if (!order) host().innerHTML = message("No se pudo cargar el pedido", "Lo intentaremos de nuevo en un momento. Si ya enviaste el pago, no se perderá.");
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
    return '<div class="co-qr">' + q.createSvgTag({ cellSize: 6, margin: 3, scalable: true, alt: "Código QR con la dirección de pago" }) + '</div>';
  }
  const copyRow = (label, shown, value, extra = "") => '<div class="co-row"><span class="co-label">' + label + '</span><div class="co-value"><b' + extra + '>' + shown + '</b><button type="button" class="co-copy" data-copy="' + esc(value) + "\" aria-label=\"Copiar: " + label + "\">Copiar</button></div></div>";
  function renderOrder() {
    clearInterval(clock); clock = null;
    const o = order, net = network(o.network), money = (v) => v + " " + o.symbol, test = /amoy|sepolia/.test(o.network);
    const title = { pending: "Esperando tu pago", confirming: "Pago detectado, lo estamos confirmando", partially_paid: "Falta parte del importe", paid: "Premium está activo", expired: "El pedido ha caducado", manual_review: "Estamos revisando el pago a mano" }[o.status] || "Pedido";
    const text = { confirming: "No tienes que hacer nada más. La confirmación suele tardar unos minutos. Puedes cerrar esta página.",
      partially_paid: "Han llegado {received} de {amount}. Envía lo que falta a la misma dirección.",
      paid: "Gracias. Tu pago ha llegado y Premium ya está en tu cuenta.",
      expired: "No envíes más dinero a esta dirección. Si el pago salió antes, lo reconoceremos igualmente: vuelve aquí en unos minutos.",
      manual_review: "Hemos recibido un pago que no se puede procesar automáticamente, por ejemplo en otra moneda o red. El dinero no se ha perdido. No lo envíes otra vez." }[o.status] || "";
    const pay = o.status === "pending" || o.status === "partially_paid", due = o.status === "partially_paid" ? o.missing : o.amount;
    host().innerHTML = shell('<section class="co-card co-order" data-status="' + esc(o.status) + '"><p class="co-plan">' + esc(PLAN_NAME[o.plan] || "Premium") + '</p><h1 role="status">' + title + '</h1>'
      + (test ? "<p class=\"co-warn\">Esta es una red de pruebas. No envíes dinero real aquí.</p>" : "")
      + (text ? '<p>' + esc(fill(text, { received: money(o.received), amount: money(o.amount) })) + '</p>' : "")
      + (pay ? '<div class="co-pay">' + qr(o.address) + '<div class="co-rows">' + copyRow("Importe a pagar", esc(money(due)), due, ' class="co-amount"')
        + "<div class=\"co-row\"><span class=\"co-label\">Red</span><div class=\"co-value\"><b class=\"co-net\">" + esc(net) + '</b></div></div>'
        + copyRow("Dirección de pago", esc(o.address), o.address, ' class="co-addr"')
        + (o.status === "pending" ? "<p class=\"co-time\">Tiempo restante: <b id=\"co-clock\"></b></p>" : "") + '</div></div>'
        + '<ul class="co-rules"><li>' + esc(fill("Envía solo {symbol} y solo por la red {network}. Otra moneda u otra red no se procesa automáticamente.", { symbol: o.symbol, network: net })) + '</li>'
        + "<li>Un exchange puede descontar su comisión. A la dirección tiene que llegar el importe completo.</li><li>La dirección es solo para este pedido. Cópiala de aquí, no del historial de tu cartera.</li></ul>" : "")
      + (o.status === "paid" ? "<a class=\"plan-btn main co-go\" href=\"#tips\">Ver pronósticos</a>" : o.status === "expired" ? '<a class="plan-btn main co-go" href="#checkout-' + esc(o.plan) + "\">Crear un pedido nuevo</a>" : "")
      + "<p class=\"co-note\">Número de pedido: <span class=\"co-id\">" + esc(o.id) + '</span></p></section>');
    if (o.status === "pending") { const until = Date.parse(o.expires_at), t = token; const tick = () => {
      const left = Math.max(0, Math.floor((until - Date.now()) / 1000)), el = $("#co-clock"); if (el) el.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      if (!left) { clearInterval(clock); clock = null; refresh(o.id, t); } }; clock = setInterval(tick, 1000); tick(); }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-copy]"); if (!b || !host()?.contains(b)) return;
    const done = (ok) => { b.textContent = ok ? "Copiado" : "Selecciona y copia"; setTimeout(() => { b.textContent = "Copiar"; }, 1600); };
    navigator.clipboard?.writeText ? navigator.clipboard.writeText(b.dataset.copy).then(() => done(true), () => done(false)) : done(false);
  });

  // ---------- przyciski planów i wracanie do otwartego zamówienia ----------
  async function decorate() {
    const t = stop(), view = host(); if (!view) return;
    if (!await available() || !active(t)) return;
    if (!ctx.forever?.()) view.querySelectorAll("[data-plan]").forEach((b) => { b.disabled = false; (b.firstElementChild || b).textContent = ctx.signedIn() && ctx.isPremium() && b.dataset.plan !== "lifetime" ? "Ampliar" : "Comprar"; });
    if (!ctx.signedIn()) return;
    try {
      const rows = (await ctx.request("/billing/orders")).orders.filter((o) => OPEN.has(o.status) || o.status === "manual_review"); if (!active(t) || !rows.length || view.querySelector(".co-open")) return;
      view.querySelector(".plans")?.insertAdjacentHTML("beforebegin", '<a class="co-open" href="#order-' + esc(rows[0].id) + "\"><span><b>Tienes un pedido abierto</b> " + esc(PLAN_NAME[rows[0].plan] || "Premium") + '</span><span aria-hidden="true">→</span></a>');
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
