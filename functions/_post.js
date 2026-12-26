// Wspólne dla stron wpisów (Cloudflare Pages Functions, 22.12.2026). Treść wpisu to tekst admina:
// zawsze escapujemy HTML; z formatowania akapity, nagłówki, listy, cytaty, linki, pogrubienie i własne zdjęcia.
export const API = "https://predyktor-user-api.psz3ola4.workers.dev";
export const SITE = "https://owltips.app";
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// md:start — ta sama funkcja jest w src/post-md.js (edytor i podgląd w Redakcji); zgodność pilnuje test.
export function md(src) {
  const inline = (s) => esc(s).replace(/\*\*([^*\n]{1,300})\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]\n]{1,300})\]\((https:\/\/[^\s()]+|\/(?!\/)[^\s()]*)\)/g, (m, text, url) => '<a href="' + url + '"' + (/^(\/|https:\/\/owltips\.app(\/|$))/.test(url) ? "" : ' target="_blank" rel="noopener"') + ">" + text + "</a>").replace(/\n/g, "<br>");
  return String(src || "").replace(/\r\n?/g, "\n").replace(/^(##\s.*)\n(?!\n)/gm, "$1\n\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b) => {
    const lines = b.split("\n"), img = /^!\[([^\]\n]*)\]\(([a-z0-9-]{3,90}-\d{10,14}\.webp)\)$/.exec(b);
    if (img) return '<figure><img src="' + API + "/news/cover/" + img[2] + '" alt="' + esc(img[1]) + '" loading="lazy"></figure>';
    if (/^##\s+/.test(b)) return "<h2>" + inline(b.replace(/^##\s+/, "")) + "</h2>";
    if (lines.every((l) => /^-\s+/.test(l))) return "<ul>" + lines.map((l) => "<li>" + inline(l.replace(/^-\s+/, "")) + "</li>").join("") + "</ul>";
    if (lines.every((l) => /^>\s?/.test(l))) return "<blockquote>" + inline(lines.map((l) => l.replace(/^>\s?/, "")).join("\n")) + "</blockquote>";
    return "<p>" + inline(b) + "</p>";
  }).join("\n");
}
// md:end
export const coverUrl = (key) => key ? API + "/news/cover/" + String(key).split("/").pop() : null;
/** Podpis zdjęcia z Wikimedia Commons: licencja wymaga autora, linku i informacji o przycięciu. */
export function photoCredit(c, T) {
  if (!c || !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(c.source || "")) return "";
  const link = (url, text) => '<a href="' + esc(url) + '" target="_blank" rel="nofollow noopener">' + esc(text) + "</a>";
  return '<p class="post-credit">' + T.photo + link(c.source, c.author) + ", " + (/^https:\/\/creativecommons\.org\//.test(c.license_url || "") ? link(c.license_url, c.license) : esc(c.license)) + ", Wikimedia Commons, " + T.cropped + "</p>";
}
export function plDate(iso, locale = "pl-PL") { const t = Date.parse(iso || ""); return Number.isFinite(t) ? new Date(t).toLocaleDateString(locale, { timeZone: "Europe/Warsaw", day: "numeric", month: "long", year: "numeric" }) : ""; }
// Kategorie (25.12.2026, decyzja właściciela). Adresy po angielsku, nazwy w języku strony.
export const CATEGORIES = { tennis: "Tenis", football: "Piłka nożna", basketball: "Koszykówka", hockey: "Hokej", esports: "E-sport" };
const cardMeta = (n, T) => '<span class="nw-meta">' + (CATEGORIES[n.category] ? "<b>" + esc(T.cat?.[n.category] || CATEGORIES[n.category]) + "</b>" : "") + (n.read_min ? "<span>" + T.min.replace("{n}", Number(n.read_min)) + "</span>" : "") + "</span>";
/** Kafelek newsa, ten sam wygląd co na liście (src/platform-v3.js, newsCard). */
export const card = (n, T) => '<article class="nw"><a class="nw-link" href="/news/' + esc(n.slug) + '"><div class="news-cover news-photo"><img src="' + esc(coverUrl(n.cover_key)) + '" alt="' + esc(n.cover_alt || "") + '" loading="lazy" width="1200" height="630"></div><span class="nw-body"><time datetime="' + esc(n.published_at) + '">' + esc(plDate(n.published_at, T.locale)) + "</time><h3>" + esc(n.title) + "</h3>" + cardMeta(n, T) + "</span></a></article>";
/** Wiersz w bocznej kolumnie: małe zdjęcie i tytuł. */
export const row = (n, T) => '<li><a href="/news/' + esc(n.slug) + '"><img src="' + esc(coverUrl(n.cover_key)) + '" alt="" loading="lazy" width="96" height="64"><span><b>' + esc(n.title) + '</b><time datetime="' + esc(n.published_at) + '">' + esc(plDate(n.published_at, T.locale)) + "</time></span></a></li>";
const ICON = {"x": "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z", "facebook": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z", "whatsapp": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z", "telegram": "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"};
const LINK = '<path d="M9.500 14.500l5-5M11 6.500l1.300-1.300a4.200 4.200 0 0 1 6 6L17 12.500M13 17.500l-1.300 1.300a4.200 4.200 0 0 1-6-6L7 11.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
/** Udostępnianie: zwykłe linki, bez skryptów i śledzenia portali. */
export function share(url, title, T) {
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const to = [["x", "X", "https://x.com/intent/post?url=" + u + "&text=" + t], ["facebook", "Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u], ["whatsapp", "WhatsApp", "https://wa.me/?text=" + t + "%20" + u], ["telegram", "Telegram", "https://t.me/share/url?url=" + u + "&text=" + t]];
  return '<div class="post-share"><span>' + T.share + "</span>" + to.map(([k, name, href]) => '<a href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="' + T.share + ": " + name + '" title="' + name + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + ICON[k] + '"/></svg></a>').join("")
    + '<button type="button" data-copy="' + esc(url) + '" aria-label="' + T.copy + '" title="' + T.copy + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + LINK + "</svg></button></div>";
}
