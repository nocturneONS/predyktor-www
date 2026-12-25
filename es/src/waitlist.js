"use strict";
// Lista oczekujących (26.12.2026): zapis, potwierdzenie z linku w e-mailu (#confirm=…) i wypisanie (#leave=…). Kod z linku stoi po „#”, więc nie trafia do dzienników serwera.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev/waitlist", $ = (id) => document.getElementById(id), box = $("wl"), form = $("wl-form"), email = $("wl-email"), adult = $("wl-adult");
  const msg = (t, err = false) => { $("wl-msg").textContent = t; $("wl-msg").dataset.error = String(err); };
  const say = (title, text) => { $("wl-title").textContent = title; $("wl-text").textContent = text; form.hidden = true; $("wl-leave").hidden = true; msg(""); $("wl-title").focus(); };
  const FAIL = "No se pudo conectar. Inténtalo de nuevo en un momento.";
  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(d.error || "failed"), { code: d.error }); return d;
  }
  $("wl-open").addEventListener("click", () => { box.showModal(); if (!form.hidden) email.focus(); });
  $("wl-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const value = email.value.trim(), b = $("wl-send"); email.removeAttribute("aria-invalid");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { email.setAttribute("aria-invalid", "true"); msg("Introduce un correo válido, por ejemplo juan@correo.es.", true); email.focus(); return; }
    if (!adult.checked) { msg("Marca la casilla para unirte a la lista.", true); adult.focus(); return; }
    b.disabled = true; msg("Guardando…");
    try { await post("", { email: value, adult: true, lang: document.documentElement.lang.slice(0, 2), website: form.elements.website.value }); say("Revisa tu correo", "Haz clic en el enlace del mensaje para confirmar. Si no lo ves, mira en el spam. A veces tarda un poco."); }
    catch (err) { msg(err.code === "invalid_email" ? "Introduce un correo válido, por ejemplo juan@correo.es." : err.code === "too_many" ? "Demasiados intentos desde esta conexión. Inténtalo mañana." : FAIL, true); }
    finally { b.disabled = false; }
  });
  const m = /^#(confirm|leave)=([0-9a-f]{24}\.[0-9a-f]{40})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname); form.hidden = true;
  const bad = (err) => err.code === "invalid_link" ? say("Este enlace ya no funciona", "Apúntate de nuevo y te enviaremos otro.") : say("Algo ha ido mal", FAIL);
  if (m[1] === "confirm") { say("Confirmando…", ""); box.showModal(); post("/confirm", { token: m[2] }).then(() => say("Estás en la lista", "Te escribiremos cuando abra Owltips. Crea entonces una cuenta con el mismo correo y del 14 al 20 de enero de 2027 tendrás Premium gratis."), bad); return; }
  say("¿Quitarte de la lista?", "Borraremos tu dirección. No recibirás el aviso de apertura ni Premium gratis."); $("wl-leave").hidden = false; box.showModal();
  $("wl-leave").addEventListener("click", () => { $("wl-leave").disabled = true; post("/leave", { token: m[2] }).then(() => say("Hemos borrado tu dirección", "Ya no estás en la lista."), bad); });
})();
