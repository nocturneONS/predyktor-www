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
export const TOPICS = { events: "general", transfers: "transfer", interviews: "interview", injuries: "injury" };
export const topicPath = (topic) => Object.keys(TOPICS).find((k) => TOPICS[k] === topic) || "events";
export const newsUrl = (lang, slug = "") => "/" + lang + "/news" + (slug ? "/" + slug : "");
const when = (n, T) => '<time datetime="' + esc(n.published_at) + '">' + esc(plDate(n.published_at, T.locale)) + "</time>";
const cover = (n, extra = ' loading="lazy" width="1200" height="630"') => n.cover_key ? '<img src="' + esc(coverUrl(n.cover_key)) + '" alt="' + esc(n.cover_alt || "") + '"' + extra + ">" : "";
const posts = (list) => (list || []).filter((n) => n.kind === "post" && n.slug);
/** Kafelek i wiersz newsa: ten sam wygląd co w src/platform-v3.js (newsCard, newsRow). */
export const card = (n, lang, T, big = false) => '<article class="nw' + (big ? " nw-lead" : "") + '"><a class="nw-link" href="' + newsUrl(lang, n.slug) + '"><div class="news-cover news-photo">' + cover(n) + '</div><span class="nw-body">' + when(n, T) + "<h3>" + esc(n.title) + "</h3>" + (big && n.lead ? '<p class="nw-intro">' + esc(n.lead) + "</p>" : "") + '<span class="nw-meta">' + "<b>" + esc(T.topic[n.topic] || T.topic.general) + "</b>" + (n.source ? "<span>" + T.source + esc(n.source) + "</span>" : "") + "</span></span></a></article>";
export const row = (n, lang, T) => '<li><a href="' + newsUrl(lang, n.slug) + '">' + cover({ ...n, cover_alt: "" }, ' loading="lazy" width="96" height="64"') + "<span><b>" + esc(n.title) + "</b>" + when(n, T) + "</span></a></li>";
export const grid = (list, lang, T) => '<div class="nw-grid">' + posts(list).map((n) => card(n, lang, T)).join("") + "</div>";
export const rows = (list, lang, T) => "<ul>" + posts(list).map((n) => row(n, lang, T)).join("") + "</ul>";
/** Kafelki pod trzema najnowszymi (właściciel, 29.12.2026, 9:15): dział albo dyscyplina, w każdym do 3 najnowszych, jeden w wierszu. Ta sama kolejność co w src/platform-v3.js (NEWS_BOX). */
export const BOXES = ["injury", "general", "tennis", "football", "basketball", "hockey", "esport"];
export const boxes = (all, lang, T) => '<div class="nw-boxes">' + BOXES.map((k) => { const l = posts(all[k]).slice(0, 3); return '<section class="db-tile nw-box"><header><h2>' + esc(T.topic[k] || T.cat[k]) + '</h2></header><div class="db-rows">' + (l.length ? l.map((n) => card(n, lang, T)).join("") : '<div class="db-none"><p>' + T.empty + "</p></div>") + "</div></section>"; }).join("") + "</div>";
/** Pierwsza strona: duży najnowszy news (1/2), obok dwa mniejsze (1/2), niżej kafelki działów. Następne strony: same jednakowe. */
export const layout = (list, lang, T, page = 1, box = null) => { const l = posts(list), top = page > 1 ? [] : l.slice(0, 3), rest = l.slice(top.length);
  return (top.length ? '<div class="nw-top">' + card(top[0], lang, T, true) + (top.length > 1 ? '<div class="nw-two">' + top.slice(1).map((n) => card(n, lang, T)).join("") + "</div>" : "") + "</div>" : "") + (page === 1 && box ? boxes(box, lang, T) : rest.length ? grid(rest, lang, T) : ""); };
/** Numery stron: pierwsza, ostatnia i sąsiednie. */
export function pager(page, pages, base, T) {
  if (!(pages > 1)) return ""; const to = (n) => base + (n > 1 ? "?page=" + n : ""), nums = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const step = (n, rel, label, d) => n < 1 || n > pages ? "" : '<a class="nw-step" rel="' + rel + '" href="' + to(n) + '" aria-label="' + label + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg></a>';
  return '<nav class="nw-pages" aria-label="' + T.pages + '">' + step(page - 1, "prev", T.newer, "M15 5l-7 7 7 7") + nums.map((n, i) => (i && n - nums[i - 1] > 1 ? "<span>…</span>" : "") + '<a href="' + to(n) + '"' + (n === page ? ' aria-current="page"' : "") + ">" + n + "</a>").join("") + step(page + 1, "next", T.older, "M9 5l7 7-7 7") + "</nav>";
}
/** Filtry nad newsami. `on`: końcówka adresu albo "" dla wszystkich. Przeglądarka filtruje na miejscu, linki są dla wyszukiwarek i bez skryptów. */
const X = "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z";
/** Udostępnianie (właściciel, 27.12.2026): X i kopiuj link. Zwykłe linki, bez skryptów i śledzenia portali. */
export function share(url, title, T) {
  const u = encodeURIComponent(url), link = (name, href, d) => '<a href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="' + T.share + ": " + name + '" title="' + name + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + d + '"/></svg></a>';
  return '<div class="post-share">' + link("X", "https://x.com/intent/post?url=" + u + "&text=" + encodeURIComponent(title), X)
    + '<button type="button" data-copy="' + esc(url) + '" data-done="' + T.copied + '" aria-label="' + T.copy + '" title="' + T.copy + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9.500 14.500l5-5M11 6.500l1.300-1.300a4.200 4.200 0 0 1 6 6L17 12.500M13 17.500l-1.300 1.300a4.200 4.200 0 0 1-6-6L7 11.500"/></svg></button><span class="post-copied" role="status"></span></div>';
}
