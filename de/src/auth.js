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
  window.OwlAuthClient = client; // to samo połączenie w okienku logowania (src/login.js)
  // Znak ładowania po powrocie z logowania znika, gdy platforma pokaże konto (platform-v3.js) albo wiadomo, że serwer nie odpowiada (index.html, klasa „entering”).
  window.addEventListener("predyktor:profile-error", () => document.documentElement.classList.remove("entering"), { once: true });
  let user = null, profileData = null, seq = 0, loading = null, loadingFor = null, failure = null, retry = null;
  function setUser(u) { user = u; if (!u) { seq++; profileData = null; loading = null; loadingFor = null; failure = null; clearTimeout(retry); } window.dispatchEvent(new CustomEvent("predyktor:auth", { detail: { user: u } })); }
  const HOME_PATH = "/home/"; // adres powrotu dozwolony w Supabase
  const confirmPassword = async (password) => { const { error } = await client.auth.signInWithPassword({ email: user.email, password }); if (error) throw error; };
  window.PredyktorAuth = {
    getSession: async () => { const { data, error } = await client.auth.getSession(); if (error) throw error; return data.session || null; },
    // Czeka na pierwszą odpowiedź serwera, żeby strona nie zgadywała planu (26.12.2026). Null: nie udało się wczytać, powód w profileError.
    getProfile: async () => { const { data } = await client.auth.getSession(); if (!data.session) return null; await profile(data.session); return profileData; },
    profileError: () => failure,
    reloadProfile: async () => { const { data } = await client.auth.getSession(); if (!data.session) return null; await profile(data.session, true); return profileData; },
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
  // Jedno pobranie na użytkownika. Awaria serwera: do trzech ponowień w tle; błąd nigdy nie wygląda jak utrata planu.
  const RETRY = [3000, 10000, 30000];
  function profile(session, again = false, tries = 0) {
    if (loading && loadingFor === session.user.id && !again) return loading;
    clearTimeout(retry); loadingFor = session.user.id; return loading = fetchProfile(session, tries);
  }
  const askProfile = (token) => fetch(API + "/me", { headers: { authorization: "Bearer " + token, accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout?.(12000) });
  async function fetchProfile(session, tries) {
    const n = ++seq, stale = () => n !== seq; let why = "server";
    try {
      let r = await askProfile(session.access_token);
      // Token mógł się zestarzeć w uśpionej karcie. Gdy sesji nie da się odnowić, Supabase sam wylogowuje.
      if (r.status === 401) { const { data } = await client.auth.refreshSession(); if (stale() || !data?.session) return; r = await askProfile(data.session.access_token); }
      const d = await r.json().catch(() => null); if (stale()) return;
      if (r.status === 403 && d?.error === "account_unavailable") why = "blocked";
      if (!r.ok || !d?.profile) throw Error();
      profileData = d.profile; failure = null; window.dispatchEvent(new CustomEvent("predyktor:profile", { detail: { profile: profileData, settings: d.settings || null } }));
    } catch {
      if (stale()) return;
      failure = why; window.dispatchEvent(new Event("predyktor:profile-error"));
      if (why === "server" && tries < RETRY.length) retry = setTimeout(async () => { const { data } = await client.auth.getSession().catch(() => ({})); if (data?.session && !stale()) profile(data.session, true, tries + 1); }, RETRY[tries]);
    }
  }
  client.auth.onAuthStateChange((event, session) => {
    // 22.12.2026: odświeżenie tokenu i powrót do karty (ten sam użytkownik) nie przeładowują platformy.
    const id = session?.user?.id || null; if (id && user && user.id === id) { user = session.user; return; }
    setUser(session?.user || null); if (session) profile(session);
  });
  (async () => {
    const { data } = await client.auth.getSession();
    if (oauthBack && !data.session) { location.replace("/login/?oauth=error"); return; }
    if (oauthBack) {
      const to = /^\/(?!login)(?:[a-z0-9-]+(?:\/|$))*$/i.test(after) && !/^\/(?:news)?$/.test(after) ? after : "/dashboard";
      // Ten sam adres po powrocie z logowania: sekcję otwiera platforma, sesję ustawiamy niżej. Inne strony wczytują się od nowa.
      if (!window.OwlRoute?.fromPath(to)) { location.replace(to); return; } if (to !== location.pathname) { history.replaceState(null, "", to); OwlRoute.changed(); }
    }
    if (!user || user.id !== data.session?.user?.id) { setUser(data.session?.user || null); if (data.session) profile(data.session); }
  })().catch((err) => console.error("Auth initialization failed", err));
})();
