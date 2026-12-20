"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "src", "admin-console-markup.js"), "utf8");
const js = fs.readFileSync(path.join(__dirname, "..", "admin.js"), "utf8");

// 20.12.2026 (decyzja właściciela): usunięte zakładki „Historia typów” (Zeus) i „Monitoring modeli”.
test("admin panel has no Zeus history and no model comparison tabs", () => {
  assert.doesNotMatch(html, /data-view="(picks|models)"/);
  assert.doesNotMatch(html, /id="view-(picks|models)"/);
  assert.doesNotMatch(js, /loadZeusHistory|loadModelMonitoring|\/admin\/strategy-picks|\/admin\/model-monitoring/);
});
