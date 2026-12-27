"use strict";
// Lista oczekujących (26.12.2026): zapis, potwierdzenie z linku w e-mailu (#confirm=…) i wypisanie (#leave=…). Kod z linku stoi po „#”, więc nie trafia do dzienników serwera.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev/waitlist", $ = (id) => document.getElementById(id), open = $("wl-open"), form = $("wl-form"), email = $("wl-email");
  const msg = (t, err = false) => { $("wl-msg").textContent = t; $("wl-msg").dataset.error = String(err); };
  const say = (title, text) => { $("wl-title").textContent = title; $("wl-text").textContent = text; $("wl-done").hidden = false; open.hidden = form.hidden = $("wl-leave").hidden = true; msg(""); $("wl-title").focus(); };
  const FAIL = "Keine Verbindung. Versuche es gleich noch einmal.", BAD = "Gib eine gültige E-Mail-Adresse ein.";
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
    b.disabled = true; msg("Wird gespeichert…");
    try { await post("", { email: value, lang: (document.documentElement.dataset.lang || document.documentElement.lang).slice(0, 2), website: form.elements.website.value }); say("Schau in dein Postfach", "Klicke auf den Link in der Nachricht, um deinen Eintrag zu bestätigen. Wenn du sie nicht siehst, schau im Spam nach. Manchmal kommt sie verspätet an."); }
    catch (err) { msg(err.code === "invalid_email" ? BAD : err.code === "too_many" ? "Zu viele Versuche über diese Verbindung. Versuche es morgen noch einmal." : FAIL, true); }
    finally { b.disabled = false; }
  });
  const m = /^#(confirm|leave)=([0-9a-f]{24}\.[0-9a-f]{40})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname);
  const bad = (err) => err.code === "invalid_link" ? (say("Dieser Link funktioniert nicht mehr", "Trage dich noch einmal ein, dann schicken wir dir einen neuen."), open.hidden = false) : say("Etwas ist schiefgelaufen", FAIL);
  if (m[1] === "confirm") { say("Eintrag wird bestätigt…", ""); post("/confirm", { token: m[2] }).then(() => say("Du stehst auf der Liste", "Wir schreiben dir, wenn Owltips öffnet. Lege dann ein Konto mit derselben E-Mail-Adresse an, und vom 14. bis 20. Januar 2027 hast du Premium kostenlos."), bad); return; }
  say("Von der Liste streichen?", "Wir löschen deine Adresse. Du bekommst dann keine Nachricht zur Eröffnung und kein kostenloses Premium."); $("wl-leave").hidden = false;
  $("wl-leave").addEventListener("click", () => { $("wl-leave").disabled = true; post("/leave", { token: m[2] }).then(() => say("Wir haben deine Adresse gelöscht", "Du stehst nicht mehr auf der Liste."), bad); });
})();
