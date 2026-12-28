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
  const img = (id, lazy) => '<img src="/assets/strategies/' + IMG[id] + '.webp?v=20261224" alt="" width="450" height="483"' + (lazy ? ' loading="lazy"' : "") + ' decoding="async">';
  const note = () => "<aside class=\"strategy-disclaimer\"><b>Información educativa</b><p>" + esc(lib.disclaimer) + '</p></aside>';
  const list = (tag, rows) => '<' + tag + '>' + rows.map((r) => '<li>' + esc(r) + '</li>').join("") + '</' + tag + '>';
  const table = (t) => !t?.headers?.length || !t?.rows?.length ? "" : '<div class="strategy-table-wrap" tabindex="0"><table class="strategy-table"><thead><tr>' + t.headers.map((h) => '<th scope="col">' + esc(h) + '</th>').join("") + '</tr></thead><tbody>' + t.rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>';
  const section = (s) => '<section class="strategy-section"><h2>' + esc(s.title) + '</h2>' + (s.paragraphs || []).map((p) => '<p>' + esc(p) + '</p>').join("") + (s.bullets?.length ? list("ul", s.bullets) : "") + (s.steps?.length ? list("ol", s.steps) : "")
    + (s.formula ? "<div class=\"strategy-formula\"><span>Fórmula</span><code>" + esc(s.formula) + '</code></div>' : "") + table(s.table) + (s.note ? '<aside class="strategy-note">' + esc(s.note) + '</aside>' : "") + '</section>';
  const catalogue = (href = hash) => "<h1 class=\"sr-only\">Estrategias</h1><div class=\"sg-cols\">" + GROUPS.map(([name, about, ids]) => '<section class="sg"><h2>' + esc(name) + '</h2><p>' + esc(about) + '</p><div class="sg-grid">'
    + ids.map(byId).filter(Boolean).map((s) => '<a class="sg-card" href="' + href("strategy", s.id) + '">' + img(s.id, true) + '<span><b>' + esc(s.title) + '</b><small>' + esc(s.summary) + '</small></span></a>').join("") + '</div></section>').join("") + '</div>' + note();
  function detail(id, href = hash) {
    const s = byId(id); if (!s) return null;
    const group = GROUPS.find((g) => g[2].includes(id)), calc = CALC[id], near = group[2].filter((x) => x !== id).map(byId).filter(Boolean);
    return '<a class="strategy-back" href="' + href("strategies") + "\">← Todas las estrategias</a><div class=\"sd\"><article class=\"sd-main\"><header><p class=\"sd-group\">" + esc(group[0]) + '</p><h1>' + esc(s.title) + '</h1><p class="sd-sum">' + esc(s.summary) + '</p></header><p class="sd-lead">' + esc(s.intro) + '</p>'
      + (s.steps?.length ? "<section class=\"strategy-section\"><h2>Paso a paso</h2>" + list("ol", s.steps) + '</section>' : "") + (s.sections || []).map(section).join("")
      + "<section class=\"strategy-section sd-pc\"><h2>Ventajas y limitaciones</h2><div><div class=\"sd-pro\"><h3>Ventajas</h3>" + list("ul", s.pros) + "</div><div class=\"sd-con\"><h3>Limitaciones</h3>" + list("ul", s.cons) + '</div></div></section></article>'
      + '<aside class="sd-side"><div class="sd-box sd-key">' + img(id) + "<div><h2>Lo más importante</h2><p>" + esc(s.takeaway) + '</p></div></div>'
      + (calc ? '<a class="sd-box sd-calc" href="' + href("calculator", calc[0]) + "\"><span>Calculadora</span><b>" + esc(calc[1]) + '</b></a>' : "")
      + (near.length ? "<nav class=\"sd-box sd-near\" aria-label=\"Estrategias parecidas\"><h2>Estrategias parecidas</h2>" + near.map((x) => '<a href="' + href("strategy", x.id) + '">' + esc(x.title) + '</a>').join("") + '</nav>' : "") + '</aside></div>' + note();
  }
  window.OwlStrategies = { ids: items.map((s) => s.id), catalogue, detail, meta: (id) => (id ? { title: byId(id).title, desc: byId(id).summary } : { title: "Estrategias", desc: "Estrategias de apuestas explicadas con sencillez: reglas, ejemplos, ventajas y limitaciones." }) };
})();
