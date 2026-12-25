"use strict";
// Lista oczekujących (26.12.2026): zapis, potwierdzenie z linku w e-mailu (#confirm=…) i wypisanie (#leave=…). Kod z linku stoi po „#”, więc nie trafia do dzienników serwera.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev/waitlist", $ = (id) => document.getElementById(id), box = $("wl"), form = $("wl-form"), email = $("wl-email"), adult = $("wl-adult");
  const msg = (t, err = false) => { $("wl-msg").textContent = t; $("wl-msg").dataset.error = String(err); };
  const say = (title, text) => { $("wl-title").textContent = title; $("wl-text").textContent = text; form.hidden = true; $("wl-leave").hidden = true; msg(""); $("wl-title").focus(); };
  const FAIL = "Nie udało się połączyć. Spróbuj ponownie za chwilę.";
  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(d.error || "failed"), { code: d.error }); return d;
  }
  $("wl-open").addEventListener("click", () => { box.showModal(); if (!form.hidden) email.focus(); });
  $("wl-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const value = email.value.trim(), b = $("wl-send"); email.removeAttribute("aria-invalid");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { email.setAttribute("aria-invalid", "true"); msg("Podaj prawidłowy adres e-mail, np. jan@poczta.pl.", true); email.focus(); return; }
    if (!adult.checked) { msg("Zaznacz zgodę, żeby dołączyć do listy.", true); adult.focus(); return; }
    b.disabled = true; msg("Zapisywanie…");
    try { await post("", { email: value, adult: true, lang: document.documentElement.lang.slice(0, 2), website: form.elements.website.value }); say("Sprawdź skrzynkę", "Kliknij link w wiadomości, żeby potwierdzić zapis. Jeśli jej nie widzisz, zajrzyj do spamu. Czasem dochodzi z opóźnieniem."); }
    catch (err) { msg(err.code === "invalid_email" ? "Podaj prawidłowy adres e-mail, np. jan@poczta.pl." : err.code === "too_many" ? "Za dużo prób z tego połączenia. Spróbuj ponownie jutro." : FAIL, true); }
    finally { b.disabled = false; }
  });
  const m = /^#(confirm|leave)=([0-9a-f]{24}\.[0-9a-f]{40})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname); form.hidden = true;
  const bad = (err) => err.code === "invalid_link" ? say("Ten link już nie działa", "Zapisz się jeszcze raz, a wyślemy nowy.") : say("Coś poszło nie tak", FAIL);
  if (m[1] === "confirm") { say("Potwierdzamy zapis…", ""); box.showModal(); post("/confirm", { token: m[2] }).then(() => say("Jesteś na liście", "Napiszemy, gdy otworzymy Owltips. Załóż wtedy konto z tym samym adresem e-mail, a od 14 do 20 stycznia 2027 będziesz mieć Premium za darmo."), bad); return; }
  say("Wypisać Cię z listy?", "Usuniemy Twój adres. Nie dostaniesz wiadomości o otwarciu ani darmowego Premium."); $("wl-leave").hidden = false; box.showModal();
  $("wl-leave").addEventListener("click", () => { $("wl-leave").disabled = true; post("/leave", { token: m[2] }).then(() => say("Usunęliśmy Twój adres", "Nie jesteś już na liście."), bad); });
})();
