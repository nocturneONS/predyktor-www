const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const js=fs.readFileSync(path.join(__dirname,"..","src/platform-v3.js"),"utf8");
test("kciuki w Market Edge, Value Bets i Dropping odds: te same klucze co na serwerze, na kafelku przed różnicą, na liście w ostatniej kolumnie (27.12.2026, 17:58)",()=>{
 assert.ok(js.includes('edgeVote = (d) => ["edge", d.sport, d.event_id, d.market, d.selection].join("|")')); assert.ok(js.includes('vote: edgeVote(d)')); assert.ok(js.includes('vote: "late|" + i.id')); assert.ok(js.includes('["drop", e.event_id, d.market?.canonical_market_id, d.market?.canonical_line, d.selection].join("|")'));
 assert.match(js,/me-foot">' \+ oddsThumbs\(t\) \+ '<p class="me-diff/); assert.match(js,/cell\("more",[\s\S]{0,420}cell\("votes ml-up", oddsThumb\(t, "up"\)\) \+ cell\("votes ml-down", oddsThumb\(t, "down"\)\)/); assert.match(js,/colspan="10"/); assert.match(js,/if \(id\.includes\("\|"\)\) \{ oddsVote\(id, dir\); return; \}/);
});
test("powiadomienie na stronie: tylko zmiana obserwowanego kursu o min. 5%, bez ustawień, dla każdego zalogowanego (28.12.2026, 10:39 i 10:54)",()=>{
 const read=(f)=>fs.readFileSync(path.join(__dirname,"..",f),"utf8"),ntf=read("src/notify.js"),html=read("index.html"),css=read("src/platform-v3.css");
 assert.ok(!/ntf-form|ntf_odds|id="bell/.test(html)); assert.ok(!/prefs|bellPop|nick|ShowVotes/.test(ntf)); assert.match(ntf,/ODDS_PCT = 5/); assert.deepEqual([...new Set([...ntf.matchAll(/push\(\{ kind: "(\w+)"/g)].map(m=>m[1]))],["odds"]);
 assert.match(ntf,/filter\(\(t\) => t\.my\)/); assert.match(js,/ids = Object\.keys\(ov\.data\)\.filter\(\(id\) => ov\.data\[id\]\[2\]\)/); assert.match(ntf,/hash: "#my-tips"/);
 assert.equal(html.split('class="mine-dot"').length,4,"kropka: awatar, pozycja w menu, przycisk menu na telefonie");
 assert.match(css,/a\.is-new svg\.ic\{[^}]*nav-dance 10s/); assert.match(css,/prefers-reduced-motion:reduce\)\{\.user-nav a\.is-new svg\.ic\{animation:none\}/); assert.doesNotMatch(css,/confetti/);
});
