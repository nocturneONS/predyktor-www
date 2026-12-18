"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "src", "admin-console-markup.js"), "utf8");
const js = fs.readFileSync(path.join(__dirname, "..", "admin.js"), "utf8");

test("admin navigation exposes the model monitoring view", () => {
  assert.match(html, /data-view="models"[^>]*>[^<]*<span>[^<]*<\/span>\s*Monitoring modeli/);
  assert.match(html, /id="view-models"/);
  assert.match(js, /models:\s*"Monitoring modeli"/);
  assert.match(js, /if\s*\(name\s*===\s*"models"\)\s*loadModelMonitoring\(\)/);
});

test("monitoring view provides segment and metric filters plus daily chart and table", () => {
  for (const id of [
    "model-monitoring-segment",
    "model-monitoring-metric",
    "model-monitoring-refresh",
    "model-monitoring-status",
    "model-monitoring-summary",
    "model-monitoring-chart",
    "model-monitoring-table"
  ]) assert.match(html, new RegExp('id="' + id + '"'));

  for (const segment of ["ALL", "ATP", "CHALLENGER", "WTA"]) {
    assert.match(html, new RegExp('value="' + segment + '"'));
  }
  for (const metric of ["accuracy_50pct", "log_loss", "brier_score"]) {
    assert.match(html, new RegExp('value="' + metric + '"'));
  }
});

test("monitoring reads the admin endpoint and handles not-ready and empty states", () => {
  assert.match(js, /api\("\/admin\/model-monitoring\?segment="/);
  assert.match(js, /if\s*\(!data\.ready\)/);
  assert.match(js, /if\s*\(!rows\.length\)/);
  assert.match(js, /comparison_policy/);
});

test("daily comparison renders both model series and all requested metrics", () => {
  assert.match(js, /label:\s*"ML v1 — obecny"/);
  assert.match(js, /label:\s*"ML v2 — nowy"/);
  for (const metric of ["accuracy_50pct", "log_loss", "brier_score"]) {
    assert.ok(js.includes(metric), "missing metric " + metric);
  }
  assert.match(html, /Dzienna tabela porównawcza/);
  assert.match(js, /aggregateMonitoringRows/);
});
