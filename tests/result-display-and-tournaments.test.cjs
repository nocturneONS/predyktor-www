"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const app = fs.readFileSync(path.join(__dirname, "..", "src", "app.js"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "..", "src", "styles.css"), "utf8");

test("tournament headers ignore generic tour labels and map known event names", () => {
  assert.match(app, /function meaningfulTournamentName/);
  assert.match(app, /TOURNAMENT_NAME_ALIASES/);
  assert.match(app, /\["kjobenhavn open","Copenhagen Challenger"\]/);
  assert.match(app, /\["bangkok open 3","Nonthaburi Challenger"\]/);
  assert.match(app, /\["nonthaburi 3 challenger","Nonthaburi Challenger"\]/);
  assert.match(app, /\["atp challenger kopenhaga","Copenhagen Challenger"\]/);
  assert.match(app, /calendarId&&calendarName\?"calendar:"/);
});

test("match rows show two player-aligned rows with set count and per-set games", () => {
  assert.match(app, /function parseMatchSetScore/);
  assert.match(app, /scoreLine\("a"\)/);
  assert.match(app, /scoreLine\("b"\)/);
  assert.match(app, /sets-won/);
  assert.match(app, /set-games/);
  assert.match(app, /predictionLine\(probabilityA,"a"\)/);
  assert.match(app, /predictionLine\(probabilityB,"b"\)/);
  assert.match(app, /prediction-bars/);
  assert.match(css, /grid-template-rows:repeat\(2,minmax\(23px,auto\)\)/);
  assert.match(css, /grid-row:1\/3/);
  assert.match(css, /\.player\.winner/);
  assert.match(css, /\.player\.loser/);
  assert.doesNotMatch(app, /is-winner|event-result/);
});

test("tie-break points are parsed only for 7-6 or 6-7 sets and shown smaller beside that set", () => {
  assert.match(app, /tbA/);
  assert.match(app, /tbB/);
  assert.match(app, /pair\.a===7&&pair\.b===6/);
  assert.match(app, /pair\.a===6&&pair\.b===7/);
  assert.match(app, /tiebreak-score/);
  assert.match(app, /set\.tieBreak\[0\]/);
  assert.doesNotMatch(app, /set\.tieBreak\[0\].*set\.tieBreak\[1\]/);
  assert.match(app, /set-games-list/);
  assert.match(css, /\.tiebreak-score\{font:7px/);
});

test("yesterday cards hide details and standalone tie-break tokens are consumed", () => {
  assert.match(app, /canExpand=state\.day!==-1/);
  assert.match(app, /canExpand\?/);
  assert.match(app, /pair\.tbA=Number\(matches\[i\+1\]\[1\]\)/);
  assert.match(app, /i\+\+/);
  assert.match(css, /\.match-row \.best\{grid-row:1\/3;align-self:center/);
});


test("detail market tabs persist when the match list is rendered again", () => {
  assert.match(app, /detailTabs:new Map\(\),marketTabs:new Map\(\)/);
  assert.match(app, /state\.detailTabs\.get\(eid\(e\)\)/);
  assert.match(app, /state\.marketTabs\.get\(eid\(e\)\)/);
  assert.match(app, /state\.marketTabs\)\.set\(eventKey,key\)/);
});

test("total sets keeps bookmaker logos in the final column and hides player game totals", () => {
  assert.match(app, /data-market-provider/);
  assert.match(app, /<th class="bookmaker-cell">Bukmacher/);
  assert.ok(app.includes('<th>Powyżej</th><th>Poniżej</th><th class="bookmaker-cell">Bukmacher</th>'));
  const centeredHeaderRules = css.slice(css.indexOf("/* Keep all market table column headings centered"));
  assert.ok(centeredHeaderRules.includes(".details-markets .odds-table thead th"));
  assert.ok(centeredHeaderRules.includes("text-align:center"));
  assert.match(app, /oddsMovementFromQuote/);
  assert.match(app, /data-odds-tooltip/);
  assert.match(app, /market\.market_name/);
  assert.match(app, /hasPlayerName\(nameA\)\|\|hasPlayerName\(nameB\)/);
  assert.match(app, /player_name.*participant_name.*competitor_name/);
  assert.match(app, /best-price/);
  assert.match(app, /in-coupon/);
});


test("yesterday history includes archive-only completed events and void result rows", () => {
  assert.match(app, /const archiveHistoryEvents = \(settledArchive\.matches \|\| \[\]\)/);
  assert.match(app, /!historyEventIds\.has\(String\(match\.provider_match_id\)\)/);
  assert.match(app, /state\.events = state\.events\.concat\(historyEvents, archiveHistoryEvents\)/);
  assert.match(app, /result_type: match\.result_type \|\| "regular"/);
  assert.match(app, /state\.settledByEventId = new Map\(\(settledArchive\.matches \|\| \[\]\)/);
});
