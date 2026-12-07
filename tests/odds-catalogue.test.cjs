"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadCatalogueRenderer() {
  let source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  source = source.replace(/\nload\(\);\s*window\.setInterval\([\s\S]*?\);\s*$/, "\n");
  source += "\nglobalThis.__catalogueHelpers = { renderCatalogueMarkets, selectCatalogueWinnerMarket, catalogueWinnerOutcome, detailMarketGroups, renderMarketGroup, findEventModelPrediction, setPredictions: items => { S.predictions = items; } };";
  const document = {
    documentElement: { dataset: {} },
    body: { classList: { add: () => {}, remove: () => {}, toggle: () => {} } },
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    visibilityState: "visible",
  };
  const storage = { getItem: () => null, setItem: () => {} };
  const window = { setInterval: () => 0 };
  const context = {
    document, window, localStorage: storage, sessionStorage: storage,
    console, Intl, Date, Set, Map, Object, Array, String, Number, Math,
  };
  vm.runInNewContext(source, context, { filename: "app.js" });
  return context.__catalogueHelpers;
}

test("catalogue panel renders approved markets independently for each bookmaker", () => {
  const render = loadCatalogueRenderer().renderCatalogueMarkets;
  const html = render({
    bookmakers: {
      betfan: { markets: [{
        id: "tg-22.5", name: "Łączna liczba gemów", specifiers: { line: "22.5" },
        outcomes: [{ name: "Over", odds: 1.85 }, { name: "Under", odds: 2.05 }],
      }] },
      superbet: { markets: [{
        id: "winner", name: "Zwycięzca",
        outcomes: [{ name: "Player A", odds: 1.7 }, { name: "Player B", odds: 2.1 }],
      }] },
      sts: { markets: [{
        id: "winner", name: "Match Winner",
        outcomes: [{ name: "Player A", odds: 1.72 }, { name: "Player B", odds: 2.2 }],
      }] },
      efortuna: { markets: [] },
    },
  });
  assert.match(html, /Pełna oferta bukmacherska/);
  assert.match(html, /BETFAN/i);
  assert.match(html, /Superbet/i);
  assert.match(html, /STS/);
  assert.doesNotMatch(html, /eFortuna/);
  assert.match(html, /22\.5/);
  assert.match(html, /1\.85/);
  assert.match(html, /2\.05/);
  assert.match(html, /Player A/);
});

test("catalogue panel safely escapes provider, market and outcome labels", () => {
  const render = loadCatalogueRenderer().renderCatalogueMarkets;
  const html = render({
    bookmakers: {
      sts: { markets: [{
        id: "score", name: "<img src=x onerror=alert(1)>",
        outcomes: [{ name: "<script>alert(1)</script>", odds: 3.1 }],
      }] },
    },
  });
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;img/);
  assert.match(html, /&lt;script&gt;/);
});

test("match list depends on Neon catalogue while bookmaker quotes are optional enrichment", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(source, /fetchJsonWithTimeout\(/);
  assert.match(source, /odds\/catalogue/);
  assert.match(source, /const cataloguePromise=/);
  assert.match(source, /const quotesPromise=/);
  assert.match(source, /S\.databaseUpcoming=catalogueEvents\.map\(event=>/);
  assert.match(source, /quotesPromise\.then\(live=>/);
  assert.match(source, /source:"neondb"/);
  assert.match(source, /renderCatalogueMarkets\(event\)/);
  assert.match(source, /function renderCoupon\(/);
  assert.match(source, /couponOddsButton\(/);
});


test("match catalogue renderer keeps mapped rows as an array before grouping", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(source, /const matchRows=rows\.map\(e=>\{/);
  assert.match(source, /const groupedTournaments=new Map\(\);\s*matchRows\.forEach\(match=>\{/);
  assert.doesNotMatch(source, /const matchRows=rows\.map\(e=>\{[\s\S]*?\}\)\.join\(" "\);\s*\n\s*const groupedTournaments/);
});

test("redesign-removed summary and predictions containers do not abort rendering", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(source, /const setText=\(id,value\)=>\{const node=\$\(id\);if\(node\)node\.textContent=value\}/);
  assert.match(source, /function renderPredictions\(\)\{\s*const predictionsRoot=\$\("predictions"\);if\(!predictionsRoot\)return;/);
});

test("main winner market is selected from catalogue and exposed as a detail category", () => {
  const render = loadCatalogueRenderer;
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(source, /const catalogueMarket=selectCatalogueWinnerMarket\(e\.bookmakers\?\.\[provider\]\)/);
  assert.match(source, /marketKind==="match_winner"\?"winner":marketKind==="total_sets"\?"sets":marketKind==="total_games"\?"games":marketKind==="correct_score"\?"set-score"/);
  assert.match(source, /return \["winner","sets","games","set-score"\]/);
});

test("winner outcome values map to the corresponding event participant", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(source, /function catalogueWinnerOutcome\(event,market,player,playerIndex\)/);
  assert.match(source, /playerIndex===0\?/);
  assert.match(source, /function renderCatalogueWinnerOdd\(/);
  assert.match(source, /catalogueWinnerOutcome\(e,catalogueMarket,player,index\)/);
});


test("canonical market kinds map to the four visible detail tabs", () => {
  const { detailMarketGroups } = loadCatalogueRenderer();
  const event = { participants: ["Player A", "Player B"], bookmakers: {
    betclic: { markets: [
      { id: "mw", kind: "match_winner", name: "Zwycięzca meczu", outcomes: [{ name: "Player A", odds: 1.5 }, { name: "Player B", odds: 2.5 }] },
      { id: "ts", kind: "total_sets", name: "Set market", specifiers: { line: "2.5" }, outcomes: [{ name: "Over", odds: 2.1 }, { name: "Under", odds: 1.7 }] },
      { id: "tg", kind: "total_games", name: "Games market", specifiers: { line: "22.5" }, outcomes: [{ name: "Over 22.5", odds: 1.9 }, { name: "Under 22.5", odds: 1.9 }] },
      { id: "cs", kind: "correct_score", name: "Score market", outcomes: [{ name: "2 - 0", odds: 2.2 }, { name: "2 - 1", odds: 3.2 }] },
      { id: "pt", kind: "total_games", source_market_kind: "player_total", name: "Player games", specifiers: { line: "5.5", player: "Player A" }, outcomes: [{ name: "Over", odds: 1.9 }, { name: "Under", odds: 1.9 }] }
    ]}
  }};
  const keys = detailMarketGroups(event).map(group => group.key);
  assert.equal(keys.join(","), "winner,sets,games,set-score");
});

test("winner outcomes are aligned to canonical participant order, not provider outcome order", () => {
  const { catalogueWinnerOutcome } = loadCatalogueRenderer();
  const event = { home_player: "Player A", away_player: "Player B", participants: ["Player A", "Player B"] };
  const market = { outcomes: [{ name: "2", odds: 2.4 }, { name: "1", odds: 1.6 }] };
  assert.equal(catalogueWinnerOutcome(event, market, "Player A", 0).odds, 1.6);
  assert.equal(catalogueWinnerOutcome(event, market, "Player B", 1).odds, 2.4);
});

test("winner details show canonical player labels and mapped odds", () => {
  const { detailMarketGroups, renderMarketGroup } = loadCatalogueRenderer();
  const event = { home_player: "Player A", away_player: "Player B", participants: ["Player A", "Player B"], bookmakers: {
    sts: { markets: [{ kind: "match_winner", name: "Zwycięzca meczu", outcomes: [{ name: "2", odds: 2.4 }, { name: "1", odds: 1.6 }] }] }
  }};
  const group = detailMarketGroups(event).find(item => item.key === "winner");
  const html = renderMarketGroup(group, "all", event);
  assert.match(html, /Player A/);
  assert.match(html, /Player B/);
  assert.match(html, /1\.60/);
  assert.match(html, /2\.40/);
});



test("winner mapping normalizes Superbet suffixes and reversed provider name order", () => {
  const { catalogueWinnerOutcome } = loadCatalogueRenderer();
  const event = { home_player: "Seong Chan Hong", away_player: "Corban Crowther", participants: ["Seong Chan Hong", "Corban Crowther"] };
  const market = { outcomes: [{ name: "Corban Crowther wygra", odds: 7.8 }, { name: "Hong Seongchan wygra", odds: 1.01 }] };
  assert.equal(catalogueWinnerOutcome(event, market, "Seong Chan Hong", 0).odds, 1.01);
  assert.equal(catalogueWinnerOutcome(event, market, "Corban Crowther", 1).odds, 7.8);
});


test("detail market grouping excludes LVBet player-specific totals", () => {
  const { detailMarketGroups } = loadCatalogueRenderer();
  const event = { bookmakers: { lvbet: { markets: [{
    kind: "total_games",
    source_market_kind: "Zakłady specjalne na zawodników",
    name: "Gracz 2 - Suma gemów",
    label: "player 2 total games",
    specifiers: { line: 12.5 },
    outcomes: [{ name: "Powyżej 12,5", odds: 1.8 }, { name: "Poniżej 12,5", odds: 1.9 }]
  }] } } };
  assert.equal(detailMarketGroups(event).length, 0);
});


test("model prediction links by canonical event UUID before comparing player names", () => {
  const { findEventModelPrediction, setPredictions } = loadCatalogueRenderer();
  const prediction = {
    id: 501,
    provider: "tennis_events",
    provider_match_id: "canonical-event-uuid",
    player_a: "Different source spelling A",
    player_b: "Different source spelling B",
    kickoff_utc: "2026-12-08T10:00:00Z",
    model_probability_a: 0.41,
    model_probability_b: 0.59,
  };
  setPredictions([prediction]);
  const event = {
    event_id: "canonical-event-uuid",
    home_player: "Canonical Player A",
    away_player: "Canonical Player B",
    event_start: "2026-12-08T10:00:00Z",
  };
  assert.equal(findEventModelPrediction(event).id, 501);
});
