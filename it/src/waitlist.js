"use strict";
// Lista oczekujących (26.12.2026): zapis, potwierdzenie z linku w e-mailu (#confirm=…) i wypisanie (#leave=…). Kod z linku stoi po „#”, więc nie trafia do dzienników serwera.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev/waitlist", $ = (id) => document.getElementById(id), open = $("wl-open"), form = $("wl-form"), email = $("wl-email");
  const msg = (t, err = false) => { $("wl-msg").textContent = t; $("wl-msg").dataset.error = String(err); };
  const say = (title, text) => { $("wl-title").textContent = title; $("wl-text").textContent = text; $("wl-done").hidden = false; open.hidden = form.hidden = $("wl-leave").hidden = true; msg(""); $("wl-title").focus(); };
  const FAIL = "Connessione non riuscita. Riprova tra poco.", BAD = "Inserisci un indirizzo e-mail valido.";
  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(d.error || "failed"), { code: d.error }); return d;
  }
  // Bez okienka (właściciel, 26.12.2026, 18:52): przycisk zamienia się w pole e-mail. Esc wraca do przycisku.
  const show = (on) => { form.hidden = !on; open.hidden = on; $("wl-done").hidden = true; open.setAttribute("aria-expanded", String(on)); msg(""); (on ? email : open).focus(); };
  open.addEventListener("click", () => show(true));
  form.addEventListener("keydown", (e) => { if (e.key === "Escape") show(false); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const value = email.value.trim(), b = $("wl-send"); email.removeAttribute("aria-invalid");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { email.setAttribute("aria-invalid", "true"); msg(BAD, true); email.focus(); return; }
    b.disabled = true; msg("Salvataggio…");
    try { await post("", { email: value, lang: (document.documentElement.dataset.lang || document.documentElement.lang).slice(0, 2), website: form.elements.website.value }); say("Controlla la posta", "Clicca sul link nel messaggio per confermare. Se non lo vedi, controlla lo spam. A volte arriva in ritardo."); }
    catch (err) { msg(err.code === "invalid_email" ? BAD : err.code === "too_many" ? "Troppi tentativi da questa connessione. Riprova domani." : FAIL, true); }
    finally { b.disabled = false; }
  });
  const m = /^#(confirm|leave)=([0-9a-f]{24}\.[0-9a-f]{40})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname);
  const bad = (err) => err.code === "invalid_link" ? (say("Questo link non funziona più", "Iscriviti di nuovo e te ne invieremo un altro."), open.hidden = false) : say("Qualcosa è andato storto", FAIL);
  if (m[1] === "confirm") { say("Conferma in corso…", ""); post("/confirm", { token: m[2] }).then(() => say("Sei nella lista", "Ti scriveremo quando apre Owltips. Crea allora un account con lo stesso indirizzo e-mail e dal 14 al 20 gennaio 2027 avrai Premium gratis."), bad); return; }
  say("Vuoi uscire dalla lista?", "Elimineremo il tuo indirizzo. Non riceverai il messaggio di apertura né Premium gratis."); $("wl-leave").hidden = false;
  $("wl-leave").addEventListener("click", () => { $("wl-leave").disabled = true; post("/leave", { token: m[2] }).then(() => say("Abbiamo eliminato il tuo indirizzo", "Non sei più nella lista."), bad); });
})();
