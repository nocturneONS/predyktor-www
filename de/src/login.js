"use strict";
// Logowanie, rejestracja, reset i nowe hasło Owltips (22.12.2026; przebudowa 26.12.2026, etap 2). Od 28.12.2026, 11:34 działa też w okienku nad platformą: openLogin w src/platform-v3.js dokleja formularz ze strony /login/ i ten plik. Po zalogowaniu → strona główna albo miejsce, z którego ktoś przyszedł.
// Linki z e-maili i logowanie społecznościowe wracają na /home/ (adres dozwolony w Supabase): potwierdzenie konta kończy się na platformie, zmiana hasła tutaj.
(() => {
  const SUPABASE_URL = "https://aruivojpzsotaenoppti.supabase.co", KEY = "sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq";
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const TERMS_VERSION = "2026-12-31-2"; // ta sama co w tools/build-i18n.mjs; pilnuje tego test
  const NICK = /^[A-Za-z0-9]{3,24}$/, MIN = 10;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  const tokenHash = params.get("type") === "recovery" ? params.get("token_hash") : null;
  const recovery = params.get("auth") === "reset-password" || !!tokenHash || hash.get("type") === "recovery";
  const box = document.getElementById("login-box"); // okienko nad platformą; na stronie /login/ go nie ma
  const client = window.OwlAuthClient || window.supabase?.createClient?.(SUPABASE_URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } });
  const HOME = location.origin + "/home/";
  let mode = "login", socialOn = false, busy = false;
  const msg = (t, err = false) => { const m = $("lg-msg"); m.textContent = t; m.dataset.error = String(err); };
  // Błąd z gotowym komunikatem dla użytkownika; wszystkie inne dostają tekst z ERR albo ogólny.
  const fail = (text, field) => Object.assign(Error(text), { own: true, field });
  // Przed otwarciem (26.12.2026) wchodzi tylko admin i redaktor: rolę sprawdza serwer i wydaje przepustkę (functions/gate.js).
  // Okno wygląda od razu tak, jak po otwarciu (właściciel, 30.12.2026, 18:59). Rejestrację do 14.01 blokuje baza.
  const preview = params.has("preview"); // ?preview: zalogowany też widzi okno, zamiast od razu przejść na platformę
  const closed = document.documentElement.hasAttribute("data-closed") || !!box?.hasAttribute("data-closed");
  async function allowed() {
    if (!closed) return true;
    try {
      const { data } = await client.auth.getSession(), r = await fetch("/gate", { method: "POST", headers: { authorization: "Bearer " + data.session.access_token } }), d = await r.json();
      if (d.open || d.ok) return true; if (d.ok === false) { msg("Owltips öffnet am 14. Januar 2027. Bis dahin hat nur das Team Zugang.", true); return false; }
    } catch { /* komunikat niżej */ }
    msg("Der Zugang konnte nicht geprüft werden. Versuche es gleich noch einmal.", true); return false;
  }
  const show = () => document.documentElement.classList.remove("lg-entering"); // formularz ukryty przez skrypt w <head>, gdy w przeglądarce jest sesja
  const go = async () => {
    if (!(await allowed())) { show(); return; } let to = "/dashboard"; // po zalogowaniu Dashboard (właściciel, 28.12.2026, 09:51); link do zamkniętej sekcji wraca do niej
    try { const a = sessionStorage.getItem("owltips-after-login") || ""; if (/^\/(?!login)(?:[a-z0-9-]+(?:\/|$))*$/i.test(a) && !/^\/(?:news)?$/.test(a)) to = a; sessionStorage.removeItem("owltips-after-login"); } catch { /* bez pamięci przeglądarki */ }
    window.OwlTransition ? window.OwlTransition.go(to) : location.replace(to);
  };

  // Kod polecający z linku ?ref= (ten sam zapis co na platformie: 30 dni).
  const ref = params.get("ref"), saveRef = (code) => { try { localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() })); } catch { /* bez pamięci przeglądarki */ } };
  if (ref && NICK.test(ref)) saveRef(ref);
  const savedRef = () => { try { const s = JSON.parse(localStorage.getItem("owltips-ref") || "null"); return s && Date.now() - (s.at || 0) < 30 * 86400e3 ? s.code : ""; } catch { return ""; } };

  const TEXT = {
    login: { title: "Willkommen bei Owltips", sub: "Melde dich an oder erstelle ein Konto", submit: "Anmelden", busy: "Anmeldung…" },
    signup: { title: "Willkommen bei Owltips", sub: "Kostenloses Konto erstellen", submit: "Konto erstellen", busy: "Konto wird erstellt…" },
    reset: { title: "Passwort vergessen?", sub: "Wir senden dir einen Link zum Festlegen eines neuen Passworts", submit: "Link senden", busy: "Wird gesendet…" },
    update: { title: "Neues Passwort festlegen", sub: "Danach melden wir dich direkt an", submit: "Neues Passwort speichern", busy: "Wird gespeichert…" },
  };
  // „tips” w nazwie Owltips w kolorze marki.
  function drawTitle(text) { const [before, ...rest] = text.split("Owltips"), h = $("lg-title"); if (!rest.length) { h.textContent = text; return; } const s = document.createElement("span"); s.textContent = "tips"; h.replaceChildren(before + "Owl", s, rest.join("Owltips")); }
  function setMode(m) {
    mode = m;
    const signup = m === "signup", reset = m === "reset", update = m === "update";
    $("tab-login").setAttribute("aria-selected", String(m === "login")); $("tab-signup").setAttribute("aria-selected", String(signup));
    document.querySelector(".lg-tabs").hidden = reset || update;
    $("f-nick").hidden = $("f-ref").hidden = $("f-terms").hidden = !signup; $("lg-18").hidden = reset || update; $("lg-logo").toggleAttribute("hidden", !reset && !update); $("f-pass").hidden = reset; $("f-email").hidden = update; $("f-again").hidden = !update;
    $("lg-pass").autocomplete = signup || update ? "new-password" : "current-password"; $("lg-pass").placeholder = signup || update ? "mind. 10 Zeichen" : "";
    document.querySelector(".lg-inner").dataset.screen = m; drawTitle(TEXT[m].title); $("lg-sub").textContent = TEXT[m].sub; if (!busy) $("lg-submit").textContent = TEXT[m].submit;
    $("lg-forgot").hidden = m !== "login"; $("lg-back").hidden = !reset && !update; $("lg-social").hidden = reset || update || !socialOn;
    if (signup && !$("lg-ref").value) $("lg-ref").value = savedRef();
    resendFor(""); fieldErr(null); msg("");
  }
  // Obie karty mają wysokość rejestracji, więc przełączenie niczego nie przesuwa (30.12.2026). Na telefonie okno dopasowuje się do karty.
  function fit() {
    const main = document.querySelector(".lg-main"), frame = document.querySelector(".signin-box"), was = mode; frame.style.minHeight = ""; if (busy || $("lg-msg").textContent || !main.offsetWidth || !document.querySelector(".lg-side").offsetWidth) return;
    setMode("signup"); const h = main.scrollHeight; setMode(was); frame.style.minHeight = "min(" + h + "px,100dvh - " + (innerHeight <= 800 ? "1rem)" : "1.5rem)");
  }
  addEventListener("resize", () => { if (document.querySelector(".lg-main").offsetWidth) fit(); });
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  $("lg-forgot").addEventListener("click", () => { setMode("reset"); $("lg-email").focus(); });
  $("lg-back").addEventListener("click", () => { setMode("login"); $("lg-email").focus(); });
  $("lg-eye").addEventListener("click", () => { const i = $("lg-pass"), show = i.type === "password"; i.type = $("lg-again").type = show ? "text" : "password"; $("lg-eye").setAttribute("aria-pressed", String(show)); $("lg-eye").setAttribute("aria-label", show ? "Passwort verbergen" : "Passwort anzeigen"); i.focus(); });
  // Błąd przy konkretnym polu: oznaczenie i fokus na nim.
  function fieldErr(id) { document.querySelectorAll("#lg-form input").forEach((x) => x.removeAttribute("aria-invalid")); const el = id && $(id); if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } }

  // Ponowne wysłanie linku potwierdzającego: przycisk pod komunikatem, najwcześniej po minucie od poprzedniego.
  let resendTo = "", resendAt = 0, resendTick = null;
  function resendDraw() {
    const b = $("lg-resend"), left = Math.ceil((resendAt - Date.now()) / 1000); b.hidden = !resendTo; b.disabled = left > 0;
    b.textContent = left > 0 ? "Link erneut senden in {n} s".replace("{n}", left) : "Link erneut senden";
    if (left <= 0 || !resendTo) { clearInterval(resendTick); resendTick = null; }
  }
  function resendFor(email, wait = 0) { resendTo = email; resendAt = Date.now() + wait * 1000; clearInterval(resendTick); resendTick = email && wait ? setInterval(resendDraw, 1000) : null; resendDraw(); }
  $("lg-resend").addEventListener("click", async () => {
    const email = resendTo; resendFor(email, 60);
    const { error } = await client.auth.resend({ type: "signup", email, options: { emailRedirectTo: HOME } }).catch((e) => ({ error: e }));
    if (resendTo !== email) return; if (error) msg(textOf(error), true); else msg("Wir haben einen neuen Link an {email} gesendet. Sieh auch im Spam-Ordner nach.".replace("{email}", email));
  });

  const ERR = { invalid_credentials: "E-Mail oder Passwort falsch.", email_not_confirmed: "Bestätige deine E-Mail-Adresse: Klicke auf den Link in der Nachricht, die wir dir nach der Registrierung gesendet haben.",
    user_already_exists: "Ein Konto mit dieser Adresse existiert bereits. Melde dich an.", email_exists: "Ein Konto mit dieser Adresse existiert bereits. Melde dich an.",
    over_email_send_rate_limit: "Wir haben bereits mehrere Nachrichten gesendet. Versuche es in ein paar Minuten erneut.", over_request_rate_limit: "Zu viele Versuche. Warte ein paar Minuten und versuche es erneut.",
    weak_password: "Dieses Passwort ist zu leicht zu erraten. Wähle ein anderes mit mindestens 10 Zeichen.", same_password: "Das neue Passwort muss sich vom bisherigen unterscheiden.",
    email_address_invalid: "Gib eine gültige E-Mail-Adresse ein.", validation_failed: "Gib eine gültige E-Mail-Adresse ein.", signup_disabled: "Die Registrierung ist derzeit geschlossen.", user_banned: "Dieses Konto ist gesperrt.",
    session_not_found: "Der Link zum Ändern des Passworts ist abgelaufen. Fordere einen neuen an.", reauthentication_needed: "Der Link zum Ändern des Passworts ist abgelaufen. Fordere einen neuen an." };
  // Starsze odpowiedzi serwera logowania mają sam tekst, bez kodu.
  const OLD = { "Invalid login credentials": "invalid_credentials", "Email not confirmed": "email_not_confirmed", "User already registered": "user_already_exists" };
  function textOf(err) {
    if (err?.own) return err.message; const code = err?.code || OLD[err?.message]; if (!ERR[code]) console.warn("auth_error", code || err?.message);
    return ERR[code] || (err?.status === 429 ? ERR.over_request_rate_limit : "Etwas ist schiefgelaufen. Prüfe deine Verbindung und versuche es erneut.");
  }
  $("lg-form").addEventListener("submit", async (e) => {
    e.preventDefault(); if (busy) return;
    const email = $("lg-email").value.trim().toLowerCase(), password = $("lg-pass").value, nick = $("lg-nick").value.trim(), code = $("lg-ref").value.trim(), btn = $("lg-submit"), started = mode;
    busy = true; btn.disabled = true; btn.textContent = TEXT[mode].busy; msg(""); fieldErr(null); resendFor("");
    try {
      if (!client) throw fail("Die Anmeldung ist vorübergehend nicht verfügbar. Lade die Seite neu.");
      if (mode !== "update" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail("Gib eine gültige E-Mail-Adresse ein.", "lg-email");
      if (mode === "login") {
        if (!password) throw fail("Gib dein Passwort ein.", "lg-pass");
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await go(); return;
      }
      if (mode === "reset") {
        const redirect = new URL(HOME); redirect.searchParams.set("auth", "reset-password");
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirect.href });
        if (error) throw error;
        msg("Falls das Konto existiert, haben wir einen Link zum Ändern des Passworts gesendet. Öffne ihn in diesem Browser."); return;
      }
      if (password.length < MIN) throw fail("Das Passwort muss mindestens 10 Zeichen haben.", "lg-pass");
      if (mode === "update") {
        if (password !== $("lg-again").value) throw fail("Die Passwörter stimmen nicht überein.", "lg-again");
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        await client.auth.signOut({ scope: "others" }).catch(() => {}); // stare sesje na innych urządzeniach przestają działać
        msg("Das Passwort wurde geändert."); setTimeout(go, 900); return;
      }
      if (!NICK.test(nick)) throw fail("Nickname: 3–24 Zeichen, nur Buchstaben A–Z und Ziffern (ohne Umlaute, Leerzeichen und Symbole).", "lg-nick");
      if (code && !NICK.test(code)) throw fail("Der Empfehlungscode ist der Nickname der werbenden Person: 3–24 Buchstaben A–Z oder Ziffern.", "lg-ref");
      if (code && code.toLowerCase() === nick.toLowerCase()) throw fail("Du kannst dich nicht selbst werben.", "lg-ref");
      if (!$("lg-terms").checked) throw fail(document.documentElement.dataset.country === "us" ? "Bestätige, dass du mindestens 21 Jahre alt bist, die Nutzungsbedingungen akzeptierst und die Datenschutzrichtlinie kennst." : "Bestätige, dass du volljährig bist, die Nutzungsbedingungen akzeptierst und die Datenschutzrichtlinie kennst.", "lg-terms");
      const a = await fetch(API + "/nickname-available?name=" + encodeURIComponent(nick), { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (a && a.available === false) throw fail("Dieser Nickname ist bereits vergeben. Wähle einen anderen.", "lg-nick");
      if (code) saveRef(code);
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: nick, terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString(), adult_confirmed: true }, emailRedirectTo: HOME } });
      if (error) throw closed ? fail("Die Registrierung ist derzeit geschlossen.") : error;
      if (data.session) { await go(); return; }
      $("lg-form").reset(); if (code) $("lg-ref").value = code;
      msg("Wir haben einen Link an {email} gesendet. Klicke darauf, um die Registrierung abzuschließen. Sieh auch im Spam-Ordner nach.".replace("{email}", email)); resendFor(email, 60);
    } catch (err) {
      msg(textOf(err), true); if (err?.field) fieldErr(err.field);
      if ((err?.code || OLD[err?.message]) === "email_not_confirmed" && started === "login") resendFor(email);
    } finally { busy = false; btn.disabled = false; btn.textContent = TEXT[mode].submit; }
  });

  // Google i Telegram (właściciel, 30.12.2026; wcześniej także Discord i X). Przycisk pokazuje się dopiero, gdy dostawca jest włączony w Supabase.
  // Nowe konto z tych serwisów akceptuje regulamin na platformie, razem z wyborem pseudonimu.
  // Telegram to własny dostawca (custom:telegram), którego lista ustawień może nie podawać — włącza go stała poniżej.
  const TELEGRAM_ON = true; // dostawca custom:telegram działa w Supabase od 30.12.2026
  // Okienko Telegrama otwierane z naszej strony (właściciel, 30.12.2026, 19:55): Telegram widzi owltips.app, a nie adres Supabase.
  // Biblioteka Telegrama oddaje podpisany żeton, a sprawdza go Supabase. Bez biblioteki albo w przeglądarce wewnątrz Telegrama zostaje zwykłe przejście.
  const TG_BOT = 9239035738; let tgKey = null; // numer bota jest jawny
  if (TELEGRAM_ON) { const s = document.createElement("script"); s.src = "https://oauth.telegram.org/js/telegram-login.js"; s.async = true; document.head.append(s); tgNonce(); }
  /** Jednorazowy klucz: Telegram dostaje skrót, Supabase oryginał. Gotowy przed kliknięciem, bo okienko musi się otworzyć od razu. */
  async function tgNonce() {
    const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), raw = hex(crypto.getRandomValues(new Uint8Array(24)));
    tgKey = null; tgKey = { raw, hash: hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw))) };
  }
  function tgLogin() {
    const key = tgKey; tgNonce();
    window.Telegram.Login.auth({ client_id: TG_BOT, scope: ["openid"], nonce: key.hash, lang: document.documentElement.lang.slice(0, 2) || "en" }, async (r) => {
      try {
        if (!r?.id_token) { msg("Die Anmeldung wurde abgebrochen. Versuche es erneut oder nutze deine E-Mail-Adresse.", true); return; }
        const { error } = await client.auth.signInWithIdToken({ provider: "custom:telegram", token: r.id_token, nonce: key.raw });
        if (!error) { await go(); return; }
        console.warn("telegram_login_failed", error.code || error.message); msg(closed && /saving new user|signup/i.test(error.message || "") ? "Die Registrierung ist derzeit geschlossen." : "Die Anmeldung konnte nicht geöffnet werden. Versuche es erneut oder nutze deine E-Mail-Adresse.", true);
      } catch { msg("Die Anmeldung konnte nicht geöffnet werden. Versuche es erneut oder nutze deine E-Mail-Adresse.", true); }
      finally { oauth.forEach((x) => { x.disabled = false; }); }
    });
  }
  const social = $("lg-social"), oauth = [...document.querySelectorAll("[data-oauth]")];
  fetch(SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: KEY } }).then((r) => r.ok ? r.json() : null).then((d) => {
    // Do otwarcia widać oba przyciski (właściciel, 30.12.2026, 18:59); niepodłączony mówi o tym po kliknięciu. Po otwarciu niepodłączony znika.
    oauth.forEach((b) => { const on = b.dataset.oauth === "custom:telegram" ? TELEGRAM_ON : d?.external?.[b.dataset.oauth] === true; b.hidden = !on && !closed; b.toggleAttribute("data-off", !on); });
    socialOn = oauth.some((b) => !b.hidden); social.hidden = !socialOn || mode === "reset" || mode === "update"; fit();
  }).catch(() => {});
  oauth.forEach((b) => b.addEventListener("click", async () => {
    const code = $("lg-ref").value.trim();
    msg(""); fieldErr(null); if (b.hasAttribute("data-off")) { msg("Diese Anmeldung ist noch nicht verbunden.", true); return; }
    if (mode === "signup" && code && !NICK.test(code)) { msg("Der Empfehlungscode ist der Nickname der werbenden Person: 3–24 Buchstaben A–Z oder Ziffern.", true); fieldErr("lg-ref"); return; }
    oauth.forEach((x) => { x.disabled = true; });
    try {
      if (!client) throw Error("client");
      if (mode === "signup" && code) saveRef(code);
      if (b.dataset.oauth === "custom:telegram" && tgKey && window.Telegram?.Login && !window.TelegramWebviewProxy) { tgLogin(); return; }
      try { sessionStorage.setItem("owltips-oauth", "1"); } catch { /* bez pamięci przeglądarki */ }
      const { error } = await client.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: HOME } });
      if (error) throw error;
    } catch { oauth.forEach((x) => { x.disabled = false; }); msg("Die Anmeldung konnte nicht geöffnet werden. Versuche es erneut oder nutze deine E-Mail-Adresse.", true); }
  }));
  // Powrót przyciskiem „wstecz” ze strony dostawcy: przyciski znów aktywne.
  addEventListener("pageshow", () => oauth.forEach((x) => { x.disabled = false; }));

  // ---------- slajdy obok formularza (30.12.2026) ----------
  // Zmieniają się same co 6 sekund, najwyżej jeden pełny obrót. Kursor, fokus albo kropka je zatrzymują; bez ruchu, gdy ktoś go wyłączył w systemie.
  const slides = [...document.querySelectorAll(".lg-slide")], dots = [...document.querySelectorAll("[data-slide]")]; let slideAt = 0, slideTick = null;
  function slide(n) {
    slideAt = n; slides.forEach((s, i) => { s.classList.toggle("lg-on", i === n); s.toggleAttribute("aria-hidden", i !== n); if (i !== n) s.setAttribute("aria-hidden", "true"); const img = s.querySelector("img[data-src]"); if (i === n && img) { img.src = img.dataset.src; img.removeAttribute("data-src"); } });
    dots.forEach((d, i) => d.toggleAttribute("aria-current", i === n)); dots[n]?.setAttribute("aria-current", "true");
  }
  const slideStop = () => { clearInterval(slideTick); slideTick = null; };
  function slidePlay() { slideStop(); let left = slides.length; if (slides.length < 2 || matchMedia("(prefers-reduced-motion:reduce)").matches || !document.querySelector(".lg-side").offsetWidth) return; slideTick = setInterval(() => { if (document.hidden) return; slide((slideAt + 1) % slides.length); if (!--left) slideStop(); }, 6000); }
  dots.forEach((d) => d.addEventListener("click", () => { slideStop(); slide(Number(d.dataset.slide)); }));
  ["pointerenter", "focusin"].forEach((e) => document.querySelector(".lg-side")?.addEventListener(e, slideStop));

  // ---------- start: link z e-maila, powrót od dostawcy albo zwykłe wejście ----------
  (async () => {
    const linkError = params.has("error") || params.has("error_description") || hash.has("error_description"), oauthBack = (() => { try { const on = sessionStorage.getItem("owltips-oauth") === "1"; sessionStorage.removeItem("owltips-oauth"); return on; } catch { return false; } })(), failedOauth = params.get("oauth") === "error" || (oauthBack && linkError);
    // Do otwarcia baza nie przyjmuje nowych kont, także z Google i Telegrama.
    const refused = closed && failedOauth && /saving new user|signup/i.test((params.get("error_description") || "") + " " + (hash.get("error_description") || ""));
    if (box) { window.OwlLogin = { show: (m) => { if (!busy) setMode(m === "signup" ? "signup" : "login"); fit(); slidePlay(); $(mode === "signup" ? "lg-nick" : "lg-email").focus({ preventScroll: true }); } }; return; }
    slidePlay(); setTimeout(fit); setMode(recovery ? "update" : params.get("mode") === "signup" || ref ? "signup" : params.get("mode") === "reset" ? "reset" : "login");
    if (recovery) {
      $("lg-submit").disabled = true; let session = null;
      try { if (tokenHash) await client.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" }); if (!linkError) session = (await client.auth.getSession()).data?.session; } catch { /* komunikat niżej */ }
      history.replaceState(null, "", location.pathname); $("lg-submit").disabled = false;
      if (session) { $("lg-pass").focus(); return; }
      setMode("reset"); msg("Der Link zum Ändern des Passworts ist abgelaufen, wurde bereits verwendet oder in einem anderen Browser geöffnet. Fordere einen neuen an.", true); return;
    }
    if (failedOauth || linkError) {
      msg(refused ? "Die Registrierung ist derzeit geschlossen." : failedOauth ? "Die Anmeldung wurde abgebrochen. Versuche es erneut oder nutze deine E-Mail-Adresse." : "Dieser Link ist abgelaufen oder wurde bereits verwendet. Melde dich an; bei Bedarf senden wir einen neuen.", true);
      history.replaceState(null, "", location.pathname); return;
    }
    const { data } = await client?.auth.getSession() || {}; if (data?.session && mode !== "reset" && !preview) go(); else { show(); if (oauthBack) { msg("Die Anmeldung wurde abgebrochen. Versuche es erneut oder nutze deine E-Mail-Adresse.", true); history.replaceState(null, "", location.pathname); } }
  })().catch(show);
})();
