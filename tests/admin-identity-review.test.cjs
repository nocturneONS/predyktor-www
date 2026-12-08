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
