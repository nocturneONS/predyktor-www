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
  assert.equal((html.match(/<article class="type-card/g) || []).length, 9);
  const expected = [
    ["Robert Strombachs to win", "1.90"],
    ["Anton Shepp to win", "2.30"],
    ["Petr Bar Biryukov to win", "1.90"],
    ["Juan Cruz Martin Manzano to win", "2.70"],
    ["Yannik Kelm to win", "1.85"],
    ["Benjamin Willwerth to win", "3.00"],
    ["Lorenzo Joaquin Rodriguez to win", "2.00"],
    ["Pedro Sakamoto to win", "2.35"],
    ["Juan Sebastian Osorio to win", "1.90"],
  ];
  for (const [selection, odds] of expected) {
    assert.ok(html.includes(selection), "missing selection: " + selection);
    assert.ok(html.includes("<strong>" + odds + "</strong>"), "missing odds: " + odds);
  }
  assert.equal((html.match(/KURS STS/g) || []).length, 9);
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
