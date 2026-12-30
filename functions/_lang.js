// Wybór języka strony: ciasteczko „owltips-lang” (wybór użytkownika), inaczej kraj, z którego ktoś wchodzi (decyzja właściciela, 26.12.2026).
// Kraj bez naszego języka, także Wielka Brytania, dostaje United States (właściciel, 27.12.2026, 17:44 i 30.12.2026, 22:08). Kraj podaje Cloudflare przy każdym wejściu; nigdzie go nie zapisujemy. Gdy go nie zna, decyduje język przeglądarki.
// "us": angielski amerykański, jedyny angielski (wersja United Kingdom „en” usunięta 30.12.2026). To kody adresów; w HTML obowiązuje htmlLang.
export const LANGS = ["de", "es", "it", "pl", "pt", "us"];
export const htmlLang = (lang) => (lang === "us" ? "en-US" : lang);
const COUNTRIES = { pl: "PL", de: "DE AT CH LI LU", it: "IT SM VA", us: "US", pt: "PT BR AO MZ CV GW ST TL", es: "ES AD MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ" };
const BY_COUNTRY = Object.fromEntries(Object.entries(COUNTRIES).flatMap(([lang, list]) => list.split(" ").map((c) => [c, lang])));
export function pickLang(request) {
  const cookie = /(?:^|;\s*)owltips-lang=([a-z]{2})(?:;|$)/.exec(request.headers.get("cookie") || "")?.[1];
  if (cookie === "en") return "us"; // dawny wybór United Kingdom
  if (LANGS.includes(cookie)) return cookie;
  const country = request.cf?.country;
  if (/^[A-Z]{2}$/.test(country || "") && country !== "XX") return BY_COUNTRY[country] ?? "us"; // XX: nieznany, T1: sieć Tor
  const wanted = (request.headers.get("accept-language") || "").split(",").map((p) => { const [tag, ...rest] = p.trim().toLowerCase().split(";"), q = Number(/q=([\d.]+)/.exec(rest.join(";"))?.[1] ?? 1); return { code: /^en(?:-|$)/.test(tag) ? "us" : tag.split("-")[0], q }; }).filter((l) => /^[a-z]{2,3}$/.test(l.code) && l.q > 0).sort((a, b) => b.q - a.q);
  return wanted.find((l) => LANGS.includes(l.code))?.code ?? "us";
}
/** Adres pliku strony w danym języku: polskie leżą w katalogu głównym, pozostałe w /<język>/. */
export const pagePath = (lang, path) => (lang === "pl" ? "" : "/" + lang) + path;
