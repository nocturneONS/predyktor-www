"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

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


function registerArchiveCandidateHandler(source, apiImpl) {
  const start = source.indexOf('host.querySelectorAll(".archive-add-candidate").forEach(button=>{');
  assert.notEqual(start, -1, "archive candidate controls should exist");
  const end = source.indexOf('\n    }catch(error){host.innerHTML', start);
  assert.notEqual(end, -1, "archive candidate registration block should be bounded");
  const registration = source.slice(start, end);

  let clickHandler;
  const button = {
    dataset: { resultIndex: "0" },
    disabled: false,
    addEventListener(event, handler) {
      if (event === "click") clickHandler = handler;
    }
  };
  const calls = [];
  const toasts = [];
  let reloadCount = 0;
  const player = {
    archive_player_id: "ATP-TEST-001",
    names: ["Test Player"],
    occurrences: 7,
    examples: [{
      source: "ATP",
      season: "2026",
      source_file: "atp-2026.csv"
    }]
  };

  vm.runInNewContext(registration, {
    host: {
      querySelectorAll(selector) {
        assert.equal(selector, ".archive-add-candidate");
        return [button];
      }
    },
    results: [player],
    card: { dataset: { archiveReview: "42" } },
    api: async (url, options) => {
      calls.push({ url, options });
      return apiImpl ? apiImpl(url, options) : {};
    },
    toast: (...args) => toasts.push(args),
    loadArchiveReviews: async () => { reloadCount += 1; }
  });

  assert.equal(typeof clickHandler, "function", "click handler should be registered");
  return { button, clickHandler, calls, toasts, get reloadCount() { return reloadCount; } };
}

test("archive candidate button performs the real POST contract in both admin consoles", async () => {
  for (const source of [admin, staging]) {
    const harness = registerArchiveCandidateHandler(source);
    await harness.clickHandler();

    assert.equal(harness.calls.length, 1);
    assert.equal(harness.calls[0].url, "/admin/archive-identity-review/42/candidate");
    assert.equal(harness.calls[0].options.method, "POST");
    assert.deepEqual(JSON.parse(harness.calls[0].options.body), {
      archive_player_id: "ATP-TEST-001",
      archive_name: "Test Player",
      source: "ATP",
      season: "2026",
      source_file: "atp-2026.csv",
      occurrences: 7
    });
    assert.equal(harness.button.disabled, true);
    assert.equal(harness.reloadCount, 1);
    assert.match(harness.toasts[0][0], /Dodano kandydata z archiwum/);
  }
});

test("archive candidate write failure restores the button and reports the API error", async () => {
  for (const source of [admin, staging]) {
    const harness = registerArchiveCandidateHandler(source, async () => {
      throw new Error("candidate_write_failed");
    });
    await harness.clickHandler();

    assert.equal(harness.button.disabled, false);
    assert.deepEqual(harness.toasts, [["candidate_write_failed", true]]);
    assert.equal(harness.reloadCount, 0);
  }
});
