"use strict";
// Panel admina — Użytkownicy (25.12.2026): Premium oraz role Redaktor i Moderator. Uprawnienia i dziennik zmian są na serwerze (/admin/users*).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev", $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const day = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric" }) : "—"; };
  let rows = [], run = 0, typing = null, open = null;
  const SOURCE = { admin: "Nadane przez admina", order: "Zakup", subscription: "Subskrypcja", referral: "Za polecenie", migration: "Przeniesione ze starego planu" };
  async function call(path, method = "GET", body) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { cache: "no-store", method, headers: { accept: "application/json", authorization: "Bearer " + s.access_token, ...(body && { "content-type": "application/json" }) }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.message || "Błąd API (" + r.status + ")"); return d;
  }
  const premium = (u) => u.role === "admin" ? "Admin: pełny dostęp" : u.plan_active ? (u.valid_until ? "do " + day(u.valid_until) : "bez końca") : u.moderator || u.editor ? "z roli" : "—";
  const toggle = (u, role, on, label) => '<label class="us-t"><input type="checkbox" data-us-role="' + role + '" data-id="' + esc(u.auth_user_id) + '"' + (on ? " checked" : "") + (u.role === "admin" ? " disabled" : "") + '><span class="us-l" aria-hidden="true">' + (role === "editor" ? "Redaktor" : "Moderator") + '</span><span class="sr-only">' + label + '</span></label>';
  function draw() {
    $("us-list").innerHTML = rows.length ? '<table class="table"><thead><tr><th>Użytkownik</th><th>Od</th><th>Redaktor</th><th>Moderator</th><th>Premium</th><th></th><th></th></tr></thead><tbody>' + rows.map((u) => { const who = u.display_name || u.email; return '<tr><td><b>' + esc(u.display_name || "bez pseudonimu") + '</b>' + (u.status === "suspended" ? ' <span class="us-off">Zablokowane</span>' : "") + '<br><small class="review-meta">' + esc(u.email) + '</small></td><td><span class="us-l">Konto od </span>' + esc(day(u.created_at)) + '</td><td>'
      + toggle(u, "editor", u.editor || u.role === "admin", "Redaktor: " + esc(who)) + '</td><td>' + toggle(u, "moderator", u.moderator || u.role === "admin", "Moderator: " + esc(who)) + '</td><td><span class="us-l">Premium: </span>' + esc(premium(u)) + '</td><td>'
      + (u.role === "admin" ? "" : '<select class="select" data-us-plan="' + esc(u.auth_user_id) + '" aria-label="Zmień Premium: ' + esc(who) + '"><option value="">Zmień Premium…</option><option value="1">Nadaj na miesiąc</option><option value="12">Nadaj na rok</option><option value="0">Nadaj bez końca</option>' + (u.plan_active ? '<option value="off">Odbierz nadane</option>' : "") + '</select>') + '</td><td><button type="button" class="button secondary" data-us-more="' + esc(u.auth_user_id) + '" aria-expanded="' + (open === u.auth_user_id) + '">Szczegóły</button></td></tr>' + (open === u.auth_user_id ? '<tr class="us-more"><td colspan="7" id="us-detail"><p class="review-meta">Ładowanie…</p></td></tr>' : ""); }).join("") + '</tbody></table>'
      : '<p class="placeholder">' + ($("us-q").value.trim() || $("us-only").value ? "Nikogo nie znaleziono." : "Brak użytkowników.") + '</p>';
  }
  async function load(note = "") {
    const msg = $("us-message"), n = ++run; if (!msg) return; const h = $("page-title"); if (h) h.textContent = "Użytkownicy"; msg.textContent = note || "Ładowanie…";
    try { const d = await call("/admin/users?q=" + encodeURIComponent($("us-q").value.trim()) + "&only=" + $("us-only").value + "&sort=" + $("us-sort").value); if (n !== run) return; rows = d.users; msg.textContent = note || (d.total > rows.length ? "Pokazujemy " + rows.length + " z " + d.total + ". Użyj wyszukiwania, żeby znaleźć resztę." : "Kont: " + d.total); draw(); if (open) detail(); }
    catch (e) { if (n === run) { rows = []; $("us-list").innerHTML = ""; msg.textContent = e.message; } }
  }
  async function detail() {
    const id = open, u = rows.find((x) => x.auth_user_id === id), box = $("us-detail"); if (!u || !box) { open = null; return; }
    try {
      const d = await call("/admin/users/" + id + "/entitlement"); if (open !== id || !$("us-detail")) return;
      $("us-detail").innerHTML = '<h4>Historia Premium</h4>' + (d.grants.length ? '<ul class="us-hist">' + d.grants.map((g) => '<li><b>' + esc(day(g.starts_at)) + " – " + (g.ends_at ? esc(day(g.ends_at)) : "bez końca") + '</b> ' + esc(SOURCE[g.source] || g.source) + (g.revoked_at ? ', <span class="us-off">odebrane ' + esc(day(g.revoked_at)) + '</span>' : "") + (g.reason ? '<small>' + esc(g.reason) + '</small>' : "") + '</li>').join("") + '</ul>' : '<p class="review-meta">Tego konta nie objął jeszcze żaden okres Premium.</p>')
        + (u.role === "admin" ? "" : '<p><button type="button" class="button secondary" data-us-block="' + (u.status === "suspended" ? "active" : "suspended") + '">' + (u.status === "suspended" ? "Odblokuj konto" : "Zablokuj konto") + '</button></p>');
    } catch (e) { const x = $("us-detail"); if (x && open === id) x.innerHTML = '<p class="review-meta">' + esc(e.message) + '</p>'; }
  }
  async function block(b) {
    const u = rows.find((x) => x.auth_user_id === open), off = b.dataset.usBlock === "suspended", who = u.display_name || u.email;
    if (!confirm(off ? "Zablokować konto " + who + "? Ta osoba nie wejdzie do sekcji dla zalogowanych ani na czat i nie dostanie powiadomień. Dane, role i Premium zostają, a konto można odblokować." : "Odblokować konto " + who + "?")) return;
    b.disabled = true;
    try { await call("/admin/users/" + u.auth_user_id, "PATCH", { status: b.dataset.usBlock }); await load((off ? "Zablokowano: " : "Odblokowano: ") + who + "."); } catch (e) { b.disabled = false; $("us-message").textContent = e.message; }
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
  document.addEventListener("click", (e) => { if (e.target.closest('.nav-item[data-view="users"]')) load(); const m = e.target.closest("[data-us-more]"), b = e.target.closest("[data-us-block]"); if (m) { open = open === m.dataset.usMore ? null : m.dataset.usMore; draw(); if (open) detail(); } else if (b) block(b); });
  document.addEventListener("change", (e) => { if (e.target.matches?.("[data-us-role]")) setRole(e.target); else if (e.target.matches?.("[data-us-plan]")) setPlan(e.target); else if (/^us-(only|sort)$/.test(e.target.id)) load(); });
  document.addEventListener("input", (e) => { if (e.target.id === "us-q") { clearTimeout(typing); typing = setTimeout(load, 350); } });
})();
