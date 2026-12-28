const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const js=fs.readFileSync(path.join(__dirname,"..","src/platform-v3.js"),"utf8");
test("kciuki w Market Edge, Value Bets i Dropping odds: te same klucze co na serwerze, na kafelku przed różnicą, na liście w ostatniej kolumnie (27.12.2026, 17:58)",()=>{
 assert.ok(js.includes('edgeVote = (d) => ["edge", d.sport, d.event_id, d.market, d.selection].join("|")')); assert.ok(js.includes('vote: edgeVote(d)')); assert.ok(js.includes('vote: "late|" + i.id')); assert.ok(js.includes('["drop", e.event_id, d.market?.canonical_market_id, d.market?.canonical_line, d.selection].join("|")'));
 assert.match(js,/me-foot">' \+ oddsThumbs\(t\) \+ '<p class="me-diff/); assert.match(js,/cell\("more",[\s\S]{0,420}cell\("votes", oddsThumbs\(t\)\)/); assert.match(js,/colspan="8"/); assert.match(js,/if \(id\.includes\("\|"\)\) \{ oddsVote\(id, dir\); return; \}/);
});
test("powiadomienie na stronie: tylko zmiana obserwowanego kursu o min. 5%, obserwowany = kciuk w górę albo w dół (28.12.2026, 10:39)",()=>{
 const ntf=fs.readFileSync(path.join(__dirname,"..","src/notify.js"),"utf8"),html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"),form=/<form id="ntf-form">([\s\S]*?)<\/form>/.exec(html)[1];
 assert.deepEqual([...form.matchAll(/name="([^"]+)"/g)].map(m=>m[1]),["ntf_odds"]); assert.ok(!/<button|<fieldset/.test(form));
 assert.ok(ntf.includes("if (t.my && Date.parse(t.start) > Date.now())")); assert.match(ntf,/ODDS_PCT = 5/); assert.deepEqual([...new Set([...ntf.matchAll(/push\(\{ kind: "(\w+)"/g)].map(m=>m[1]))],["odds"]);
 assert.ok(!/nick|show_votes|ShowVotes/.test(ntf)); assert.ok(!js.includes("saveShowVotes")); assert.match(js,/ids = Object\.keys\(ov\.data\)\.filter\(\(id\) => ov\.data\[id\]\[2\]\)/);
});
