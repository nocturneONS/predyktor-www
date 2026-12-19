"use strict";
// OwlTips — Alerty Telegram (@owltipsbot). Ustawienia i łączenie konta przez User API;
// bot dostaje plan i rolę z serwera, nie z przeglądarki.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let current = null;
  let busy = false;

  async function session() {
    try { return await window.PredyktorAuth?.getSession?.() || null; } catch { return null; }
  }
  async function call(path, options = {}) {
    const s = await session();
    if (!s) throw Object.assign(new Error("Zaloguj się, aby ustawić alerty."), { code: "signin" });
    const r = await fetch(API + path, { ...options, cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token, ...(options.body ? { "content-type": "application/json" } : {}) } });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data?.error?.message || "Nie udało się wykonać operacji."), { code: data?.error?.code || String(r.status) });
    return data;
  }
  function setStatus(html) { const el = $("#alerts-status"); if (el) el.innerHTML = html; }
  function fill(p) {
    $("#al-value").checked = !!p.value?.enabled;
    $("#al-stale").checked = !!p.value?.stale_only;
    $("#al-ev").value = p.value?.min_ev ?? 3;
    $("#al-drop").checked = !!p.dropping?.enabled;
    $("#al-drop-min").value = p.dropping?.min_drop ?? 5;
    $("#al-quiet").checked = !!p.quiet?.enabled;
    $("#al-quiet-from").value = p.quiet?.from ?? "23:00";
    $("#al-quiet-to").value = p.quiet?.to ?? "08:00";
  }
  function read() {
    return {
      value: { enabled: $("#al-value").checked, stale_only: $("#al-stale").checked, min_ev: Number($("#al-ev").value) },
      dropping: { enabled: $("#al-drop").checked, min_drop: Number($("#al-drop-min").value) },
      quiet: { enabled: $("#al-quiet").checked, from: $("#al-quiet-from").value, to: $("#al-quiet-to").value },
    };
  }
  function show(status) {
    current = status;
    const form = $("#alerts-form");
    if (!status.configured) {
      setStatus("<p><b>Bot jest w przygotowaniu.</b> Połączenie będzie możliwe, gdy tylko zostanie uruchomiony.</p>");
    } else if (!status.linked) {
      setStatus('<p><b>Telegram nie jest połączony.</b> Kliknij „Połącz”, otworzy się Telegram z botem @owltipsbot. Naciśnij tam <b>Start</b>.</p><div class="alerts-actions"><button type="button" class="primary" id="al-link">Połącz z Telegramem</button><button type="button" id="al-refresh">Sprawdź połączenie</button></div><p class="alerts-note">Link jest jednorazowy i ważny 15 minut. Nie potrzebujemy numeru telefonu ani nazwy w Telegramie.</p>');
    } else {
      setStatus('<p><b>' + (status.active ? "Alerty włączone." : "Alerty wstrzymane.") + '</b> Telegram połączony' + (status.linked_at ? " " + esc(new Date(status.linked_at).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })) : "") + ".</p>");
    }
    if (form) form.hidden = !status.configured;
    fill(status.prefs || {});
    const pause = $("#al-pause");
    if (pause) { pause.hidden = !status.linked; pause.textContent = status.active ? "Wstrzymaj alerty" : "Wznów alerty"; }
    for (const id of ["#al-test", "#al-unlink"]) { const b = $(id); if (b) b.hidden = !status.linked; }
  }
  async function load() {
    if (busy) return;
    busy = true;
    try { show(await call("/alerts/telegram")); }
    catch (e) {
      $("#alerts-form").hidden = true;
      if (e.code === "signin") setStatus('<p>Zaloguj się, aby ustawić alerty Telegram.</p>');
      else if (e.code === "alerts_not_available") setStatus("<p><b>Alerty Telegram wkrótce.</b> Na razie są dostępne dla kont testowych. Damy znać, gdy włączymy je dla wszystkich.</p>");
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
        const tab = window.open("", "_blank");
        const r = await call("/alerts/telegram/link", { method: "POST" });
        if (tab) tab.location.href = r.url; else location.href = r.url;
        note("Otwórz Telegram i naciśnij Start. Potem kliknij „Sprawdź połączenie”.");
      } else if (b.id === "al-refresh") { await load(); }
      else if (b.id === "al-test") { await call("/alerts/telegram/test", { method: "POST" }); note("Wiadomość testowa wysłana."); }
      else if (b.id === "al-pause") { show({ ...current, ...(await call("/alerts/telegram", { method: "PATCH", body: JSON.stringify({ prefs: read(), active: !current?.active }) })) }); }
      else if (b.id === "al-unlink") { await call("/alerts/telegram", { method: "DELETE" }); await load(); note("Telegram odłączony."); }
    } catch (err) { note(err.message, true); }
    finally { b.disabled = false; }
  });

  $("#alerts-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const r = await call("/alerts/telegram", { method: "PATCH", body: JSON.stringify({ prefs: read() }) });
      show({ ...current, ...r });
      note("Ustawienia zapisane.");
    } catch (err) { note(err.message, true); }
  });

  window.addEventListener("owltips:alerts-open", load);
  window.addEventListener("predyktor:auth", () => { if (!$("#alerts-view")?.hidden) load(); });
})();
