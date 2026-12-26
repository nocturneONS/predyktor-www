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
/** Dyscyplina newsa: tylko do dopasowania typów i dla wyszukiwarek; na stronie jej nie widać (właściciel, 26.12.2026, 22:14). */
export const CATEGORIES = ["tennis", "football", "basketball", "hockey", "esport"];
/** Kategorie na stronie: końcówka adresu → klucz z bazy. */
export const TOPICS = { general: "general", transfers: "transfer", interviews: "interview", injuries: "injury" };
export const topicPath = (topic) => Object.keys(TOPICS).find((k) => TOPICS[k] === topic) || "general";
export const newsUrl = (lang, slug = "") => "/" + lang + "/news" + (slug ? "/" + slug : "");
const when = (n, T) => '<time datetime="' + esc(n.published_at) + '">' + esc(plDate(n.published_at, T.locale)) + "</time>";
const cover = (n, extra = ' loading="lazy" width="1200" height="630"') => n.cover_key ? '<img src="' + esc(coverUrl(n.cover_key)) + '" alt="' + esc(n.cover_alt || "") + '"' + extra + ">" : "";
const posts = (list) => (list || []).filter((n) => n.kind === "post" && n.slug);
/** Kafelek i wiersz newsa: ten sam wygląd co w src/platform-v3.js (newsCard, newsRow). */
export const card = (n, lang, T, big = false) => '<article class="nw' + (big ? " nw-lead" : "") + '"><a class="nw-link" href="' + newsUrl(lang, n.slug) + '"><div class="news-cover news-photo">' + cover(n) + '</div><span class="nw-body">' + when(n, T) + "<h3>" + esc(n.title) + "</h3>" + (big && n.lead ? '<p class="nw-intro">' + esc(n.lead) + "</p>" : "") + '<span class="nw-meta">' + "<b>" + esc(T.topic[n.topic] || T.topic.general) + "</b>" + (n.read_min ? "<span>" + T.min.replace("{n}", Number(n.read_min)) + "</span>" : "") + "</span></span></a></article>";
export const row = (n, lang, T) => '<li><a href="' + newsUrl(lang, n.slug) + '">' + cover({ ...n, cover_alt: "" }, ' loading="lazy" width="96" height="64"') + "<span><b>" + esc(n.title) + "</b>" + when(n, T) + "</span></a></li>";
export const grid = (list, lang, T) => '<div class="nw-grid">' + posts(list).map((n) => card(n, lang, T)).join("") + "</div>";
export const rows = (list, lang, T) => "<ul>" + posts(list).map((n) => row(n, lang, T)).join("") + "</ul>";
/** Pierwsza strona: duży najnowszy news (2/3), obok dwa mniejsze (1/3), niżej jednakowe. Następne strony: same jednakowe. */
export const layout = (list, lang, T, page = 1) => { const l = posts(list), top = page > 1 ? [] : l.slice(0, 3), rest = l.slice(top.length);
  return (top.length ? '<div class="nw-top">' + card(top[0], lang, T, true) + (top.length > 1 ? '<div class="nw-two">' + top.slice(1).map((n) => card(n, lang, T)).join("") + "</div>" : "") + "</div>" : "") + (rest.length ? grid(rest, lang, T) : ""); };
/** Numery stron: pierwsza, ostatnia i sąsiednie. */
export function pager(page, pages, base, T) {
  if (!(pages > 1)) return ""; const to = (n) => base + (n > 1 ? "?page=" + n : ""), nums = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const step = (n, rel, label, d) => n < 1 || n > pages ? "" : '<a class="nw-step" rel="' + rel + '" href="' + to(n) + '" aria-label="' + label + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg></a>';
  return '<nav class="nw-pages" aria-label="' + T.pages + '">' + step(page - 1, "prev", T.newer, "M15 5l-7 7 7 7") + nums.map((n, i) => (i && n - nums[i - 1] > 1 ? "<span>…</span>" : "") + '<a href="' + to(n) + '"' + (n === page ? ' aria-current="page"' : "") + ">" + n + "</a>").join("") + step(page + 1, "next", T.older, "M9 5l7 7-7 7") + "</nav>";
}
/** Pasek kategorii. `on`: końcówka adresu otwartej kategorii; klik w nią wraca do wszystkich newsów. */
export const catBar = (lang, T, on) => '<nav class="nw-cats" aria-label="' + T.cats + '">' + Object.entries(TOPICS).map(([k, t]) => k === on ? '<a href="' + newsUrl(lang) + '" aria-current="page" title="' + T.back + '">' + esc(T.topic[t]) + '<i aria-hidden="true">×</i></a>' : '<a href="' + newsUrl(lang, k) + '">' + esc(T.topic[t]) + "</a>").join("") + "</nav>";
const X = "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z";
const FACEBOOK = "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z";
/** Udostępnianie (właściciel, 26.12.2026): X, Facebook i kopiuj link. Zwykłe linki, bez skryptów i śledzenia portali. */
export function share(url, title, T) {
  const u = encodeURIComponent(url), link = (name, href, d) => '<a href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="' + T.share + ": " + name + '" title="' + name + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + d + '"/></svg></a>';
  return '<div class="post-share">' + link("X", "https://x.com/intent/post?url=" + u + "&text=" + encodeURIComponent(title), X) + link("Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u, FACEBOOK)
    + '<button type="button" data-copy="' + esc(url) + '" data-done="' + T.copied + '" aria-label="' + T.copy + '" title="' + T.copy + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9.500 14.500l5-5M11 6.500l1.300-1.300a4.200 4.200 0 0 1 6 6L17 12.500M13 17.500l-1.300 1.300a4.200 4.200 0 0 1-6-6L7 11.500"/></svg></button><span class="post-copied" role="status"></span></div>';
}
