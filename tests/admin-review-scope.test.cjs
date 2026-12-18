"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "src", "admin-console-markup.js"), "utf8");
const admin = fs.readFileSync(path.join(__dirname, "..", "admin.js"), "utf8");

test("Admin review queues expose current, historical, future and all scopes", () => {
  for (const id of ["identity-scope", "fixture-review-scope", "archive-review-scope"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /value="active">Bieżące/);
  assert.match(html, /value="history">Historyczne/);
  assert.match(html, /value="future">Przyszłe/);
  assert.match(html, /value="all">Wszystkie/);
});

test("Admin defaults review queues to active scope but preserves access to history", () => {
  assert.match(admin, /function reviewScopeMatches\(scheduledAt,createdAt,scope\)/);
  assert.match(admin, /scope==="active"/);
  assert.match(admin, /scope==="history"/);
  assert.match(admin, /scope==="future"/);
  assert.match(admin, /r\.source_context\?\.fixture\?\.scheduled_at/);
  assert.match(admin, /r\.observed_fixture\?\.scheduled_at/);
  assert.match(admin, /r\.scheduled_at,r\.created_at,scope/);
  assert.match(admin, /identity-scope.*addEventListener/);
  assert.match(admin, /fixture-review-scope.*addEventListener/);
  assert.match(admin, /archive-review-scope.*addEventListener/);
});
