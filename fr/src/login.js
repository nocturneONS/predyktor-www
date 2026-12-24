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
  const go = () => { let to = "/"; try { const a = sessionStorage.getItem("owltips-after-login") || ""; if (/^\/(news\/[a-z0-9-]+\/?)?(#[\w-]*)?$/.test(a)) to = a; sessionStorage.removeItem("owltips-after-login"); } catch {} window.OwlTransition ? window.OwlTransition.go(to) : location.replace(to); };

  // Kod polecający z linku ?ref= (ten sam zapis co na platformie: 30 dni).
  const params = new URLSearchParams(location.search);
  const ref = params.get("ref");
  if (ref && NICK.test(ref)) { try { localStorage.setItem("owltips-ref", JSON.stringify({ code: ref, at: Date.now() })); } catch {} }
  const savedRef = () => { try { const s = JSON.parse(localStorage.getItem("owltips-ref") || "null"); return s && Date.now() - (s.at || 0) < 30 * 86400e3 ? s.code : ""; } catch { return ""; } };

  function setMode(m) {
    mode = m;
    const signup = m === "signup", reset = m === "reset";
    $("tab-login").setAttribute("aria-selected", String(m === "login"));
    $("tab-signup").setAttribute("aria-selected", String(signup));
    document.querySelector(".lg-tabs").hidden = reset;
    $("f-nick").hidden = !signup; $("f-ref").hidden = !signup; $("f-pass").hidden = reset;
    $("lg-pass").autocomplete = signup ? "new-password" : "current-password";
    $("lg-sub").textContent = reset ? "Nous vous enverrons un lien pour définir un nouveau mot de passe" : signup ? "Créez un compte gratuit" : "Connectez-vous ou créez un compte";
    $("lg-submit").textContent = reset ? "Envoyer le lien" : signup ? "Créer un compte" : "Se connecter";
    $("lg-forgot").hidden = reset || signup; $("lg-back").hidden = !reset; $("lg-social").hidden = reset || !socialOn;
    if (signup && !$("lg-ref").value) $("lg-ref").value = savedRef();
    msg("");
  }
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  $("lg-forgot").addEventListener("click", () => setMode("reset"));
  $("lg-eye").addEventListener("click", () => { const i = $("lg-pass"), show = i.type === "password"; i.type = show ? "text" : "password"; $("lg-eye").setAttribute("aria-pressed", String(show)); $("lg-eye").setAttribute("aria-label", show ? "Masquer le mot de passe" : "Afficher le mot de passe"); i.focus(); });
  // Błąd przy konkretnym polu: oznaczenie i fokus na nim.
  const fieldErr = (id) => { document.querySelectorAll("#lg-form input").forEach((x) => x.removeAttribute("aria-invalid")); const el = id && $(id); if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } };
  $("lg-back").addEventListener("click", () => setMode("login"));
  setMode(params.get("mode") === "signup" || ref ? "signup" : params.get("mode") === "reset" ? "reset" : "login");

  const ERR = { "Invalid login credentials": "E-mail ou mot de passe incorrect.", "Email not confirmed": "Confirmez votre adresse e-mail. Le lien se trouve dans le message envoyé après l'inscription.", "User already registered": "Un compte avec cette adresse existe déjà. Connectez-vous.",
    "Email rate limit exceeded": "Nous avons déjà envoyé plusieurs messages. Réessayez dans quelques minutes.",
    "For security purposes, you can only request this after 60 seconds.": "Pour des raisons de sécurité, attendez une minute et réessayez.",
    "Password should be at least 10 characters.": "Le mot de passe doit contenir au moins 10 caractères.",
    "Unable to validate email address: invalid format": "Saisissez une adresse e-mail valide, par exemple jean@mail.fr." };
  $("lg-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("lg-email").value.trim().toLowerCase(), password = $("lg-pass").value, nick = $("lg-nick").value.trim(), code = $("lg-ref").value.trim();
    const btn = $("lg-submit"), label = btn.textContent; btn.disabled = true; btn.textContent = mode === "reset" ? "Envoi…" : mode === "signup" ? "Création du compte…" : "Connexion…"; msg(""); fieldErr(null);
    try {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fieldErr("lg-email"); throw Error("Saisissez une adresse e-mail valide, par exemple jean@mail.fr."); }
      if (!client) throw Error("La connexion est momentanément indisponible. Rechargez la page.");
      if (mode === "login") {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        go(); return;
      }
      if (mode === "reset") {
        const redirect = new URL(HOME); redirect.searchParams.set("auth", "reset-password");
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirect.href });
        if (error) throw error;
        msg("Si le compte existe, nous avons envoyé un lien pour changer le mot de passe."); return;
      }
      if (password.length < 10) { fieldErr("lg-pass"); throw Error("Le mot de passe doit contenir au moins 10 caractères."); }
      if (!NICK.test(nick)) { fieldErr("lg-nick"); throw Error("Pseudo : 3–24 caractères, uniquement des lettres A–Z et des chiffres (sans accents, espaces ni symboles)."); }
      if (code && !NICK.test(code)) throw Error("Le code de parrainage est le pseudo du parrain : 3–24 lettres A–Z ou chiffres.");
      if (code && code.toLowerCase() === nick.toLowerCase()) throw Error("Vous ne pouvez pas vous parrainer vous-même.");
      const a = await fetch(API + "/nickname-available?name=" + encodeURIComponent(nick), { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (a && a.available === false) { fieldErr("lg-nick"); throw Error("Ce pseudo est déjà pris. Choisissez-en un autre."); }
      try { if (code) localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() })); } catch {}
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: nick }, emailRedirectTo: HOME } });
      if (error) throw error;
      if (data.session) { go(); return; }
      msg("Nous avons envoyé un lien de vérification à " + email + ". Cliquez dessus pour terminer l'inscription.");
      $("lg-form").reset(); if (code) $("lg-ref").value = code;
    } catch (err) {
      msg(ERR[err?.message] || err?.message || "Une erreur s'est produite. Réessayez.", true);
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
    if (mode === "signup" && code && !NICK.test(code)) { fieldErr("lg-ref"); msg("Le code de parrainage est le pseudo du parrain : 3–24 lettres A–Z ou chiffres.", true); return; }
    oauth.forEach((x) => { x.disabled = true; });
    try {
      if (!client) throw Error("La connexion est momentanément indisponible. Rechargez la page.");
      try { if (mode === "signup" && code) localStorage.setItem("owltips-ref", JSON.stringify({ code, at: Date.now() })); sessionStorage.setItem("owltips-oauth", "1"); } catch {}
      const { error } = await client.auth.signInWithOAuth({ provider: b.dataset.oauth, options: { redirectTo: HOME } });
      if (error) throw error;
    } catch { oauth.forEach((x) => { x.disabled = false; }); msg("Impossible d'ouvrir la connexion. Réessayez ou utilisez votre e-mail.", true); }
  }));
  // Powrót przyciskiem „wstecz” ze strony dostawcy: przyciski znów aktywne.
  addEventListener("pageshow", () => oauth.forEach((x) => { x.disabled = false; }));
  if (params.get("oauth") === "error") { msg("La connexion a été interrompue. Réessayez ou utilisez votre e-mail.", true); history.replaceState(null, "", location.pathname); }
  client?.auth.getSession().then(({ data }) => { if (data?.session && mode !== "reset") go(); });
})();
