// Strategie i kalkulatory pod własnym adresem w każdym języku: owltips.app/<język>/strategies/<nazwa>, /<język>/calculators/<nazwa> (właściciel, 27.12.2026, 22:29).
// Treść jest gotowa w learn/<język>.json (tools/build-i18n.mjs); tutaj trafia w powłokę platformy razem z tytułem i opisem dla wyszukiwarki.
import { SITE, esc } from "./_post.js";
import { crumbs, isLang, page, redirect } from "./_news.js";
import { LANGS, htmlLang, pickLang } from "./_lang.js";
const url = (lang, section, id) => (lang ? "/" + lang : "") + "/" + section + (id ? "/" + id : "");
export const hreflang = (section, id, tag = "link", ns = "") => [...LANGS.map((l) => [htmlLang(l), url(l, section, id)]), ["x-default", url("", section, id)]].map(([l, u]) => "<" + ns + tag + ' rel="alternate" hreflang="' + l + '" href="' + SITE + u + '"' + (ns ? "/>" : ">")).join("");
export const learnUrl = url;
export const learnData = async (env, request, lang) => (await env.ASSETS.fetch(new URL("/learn/" + lang + ".json", request.url))).json();
export async function learnPage({ params, env, request, next }, section) {
  const lang = String(params.lang || ""), id = String(params.slug || ""); if (!isLang(lang)) return next();
  const data = (await learnData(env, request, lang))[section], p = Object.hasOwn(data, id) ? data[id] : null; if (!p) return redirect(url(lang, section), 302);
  const self = SITE + url(lang, section, id), root = data[""].title, title = p.title + " | Owltips";
  return page({ env, request, lang, title, desc: p.desc, section: [section, p.html], cache: "private, max-age=300", boot: "window.__OWLTIPS_PAGE__=" + JSON.stringify({ section, id }) + ";",
    head: ['<link rel="canonical" href="' + self + '">', hreflang(section, id), '<meta property="og:type" content="website"><meta property="og:site_name" content="Owltips"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(p.desc) + '"><meta property="og:url" content="' + self + '">',
      crumbs([[root, SITE + url(lang, section)], ...(id ? [[p.title, self]] : [])])] });
}
/** Adres bez języka: przenosi do wersji wybranej ręcznie albo według kraju. */
export const learnPick = ({ request, params }, section) => { const res = redirect(url(pickLang(request), section, encodeURIComponent(String(params.slug || "")))); res.headers.set("vary", "Cookie, Accept-Language"); return res; };
