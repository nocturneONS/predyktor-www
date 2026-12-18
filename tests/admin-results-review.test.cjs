"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const admin = fs.readFileSync(path.join(root, "admin.js"), "utf8");
const html = fs.readFileSync(path.join(root, "src", "admin-console-markup.js"), "utf8");

test("admin exposes a dedicated official event result review queue", () => {
  assert.match(html, /data-view="results"/);
  assert.match(html, /id="view-results"/);
  assert.match(html, /id="result-review-date"/);
  assert.match(html, /id="result-review-status"/);
  assert.match(admin, /async function loadEventResultsReview/);
  assert.match(admin, /\/admin\/event-results-review\?date=/);
});

test("result review shows source candidate, score and winner before a deliberate approval", () => {
  assert.match(admin, /candidate\.source_url/);
  assert.match(admin, /candidate\.score_raw/);
  assert.match(admin, /candidate\.winner_name/);
  assert.match(admin, /input\[type="radio"\]:checked/);
  assert.match(admin, /Zatwierdzić oficjalny wynik/);
  assert.match(admin, /source_match_id:candidate\.source_match_id/);
});

test("records without a safe candidate remain unresolved and can be deferred or rejected", () => {
  assert.match(admin, /Brak automatycznej propozycji/);
  assert.match(admin, /result-defer/);
  assert.match(admin, /result-reject/);
  assert.match(admin, /Nie znaleziono propozycji — wymaga dalszego wyszukania/);
});

test("admin supports manual official TDI search and guarded result confirmation", () => {
  assert.match(admin, /manual-result-search-button/);
  assert.match(admin, /\/admin\/event-results-review\/.*\/search\?q=/);
  assert.match(admin, /manual-result-winner/);
  assert.match(admin, /manual-result-score/);
  assert.match(admin, /manual_result:/);
  assert.match(admin, /Zatwierdź ręcznie wybrany wynik/);
});

test("manual score is explicitly entered in canonical PREDYKTOR A-B order", () => {
  assert.match(admin, /Wynik setów \(A–B\)/);
  assert.match(admin, /Wpisz wynik w kolejności zawodników PREDYKTORA/);
});

// Staging Admin (port of www #149): the results queue defaults to all dates
// and shows global counters. Production Admin is checked above.
const stagingAdmin = fs.readFileSync(path.join(root, "staging", "admin.js"), "utf8");
const stagingHtml = fs.readFileSync(path.join(root, "staging", "admin.html"), "utf8");

test("staging result review can clear the date filter", () => {
  assert.match(stagingAdmin, /if\(date\)params\.set\("date",date\)/);
  assert.match(stagingAdmin, /result-review-all-dates/);
  assert.match(stagingHtml, /Wszystkie daty/);
});

test("staging result review defaults to all dates and exposes global unresolved counters", () => {
  assert.match(stagingAdmin, /const date=dateInput\?\.value\|\|""/);
  assert.match(stagingAdmin, /const withoutResult=Number\(summary\.without_result/);
  assert.match(stagingAdmin, /globalnie bez wyniku/);
  assert.match(stagingAdmin, /wszystkich wydarzeń/);
  assert.match(stagingAdmin, /Zakres: /);
  assert.match(stagingAdmin, /dateInput\.value=""/);
  assert.match(stagingAdmin, /value\|\|"unresolved"/);
  assert.match(stagingAdmin, /r\.has_result\?"resolved":"pending"/);
  assert.match(stagingHtml, /value="unresolved" selected/);
  assert.match(stagingHtml, /Wszystkie bez wyniku/);
});
