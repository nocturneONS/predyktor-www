"use strict";
// Panel admina — Polecenia (22.12.2026): lista poleceń i cofnięcie nagrody (nadużycie, zwrot zakupu).
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const when = (v) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"; };
  const ST = { registered: "zarejestrowany", rewarded: "nagroda przyznana", revoked: "cofnięte" };
  async function call(path, options = {}) {
    const s = await window.PredyktorAuth?.getSession?.(); if (!s) throw Error("Zaloguj się ponownie.");
    const r = await fetch(API + path, { ...options, cache: "no-store", headers: { accept: "application/json", "content-type": "application/json", authorization: "Bearer " + s.access_token } });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d?.error?.message || "Błąd API (" + r.status + ")"); return d;
  }
  async function load() {
    const host = $("ref-admin-list"); if (!host) return;
    const h = $("page-title"); if (h) h.textContent = "Polecenia";
    try {
      const d = await call("/admin/referrals"); const items = d.items || [];
      host.innerHTML = items.length ? '<table class="table"><thead><tr><th>Polecający</th><th>Polecony</th><th>Status</th><th>Rejestracja</th><th>Nagroda do</th><th></th></tr></thead><tbody>'
        + items.map((i) => '<tr><td>' + esc(i.referrer) + '</td><td>' + esc(i.referred) + '</td><td>' + esc(ST[i.status] || i.status) + (i.revoke_reason ? '<br><small class="review-meta">' + esc(i.revoke_reason) + '</small>' : '') + '</td><td>' + esc(when(i.created_at)) + '</td><td>' + esc(i.reward_ends_at ? when(i.reward_ends_at) : "—") + '</td><td>'
          + (i.status !== "revoked" ? '<button class="button secondary ref-revoke" type="button" data-id="' + esc(i.referred_id) + '">Cofnij</button>' : '') + '</td></tr>').join("") + '</tbody></table>'
        : '<p class="review-meta">Brak poleceń.</p>';
    } catch (e) { host.innerHTML = '<p class="review-meta">' + esc(e.message) + '</p>'; }
  }
  document.addEventListener("click", async (e) => {
    if (e.target.closest('[data-view="referrals"]') || e.target.closest("#ref-admin-refresh")) { load(); return; }
    const b = e.target.closest(".ref-revoke"); if (!b) return;
    const row = b.closest("tr"); const msg = $("ref-admin-message");
    if (!row.querySelector(".ref-reason")) { row.lastElementChild.insertAdjacentHTML("afterbegin", '<input class="input ref-reason" placeholder="Powód cofnięcia" maxlength="500"> '); b.textContent = "Potwierdź cofnięcie"; return; }
    const reason = row.querySelector(".ref-reason").value.trim(); if (!reason) { msg.textContent = "Podaj powód cofnięcia."; return; }
    b.disabled = true;
    try { await call("/admin/referrals/" + b.dataset.id + "/revoke", { method: "POST", body: JSON.stringify({ reason }) }); msg.textContent = "Cofnięto."; load(); }
    catch (err) { msg.textContent = err.message; b.disabled = false; }
  });
})();
