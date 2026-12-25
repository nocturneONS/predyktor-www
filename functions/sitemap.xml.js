// /sitemap.xml — strona główna, wpisy i strony informacyjne (25.12.2026).
import { isClosed } from "./_start.js";
import { API, SITE, esc } from "./_post.js";
export async function onRequestGet({ env }) {
  let posts = [];
  if (!isClosed(env)) try { const r = await fetch(API + "/news/slugs", { cf: { cacheTtl: 300 } }); if (r.ok) posts = (await r.json()).posts || []; } catch {}
  const urls = isClosed(env) ? [{ loc: SITE + "/" }] : [{ loc: SITE + "/" }, ...posts.map((p) => ({ loc: SITE + "/news/" + p.slug, lastmod: p.updated_at || p.published_at })), ...["sources", "terms", "privacy"].map((p) => ({ loc: SITE + "/" + p + "/" }))];
  const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    + urls.map((u) => "<url><loc>" + esc(u.loc) + "</loc>" + (u.lastmod ? "<lastmod>" + esc(new Date(u.lastmod).toISOString()) + "</lastmod>" : "") + "</url>").join("") + "</urlset>";
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } });
}
