// Strony newsów renderowane na serwerze (etap 3, 26.12.2026). Każdy język ma własny adres: owltips.app/<język>/news/…, także polski.
import { API, SITE, TOPICS, catBar, esc, layout, newsUrl, pager } from "./_post.js";
import { LANGS, htmlLang, pagePath } from "./_lang.js";
import { gateHeaders } from "./_start.js";
import { TEXT } from "./_text.js";
export const isLang = (l) => LANGS.includes(l);
export const text = (lang) => TEXT[lang];
export const withLang = (path, lang) => path + (lang === "pl" ? "" : (path.includes("?") ? "&" : "?") + "lang=" + lang);
/** Odpowiedź serwera albo null. 404 od serwera i awaria to nie to samo: `down` mówi, że nie wiadomo. */
export async function ask(request, path, ttl = 60) {
  try { const r = await fetch(API + path, { headers: gateHeaders(request), cf: { cacheTtl: ttl } }); return r.ok ? { data: await r.json() } : { down: r.status >= 500 }; } catch { return { down: true }; }
}
/** Ta sama strona w innych językach. x-default: adres bez języka, który wybiera język po kraju. */
export const alternates = (langs, path) => langs.map((l) => '<link rel="alternate" hreflang="' + htmlLang(l) + '" href="' + SITE + newsUrl(l, path) + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + SITE + "/news" + (path ? "/" + path : "") + '">';
export const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + "</script>";
export const crumbs = (list) => ld({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
/** Powłoka platformy w danym języku z treścią strony. `view`: gotowy HTML do #post-view; `home`: HTML do listy na stronie Wiadomości. */
export async function page({ env, request, lang, status = 200, title, desc = "", head = [], index = true, view = null, home = null, bar = null, heading = null, boot = null, cache = "private, max-age=60" }) {
  const T = TEXT[lang]; let html = await (await env.ASSETS.fetch(new URL(pagePath(lang, "/"), request.url))).text();
  const top = ['<link rel="alternate" type="application/rss+xml" title="Owltips: ' + esc(T.news) + '" href="' + SITE + newsUrl(lang, "rss.xml") + '">', ...head, boot ? "<script>" + boot + "</script>" : ""].filter(Boolean).join("\n");
  html = html.replace(/<!--home-meta-->[\s\S]*?<!--\/home-meta-->\n?/, "").replace("<head>", '<head>\n<base href="/">').replace(/<title>[^<]*<\/title>/, () => "<title>" + esc(title) + "</title>")
    .replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(desc) + '">').replace("</head>", () => top + "\n</head>");
  if (!index) html = html.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow">');
  if (view !== null) html = html.replace(/<section id="home-view"/, '<section id="home-view" hidden').replace(/<section id="post-view" hidden([^>]*)><\/section>/, (_, a) => '<section id="post-view"' + a + ">" + view + "</section>");
  if (bar) html = html.replace(/<nav class="nw-cats"[\s\S]*?<\/nav>/, () => bar);
  if (heading) html = html.replace(/(<section id="home-view"[^>]*>\s*<h1 class="sr-only">)[^<]*/, (_, a) => a + esc(heading));
  if (home !== null) html = html.replace(/<!--news-->[\s\S]*?<!--\/news-->/, () => home);
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "content-language": htmlLang(lang), "cache-control": cache } });
}
export const pageNo = (request) => Math.min(500, Math.max(1, Math.trunc(Number(new URL(request.url).searchParams.get("page"))) || 1));
/** Nagłówek listy newsów: cała lista albo jedna kategoria (`key`: końcówka adresu, `name`: jej nazwa). */
export function list(lang, T, n, key = "", name = "", full = true) {
  const q = n > 1 ? "?page=" + n : "", self = SITE + newsUrl(lang, key) + q, title = name || T.news;
  return { desc: name ? T.desc.replace("{n}", name) : T.descAll, head: ['<link rel="canonical" href="' + self + '">', full ? alternates(LANGS, key).replace(/(\/news[^"]*)"/g, "$1" + q + '"') : "", '<meta property="og:type" content="website"><meta property="og:site_name" content="Owltips"><meta property="og:title" content="' + esc(title) + ' | Owltips"><meta property="og:url" content="' + self + '">',
    crumbs([[T.news, SITE + newsUrl(lang)], ...(name ? [[name, SITE + newsUrl(lang, key)]] : [])])] };
}
export const redirect = (to, status = 302) => new Response(null, { status, headers: { location: to, "cache-control": "no-store" } });
/** Adres bez języka (/news, /news/…): przenosi do wersji wybranej ręcznie albo według kraju. */
export { pickLang } from "./_lang.js";
/** Lista newsów, cała albo z jednej kategorii (`key`). Zwraca null, gdy kategorii nie da się wczytać. */
export async function newsList({ params, env, request, next, key = "" }) {
  const lang = String(params.lang || ""); if (!isLang(lang)) return next();
  const T = text(lang), n = pageNo(request), topic = TOPICS[key] || "", name = topic && T.topic[topic], d = (await ask(request, withLang("/news/list?" + (topic ? "topic=" + topic + "&" : "") + "page=" + n, lang))).data;
  const items = (d?.items || []).filter((i) => i.kind === "post"); if (key && !d) return null; if (n > 1 && !items.length) return redirect(newsUrl(lang, key));
  return page({ env, request, lang, title: "Owltips", ...list(lang, T, n, key, name, !key || items.length > 0), index: !key || items.length > 0, bar: catBar(lang, T, key), heading: name || T.news,
    home: d ? (items.length ? layout(items, lang, T, n) : '<div class="placeholder">' + T.none + "</div>") + pager(n, d.pages, newsUrl(lang, key), T) : null, boot: "window.__OWLTIPS_NEWS__=" + JSON.stringify({ topic, page: n, path: "/news" + (key && "/" + key) }) + ";" });
}
