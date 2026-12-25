// Buduje wersje językowe do katalogu <język>/ (de/, en/, es/, fr/, it/, pt/) i functions/_text.js. Uruchom po każdej zmianie tekstów: node tools/build-i18n.mjs
// Brak tłumaczenia przerywa budowę: dopisz tekst do i18n/<język>.json ("text") albo do "same", jeśli ma zostać bez zmian.
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url";
import { looksHuman, translateHtml, translateJs } from "./i18n-lib.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
export const JS = ["platform-v3", "checkout", "notify", "alerts", "login", "auth", "select", "strategies-library"].map((n) => "src/" + n + ".js"), HTML = ["index.html", "login/index.html", "sources/index.html"];
export const LOCALE = { de: "de-DE", en: "en-GB", es: "es-ES", fr: "fr-FR", it: "it-IT", pt: "pt-PT", uk: "uk-UA" };
// Regulamin: jedno źródło na język (i18n/terms/<język>.txt). Ta sama treść trafia do billing.statements (predyktor), więc zmiana = nowa wersja w obu miejscach.
export const TERMS_VERSION = "2026-12-25";
const TERMS = { pl: ["Regulamin", "Wersja", "Wróć na stronę główną", "Polski"], en: ["Terms of Service", "Version", "Back to the home page", "English"], de: ["Nutzungsbedingungen", "Version", "Zurück zur Startseite", "Deutsch"], es: ["Términos del servicio", "Versión", "Volver a la página principal", "Español"], fr: ["Conditions d'utilisation", "Version", "Retour à l'accueil", "Français"], it: ["Termini di servizio", "Versione", "Torna alla pagina principale", "Italiano"], pt: ["Termos de serviço", "Versão", "Voltar à página inicial", "Português"], uk: ["Умови користування", "Версія", "Повернутися на головну", "Українська"] };
const home = (lang) => (lang === "pl" ? "/" : "/" + lang + "/");
/** Strona regulaminu: „§” to nagłówek, „1.” punkt, „-” podpunkt. */
export function termsPage(lang) {
  const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;"), [title, version, back] = TERMS[lang], lines = read("i18n/terms/" + lang + ".txt").trim().split("\n").slice(1);
  let html = "", open = false;
  lines.forEach((line, i) => {
    const item = line.match(/^\d+\. (.*)$/), next = lines[i + 1] ?? "";
    if (item) { html += (open ? "" : "<ol>\n") + "<li>" + esc(item[1]) + (next.startsWith("- ") ? "<ul>\n" : "</li>\n"); open = true; }
    else if (line.startsWith("- ")) html += "<li>" + esc(line.slice(2)) + "</li>\n" + (next.startsWith("- ") ? "" : "</ul></li>\n");
    else { html += (open ? "</ol>\n" : "") + (line.startsWith("§") ? "<h2>" + esc(line) + "</h2>\n" : "<p>" + esc(line) + "</p>\n"); open = false; }
  });
  const links = Object.keys(TERMS).map((l) => l === lang ? '<b aria-current="page">' + TERMS[l][3] + "</b>" : '<a href="' + home(l) + 'terms/" lang="' + l + '" hreflang="' + l + '">' + TERMS[l][3] + "</a>").join(" ");
  return '<!doctype html>\n<!-- Plik budowany przez tools/build-i18n.mjs z i18n/terms/' + lang + '.txt. -->\n<html lang="' + lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>' + title + " | Owltips</title>\n"
    + "<style>:root{color-scheme:light dark}body{margin:0;font:16px/1.6 Inter,system-ui,sans-serif;background:light-dark(#f4f5f7,#0b0e12);color:light-dark(#111827,#f3f5f7)}main{max-width:680px;margin:0 auto;padding:40px 20px;overflow-wrap:break-word}h1{font-size:26px;margin:0 0 14px}h2{font-size:18px;margin:32px 0 8px}ol,ul{padding-left:24px;margin:0}li{margin:8px 0}a{color:inherit}.v{font-size:14px;opacity:.75}nav{display:flex;flex-wrap:wrap;gap:4px 16px;margin:0 0 24px;font-size:14px}nav>*{padding:6px 0}</style></head>\n"
    + "<body><main><nav>" + links + "</nav><h1>" + title + "</h1>\n" + html + (open ? "</ol>\n" : "") + '<p class="v">' + version + ": " + TERMS_VERSION + '</p><p><a href="' + home(lang) + '">' + back + "</a></p></main></body></html>\n";
}
const load = (lang) => JSON.parse(read("i18n/" + lang + ".json"));
/** Teksty stron wpisów renderowanych na serwerze (functions/news). */
export const newsText = () => "// Plik budowany przez tools/build-i18n.mjs z sekcji \"news\" w i18n/<język>.json.\nexport const TEXT = " + JSON.stringify({ pl: { news: "Newsy", source: "Źródło: ", post: "Wpis", locale: "pl-PL" }, ...Object.fromEntries(Object.entries(LOCALE).map(([l, locale]) => [l, { ...load(l).news, locale }])) }, null, 1) + ";\n";
export function build(lang) {
  const dict = load(lang), same = new Set(dict.same), missing = new Map(), used = new Set(), out = {};
  const tr = (file) => (u) => { if (Object.hasOwn(dict.text, u)) { used.add(u); return dict.text[u]; } if (!same.has(u) && looksHuman(u)) missing.set(u, file); return u; };
  const patch = (file, src) => dict.patches.filter((p) => p[0] === file).reduce((s, [, from, to]) => { if (!s.includes(from)) throw Error("Łatka nie pasuje do " + file + ": " + from); return s.replaceAll(from, to); }, src);
  // Przecinek dziesiętny zostaje wszędzie poza angielskim.
  for (const f of JS) { const js = translateJs(patch(f, read(f)), tr(f)).replaceAll('"pl-PL"', JSON.stringify(LOCALE[lang])); out[lang + "/" + f] = dict.server.point ? js.replaceAll('.replace(".", ",")', "") : js; }
  out[lang + "/src/server-text.js"] = read("i18n/server-text.js").replace("__DATA__", JSON.stringify(dict.server));
  const tag = (f) => createHash("sha256").update(out[lang + "/" + f]).digest("hex").slice(0, 8), names = JS.map((f) => f.slice(4, -3)).join("|");
  for (const f of HTML) out[lang + "/" + f] = translateHtml(patch(f, read(f)), tr(f)).replace('<html lang="pl"', '<html lang="' + lang + '"').replaceAll("/deed.pl", "/deed." + lang)
    .replace(new RegExp('<script src="/src/(' + names + ')\\.js\\?v=[\\w-]+"></script>', "g"), (_, n) => (n === "platform-v3" ? '<script src="/' + lang + "/src/server-text.js?v=" + tag("src/server-text.js") + '"></script>\n ' : "") + '<script src="/' + lang + "/src/" + n + ".js?v=" + tag("src/" + n + ".js") + '"></script>');
  out[lang + "/terms/index.html"] = termsPage(lang);
  return { out, missing, unused: Object.keys(dict.text).filter((k) => !used.has(k)) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { for (const lang of Object.keys(LOCALE)) {
  const { out, missing, unused } = build(lang);
  if (missing.size) { console.error("Brak tłumaczeń (" + lang + "):\n" + [...missing].map(([u, f]) => "  " + f + ": " + u).join("\n")); process.exit(1); }
  for (const [f, s] of Object.entries(out)) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); }
  console.log(lang + ": " + Object.keys(out).length + " plików" + (unused.length ? "; nieużywane wpisy: " + unused.join(" | ") : ""));
}
fs.writeFileSync(path.join(root, "functions/_text.js"), newsText()); fs.writeFileSync(path.join(root, "terms/index.html"), termsPage("pl")); }
