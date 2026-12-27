"use strict";
// Ustawienia → Profil: zmiana hasła i adresu e-mail na miejscu (etap 2C, 26.12.2026). Obecne hasło sprawdza serwer logowania (src/auth.js).
(() => {
  const $ = (id) => document.getElementById(id), row = { email: $("me-email"), password: $("me-password") }; if (!row.email || !row.password) return;
  const MIN = 10, A = () => window.PredyktorAuth, PROVIDERS = { google: "Google", discord: "Discord", x: "X", twitter: "X", "custom:telegram": "Telegram" };
  const ERR = { invalid_credentials: "Your current password is incorrect.", same_password: "Your new password must be different from the current one.", weak_password: "This password is too easy to guess. Choose another one with at least 10 characters.",
    email_exists: "This address can’t be used. Enter a different one.", user_already_exists: "This address can’t be used. Enter a different one.", email_address_invalid: "Enter a valid email address.", validation_failed: "Enter a valid email address.",
    over_email_send_rate_limit: "We have already sent several messages. Try again in a few minutes.", over_request_rate_limit: "Too many attempts. Wait a few minutes and try again." };
  const textOf = (e) => { if (!ERR[e?.code]) console.warn("account_error", e?.code || e?.message); return ERR[e?.code] || (e?.status === 429 ? ERR.over_request_rate_limit : "Something went wrong. Check your connection and try again."); };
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
      if (kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email").trim())) return bad("email", "Enter a valid email address.");
      if (kind === "email" && v("email").trim().toLowerCase() === $("set-email").textContent.trim().toLowerCase()) return bad("email", "This is your current address.");
      if (!v("current")) return bad("current", "Enter your current password.");
      if (kind === "password" && v("next").length < MIN) return bad("next", "The password must have at least 10 characters.");
      if (kind === "password" && v("next") !== v("again")) return bad("again", "The passwords don’t match.");
      send.disabled = true; say(kind, "Saving…");
      try {
        if (kind === "password") { await A().changePassword(v("current"), v("next")); open(kind, false); say(kind, "The password has been changed."); }
        else { const to = v("email").trim().toLowerCase(); await A().changeEmail(v("current"), to); open(kind, false); say(kind, "We’ve sent a link to {email}. Your address changes once you click it. If a message also arrives at your old address, click the link in both.".replace("{email}", to)); }
      } catch (err) { if (err?.code === "invalid_credentials") bad("current", ERR.invalid_credentials); else say(kind, textOf(err), true); }
      finally { send.disabled = false; }
    });
  }
  $("me-forgot").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { await A().requestPasswordReset(); open("password", false); say("password", "We have sent a link for setting a new password to the email address of your account."); } catch (err) { say("password", err?.message || "Could not send the link. Try again.", true); } finally { b.disabled = false; }
  });
  window.addEventListener("predyktor:profile", draw); window.addEventListener("predyktor:auth", draw); draw();
})();
