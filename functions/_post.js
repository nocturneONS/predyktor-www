// Wspólne dla stron wpisów (Cloudflare Pages Functions, 22.12.2026). Treść wpisu to tekst admina:
// zawsze escapujemy HTML; z formatowania tylko akapity, „## ” nagłówki i **pogrubienie**.
export const API = "https://predyktor-user-api.psz3ola4.workers.dev";
export const SITE = "https://owltips.app";
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function md(src) {
  return String(src || "").replace(/\r\n?/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b) => {
    const inline = (s) => esc(s).replace(/\*\*([^*\n]{1,200})\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
    return /^##\s+/.test(b) ? "<h2>" + inline(b.replace(/^##\s+/, "")) + "</h2>" : "<p>" + inline(b) + "</p>";
  }).join("\n");
}
export const coverUrl = (key) => key ? API + "/news/cover/" + String(key).split("/").pop() : null;
export function plDate(iso, locale = "pl-PL") { const t = Date.parse(iso || ""); return Number.isFinite(t) ? new Date(t).toLocaleDateString(locale, { timeZone: "Europe/Warsaw", day: "numeric", month: "long", year: "numeric" }) : ""; }
