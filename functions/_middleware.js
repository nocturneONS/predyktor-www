import { LANGS, htmlLang, pagePath, pickLang } from "./_lang.js";
import { APP_PATH } from "./_app.js";
import { PUBLIC_WHEN_CLOSED, hasPass, isClosed, openAt } from "./_start.js";
// 25.12.2026: strona otwarta dla wyszukiwarek. Bez indeksowania zostają: logowanie, dane pomocnicze i kopie pod innym adresem (np. *.pages.dev).
// 24.12.2026: te same adresy we wszystkich językach; plik strony wybiera pickLang.
const BOOK_COUNTRIES = ["PL", "DE", "ES", "PT", "IT"]; // ta sama lista co BOOK_COUNTRIES w workers/shared/region.ts
const PAGES = new Set(["/", "/login/", "/sources/"]);
const hidden = (url) => url.hostname !== "owltips.app" || /^\/(?:[a-z]{2}\/)?(?:login|data|learn)(?:\/|$)/.test(url.pathname);
const goTo = (to) => new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store" } });
// Przed otwarciem strony nie zapisujemy w przeglądarce: w chwili startu ma się wczytać nowa wersja.
async function closedPage(env, request, url, path, lang, pass = false) {
  const res = await env.ASSETS.fetch(new Request(new URL(path, url))), out = new HTMLRewriter().on("html", { element(el) { el.setAttribute("data-closed", ""); if (request.cf?.country === "US") el.setAttribute("data-country", "us"); if (pass) el.setAttribute("data-pass", ""); el.setAttribute("data-now", String(Date.now())); el.setAttribute("data-open", String(openAt(env))); } })
    .on('.langs a[href="/' + lang + '/"]', { element(el) { el.setAttribute("aria-current", "true"); } }).transform(new Response(res.body, res));
  out.headers.delete("ETag"); out.headers.delete("Last-Modified"); out.headers.set("Cache-Control", "no-store"); out.headers.set("Content-Language", htmlLang(lang)); if (hidden(url)) out.headers.set("X-Robots-Tag", "noindex, nofollow"); return out;
}
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url), direct = /^\/([a-z]{2})(\/(?:login\/|sources\/)?)$/.exec(url.pathname);
  if (/^\/zrodla\/?$/.test(url.pathname)) return new Response(null, { status: 301, headers: { location: "/sources/" } });
  // Wersja United Kingdom (/en/…) usunięta 30.12.2026: stare linki prowadzą do tej samej strony w United States.
  if (/^\/en(?:\/|$)/.test(url.pathname)) return new Response(null, { status: 301, headers: { location: "/us" + (url.pathname.slice(3) || "/") + url.search } });
  // Bezpośredni link do wersji językowej (owltips.app/de/) zapisuje wybór i prowadzi pod zwykły adres.
  if (direct && LANGS.includes(direct[1])) return new Response(null, { status: 302, headers: { location: direct[2] + url.search, "set-cookie": "owltips-lang=" + direct[1] + "; Path=/; Max-Age=31536000; SameSite=Lax; Secure", "cache-control": "no-store" } });
  // Link do zmiany hasła z e-maila: nowe hasło ustawia się na stronie logowania (etap 2, 26.12.2026).
  if (/^\/(?:home\/?)?$/.test(url.pathname) && /[?&](?:auth=reset-password|token_hash=)/.test(url.search)) return goTo("/login/" + url.search);
  // Licznik do otwarcia (26.12.2026): bez przepustki zespołu widać tylko odliczanie i logowanie. Przekierowania są tymczasowe, bo adresy newsów mają wrócić.
  if (/^\/(?:[a-z]{2}\/)?start(?:\/|$)/.test(url.pathname)) return goTo("/");
  if (isClosed(env)) {
    const lang = pickLang(request);
    if (/^\/login\/?$/.test(url.pathname)) return url.pathname === "/login" ? goTo("/login/" + url.search) : closedPage(env, request, url, pagePath(lang, "/login/"), lang, await hasPass(request, env)); // z ważną przepustką i sesją strona od razu przechodzi na platformę
    if (!(await hasPass(request, env))) {
      // Powrót z e-maila albo z logowania przez Google kończy się na ekranie logowania.
      if (/^\/(?:home\/?)?$/.test(url.pathname) && /[?&](?:code|token_hash|auth|error)=/.test(url.search)) return goTo("/login/" + url.search);
      if (url.pathname === "/") return closedPage(env, request, url, pagePath(lang, "/start/"), lang);
      if (!PUBLIC_WHEN_CLOSED.test(url.pathname)) return goTo("/");
    }
  }
  // Sekcje platformy mają własne adresy (/dashboard, /tips/…), a plik jest jeden: strona główna w języku czytelnika.
  const app = APP_PATH.test(url.pathname) && !url.searchParams.has("page"), page = app || PAGES.has(url.pathname), lang = page ? pickLang(request) : "pl";
  const res = page && (app || lang !== "pl") ? await env.ASSETS.fetch(new Request(new URL(pagePath(lang, app ? "/" : url.pathname), url), request)) : await next();
  const usa = request.cf?.country === "US", country = request.cf?.country, books = BOOK_COUNTRIES.includes(country), mark = !books ? "none" : country === "PL" ? null : country.toLowerCase(); let out = new Response(res.body, res);
  // Kursy amerykańskie są domyślne tylko przy wejściu z USA (właściciel, 27.12.2026, 17:51). Kraju nie zapisujemy.
  // Poza krajami z naszymi bukmacherami strona o tym uprzedza (właściciel, 30.12.2026). Samych kursów i nazw nie wysyła wtedy serwer: workers/shared/region.ts w predyktor.
  if ((usa || mark) && /^text\/html/.test(res.headers.get("content-type") || "")) out = new HTMLRewriter().on("html", { element(el) { if (usa) el.setAttribute("data-country", "us"); if (mark) el.setAttribute("data-books", mark); } })
    .on('html[lang="en-US"] .foot-age', { element(el) { if (usa) el.setInnerContent("21+"); } }).transform(out); // wiek w stopce: 21+ tylko w United States i przy wejściu z USA (właściciel, 30.12.2026, 22:45)
  if (hidden(url)) out.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (page) { out.headers.set("Cache-Control", "private, no-cache"); out.headers.append("Vary", "Cookie, Accept-Language"); out.headers.set("Content-Language", htmlLang(lang)); out.headers.set("ETag", 'W/"' + lang + (usa ? "-usa-" : "-") + (mark ? mark + "-" : "") + (res.headers.get("etag") || "").replace(/^W\/|"/g, "") + '"'); }
  return out;
}
