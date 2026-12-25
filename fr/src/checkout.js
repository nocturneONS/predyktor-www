"use strict";
// Zakup Premium w stablecoinach (Etap 10, 25.12.2026). Adresy: #premium, #checkout-<plan>, #order-<id>.
// Cenę, kwotę i adres wpłaty podaje serwer; strona niczego nie liczy. Bez włączonych płatności (404) zostaje „Wkrótce”.
{
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PLAN_NAME = { month: "Premium mensuel", year: "Premium annuel", lifetime: "Premium à vie" };
  const PLAN_TIME = { month: "30 jours de Premium", year: "365 jours de Premium", lifetime: "Premium sans date de fin" };
  const NETWORK = { polygon: "Polygon", arbitrum: "Arbitrum One", base: "Base", "polygon-amoy": "Polygon Amoy", "arbitrum-sepolia": "Arbitrum Sepolia", "base-sepolia": "Base Sepolia" };
  const ERRORS = { already_lifetime: "Vous avez déjà Premium à vie.", too_many_orders: "Vous avez trop de commandes en cours. Terminez-en une ou réessayez plus tard.",
    asset_unavailable: "Cette devise n'est pas disponible sur ce réseau pour le moment. Choisissez-en une autre.", plan_unavailable: "Cette offre n'est pas disponible pour le moment.", statement_outdated: "Le texte du consentement a changé. Lisez-le et cochez à nouveau la case.", consent_required: "Cochez la case de consentement pour passer la commande." };
  const OPEN = new Set(["pending", "confirming", "partially_paid"]);
  let ctx = null, enabled = null, options = null, pick = null, agreed = false, order = null, poll = null, clock = null, token = 0;

  const optionsPath = () => "/billing/options?lang=" + (document.documentElement.lang || "pl");
  // Link prowadzi do tej wersji językowej, którą serwer zapisze przy zamówieniu.
  const termsPath = () => (/^[a-z]{2}$/.test(options.terms.lang) && options.terms.lang !== "pl" ? "/" + options.terms.lang : "") + "/terms/";
  const privacyPath = () => { const l = document.documentElement.lang; return (l && l !== "pl" ? "/" + l : "") + "/privacy/"; };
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
  const shell = (inner) => "<div class=\"co\"><a class=\"co-back\" href=\"#premium\"><span aria-hidden=\"true\">←</span> Offres Premium</a>" + inner + '</div>';
  const message = (title, text, extra = "") => shell('<section class="co-card"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' + extra + '</section>');

  // ---------- wybór waluty i sieci ----------
  async function showCheckout(plan) {
    const t = stop();
    if (!ctx.signedIn()) { ctx.login("#checkout-" + plan); return; }
    host().innerHTML = shell("<section class=\"co-card\" aria-busy=\"true\"><p role=\"status\">Chargement…</p></section>");
    const on = await available(); if (!active(t)) return;
    if (on && !options) { try { options = await ctx.request(optionsPath()); } catch { /* komunikat niżej */ } if (!active(t)) return; }
    const p = options?.plans?.find((x) => x.code === plan);
    if (!on || !p || !options.assets.length || !options.consent?.text || !options.terms) { host().innerHTML = message("L'achat n'est pas disponible pour le moment", "Réessayez plus tard."); return; }
    pick = options.assets.some((a) => a.id === pick) ? pick : options.assets[0].id; agreed = false;
    renderCheckout(p);
  }
  function renderCheckout(p) {
    const chosen = options.assets.find((a) => a.id === pick), symbols = [...new Set(options.assets.map((a) => a.symbol))];
    const choice = (name, label, items) => '<fieldset class="co-pick"><legend>' + label + '</legend><div>' + items.map((i) => '<label><input type="radio" name="' + name + '" value="' + esc(i.value) + '"' + (i.on ? " checked" : "") + '><span>' + esc(i.text) + '</span></label>').join("") + '</div></fieldset>';
    host().innerHTML = shell('<section class="co-card"><h1>' + esc(PLAN_NAME[p.code]) + '</h1><p class="co-sum"><b>' + usd(p.price_cents) + '</b><span>' + esc(PLAN_TIME[p.code]) + '</span></p>'
      + '<form id="co-form">' + choice("symbol", "Devise", symbols.map((s) => ({ value: s, text: s, on: s === chosen.symbol })))
      + choice("asset", "Réseau", options.assets.filter((a) => a.symbol === chosen.symbol).map((a) => ({ value: a.id, text: network(a.network), on: a.id === pick })))
      + "<p class=\"co-note\">Choisissez le réseau que vous utiliserez vraiment. Vous pouvez payer depuis votre portefeuille ou depuis une plateforme d'échange.</p>"
      // Treść zgody przychodzi z serwera, bo dokładnie tę treść i wersję zapisujemy przy zamówieniu. Pole nigdy nie jest zaznaczone z góry.
      + '<label class="co-consent"><input type="checkbox" id="co-consent"' + (agreed ? " checked" : "") + ' aria-describedby="co-err"><span lang="' + esc(options.consent.lang) + '">' + esc(options.consent.text) + '</span></label>'
      + "<p class=\"co-note\">En passant la commande, vous acceptez les <a href=\"" + termsPath() + "\" target=\"_blank\" rel=\"noopener\">conditions d'utilisation</a>. Comment nous utilisons vos données : <a href=\"" + privacyPath() + "\" target=\"_blank\" rel=\"noopener\">Politique de confidentialité</a>.</p>"
      + "<p class=\"co-err\" id=\"co-err\" role=\"alert\"></p><button type=\"submit\" class=\"plan-btn main\">Commande avec obligation de paiement</button></form>"
      + "<p class=\"co-note\">Le paiement est unique et ne se renouvelle pas tout seul. Si vous avez déjà Premium, la nouvelle période s'ajoute à l'actuelle.</p></section>");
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
      b.disabled = true; b.textContent = "Création de la commande…"; $("#co-err").textContent = "";
      try { const r = await ctx.request("/billing/orders", { method: "POST", body: { plan: p.code, asset: pick, consent: true, consent_version: options.consent.version, terms_version: options.terms.version, lang: options.consent.lang } }); if (!active(t)) return; order = r.order; location.hash = "order-" + order.id; }
      catch (err) {
        if (!active(t)) return;
        if (err.code === "statement_outdated") { options = null; await showCheckout(p.code); if ($("#co-err")) $("#co-err").textContent = ERRORS[err.code]; return; }
        $("#co-err").textContent = ERRORS[err.code] || "La commande n'a pas pu être créée. Réessayez."; b.disabled = false; b.textContent = "Commande avec obligation de paiement"; }
    });
  }

  // ---------- zamówienie ----------
  async function showOrder(id) {
    const t = stop();
    if (!ctx.signedIn()) { ctx.login("#order-" + id); return; }
    if (order?.id === id) renderOrder();
    else { order = null; host().innerHTML = shell("<section class=\"co-card\" aria-busy=\"true\"><p role=\"status\">Chargement…</p></section>"); }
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
      if (e.status === 404) { host().innerHTML = message("Cette commande n'existe pas", "Vérifiez que vous êtes sur le bon compte."); return; }
      if (!order) host().innerHTML = message("La commande n'a pas pu être chargée", "Nous réessaierons dans un instant. Si le paiement a déjà été envoyé, il ne sera pas perdu.");
    }
    if (!failed && order.status === "paid") return;
    const fast = order && OPEN.has(order.status);
    poll = setTimeout(() => refresh(id, t), document.hidden ? 60000 : failed ? 20000 : fast ? 10000 : 60000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && poll && order) refresh(order.id, token); });

  /** Tylko sam adres: rozszerzone kody z kwotą i siecią wiele giełd i portfeli odczytuje błędnie. */
  function qr(address) {
    if (typeof window.qrcode !== "function") return "";
    const q = window.qrcode(0, "M"); q.addData(address); q.make();
    return '<div class="co-qr">' + q.createSvgTag({ cellSize: 6, margin: 3, scalable: true, alt: "QR code avec l'adresse de paiement" }) + '</div>';
  }
  const copyRow = (label, shown, value, extra = "") => '<div class="co-row"><span class="co-label">' + label + '</span><div class="co-value"><b' + extra + '>' + shown + '</b><button type="button" class="co-copy" data-copy="' + esc(value) + "\" aria-label=\"Copier : " + label + "\">Copier</button></div></div>";
  function renderOrder() {
    clearInterval(clock); clock = null;
    const o = order, net = network(o.network), money = (v) => v + " " + o.symbol, test = /amoy|sepolia/.test(o.network);
    const title = { pending: "En attente de votre paiement", confirming: "Paiement détecté, confirmation en cours", partially_paid: "Il manque une partie du montant", paid: "Premium est actif", expired: "La commande a expiré", manual_review: "Nous vérifions le paiement manuellement" }[o.status] || "Commande";
    const text = { confirming: "Vous n'avez plus rien à faire. La confirmation prend en général quelques minutes. Vous pouvez fermer cette page.",
      partially_paid: "Nous avons reçu {received} sur {amount}. Envoyez le montant manquant à la même adresse.",
      paid: "Merci. Votre paiement est arrivé et Premium est maintenant sur votre compte.",
      expired: "N'envoyez plus d'argent à cette adresse. Si le paiement est parti avant, nous le reconnaîtrons quand même : revenez ici dans quelques minutes.",
      manual_review: "Nous avons reçu un paiement qui ne peut pas être traité automatiquement, par exemple dans une autre devise ou sur un autre réseau. L'argent n'est pas perdu. Ne l'envoyez pas une seconde fois." }[o.status] || "";
    const pay = o.status === "pending" || o.status === "partially_paid", due = o.status === "partially_paid" ? o.missing : o.amount;
    host().innerHTML = shell('<section class="co-card co-order" data-status="' + esc(o.status) + '"><p class="co-plan">' + esc(PLAN_NAME[o.plan] || "Premium") + '</p><h1 role="status">' + title + '</h1>'
      + (test ? "<p class=\"co-warn\">Ceci est un réseau de test. N'envoyez pas d'argent réel ici.</p>" : "")
      + (text ? '<p>' + esc(fill(text, { received: money(o.received), amount: money(o.amount) })) + '</p>' : "")
      + (pay ? '<div class="co-pay">' + qr(o.address) + '<div class="co-rows">' + copyRow("Montant à payer", esc(money(due)), due, ' class="co-amount"')
        + "<div class=\"co-row\"><span class=\"co-label\">Réseau</span><div class=\"co-value\"><b class=\"co-net\">" + esc(net) + '</b></div></div>'
        + copyRow("Adresse de paiement", esc(o.address), o.address, ' class="co-addr"')
        + (o.status === "pending" ? "<p class=\"co-time\">Temps restant : <b id=\"co-clock\"></b></p>" : "") + '</div></div>'
        + '<ul class="co-rules"><li>' + esc(fill("Envoyez uniquement des {symbol} et uniquement sur le réseau {network}. Une autre devise ou un autre réseau ne sera pas traité automatiquement.", { symbol: o.symbol, network: net })) + '</li>'
        + "<li>Une plateforme d'échange peut déduire ses frais. Le montant complet doit arriver à l'adresse.</li><li>L'adresse ne sert qu'à cette commande. Copiez-la d'ici, pas depuis l'historique de votre portefeuille.</li></ul>" : "")
      + (o.status === "paid" ? "<a class=\"plan-btn main co-go\" href=\"#tips\">Voir les pronostics</a>" : o.status === "expired" ? '<a class="plan-btn main co-go" href="#checkout-' + esc(o.plan) + "\">Créer une nouvelle commande</a>" : "")
      + "<p class=\"co-note\">Numéro de commande : <span class=\"co-id\">" + esc(o.id) + '</span></p></section>');
    if (o.status === "pending") { const until = Date.parse(o.expires_at), t = token; const tick = () => {
      const left = Math.max(0, Math.floor((until - Date.now()) / 1000)), el = $("#co-clock"); if (el) el.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      if (!left) { clearInterval(clock); clock = null; refresh(o.id, t); } }; clock = setInterval(tick, 1000); tick(); }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-copy]"); if (!b || !host()?.contains(b)) return;
    const done = (ok) => { b.textContent = ok ? "Copié" : "Sélectionnez et copiez"; setTimeout(() => { b.textContent = "Copier"; }, 1600); };
    navigator.clipboard?.writeText ? navigator.clipboard.writeText(b.dataset.copy).then(() => done(true), () => done(false)) : done(false);
  });

  // ---------- przyciski planów i wracanie do otwartego zamówienia ----------
  async function decorate() {
    const t = stop(), view = host(); if (!view) return;
    if (!await available() || !active(t)) return;
    view.querySelectorAll("[data-plan]").forEach((b) => { b.disabled = false; b.textContent = ctx.signedIn() && ctx.isPremium() && b.dataset.plan !== "lifetime" ? "Prolonger" : "Acheter"; });
    const foot = view.querySelector(".vip-foot"); if (foot) foot.textContent = "Paiement unique en USDC ou USDT, sans renouvellement automatique. Les pronostics sont des analyses, pas une garantie de gain. Jouez de manière responsable, 18+.";
    if (!ctx.signedIn()) return;
    try {
      const rows = (await ctx.request("/billing/orders")).orders.filter((o) => OPEN.has(o.status) || o.status === "manual_review"); if (!active(t) || !rows.length || view.querySelector(".co-open")) return;
      view.querySelector(".plans")?.insertAdjacentHTML("beforebegin", '<a class="co-open" href="#order-' + esc(rows[0].id) + "\"><span><b>Vous avez une commande en cours</b> " + esc(PLAN_NAME[rows[0].plan] || "Premium") + '</span><span aria-hidden="true">→</span></a>');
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
