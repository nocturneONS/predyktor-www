// /news/rss.xml — kanał RSS wpisów Owltips.
import { gateHeaders } from "../_start.js";
import { API, SITE, esc } from "../_post.js";
export async function onRequestGet({ request }) {
  let items = [];
  try { const r = await fetch(API + "/news?limit=50", { headers: gateHeaders(request), cf: { cacheTtl: 300 } }); if (r.ok) items = ((await r.json()).items || []).filter((n) => n.kind === "post"); } catch {}
  const body = items.map((n) => "<item><title>" + esc(n.title) + "</title><link>" + SITE + "/news/" + esc(n.slug) + "</link><guid isPermaLink=\"true\">" + SITE + "/news/" + esc(n.slug) + "</guid>"
    + (n.published_at ? "<pubDate>" + new Date(n.published_at).toUTCString() + "</pubDate>" : "") + "<description>" + esc(n.lead || n.summary || "") + "</description></item>").join("");
  const xml = '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Owltips — newsy</title><link>' + SITE + "/</link><description>Newsy sportowe Owltips</description><language>pl-pl</language>" + body + "</channel></rss>";
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=300" } });
}
