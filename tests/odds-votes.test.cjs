const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const js=fs.readFileSync(path.join(__dirname,"..","src/platform-v3.js"),"utf8");
test("kciuki w Market Edge, Value Bets i Dropping odds: te same klucze co na serwerze, na kafelku za różnicą, na liście w ostatniej kolumnie (27.12.2026, 17:58)",()=>{
 assert.ok(js.includes('edgeVote = (d) => ["edge", d.sport, d.event_id, d.market, d.selection].join("|")')); assert.ok(js.includes('vote: edgeVote(d)')); assert.ok(js.includes('vote: "late|" + i.id')); assert.ok(js.includes('["drop", e.event_id, d.market?.canonical_market_id, d.market?.canonical_line, d.selection].join("|")'));
 assert.match(js,/me-foot">' \+ '<p class="me-diff[^\n]*\+ oddsThumbs\(t\) \+ '<\/div>/); assert.match(js,/cell\("more",[\s\S]{0,420}cell\("votes", oddsThumbs\(t\)\)/); assert.match(js,/colspan="8"/); assert.match(js,/if \(id\.includes\("\|"\)\) \{ oddsVote\(id, dir\); return; \}/);
});
test("powiadomienie na stronie: tylko zmiana obserwowanego kursu o min. 5%, bez ustawień, dla każdego zalogowanego (28.12.2026, 10:39 i 10:54)",()=>{
 const read=(f)=>fs.readFileSync(path.join(__dirname,"..",f),"utf8"),ntf=read("src/notify.js"),html=read("index.html"),css=read("src/platform-v3.css");
 assert.ok(!/ntf-form|ntf_odds/.test(html)); assert.ok(!/prefs|bellPop|nick|ShowVotes/.test(ntf)); assert.match(ntf,/ODDS_PCT = 5/); assert.deepEqual([...new Set([...ntf.matchAll(/push\(\{ kind: "(\w+)"/g)].map(m=>m[1]))],["odds"]);
 assert.match(ntf,/filter\(\(t\) => t\.my\)/); assert.match(js,/ids = Object\.keys\(ov\.data\)\.filter\(\(id\) => ov\.data\[id\]\[2\]\)/); assert.match(ntf,/hash: "#my-tips"/);
 assert.equal(html.split('class="mine-dot"').length,3,"kropka: dzwonek i przycisk menu na telefonie");
 assert.match(css,/a\.is-new svg\.ic\{[^}]*nav-dance 3s/); assert.match(css,/prefers-reduced-motion:reduce\)\{\.user-nav a\.is-new svg\.ic\{animation:none\}/); assert.doesNotMatch(css,/confetti/);
});
test("Moje typy: rozliczony typ znika (30.12.2026, 23:55)",()=>{
 const ago=(h)=>new Date(Date.now()-h*36e5).toISOString();
 const waiting=new Function("notStarted","return "+/const waiting = (.*);\n/.exec(js)[1])((t)=>Date.parse(t.start)>Date.now());
 assert.equal(waiting({start:ago(2),status:"published",result:null}),true); assert.equal(waiting({start:ago(2),status:"settled",result:"lost"}),false);
 assert.equal(waiting({start:ago(80),status:"published",result:null}),false); assert.equal(waiting({start:ago(-2),status:"published",result:null}),false);
 assert.match(js,/tips\.filter\(waiting\)/);
});
test("kciuki: udział w procentach, liczba głosów w dymku (właściciel, 31.12.2026, 19:50)",()=>{
 const src=/const votePct = [^\n]*\n\s*const voteCount = [^\n]*\n/.exec(js)[0],{votePct,voteCount}=new Function(src+"return {votePct,voteCount}")();
 const pair=(up,down)=>[votePct({up,down},"up"),votePct({up,down},"down")];
 assert.deepEqual([pair(15,3),pair(0,0),pair(1,0),pair(0,4),pair(1,1),pair(1,2),pair(1,7)],[["83%","17%"],["0%","0%"],["100%","0%"],["0%","100%"],["50%","50%"],["33%","67%"],["13%","87%"]]);
 assert.deepEqual([0,1,2,4,5,12,15,22,112].map(voteCount),["0 głosów","1 głos","2 głosy","4 głosy","5 głosów","12 głosów","15 głosów","22 głosy","112 głosów"]);
 assert.match(js,/data-vote-id="' \+ esc\(t\.id\) \+ '" data-tip="' \+ voteCount/); assert.match(js,/"aria-label", "data-tip"\]\.forEach/);
});
test("sortowanie po głosach: jeden przycisk, najpierw zielone, potem czerwone; liczy się też liczba głosów (31.12.2026, 22:09)",()=>{
 const part=js.slice(js.indexOf("  const votePower = "),js.indexOf("  /** Widok listy (właściciel")),V={a:[1,0],b:[17,3],c:[0,0],d:[2,9],e:[60,40]},rows=Object.keys(V).map(vote=>({vote}));
 const order=up=>new Function("sortOf","oddsVotes",part+";return inOrder")({k:{by:"votes",up}},id=>({up:V[id][0],down:V[id][1]}))("k",rows).map(x=>x.vote).join("");
 assert.equal(order(false),"beadc"); assert.equal(order(true)[0],"d"); assert.equal(order(true).at(-1),"c"); assert.match(js,/"Głosy" \+ '<\/span>', "votes"/); assert.doesNotMatch(js,/sortThumb/);
});
