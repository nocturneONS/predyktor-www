// /sitemap.xml: strona główna, strategie i kalkulatory (27.12.2026), newsy we wszystkich gotowych językach i strony informacyjne (25–26.12.2026).
import { isClosed } from "./_start.js";
import { API, SITE, esc, newsUrl } from "./_post.js";
import { LANGS, htmlLang } from "./_lang.js";
import { hreflang, learnData, learnUrl } from "./_learn.js";
export async function onRequestGet({ env, request }) {
  let posts = [];
  if (!isClosed(env)) try { const r = await fetch(API + "/news/slugs", { cf: { cacheTtl: 300 } }); if (r.ok) posts = (await r.json()).posts || []; } catch {}
  const each = (langs, slug, lastmod) => { const alt = langs.map((l) => '<xhtml:link rel="alternate" hreflang="' + htmlLang(l) + '" href="' + esc(SITE + newsUrl(l, slug)) + '"/>').join("") + '<xhtml:link rel="alternate" hreflang="x-default" href="' + esc(SITE + "/news" + (slug ? "/" + slug : "")) + '"/>'; return langs.map((l) => ({ loc: SITE + newsUrl(l, slug), lastmod, alt })); };
  const last = posts[0]?.published_at, urls = [{ loc: SITE + "/" }];
  if (!isClosed(env)) urls.push(...each(LANGS, "", last), ...posts.flatMap((p) => each(LANGS.filter((l) => (p.langs || ["pl"]).includes(l)), p.slug, p.updated_at || p.published_at)), ...["sources", "terms", "privacy"].map((p) => ({ loc: SITE + "/" + p + "/" })));
  if (!isClosed(env)) try { for (const [section, pages] of Object.entries(await learnData(env, request, "pl"))) for (const id of Object.keys(pages)) urls.push(...LANGS.map((l) => ({ loc: SITE + learnUrl(l, section, id), alt: hreflang(section, id, "link", "xhtml:") }))); } catch { /* bez tych adresów mapa nadal ma newsy */ }
  const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'
    + urls.map((u) => "<url><loc>" + esc(u.loc) + "</loc>" + (u.lastmod ? "<lastmod>" + esc(new Date(u.lastmod).toISOString()) + "</lastmod>" : "") + (u.alt || "") + "</url>").join("") + "</urlset>";
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } });
}
