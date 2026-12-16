"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const admin = fs.readFileSync(path.join(root, "admin.js"), "utf8");
const staging = fs.readFileSync(path.join(root, "staging", "admin.js"), "utf8");

test("identity approvals require a deliberate archive-only search, not a system suggestion", () => {
  for (const source of [admin, staging]) {
    assert.match(source, /select\.dataset\.manualSearch="false"/);
    assert.match(source, /select\.dataset\.manualSearch="true"/);
    assert.match(source, /select\.dataset\.manualSearch!=="true"/);
    assert.match(source, /wykonaj ręczne wyszukiwanie i wybierz istniejący profil z archiwum/i);
    assert.doesNotMatch(source, /propozycja systemu \(/);
  }
});

test("identity candidates are described by match type, never as probability or confidence", () => {
  for (const source of [admin, staging]) {
    assert.match(source, /p\.match_type==="exact"\?" · dokładna nazwa"/);
    assert.match(source, /p\.match_type==="confirmed-alias"\?" · potwierdzony alias \+ imię"/);
    assert.doesNotMatch(source, /match_score\)\+"\)"/);
  }
});

test("identity cards expose available opponent context and group repeated provider observations", () => {
  for (const source of [admin, staging]) {
    assert.match(source, /context\.known_opponent_name/);
    assert.match(source, /relatedIdentities/);
    assert.match(source, /split\(\/\\s\+\/\)\.filter\(Boolean\)\.sort\(\)\.join\(" "\)/);
    assert.match(source, /To może być ta sama osoba, a nie niezależne potwierdzenia/);
  }
});

test("staging identity console remains pointed at the isolated staging API", () => {
  assert.match(staging, /https:\/\/predyktor-user-api-staging\.psz3ola4\.workers\.dev/);
  assert.doesNotMatch(staging, /const API = "https:\/\/predyktor-user-api\.psz3ola4\.workers\.dev"/);
});


test("manual archive search writes a complete candidate record through the admin API", () => {
  for (const source of [admin, staging]) {
    const start = source.indexOf('host.querySelectorAll(".archive-add-candidate")');
    assert.notEqual(start, -1, "archive candidate controls should exist");
    const handler = source.slice(start, start + 2600);
    assert.match(handler, /await api\("\/admin\/archive-identity-review\/".*?"\/candidate",\{/);
    assert.match(handler, /method:"POST"/);
    assert.match(handler, /archive_player_id:player\.archive_player_id/);
    assert.match(handler, /archive_name:player\.names\[0\]/);
    assert.match(handler, /source:example\.source/);
    assert.match(handler, /season:example\.season/);
    assert.match(handler, /source_file:example\.source_file/);
    assert.match(handler, /occurrences:player\.occurrences/);
    assert.match(handler, /await loadArchiveReviews\(\)/);
    assert.match(handler, /catch\(error\).*button\.disabled=false/);
  }
});

test("manual archive merge writes only the selected archive ID and refreshes the review", () => {
  for (const source of [admin, staging]) {
    const start = source.indexOf('mergeButton.addEventListener("click"');
    assert.notEqual(start, -1, "archive merge control should exist");
    const handler = source.slice(start, start + 1800);
    assert.match(handler, /\/admin\/archive-identity-review\/.*?\/merge-duplicate/);
    assert.match(handler, /method:"POST",body:JSON\.stringify\(\{archive_player_id:choice\.value\}\)/);
    assert.match(handler, /await loadArchiveReviews\(\);await loadOverview\(\)/);
    assert.match(handler, /catch\(error\).*mergeButton\.disabled=false/);
  }
});
