"use strict";
(() => {
  const SUPABASE_URL = "https://aruivojpzsotaenoppti.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq";
  const USER_API_URL = "https://predyktor-user-api.psz3ola4.workers.dev";
  const clientFactory = window.supabase && window.supabase.createClient;
  const openButton = document.getElementById("auth-open-button");
  const topbar = document.querySelector(".topbar");
  const dialog = document.getElementById("auth-dialog");
  const formPanel = document.getElementById("auth-form-panel");
  const accountPanel = document.getElementById("auth-account-panel");
  const form = document.getElementById("auth-form");
  const title = document.getElementById("auth-title");
  const description = document.getElementById("auth-description");
  const emailInput = document.getElementById("auth-email");
  const passwordInput = document.getElementById("auth-password");
  const confirmInput = document.getElementById("auth-password-confirm");
  const passwordField = document.getElementById("auth-password-field");
  const confirmField = document.getElementById("auth-confirm-field");
  const submitButton = document.getElementById("auth-submit");
  const modeLinks = document.getElementById("auth-mode-links");
  const message = document.getElementById("auth-message");
  const accountEmail = document.getElementById("auth-account-email");
  const accountRole = document.getElementById("auth-account-role");
  const accountMessage = document.getElementById("auth-account-message");
  const signOutButton = document.getElementById("auth-signout");
  if (!openButton || !dialog || !form || !clientFactory) {
    if (openButton) openButton.disabled = true;
    console.error("[PREDYKTOR Auth] Supabase client could not be initialized.");
    return;
  }

  const supabase = clientFactory(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
  });
  let currentUser = null;
  let profileRequestSequence = 0;
  let mode = "login";
  const redirectUrl = new URL("./", window.location.href).href;
  const resetRedirectUrl = new URL(redirectUrl);
  resetRedirectUrl.searchParams.set("auth", "reset-password");

  function setMessage(text, isError = false) {
    message.textContent = text || "";
    message.classList.toggle("is-error", Boolean(isError));
  }
  function setAccountMessage(text, isError = false) {
    accountMessage.textContent = text || "";
    accountMessage.classList.toggle("is-error", Boolean(isError));
  }
  function setMode(nextMode) {
    mode = nextMode;
    formPanel.hidden = false;
    accountPanel.hidden = true;
    setMessage("");
    const isReset = mode === "reset";
    const isUpdate = mode === "update";
    passwordField.hidden = isReset;
    confirmField.hidden = !isUpdate;
    passwordInput.autocomplete = isUpdate ? "new-password" : "current-password";
    passwordInput.required = !isReset;
    confirmInput.required = isUpdate;
    modeLinks.hidden = isUpdate;
    if (mode === "signup") {
      title.textContent = "Utwórz konto";
      description.textContent = "Załóż konto PREDYKTOR, aby w przyszłości synchronizować swoje ustawienia i ulubione.";
      submitButton.textContent = "Utwórz konto";
    } else if (isReset) {
      title.textContent = "Reset hasła";
      description.textContent = "Wyślemy na Twój adres e-mail bezpieczny link do ustawienia nowego hasła.";
      submitButton.textContent = "Wyślij link";
    } else if (isUpdate) {
      title.textContent = "Ustaw nowe hasło";
      description.textContent = "Wprowadź nowe hasło do swojego konta.";
      submitButton.textContent = "Zapisz nowe hasło";
    } else {
      title.textContent = "Zaloguj się";
      description.textContent = "Zaloguj się, aby korzystać z funkcji konta i synchronizacji.";
      submitButton.textContent = "Zaloguj się";
    }
  }
  function renderUser(user) {
    currentUser = user || null;
    if (!currentUser) {
      profileRequestSequence += 1;
      if (accountRole) accountRole.hidden = true;
    }
    if (topbar) topbar.dataset.authenticated = String(Boolean(currentUser));
    openButton.setAttribute("aria-label", currentUser ? "Otwórz panel konta" : "Zaloguj się");
    openButton.title = currentUser ? "Moje konto" : "Zaloguj się";
    if (currentUser && !dialog.hidden && accountPanel.hidden && mode !== "update") showAccount();
  }
  function showAccount() {
    formPanel.hidden = true;
    accountPanel.hidden = false;
    accountEmail.textContent = currentUser?.email || "Zalogowano";
    if (accountRole && accountRole.hidden) {
      accountRole.textContent = "Sprawdzanie uprawnień…";
      accountRole.hidden = false;
    }
    setAccountMessage("");
  }
  async function loadAccountProfile(session) {
    const requestId = ++profileRequestSequence;
    if (!session?.access_token || !accountRole) return;
    accountRole.textContent = "Sprawdzanie uprawnień…";
    accountRole.hidden = false;
    try {
      const response = await fetch(`${USER_API_URL}/me`, {
        method: "GET",
        headers: { authorization: `Bearer ${session.access_token}`, accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("profile_unavailable");
      const payload = await response.json();
      if (requestId !== profileRequestSequence || !currentUser || currentUser.id !== session.user.id) return;
      const role = payload?.profile?.role;
      const labels = { admin: "Administrator", premium: "Premium", user: "Użytkownik standardowy" };
      accountRole.textContent = labels[role] ? `Poziom dostępu: ${labels[role]}` : "Poziom dostępu: nieznany";
      accountRole.dataset.role = labels[role] ? role : "unknown";
    } catch {
      if (requestId !== profileRequestSequence) return;
      accountRole.textContent = "Poziom dostępu: niedostępny";
      accountRole.dataset.role = "unknown";
    }
  }
  function openDialog() {
    dialog.hidden = false;
    document.body.classList.add("auth-modal-open");
    if (currentUser) showAccount();
    else setMode("login");
    const focusTarget = currentUser ? signOutButton : emailInput;
    window.setTimeout(() => focusTarget?.focus(), 0);
  }
  function closeDialog() {
    dialog.hidden = true;
    document.body.classList.remove("auth-modal-open");
  }
  openButton.addEventListener("click", openDialog);
  dialog.querySelectorAll("[data-auth-close]").forEach(button => button.addEventListener("click", closeDialog));
  dialog.querySelectorAll("[data-auth-mode]").forEach(button => button.addEventListener("click", () => setMode(button.dataset.authMode)));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !dialog.hidden) closeDialog();
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    submitButton.disabled = true;
    setMessage("");
    try {
      if (mode === "signup") {
        if (password.length < 10) throw new Error("Hasło musi mieć co najmniej 10 znaków.");
        const { data, error } = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: redirectUrl }
        });
        if (error) throw error;
        if (data.session) {
          setMessage("Konto utworzone. Możesz już korzystać z logowania.");
        } else {
          setMessage("Wysłaliśmy link weryfikacyjny na podany adres e-mail. Potwierdź adres, aby aktywować konto.");
        }
        form.reset();
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        closeDialog();
      } else if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: resetRedirectUrl.href });
        if (error) throw error;
        setMessage("Jeśli konto istnieje, otrzymasz wiadomość z linkiem do zmiany hasła.");
        passwordInput.value = "";
      } else if (mode === "update") {
        if (password.length < 10) throw new Error("Hasło musi mieć co najmniej 10 znaków.");
        if (password !== confirmInput.value) throw new Error("Hasła nie są identyczne.");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("auth");
        cleanUrl.searchParams.delete("code");
        window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search);
        setMode("login");
        setMessage("Hasło zostało zmienione. Możesz się zalogować.");
      }
    } catch (error) {
      setMessage(error?.message || "Wystąpił błąd. Spróbuj ponownie.", true);
    } finally {
      submitButton.disabled = false;
    }
  });

  signOutButton.addEventListener("click", async () => {
    signOutButton.disabled = true;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      renderUser(null);
      setMode("login");
      closeDialog();
    } catch (error) {
      setAccountMessage(error?.message || "Nie udało się wylogować.", true);
    } finally {
      signOutButton.disabled = false;
    }
  });

  supabase.auth.onAuthStateChange((event, session) => {
    renderUser(session?.user || null);
    if (session) loadAccountProfile(session);
    if (event === "PASSWORD_RECOVERY") {
      openDialog();
      setMode("update");
    }
  });
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) console.warn("[PREDYKTOR Auth] Session restore failed.");
    renderUser(data?.session?.user || null);
    if (data?.session) loadAccountProfile(data.session);
    if (new URL(window.location.href).searchParams.get("auth") === "reset-password" && data?.session) {
      openDialog();
      setMode("update");
    }
  });
})();
