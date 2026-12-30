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
  return '<p class="post-credit">' + T.photo + link(c.source, c.author) + ", " + (/^https:\/\/creativecommons\.org\//.test(c.license_url || "") ? link(c.license_url, c.license) : esc(c.license)) + ", Wikimedia Commons, " + (c.card ? T.combined : T.cropped) + "</p>";
}
export function plDate(iso, locale = "pl-PL") { const t = Date.parse(iso || ""); return Number.isFinite(t) ? new Date(t).toLocaleDateString(locale, { timeZone: "Europe/Warsaw", day: "numeric", month: "long", year: "numeric" }) : ""; }
/** Dyscyplina newsa: tylko do dopasowania typów i dla wyszukiwarek; na stronie jej nie widać (właściciel, 26.12.2026, 22:14). */
export const CATEGORIES = ["football", "tennis", "basketball", "hockey", "f1", "nfl", "esport"];
/** Kategorie na stronie: dawna końcówka adresu → klucz z bazy („interviews” zostaje tylko po to, żeby stary adres dalej przenosił do newsów). */
export const TOPICS = { events: "general", transfers: "transfer", interviews: "interview", injuries: "injury" };
export const topicPath = (topic) => Object.keys(TOPICS).find((k) => TOPICS[k] === topic) || "events";
export const newsUrl = (lang, slug = "") => "/" + lang + "/news" + (slug ? "/" + slug : "");
// „Najnowsze”: sam dzień i miesiąc (właściciel, 29.12.2026, 14:59)
const whenShort = (n, T) => { const t = Date.parse(n.published_at || ""); return '<time datetime="' + esc(n.published_at) + '">' + (Number.isFinite(t) ? esc(new Date(t).toLocaleDateString(T.locale, { timeZone: "Europe/Warsaw", day: "numeric", month: "long" })) : "") + "</time>"; };
const when = (n, T) => '<time datetime="' + esc(n.published_at) + '">' + esc(plDate(n.published_at, T.locale)) + "</time>";
const cover = (n, extra = ' loading="lazy" width="1200" height="630"') => n.cover_key ? '<img src="' + esc(coverUrl(n.cover_key)) + '" alt="' + esc(n.cover_alt || "") + '"' + extra + ">" : "";
const posts = (list) => (list || []).filter((n) => n.kind === "post" && n.slug);
/** Kafelek i wiersz newsa: ten sam wygląd co w src/platform-v3.js (newsCard, newsRow). */
export const card = (n, lang, T, big = false, lead = big) => '<article class="nw' + (big ? " nw-lead" : "") + '"><a class="nw-link" href="' + newsUrl(lang, n.slug) + '"><div class="news-cover news-photo">' + cover(n) + '</div><span class="nw-body">' + when(n, T) + "<h3>" + esc(n.title) + "</h3>" + (lead && n.lead ? '<p class="nw-intro">' + esc(n.lead) + "</p>" : "") + '<span class="nw-meta">' + "<b>" + esc(T.topic[n.topic] || T.topic.general) + "</b>" + (n.unconfirmed ? '<em class="nw-unsure">' + T.unconfirmed + "</em>" : "") + (n.source ? "<span>" + T.source + esc(n.source) + "</span>" : "") + "</span></span></a></article>";
export const row = (n, lang, T) => '<li><a href="' + newsUrl(lang, n.slug) + '">' + cover({ ...n, cover_alt: "" }, ' loading="lazy" width="96" height="64"') + "<span><b>" + esc(n.title) + "</b>" + whenShort(n, T) + "</span></a></li>";
export const grid = (list, lang, T) => '<div class="nw-grid">' + posts(list).map((n) => card(n, lang, T)).join("") + "</div>";
export const rows = (list, lang, T) => "<ul>" + posts(list).map((n) => row(n, lang, T)).join("") + "</ul>";
/** Kafelki pod trzema najnowszymi (właściciel, 29.12.2026, 9:15): dział albo dyscyplina, w każdym do 3 najnowszych, jeden w wierszu. Ta sama kolejność co w src/platform-v3.js (NEWS_BOX). */
export const BOXES = ["injury", "transfer", "coach", "odds", "general", "football", "tennis", "basketball", "hockey", "f1", "nfl", "esport"];
export const boxes = (all, lang, T) => '<div class="nw-boxes">' + BOXES.map((k) => { const l = posts(all[k]).slice(0, 3); return '<section class="db-tile nw-box"><header><h2>' + esc(T.topic[k] || T.cat[k]) + '</h2></header><div class="db-rows">' + (l.length ? l.map((n) => card(n, lang, T)).join("") : '<div class="db-none"><p>' + T.empty + "</p></div>") + "</div></section>"; }).join("") + "</div>";
/** Duży najnowszy news (1/2), obok dwa mniejsze (1/2), niżej kafelki działów. Bez kafelków (strona „nie ma takiego newsa”): reszta w siatce. */
export const layout = (list, lang, T, box = null) => { const l = posts(list), top = l.slice(0, 3), rest = l.slice(3);
  return (top.length ? '<div class="nw-top">' + card(top[0], lang, T, true) + (top.length > 1 ? '<div class="nw-two">' + top.slice(1).map((n) => card(n, lang, T, false, true)).join("") + "</div>" : "") + "</div>" : "") + (box ? boxes(box, lang, T) : rest.length ? grid(rest, lang, T) : ""); };
/** Filtry nad newsami. `on`: końcówka adresu albo "" dla wszystkich. Przeglądarka filtruje na miejscu, linki są dla wyszukiwarek i bez skryptów. */
const X = "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z";
/** Udostępnianie (właściciel, 27.12.2026): X i kopiuj link. Zwykłe linki, bez skryptów i śledzenia portali. */
export function share(url, title, T) {
  const u = encodeURIComponent(url), link = (name, href, d) => '<a href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="' + T.share + ": " + name + '" title="' + name + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + d + '"/></svg></a>';
  return '<div class="post-share">' + link("X", "https://x.com/intent/post?url=" + u + "&text=" + encodeURIComponent(title), X)
    + '<button type="button" data-copy="' + esc(url) + '" data-done="' + T.copied + '" aria-label="' + T.copy + '" title="' + T.copy + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9.500 14.500l5-5M11 6.500l1.300-1.300a4.200 4.200 0 0 1 6 6L17 12.500M13 17.500l-1.300 1.300a4.200 4.200 0 0 1-6-6L7 11.500"/></svg></button><span class="post-copied" role="status"></span></div>';
}
