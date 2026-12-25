"use strict";
// Lista oczekujących (26.12.2026): zapis, potwierdzenie z linku w e-mailu (#confirm=…) i wypisanie (#leave=…). Kod z linku stoi po „#”, więc nie trafia do dzienników serwera.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev/waitlist", $ = (id) => document.getElementById(id), box = $("wl"), form = $("wl-form"), email = $("wl-email"), adult = $("wl-adult");
  const msg = (t, err = false) => { $("wl-msg").textContent = t; $("wl-msg").dataset.error = String(err); };
  const say = (title, text) => { $("wl-title").textContent = title; $("wl-text").textContent = text; form.hidden = true; $("wl-leave").hidden = true; msg(""); $("wl-title").focus(); };
  const FAIL = "Connessione non riuscita. Riprova tra poco.";
  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(d.error || "failed"), { code: d.error }); return d;
  }
  $("wl-open").addEventListener("click", () => { box.showModal(); if (!form.hidden) email.focus(); });
  $("wl-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const value = email.value.trim(), b = $("wl-send"); email.removeAttribute("aria-invalid");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { email.setAttribute("aria-invalid", "true"); msg("Inserisci un indirizzo e-mail valido, ad esempio mario@mail.it.", true); email.focus(); return; }
    if (!adult.checked) { msg("Spunta la casella per entrare nella lista.", true); adult.focus(); return; }
    b.disabled = true; msg("Salvataggio…");
    try { await post("", { email: value, adult: true, lang: document.documentElement.lang.slice(0, 2), website: form.elements.website.value }); say("Controlla la posta", "Clicca sul link nel messaggio per confermare. Se non lo vedi, controlla lo spam. A volte arriva in ritardo."); }
    catch (err) { msg(err.code === "invalid_email" ? "Inserisci un indirizzo e-mail valido, ad esempio mario@mail.it." : err.code === "too_many" ? "Troppi tentativi da questa connessione. Riprova domani." : FAIL, true); }
    finally { b.disabled = false; }
  });
  const m = /^#(confirm|leave)=([0-9a-f]{24}\.[0-9a-f]{40})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname); form.hidden = true;
  const bad = (err) => err.code === "invalid_link" ? say("Questo link non funziona più", "Iscriviti di nuovo e te ne invieremo un altro.") : say("Qualcosa è andato storto", FAIL);
  if (m[1] === "confirm") { say("Conferma in corso…", ""); box.showModal(); post("/confirm", { token: m[2] }).then(() => say("Sei nella lista", "Ti scriveremo quando apre Owltips. Crea allora un account con lo stesso indirizzo e-mail e dal 14 al 20 gennaio 2027 avrai Premium gratis."), bad); return; }
  say("Vuoi uscire dalla lista?", "Elimineremo il tuo indirizzo. Non riceverai il messaggio di apertura né Premium gratis."); $("wl-leave").hidden = false; box.showModal();
  $("wl-leave").addEventListener("click", () => { $("wl-leave").disabled = true; post("/leave", { token: m[2] }).then(() => say("Abbiamo eliminato il tuo indirizzo", "Non sei più nella lista."), bad); });
})();
