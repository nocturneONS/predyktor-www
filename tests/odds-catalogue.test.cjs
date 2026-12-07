"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadCatalogueRenderer() {
  let source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  source = source.replace(/\nload\(\);\s*window\.setInterval\([\s\S]*?\);\s*$/, "\n");
  source += "\nglobalThis.__catalogueHelpers = { renderCatalogueMarkets, selectCatalogueWinnerMarket, catalogueWinnerOutcome, detailMarketGroups };";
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
  return context.__catalogueHelpers.renderCatalogueMarkets;
}

test("catalogue panel renders approved markets independently for each bookmaker", () => {
  const render = loadCatalogueRenderer();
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
  const render = loadCatalogueRenderer();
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
  assert.match(source, /market\.kind==="match_winner"\?"winner":detailMarketCategory\(name\)/);
  assert.match(source, /return \["winner","sets","games"\]/);
});

test("winner outcome values map to the corresponding event participant", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(source, /function catalogueWinnerOutcome\(event,market,player,playerIndex\)/);
  assert.match(source, /playerIndex===0\?/);
  assert.match(source, /function renderCatalogueWinnerOdd\(/);
  assert.match(source, /catalogueWinnerOutcome\(e,catalogueMarket,player,index\)/);
});
