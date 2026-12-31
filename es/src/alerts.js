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
    return q.createSvgTag({ cellSize: 6, margin: 3, scalable: true, alt: "Código QR para conectar con @owltipsbot" });
  }
  function stopLinking() { clearInterval(poll); clearInterval(countdown); poll = countdown = null; }
  function showLink(r) {
    stopLinking();
    const box = document.createElement("div");
    box.className = "alerts-link";
    box.innerHTML = '<div class="alerts-qr">' + qrSvg(r.url) + "</div><div class=\"alerts-link-text\"><p><b>Escanea el código con el teléfono</b> o abre el enlace en un dispositivo con Telegram. Después pulsa <b>Start</b> en el chat con @owltipsbot.</p><div class=\"alerts-actions\"><a class=\"primary alerts-open\" href=\"" + esc(r.url) + "\" target=\"_blank\" rel=\"noopener\">Abrir en Telegram</a><button type=\"button\" id=\"al-refresh\">Comprobar conexión</button></div><p class=\"alerts-note\" id=\"al-expiry\"></p></div>";
    const el = $("#alerts-status");
    el.querySelector(".alerts-link")?.remove();
    const start = $("#al-link"); if (start) start.textContent = "Generar un código nuevo";
    $("#al-start-note")?.remove();
    el.appendChild(box);
    const until = Date.parse(r.expires_at);
    const tick = () => {
      const left = Math.max(0, Math.round((until - Date.now()) / 1000));
      const x = $("#al-expiry");
      if (x) x.textContent = left ? "El enlace caduca en " + Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") + " min. La página detectará la conexión por sí sola." : "El enlace ha caducado. Pulsa «Conectar con Telegram» para generar otro.";
      if (!left) { stopLinking(); box.querySelector(".alerts-qr")?.classList.add("expired"); }
    };
    tick(); countdown = setInterval(tick, 1000);
    poll = setInterval(async () => {
      try { const st = await call("/alerts/telegram"); if (st.linked) { stopLinking(); show(st); note("Telegram conectado. Puedes enviar un mensaje de prueba."); } } catch {}
    }, 4000);
  }

  async function session() {
    try { return await window.PredyktorAuth?.getSession?.() || null; } catch { return null; }
  }
  async function call(path, options = {}) {
    const s = await session();
    if (!s) throw Object.assign(new Error("Inicia sesión para configurar las alertas."), { code: "signin" });
    const r = await fetch(API + path, { ...options, cache: "no-store", headers: { accept: "application/json", authorization: "Bearer " + s.access_token, ...(options.body ? { "content-type": "application/json" } : {}) } });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data?.error?.message || data?.message || "No se ha podido completar la operación."), { code: (typeof data?.error === "string" ? data.error : data?.error?.code) || String(r.status) });
    return data;
  }
  function setStatus(html) { const el = $("#alerts-status"); if (el) el.innerHTML = html; }
  function fill(p) {
    $("#al-tips").checked = p.tips?.enabled !== false;
    $("#al-tips-min").value = p.tips?.min_yes ?? 0;
    $("#al-crowd").checked = !!p.crowd?.enabled;
    $("#al-crowd-min").value = p.crowd?.min_yes ?? 0;
    $("#al-drop").checked = !!p.dropping?.enabled;
    $("#al-drop-min").value = p.dropping?.min_drop ?? 5;
    $("#al-quiet").checked = !!p.quiet?.enabled;
    $("#al-quiet-from").value = p.quiet?.from ?? "23:00";
    $("#al-quiet-to").value = p.quiet?.to ?? "08:00";
  }
  function read() {
    return {
      tips: { enabled: $("#al-tips").checked, min_yes: Number($("#al-tips-min").value) },
      crowd: { enabled: $("#al-crowd").checked, min_yes: Number($("#al-crowd-min").value) },
      dropping: { enabled: $("#al-drop").checked, min_drop: Number($("#al-drop-min").value) },
      quiet: { enabled: $("#al-quiet").checked, from: $("#al-quiet-from").value, to: $("#al-quiet-to").value },
    };
  }
  function show(status) {
    const said = $("#al-saved"); if (said) said.textContent = "";
    current = status;
    const form = $("#alerts-form");
    if (!status.configured) {
      setStatus("<p><b>El bot está en preparación.</b> Podrás conectarte en cuanto esté en marcha.</p>");
    } else if (!status.linked) {
      setStatus("<p><b>Telegram no está conectado.</b> Pulsa «Conectar con Telegram» y te mostraremos un código QR para escanear con el teléfono y un enlace al bot @owltipsbot.</p><div class=\"alerts-actions\" id=\"al-start\"><button type=\"button\" class=\"primary\" id=\"al-link\">Conectar con Telegram</button></div><p class=\"alerts-note\" id=\"al-start-note\">El enlace es de un solo uso y vale 15 minutos. No necesitamos tu número de teléfono ni tu nombre de Telegram.</p>");
    } else {
      setStatus('<p><b>' + (status.active ? "Alertas activadas." : "Alertas en pausa.") + "</b> Telegram conectado" + (status.linked_at ? " " + esc(new Date(status.linked_at).toLocaleString("es-ES", { timeZone: "Europe/Warsaw" })) : "") + ".</p>");
    }
    if (form) form.hidden = !status.configured;
    fill(status.prefs || {});
    $("#al-vote-note").textContent = "0 % = cada pronóstico nuevo al momento, también los de la comunidad con mayoría de NO. Con un mínimo más alto, el pronóstico llega cuando reúne al menos {n} votos y ese porcentaje de SÍ, así que normalmente después de publicarse.".replace("{n}", status.min_votes || 5);
    // Spadki kursów i typy redakcji są w Premium (właściciel, 28.12.2026); zapisane ustawienie zostaje na później.
    // Bez bukmacherów z kraju odbiorcy bot wysyła średni spadek ze wszystkich bukmacherów (właściciel, 30.12.2026, 23:27).
    { const old = $("#al-region"); if (status.region === null && !old) $("#alerts-form")?.insertAdjacentHTML("afterbegin", '<p id="al-region" class="al-region">' + "Todavía no tenemos casas de apuestas para tu país. El porcentaje de las alertas de bajadas de cuotas es la media de todas las casas cuyas cuotas recopilamos." + "</p>"); else if (status.region !== null) old?.remove(); }
    if (typeof status.premium === "boolean") document.querySelectorAll("#alerts-form [data-paid]").forEach((el) => { el.classList.toggle("is-paid", !status.premium); el.querySelectorAll("input").forEach((i) => { i.disabled = !status.premium; }); el.querySelector(".al-lock").hidden = status.premium; });
    const pause = $("#al-pause");
    if (pause) { pause.hidden = !status.linked; pause.textContent = status.active ? "Pausar alertas" : "Reanudar alertas"; }
    for (const id of ["#al-test", "#al-unlink"]) { const b = $(id); if (b) b.hidden = !status.linked; }
  }
  async function load() {
    if (busy) return;
    busy = true;
    try { show(await call("/alerts/telegram")); }
    catch (e) {
      $("#alerts-form").hidden = true;
      if (e.code === "signin") setStatus("<p>Inicia sesión para configurar las alertas de Telegram.</p>");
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
        showLink(await call("/alerts/telegram/link?tz=" + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || ""), { method: "POST" }));
      } else if (b.id === "al-refresh") { await load(); }
      else if (b.id === "al-test") { await call("/alerts/telegram/test", { method: "POST" }); note("Mensaje de prueba enviado."); }
      else if (b.id === "al-pause") { show({ ...current, ...(await call("/alerts/telegram", { method: "PATCH", body: JSON.stringify({ prefs: read(), active: !current?.active }) })) }); }
      else if (b.id === "al-unlink") { await call("/alerts/telegram", { method: "DELETE" }); await load(); note("Telegram desconectado."); }
    } catch (err) { note(err.message, true); }
    finally { b.disabled = false; }
  });

  // Każda zmiana zapisuje się od razu (właściciel, 26.12.2026). Zapisy idą po kolei; zmiana w trakcie zapisu wysyła się zaraz po nim.
  const form = $("#alerts-form"), saved = $("#al-saved");
  let saving = false, again = false;
  const say = (text, error = false) => { saved.textContent = text; saved.dataset.error = String(error); };
  // Puste pole wraca do zapisanej wartości, a liczba spoza zakresu do najbliższej dozwolonej.
  function tidy(el) {
    const old = { "al-tips-min": current?.prefs?.tips?.min_yes, "al-crowd-min": current?.prefs?.crowd?.min_yes, "al-drop-min": current?.prefs?.dropping?.min_drop, "al-quiet-from": current?.prefs?.quiet?.from, "al-quiet-to": current?.prefs?.quiet?.to }[el.id];
    if (!el.value) { if (old != null) el.value = old; } else if (el.type === "number") el.value = Math.round(Math.min(Number(el.max), Math.max(Number(el.min), Number(el.value))));
  }
  async function save() {
    if (saving) { again = true; return; }
    saving = true; say("Guardando…");
    try {
      do { again = false; current = { ...current, ...(await call("/alerts/telegram", { method: "PATCH", body: JSON.stringify({ prefs: read() }) })) }; } while (again);
      say("Guardado.");
    } catch (err) { again = false; fill(current?.prefs || {}); say("No se ha podido guardar. Inténtalo de nuevo.", true); }
    finally { saving = false; }
  }
  form?.addEventListener("change", (e) => { tidy(e.target); save(); });
  form?.addEventListener("submit", (e) => e.preventDefault());

  window.addEventListener("owltips:alerts-open", load);
  document.addEventListener("click", (e) => { if (e.target.closest("[data-section]:not([data-section=alerts])")) stopLinking(); });
  // Widok alertów bywa w okienku (platforma v3): ładujemy tylko, gdy jest naprawdę widoczny.
  const visible = () => { const v = $("#alerts-view"); return !!v && !v.hidden && !v.closest("[hidden]"); };
  window.addEventListener("predyktor:auth", () => { if (visible()) load(); });
  window.addEventListener("owltips:alerts-close", stopLinking);
})();
