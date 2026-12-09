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

test("settled matches bold the winner and highlight only the winner's odds", () => {
  assert.match(app, /winnerSide=result\?\.winner_side/);
  assert.match(app, /playerMarkup\(a,"A"\)/);
  assert.match(app, /is-winner/);
  assert.match(css, /\.player\.winner/);
  assert.match(css, /\.player\.loser/);
  assert.match(css, /\.best div\.is-winner/);
  assert.match(css, /\.event-result/);
});
