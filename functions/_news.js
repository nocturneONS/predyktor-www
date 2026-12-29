// Strony newsów renderowane na serwerze (etap 3, 26.12.2026). Każdy język ma własny adres: owltips.app/<język>/news/…, także polski.
import { API, SITE, esc, layout, newsUrl, pager } from "./_post.js";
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
export const alternates = (langs, path) => langs.map((l) => '<link rel="alternate" hreflang="' + htmlLang(l) + '" href="' + SITE + newsUrl(l, path) + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + SITE + (path ? "/news/" + path : "/") + '">';
export const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + "</script>";
export const crumbs = (list) => ld({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
/** Powłoka platformy w danym języku z treścią strony. `view`: gotowy HTML do #post-view; `home`: HTML do listy na stronie Wiadomości. */
export async function page({ env, request, lang, status = 200, title, desc = "", head = [], index = true, view = null, section = null, home = null, heading = null, boot = null, cache = "private, max-age=60" }) {
  const T = TEXT[lang]; let html = await (await env.ASSETS.fetch(new URL(pagePath(lang, "/"), request.url))).text();
  const top = ['<link rel="alternate" type="application/rss+xml" title="Owltips: ' + esc(T.news) + '" href="' + SITE + newsUrl(lang, "rss.xml") + '">', ...head, boot ? "<script>" + boot + "</script>" : ""].filter(Boolean).join("\n");
  html = html.replace(/<!--home-meta-->[\s\S]*?<!--\/home-meta-->\n?/, "").replace("<head>", '<head>\n<base href="/">').replace(/<title>[^<]*<\/title>/, () => "<title>" + esc(title) + "</title>")
    .replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(desc) + '">').replace("</head>", () => top + "\n</head>");
  if (!index) html = html.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow">');
  if (view !== null) html = html.replace(/<section id="home-view"/, '<section id="home-view" hidden').replace(/<section id="post-view" hidden([^>]*)><\/section>/, (_, a) => '<section id="post-view"' + a + ">" + view + "</section>");
  if (section) html = html.replace(/<section id="home-view"/, '<section id="home-view" hidden').replace(new RegExp('<section id="' + section[0] + '-view" hidden([^>]*)></section>'), (_, a) => '<section id="' + section[0] + '-view"' + a + ">" + section[1] + "</section>");
  if (heading) html = html.replace(/(<section id="home-view"[^>]*>\s*<h1 class="sr-only">)[^<]*/, (_, a) => a + esc(heading));
  if (home !== null) html = html.replace(/<!--news-->[\s\S]*?<!--\/news-->/, () => home);
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "content-language": htmlLang(lang), "cache-control": cache } });
}
export const pageNo = (request) => Math.min(500, Math.max(1, Math.trunc(Number(new URL(request.url).searchParams.get("page"))) || 1));
/** Nagłówek listy newsów. */
export function list(lang, T, n) {
  const q = n > 1 ? "?page=" + n : "", self = SITE + newsUrl(lang) + q;
  return { desc: T.descAll, head: ['<link rel="canonical" href="' + self + '">', alternates(LANGS, "").replace(/(\/news[^"]*)"/g, "$1" + q + '"'), '<meta property="og:type" content="website"><meta property="og:site_name" content="Owltips"><meta property="og:title" content="' + esc(T.news) + ' | Owltips"><meta property="og:url" content="' + self + '">', crumbs([[T.news, SITE + newsUrl(lang)]])] };
}
export const redirect = (to, status = 302) => new Response(null, { status, headers: { location: to, "cache-control": "no-store" } });
/** Adres bez języka (/news, /news/…): przenosi do wersji wybranej ręcznie albo według kraju. */
export { pickLang } from "./_lang.js";
/** Lista wszystkich newsów. Filtrów i stron kategorii nie ma (właściciel, 27.12.2026, 18:29). */
export async function newsList({ params, env, request, next }) {
  const lang = String(params.lang || ""); if (!isLang(lang)) return next();
  const T = text(lang), n = pageNo(request), d = (await ask(request, withLang("/news/home?page=" + n, lang))).data, items = (d?.items || []).filter((i) => i.kind === "post"); if (n > 1 && !items.length) return redirect(newsUrl(lang));
  return page({ env, request, lang, title: "Owltips", ...list(lang, T, n), heading: T.news,
    home: d ? (items.length ? layout(items, lang, T, n, d.boxes) : '<div class="placeholder">' + T.none + "</div>") + pager(n, d.pages, newsUrl(lang), T) : null, boot: "window.__OWLTIPS_NEWS__=" + JSON.stringify({ page: n, path: "/news" }) + ";" });
}
