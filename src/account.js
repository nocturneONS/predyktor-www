"use strict";
// Ustawienia → Profil: zmiana hasła i adresu e-mail na miejscu (etap 2C, 26.12.2026). Obecne hasło sprawdza serwer logowania (src/auth.js).
(() => {
  const $ = (id) => document.getElementById(id), row = { email: $("me-email"), password: $("me-password") }; if (!row.email || !row.password) return;
  const MIN = 10, A = () => window.PredyktorAuth, PROVIDERS = { google: "Google", discord: "Discord", x: "X", twitter: "X", "custom:telegram": "Telegram" };
  const ERR = { invalid_credentials: "Obecne hasło jest nieprawidłowe.", same_password: "Nowe hasło musi być inne niż dotychczasowe.", weak_password: "To hasło jest zbyt łatwe do odgadnięcia. Wybierz inne, co najmniej 10 znaków.",
    email_exists: "Tego adresu nie można użyć. Podaj inny.", user_already_exists: "Tego adresu nie można użyć. Podaj inny.", email_address_invalid: "Podaj prawidłowy adres e-mail.", validation_failed: "Podaj prawidłowy adres e-mail.",
    over_email_send_rate_limit: "Wysłaliśmy już kilka wiadomości. Spróbuj ponownie za kilka minut.", over_request_rate_limit: "Za dużo prób. Odczekaj kilka minut i spróbuj ponownie." };
  const textOf = (e) => { if (!ERR[e?.code]) console.warn("account_error", e?.code || e?.message); return ERR[e?.code] || (e?.status === 429 ? ERR.over_request_rate_limit : "Coś poszło nie tak. Sprawdź połączenie i spróbuj ponownie."); };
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
      if (kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email").trim())) return bad("email", "Podaj prawidłowy adres e-mail.");
      if (kind === "email" && v("email").trim().toLowerCase() === $("set-email").textContent.trim().toLowerCase()) return bad("email", "To jest Twój obecny adres.");
      if (!v("current")) return bad("current", "Wpisz obecne hasło.");
      if (kind === "password" && v("next").length < MIN) return bad("next", "Hasło musi mieć co najmniej 10 znaków.");
      if (kind === "password" && v("next") !== v("again")) return bad("again", "Hasła nie są takie same.");
      send.disabled = true; say(kind, "Zapisywanie…");
      try {
        if (kind === "password") { await A().changePassword(v("current"), v("next")); open(kind, false); say(kind, "Hasło zostało zmienione."); }
        else { const to = v("email").trim().toLowerCase(); await A().changeEmail(v("current"), to); open(kind, false); say(kind, "Wysłaliśmy link na {email}. Adres zmieni się po kliknięciu. Jeśli wiadomość przyjdzie też na dotychczasowy adres, kliknij link w obu.".replace("{email}", to)); }
      } catch (err) { if (err?.code === "invalid_credentials") bad("current", ERR.invalid_credentials); else say(kind, textOf(err), true); }
      finally { send.disabled = false; }
    });
  }
  $("me-forgot").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { await A().requestPasswordReset(); open("password", false); say("password", "Wysłaliśmy link do ustawienia nowego hasła na adres e-mail przypisany do konta."); } catch (err) { say("password", err?.message || "Nie udało się wysłać linku. Spróbuj ponownie.", true); } finally { b.disabled = false; }
  });
  window.addEventListener("predyktor:profile", draw); window.addEventListener("predyktor:auth", draw); draw();
})();
