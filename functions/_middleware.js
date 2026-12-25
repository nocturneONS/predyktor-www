import { LANGS, pagePath, pickLang } from "./_lang.js";
// 25.12.2026: strona otwarta dla wyszukiwarek. Bez indeksowania zostają: logowanie, dane pomocnicze i kopie pod innym adresem (np. *.pages.dev).
// 24.12.2026: te same adresy we wszystkich językach; plik strony wybiera pickLang.
const PAGES = new Set(["/", "/login/", "/sources/"]);
const hidden = (url) => url.hostname !== "owltips.app" || /^\/(?:[a-z]{2}\/)?(?:login|data)(?:\/|$)/.test(url.pathname);
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url), direct = /^\/([a-z]{2})(\/(?:login\/|sources\/)?)$/.exec(url.pathname);
  if (/^\/zrodla\/?$/.test(url.pathname)) return new Response(null, { status: 301, headers: { location: "/sources/" } });
  // Bezpośredni link do wersji językowej (owltips.app/en/) zapisuje wybór i prowadzi pod zwykły adres.
  if (direct && LANGS.includes(direct[1])) return new Response(null, { status: 302, headers: { location: direct[2] + url.search, "set-cookie": "owltips-lang=" + direct[1] + "; Path=/; Max-Age=31536000; SameSite=Lax; Secure", "cache-control": "no-store" } });
  const page = PAGES.has(url.pathname), lang = page ? pickLang(request) : "pl";
  const res = page && lang !== "pl" ? await env.ASSETS.fetch(new Request(new URL(pagePath(lang, url.pathname), url), request)) : await next();
  const out = new Response(res.body, res);
  if (hidden(url)) out.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (page) { out.headers.set("Cache-Control", "private, no-cache"); out.headers.append("Vary", "Cookie, Accept-Language"); out.headers.set("Content-Language", lang); out.headers.set("ETag", 'W/"' + lang + "-" + (res.headers.get("etag") || "").replace(/^W\/|"/g, "") + '"'); }
  return out;
}
