// /news/<slug> — strona wpisu renderowana na serwerze (SEO), w powłoce platformy: lewe menu zostaje.
import { API, SITE, esc, md, coverUrl, photoCredit, plDate } from "../_post.js";
import { pagePath, pickLang } from "../_lang.js";
import { gateHeaders } from "../_start.js";
import { TEXT } from "../_text.js";
const HOME_META = /<!--home-meta-->[\s\S]*?<!--\/home-meta-->\n?/;

export async function onRequestGet({ params, env, request }) {
  // Tłumaczenie robi serwer przy publikacji; gdy go nie ma, treść zostaje polska, a otoczenie jest w języku użytkownika.
  const slug = String(params.slug || ""), lang = pickLang(request), T = TEXT[lang], shellUrl = new URL(pagePath(lang, "/"), request.url), vary = { "cache-control": "private, max-age=60", vary: "Cookie, Accept-Language" };
  const notFound = async () => {
    const shell = await (await env.ASSETS.fetch(shellUrl)).text();
    return new Response(shell.replace(HOME_META, "").replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex">').replace("<head>", '<head>\n<base href="/">'), { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
  };
  if (!/^[a-z0-9-]{3,90}$/.test(slug)) return notFound();
  let post = null;
  try {
    const r = await fetch(API + "/news/post?slug=" + slug + (lang === "pl" ? "" : "&lang=" + lang), { headers: gateHeaders(request), cf: { cacheTtl: 60 } });
    if (r.ok) post = (await r.json()).post;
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
  const article = '<article class="post-article"' + (lang !== "pl" && !post.lang ? ' lang="pl"' : "") + ">"
    + '<nav class="post-crumbs" aria-label="' + T.news + '"><a href="/">' + T.news + '</a></nav>'
    + "<h1>" + esc(post.title) + "</h1>"
    + '<p class="post-meta">' + esc(plDate(published, T.locale)) + (post.match_label ? " · " + esc(post.match_label) : "") + "</p>"
    + (img ? '<img class="post-cover" src="' + esc(img) + '" width="1200" height="630" alt="' + esc(post.cover_alt || "") + '">' + photoCredit(post.cover_credit, T) : "")
    + (post.lead ? '<p class="post-lead">' + esc(post.lead) + "</p>" : "")
    + '<div class="post-body">' + md(post.body_md) + "</div>"
    + ((post.source_items || []).length ? '<p class="post-source">' + T.source + post.source_items.map((s) => '<a href="' + esc(s.url) + '" rel="nofollow noopener" target="_blank">' + esc(s.source) + "</a>").join(", ") + "</p>" : "")
    + ((post.tags || []).length ? '<p class="post-tags">' + post.tags.map((t) => "<span>" + esc(t) + "</span>").join("") + "</p>" : "")
    + "</article>";
  let html = await (await env.ASSETS.fetch(shellUrl)).text();
  html = html.replace(HOME_META, "").replace("<head>", "<head>\n" + '<base href="/">')
    .replace(/<title>[^<]*<\/title>/, () => "<title>" + esc(title) + "</title>")
    .replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(desc) + '">')
    .replace("</head>", () => head.replace('<base href="/">\n', "") + "\n</head>")
    .replace('<section id="post-view" hidden aria-label="' + T.post + '"></section>', () => '<section id="post-view" aria-label="' + T.post + '">' + article + "</section>");
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", ...vary } });
}
