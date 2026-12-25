"use strict";
// Lista oczekujących (26.12.2026): zapis, potwierdzenie z linku w e-mailu (#confirm=…) i wypisanie (#leave=…). Kod z linku stoi po „#”, więc nie trafia do dzienników serwera.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev/waitlist", $ = (id) => document.getElementById(id), box = $("wl"), form = $("wl-form"), email = $("wl-email"), adult = $("wl-adult");
  const msg = (t, err = false) => { $("wl-msg").textContent = t; $("wl-msg").dataset.error = String(err); };
  const say = (title, text) => { $("wl-title").textContent = title; $("wl-text").textContent = text; form.hidden = true; $("wl-leave").hidden = true; msg(""); $("wl-title").focus(); };
  const FAIL = "We couldn't connect. Try again in a moment.";
  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(d.error || "failed"), { code: d.error }); return d;
  }
  $("wl-open").addEventListener("click", () => { box.showModal(); if (!form.hidden) email.focus(); });
  $("wl-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const value = email.value.trim(), b = $("wl-send"); email.removeAttribute("aria-invalid");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { email.setAttribute("aria-invalid", "true"); msg("Enter a valid email address, for example john@mail.com.", true); email.focus(); return; }
    if (!adult.checked) { msg("Tick the box to join the list.", true); adult.focus(); return; }
    b.disabled = true; msg("Saving…");
    try { await post("", { email: value, adult: true, lang: document.documentElement.lang.slice(0, 2), website: form.elements.website.value }); say("Check your inbox", "Click the link in the message to confirm. If you can't see it, check your spam folder. It can sometimes take a while."); }
    catch (err) { msg(err.code === "invalid_email" ? "Enter a valid email address, for example john@mail.com." : err.code === "too_many" ? "Too many attempts from this connection. Try again tomorrow." : FAIL, true); }
    finally { b.disabled = false; }
  });
  const m = /^#(confirm|leave)=([0-9a-f]{24}\.[0-9a-f]{40})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname); form.hidden = true;
  const bad = (err) => err.code === "invalid_link" ? say("This link no longer works", "Sign up again and we'll send you a new one.") : say("Something went wrong", FAIL);
  if (m[1] === "confirm") { say("Confirming…", ""); box.showModal(); post("/confirm", { token: m[2] }).then(() => say("You're on the list", "We'll write to you when Owltips opens. Create an account with the same e-mail address then, and you'll have Premium for free from 14 to 20 January 2027."), bad); return; }
  say("Leave the list?", "We'll delete your address. You won't get the opening message or free Premium."); $("wl-leave").hidden = false; box.showModal();
  $("wl-leave").addEventListener("click", () => { $("wl-leave").disabled = true; post("/leave", { token: m[2] }).then(() => say("We've deleted your address", "You're no longer on the list."), bad); });
})();
