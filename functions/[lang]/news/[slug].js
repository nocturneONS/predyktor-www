// /<język>/news/<adres>: artykuł, kategoria (tennis, football…) albo dział (general, injuries, transfers).
import { CATEGORIES, SITE, TOPICS, card, catBar, coverUrl, esc, grid, md, newsUrl, photoCredit, plDate, rows, share } from "../../_post.js";
import { alternates, ask, crumbs, isLang, ld, page, redirect, text, withLang } from "../../_news.js";
import { LANGS } from "../../_lang.js";

export async function onRequestGet({ params, env, request, next }) {
  const lang = String(params.lang || ""), slug = String(params.slug || ""); if (!isLang(lang)) return next();
  if (CATEGORIES.includes(slug) || Object.hasOwn(TOPICS, slug)) return section(env, request, lang, slug);
  return article(env, request, lang, slug);
}

/** Lista z podziałem na strony, z prawdziwymi linkami dla wyszukiwarek. */
async function section(env, request, lang, key) {
  const T = text(lang), topic = TOPICS[key], n = Math.min(500, Math.max(1, Math.trunc(Number(new URL(request.url).searchParams.get("page"))) || 1));
  const r = await ask(request, withLang("/news/list?" + (topic ? "topic=" + topic : "category=" + key) + "&page=" + n, lang)); if (!r.data) return missing(env, request, lang, 503);
  const list = (r.data.items || []).filter((i) => i.kind === "post"), name = topic ? T.topic[topic] : T.cat[key], path = key + (n > 1 ? "?page=" + n : "");
  if (!list.length && n > 1) return redirect(newsUrl(lang, key));
  const link = (to, label, rel) => '<a class="nw-older" rel="' + rel + '" href="' + newsUrl(lang, key) + (to > 1 ? "?page=" + to : "") + '">' + label + "</a>";
  const view = catBar(lang, T, topic ? null : key) + '<div class="nw-list"><h1 class="nw-title">' + esc(name) + "</h1>" + (list.length ? grid(list, lang, T) : '<div class="placeholder">' + T.none + "</div>")
    + (n > 1 || r.data.more ? '<nav class="nw-pages" aria-label="' + T.pages + '">' + (n > 1 ? link(n - 1, T.newer, "prev") : "") + (r.data.more ? link(n + 1, T.older, "next") : "") + "</nav>" : "") + "</div>";
  return page({ env, request, lang, title: name + (n > 1 ? " (" + n + ")" : "") + " | Owltips", desc: T.desc.replace("{n}", name), index: list.length > 0, view, boot: "window.__OWLTIPS_PAGE__=" + JSON.stringify({ path: "/news/" + key }) + ";",
    head: ['<link rel="canonical" href="' + SITE + newsUrl(lang, path) + '">', list.length ? alternates(LANGS, path) : "", '<meta property="og:type" content="website"><meta property="og:site_name" content="Owltips"><meta property="og:title" content="' + esc(name) + ' | Owltips"><meta property="og:url" content="' + SITE + newsUrl(lang, path) + '">',
      crumbs([[T.news, SITE + newsUrl(lang)], [name, SITE + newsUrl(lang, key)]])] });
}

/** Nie ma takiego newsa: mówimy to wprost i podajemy najnowsze. Awaria serwera to 503, żeby wyszukiwarka nie skasowała adresu. */
async function missing(env, request, lang, status) {
  const T = text(lang), r = await ask(request, withLang("/news/list?page=1", lang)), last = (r.data?.items || []).filter((i) => i.kind === "post").slice(0, 4), down = status === 503;
  const view = '<div class="nw-none"><h1 class="nw-title">' + (down ? T.down : T.missing) + "</h1><p>" + (down ? T.downText : T.missingText) + '</p><a class="nw-older" href="' + newsUrl(lang) + '">' + T.back + "</a></div>"
    + (last.length ? '<section class="post-more"><h2 class="nw-h">' + T.latest + '</h2><div class="nw-grid">' + last.map((n) => card(n, lang, T)).join("") + "</div></section>" : "");
  const res = await page({ env, request, lang, status, title: "Owltips", desc: "", index: false, view, boot: "window.__OWLTIPS_PAGE__={};", cache: "no-store" }); if (down) res.headers.set("retry-after", "120"); return res;
}

async function article(env, request, lang, slug) {
  if (!/^[a-z0-9-]{3,90}$/.test(slug)) return missing(env, request, lang, 404);
  const T = text(lang), r = await ask(request, withLang("/news/post?slug=" + slug, lang)), post = r.data?.post; if (!post) return missing(env, request, lang, r.down ? 503 : 404);
  // Brak tłumaczenia: treść jest po polsku, więc dla wyszukiwarki właściwy adres to polski.
  const done = lang === "pl" || !!post.lang, own = done ? lang : "pl", langs = LANGS.filter((l) => (r.data.langs || ["pl"]).includes(l) || (l === lang && done)), url = SITE + newsUrl(lang, slug), canonical = SITE + newsUrl(own, slug);
  const title = post.seo_title || post.title, desc = post.meta_description || post.lead || "", img = coverUrl(post.cover_key), published = post.publish_at || post.published_at, locale = done ? T.locale : "pl-PL";
  const edited = Date.parse(post.updated_at) - Date.parse(published) > 36e5, day = (v) => '<time datetime="' + esc(v) + '">' + esc(plDate(v, T.locale)) + "</time>", cat = T.cat[post.category];
  const head = ['<link rel="canonical" href="' + esc(canonical) + '">', alternates(langs, slug),
    '<meta property="og:type" content="article"><meta property="og:site_name" content="Owltips"><meta property="og:locale" content="' + locale.replace("-", "_") + '"><meta property="og:title" content="' + esc(post.title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + esc(canonical) + '">',
    img ? '<meta property="og:image" content="' + esc(img) + '"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="' + esc(post.cover_alt || post.title) + '">' : "",
    '<meta name="twitter:card" content="' + (img ? "summary_large_image" : "summary") + '">', '<meta property="article:published_time" content="' + esc(published) + '"><meta property="article:modified_time" content="' + esc(edited ? post.updated_at : published) + '">' + (cat ? '<meta property="article:section" content="' + esc(cat) + '">' : ""),
    ld({ "@context": "https://schema.org", "@type": "NewsArticle", headline: post.title.slice(0, 110), description: desc, datePublished: published, dateModified: edited ? post.updated_at : published, mainEntityOfPage: canonical, inLanguage: locale, articleSection: cat || undefined,
      image: img ? [img] : undefined, author: { "@type": "Organization", name: "Owltips", url: SITE }, publisher: { "@type": "Organization", name: "Owltips", url: SITE }, keywords: (post.tags || []).join(", ") || undefined, isBasedOn: (post.source_items || []).map((s) => s.url).filter(Boolean) }),
    crumbs([[T.news, SITE + newsUrl(own)], ...(cat ? [[cat, SITE + newsUrl(own, post.category)]] : []), [post.title, canonical]])];
  const view = '<div class="post-page"><article class="post-article"' + (done ? "" : ' lang="pl"') + ">"
    + '<nav class="post-crumbs" aria-label="' + T.path + '"><a href="' + newsUrl(lang) + '">' + T.news + "</a>" + (cat ? '<a href="' + newsUrl(lang, post.category) + '">' + esc(cat) + "</a>" : "") + "</nav>"
    + "<h1>" + esc(post.title) + "</h1>" + (post.lead ? '<p class="post-lead">' + esc(post.lead) + "</p>" : "")
    + '<div class="post-bar"><p class="post-meta"><span>' + day(published) + "</span>" + (edited ? "<span>" + T.updated + " " + day(post.updated_at) + "</span>" : "") + (post.read_min ? "<span>" + T.min.replace("{n}", Number(post.read_min)) + "</span>" : "") + "</p>" + share(url, post.title, T) + "</div>"
    + (img ? '<img class="post-cover" src="' + esc(img) + '" width="1200" height="630" fetchpriority="high" alt="' + esc(post.cover_alt || "") + '">' + photoCredit(post.cover_credit, T) : "")
    + '<div class="post-body">' + md(post.body_md).replace(/href="(?:https:\/\/owltips\.app)?\/news\//g, 'href="' + newsUrl(lang) + '/') + '</div><div id="post-tips" class="post-tips" hidden></div>'
    + ((post.source_items || []).length ? '<p class="post-source">' + T.source + post.source_items.map((s) => '<a href="' + esc(s.url) + '" rel="nofollow noopener" target="_blank">' + esc(s.source) + "</a>").join(", ") + "</p>" : "")
    + ((post.tags || []).length ? '<p class="post-tags">' + post.tags.map((t) => "<span>" + esc(t) + "</span>").join("") + "</p>" : "") + "</article>"
    + ((r.data.latest || []).length ? '<aside class="post-side" aria-labelledby="post-latest"><h2 id="post-latest">' + T.latest + "</h2>" + rows(r.data.latest, lang, T) + "</aside>" : "") + "</div>"
    + ((r.data.related || []).length ? '<section class="post-more" aria-labelledby="post-more"><h2 class="nw-h" id="post-more">' + T.related + "</h2>" + grid(r.data.related, lang, T) + "</section>" : "");
  return page({ env, request, lang, title, desc, head, view, boot: "window.__OWLTIPS_PAGE__=window.__OWLTIPS_POST__=" + JSON.stringify({ slug: post.slug }).replace(/</g, "\\u003c") + ";" });
}
