"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "src/app.js"), "utf8");
const css = fs.readFileSync(path.join(root, "src/styles.css"), "utf8");

function renderTip(event, prediction, suggestions) {
  const start = app.indexOf("function totalSetsOver25Selection(");
  const end = app.indexOf("\nfunction sideNumber(", start);
  assert.ok(start >= 0 && end > start, "active strategy tip renderer must exist");
  const source = app.slice(start, end) + "\nglobalThis.__renderTip = strategyTipCard;";
  const context = {
    players: e => e.participants,
    playerDisplay: player => String(player),
    date: e => new Date(e.event_start),
    fmt: () => "11:00",
    tournamentBase: e => e.tournament_name,
    tour: e => e.tour,
    norm: value => String(value || "").toLowerCase(),
    esc: value => String(value ?? "").replace(/[&<>"]/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[ch])),
    strategyMarketLabel: value => String(value).toUpperCase(),
    totalSetsOverOdds: (event, provider) => event.totalSetsOdds?.[provider] ?? null,
    books: [["sts","STS"],["efortuna","eFortuna"],["betclic","Betclic"],["lvbet","LV BET"],["superbet","Superbet"]],
    odd: (e, player, price, provider, side) => '<button data-pick="' + e.event_id + '" data-player="' + player + '" data-price="' + price + '" data-provider="' + provider + '" data-side="' + side + '">' + price.toFixed(2) + '</button>',
    Intl, Date, Number, String, Object,
  };
  vm.runInNewContext(source, context);
  return context.__renderTip(event, prediction, suggestions);
}

test("Types view renders one full-width row for each of up to two strategy suggestions", () => {
  assert.match(app, /suggestions:strategySuggestions\(predictionFor\(event\)\)\.slice\(0,2\)/);
  assert.match(app, /className="matches type-list"/);
  assert.match(css, /\.matches\.type-list\{display:flex;flex-direction:column/);
  assert.match(css, /\.type-card\{display:flex;flex-direction:column/);
  assert.match(css, /\.type-analysis/);
  assert.doesNotMatch(css, /\.strategy-pick\{[^}]*aspect-ratio:1\/1/);
});

test("winner recommendation uses the real main-market price and existing coupon button", () => {
  const event = { event_id:"event-1", participants:["Player A","Player B"], event_start:"2026-12-10T12:00:00Z", tournament_name:"Test Open", tour:"ATP" };
  const prediction = { odds_bookmaker:"sts", market_analysis:{ interpreted_side:"B", main_market_odds:2.35 } };
  const html = renderTip(event,prediction,[{ market:"match_winner", selection:"Player B to win", risk_tier:"medium" }]);
  assert.match(html,/Player A/);
  assert.match(html,/Player B/);
  assert.match(html,/data-pick="event-1"/);
  assert.match(html,/data-player="Player B"/);
  assert.match(html,/data-price="2.35"/);
  assert.match(html,/ANALIZA/);
});

test("unsupported markets never receive a fabricated winner price or coupon action", () => {
  const event = { event_id:"event-2", participants:["Player A","Player B"], event_start:"2026-12-10T12:00:00Z", tournament_name:"Test Open", tour:"WTA" };
  const prediction = { odds_bookmaker:"sts", market_analysis:{ interpreted_side:"A", main_market_odds:1.7 } };
  const html = renderTip(event,prediction,[{ market:"correct_score", selection:"Player A 2:0", risk_tier:"higher" }]);
  assert.match(html,/KURS/);
  assert.match(html,/NIEDOSTĘPNY/);
  assert.doesNotMatch(html,/data-pick=/);
  assert.doesNotMatch(html,/1\.70/);
});

test("same match renders two picks inside one card with a single analysis", () => {
  const event = { event_id:"event-3", participants:["Player A","Player B"], event_start:"2026-12-10T12:00:00Z", tournament_name:"Test Open", tour:"ATP" };
  const prediction = { odds_bookmaker:"sts", market_analysis:{ interpreted_side:"B", main_market_odds:2.1 } };
  const html = renderTip(event,prediction,[
    { market:"total_sets", selection:"Total sets: 3", risk_tier:"medium" },
    { market:"match_winner", selection:"Player B to win", risk_tier:"higher" }
  ]);
  assert.equal((html.match(/<article class="type-card">/g)||[]).length,1);
  assert.equal((html.match(/ANALIZA/g)||[]).length,1);
  assert.match(html,/Powyżej 2.5 seta/);
  assert.match(html,/data-price="2.1"/);
});

test("total sets over 2.5 uses only an actual bookmaker total-sets quote", () => {
  const event = { event_id:"event-4", participants:["Player A","Player B"], event_start:"2026-12-10T12:00:00Z", tournament_name:"Test Open", tour:"ATP", totalSetsOdds:{sts:1.85} };
  const prediction = { odds_bookmaker:"sts", market_analysis:{} };
  const html = renderTip(event,prediction,[{ market:"total_sets", selection:"Total sets: 3", risk_tier:"medium" }]);
  assert.match(html,/1.85/);
  assert.doesNotMatch(html,/KURS<\/span><span class="type-odds-missing">NIEDOSTĘPNY/);
});
