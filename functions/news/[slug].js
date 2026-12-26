// /news/<slug> — strona wpisu renderowana na serwerze (SEO), w powłoce platformy: lewe menu zostaje.
import { API, SITE, esc, md, coverUrl, photoCredit, plDate, CATEGORIES, card, row, share } from "../_post.js";
import { pagePath, pickLang } from "../_lang.js";
import { gateHeaders } from "../_start.js";
import { TEXT } from "../_text.js";
const HOME_META = /<!--home-meta-->[\s\S]*?<!--\/home-meta-->\n?/;

export async function onRequestGet({ params, env, request }) {
  // Tłumaczenie robi serwer przy publikacji; gdy go nie ma, treść zostaje polska, a otoczenie jest w języku użytkownika.
  const slug = String(params.slug || ""), lang = pickLang(request), T = { path: "Ścieżka", updated: "aktualizacja", min: "{n} min czytania", share: "Udostępnij", copy: "Kopiuj link", latest: "Najnowsze", related: "Zobacz też", match: "Mamy typ na ten mecz", ...TEXT[lang] }, shellUrl = new URL(pagePath(lang, "/"), request.url), vary = { "cache-control": "private, max-age=60", vary: "Cookie, Accept-Language" };
  const notFound = async () => {
    const shell = await (await env.ASSETS.fetch(shellUrl)).text();
    return new Response(shell.replace(HOME_META, "").replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex">').replace("<head>", '<head>\n<base href="/">'), { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
  };
  if (!/^[a-z0-9-]{3,90}$/.test(slug)) return notFound();
  let post = null, related = [], latest = [];
  try {
    const r = await fetch(API + "/news/post?slug=" + slug + (lang === "pl" ? "" : "&lang=" + lang), { headers: gateHeaders(request), cf: { cacheTtl: 60 } });
    if (r.ok) ({ post, related = [], latest = [] } = await r.json());
  } catch { post = null; }
  if (!post) return notFound();
  const url = SITE + "/news/" + post.slug;
  const title = post.seo_title || post.title;
  const desc = post.meta_description || post.lead || "";
  const img = coverUrl(post.cover_key);
  const published = post.publish_at || post.published_at;
  const textLocale = post.lang ? T.locale : "pl-PL";
  const ld = {
    "@context": "https://schema.org", "@type": "NewsArticle", headline: post.title.slice(0, 110), description: desc,
    datePublished: published, dateModified: post.updated_at || published, mainEntityOfPage: url, inLanguage: textLocale,
    image: img ? [img] : undefined, author: { "@type": "Organization", name: "Owltips", url: SITE },
    publisher: { "@type": "Organization", name: "Owltips", url: SITE }, keywords: (post.tags || []).join(", ") || undefined,
    isBasedOn: (post.source_items || []).map((s) => s.url).filter(Boolean),
  };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Owltips", item: SITE + "/" },
    { "@type": "ListItem", position: 2, name: T.news, item: SITE + "/" },
    { "@type": "ListItem", position: 3, name: post.title, item: url } ] };
  const head = [
    '<base href="/">',
    '<link rel="canonical" href="' + esc(url) + '">',
    '<meta property="og:type" content="article"><meta property="og:site_name" content="Owltips"><meta property="og:locale" content="' + textLocale.replace("-", "_") + '">',
    '<meta property="og:title" content="' + esc(post.title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + esc(url) + '">',
    img ? '<meta property="og:image" content="' + esc(img) + '"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="' + esc(post.cover_alt || post.title) + '">' : "",
    '<meta name="twitter:card" content="' + (img ? "summary_large_image" : "summary") + '">',
    published ? '<meta property="article:published_time" content="' + esc(published) + '"><meta property="article:modified_time" content="' + esc(post.updated_at || published) + '">' : "",
    '<link rel="alternate" type="application/rss+xml" title="' + "Owltips — " + T.news.toLowerCase() + '" href="' + SITE + '/news/rss.xml">',
    '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "</script>",
    '<script type="application/ld+json">' + JSON.stringify(crumbs).replace(/</g, "\\u003c") + "</script>",
    '<script>window.__OWLTIPS_POST__=' + JSON.stringify(post).replace(/</g, "\\u003c") + ";</script>",
  ].join("\n");
  const day = (v) => plDate(v, T.locale), edited = Date.parse(post.updated_at) - Date.parse(published) > 36e5, cat = CATEGORIES[post.category] && (T.cat?.[post.category] || CATEGORIES[post.category]);
  const article = '<div class="post-page"><article class="post-article"' + (lang !== "pl" && !post.lang ? ' lang="pl"' : "") + ">"
    + '<nav class="post-crumbs" aria-label="' + T.path + '"><a href="/">' + T.news + "</a>" + (cat ? '<a href="/news/' + post.category + '">' + esc(cat) + "</a>" : "") + "</nav>"
    + "<h1>" + esc(post.title) + "</h1>" + (post.lead ? '<p class="post-lead">' + esc(post.lead) + "</p>" : "")
    + '<div class="post-bar"><p class="post-meta"><time datetime="' + esc(published) + '">' + esc(day(published)) + "</time>" + (edited ? "<span>" + T.updated + ' <time datetime="' + esc(post.updated_at) + '">' + esc(day(post.updated_at)) + "</time></span>" : "") + (post.read_min ? "<span>" + T.min.replace("{n}", post.read_min) + "</span>" : "") + "</p>" + share(url, post.title, T) + "</div>"
    + (img ? '<img class="post-cover" src="' + esc(img) + '" width="1200" height="630" fetchpriority="high" alt="' + esc(post.cover_alt || "") + '">' + photoCredit(post.cover_credit, T) : "")
    + '<div class="post-body">' + md(post.body_md) + "</div>"
    + (post.match_label ? '<a class="post-match" href="/#tips"><span>' + T.match + "</span><b>" + esc(post.match_label) + "</b></a>" : "")
    + ((post.source_items || []).length ? '<p class="post-source">' + T.source + post.source_items.map((s) => '<a href="' + esc(s.url) + '" rel="nofollow noopener" target="_blank">' + esc(s.source) + "</a>").join(", ") + "</p>" : "")
    + ((post.tags || []).length ? '<p class="post-tags">' + post.tags.map((t) => "<span>" + esc(t) + "</span>").join("") + "</p>" : "")
    + "</article>" + (latest.length ? '<aside class="post-side" aria-labelledby="post-latest"><h2 id="post-latest">' + T.latest + "</h2><ul>" + latest.map((n) => row(n, T)).join("") + "</ul></aside>" : "") + "</div>"
    + (related.length ? '<section class="post-more" aria-labelledby="post-more"><h2 class="nw-h" id="post-more">' + T.related + '</h2><div class="nw-grid">' + related.map((n) => card(n, T)).join("") + "</div></section>" : "");
  let html = await (await env.ASSETS.fetch(shellUrl)).text();
  html = html.replace(HOME_META, "").replace("<head>", "<head>\n" + '<base href="/">')
    .replace(/<title>[^<]*<\/title>/, () => "<title>" + esc(title) + "</title>")
    .replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(desc) + '">')
    .replace("</head>", () => head.replace('<base href="/">\n', "") + "\n</head>")
    .replace('<section id="post-view" hidden aria-label="' + T.post + '"></section>', () => '<section id="post-view" aria-label="' + T.post + '">' + article + "</section>");
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", ...vary } });
}
