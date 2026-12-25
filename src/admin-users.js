"use strict";
// Panel admina — Użytkownicy (25.12.2026): Premium oraz role Redaktor i Moderator. Uprawnienia i dziennik zmian są na serwerze (/admin/users*).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev", $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const day = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric" }) : "—"; };
  let rows = [], run = 0, typing = null;
  async function call(path, method = "GET", body) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { cache: "no-store", method, headers: { accept: "application/json", authorization: "Bearer " + s.access_token, ...(body && { "content-type": "application/json" }) }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.message || "Błąd API (" + r.status + ")"); return d;
  }
  const premium = (u) => u.role === "admin" ? "Admin: pełny dostęp" : u.plan_active ? (u.valid_until ? "do " + day(u.valid_until) : "bez końca") : u.moderator || u.editor ? "z roli" : "—";
  const toggle = (u, role, on, label) => '<label class="us-t"><input type="checkbox" data-us-role="' + role + '" data-id="' + esc(u.auth_user_id) + '"' + (on ? " checked" : "") + (u.role === "admin" ? " disabled" : "") + '><span class="sr-only">' + label + '</span></label>';
  function draw() {
    $("us-list").innerHTML = rows.length ? '<table class="table"><thead><tr><th>Użytkownik</th><th>Od</th><th>Redaktor</th><th>Moderator</th><th>Premium</th><th></th></tr></thead><tbody>' + rows.map((u) => { const who = u.display_name || u.email; return '<tr><td><b>' + esc(u.display_name || "bez pseudonimu") + '</b><br><small class="review-meta">' + esc(u.email) + '</small></td><td>' + esc(day(u.created_at)) + '</td><td>'
      + toggle(u, "editor", u.editor || u.role === "admin", "Redaktor: " + esc(who)) + '</td><td>' + toggle(u, "moderator", u.moderator || u.role === "admin", "Moderator: " + esc(who)) + '</td><td>' + esc(premium(u)) + '</td><td>'
      + (u.role === "admin" ? "" : '<select class="select" data-us-plan="' + esc(u.auth_user_id) + '" aria-label="Zmień Premium: ' + esc(who) + '"><option value="">Zmień Premium…</option><option value="1">Nadaj na miesiąc</option><option value="12">Nadaj na rok</option><option value="0">Nadaj bez końca</option>' + (u.plan_active ? '<option value="off">Odbierz nadane</option>' : "") + '</select>') + '</td></tr>'; }).join("") + '</tbody></table>'
      : '<p class="placeholder">' + ($("us-q").value.trim() ? "Nikogo nie znaleziono." : "Brak użytkowników.") + '</p>';
  }
  async function load(note = "") {
    const msg = $("us-message"), n = ++run; if (!msg) return; const h = $("page-title"); if (h) h.textContent = "Użytkownicy"; msg.textContent = note || "Ładowanie…";
    try { const d = await call("/admin/users?q=" + encodeURIComponent($("us-q").value.trim())); if (n !== run) return; rows = d.users; msg.textContent = note || (d.total > rows.length ? "Pokazujemy " + rows.length + " z " + d.total + ". Użyj wyszukiwania, żeby znaleźć resztę." : "Kont: " + d.total); draw(); }
    catch (e) { if (n === run) { rows = []; $("us-list").innerHTML = ""; msg.textContent = e.message; } }
  }
  async function setRole(box) {
    const u = rows.find((x) => x.auth_user_id === box.dataset.id), role = box.dataset.usRole, name = role === "editor" ? "Redaktor" : "Moderator", who = u.display_name || u.email, on = box.checked;
    if (!confirm((on ? "Nadać" : "Odebrać") + " rolę " + name + " użytkownikowi " + who + "?" + (on ? (role === "editor" ? " Zobaczy panel Redakcja i będzie mógł publikować typy, newsy i przygotowywać posty." : " Będzie mógł usuwać wiadomości i blokować na czacie.") + " Rola daje też Premium." : ""))) { box.checked = !on; return; }
    box.disabled = true;
    try { await call("/admin/users/" + u.auth_user_id + "/staff", "PATCH", { role, on }); await load((on ? "Nadano" : "Odebrano") + " rolę " + name + ": " + who + "."); } catch (e) { box.checked = !on; box.disabled = false; $("us-message").textContent = e.message; }
  }
  async function setPlan(sel) {
    const u = rows.find((x) => x.auth_user_id === sel.dataset.usPlan), v = sel.value, who = u.display_name || u.email, text = sel.selectedOptions[0].textContent; sel.value = ""; if (!v) return;
    if (!confirm((v === "off" ? "Odebrać Premium nadane przez admina" : text.replace("Nadaj", "Nadać Premium")) + " użytkownikowi " + who + "?" + (v === "off" ? " Okresy kupione zostają." : ""))) return;
    let until = null; if (Number(v) > 0) { until = new Date(); until.setMonth(until.getMonth() + Number(v)); until = until.toISOString(); }
    try { await call("/admin/users/" + u.auth_user_id + "/entitlement", "PATCH", v === "off" ? { plan: "free", reason: "Odebrane w panelu: Użytkownicy" } : { plan: "premium", valid_until: until, reason: "Nadane w panelu: Użytkownicy" }); await load(v === "off" ? "Odebrano Premium: " + who + "." : "Nadano Premium: " + who + "."); } catch (e) { $("us-message").textContent = e.message; }
  }
  document.addEventListener("click", (e) => { if (e.target.closest('.nav-item[data-view="users"]')) load(); });
  document.addEventListener("change", (e) => { if (e.target.matches?.("[data-us-role]")) setRole(e.target); else if (e.target.matches?.("[data-us-plan]")) setPlan(e.target); });
  document.addEventListener("input", (e) => { if (e.target.id === "us-q") { clearTimeout(typing); typing = setTimeout(load, 350); } });
})();
