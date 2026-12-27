const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const js=fs.readFileSync(path.join(__dirname,"..","src/platform-v3.js"),"utf8");
test("kciuki w Market Edge, Value Bets i Dropping odds: te same klucze co na serwerze, na kafelku przed różnicą, na liście w ostatniej kolumnie (27.12.2026, 17:58)",()=>{
 assert.ok(js.includes('vote: ["edge", d.sport, d.event_id, d.market, d.selection].join("|")')); assert.ok(js.includes('vote: "late|" + i.id')); assert.ok(js.includes('["drop", e.event_id, d.market?.canonical_market_id, d.market?.canonical_line, d.selection].join("|")'));
 assert.match(js,/me-foot">' \+ oddsThumbs\(t\) \+ '<p class="me-diff/); assert.match(js,/cell\("more",[\s\S]{0,420}cell\("votes", oddsThumbs\(t\)\)/); assert.match(js,/colspan="8"/); assert.match(js,/if \(id\.includes\("\|"\)\) \{ oddsVote\(id, dir\); return; \}/);
});
