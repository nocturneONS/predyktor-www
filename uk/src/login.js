"use strict";
// Logowanie i rejestracja Owltips (22.12.2026). Po zalogowaniu → strona główna. Od 24.12.2026 logowanie jest pod /login/, a platforma pod /. Linki z e-maili i logowanie społecznościowe wracają na /home/
// (adres dozwolony w Supabase, przekierowany na / z zachowaniem parametrów); tam auth.js kończy weryfikację i reset hasła.
(() => {
  const SUPABASE_URL = "https://aruivojpzsotaenoppti.supabase.co", KEY = "sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq";
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const NICK = /^[A-Za-z0-9]{3,24}$/;
  const $ = (id) => document.getElementById(id);
  const client = window.supabase?.createClient?.(SUPABASE_URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } });
  const HOME = location.origin + "/home/";
  let mode = "login", socialOn = false;
  const msg = (t, err = false) => { const m = $("lg-msg"); m.textContent = t; m.dataset.error = String(err); };
  // Przed otwarciem (26.12.2026) wchodzi tylko admin i redaktor: rolę sprawdza serwer i wydaje przepustkę (functions/gate.js).
  const closed = document.documentElement.hasAttribute("data-closed");
  async function allowed() {
    if (!closed) return true;
    try {
      const { data } = await client.auth.getSession(), r = await fetch("/gate", { method: "POST", headers: { authorization: "Bearer " + data.session.access_token } }), d = await r.json();
      if (d.open || d.ok) return true; if (d.ok === false) { msg("Owltips відкривається 14 січня 2027. До того часу доступ має лише команда.", true); return false; }
    } catch { /* komunikat niżej */ }
    msg("Не вдалося перевірити доступ. Спробуйте ще раз за мить.", true); return false;
  }
  const go = async () => { if (!(await allowed())) return; let to = params.get("auth") === "reset-password" ? "/?auth=reset-password" : "/"; try { const a = sessionStorage.getItem("owltips-after-login") || ""; if (/^\/(news\/[a-z0-9-]+\/?)?(#[\w-]*)?$/.test(a)) to = a; sessionStorage.removeItem("owltips-after-login"); } catch {} window.OwlTransition ? window.OwlTransition.go(to) : location.replace(to); };

  // Kod polecający z linku ?ref= (ten sam zapis co na platformie: 30 dni).
  const params = new URLSearchParams(location.search);
  const ref = params.get("ref");
  if (ref && NICK.test(ref)) { try { localStorage.setItem("owltips-ref", JSON.stringify({ code: ref, at: Date.now() })); } catch {} }
  const savedRef = () => { try { const s = JSON.parse(localStorage.getItem("owltips-ref") || "null"); return s && Date.now() - (s.at || 0) < 30 * 86400e3 ? s.code : ""; } catch { return ""; } };

  function setMode(m) {
    if (closed && m === "signup") m = "login"; mode = m;
    const signup = m === "signup", reset = m === "reset";
    $("tab-login").setAttribute("aria-selected", String(m === "login"));
    $("tab-signup").setAttribute("aria-selected", String(signup));
    document.querySelector(".lg-tabs").hidden = reset;
    $("f-nick").hidden = !signup; $("f-ref").hidden = !signup; $("f-pass").hidden = reset;
    $("lg-pass").autocomplete = signup ? "new-password" : "current-password";
    $("lg-sub").textContent = reset ? "Ми надішлемо посилання для встановлення нового пароля" : signup ? "Створіть безкоштовний обліковий запис" : closed ? "Вхід для команди" : "Увійдіть або зареєструйтеся";
    $("lg-submit").textContent = reset ? "Надіслати посилання" : signup ? "Зареєструватися" : "Увійти";
    $("lg-forgot").hidden = reset || signup; $("lg-back").hidden = !reset; $("lg-social").hidden = reset || !socialOn;
    if (signup && !$("lg-ref").value) $("lg-ref").value = savedRef();
    msg("");
  }
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  $("lg-forgot").addEventListener("click", () => setMode("reset"));
  $("lg-eye").addEventListener("click", () => { const i = $("lg-pass"), show = i.type === "password"; i.type = show ? "text" : "password"; $("lg-eye").setAttribute("aria-pressed", String(show)); $("lg-eye").setAttribute("aria-label", show ? "Приховати пароль" : "Показати пароль"); i.focus(); });
  // Błąd przy konkretnym polu: oznaczenie i fokus na nim.
  const fieldErr = (id) => { document.querySelectorAll("#lg-form input").forEach((x) => x.removeAttribute("aria-invalid")); const el = id && $(id); if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } };
  $("lg-back").addEventListener("click", () => setMode("login"));
  setMode(params.get("mode") === "signup" || ref ? "signup" : params.get("mode") === "reset" ? "reset" : "login");

  const ERR = { "Invalid login credentials": "Неправильна адреса або пароль.", "Email not confirmed": "Підтвердьте адресу електронної пошти — посилання ми надіслали в листі після реєстрації.", "User already registered": "Обліковий запис із цією адресою вже існує. Увійдіть.",
    "Email rate limit exceeded": "Ми вже надіслали кілька листів. Спробуйте ще раз за кілька хвилин.",
    "For security purposes, you can only request this after 60 seconds.": "З міркувань безпеки зачекайте хвилину та спробуйте ще раз.",
    "Password should be at least 10 characters.": "Пароль має містити щонайменше 10 символів.",
    "Unable to validate email address: invalid format": "Укажіть правильну адресу електронної пошти, напр. ivan@poshta.ua." };
  $("lg-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("lg-email").value.trim().toLowerCase(), password = $("lg-pass").value, nick = $("lg-nick").value.trim(), code = $("lg-ref").value.trim();
    const btn = $("lg-submit"), label = btn.textContent; btn.disabled = true; btn.textContent = mode === "reset" ? "Надсилання…" : mode === "signup" ? "Створення облікового запису…" : "Вхід…"; msg(""); fieldErr(null);
    try {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fieldErr("lg-email"); throw Error("Укажіть правильну адресу електронної пошти, напр. ivan@poshta.ua."); }
      if (!client) throw Error("Вхід тимчасово недоступний. Оновіть сторінку.");
      if (mode === "login") {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await go(); return;
      }
      if (mode === "reset") {
        const redirect = new URL(HOME); redirect.searchParams.set("auth", "reset-password");
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirect.href });
        if (error) throw error;
        msg("Якщо обліковий запис існує, ми надіслали посилання для зміни пароля."); return;
      }
      if (password.length < 10) { fieldErr("lg-pass"); throw Error("Пароль має містити щонайменше 10 символів."); }
      if (!NICK.test(nick)) { fieldErr("lg-nick"); throw Error("Псевдонім: 3–24 символи, лише латинські літери A–Z і цифри (без кирилиці, пробілів і символів)."); }
      if (code && !NICK.test(code)) throw Error("Реферальний код — це псевдонім того, хто запросив: 3–24 літери A–Z або цифри.");
      if (code && code.toLowerCase() === nick.toLowerCase()) throw Error("Ви не можете запросити самого себе.");
      const a = await fetch(API + "/nickname-available?name=" + encodeURIComponent(nick), { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (a && a.available === false) { fieldErr("lg-nick"); throw Error("Цей псевдонім уже зайнятий. Виберіть інший."); }
      try { if (code) localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() })); } catch {}
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: nick }, emailRedirectTo: HOME } });
      if (error) throw error;
      if (data.session) { go(); return; }
      msg("Ми надіслали посилання для підтвердження на " + email + ". Натисніть його, щоб завершити реєстрацію.");
      $("lg-form").reset(); if (code) $("lg-ref").value = code;
    } catch (err) {
      msg(ERR[err?.message] || err?.message || "Щось пішло не так. Спробуйте ще раз.", true);
    } finally { btn.disabled = false; btn.textContent = label; }
  });
  // Google, Discord, X i Telegram (23.12.2026). Przycisk pokazuje się dopiero, gdy dostawca jest włączony w Supabase.
  // Telegram to własny dostawca (custom:telegram), którego lista ustawień może nie podawać — włącza go stała poniżej.
  const TELEGRAM_ON = false;
  const social = $("lg-social"), oauth = [...document.querySelectorAll("[data-oauth]")];
  fetch(SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: KEY } }).then((r) => r.ok ? r.json() : null).then((d) => {
    oauth.forEach((b) => { b.hidden = b.dataset.oauth === "custom:telegram" ? !TELEGRAM_ON : d?.external?.[b.dataset.oauth] !== true; });
    socialOn = oauth.some((b) => !b.hidden); social.hidden = !socialOn || mode === "reset";
  }).catch(() => {});
  oauth.forEach((b) => b.addEventListener("click", async () => {
    const code = $("lg-ref").value.trim();
    msg(""); fieldErr(null);
    if (mode === "signup" && code && !NICK.test(code)) { fieldErr("lg-ref"); msg("Реферальний код — це псевдонім того, хто запросив: 3–24 літери A–Z або цифри.", true); return; }
    oauth.forEach((x) => { x.disabled = true; });
    try {
      if (!client) throw Error("Вхід тимчасово недоступний. Оновіть сторінку.");
      try { if (mode === "signup" && code) localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() })); sessionStorage.setItem("owltips-oauth", "1"); } catch {}
      const { error } = await client.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: HOME } });
      if (error) throw error;
    } catch { oauth.forEach((x) => { x.disabled = false; }); msg("Не вдалося відкрити вхід. Спробуйте ще раз або скористайтеся поштою.", true); }
  }));
  // Powrót przyciskiem „wstecz” ze strony dostawcy: przyciski znów aktywne.
  addEventListener("pageshow", () => oauth.forEach((x) => { x.disabled = false; }));
  if (params.get("oauth") === "error") { msg("Вхід перервано. Спробуйте ще раз або скористайтеся поштою.", true); history.replaceState(null, "", location.pathname); }
  client?.auth.getSession().then(({ data }) => { if (data?.session && (mode !== "reset" || closed && params.has("code"))) go(); });
})();
