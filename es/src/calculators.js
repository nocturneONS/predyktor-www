// Kalkulatory (właściciel, 27.12.2026, 19:47 i 22:16). Wszystko liczy się w przeglądarce, niczego nie zapisujemy ani nie wysyłamy.
(() => {
  "use strict";
  const LOCALE = "es-ES", POINT = (1.5).toLocaleString(LOCALE).includes(".");
  // ---------- rachunki, bez strony (testy: tests/calculators.test.cjs) ----------
  /** Liczba wpisana ręcznie: spacje, przecinek lub kropka. */
  const parseNum = (text, point = POINT) => {
    let s = String(text ?? "").replace(/[\s\u00a0\u202f%]/g, "").replace(/−/g, "-");
    if (point) s = s.replace(/,(?=\d{3}(\D|$))/g, "").replace(",", "."); else if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
  };
  /** Kurs w dowolnym zapisie: 1,85, 17/20 albo −118. Zwraca kurs dziesiętny. */
  const parseOdds = (text, format = "dec", point = POINT) => {
    const s = String(text ?? "").replace(/\s/g, "").replace(/−/g, "-"), frac = /^(\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)$/.exec(s);
    let n = null;
    if (frac) n = 1 + Number(frac[1].replace(",", ".")) / Number(frac[2].replace(",", "."));
    else if (/^[+-]\d+$/.test(s) || (format === "american" && /^\d{3,}$/.test(s))) { const v = Number(s); n = v >= 100 ? 1 + v / 100 : v <= -100 ? 1 + 100 / -v : null; }
    else if (!/^[+-]/.test(s)) n = parseNum(s, point);
    return Number.isFinite(n) && n > 1 && n <= 100000 ? n : null;
  };
  const net = (odds, tax) => odds * (1 - tax / 100);
  const margin = (odds) => { const sum = odds.reduce((a, o) => a + 1 / o, 0); return { margin: sum - 1, payout: 1 / sum, fair: odds.map((o) => ({ odds: o * sum, chance: 1 / o / sum })) }; };
  const value = (odds, chance, stake, tax) => { const o = net(odds, tax), ev = chance * o - 1; return { ev, amount: ev * stake, breakEven: 1 / o, minOdds: 1 / chance / (1 - tax / 100) }; };
  const kelly = (bank, odds, chance, part, tax) => { const o = net(odds, tax), full = o > 1 ? (chance * o - 1) / (o - 1) : -1, share = Math.max(0, full) * part; return { edge: chance * o - 1, full, share, stake: bank * share }; };
  const arbitrage = (total, odds, tax) => { const o = odds.map((x) => net(x, tax)), sum = o.reduce((a, x) => a + 1 / x, 0); return { sum, stakes: o.map((x) => total / x / sum), payout: total / sum, profit: total / sum - total, roi: 1 / sum - 1 }; };
  const accumulator = (stake, odds, tax) => { const total = odds.reduce((a, o) => a * o, 1), payout = stake * net(total, tax); return { total, payout, profit: payout - stake, chance: 1 / total }; };

  // ---------- strona ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const nf = (v, min = 2, max = min) => new Intl.NumberFormat(LOCALE, { minimumFractionDigits: min, maximumFractionDigits: max }).format(Object.is(v, -0) || Math.abs(v) < 0.5 / 10 ** max ? 0 : v).replace("-", "−");
  const money = (v) => nf(v), pct = (v, d = 1) => nf(v * 100, d) + "%", signed = (v, f) => (v > 0 ? "+" : "") + f(v), tone = (v) => (v > 0.00001 ? "up" : v < -0.00001 ? "down" : "");
  let H = { fractional: (n) => n.toFixed(2), odd: (n) => n.toFixed(2), format: "dec", href: (kind, id) => "#" + kind + (id ? "-" + id : "") }, current = null; const hash = H.href;
  const CALC = [
    { id: "odds-converter", name: "Conversor de cuotas", about: "La misma cuota en tres formatos y la probabilidad que implica.", how: "La probabilidad de la cuota es 1 dividido entre la cuota decimal. Incluye el margen de la casa, así que la probabilidad real suele ser algo menor." },
    { id: "margin", name: "Margen de la casa", about: "Cuánto se queda la casa de apuestas y cuál sería la cuota justa.", how: "Sumamos las probabilidades de todas las cuotas. Lo que supera el 100% es el margen. Para las cuotas justas lo repartimos en proporción entre todos los resultados.", odds: ["Resultado", 2, 6], strategy: "value-betting" },
    { id: "expected-value", name: "Valor esperado", about: "Si una apuesta compensa con tu estimación de la probabilidad.", how: "Probabilidad por cuota, menos 1. El resultado vale lo que valga tu estimación: si es demasiado optimista, la apuesta dará pérdidas.", strategy: "value-betting" },
    { id: "kelly", name: "Apuesta de Kelly", about: "Qué parte del presupuesto apostar cuando tienes ventaja.", how: "Probabilidad por cuota menos 1, dividido entre cuota menos 1. La apuesta completa hace oscilar mucho el presupuesto, por eso se suele usar la mitad o un cuarto.", strategy: "kelly-criterion" },
    { id: "arbitrage", name: "Surebet", about: "Cómo repartir el importe entre distintas casas de apuestas.", how: "Si las probabilidades de las cuotas suman menos del 100%, cada resultado da el mismo beneficio. Las cuotas cambian rápido, así que revísalas todas antes de hacer la primera apuesta.", odds: ["Resultado", 2, 6], strategy: "arbitrage-betting" },
    { id: "accumulator", name: "Apuesta combinada", about: "Cuota total y ganancia de varias apuestas en un solo boleto.", how: "Multiplicamos todas las cuotas. Con cada apuesta añadida se multiplica también el margen de la casa, y un solo fallo pierde todo el boleto.", odds: ["Apuesta", 2, 12] },
  ];
  // Wartości na start to przykład. Zostają do zamknięcia karty.
  const S = { "odds-converter": { odds: [1.85] }, margin: { odds: [1.85, 1.95] }, "expected-value": { odds: [2.1], chance: 52, stake: 100, tax: 0 }, kelly: { odds: [2.1], chance: 52, bank: 1000, part: 0.5, tax: 0 },
    arbitrage: { odds: [2.1, 2.05], stake: 100, tax: 0 }, accumulator: { odds: [1.5, 1.8, 2], stake: 10, tax: 0 } };
  // Kurs dziesiętny z kropką, jak na całej stronie; trzecie miejsce tylko, gdy jest.
  const dec = (n) => n.toFixed(3).replace(/0$/, ""), shown = (n) => (H.format === "dec" ? dec(n) : H.odd(n));
  const field = (key, label, value, hint = "") => '<label class="calc-f"><span>' + esc(label) + '</span><input type="text" autocomplete="off" inputmode="' + (/^odds/.test(key) && H.format !== "dec" ? "text" : "decimal") + '" data-calc="' + key + '" value="' + esc(value) + '">' + (hint ? '<small>' + esc(hint) + '</small>' : "") + '</label>';
  const plain = (v) => nf(v, 0, 2);
  const taxField = (s) => field("tax", "Impuesto sobre el importe (%)", plain(s.tax), "Pon 0 si tu casa de apuestas no lo cobra.");
  function inputs(c, s) {
    const list = c.odds, one = () => field("odds0", "Cuota", shown(s.odds[0]));
    const many = !list ? "" : '<div class="calc-odds">' + s.odds.map((o, i) => '<div class="calc-row">' + field("odds" + i, list[0] + " " + (i + 1), o === null ? "" : shown(o))
      + (s.odds.length > list[1] ? '<button class="calc-x" type="button" data-calc-del="' + i + '" aria-label="' + esc("Quitar") + " " + (i + 1) + '">×</button>' : "") + '</div>').join("") + '</div>'
      + (s.odds.length < list[2] ? '<button class="calc-add" type="button" data-calc-add>' + esc("+ Añadir") + '</button>' : "");
    if (c.id === "odds-converter") return one();
    if (c.id === "margin") return many;
    if (c.id === "expected-value") return one() + field("chance", "Tu estimación de la probabilidad (%)", plain(s.chance)) + field("stake", "Apuesta", plain(s.stake)) + taxField(s);
    if (c.id === "kelly") return field("bank", "Presupuesto de juego", plain(s.bank)) + one() + field("chance", "Tu estimación de la probabilidad (%)", plain(s.chance))
      + '<div class="calc-f"><span id="calc-part">' + esc("Parte de la apuesta de Kelly") + '</span><div class="calc-seg" role="group" aria-labelledby="calc-part">' + [[1, "Completa"], [0.5, "Mitad"], [0.25, "Cuarto"]].map(([v, t]) => '<button type="button" data-calc-part="' + v + '" aria-pressed="' + (s.part === v) + '">' + esc(t) + '</button>').join("") + '</div></div>' + taxField(s);
    if (c.id === "arbitrage") return field("stake", "Importe total", plain(s.stake)) + many + taxField(s);
    return field("stake", "Apuesta", plain(s.stake)) + many + taxField(s);
  }
  const big = (label, value, cls = "", note = "") => '<div class="calc-big"><span>' + esc(label) + '</span><b class="' + cls + '">' + esc(value) + '</b>' + (note ? '<p>' + esc(note) + '</p>' : "") + '</div>';
  const rows = (list) => '<dl class="calc-dl">' + list.map(([k, v, cls]) => '<div><dt>' + esc(k) + '</dt><dd class="' + (cls || "") + '">' + esc(v) + '</dd></div>').join("") + '</dl>';
  function result(c, s) {
    const bad = s.odds.some((o) => o === null) || ["chance", "stake", "tax", "bank"].some((k) => k in s && s[k] === null);
    if (bad) return '<p class="calc-wait">' + esc("Rellena todos los campos. La cuota debe ser mayor que 1 y la probabilidad estar entre 0 y 100%.") + '</p>';
    if (c.id === "odds-converter") { const o = s.odds[0]; return big("Probabilidad de la cuota", pct(1 / o)) + rows([["Decimal", dec(o)], ["Fraccionaria", H.fractional(o)], ["Americana", o >= 2 ? "+" + Math.round((o - 1) * 100) : "−" + Math.round(100 / (o - 1))]]); }
    if (c.id === "margin") {
      const r = margin(s.odds), none = r.margin < 0;
      return big("Margen", pct(r.margin, 2), none ? "up" : "", none ? "Las probabilidades suman menos del 100%. Podría ser una surebet." : "") + rows([["Retorno para los jugadores", pct(r.payout, 2)], ...r.fair.map((f, i) => ["Cuota justa" + " " + (i + 1), H.odd(f.odds) + " (" + pct(f.chance) + ")"])]);
    }
    if (c.id === "expected-value") {
      const r = value(s.odds[0], s.chance / 100, s.stake, s.tax);
      return big("Valor esperado", signed(r.ev, (v) => pct(v)), tone(r.ev), r.ev > 0 ? "Compensa si tu estimación de la probabilidad es acertada." : "No compensa con esta estimación de la probabilidad.")
        + rows([["Media por apuesta", signed(r.amount, money), tone(r.amount)], ["La cuota compensa desde una probabilidad de", pct(r.breakEven)], ["Cuota mínima que compensa", H.odd(r.minOdds)]]);
    }
    if (c.id === "kelly") {
      const r = kelly(s.bank, s.odds[0], s.chance / 100, s.part, s.tax);
      return big("Apuesta", money(r.stake), "", r.full > 0 ? "" : "Con esta estimación no tienes ventaja, así que sale 0.") + rows([["Parte del presupuesto", pct(r.share, 2)], ["Tu ventaja", signed(r.edge, (v) => pct(v)), tone(r.edge)], ["Apuesta de Kelly completa", pct(Math.max(0, r.full), 2)]]);
    }
    if (c.id === "arbitrage") {
      const r = arbitrage(s.stake, s.odds, s.tax), yes = r.profit > 0;
      return big(yes ? "Beneficio con cualquier resultado" : "Esto no es una surebet", signed(r.profit, money), tone(r.profit), yes ? "" : "Con estas cuotas cualquier resultado da pérdidas.") + rows([...r.stakes.map((v, i) => ["Importe al resultado" + " " + (i + 1), money(v)]), ["Pago", money(r.payout)], ["Rendimiento del importe", signed(r.roi, (v) => pct(v, 2)), tone(r.roi)], ["Suma de probabilidades", pct(r.sum, 2)]]);
    }
    const r = accumulator(s.stake, s.odds, s.tax);
    return big("Posible ganancia", money(r.payout)) + rows([["Cuota total", H.odd(r.total)], ["Beneficio neto", signed(r.profit, money), tone(r.profit)], ["Probabilidad de la cuota", pct(r.chance, r.chance < 0.01 ? 2 : 1)]]);
  }
  const root = () => document.getElementById("calculators-view");
  const draw = () => { const out = root()?.querySelector("#calc-out"); if (out) out.innerHTML = result(current, S[current.id]); };
  const body = (c) => '<h2>' + esc(c.name) + '</h2><p class="calc-about">' + esc(c.about) + '</p><div class="calc-cols"><form class="calc-in" novalidate>' + inputs(c, S[c.id]) + '</form><div class="calc-out" id="calc-out" role="status" aria-live="polite" aria-label="' + esc("Resultado") + '">' + result(c, S[c.id]) + '</div></div>'
    + '<div class="calc-how"><h3>' + esc("Cómo lo calculamos") + '</h3><p>' + esc(c.how) + '</p>' + (c.strategy ? '<a href="' + H.href("strategy", c.strategy) + '">' + esc("Leer sobre esta estrategia") + '</a>' : "") + '</div>';
  const find = (id) => CALC.find((c) => c.id === id) || CALC[0];
  /** Cała sekcja jako HTML. Ten sam kod buduje strony dla wyszukiwarek (tools/build-i18n.mjs). */
  const markup = (id) => { const now = find(id); return '<h1 class="me-h">' + esc("Calculadoras") + '</h1><div class="calc"><nav class="calc-nav" aria-label="' + esc("Calculadoras") + '">' + CALC.map((c) => '<a href="' + H.href("calculator", c.id) + '"' + (c === now ? ' aria-current="page"' : "") + '>' + esc(c.name) + '</a>').join("") + '</nav><div class="calc-panel" id="calc-panel">' + body(now) + '</div></div>'
    + '<p class="calc-note">' + esc("La calculadora solo muestra el resultado del cálculo. No predice el partido ni garantiza beneficios.") + '</p>'; };
  function panel(focus) { root().querySelector("#calc-panel").innerHTML = body(current); if (focus) root().querySelector('[data-calc="' + focus + '"]')?.focus(); }
  function show(id, helpers) { Object.assign(H, { href: hash }, helpers); current = find(id); const view = root(); if (view) view.innerHTML = markup(id); }
  const LIMIT = { chance: (v) => v > 0 && v < 100, tax: (v) => v >= 0 && v < 100, stake: (v) => v > 0, bank: (v) => v > 0 };
  document.addEventListener("input", (e) => {
    const key = e.target.dataset?.calc; if (!key || !current) return; const s = S[current.id], odds = /^odds(\d+)$/.exec(key); let v;
    if (odds) s.odds[Number(odds[1])] = v = parseOdds(e.target.value, H.format);
    else { v = parseNum(e.target.value); if (v !== null && !LIMIT[key](v)) v = null; s[key] = v; }
    if (v === null) e.target.setAttribute("aria-invalid", "true"); else e.target.removeAttribute("aria-invalid"); draw();
  });
  document.addEventListener("submit", (e) => { if (e.target.closest?.(".calc-in")) e.preventDefault(); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-calc-add],[data-calc-del],[data-calc-part]"); if (!b || !current) return; const s = S[current.id], d = b.dataset;
    if ("calcAdd" in d) { s.odds.push(current.id === "accumulator" ? 1.5 : null); panel("odds" + (s.odds.length - 1)); }
    else if (d.calcDel) { s.odds.splice(Number(d.calcDel), 1); panel("odds" + Math.min(Number(d.calcDel), s.odds.length - 1)); }
    else { s.part = Number(d.calcPart); root().querySelectorAll("[data-calc-part]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); draw(); }
  });
  window.OwlCalc = { show, page: (id, href) => { H.href = href; return markup(id); }, meta: (id) => (id ? { title: find(id).name, desc: find(id).about + " " + find(id).how } : { title: "Calculadoras", desc: "Calculadoras de apuestas: conversor de cuotas, margen, valor esperado, apuesta de Kelly, surebet y apuesta combinada." }), ids: CALC.map((c) => c.id), math: { parseNum, parseOdds, margin, value, kelly, arbitrage, accumulator } };
})();
