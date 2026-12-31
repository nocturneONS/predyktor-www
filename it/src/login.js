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
      if (d.open || d.ok) return true; if (d.ok === false) { msg("Owltips apre il 14 gennaio 2027. Fino ad allora entra solo il team.", true); return false; }
    } catch { /* komunikat niżej */ }
    msg("Impossibile verificare l'accesso. Riprova tra poco.", true); return false;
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
    login: { title: "Ti diamo il benvenuto su Owltips", sub: "Accedi o crea un account", submit: "Accedi", busy: "Accesso in corso…" },
    signup: { title: "Ti diamo il benvenuto su Owltips", sub: "Crea un account gratuito", submit: "Crea account", busy: "Creazione account…" },
    reset: { title: "Password dimenticata?", sub: "Ti invieremo un link per impostare una nuova password", submit: "Invia link", busy: "Invio…" },
    update: { title: "Imposta una nuova password", sub: "Poi accederai subito", submit: "Salva nuova password", busy: "Salvataggio…" },
  };
  // „tips” w nazwie Owltips w kolorze marki.
  function drawTitle(text) { const [before, ...rest] = text.split("Owltips"), h = $("lg-title"); if (!rest.length) { h.textContent = text; return; } const s = document.createElement("span"); s.textContent = "tips"; h.replaceChildren(before + "Owl", s, rest.join("Owltips")); }
  function setMode(m) {
    mode = m;
    const signup = m === "signup", reset = m === "reset", update = m === "update";
    $("tab-login").setAttribute("aria-selected", String(m === "login")); $("tab-signup").setAttribute("aria-selected", String(signup));
    document.querySelector(".lg-tabs").hidden = reset || update;
    $("f-nick").hidden = $("f-ref").hidden = $("f-terms").hidden = !signup; $("lg-18").hidden = reset || update; $("lg-logo").toggleAttribute("hidden", !reset && !update); $("f-pass").hidden = reset; $("f-email").hidden = update; $("f-again").hidden = !update;
    $("lg-pass").autocomplete = signup || update ? "new-password" : "current-password"; $("lg-pass").placeholder = signup || update ? "min. 10 caratteri" : "";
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
  $("lg-eye").addEventListener("click", () => { const i = $("lg-pass"), show = i.type === "password"; i.type = $("lg-again").type = show ? "text" : "password"; $("lg-eye").setAttribute("aria-pressed", String(show)); $("lg-eye").setAttribute("aria-label", show ? "Nascondi password" : "Mostra password"); i.focus(); });
  // Błąd przy konkretnym polu: oznaczenie i fokus na nim.
  function fieldErr(id) { document.querySelectorAll("#lg-form input").forEach((x) => x.removeAttribute("aria-invalid")); const el = id && $(id); if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } }

  // Ponowne wysłanie linku potwierdzającego: przycisk pod komunikatem, najwcześniej po minucie od poprzedniego.
  let resendTo = "", resendAt = 0, resendTick = null;
  function resendDraw() {
    const b = $("lg-resend"), left = Math.ceil((resendAt - Date.now()) / 1000); b.hidden = !resendTo; b.disabled = left > 0;
    b.textContent = left > 0 ? "Invia di nuovo il link tra {n} s".replace("{n}", left) : "Invia di nuovo il link";
    if (left <= 0 || !resendTo) { clearInterval(resendTick); resendTick = null; }
  }
  function resendFor(email, wait = 0) { resendTo = email; resendAt = Date.now() + wait * 1000; clearInterval(resendTick); resendTick = email && wait ? setInterval(resendDraw, 1000) : null; resendDraw(); }
  $("lg-resend").addEventListener("click", async () => {
    const email = resendTo; resendFor(email, 60);
    const { error } = await client.auth.resend({ type: "signup", email, options: { emailRedirectTo: HOME } }).catch((e) => ({ error: e }));
    if (resendTo !== email) return; if (error) msg(textOf(error), true); else msg("Abbiamo inviato un nuovo link a {email}. Controlla anche la cartella spam.".replace("{email}", email));
  });

  const ERR = { invalid_credentials: "E-mail o password errata.", email_not_confirmed: "Conferma il tuo indirizzo email: clicca sul link nel messaggio inviato dopo la registrazione.",
    user_already_exists: "Esiste già un account con questo indirizzo. Accedi.", email_exists: "Esiste già un account con questo indirizzo. Accedi.",
    over_email_send_rate_limit: "Abbiamo già inviato diversi messaggi. Riprova tra qualche minuto.", over_request_rate_limit: "Troppi tentativi. Attendi qualche minuto e riprova.",
    weak_password: "Questa password è troppo facile da indovinare. Scegline un’altra di almeno 10 caratteri.", same_password: "La nuova password deve essere diversa da quella attuale.",
    email_address_invalid: "Inserisci un indirizzo e-mail valido.", validation_failed: "Inserisci un indirizzo e-mail valido.", signup_disabled: "La registrazione è al momento chiusa.", user_banned: "Questo account è bloccato.",
    session_not_found: "Il link per cambiare la password è scaduto. Richiedine uno nuovo.", reauthentication_needed: "Il link per cambiare la password è scaduto. Richiedine uno nuovo." };
  // Starsze odpowiedzi serwera logowania mają sam tekst, bez kodu.
  const OLD = { "Invalid login credentials": "invalid_credentials", "Email not confirmed": "email_not_confirmed", "User already registered": "user_already_exists" };
  function textOf(err) {
    if (err?.own) return err.message; const code = err?.code || OLD[err?.message]; if (!ERR[code]) console.warn("auth_error", code || err?.message);
    return ERR[code] || (err?.status === 429 ? ERR.over_request_rate_limit : "Qualcosa è andato storto. Controlla la connessione e riprova.");
  }
  $("lg-form").addEventListener("submit", async (e) => {
    e.preventDefault(); if (busy) return;
    const email = $("lg-email").value.trim().toLowerCase(), password = $("lg-pass").value, nick = $("lg-nick").value.trim(), code = $("lg-ref").value.trim(), btn = $("lg-submit"), started = mode;
    busy = true; btn.disabled = true; btn.textContent = TEXT[mode].busy; msg(""); fieldErr(null); resendFor("");
    try {
      if (!client) throw fail("L'accesso non è al momento disponibile. Ricarica la pagina.");
      if (mode !== "update" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail("Inserisci un indirizzo e-mail valido.", "lg-email");
      if (mode === "login") {
        if (!password) throw fail("Inserisci la password.", "lg-pass");
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await go(); return;
      }
      if (mode === "reset") {
        const redirect = new URL(HOME); redirect.searchParams.set("auth", "reset-password");
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirect.href });
        if (error) throw error;
        msg("Se l’account esiste, abbiamo inviato un link per cambiare la password. Aprilo in questo stesso browser."); return;
      }
      if (password.length < MIN) throw fail("La password deve avere almeno 10 caratteri.", "lg-pass");
      if (mode === "update") {
        if (password !== $("lg-again").value) throw fail("Le password non coincidono.", "lg-again");
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        await client.auth.signOut({ scope: "others" }).catch(() => {}); // stare sesje na innych urządzeniach przestają działać
        msg("La password è stata cambiata."); setTimeout(go, 900); return;
      }
      if (!NICK.test(nick)) throw fail("Nickname: 3–24 caratteri, solo lettere A–Z e cifre (senza accenti, spazi e simboli).", "lg-nick");
      if (code && !NICK.test(code)) throw fail("Il codice invito è il nickname di chi ti invita: 3–24 lettere A–Z o cifre.", "lg-ref");
      if (code && code.toLowerCase() === nick.toLowerCase()) throw fail("Non puoi invitare te stesso.", "lg-ref");
      if (!$("lg-terms").checked) throw fail(document.documentElement.dataset.country === "us" ? "Conferma di aver compiuto 21 anni, di accettare i termini di servizio e di aver letto l’informativa sulla privacy." : "Conferma di essere maggiorenne, di accettare i termini di servizio e di aver letto l’informativa sulla privacy.", "lg-terms");
      const a = await fetch(API + "/nickname-available?name=" + encodeURIComponent(nick), { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (a && a.available === false) throw fail("Questo nickname è già in uso. Scegline un altro.", "lg-nick");
      if (code) saveRef(code);
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: nick, terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString(), adult_confirmed: true }, emailRedirectTo: HOME } });
      if (error) throw closed ? fail("La registrazione è al momento chiusa.") : error;
      if (data.session) { await go(); return; }
      $("lg-form").reset(); if (code) $("lg-ref").value = code;
      msg("Abbiamo inviato un link a {email}. Cliccalo per completare la registrazione. Controlla anche la cartella spam.".replace("{email}", email)); resendFor(email, 60);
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
        if (!r?.id_token) { msg("L'accesso è stato interrotto. Riprova o usa l'e-mail.", true); return; }
        const { error } = await client.auth.signInWithIdToken({ provider: "custom:telegram", token: r.id_token, nonce: key.raw });
        if (!error) { await go(); return; }
        console.warn("telegram_login_failed", error.code || error.message); msg(closed && /saving new user|signup/i.test(error.message || "") ? "La registrazione è al momento chiusa." : "Impossibile aprire l'accesso. Riprova o usa l'e-mail.", true);
      } catch { msg("Impossibile aprire l'accesso. Riprova o usa l'e-mail.", true); }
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
    msg(""); fieldErr(null); if (b.hasAttribute("data-off")) { msg("Questo accesso non è ancora collegato.", true); return; }
    if (mode === "signup" && code && !NICK.test(code)) { msg("Il codice invito è il nickname di chi ti invita: 3–24 lettere A–Z o cifre.", true); fieldErr("lg-ref"); return; }
    oauth.forEach((x) => { x.disabled = true; });
    try {
      if (!client) throw Error("client");
      if (mode === "signup" && code) saveRef(code);
      if (b.dataset.oauth === "custom:telegram" && tgKey && window.Telegram?.Login && !window.TelegramWebviewProxy) { tgLogin(); return; }
      try { sessionStorage.setItem("owltips-oauth", "1"); } catch { /* bez pamięci przeglądarki */ }
      const { error } = await client.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: HOME } });
      if (error) throw error;
    } catch { oauth.forEach((x) => { x.disabled = false; }); msg("Impossibile aprire l'accesso. Riprova o usa l'e-mail.", true); }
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
      setMode("reset"); msg("Il link per cambiare la password è scaduto, è già stato usato o è stato aperto in un altro browser. Richiedine uno nuovo.", true); return;
    }
    if (failedOauth || linkError) {
      msg(refused ? "La registrazione è al momento chiusa." : failedOauth ? "L'accesso è stato interrotto. Riprova o usa l'e-mail." : "Questo link è scaduto o è già stato usato. Accedi e, se serve, ne invieremo uno nuovo.", true);
      history.replaceState(null, "", location.pathname); return;
    }
    const { data } = await client?.auth.getSession() || {}; if (data?.session && mode !== "reset" && !preview) go(); else { show(); if (oauthBack) { msg("L'accesso è stato interrotto. Riprova o usa l'e-mail.", true); history.replaceState(null, "", location.pathname); } }
  })().catch(show);
})();
