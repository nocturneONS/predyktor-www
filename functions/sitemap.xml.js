// /sitemap.xml — strona główna, platforma i wpisy (22.12.2026).
import { API, SITE, esc } from "./_post.js";
export async function onRequestGet() {
  let posts = [];
  try { const r = await fetch(API + "/news?limit=100", { cf: { cacheTtl: 300 } }); if (r.ok) posts = ((await r.json()).items || []).filter((n) => n.kind === "post"); } catch {}
  const urls = [{ loc: SITE + "/" }, { loc: SITE + "/home/" }, ...posts.map((p) => ({ loc: SITE + "/news/" + p.slug, lastmod: p.published_at }))];
  const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    + urls.map((u) => "<url><loc>" + esc(u.loc) + "</loc>" + (u.lastmod ? "<lastmod>" + esc(new Date(u.lastmod).toISOString()) + "</lastmod>" : "") + "</url>").join("") + "</urlset>";
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } });
}
