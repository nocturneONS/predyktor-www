"use strict";
// Sesja użytkownika na platformie. Od 26.12.2026 (etap 2) logowanie, rejestracja, reset i nowe hasło są tylko na stronie /login/;
// ten plik pilnuje sesji, pobiera profil i przekazuje powroty z e-maili oraz logowania społecznościowego.
(() => {
  const SUPABASE_URL = "https://aruivojpzsotaenoppti.supabase.co", KEY = "sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq";
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const here = new URL(location.href), hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  let oauthBack = false, after = "";
  try {
    oauthBack = sessionStorage.getItem("owltips-oauth") === "1"; sessionStorage.removeItem("owltips-oauth");
    if (oauthBack) { after = sessionStorage.getItem("owltips-after-login") || ""; sessionStorage.removeItem("owltips-after-login"); }
  } catch { /* bez pamięci przeglądarki */ }
  const recovery = here.searchParams.get("auth") === "reset-password" || here.searchParams.has("token_hash") || hash.get("type") === "recovery";
  const failed = here.searchParams.has("error") || here.searchParams.has("error_description") || hash.has("error_description");
  if (oauthBack && failed && !recovery) { location.replace("/login/?oauth=error"); return; }
  // Linki z e-maili obsługuje strona logowania; adres przechodzi bez zmian.
  if (recovery || failed) { location.replace("/login/" + location.search + location.hash); return; }
  const client = window.supabase?.createClient?.(SUPABASE_URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } });
  if (!client) { console.error("Supabase Auth initialization failed"); return; }
  let user = null, profileData = null, seq = 0;
  function setUser(u) { user = u; if (!u) seq++; window.dispatchEvent(new CustomEvent("predyktor:auth", { detail: { user: u } })); }
  const HOME_PATH = "/home/"; // adres powrotu dozwolony w Supabase
  const confirmPassword = async (password) => { const { error } = await client.auth.signInWithPassword({ email: user.email, password }); if (error) throw error; };
  window.PredyktorAuth = {
    getSession: async () => { const { data, error } = await client.auth.getSession(); if (error) throw error; return data.session || null; },
    getProfile: async () => profileData,
    // „Wyloguj” dotyczy tylko tego urządzenia (decyzja właściciela, 26.12.2026). Przepustka sprzed otwarcia też znika.
    signOut: async () => {
      try { await fetch("/gate", { method: "DELETE" }); } catch { /* bez przepustki */ }
      try { await client.auth.signOut({ scope: "local" }); } catch { /* sesja i tak znika z przeglądarki */ }
      setUser(null);
    },
    signOutLocal: async () => { try { await client.auth.signOut({ scope: "local" }); } catch { /* konto mogło już zniknąć */ } setUser(null); },
    setProfile: (p) => { profileData = p; window.dispatchEvent(new CustomEvent("predyktor:profile", { detail: { profile: p } })); },
    // Konta z Google, Discorda, X i Telegrama akceptują regulamin razem z wyborem pseudonimu.
    termsAccepted: () => !!user?.user_metadata?.terms_version,
    acceptTerms: async (version) => { const { data, error } = await client.auth.updateUser({ data: { terms_version: version, terms_accepted_at: new Date().toISOString() } }); if (error) throw error; if (data?.user) user = data.user; },
    // Sposoby logowania na koncie; „email” oznacza konto z hasłem.
    providers: () => user?.app_metadata?.providers || (user?.app_metadata?.provider ? [user.app_metadata.provider] : []),
    hasPassword: () => !!user?.email && window.PredyktorAuth.providers().includes("email"),
    // Ponowne logowanie tym samym kontem sprawdza obecne hasło i odświeża sesję; błędne hasło nie rusza obecnej.
    changePassword: async (current, next) => {
      await confirmPassword(current); const { error } = await client.auth.updateUser({ password: next }); if (error) throw error;
      await client.auth.signOut({ scope: "others" }).catch(() => {}); // stare hasło przestaje działać także na innych urządzeniach
    },
    changeEmail: async (current, email) => { await confirmPassword(current); const { error } = await client.auth.updateUser({ email }, { emailRedirectTo: new URL(HOME_PATH, location.href).href }); if (error) throw error; },
    requestPasswordReset: async () => {
      const email = user?.email;
      if (!email) throw Error(user ? "Dieses Konto hat keine E-Mail-Adresse und daher auch kein Passwort. Du meldest dich über Telegram an." : "Melde dich an, um das Passwort zu ändern.");
      const redirect = new URL(HOME_PATH, location.href); redirect.searchParams.set("auth", "reset-password");
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirect.href });
      if (error) { console.warn("password_reset_failed", error.code || error.message); throw Error("Der Link konnte nicht gesendet werden. Versuche es in ein paar Minuten erneut."); }
      return true;
    },
  };
  async function profile(session) {
    const n = ++seq;
    try {
      const r = await fetch(API + "/me", { headers: { authorization: "Bearer " + session.access_token, accept: "application/json" }, cache: "no-store" });
      if (!r.ok) throw Error();
      const d = await r.json(); if (n !== seq || !user || user.id !== session.user.id) return;
      profileData = d?.profile || null; window.dispatchEvent(new CustomEvent("predyktor:profile", { detail: { profile: profileData, settings: d?.settings || null } }));
    } catch { /* platforma pokaże widok bez planu i spróbuje przy następnym odświeżeniu */ }
  }
  client.auth.onAuthStateChange((event, session) => {
    // 22.12.2026: odświeżenie tokenu i powrót do karty (ten sam użytkownik) nie przeładowują platformy.
    const id = session?.user?.id || null; if (id && user && user.id === id) { user = session.user; return; }
    setUser(session?.user || null); if (session) profile(session);
  });
  (async () => {
    const { data } = await client.auth.getSession();
    if (oauthBack && !data.session) { location.replace("/login/?oauth=error"); return; }
    if (oauthBack && /^\/(news\/[a-z0-9-]+\/?)?(#[\w-]*)?$/.test(after) && after !== "/") { location.replace(after); return; }
    if (!user || user.id !== data.session?.user?.id) { setUser(data.session?.user || null); if (data.session) profile(data.session); }
  })().catch((err) => console.error("Auth initialization failed", err));
})();
