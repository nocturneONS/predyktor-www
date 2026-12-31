const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const root=path.join(__dirname,".."),read=(f)=>fs.readFileSync(path.join(root,f),"utf8"),KITS=path.join(root,"assets/kits");
const files=(d)=>fs.readdirSync(d,{withFileTypes:true}).flatMap((e)=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);
test("koszulki: komplet na naszym serwerze, wersja w adresie zgodna z plikami (31.12.2026, 17:10)",()=>{
 const all=files(KITS).map((f)=>path.relative(KITS,f).split(path.sep).join("/")).sort((a,b)=>a<b?-1:a>b?1:0),h=crypto.createHash("sha256"); for(const f of all){ h.update(f); h.update(fs.readFileSync(path.join(KITS,f))); }
 const js=read("src/platform-v3.js"); assert.equal(js.match(/const KITS = "([^"]+)"/)[1],h.digest("hex").slice(0,10),"wpisz w src/platform-v3.js wersję z python -m standings.kit_render i uruchom tools/build-i18n.mjs");
 const n=(d)=>all.filter((f)=>f.startsWith(d+"/")).length; assert.deepEqual([n("nba"),n("nhl"),n("nfl")],[30,32,32]); assert.ok(n("football")>=260&&n("euroleague")>=18);
 for(const f of all.filter((f)=>!/^(xl|default)\//.test(f))) assert.ok(all.includes("xl/"+f),"brak dużej wersji "+f); for(const d of ["football","nba","nhl","nfl","euroleague","tennis-men","tennis-women","cs2","f1"]) assert.ok(all.includes("default/"+d+".webp"),d);
});
test("strona nie łączy się z Wikipedią po loga",()=>{
 for(const l of ["","de/","es/","it/","pt/","us/"]) for(const f of ["src/platform-v3.js","index.html"]) assert.doesNotMatch(read(l&&f==="index.html"?l+f:l+f),/wikimedia\.org/,l+f); assert.doesNotMatch(read("src/admin-cover-card.js"),/px-|referrerPolicy: "origin", logo/); assert.doesNotMatch(read("src/platform-v3.css"),/logo-empty/);
});
function render(logos){ // prawdziwe funkcje strony, bez przeglądarki
 const js=read("src/platform-v3.js"),a=js.indexOf("  const hasLogos = "),b=js.indexOf("  // Dawna pamięć na loga z Wiki"),c=js.indexOf("  /** Koszulka do grafiki newsa"),d=js.indexOf("  const redrawLogos = ");
 const ctx={navigator:{},window:{},out:{}}; vm.runInNewContext('const esc=(v)=>String(v??"").replace(/"/g,"&quot;"),shortName=(s,n)=>n,flag=(c)=>c?"<f "+c+">":"fi-neutral",h2hFlag=(c)=>"<f "+(c||"world")+">";let logosAsked=true;const loadLogos=()=>{};let logos='+JSON.stringify(logos)+";"+js.slice(a,b)+js.slice(c,d)+"out.logo=teamLogo;out.dead=deadLogos;",ctx); return ctx.out; }
test("koszulka drużyny, neutralna przy braku, wspólna ikona i flaga w tenisie, CS2 i Formule 1; nazwa zawsze pod ikoną",()=>{
 const o=render({football:{mancity:1},nba:{losangeleslakers:1},footballkeys:{manchestercity:"mancity",mancity:"mancity"},cs2cc:{vitality:"fr"},tennis:{igaswiatek:["POL","w"]},f1:{maxverstappen:"nl"}});
 assert.match(o.logo("football","Manchester City FC","",true),/kits\/football\/mancity\.webp\?v=[^"]+"[^]*<span class="lg-team"[^>]*>Manchester City FC</); assert.match(o.logo("nba","LA Lakers"),/kits\/nba\/losangeleslakers\.webp/);
 assert.match(o.logo("football","Nowy Klub","",true),/kits\/default\/football\.webp[^]*Nowy Klub/); assert.match(o.logo("nhl","Quebec"),/kits\/default\/nhl\.webp/);
 assert.match(o.logo("tennis","Iga Świątek","",true),/tennis-women[^]*lg-flag"><f POL><[^]*<span>Iga Świątek/); assert.match(o.logo("tennis","Jan Nowy","",true,{cc:"GER"}),/tennis-men[^]*<f GER>/); assert.match(o.logo("tennis","Anna Nowa","",true,{w:true}),/tennis-women/);
 assert.match(o.logo("cs2","Team Vitality","",true),/default\/cs2[^]*<f fr>/); assert.match(o.logo("f1","Max Verstappen","lg-xl"),/default\/f1[^]*lg-flag"><f nl>/);
 const url=/src="([^"]+)"/.exec(o.logo("nba","LA Lakers"))[1]; o.dead.add(url); assert.match(o.logo("nba","LA Lakers"),/default\/nba/,"uszkodzony obraz zastępuje neutralna koszulka");
});
test("dawna pamięć na loga sprząta po sobie; panel admina pokazuje braki",async()=>{
 const on={},gone=[]; let off=false; vm.runInNewContext(read("sw.js"),{self:{addEventListener:(k,f)=>{on[k]=f},skipWaiting(){},registration:{unregister:async()=>{off=true}}},caches:{keys:async()=>["owltips-loga-1","inne"],delete:async(n)=>{gone.push(n)}}});
 let p; on.activate({waitUntil:(x)=>{p=x}}); await p; assert.deepEqual(gone,["owltips-loga-1"]); assert.ok(off); assert.equal(on.fetch,undefined);
 assert.match(read("src/admin-console-markup.js"),/id="view-system"[^]*id="sys-kits"[^]*id="view-value-tracking"/); assert.match(read("src/admin-system.js"),/standings\?id=logos/);
});
test("kursy amerykańskie domyślnie tylko z USA",()=>{ assert.match(read("src/platform-v3.js"),/dataset\.country === "us" \? "american" : "dec"/); assert.match(read("functions/_middleware.js"),/country === "US"/); });
test("dwa zbyt podobne stroje: gość w wyjazdowym, gospodarz i ranking bez zmian; działa też ze starą listą bez pola away",()=>{
 const base={football:{cagliari:1,genoa:1,lazio:1},footballkeys:{cagliari:"cagliari",genoa:"genoa",lazio:"lazio"}},o=render({...base,away:{football:{cagliari:"01",genoa:"00"}}});
 assert.match(o.logo("football","Genoa","",true,{vs:"Cagliari"}),/kits\/football-away\/genoa/); assert.match(o.logo("football","Cagliari","",true,{vs:"Genoa"}),/kits\/football-away\/cagliari/); assert.match(o.logo("football","Genoa"),/kits\/football\/genoa/); assert.match(o.logo("football","Lazio","",true,{vs:"Cagliari"}),/kits\/football\/lazio/);
 assert.match(render(base).logo("football","Genoa","",true,{vs:"Cagliari"}),/kits\/football\/genoa/); for(const f of ["football-away/genoa","xl/football-away/genoa"]) assert.ok(fs.existsSync(path.join(KITS,f+".webp")));
});
