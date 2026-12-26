"use strict";
// Ustawienia → Profil: zmiana hasła i adresu e-mail na miejscu (etap 2C, 26.12.2026). Obecne hasło sprawdza serwer logowania (src/auth.js).
(() => {
  const $ = (id) => document.getElementById(id), row = { email: $("me-email"), password: $("me-password") }; if (!row.email || !row.password) return;
  const MIN = 10, A = () => window.PredyktorAuth, PROVIDERS = { google: "Google", discord: "Discord", x: "X", twitter: "X", "custom:telegram": "Telegram" };
  const ERR = { invalid_credentials: "Das aktuelle Passwort ist falsch.", same_password: "Das neue Passwort muss sich vom bisherigen unterscheiden.", weak_password: "Dieses Passwort ist zu leicht zu erraten. Wähle ein anderes mit mindestens 10 Zeichen.",
    email_exists: "Diese Adresse kann nicht verwendet werden. Gib eine andere ein.", user_already_exists: "Diese Adresse kann nicht verwendet werden. Gib eine andere ein.", email_address_invalid: "Gib eine gültige E-Mail-Adresse ein.", validation_failed: "Gib eine gültige E-Mail-Adresse ein.",
    over_email_send_rate_limit: "Wir haben bereits mehrere Nachrichten gesendet. Versuche es in ein paar Minuten erneut.", over_request_rate_limit: "Zu viele Versuche. Warte ein paar Minuten und versuche es erneut." };
  const textOf = (e) => { if (!ERR[e?.code]) console.warn("account_error", e?.code || e?.message); return ERR[e?.code] || (e?.status === 429 ? ERR.over_request_rate_limit : "Etwas ist schiefgelaufen. Prüfe deine Verbindung und versuche es erneut."); };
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
      if (kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email").trim())) return bad("email", "Gib eine gültige E-Mail-Adresse ein.");
      if (kind === "email" && v("email").trim().toLowerCase() === $("set-email").textContent.trim().toLowerCase()) return bad("email", "Das ist deine aktuelle Adresse.");
      if (!v("current")) return bad("current", "Gib dein aktuelles Passwort ein.");
      if (kind === "password" && v("next").length < MIN) return bad("next", "Das Passwort muss mindestens 10 Zeichen haben.");
      if (kind === "password" && v("next") !== v("again")) return bad("again", "Die Passwörter stimmen nicht überein.");
      send.disabled = true; say(kind, "Wird gespeichert…");
      try {
        if (kind === "password") { await A().changePassword(v("current"), v("next")); open(kind, false); say(kind, "Das Passwort wurde geändert."); }
        else { const to = v("email").trim().toLowerCase(); await A().changeEmail(v("current"), to); open(kind, false); say(kind, "Wir haben einen Link an {email} gesendet. Die Adresse ändert sich nach dem Klick. Wenn auch an deine bisherige Adresse eine Nachricht kommt, klicke auf den Link in beiden.".replace("{email}", to)); }
      } catch (err) { if (err?.code === "invalid_credentials") bad("current", ERR.invalid_credentials); else say(kind, textOf(err), true); }
      finally { send.disabled = false; }
    });
  }
  $("me-forgot").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { await A().requestPasswordReset(); open("password", false); say("password", "Wir haben einen Link zum Festlegen eines neuen Passworts an die E-Mail-Adresse deines Kontos gesendet."); } catch (err) { say("password", err?.message || "Der Link konnte nicht gesendet werden. Versuche es erneut.", true); } finally { b.disabled = false; }
  });
  window.addEventListener("predyktor:profile", draw); window.addEventListener("predyktor:auth", draw); draw();
})();
