"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("staging admin is isolated from the production user API", () => {
  const html = read("staging/admin.html");
  const js = read("staging/admin.js");
  assert.match(js, /predyktor-user-api-staging\.psz3ola4\.workers\.dev/);
  assert.doesNotMatch(js, /https:\/\/predyktor-user-api\.psz3ola4\.workers\.dev/);
  assert.match(html, /STAGING — TESTOWA BAZA NEON/);
  assert.match(html, /admin\.css\?v=staging-/);
  assert.match(html, /admin\.js\?v=staging-/);
});

test("staging admin cannot publish snapshots to the public production site", () => {
  const js = read("staging/admin.js");
  assert.match(js, /\$\("publish-snapshot-button"\)\.hidden = true/);
  assert.doesNotMatch(js, /publish-snapshot-button"\)\.hidden=false/);
  assert.match(js, /await api\("\/admin\/snapshot\/publish"/);
});

test("staging admin uses its dedicated Supabase Auth project", () => {
  const html = read("staging/admin.html");
  const js = read("staging/admin.js");
  assert.match(js, /ywuhdfisrrhpepxweggt\.supabase\.co/);
  assert.doesNotMatch(js, /aruivojpzsotaenoppti\.supabase\.co/);
  assert.match(html, /testowej bazie Neon/);
  assert.match(html, /href="\.\.\/"/);
});
