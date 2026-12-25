// Buduje wersje językowe do katalogu <język>/ (de/, en/, es/, fr/, it/, pt/) i functions/_text.js. Uruchom po każdej zmianie tekstów: node tools/build-i18n.mjs
// Brak tłumaczenia przerywa budowę: dopisz tekst do i18n/<język>.json ("text") albo do "same", jeśli ma zostać bez zmian.
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url";
import { looksHuman, translateHtml, translateJs } from "./i18n-lib.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
export const JS = ["platform-v3", "checkout", "notify", "alerts", "login", "auth", "select", "strategies-library"].map((n) => "src/" + n + ".js"), HTML = ["index.html", "login/index.html", "sources/index.html"];
export const LOCALE = { de: "de-DE", en: "en-GB", es: "es-ES", fr: "fr-FR", it: "it-IT", pt: "pt-PT", uk: "uk-UA" };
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
  return { out, missing, unused: Object.keys(dict.text).filter((k) => !used.has(k)) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { for (const lang of Object.keys(LOCALE)) {
  const { out, missing, unused } = build(lang);
  if (missing.size) { console.error("Brak tłumaczeń (" + lang + "):\n" + [...missing].map(([u, f]) => "  " + f + ": " + u).join("\n")); process.exit(1); }
  for (const [f, s] of Object.entries(out)) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); }
  console.log(lang + ": " + Object.keys(out).length + " plików" + (unused.length ? "; nieużywane wpisy: " + unused.join(" | ") : ""));
}
fs.writeFileSync(path.join(root, "functions/_text.js"), newsText()); }
