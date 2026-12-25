"use strict";
// Lista oczekujących (26.12.2026): zapis, potwierdzenie z linku w e-mailu (#confirm=…) i wypisanie (#leave=…). Kod z linku stoi po „#”, więc nie trafia do dzienników serwera.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev/waitlist", $ = (id) => document.getElementById(id), box = $("wl"), form = $("wl-form"), email = $("wl-email"), adult = $("wl-adult");
  const msg = (t, err = false) => { $("wl-msg").textContent = t; $("wl-msg").dataset.error = String(err); };
  const say = (title, text) => { $("wl-title").textContent = title; $("wl-text").textContent = text; form.hidden = true; $("wl-leave").hidden = true; msg(""); $("wl-title").focus(); };
  const FAIL = "Não foi possível ligar. Tenta novamente daqui a pouco.";
  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(d.error || "failed"), { code: d.error }); return d;
  }
  $("wl-open").addEventListener("click", () => { box.showModal(); if (!form.hidden) email.focus(); });
  $("wl-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const value = email.value.trim(), b = $("wl-send"); email.removeAttribute("aria-invalid");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { email.setAttribute("aria-invalid", "true"); msg("Indique um e-mail válido, por exemplo joao@mail.pt.", true); email.focus(); return; }
    if (!adult.checked) { msg("Assinala a caixa para entrares na lista.", true); adult.focus(); return; }
    b.disabled = true; msg("A guardar…");
    try { await post("", { email: value, adult: true, lang: document.documentElement.lang.slice(0, 2), website: form.elements.website.value }); say("Verifica o teu e-mail", "Clica na ligação da mensagem para confirmares. Se não a vires, verifica o spam. Por vezes demora um pouco."); }
    catch (err) { msg(err.code === "invalid_email" ? "Indique um e-mail válido, por exemplo joao@mail.pt." : err.code === "too_many" ? "Demasiadas tentativas a partir desta ligação. Tenta amanhã." : FAIL, true); }
    finally { b.disabled = false; }
  });
  const m = /^#(confirm|leave)=([0-9a-f]{24}\.[0-9a-f]{40})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname); form.hidden = true;
  const bad = (err) => err.code === "invalid_link" ? say("Esta ligação já não funciona", "Inscreve-te de novo e enviamos-te outra.") : say("Algo correu mal", FAIL);
  if (m[1] === "confirm") { say("A confirmar…", ""); box.showModal(); post("/confirm", { token: m[2] }).then(() => say("Estás na lista", "Escrevemos-te quando o Owltips abrir. Cria então uma conta com o mesmo e-mail e, de 14 a 20 de janeiro de 2027, tens Premium grátis."), bad); return; }
  say("Sair da lista?", "Apagamos o teu endereço. Não recebes a mensagem de abertura nem o Premium grátis."); $("wl-leave").hidden = false; box.showModal();
  $("wl-leave").addEventListener("click", () => { $("wl-leave").disabled = true; post("/leave", { token: m[2] }).then(() => say("Apagámos o teu endereço", "Já não estás na lista."), bad); });
})();
