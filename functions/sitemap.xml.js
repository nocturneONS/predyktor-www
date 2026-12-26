// /sitemap.xml: strona główna, newsy we wszystkich gotowych językach, kategorie, działy i strony informacyjne (25–26.12.2026).
import { isClosed } from "./_start.js";
import { API, CATEGORIES, SITE, TOPICS, esc, newsUrl } from "./_post.js";
import { LANGS } from "./_lang.js";
export async function onRequestGet({ env }) {
  let posts = [];
  if (!isClosed(env)) try { const r = await fetch(API + "/news/slugs", { cf: { cacheTtl: 300 } }); if (r.ok) posts = (await r.json()).posts || []; } catch {}
  const each = (langs, slug, lastmod) => { const alt = langs.map((l) => '<xhtml:link rel="alternate" hreflang="' + l + '" href="' + esc(SITE + newsUrl(l, slug)) + '"/>').join("") + '<xhtml:link rel="alternate" hreflang="x-default" href="' + esc(SITE + "/news" + (slug ? "/" + slug : "")) + '"/>'; return langs.map((l) => ({ loc: SITE + newsUrl(l, slug), lastmod, alt })); };
  const last = posts[0]?.published_at, urls = [{ loc: SITE + "/" }];
  if (!isClosed(env)) urls.push(...each(LANGS, "", last), ...posts.flatMap((p) => each(LANGS.filter((l) => (p.langs || ["pl"]).includes(l)), p.slug, p.updated_at || p.published_at)), ...["sources", "terms", "privacy"].map((p) => ({ loc: SITE + "/" + p + "/" })));
  // Kategorie i działy znajduje się po linkach; pustych nie zgłaszamy.
  if (posts.length) for (const c of CATEGORIES) if (posts.some((p) => p.category === c)) urls.push(...each(LANGS, c)); 
  if (posts.length) for (const [k, t] of Object.entries(TOPICS)) if (posts.some((p) => p.topic === t)) urls.push(...each(LANGS, k));
  const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'
    + urls.map((u) => "<url><loc>" + esc(u.loc) + "</loc>" + (u.lastmod ? "<lastmod>" + esc(new Date(u.lastmod).toISOString()) + "</lastmod>" : "") + (u.alt || "") + "</url>").join("") + "</urlset>";
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } });
}
