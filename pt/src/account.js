"use strict";
// Ustawienia → Profil: zmiana hasła i adresu e-mail na miejscu (etap 2C, 26.12.2026). Obecne hasło sprawdza serwer logowania (src/auth.js).
(() => {
  const $ = (id) => document.getElementById(id), row = { email: $("me-email"), password: $("me-password") }; if (!row.email || !row.password) return;
  const MIN = 10, A = () => window.PredyktorAuth, PROVIDERS = { google: "Google", discord: "Discord", x: "X", twitter: "X", "custom:telegram": "Telegram" };
  const ERR = { invalid_credentials: "A palavra-passe atual está incorreta.", same_password: "A nova palavra-passe tem de ser diferente da atual.", weak_password: "Esta palavra-passe é demasiado fácil de adivinhar. Escolhe outra com pelo menos 10 caracteres.",
    email_exists: "Este endereço não pode ser usado. Indica outro.", user_already_exists: "Este endereço não pode ser usado. Indica outro.", email_address_invalid: "Indique um e-mail válido.", validation_failed: "Indique um e-mail válido.",
    over_email_send_rate_limit: "Já enviámos várias mensagens. Tente novamente dentro de alguns minutos.", over_request_rate_limit: "Demasiadas tentativas. Espera alguns minutos e tenta novamente." };
  const textOf = (e) => { if (!ERR[e?.code]) console.warn("account_error", e?.code || e?.message); return ERR[e?.code] || (e?.status === 429 ? ERR.over_request_rate_limit : "Algo correu mal. Verifica a ligação e tenta novamente."); };
  const say = (kind, text, err = false) => { const m = row[kind].querySelector(".settings-feedback"); m.textContent = text; m.dataset.error = String(err); };
  function open(kind, on, focus = true) {
    for (const k of Object.keys(row)) { const show = k === kind && on, f = row[k].querySelector("form"), b = row[k].querySelector("[data-edit]"); f.hidden = !show; b.hidden = show || !A()?.hasPassword?.(); b.setAttribute("aria-expanded", String(show)); f.reset(); f.querySelectorAll("[aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid")); if (show) say(k, ""); }
    if (focus) (on ? row[kind].querySelector("input:not([hidden])") : row[kind].querySelector("[data-edit]")).focus();
  }
  // Konto bez hasła: zamiast przycisków widać, przez co ktoś się loguje.
  function draw() {
    const has = !!A()?.hasPassword?.(), via = (A()?.providers?.() || []).map((p) => PROVIDERS[p]).filter(Boolean).join(", ");
    for (const k of Object.keys(row)) if (row[k].querySelector("form").hidden) row[k].querySelector("[data-edit]").hidden = !has;
    $("set-via").hidden = has || !via; $("set-via").textContent = via;
  }
  for (const [kind, box] of Object.entries(row)) {
    const form = box.querySelector("form"), send = form.querySelector("[type=submit]"), bad = (name, text) => { const i = form.elements[name]; i.setAttribute("aria-invalid", "true"); say(kind, text, true); i.focus(); };
    box.querySelector("[data-edit]").addEventListener("click", () => open(kind, true));
    form.querySelector("[data-cancel]").addEventListener("click", () => { say(kind, ""); open(kind, false); });
    form.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); say(kind, ""); open(kind, false); } });
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); const v = (n) => form.elements[n].value; form.querySelectorAll("[aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid"));
      if (kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email").trim())) return bad("email", "Indique um e-mail válido.");
      if (kind === "email" && v("email").trim().toLowerCase() === $("set-email").textContent.trim().toLowerCase()) return bad("email", "Este é o teu endereço atual.");
      if (!v("current")) return bad("current", "Introduz a palavra-passe atual.");
      if (kind === "password" && v("next").length < MIN) return bad("next", "A palavra-passe deve ter pelo menos 10 caracteres.");
      if (kind === "password" && v("next") !== v("again")) return bad("again", "As palavras-passe não coincidem.");
      send.disabled = true; say(kind, "A guardar…");
      try {
        if (kind === "password") { await A().changePassword(v("current"), v("next")); open(kind, false); say(kind, "A palavra-passe foi alterada."); }
        else { const to = v("email").trim().toLowerCase(); await A().changeEmail(v("current"), to); open(kind, false); say(kind, "Enviámos um link para {email}. O endereço muda depois de clicares. Se também chegar uma mensagem ao endereço antigo, clica no link em ambos.".replace("{email}", to)); }
      } catch (err) { if (err?.code === "invalid_credentials") bad("current", ERR.invalid_credentials); else say(kind, textOf(err), true); }
      finally { send.disabled = false; }
    });
  }
  $("me-forgot").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { await A().requestPasswordReset(); open("password", false); say("password", "Enviámos um link para definir uma nova palavra-passe para o e-mail da sua conta."); } catch (err) { say("password", err?.message || "Não foi possível enviar o link. Tente novamente.", true); } finally { b.disabled = false; }
  });
  window.addEventListener("predyktor:profile", draw); window.addEventListener("predyktor:auth", draw); draw();
})();
