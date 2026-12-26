"use strict";
// Logowanie, rejestracja, reset i nowe hasło Owltips (22.12.2026; przebudowa 26.12.2026, etap 2). Po zalogowaniu → strona główna albo miejsce, z którego ktoś przyszedł.
// Linki z e-maili i logowanie społecznościowe wracają na /home/ (adres dozwolony w Supabase): potwierdzenie konta kończy się na platformie, zmiana hasła tutaj.
(() => {
  const SUPABASE_URL = "https://aruivojpzsotaenoppti.supabase.co", KEY = "sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq";
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const TERMS_VERSION = "2026-12-25"; // ta sama co w tools/build-i18n.mjs; pilnuje tego test
  const NICK = /^[A-Za-z0-9]{3,24}$/, MIN = 10;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  const tokenHash = params.get("type") === "recovery" ? params.get("token_hash") : null;
  const recovery = params.get("auth") === "reset-password" || !!tokenHash || hash.get("type") === "recovery";
  const client = window.supabase?.createClient?.(SUPABASE_URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } });
  const HOME = location.origin + "/home/";
  let mode = "login", socialOn = false, busy = false;
  const msg = (t, err = false) => { const m = $("lg-msg"); m.textContent = t; m.dataset.error = String(err); };
  // Błąd z gotowym komunikatem dla użytkownika; wszystkie inne dostają tekst z ERR albo ogólny.
  const fail = (text, field) => Object.assign(Error(text), { own: true, field });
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
  const go = async () => {
    if (!(await allowed())) return; let to = "/";
    try { const a = sessionStorage.getItem("owltips-after-login") || ""; if (/^\/(news\/[a-z0-9-]+\/?)?(#[\w-]*)?$/.test(a)) to = a; sessionStorage.removeItem("owltips-after-login"); } catch { /* bez pamięci przeglądarki */ }
    window.OwlTransition ? window.OwlTransition.go(to) : location.replace(to);
  };

  // Kod polecający z linku ?ref= (ten sam zapis co na platformie: 30 dni).
  const ref = params.get("ref"), saveRef = (code) => { try { localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() })); } catch { /* bez pamięci przeglądarki */ } };
  if (ref && NICK.test(ref)) saveRef(ref);
  const savedRef = () => { try { const s = JSON.parse(localStorage.getItem("owltips-ref") || "null"); return s && Date.now() - (s.at || 0) < 30 * 86400e3 ? s.code : ""; } catch { return ""; } };

  const TEXT = {
    login: { title: "Вітаємо в Owltips", sub: closed ? "Вхід для команди" : "Увійдіть або зареєструйтеся", submit: "Увійти", busy: "Вхід…" },
    signup: { title: "Вітаємо в Owltips", sub: "Створіть безкоштовний обліковий запис", submit: "Зареєструватися", busy: "Створення облікового запису…" },
    reset: { title: "Забули пароль?", sub: "Ми надішлемо посилання для встановлення нового пароля", submit: "Надіслати посилання", busy: "Надсилання…" },
    update: { title: "Установіть новий пароль", sub: "Після цього ви одразу ввійдете", submit: "Зберегти новий пароль", busy: "Збереження…" },
  };
  // „tips” w nazwie Owltips w kolorze marki.
  function drawTitle(text) { const [before, ...rest] = text.split("Owltips"), h = $("lg-title"); if (!rest.length) { h.textContent = text; return; } const s = document.createElement("span"); s.textContent = "tips"; h.replaceChildren(before + "Owl", s, rest.join("Owltips")); }
  function setMode(m) {
    if (closed && m === "signup") m = "login"; mode = m;
    const signup = m === "signup", reset = m === "reset", update = m === "update";
    $("tab-login").setAttribute("aria-selected", String(m === "login")); $("tab-signup").setAttribute("aria-selected", String(signup));
    document.querySelector(".lg-tabs").hidden = reset || update;
    $("f-nick").hidden = $("f-hint").hidden = $("f-ref").hidden = $("f-terms").hidden = !signup; $("f-pass").hidden = reset; $("f-email").hidden = update; $("f-again").hidden = !update;
    $("lg-pass").autocomplete = signup || update ? "new-password" : "current-password"; $("lg-pass").placeholder = signup || update ? "мін. 10 символів" : "";
    document.querySelector(".lg-inner").dataset.screen = m; drawTitle(TEXT[m].title); $("lg-sub").textContent = TEXT[m].sub; if (!busy) $("lg-submit").textContent = TEXT[m].submit;
    $("lg-forgot").hidden = m !== "login"; $("lg-back").hidden = !reset && !update; $("lg-social").hidden = reset || update || !socialOn;
    if (signup && !$("lg-ref").value) $("lg-ref").value = savedRef();
    resendFor(""); fieldErr(null); msg("");
  }
  // Flagi: wybrany język zapisuje serwer w ciasteczku; rejestracja i reset zostają otwarte po zmianie języka.
  document.querySelectorAll("#lg-langs a").forEach((a) => { if (a.lang === (document.documentElement.lang || "pl")) a.setAttribute("aria-current", "true"); a.addEventListener("click", () => { a.search = mode === "signup" || mode === "reset" ? "?mode=" + mode : ""; }); });
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  $("lg-forgot").addEventListener("click", () => { setMode("reset"); $("lg-email").focus(); });
  $("lg-back").addEventListener("click", () => { setMode("login"); $("lg-email").focus(); });
  $("lg-eye").addEventListener("click", () => { const i = $("lg-pass"), show = i.type === "password"; i.type = $("lg-again").type = show ? "text" : "password"; $("lg-eye").setAttribute("aria-pressed", String(show)); $("lg-eye").setAttribute("aria-label", show ? "Приховати пароль" : "Показати пароль"); i.focus(); });
  // Błąd przy konkretnym polu: oznaczenie i fokus na nim.
  function fieldErr(id) { document.querySelectorAll("#lg-form input").forEach((x) => x.removeAttribute("aria-invalid")); const el = id && $(id); if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } }

  // Ponowne wysłanie linku potwierdzającego: przycisk pod komunikatem, najwcześniej po minucie od poprzedniego.
  let resendTo = "", resendAt = 0, resendTick = null;
  function resendDraw() {
    const b = $("lg-resend"), left = Math.ceil((resendAt - Date.now()) / 1000); b.hidden = !resendTo; b.disabled = left > 0;
    b.textContent = left > 0 ? "Надіслати посилання ще раз через {n} с".replace("{n}", left) : "Надіслати посилання ще раз";
    if (left <= 0 || !resendTo) { clearInterval(resendTick); resendTick = null; }
  }
  function resendFor(email, wait = 0) { resendTo = email; resendAt = Date.now() + wait * 1000; clearInterval(resendTick); resendTick = email && wait ? setInterval(resendDraw, 1000) : null; resendDraw(); }
  $("lg-resend").addEventListener("click", async () => {
    const email = resendTo; resendFor(email, 60);
    const { error } = await client.auth.resend({ type: "signup", email, options: { emailRedirectTo: HOME } }).catch((e) => ({ error: e }));
    if (resendTo !== email) return; if (error) msg(textOf(error), true); else msg("Ми надіслали нове посилання на {email}. Перевірте також папку зі спамом.".replace("{email}", email));
  });

  const ERR = { invalid_credentials: "Неправильна адреса або пароль.", email_not_confirmed: "Підтвердьте адресу e-mail: натисніть посилання в листі, який ми надіслали після реєстрації.",
    user_already_exists: "Обліковий запис із цією адресою вже існує. Увійдіть.", email_exists: "Обліковий запис із цією адресою вже існує. Увійдіть.",
    over_email_send_rate_limit: "Ми вже надіслали кілька листів. Спробуйте ще раз за кілька хвилин.", over_request_rate_limit: "Забагато спроб. Зачекайте кілька хвилин і спробуйте ще раз.",
    weak_password: "Цей пароль надто легко вгадати. Виберіть інший, щонайменше 10 символів.", same_password: "Новий пароль має відрізнятися від поточного.",
    email_address_invalid: "Укажіть правильну адресу електронної пошти, напр. ivan@poshta.ua.", validation_failed: "Укажіть правильну адресу електронної пошти, напр. ivan@poshta.ua.", signup_disabled: "Реєстрацію зараз закрито.", user_banned: "Цей обліковий запис заблоковано.",
    session_not_found: "Термін дії посилання для зміни пароля минув. Надішліть нове.", reauthentication_needed: "Термін дії посилання для зміни пароля минув. Надішліть нове." };
  // Starsze odpowiedzi serwera logowania mają sam tekst, bez kodu.
  const OLD = { "Invalid login credentials": "invalid_credentials", "Email not confirmed": "email_not_confirmed", "User already registered": "user_already_exists" };
  function textOf(err) {
    if (err?.own) return err.message; const code = err?.code || OLD[err?.message]; if (!ERR[code]) console.warn("auth_error", code || err?.message);
    return ERR[code] || (err?.status === 429 ? ERR.over_request_rate_limit : "Щось пішло не так. Перевірте з’єднання та спробуйте ще раз.");
  }
  $("lg-form").addEventListener("submit", async (e) => {
    e.preventDefault(); if (busy) return;
    const email = $("lg-email").value.trim().toLowerCase(), password = $("lg-pass").value, nick = $("lg-nick").value.trim(), code = $("lg-ref").value.trim(), btn = $("lg-submit"), started = mode;
    busy = true; btn.disabled = true; btn.textContent = TEXT[mode].busy; msg(""); fieldErr(null); resendFor("");
    try {
      if (!client) throw fail("Вхід тимчасово недоступний. Оновіть сторінку.");
      if (mode !== "update" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail("Укажіть правильну адресу електронної пошти, напр. ivan@poshta.ua.", "lg-email");
      if (mode === "login") {
        if (!password) throw fail("Введіть пароль.", "lg-pass");
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await go(); return;
      }
      if (mode === "reset") {
        const redirect = new URL(HOME); redirect.searchParams.set("auth", "reset-password");
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirect.href });
        if (error) throw error;
        msg("Якщо обліковий запис існує, ми надіслали посилання для зміни пароля. Відкрийте його в цьому ж браузері."); return;
      }
      if (password.length < MIN) throw fail("Пароль має містити щонайменше 10 символів.", "lg-pass");
      if (mode === "update") {
        if (password !== $("lg-again").value) throw fail("Паролі не збігаються.", "lg-again");
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        await client.auth.signOut({ scope: "others" }).catch(() => {}); // stare sesje na innych urządzeniach przestają działać
        msg("Пароль змінено."); setTimeout(go, 900); return;
      }
      if (!NICK.test(nick)) throw fail("Псевдонім: 3–24 символи, лише латинські літери A–Z і цифри (без кирилиці, пробілів і символів).", "lg-nick");
      if (code && !NICK.test(code)) throw fail("Реферальний код — це псевдонім того, хто запросив: 3–24 літери A–Z або цифри.", "lg-ref");
      if (code && code.toLowerCase() === nick.toLowerCase()) throw fail("Ви не можете запросити самого себе.", "lg-ref");
      if (!$("lg-terms").checked) throw fail("Прийміть умови користування, щоб створити обліковий запис.", "lg-terms");
      const a = await fetch(API + "/nickname-available?name=" + encodeURIComponent(nick), { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (a && a.available === false) throw fail("Цей псевдонім уже зайнятий. Виберіть інший.", "lg-nick");
      if (code) saveRef(code);
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: nick, terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString() }, emailRedirectTo: HOME } });
      if (error) throw error;
      if (data.session) { await go(); return; }
      $("lg-form").reset(); if (code) $("lg-ref").value = code;
      msg("Ми надіслали посилання на {email}. Натисніть його, щоб завершити реєстрацію. Перевірте також папку зі спамом.".replace("{email}", email)); resendFor(email, 60);
    } catch (err) {
      msg(textOf(err), true); if (err?.field) fieldErr(err.field);
      if ((err?.code || OLD[err?.message]) === "email_not_confirmed" && started === "login") resendFor(email);
    } finally { busy = false; btn.disabled = false; btn.textContent = TEXT[mode].submit; }
  });

  // Google, Discord, X i Telegram (23.12.2026). Przycisk pokazuje się dopiero, gdy dostawca jest włączony w Supabase.
  // Nowe konto z tych serwisów akceptuje regulamin na platformie, razem z wyborem pseudonimu.
  // Telegram to własny dostawca (custom:telegram), którego lista ustawień może nie podawać — włącza go stała poniżej.
  const TELEGRAM_ON = false;
  const social = $("lg-social"), oauth = [...document.querySelectorAll("[data-oauth]")];
  fetch(SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: KEY } }).then((r) => r.ok ? r.json() : null).then((d) => {
    oauth.forEach((b) => { b.hidden = b.dataset.oauth === "custom:telegram" ? !TELEGRAM_ON : d?.external?.[b.dataset.oauth] !== true; });
    socialOn = oauth.some((b) => !b.hidden); social.hidden = !socialOn || mode === "reset" || mode === "update";
  }).catch(() => {});
  oauth.forEach((b) => b.addEventListener("click", async () => {
    const code = $("lg-ref").value.trim();
    msg(""); fieldErr(null);
    if (mode === "signup" && code && !NICK.test(code)) { msg("Реферальний код — це псевдонім того, хто запросив: 3–24 літери A–Z або цифри.", true); fieldErr("lg-ref"); return; }
    oauth.forEach((x) => { x.disabled = true; });
    try {
      if (!client) throw Error("client");
      if (mode === "signup" && code) saveRef(code); try { sessionStorage.setItem("owltips-oauth", "1"); } catch { /* bez pamięci przeglądarki */ }
      const { error } = await client.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: HOME } });
      if (error) throw error;
    } catch { oauth.forEach((x) => { x.disabled = false; }); msg("Не вдалося відкрити вхід. Спробуйте ще раз або скористайтеся поштою.", true); }
  }));
  // Powrót przyciskiem „wstecz” ze strony dostawcy: przyciski znów aktywne.
  addEventListener("pageshow", () => oauth.forEach((x) => { x.disabled = false; }));

  // ---------- start: link z e-maila, powrót od dostawcy albo zwykłe wejście ----------
  (async () => {
    const linkError = params.has("error") || params.has("error_description") || hash.has("error_description"), failedOauth = params.get("oauth") === "error";
    setMode(recovery ? "update" : params.get("mode") === "signup" || ref ? "signup" : params.get("mode") === "reset" ? "reset" : "login");
    if (recovery) {
      $("lg-submit").disabled = true; let session = null;
      try { if (tokenHash) await client.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" }); if (!linkError) session = (await client.auth.getSession()).data?.session; } catch { /* komunikat niżej */ }
      history.replaceState(null, "", location.pathname); $("lg-submit").disabled = false;
      if (session) { $("lg-pass").focus(); return; }
      setMode("reset"); msg("Посилання для зміни пароля застаріло, вже використане або відкрите в іншому браузері. Надішліть нове.", true); return;
    }
    if (failedOauth || linkError) {
      msg(failedOauth ? "Вхід перервано. Спробуйте ще раз або скористайтеся поштою." : "Це посилання застаріло або вже використане. Увійдіть, і за потреби ми надішлемо нове.", true);
      history.replaceState(null, "", location.pathname); return;
    }
    const { data } = await client?.auth.getSession() || {}; if (data?.session && mode !== "reset") go();
  })();
})();
