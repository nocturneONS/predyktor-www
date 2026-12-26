"use strict";
// Ustawienia → Profil: zmiana hasła i adresu e-mail na miejscu (etap 2C, 26.12.2026). Obecne hasło sprawdza serwer logowania (src/auth.js).
(() => {
  const $ = (id) => document.getElementById(id), row = { email: $("me-email"), password: $("me-password") }; if (!row.email || !row.password) return;
  const MIN = 10, A = () => window.PredyktorAuth, PROVIDERS = { google: "Google", discord: "Discord", x: "X", twitter: "X", "custom:telegram": "Telegram" };
  const ERR = { invalid_credentials: "Поточний пароль неправильний.", same_password: "Новий пароль має відрізнятися від поточного.", weak_password: "Цей пароль надто легко вгадати. Виберіть інший, щонайменше 10 символів.",
    email_exists: "Цю адресу не можна використати. Вкажіть іншу.", user_already_exists: "Цю адресу не можна використати. Вкажіть іншу.", email_address_invalid: "Укажіть правильну адресу електронної пошти.", validation_failed: "Укажіть правильну адресу електронної пошти.",
    over_email_send_rate_limit: "Ми вже надіслали кілька листів. Спробуйте ще раз за кілька хвилин.", over_request_rate_limit: "Забагато спроб. Зачекайте кілька хвилин і спробуйте ще раз." };
  const textOf = (e) => { if (!ERR[e?.code]) console.warn("account_error", e?.code || e?.message); return ERR[e?.code] || (e?.status === 429 ? ERR.over_request_rate_limit : "Щось пішло не так. Перевірте з’єднання та спробуйте ще раз."); };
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
      if (kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email").trim())) return bad("email", "Укажіть правильну адресу електронної пошти.");
      if (kind === "email" && v("email").trim().toLowerCase() === $("set-email").textContent.trim().toLowerCase()) return bad("email", "Це ваша поточна адреса.");
      if (!v("current")) return bad("current", "Введіть поточний пароль.");
      if (kind === "password" && v("next").length < MIN) return bad("next", "Пароль має містити щонайменше 10 символів.");
      if (kind === "password" && v("next") !== v("again")) return bad("again", "Паролі не збігаються.");
      send.disabled = true; say(kind, "Збереження…");
      try {
        if (kind === "password") { await A().changePassword(v("current"), v("next")); open(kind, false); say(kind, "Пароль змінено."); }
        else { const to = v("email").trim().toLowerCase(); await A().changeEmail(v("current"), to); open(kind, false); say(kind, "Ми надіслали посилання на {email}. Адреса зміниться після натискання. Якщо лист надійде й на попередню адресу, натисніть посилання в обох.".replace("{email}", to)); }
      } catch (err) { if (err?.code === "invalid_credentials") bad("current", ERR.invalid_credentials); else say(kind, textOf(err), true); }
      finally { send.disabled = false; }
    });
  }
  $("me-forgot").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { await A().requestPasswordReset(); open("password", false); say("password", "Ми надіслали посилання для встановлення нового пароля на адресу, привʼязану до облікового запису."); } catch (err) { say("password", err?.message || "Не вдалося надіслати посилання. Спробуйте ще раз.", true); } finally { b.disabled = false; }
  });
  window.addEventListener("predyktor:profile", draw); window.addEventListener("predyktor:auth", draw); draw();
})();
