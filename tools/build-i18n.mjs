// Buduje wersje językowe do katalogu <język>/ (de/, es/, it/, pt/, us/) i functions/_text.js. Uruchom po każdej zmianie tekstów: node tools/build-i18n.mjs
// Brak tłumaczenia przerywa budowę: dopisz tekst do i18n/<język>.json ("text") albo do "same", jeśli ma zostać bez zmian.
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url";
import { looksHuman, translateHtml, translateJs } from "./i18n-lib.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
export const JS = ["platform-v3", "checkout", "notify", "alerts", "account", "login", "auth", "select", "strategies-library", "strategies", "calculators", "waitlist"].map((n) => "src/" + n + ".js"), HTML = ["index.html", "login/index.html", "sources/index.html", "start/index.html"];
export const LOCALE = { de: "de-DE", es: "es-ES", it: "it-IT", pt: "pt-PT", us: "en-US" };
// Regulamin i polityka po angielsku leżą w plikach en.txt, bo pod kodem "en" zapisuje je też baza płatności (billing.statements). Wersji strony "en" nie ma (30.12.2026).
const htmlLang = (l) => (l === "us" ? "en-US" : l), doc = (l) => (l === "us" ? "en" : l);
// Regulamin: jedno źródło na język (i18n/terms/<język>.txt). Ta sama treść trafia do billing.statements (predyktor), więc zmiana = nowa wersja w obu miejscach.
export const TERMS_VERSION = "2026-12-31-2";
const TERMS = { pl: ["Regulamin", "Wersja", "Wróć na stronę główną", "Polski"], us: ["Terms of Service", "Version", "Back to the home page", "United States"], de: ["Nutzungsbedingungen", "Version", "Zurück zur Startseite", "Deutsch"], es: ["Términos del servicio", "Versión", "Volver a la página principal", "Español"], it: ["Termini di servizio", "Versione", "Torna alla pagina principale", "Italiano"], pt: ["Termos de serviço", "Versão", "Voltar à página inicial", "Português"] };
const home = (lang) => (lang === "pl" ? "/" : "/" + lang + "/");
// Polityka prywatności: i18n/privacy/<język>.txt. Bez nazw dostawców i bez nazw ustaw (decyzja właściciela 25.12.2026).
export const PRIVACY_VERSION = "2026-12-31";
const PRIVACY = { pl: "Polityka prywatności", us: "Privacy and Cookie Policy", de: "Datenschutz- und Cookie-Richtlinie", es: "Política de privacidad y cookies", it: "Informativa sulla privacy e sui cookie", pt: "Política de privacidade e de cookies" };
// Ostrzeżenie w stopce (właściciel, 30.12.2026, 22:45): osobne dla każdego języka, z pomocą z danego kraju. Uzasadnienie: claude/Stopka-wymogi-prawne-i-konkurencja-2026-12-30.md w projekcie.
// United States: przy wejściu z USA functions/_middleware.js zamienia 18+ na 21+.
// Telefon pomocy stoi w osobnym wierszu nad ostrzeżeniem (właściciel, 31.12.2026, 20:05).
export const HELP = {
  pl: ["18+", "https://uzaleznieniabehawioralne.pl/", "UzaleznieniaBehawioralne.pl", "Pomoc: 801 889 880<br>Hazard wiąże się z ryzykiem i może uzależniać. Gra u nielegalnych bukmacherów jest karalna."],
  de: ["18+", "https://www.check-dein-spiel.de/", "Check-dein-Spiel.de", "Kostenlose Hilfe: 0800 1 37 27 00<br>Glücksspiel kann süchtig machen."],
  es: ["+18", "https://www.juegoseguro.es/", "JuegoSeguro.es", "La ludopatía es un riesgo del juego. Solo para mayores de 18 años."],
  it: ["18+", "https://www.iss.it/dipendenze", "ISS.it", "Aiuto: 800 558822<br>Il gioco è vietato ai minori e può causare dipendenza."],
  pt: ["18+", "https://www.icad.pt/", "ICAD.pt", "Ajuda: Linha Vida 1414<br>O jogo pode causar dependência."],
  us: ["18+", "https://www.ncpgambling.org/help-treatment/", "NCPGambling.org", "Gambling problem? Call 1-800-GAMBLER."],
};
// Zdanie o zezwoleniach (właściciel, 31.12.2026, 11:43): widać je tylko tam, gdzie pokazujemy bukmacherów (data-books z functions/_middleware.js), w języku czytelnika. §8 regulaminu nie wymienia krajów, więc nowy kraj wymaga tylko sprawdzenia licencji.
export const BOOKS = {
  pl: "Pokazujemy wyłącznie bukmacherów, którzy mają zezwolenie na działalność w Twoim kraju. Kursy mogą się różnić od kursów u bukmachera.",
  de: "Wir zeigen ausschließlich Buchmacher, die eine Erlaubnis für dein Land haben. Die Quoten können von denen beim Buchmacher abweichen.",
  es: "Solo mostramos casas de apuestas con licencia para operar en tu país. Las cuotas pueden diferir de las que ofrece la casa de apuestas.",
  it: "Mostriamo solo bookmaker autorizzati a operare nel tuo Paese. Il confronto delle quote è solo informativo e non è un invito al gioco. Le quote possono differire da quelle del bookmaker.",
  pt: "Mostramos apenas casas de apostas com licença para operar no teu país. As odds podem diferir das apresentadas pela casa de apostas.",
  us: "We only show sportsbooks licensed in your country or, in the U.S., in at least one state. Availability varies by state. Odds may differ from those at the sportsbook.",
};
const HELP_AT = /<!--help-->[\s\S]*?<!--\/help-->/, noHelp = (html) => html.replace(HELP_AT, "<!--help-->");
const withHelp = (html, lang) => html.replace("<!--help-->", () => { const [age, url, name, text] = HELP[lang]; return '<!--help--><a href="' + url + '" target="_blank" rel="noopener"><b class="foot-age">' + age + "</b>" + name + '</a><p class="foot-help">' + text + '</p><p class="foot-books">' + BOOKS[lang] + "</p><!--/help-->"; });
// Stopka (właściciel, 27.12.2026, 19:39): ten sam tekst i styl co w index.html i sources/index.html.
// Stopka stron regulaminu i polityki to ta sama stopka co na platformie. Tłumaczymy teksty i opisy ikon.
const foot = (lang) => { const f = noHelp(read("index.html").match(/<footer class="foot" id="foot">(.*?)<\/footer>/s)[1]); if (lang === "pl") return "<footer>" + withHelp(f, lang) + "</footer>";
  const d = load(lang), tr = (s) => { if (d.text[s] != null) return d.text[s]; if (d.same?.includes(s) || !/\p{L}/u.test(s)) return s; throw Error(lang + ": brak tłumaczenia w stopce: " + s); };
  return "<footer>" + withHelp(f.replace(/(<p>)(.*?)(?=<\/p>)|(aria-label=")([^"]+)|href="\/(terms|privacy)\/">([^<]+)/g, (_, a, b, c, e, k, p) => a ? a + tr(b) : c ? c + tr(e) : 'href="' + home(lang) + k + '/">' + tr(p).replace(/^./, (x) => x.toUpperCase())), lang) + "</footer>"; };
const footCss = () => read("sources/index.html").match(/footer\{.*?(?=<\/style>)/s)[0];
function frame(kind, lang, html) {
  const [terms, version, back] = TERMS[lang], title = kind === "terms" ? terms : PRIVACY[lang], other = kind === "terms" ? ["privacy", PRIVACY[lang]] : ["terms", terms];
  const links = Object.keys(TERMS).map((l) => l === lang ? '<b aria-current="page">' + TERMS[l][3] + "</b>" : '<a href="' + home(l) + kind + '/" lang="' + htmlLang(l) + '" hreflang="' + htmlLang(l) + '">' + TERMS[l][3] + "</a>").join(" ");
  return '<!doctype html>\n<!-- Plik budowany przez tools/build-i18n.mjs z i18n/' + kind + "/" + doc(lang) + '.txt. -->\n<html lang="' + htmlLang(lang) + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Owltips | ' + title + "</title>\n"
    + '<script>try{document.documentElement.dataset.theme=localStorage.getItem("owltips-theme")==="dark"?"dark":"light"}catch(e){}</script>\n' + "<style>:root{color-scheme:light;-webkit-text-size-adjust:100%;text-size-adjust:100%}:root[data-theme=dark]{color-scheme:dark}body{margin:0;font:1rem/1.6 Inter,system-ui,sans-serif;background:light-dark(#f3f6f4,#262927);color:light-dark(#172129,#ebf4fb)}main{max-width:42.5rem;margin:0 auto;padding:2.5rem 1.25rem;overflow-wrap:break-word}h1{font-size:1.625rem;margin:0 0 .875rem}h2{font-size:1.125rem;margin:2rem 0 .5rem}ol,ul{padding-left:1.5rem;margin:0}li{margin:.5rem 0}a{color:inherit}.v{font-size:.875rem;opacity:.75}nav{display:flex;flex-wrap:wrap;gap:.25rem 1rem;margin:0 0 1.5rem;font-size:.875rem}nav>*{padding:.375rem 0}table{border-collapse:collapse;width:100%;margin:1rem 0;font-size:.9375rem;line-height:1.5}th,td{text-align:left;vertical-align:top;padding:.625rem .75rem .625rem 0;border-bottom:1px solid light-dark(#d5dae1,#2a313a)}tbody th{font-weight:600}@media (max-width:37.5em){thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}table,tbody,tr,tbody th,td{display:block}tr{padding:.75rem 0;border-bottom:1px solid light-dark(#d5dae1,#2a313a)}tbody th,td{border:0;padding:2px 0}td::before{content:attr(data-label) \": \";opacity:.75}}" + footCss() + "</style></head>\n"
    + "<body><main><nav>" + links + "</nav><h1>" + title + "</h1>\n" + html + '<p class="v">' + version + ": " + (kind === "terms" ? TERMS_VERSION : PRIVACY_VERSION) + '</p><p><a href="' + home(lang) + other[0] + '/">' + other[1] + '</a></p><p><a href="' + home(lang) + '">' + back + "</a></p></main>" + foot(lang) + "</body></html>\n";
}
/** Strona polityki: „##” to nagłówek, „|” wiersz tabeli (pierwszy to nagłówki), „-” podpunkt, „**” pogrubienie. Na telefonie wiersz tabeli staje się kartą. */
export function privacyPage(lang) {
  const text = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"), lines = read("i18n/privacy/" + doc(lang) + ".txt").trim().split("\n").slice(1);
  let html = "", head = null, list = false;
  lines.forEach((line, i) => {
    const next = lines[i + 1] ?? "";
    if (line.startsWith("| ")) {
      const cells = line.slice(2, -2).split(" | ").map(text);
      if (!head) { head = cells; html += "<table><thead><tr>" + cells.map((c) => '<th scope="col">' + c + "</th>").join("") + "</tr></thead><tbody>\n"; }
      else html += "<tr>" + cells.map((c, n) => n ? '<td data-label="' + head[n] + '">' + c + "</td>" : '<th scope="row">' + c + "</th>").join("") + "</tr>\n";
      if (!next.startsWith("| ")) { html += "</tbody></table>\n"; head = null; }
    } else if (line.startsWith("- ")) { html += (list ? "" : "<ul>\n") + "<li>" + text(line.slice(2)) + "</li>\n"; list = next.startsWith("- "); if (!list) html += "</ul>\n"; }
    else html += line.startsWith("## ") ? "<h2>" + text(line.slice(3)) + "</h2>\n" : "<p>" + text(line) + "</p>\n";
  });
  return frame("privacy", lang, html);
}
/** Strona regulaminu: „§” to nagłówek, „1.” punkt, „-” podpunkt. */
export function termsPage(lang) {
  const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;"), lines = read("i18n/terms/" + doc(lang) + ".txt").trim().split("\n").slice(1);
  let html = "", open = false;
  lines.forEach((line, i) => {
    const item = line.match(/^\d+\. (.*)$/), next = lines[i + 1] ?? "";
    if (item) { html += (open ? "" : "<ol>\n") + "<li>" + esc(item[1]) + (next.startsWith("- ") ? "<ul>\n" : "</li>\n"); open = true; }
    else if (line.startsWith("- ")) html += "<li>" + esc(line.slice(2)) + "</li>\n" + (next.startsWith("- ") ? "" : "</ul></li>\n");
    else { html += (open ? "</ol>\n" : "") + (line.startsWith("§") ? "<h2>" + esc(line) + "</h2>\n" : "<p>" + esc(line) + "</p>\n"); open = false; }
  });
  return frame("terms", lang, html + (open ? "</ol>\n" : ""));
}
const load = (lang) => JSON.parse(read("i18n/" + lang + ".json"));
/** Teksty stron wpisów renderowanych na serwerze (functions/news). */
export const newsText = () => "// Plik budowany przez tools/build-i18n.mjs z sekcji \"news\" w i18n/<język>.json.\nexport const TEXT = " + JSON.stringify({ pl: { news: "Wiadomości", source: "Źródło: ", post: "Wpis", photo: "Fot. ", cropped: "zdjęcie przycięte", combined: "zdjęcie przycięte i połączone z grafiką", ...JSON.parse(read("i18n/news.pl.json")), locale: "pl-PL" }, ...Object.fromEntries(Object.entries(LOCALE).map(([l, locale]) => [l, { ...load(l).news, locale }])) }, null, 1) + ";\n";
/** Strategie i kalkulatory pod własnym adresem (właściciel, 27.12.2026, 22:29): gotowy HTML, który functions/_learn.js wkłada w powłokę platformy. `js(plik)` daje źródło w danym języku. */
export function learn(lang, js) {
  const window = {}, box = { window, document: { addEventListener() {}, getElementById: () => null }, Intl }; vm.createContext(box);
  for (const f of ["strategies-library", "strategies", "calculators"]) vm.runInContext(js("src/" + f + ".js"), box);
  const href = (kind, id) => "/" + lang + "/" + (kind.startsWith("strateg") ? "strategies" : "calculators") + (id ? "/" + id : ""), { OwlStrategies: S, OwlCalc: C } = window, out = { strategies: {}, calculators: {} };
  for (const id of ["", ...S.ids]) out.strategies[id] = { ...S.meta(id), html: id ? S.detail(id, href) : S.catalogue(href) };
  for (const id of ["", ...C.ids]) out.calculators[id] = { ...C.meta(id), html: C.page(id, href) };
  return JSON.stringify(out) + "\n";
}
export function build(lang) {
  const dict = load(lang), same = new Set(dict.same), missing = new Map(), used = new Set(), out = {};
  const tr = (file) => (u) => { if (Object.hasOwn(dict.text, u)) { used.add(u); return dict.text[u]; } if (!same.has(u) && looksHuman(u)) missing.set(u, file); return u; };
  const patch = (file, src) => dict.patches.filter((p) => p[0] === file).reduce((s, [, from, to]) => { if (!s.includes(from)) throw Error("Łatka nie pasuje do " + file + ": " + from); return s.replaceAll(from, to); }, src);
  // Przecinek dziesiętny zostaje wszędzie poza angielskim.
  for (const f of JS) { const js = translateJs(patch(f, read(f)), tr(f)).replaceAll('"pl-PL"', JSON.stringify(LOCALE[lang])); out[lang + "/" + f] = dict.server.point ? js.replaceAll('.replace(".", ",")', "") : js; }
  out[lang + "/src/server-text.js"] = read("i18n/server-text.js").replace("__DATA__", JSON.stringify(dict.server));
  out["learn/" + lang + ".json"] = learn(lang, (f) => out[lang + "/" + f]);
  const tag = (f) => createHash("sha256").update(out[lang + "/" + f]).digest("hex").slice(0, 8), names = JS.map((f) => f.slice(4, -3)).join("|");
  for (const f of HTML) out[lang + "/" + f] = withHelp(translateHtml(noHelp(patch(f, read(f))), tr(f)), lang).replace('<html lang="pl"', '<html lang="' + htmlLang(lang) + '"' + (lang === "us" ? ' data-lang="us"' : "")).replaceAll("/deed.pl", "/deed." + doc(lang)).replace(/href="\/pl\/(news|strategies|calculators)/g, 'href="/' + lang + '/$1').replaceAll('href="/terms/"', 'href="/' + lang + '/terms/"').replaceAll('href="/privacy/"', 'href="/' + lang + '/privacy/"')
    .replace(new RegExp('<script src="/src/(' + names + ')\\.js\\?v=[\\w-]+"></script>', "g"), (_, n) => (n === "platform-v3" ? '<script src="/' + lang + "/src/server-text.js?v=" + tag("src/server-text.js") + '"></script>\n ' : "") + '<script src="/' + lang + "/src/" + n + ".js?v=" + tag("src/" + n + ".js") + '"></script>');
  out[lang + "/terms/index.html"] = termsPage(lang); out[lang + "/privacy/index.html"] = privacyPage(lang);
  return { out, missing, unused: Object.keys(dict.text).filter((k) => !used.has(k)) };
}
/** Wersja pliku w adresie (?v=) to skrót jego treści, więc po zmianie przeglądarka zawsze pobiera nowy. Nic nie trzeba podbijać ręcznie. Pliki panelu mają jedną wspólną wersję (VERSION w src/admin-console.js). */
const short = (s) => createHash("sha256").update(s).digest("hex").slice(0, 10), noVersion = (s) => s.replace(/VERSION="[\w-]+"/, 'VERSION=""');
export function stamp() {
  const out = {}, panel = short(["admin.js", "src/admin-console.js", "src/post-md.js", ...fs.readdirSync(path.join(root, "src")).filter((f) => /^admin-(?!console\.js)/.test(f)).sort().map((f) => "src/" + f)].map((f) => noVersion(read(f))).join("\n"));
  out["src/admin-console.js"] = read("src/admin-console.js").replace(/VERSION="[\w-]+"/, 'VERSION="' + panel + '"');
  for (const f of HTML) out[f] = read(f).replace(/((?:src|href)="\/(src\/[\w./-]+\.(?:js|css)))\?v=[\w-]+"/g, (_, head, file) => head + "?v=" + (file === "src/admin-console.js" ? panel : short(read(file))) + '"');
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { for (const [f, s] of Object.entries(stamp())) if (s !== read(f)) fs.writeFileSync(path.join(root, f), s); for (const lang of Object.keys(LOCALE)) {
  const { out, missing, unused } = build(lang);
  if (missing.size) { console.error("Brak tłumaczeń (" + lang + "):\n" + [...missing].map(([u, f]) => "  " + f + ": " + u).join("\n")); process.exit(1); }
  for (const [f, s] of Object.entries(out)) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); }
  console.log(lang + ": " + Object.keys(out).length + " plików" + (unused.length ? "; nieużywane wpisy: " + unused.join(" | ") : ""));
}
fs.writeFileSync(path.join(root, "learn/pl.json"), learn("pl", read)); fs.writeFileSync(path.join(root, "functions/_text.js"), newsText()); fs.writeFileSync(path.join(root, "terms/index.html"), termsPage("pl")); fs.mkdirSync(path.join(root, "privacy"), { recursive: true }); fs.writeFileSync(path.join(root, "privacy/index.html"), privacyPage("pl")); }
