// Strategie: katalog i strona strategii jako HTML (etap 8, 27.12.2026). Ten sam kod buduje widok w aplikacji i strony dla wyszukiwarek (tools/build-i18n.mjs).
// `href(rodzaj, id)` daje adres: "#strategy-…" w aplikacji albo "/<język>/strategies/…" na stronie z własnym adresem.
(() => {
  "use strict";
  const lib = window.OWLTIPS_STRATEGIES || { items: [], disclaimer: "" }, items = Array.isArray(lib.items) ? lib.items : [], byId = (id) => items.find((s) => s.id === id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const IMG = { "arbitrage-betting": "arbitraz", masaniello: "system-masaniello", "value-betting": "value-betting", dutching: "dutching", "dalembert-system": "system-dalemberta", hedging: "hedging", "late-goals": "gole-w-koncowce", "underdog-betting": "underdogowie",
    martingale: "martingale", "kelly-criterion": "kryterium-kellyego", "bankroll-management": "zarzadzanie-bankrollem", "fibonacci-system": "system-fibonacciego", "oscars-grind": "oscars-grind" };
  const GROUPS = [
    ["Buscar valor", "Cuando la cuota es más alta de lo que debería.", ["value-betting", "arbitrage-betting", "underdog-betting", "late-goals"]],
    ["Apuesta y presupuesto", "Cuánto apostar y cómo proteger el presupuesto.", ["bankroll-management", "kelly-criterion", "dutching", "hedging"]],
    ["Progresiones de apuestas", "Cambian el tamaño de las siguientes apuestas. Ninguna aumenta la probabilidad de ganar.", ["martingale", "dalembert-system", "fibonacci-system", "oscars-grind", "masaniello"]],
  ];
  const CALC = { "value-betting": ["expected-value", "Valor esperado"], "underdog-betting": ["expected-value", "Valor esperado"], "arbitrage-betting": ["arbitrage", "Surebet"], "kelly-criterion": ["kelly", "Apuesta de Kelly"] };
  const hash = (kind, id) => "#" + kind + (id ? "-" + id : "");
  const img = (id) => '<img src="/assets/strategies/' + IMG[id] + '.webp?v=20261224" alt="" width="450" height="483" decoding="async">';
  const note = () => "<aside class=\"strategy-disclaimer\"><b>Información educativa</b><p>" + esc(lib.disclaimer) + '</p></aside>';
  const list = (tag, rows) => '<' + tag + '>' + rows.map((r) => '<li>' + esc(r) + '</li>').join("") + '</' + tag + '>';
  const table = (t) => !t?.headers?.length || !t?.rows?.length ? "" : '<div class="strategy-table-wrap" tabindex="0"><table class="strategy-table"><thead><tr>' + t.headers.map((h) => '<th scope="col">' + esc(h) + '</th>').join("") + '</tr></thead><tbody>' + t.rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>';
  const section = (s) => '<section class="strategy-section"><h2>' + esc(s.title) + '</h2>' + (s.paragraphs || []).map((p) => '<p>' + esc(p) + '</p>').join("") + (s.bullets?.length ? list("ul", s.bullets) : "") + (s.steps?.length ? list("ol", s.steps) : "")
    + (s.formula ? "<div class=\"strategy-formula\"><span>Fórmula</span><code>" + esc(s.formula) + '</code></div>' : "") + table(s.table) + (s.note ? '<aside class="strategy-note">' + esc(s.note) + '</aside>' : "") + '</section>';
  // Układ jak w Kalkulatorach (właściciel, 29.12.2026, 19:49): z lewej lista w trzech grupach, na telefonie jeden wiersz przesuwany palcem, obok wybrana strategia.
  const nav = (id, href) => "<nav class=\"calc-nav sg-nav\" aria-label=\"Estrategias\">" + GROUPS.map(([name, , ids]) => '<span class="sg-t">' + esc(name) + '</span>' + ids.map(byId).filter(Boolean).map((s) => '<a href="' + href("strategy", s.id) + '"' + (s.id === id ? ' aria-current="page"' : "") + '>' + esc(s.title) + '</a>').join("")).join("") + '</nav>';
  /** first: adres samej sekcji, bez nazwy strategii. Pokazuje pierwszą strategię, a nagłówkiem strony zostaje nazwa sekcji. */
  function detail(id, href = hash, first = false) {
    const s = byId(id); if (!s) return null;
    const group = GROUPS.find((g) => g[2].includes(id)), calc = CALC[id], h = first ? "h2" : "h1";
    return (first ? "<h1 class=\"sr-only\">Estrategias</h1>" : "") + '<div class="calc sg-page">' + nav(id, href) + '<div class="sd"><article class="sd-main"><header><p class="sd-group">' + esc(group[1]) + '</p><' + h + ' class="sd-t">' + esc(s.title) + '</' + h + '><p class="sd-sum">' + esc(s.summary) + '</p></header><p class="sd-lead">' + esc(s.intro) + '</p>'
      + (s.steps?.length ? "<section class=\"strategy-section\"><h2>Paso a paso</h2>" + list("ol", s.steps) + '</section>' : "") + (s.sections || []).map(section).join("")
      + "<section class=\"strategy-section sd-pc\"><h2>Ventajas y limitaciones</h2><div><div class=\"sd-pro\"><h3>Ventajas</h3>" + list("ul", s.pros) + "</div><div class=\"sd-con\"><h3>Limitaciones</h3>" + list("ul", s.cons) + '</div></div></section></article>'
      + '<aside class="sd-side"><div class="sd-box sd-key">' + img(id) + "<div><h2>Lo más importante</h2><p>" + esc(s.takeaway) + '</p></div></div>'
      + (calc ? '<a class="sd-box sd-calc" href="' + href("calculator", calc[0]) + "\"><span>Calculadora</span><b>" + esc(calc[1]) + '</b></a>' : "") + '</aside></div></div>' + note();
  }
  const catalogue = (href = hash) => detail(GROUPS[0][2][0], href, true);
  // Telefon: wybrany przycisk na środku wiersza, jak w Kalkulatorach.
  const center = (view) => { const row = view?.querySelector(".sg-nav"), on = row?.querySelector("[aria-current]"); if (!on || !("ResizeObserver" in window)) return;
    // Sekcja bywa jeszcze ukryta, więc czekamy, aż wiersz dostanie szerokość.
    const wait = new ResizeObserver(() => { if (!row.clientWidth) return; wait.disconnect(); if (row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; }); wait.observe(row); };
  window.OwlStrategies = { ids: items.map((s) => s.id), catalogue, detail, center, meta: (id) => (id ? { title: byId(id).title, desc: byId(id).summary } : { title: "Estrategias", desc: "Estrategias de apuestas explicadas con sencillez: reglas, ejemplos, ventajas y limitaciones." }) };
})();
