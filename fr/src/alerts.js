"use strict";
// Owltips — Alerty Telegram (@owltipsbot). Ustawienia i łączenie konta przez User API;
// bot dostaje plan i rolę z serwera, nie z przeglądarki.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let current = null;
  let busy = false;
  let poll = null, countdown = null;

  // Kod QR dla linku łączenia: ktoś może być na komputerze, a Telegram mieć w telefonie.
  // Generowany lokalnie (src/vendor/qrcode.min.js) — link z jednorazowym kodem nie trafia do zewnętrznej usługi.
  function qrSvg(url) {
    if (typeof window.qrcode !== "function") return "";
    const q = window.qrcode(0, "M"); q.addData(url); q.make();
    return q.createSvgTag({ cellSize: 6, margin: 3, scalable: true, alt: "Code QR pour se connecter à @owltipsbot" });
  }
  function stopLinking() { clearInterval(poll); clearInterval(countdown); poll = countdown = null; }
  function showLink(r) {
    stopLinking();
    const box = document.createElement("div");
    box.className = "alerts-link";
    box.innerHTML = '<div class="alerts-qr">' + qrSvg(r.url) + "</div><div class=\"alerts-link-text\"><p><b>Scannez le code avec votre téléphone</b> ou ouvrez le lien sur un appareil avec Telegram. Appuyez ensuite sur <b>Start</b> dans la conversation avec @owltipsbot.</p><div class=\"alerts-actions\"><a class=\"primary alerts-open\" href=\"" + esc(r.url) + "\" target=\"_blank\" rel=\"noopener\">Ouvrir dans Telegram</a><button type=\"button\" id=\"al-refresh\">Vérifier la connexion</button></div><p class=\"alerts-note\" id=\"al-expiry\"></p></div>";
    const el = $("#alerts-status");
    el.querySelector(".alerts-link")?.remove();
    const start = $("#al-link"); if (start) start.textContent = "Générer un nouveau code";
    $("#al-start-note")?.remove();
    el.appendChild(box);
    const until = Date.parse(r.expires_at);
    const tick = () => {
      const left = Math.max(0, Math.round((until - Date.now()) / 1000));
      const x = $("#al-expiry");
      if (x) x.textContent = left ? "Le lien expire dans " + Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") + " min. La page détectera la connexion toute seule." : "Le lien a expiré. Cliquez sur « Connecter Telegram » pour en générer un nouveau.";
      if (!left) { stopLinking(); box.querySelector(".alerts-qr")?.classList.add("expired"); }
    };
    tick(); countdown = setInterval(tick, 1000);
    poll = setInterval(async () => {
      try { const st = await call("/alerts/telegram"); if (st.linked) { stopLinking(); show(st); note("Telegram connecté. Vous pouvez envoyer un message de test."); } } catch {}
    }, 4000);
  }

  async function session() {
    try { return await window.PredyktorAuth?.getSession?.() || null; } catch { return null; }
  }
  async function call(path, options = {}) {
    const s = await session();
    if (!s) throw Object.assign(new Error("Connectez-vous pour régler les alertes."), { code: "signin" });
    const r = await fetch(API + path, { ...options, cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token, ...(options.body ? { "content-type": "application/json" } : {}) } });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data?.error?.message || data?.message || "L'opération a échoué."), { code: (typeof data?.error === "string" ? data.error : data?.error?.code) || String(r.status) });
    return data;
  }
  function setStatus(html) { const el = $("#alerts-status"); if (el) el.innerHTML = html; }
  function fill(p) {
    $("#al-value").checked = !!p.value?.enabled;
    $("#al-stale").checked = !!p.value?.stale_only;
    $("#al-ev").value = p.value?.min_ev ?? 3;
    $("#al-drop").checked = !!p.dropping?.enabled;
    $("#al-drop-min").value = p.dropping?.min_drop ?? 5;
    $("#al-move").checked = p.move ? !!p.move.enabled : true;
    $("#al-move-min").value = p.move?.min_shift ?? 6;
    $("#al-news").checked = p.news ? !!p.news.enabled : true;
    $("#al-quiet").checked = !!p.quiet?.enabled;
    $("#al-quiet-from").value = p.quiet?.from ?? "23:00";
    $("#al-quiet-to").value = p.quiet?.to ?? "08:00";
  }
  function read() {
    return {
      value: { enabled: $("#al-value").checked, stale_only: $("#al-stale").checked, min_ev: Number($("#al-ev").value) },
      dropping: { enabled: $("#al-drop").checked, min_drop: Number($("#al-drop-min").value) },
      move: { enabled: $("#al-move").checked, min_shift: Number($("#al-move-min").value) },
      news: { enabled: $("#al-news").checked },
      quiet: { enabled: $("#al-quiet").checked, from: $("#al-quiet-from").value, to: $("#al-quiet-to").value },
    };
  }
  function show(status) {
    current = status;
    const form = $("#alerts-form");
    if (!status.configured) {
      setStatus("<p><b>Le bot est en préparation.</b> La connexion sera possible dès son lancement.</p>");
    } else if (!status.linked) {
      setStatus("<p><b>Telegram n'est pas connecté.</b> Cliquez sur « Connecter Telegram » : nous afficherons un code QR à scanner avec votre téléphone et un lien vers le bot @owltipsbot.</p><div class=\"alerts-actions\" id=\"al-start\"><button type=\"button\" class=\"primary\" id=\"al-link\">Connecter Telegram</button></div><p class=\"alerts-note\" id=\"al-start-note\">Le lien est à usage unique et valable 15 minutes. Nous n'avons besoin ni de votre numéro de téléphone ni de votre nom Telegram.</p>");
    } else {
      setStatus('<p><b>' + (status.active ? "Alertes activées." : "Alertes en pause.") + "</b> Telegram connecté" + (status.linked_at ? " " + esc(new Date(status.linked_at).toLocaleString("fr-FR", { timeZone: "Europe/Warsaw" })) : "") + ".</p>");
    }
    if (form) form.hidden = !status.configured;
    fill(status.prefs || {});
    const pause = $("#al-pause");
    if (pause) { pause.hidden = !status.linked; pause.textContent = status.active ? "Mettre les alertes en pause" : "Reprendre les alertes"; }
    for (const id of ["#al-test", "#al-unlink"]) { const b = $(id); if (b) b.hidden = !status.linked; }
  }
  async function load() {
    if (busy) return;
    busy = true;
    try { show(await call("/alerts/telegram")); }
    catch (e) {
      $("#alerts-form").hidden = true;
      if (e.code === "signin") setStatus("<p>Connectez-vous pour régler les alertes Telegram.</p>");
      else if (e.code === "alerts_vip_only") setStatus("<p><b>Les alertes Telegram font partie de l'offre Premium.</b> Premium donne aussi accès à tous les pronostics et au canal VIP dans le chat.</p>");
      else if (e.code === "alerts_not_available") setStatus("<p><b>Alertes Telegram bientôt disponibles.</b> Pour l'instant, elles sont réservées aux comptes de test. Nous vous préviendrons quand elles seront ouvertes à tous.</p>");
      else setStatus("<p>" + esc(e.message) + "</p>");
    } finally { busy = false; }
  }
  function note(message, error = false) {
    const el = $("#alerts-status");
    if (!el) return;
    let n = el.querySelector(".alerts-flash");
    if (!n) { n = document.createElement("p"); n.className = "alerts-flash"; el.appendChild(n); }
    n.textContent = message; n.dataset.error = String(error);
  }

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("#al-link, #al-refresh, #al-test, #al-pause, #al-unlink");
    if (!b) return;
    b.disabled = true;
    try {
      if (b.id === "al-link") {
        showLink(await call("/alerts/telegram/link", { method: "POST" }));
      } else if (b.id === "al-refresh") { await load(); }
      else if (b.id === "al-test") { await call("/alerts/telegram/test", { method: "POST" }); note("Message de test envoyé."); }
      else if (b.id === "al-pause") { show({ ...current, ...(await call("/alerts/telegram", { method: "PATCH", body: JSON.stringify({ prefs: read(), active: !current?.active }) })) }); }
      else if (b.id === "al-unlink") { await call("/alerts/telegram", { method: "DELETE" }); await load(); note("Telegram déconnecté."); }
    } catch (err) { note(err.message, true); }
    finally { b.disabled = false; }
  });

  $("#alerts-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const r = await call("/alerts/telegram", { method: "PATCH", body: JSON.stringify({ prefs: read() }) });
      show({ ...current, ...r });
      note("Paramètres enregistrés.");
    } catch (err) { note(err.message, true); }
  });

  window.addEventListener("owltips:alerts-open", load);
  document.addEventListener("click", (e) => { if (e.target.closest("[data-section]:not([data-section=alerts])")) stopLinking(); });
  // Widok alertów bywa w okienku (platforma v3): ładujemy tylko, gdy jest naprawdę widoczny.
  const visible = () => { const v = $("#alerts-view"); return !!v && !v.hidden && !v.closest("[hidden]"); };
  window.addEventListener("predyktor:auth", () => { if (visible()) load(); });
  window.addEventListener("owltips:alerts-close", stopLinking);
})();
