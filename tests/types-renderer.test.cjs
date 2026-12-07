"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { buildTypeRows } = require("../types.js");

const root = path.join(__dirname, "..");
const predictions = JSON.parse(fs.readFileSync(path.join(root, "data/predictions.json"), "utf8")).predictions;
const strategy = JSON.parse(fs.readFileSync(path.join(root, "data/strategies.json"), "utf8"));

function renderTypesHtml(rows) {
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const start = app.indexOf("function renderTypes(){");
  const end = app.indexOf("\nfunction safeRenderSection", start);
  assert.ok(start >= 0 && end > start, "renderTypes function must exist");
  const source = app.slice(start, end) + "\nglobalThis.__renderTypes = renderTypes;";
  const element = { innerHTML: "" };
  const context = {
    S: { predictions, strategy },
    $: id => id === "types-grid" ? element : null,
    buildTypeRows,
    edgeRules: {
      hera: { label: "Hera" }, hades: { label: "Hades" }, zeus: { label: "Zeus" }
    },
    esc: value => String(value ?? "").replace(/[&<>"]/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
    }[ch])),
    Intl, Date, Number, String, Array, Object, Math,
  };
  vm.runInNewContext(source, context);
  context.__renderTypes();
  return element.innerHTML;
}

test("all current strategy allocations render with exact selection and bookmaker", () => {
  const html = renderTypesHtml();
  const expectedRows = buildTypeRows(predictions, strategy.allocations);
  assert.equal((html.match(/<article class="type-card/g) || []).length, expectedRows.length);
  assert.equal(expectedRows.length, 14, "fixture should contain the current 14 active strategy allocations");

  const bookmakerLabels = { sts: "STS", efortuna: "eFortuna", betclic: "Betclic" };
  for (const row of expectedRows) {
    assert.ok(html.includes(row.selection), "missing selection: " + row.selection);
    assert.ok(html.includes("<strong>" + row.odds.toFixed(2) + "</strong>"), "missing odds: " + row.odds);
    const bookmaker = bookmakerLabels[row.oddsSource] || row.oddsSource.toUpperCase();
    assert.ok(html.includes("KURS " + bookmaker), "missing bookmaker: " + bookmaker);
    assert.ok(html.includes(row.match.player_a + " – " + row.match.player_b), "missing match: " + row.match.player_a);
  }
  assert.doesNotMatch(html, /Nie udało się wyświetlić typów/);
});

test("row builder supports all strategy types and skips settled or invalid allocations", () => {
  const rows = buildTypeRows([
    { id: 1, status: "pending", kickoff_utc: "2026-12-08T12:00:00Z", player_a: "Player A", player_b: "Player B", model_favorite_side: "B" },
    { id: 2, status: "settled", kickoff_utc: "2026-12-08T13:00:00Z", player_a: "Player C", player_b: "Player D" },
  ], {
    "1": {
      hera: { odds: 1.9, oddsSource: "sts", selection: "Player B to win" },
      hades: { odds: 2.1, oddsSource: "efortuna", selection: "Total sets: 3" },
      zeus: { odds: 3.2, oddsSource: "betclic", selection: "Player B 2:0" },
    },
    "2": { hera: { odds: 2.0, oddsSource: "sts", selection: "Settled pick" } },
  });
  assert.deepEqual(rows.map(row => row.key).sort(), ["hades", "hera", "zeus"]);
  assert.deepEqual(rows.map(row => row.oddsSource).sort(), ["betclic", "efortuna", "sts"]);
  assert.equal(rows.find(row => row.key === "hera").selection, "Player B to win");
  assert.equal(rows.find(row => row.key === "hades").selection, "Total sets: 3");
});
