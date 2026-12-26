// /<język>/news: strona Wiadomości. Serwer wstawia linki do newsów, a przeglądarka rysuje te same działy na nowo. ?page=2 i dalej: zwykła lista.
import { SITE, card, catBar, esc, grid, newsUrl, rows } from "../../_post.js";
import { alternates, ask, crumbs, isLang, page, redirect, text, withLang } from "../../_news.js";
import { LANGS } from "../../_lang.js";
export async function onRequestGet({ params, env, request, next }) {
  const lang = String(params.lang || ""); if (!isLang(lang)) return next();
  const T = text(lang), n = Math.min(500, Math.max(1, Math.trunc(Number(new URL(request.url).searchParams.get("page"))) || 1)), path = n > 1 ? "?page=" + n : "", self = SITE + newsUrl(lang) + path;
  const head = ['<link rel="canonical" href="' + self + '">', alternates(LANGS, "").replaceAll('/news"', "/news" + path + '"'), '<meta property="og:type" content="website"><meta property="og:site_name" content="Owltips"><meta property="og:title" content="' + esc(T.news) + ' | Owltips"><meta property="og:url" content="' + self + '">', crumbs([[T.news, SITE + newsUrl(lang)]])], desc = T.descAll;
  if (n > 1) {
    const r = await ask(request, withLang("/news/list?page=" + n, lang)), list = (r.data?.items || []).filter((i) => i.kind === "post"); if (!list.length) return redirect(newsUrl(lang));
    const link = (to, label, rel) => '<a class="nw-older" rel="' + rel + '" href="' + newsUrl(lang) + (to > 1 ? "?page=" + to : "") + '">' + label + "</a>";
    return page({ env, request, lang, title: T.news + " (" + n + ") | Owltips", desc, head, boot: 'window.__OWLTIPS_PAGE__={path:"/news"};', view: catBar(lang, T, "") + '<div class="nw-list"><h1 class="nw-title">' + T.news + "</h1>" + grid(list, lang, T) + '<nav class="nw-pages" aria-label="' + T.pages + '">' + link(n - 1, T.newer, "prev") + (r.data.more ? link(n + 1, T.older, "next") : "") + "</nav></div>" });
  }
  const d = (await ask(request, withLang("/news/feed?limit=8", lang))).data;
  const col = (key, items) => '<section class="nt-col"><h2><a href="' + newsUrl(lang, { general: "general", injury: "injuries", transfer: "transfers" }[key]) + '">' + T.topic[key] + "</a></h2>" + (items.length ? card(items[0], lang, T, true) + rows(items.slice(1), lang, T) : '<p class="nt-none">' + T.none + "</p>") + "</section>";
  const posts = (l) => (l || []).filter((i) => i.kind === "post"), home = d?.topics ? '<div class="nt">' + ["general", "injury", "transfer"].map((k) => col(k, posts(d.topics[k]))).join("") + "</div>" + (posts(d.latest).length ? '<section><h2 class="nw-h">' + T.more + "</h2>" + grid(d.latest, lang, T) + (d.next ? '<a class="nw-older" href="' + newsUrl(lang) + '?page=2">' + T.older + "</a>" : "") + "</section>" : "") : null;
  return page({ env, request, lang, title: T.news + " | Owltips", desc, head, home });
}
