"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("admin console exposes the pending bookmaker fixture review queue", () => {
  const html = read("src/admin-console-markup.js");
  assert.match(html, /data-view="fixtures"/);
  assert.match(html, /id="fixture-review-count"/);
  assert.match(html, /id="view-fixtures"/);
  assert.match(html, /id="fixture-review-status"[^>]*>[\s\S]*?<option value="pending">Oczekujące/);
  assert.match(html, /<option value="approved">Zatwierdzone/);
  assert.match(html, /<option value="deferred">Odłożone/);
  assert.match(html, /id="fixture-review-list"/);
});

test("reopened pending reviews are fetched and rendered with their updated fixture context", () => {
  const admin = read("admin.js");
  assert.match(admin, /if\(name==="fixtures"\) loadEventMatchReviews\(\)/);
  assert.match(admin, /api\("\/admin\/event-match-review\?status="\+encodeURIComponent\(status\)\)/);
  assert.match(admin, /const rows=data\.reviews\|\|\[\]/);
  for (const field of ["participant_a_name", "participant_b_name", "fixture_name", "scheduled_at", "tournament_name", "competition_label"]) {
    assert.ok(admin.includes(field), "missing observed fixture field: " + field);
  }
  assert.match(admin, /const actionable=status==="pending"\|\|status==="deferred"/);
  assert.match(admin, /fixture-review-status.*addEventListener\("change",loadEventMatchReviews\)/);
});

test("manual fixture approval requires two different archive-backed canonical players", () => {
  const admin = read("admin.js");
  assert.match(admin, /archive_only=0/);
  assert.match(admin, /data-archive/);
  assert.match(admin, /archiveReady/);
  assert.match(admin, /selects\[0\]\.value===selects\[1\]\.value/);
  assert.match(admin, /player_a_id:selects\[0\]\.value,player_b_id:selects\[1\]\.value/);
  assert.match(admin, /action:"approve"/);
  assert.match(admin, /fixture-approve/);
});

test("fixture review supports defer-to-identity and reject without creating bookmaker profiles", () => {
  const admin = read("admin.js");
  assert.match(admin, /action:"no_candidate"/);
  assert.match(admin, /action:"reject"/);
  assert.match(admin, /Obaj zawodnicy trafili do kolejki weryfikacji tożsamości/);
  assert.match(admin, /Nie tworzymy profili na podstawie nazw bukmacherów/);
  assert.doesNotMatch(admin, /create.*bookmaker.*player/i);
});

test("refreshing the admin console reloads the active fixture review queue", () => {
  const admin = read("admin.js");
  assert.match(admin, /if\(active==="fixtures"\)await loadEventMatchReviews\(\)/);
  assert.match(admin, /await loadEventMatchReviews\(\);await loadOverview\(\)/);
});
