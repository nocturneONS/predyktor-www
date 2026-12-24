// Wybór języka strony (24.12.2026): ciasteczko „owltips-lang” (wybór użytkownika), inaczej język przeglądarki.
// Przeglądarka w języku, którego jeszcze nie ma, dostaje angielski; bez żadnej informacji zostaje polski.
export const LANGS = ["de", "en", "es", "fr", "it", "pl", "pt", "uk"];
export function pickLang(request) {
  const cookie = /(?:^|;\s*)owltips-lang=([a-z]{2})(?:;|$)/.exec(request.headers.get("cookie") || "")?.[1];
  if (LANGS.includes(cookie)) return cookie;
  const wanted = (request.headers.get("accept-language") || "").split(",").map((p) => { const [tag, ...rest] = p.trim().toLowerCase().split(";"), q = Number(/q=([\d.]+)/.exec(rest.join(";"))?.[1] ?? 1); return { code: tag.split("-")[0], q }; }).filter((l) => /^[a-z]{2,3}$/.test(l.code) && l.q > 0).sort((a, b) => b.q - a.q);
  return wanted.find((l) => LANGS.includes(l.code))?.code ?? (wanted.length ? "en" : "pl");
}
/** Adres pliku strony w danym języku: polskie leżą w katalogu głównym, pozostałe w /<język>/. */
export const pagePath = (lang, path) => (lang === "pl" ? "" : "/" + lang) + path;
