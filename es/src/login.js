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
      if (d.open || d.ok) return true; if (d.ok === false) { msg("Owltips abre el 14 de enero de 2027. Hasta entonces solo entra el equipo.", true); return false; }
    } catch { /* komunikat niżej */ }
    msg("No se pudo comprobar el acceso. Inténtalo de nuevo en un momento.", true); return false;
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
    $("lg-sub").textContent = reset ? "Te enviaremos un enlace para crear una nueva contraseña" : signup ? "Crea una cuenta gratis" : closed ? "Acceso para el equipo" : "Inicia sesión o crea una cuenta";
    $("lg-submit").textContent = reset ? "Enviar enlace" : signup ? "Crear cuenta" : "Iniciar sesión";
    $("lg-forgot").hidden = reset || signup; $("lg-back").hidden = !reset; $("lg-social").hidden = reset || !socialOn;
    if (signup && !$("lg-ref").value) $("lg-ref").value = savedRef();
    msg("");
  }
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  $("lg-forgot").addEventListener("click", () => setMode("reset"));
  $("lg-eye").addEventListener("click", () => { const i = $("lg-pass"), show = i.type === "password"; i.type = show ? "text" : "password"; $("lg-eye").setAttribute("aria-pressed", String(show)); $("lg-eye").setAttribute("aria-label", show ? "Ocultar contraseña" : "Mostrar contraseña"); i.focus(); });
  // Błąd przy konkretnym polu: oznaczenie i fokus na nim.
  const fieldErr = (id) => { document.querySelectorAll("#lg-form input").forEach((x) => x.removeAttribute("aria-invalid")); const el = id && $(id); if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } };
  $("lg-back").addEventListener("click", () => setMode("login"));
  setMode(params.get("mode") === "signup" || ref ? "signup" : params.get("mode") === "reset" ? "reset" : "login");

  const ERR = { "Invalid login credentials": "Correo o contraseña incorrectos.", "Email not confirmed": "Confirma tu correo. Enviamos el enlace en el mensaje posterior al registro.", "User already registered": "Ya existe una cuenta con esta dirección. Inicia sesión.",
    "Email rate limit exceeded": "Ya hemos enviado varios mensajes. Inténtalo dentro de unos minutos.",
    "For security purposes, you can only request this after 60 seconds.": "Por seguridad, espera un minuto e inténtalo de nuevo.",
    "Password should be at least 10 characters.": "La contraseña debe tener al menos 10 caracteres.",
    "Unable to validate email address: invalid format": "Introduce un correo válido, por ejemplo juan@correo.es." };
  $("lg-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("lg-email").value.trim().toLowerCase(), password = $("lg-pass").value, nick = $("lg-nick").value.trim(), code = $("lg-ref").value.trim();
    const btn = $("lg-submit"), label = btn.textContent; btn.disabled = true; btn.textContent = mode === "reset" ? "Enviando…" : mode === "signup" ? "Creando cuenta…" : "Iniciando sesión…"; msg(""); fieldErr(null);
    try {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fieldErr("lg-email"); throw Error("Introduce un correo válido, por ejemplo juan@correo.es."); }
      if (!client) throw Error("El inicio de sesión no está disponible temporalmente. Recarga la página.");
      if (mode === "login") {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await go(); return;
      }
      if (mode === "reset") {
        const redirect = new URL(HOME); redirect.searchParams.set("auth", "reset-password");
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirect.href });
        if (error) throw error;
        msg("Si la cuenta existe, hemos enviado un enlace para cambiar la contraseña."); return;
      }
      if (password.length < 10) { fieldErr("lg-pass"); throw Error("La contraseña debe tener al menos 10 caracteres."); }
      if (!NICK.test(nick)) { fieldErr("lg-nick"); throw Error("Apodo: 3–24 caracteres, solo letras A–Z y cifras (sin acentos, espacios ni símbolos)."); }
      if (code && !NICK.test(code)) throw Error("El código de recomendación es el apodo de quien te recomienda: 3–24 letras A–Z o cifras.");
      if (code && code.toLowerCase() === nick.toLowerCase()) throw Error("No puedes recomendarte a ti mismo.");
      const a = await fetch(API + "/nickname-available?name=" + encodeURIComponent(nick), { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (a && a.available === false) { fieldErr("lg-nick"); throw Error("Ese apodo ya está en uso. Elige otro."); }
      try { if (code) localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() })); } catch {}
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: nick }, emailRedirectTo: HOME } });
      if (error) throw error;
      if (data.session) { go(); return; }
      msg("Hemos enviado un enlace de verificación a " + email + ". Ábrelo para completar el registro.");
      $("lg-form").reset(); if (code) $("lg-ref").value = code;
    } catch (err) {
      msg(ERR[err?.message] || err?.message || "Algo ha salido mal. Inténtalo de nuevo.", true);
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
    if (mode === "signup" && code && !NICK.test(code)) { fieldErr("lg-ref"); msg("El código de recomendación es el apodo de quien te recomienda: 3–24 letras A–Z o cifras.", true); return; }
    oauth.forEach((x) => { x.disabled = true; });
    try {
      if (!client) throw Error("El inicio de sesión no está disponible temporalmente. Recarga la página.");
      try { if (mode === "signup" && code) localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() })); sessionStorage.setItem("owltips-oauth", "1"); } catch {}
      const { error } = await client.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: HOME } });
      if (error) throw error;
    } catch { oauth.forEach((x) => { x.disabled = false; }); msg("No se ha podido abrir el inicio de sesión. Inténtalo de nuevo o usa tu correo.", true); }
  }));
  // Powrót przyciskiem „wstecz” ze strony dostawcy: przyciski znów aktywne.
  addEventListener("pageshow", () => oauth.forEach((x) => { x.disabled = false; }));
  if (params.get("oauth") === "error") { msg("El inicio de sesión se ha interrumpido. Inténtalo de nuevo o usa tu correo.", true); history.replaceState(null, "", location.pathname); }
  client?.auth.getSession().then(({ data }) => { if (data?.session && (mode !== "reset" || closed && params.has("code"))) go(); });
})();
