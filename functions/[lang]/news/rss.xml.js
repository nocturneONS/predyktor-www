// /<język>/news/rss.xml: kanał RSS w jednym języku.
import { SITE, esc, newsUrl } from "../../_post.js";
import { ask, isLang, text, withLang } from "../../_news.js";
export async function onRequestGet({ request, params, next }) {
  const lang = String(params.lang || ""); if (!isLang(lang)) return next();
  const T = text(lang), items = ((await ask(request, withLang("/news/list?page=1", lang), 300)).data?.items || []).filter((n) => n.kind === "post"), at = (n) => SITE + newsUrl(lang, n.slug);
  const body = items.map((n) => "<item><title>" + esc(n.title) + "</title><link>" + esc(at(n)) + '</link><guid isPermaLink="true">' + esc(at(n)) + "</guid>" + (n.published_at ? "<pubDate>" + new Date(n.published_at).toUTCString() + "</pubDate>" : "") + (T.cat[n.category] ? "<category>" + esc(T.cat[n.category]) + "</category>" : "") + "<description>" + esc(n.lead || "") + "</description></item>").join("");
  return new Response('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Owltips: ' + esc(T.news) + "</title><link>" + SITE + newsUrl(lang) + "</link><description>" + esc(T.descAll) + "</description><language>" + T.locale.toLowerCase() + "</language>" + body + "</channel></rss>", { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=300" } });
}
