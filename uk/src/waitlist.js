"use strict";
// Lista oczekujących (26.12.2026): zapis, potwierdzenie z linku w e-mailu (#confirm=…) i wypisanie (#leave=…). Kod z linku stoi po „#”, więc nie trafia do dzienników serwera.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev/waitlist", $ = (id) => document.getElementById(id), open = $("wl-open"), form = $("wl-form"), email = $("wl-email");
  const msg = (t, err = false) => { $("wl-msg").textContent = t; $("wl-msg").dataset.error = String(err); };
  const say = (title, text) => { $("wl-title").textContent = title; $("wl-text").textContent = text; $("wl-done").hidden = false; open.hidden = form.hidden = $("wl-leave").hidden = true; msg(""); $("wl-title").focus(); };
  const FAIL = "Не вдалося з'єднатися. Спробуйте ще раз за мить.", BAD = "Укажіть правильну адресу електронної пошти.";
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
    b.disabled = true; msg("Збереження…");
    try { await post("", { email: value, lang: (document.documentElement.dataset.lang || document.documentElement.lang).slice(0, 2), website: form.elements.website.value }); say("Перевірте пошту", "Натисніть посилання в листі, щоб підтвердити запис. Якщо листа немає, перевірте спам. Іноді він надходить із затримкою."); }
    catch (err) { msg(err.code === "invalid_email" ? BAD : err.code === "too_many" ? "Забагато спроб із цього з'єднання. Спробуйте завтра." : FAIL, true); }
    finally { b.disabled = false; }
  });
  const m = /^#(confirm|leave)=([0-9a-f]{24}\.[0-9a-f]{40})$/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname);
  const bad = (err) => err.code === "invalid_link" ? (say("Це посилання вже не працює", "Запишіться ще раз, і ми надішлемо нове."), open.hidden = false) : say("Щось пішло не так", FAIL);
  if (m[1] === "confirm") { say("Підтверджуємо…", ""); post("/confirm", { token: m[2] }).then(() => say("Ви у списку", "Ми напишемо, коли Owltips відкриється. Створіть тоді обліковий запис із цією ж адресою, і з 14 до 20 січня 2027 ви матимете Premium безкоштовно."), bad); return; }
  say("Видалити вас зі списку?", "Ми видалимо вашу адресу. Ви не отримаєте повідомлення про відкриття та безкоштовного Premium."); $("wl-leave").hidden = false;
  $("wl-leave").addEventListener("click", () => { $("wl-leave").disabled = true; post("/leave", { token: m[2] }).then(() => say("Ми видалили вашу адресу", "Вас більше немає у списку."), bad); });
})();
