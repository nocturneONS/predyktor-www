"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

test("clean frontend entrypoint wires the new modules and theme switch", () => {
  const html = read("index.html");
  assert.match(html, /id="theme-toggle"/);
  assert.match(html, /src\/styles\.css/);
  assert.match(html, /src\/api\.js/);
  assert.match(html, /src\/app\.js/);
  assert.match(html, /src\/auth\.js/);
  assert.match(html, /id="match-list"/);
  assert.match(html, /id="auth-dialog"/);
});

test("light palette uses the approved neutral base and purple accent", () => {
  const css = read("src/styles.css");
  assert.match(css, /:root\s*\{[^}]*--bg:#f5f5f7/);
  assert.match(css, /--panel:#ffffff/);
  assert.match(css, /--text:#202027/);
  assert.match(css, /--accent:#7040a5/);
});

test("dark palette keeps graphite surfaces and the same purple accent", () => {
  const css = read("src/styles.css");
  const dark = css.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/);
  assert.ok(dark, "dark theme token block must exist");
  assert.match(dark[1], /--bg:#17171c/);
  assert.match(dark[1], /--panel:#202027/);
  assert.match(dark[1], /--text:#f2f1f5/);
  assert.match(dark[1], /--accent:#7040a5/);
});

test("theme switch applies, labels and persists the selected mode", () => {
  const app = read("src/app.js");
  assert.match(app, /function applyTheme\(theme\)/);
  assert.match(app, /document\.documentElement\.dataset\.theme/);
  assert.match(app, /localStorage\.setItem\("predyktor-theme"/);
  assert.match(app, /localStorage\.getItem\("predyktor-theme"\)/);
  assert.match(app, /themeButton\.onclick/);
  assert.match(app, /Włącz jasny motyw/);
  assert.match(app, /Włącz ciemny motyw/);
});

test("API client reads published snapshots and static model supplements", () => {
  const api = read("src/api.js");
  assert.match(api, /\/catalogue/);
  assert.match(api, /const BASE="https:\/\/predyktor-public-api\.psz3ola4\.workers\.dev\/snapshot\/odds"/);
  assert.match(api, /get\(BASE\)/);
  assert.match(api, /predictions\.json/);
  assert.match(api, /stats\.json/);
  assert.match(api, /window\.PredyktorAPI=\{load\}/);
});

test("dashboard renderer supports filtering, details, favorites and coupon actions", () => {
  const app = read("src/app.js");
  for (const token of ["day-select", "data-sport", "data-segment", "data-expand", "data-fav", "data-pick", "data-remove"]) {
    assert.ok(app.includes(token), "missing dashboard interaction: " + token);
  }
  assert.match(app, /predyktor-favs/);
  assert.match(app, /predyktor-coupon/);
});

test("Supabase auth is connected to the new login, signup and recovery controls", () => {
  const auth = read("src/auth.js");
  for (const token of ["createClient", "auth.signUp", "signInWithPassword", "resetPasswordForEmail", "updateUser", "onAuthStateChange", "auth-account-role"]) {
    assert.ok(auth.includes(token), "missing auth integration: " + token);
  }
});

test("all clean frontend JavaScript modules pass Node syntax validation", () => {
  for (const file of ["src/api.js", "src/app.js", "src/auth.js"]) {
    const result = spawnSync(process.execPath, ["--check", path.join(root, file)], { encoding: "utf8" });
    assert.equal(result.status, 0, file + ": " + result.stderr);
  }
});

test("match catalogue renders from published snapshots independently of optional model data", () => {
  const app = read("src/app.js");
  assert.ok(app.includes("/snapshot/odds/catalogue"));
  assert.match(app, /const catalogue = await cataloguePromise/);
  assert.ok(app.includes("state.events = catalogue.events.map"));
  assert.match(app, /Optional odds enrichment unavailable/);
  assert.match(app, /Optional predictions unavailable/);
  assert.match(app, /Optional stats unavailable/);
  assert.doesNotMatch(app, /window\\.PredyktorAPI\\.load\\(\\)/);
});

test("dashboard startup binds multi-element selectors and tolerates optional count badges", () => {
  const app = read("src/app.js");
  for (const selector of ["[data-tour]", "[data-segment]", "[data-sport]"]) {
    assert.ok(app.includes('Array.from(document.querySelectorAll("' + selector + '")).forEach'), "missing multi-element binding for " + selector);
    assert.ok(!app.includes('$("' + selector + '").forEach'), "single-element selector used for " + selector);
  }
  assert.match(app, /const matchCount=\$\("#match-count"\);if\(matchCount\)/);
  assert.match(app, /const couponCount=\$\("#coupon-count"\);if\(couponCount\)/);
  assert.match(app, /if\(b\.dataset\.sport==="TENNIS"\)\{render\(\)\}/);
});


test("yesterday/today/tomorrow match catalogue hides fixtures without a model prediction", () => {
  const app = read("src/app.js");
  const render = app.slice(app.indexOf("function render()"), app.indexOf("const RANKING_NAME_ALIASES"));
  assert.match(render, /const prediction=predictionFor\(e\);[\s\S]*?if\(!prediction\)return false;/);
  assert.match(app, /function predictionFor\(event\)\{return state\.predictions\.find\(p=>String\(p\.provider_match_id\)===String\(event\.event_id\)\)\|\|null\}/);
});
