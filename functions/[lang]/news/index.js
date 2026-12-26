// /<język>/news i ?page=N: wszystkie newsy. Pierwszą stronę przeglądarka odświeża tym samym układem (src/platform-v3.js, newsHtml).
import { catBar, layout, newsUrl, pager } from "../../_post.js";
import { ask, isLang, list, page, pageNo, redirect, text, withLang } from "../../_news.js";
export async function onRequestGet({ params, env, request, next }) {
  const lang = String(params.lang || ""); if (!isLang(lang)) return next();
  const T = text(lang), n = pageNo(request), meta = list(lang, T, n), d = (await ask(request, withLang("/news/list?page=" + n, lang))).data, items = (d?.items || []).filter((i) => i.kind === "post");
  if (n === 1) return page({ env, request, lang, title: "Owltips", ...meta, home: items.length ? layout(items, lang, T) + pager(1, d.pages, newsUrl(lang), T) : null });
  if (!items.length) return redirect(newsUrl(lang));
  return page({ env, request, lang, title: "Owltips", ...meta, boot: 'window.__OWLTIPS_PAGE__={path:"/news"};', view: catBar(lang, T, "") + '<h1 class="sr-only">' + T.news + "</h1>" + layout(items, lang, T, n) + pager(n, d.pages, newsUrl(lang), T) });
}
