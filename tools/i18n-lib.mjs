// Wersje językowe strony (24.12.2026): zamiast tłumaczyć w przeglądarce, budujemy osobne pliki z podmienionymi tekstami.
// Źródłem są polskie pliki; słownik leży w i18n/<język>.json. Jednostka = tekst między znacznikami albo wartość title/aria-label/placeholder/alt.
import { parse } from "./vendor/acorn.mjs";

const ATTR = /((?:title|aria-label|placeholder|alt|data-tip|data-label|data-all|label|content)=")([^"]*)("|$)/g;
const LETTERS = /\p{L}{2,}/u;
/** Rozcina napis (także z kawałkami HTML) i oddaje każdą jednostkę tekstu funkcji fn; zwraca napis po podmianie. */
export function mapUnits(value, fn) {
  const text = (t) => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(t); return LETTERS.test(m[2]) ? m[1] + fn(m[2]) + m[3] : t; };
  const attrs = (t) => t.replace(ATTR, (_, a, v, z) => a + text(v) + z);
  if (!/[<>]/.test(value) && !/(?:title|aria-label|placeholder|alt|data-tip)="/.test(value)) return /^[\w-]+="|"\s*[\w-]+="/.test(value.trim()) || /^"[\s>]/.test(value) ? value : text(value);
  let out = "", rest = value;
  // Napis może zaczynać się w środku znacznika: ' class="x">Tekst'.
  const lt = rest.indexOf("<"), gt = rest.indexOf(">");
  if (gt >= 0 && (lt < 0 || gt < lt)) { out += attrs(rest.slice(0, gt + 1)); rest = rest.slice(gt + 1); }
  else if (lt < 0 && gt < 0) return attrs(rest);
  while (rest) {
    const i = rest.search(/<[a-z/!]/i); if (i < 0) { out += text(rest); break; }
    out += text(rest.slice(0, i)); rest = rest.slice(i);
    const e = rest.indexOf(">"); if (e < 0) { out += attrs(rest); break; }
    out += attrs(rest.slice(0, e + 1)); rest = rest.slice(e + 1);
  }
  return out;
}

const SELECTOR_FN = /^(?:\$|querySelector|querySelectorAll|closest|matches|getElementById|addEventListener|removeEventListener|getItem|setItem|removeItem|getAttribute|hasAttribute|removeAttribute|createElement|dispatchEvent|Event|CustomEvent|RegExp|localeCompare|split|startsWith|endsWith|includes|indexOf|test|has|toggle|add|remove|contains|open)$/;
/** Literały JS, które mogą być tekstem dla człowieka (bez porównań, kluczy obiektów, selektorów). */
export function jsLiterals(src) {
  const ast = parse(src, { ecmaVersion: "latest", sourceType: "script", allowReturnOutsideFunction: true }), found = [];
  const walk = (n, p, key) => {
    if (!n || typeof n.type !== "string") return;
    const skip = p && ((p.type === "BinaryExpression" && /^[=!]==?$/.test(p.operator)) || (p.type === "SwitchCase" && key === "test") || (p.type === "Property" && key === "key" && !p.computed)
      || (p.type === "MemberExpression" && key === "property") || p.type === "ImportDeclaration"
      || (/^(?:Call|New)Expression$/.test(p.type) && key === "arguments" && SELECTOR_FN.test(p.callee.name || p.callee.property?.name || "")));
    if (n.type === "Literal" && typeof n.value === "string") { if (!skip) found.push({ start: n.start, end: n.end, value: n.value }); return; }
    if (n.type === "TemplateElement") { found.push({ start: n.start, end: n.end, value: n.value.cooked, template: true }); return; }
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((x) => x && walk(x, n, k)); else if (v && typeof v === "object" && typeof v.type === "string") walk(v, n, k); }
  };
  walk(ast, null, ""); return found.sort((a, b) => a.start - b.start);
}
export function translateJs(src, fn) {
  let out = "", at = 0;
  for (const l of jsLiterals(src)) {
    const v = mapUnits(l.value, fn); if (v === l.value) continue;
    out += src.slice(at, l.start) + (l.template ? v.replace(/[`\\]|\$\{/g, "\\$&") : JSON.stringify(v)); at = l.end;
  }
  return out + src.slice(at);
}
export function translateHtml(src, fn) {
  return src.split(/(<!--[\s\S]*?-->|<(?:script|style|svg)\b[\s\S]*?<\/(?:script|style|svg)>)/).map((p, i) => i % 2 ? p : mapUnits(p, fn)).join("");
}
/** Czy jednostka wygląda na tekst dla człowieka (wymaga tłumaczenia albo wpisu na liście „bez zmian”). */
export const looksHuman = (unit) => { const u = unit.replace(/^[^\p{L}]+/u, ""); return /[ąćęłńóśźż]/i.test(u) || (/^[A-Z][a-z]+(?:[ ,.:!?]|$)/.test(u) && !/[{}=;_#]/.test(u)) || (/^[a-z]+(?: [a-z0-9]+)+$/i.test(u) && !/-/.test(u)); };
