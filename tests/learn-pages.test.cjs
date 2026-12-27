// Strategie i kalkulatory pod własnym adresem (właściciel, 27.12.2026, 22:29).
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
const root=path.join(__dirname,".."),mod=(f)=>import(pathToFileURL(path.join(root,f)).href),LANGS=["de","en","es","it","pl","pt","us"];
const env={ASSETS:{fetch:async(u)=>{const p=new URL(u).pathname;return new Response(fs.readFileSync(path.join(root,p.endsWith("/")?p+"index.html":p)))}}};
const get=async(file,url,params)=>{const res=await (await mod(file)).onRequestGet({params,env,request:new Request("https://owltips.app"+url),next:()=>new Response("dalej",{status:299})});return {res,html:await res.text()}};
test("strategia: treść w kodzie strony, własny tytuł, opis, hreflang i zwykłe linki",async()=>{
 for(const l of LANGS){const {res,html}=await get("functions/[lang]/strategies/[slug].js","/"+l+"/strategies/kelly-criterion",{lang:l,slug:"kelly-criterion"});
  assert.equal(res.status,200); assert.match(html,/<title>[^<]*Kelly[^<]* \| Owltips<\/title>/); assert.ok(html.includes('<link rel="canonical" href="https://owltips.app/'+l+'/strategies/kelly-criterion">')); assert.equal((html.match(/rel="alternate" hreflang=/g)||[]).length,8);
  const v=/<section id="strategies-view"(?! hidden)[^>]*>([\s\S]*?)<section id="calculators-view"/.exec(html)[1]; assert.ok(v.includes('href="/'+l+'/calculators/kelly"')&&v.includes('href="/'+l+'/strategies/dutching"')&&!/href="#/.test(v)); assert.equal((v.match(/<h1/g)||[]).length,1); assert.ok(html.includes('<section id="home-view" hidden')); if(l!=="pl") assert.ok(!/Zalety|Krok po kroku|Ograniczenia/.test(v),l);}
 assert.equal((await get("functions/[lang]/strategies/[slug].js","/pl/strategies/nie-ma",{lang:"pl",slug:"constructor"})).res.headers.get("location"),"/pl/strategies"); assert.equal((await get("functions/[lang]/strategies/[slug].js","/xx/strategies/a",{lang:"xx",slug:"a"})).res.status,299);
 assert.match((await get("functions/strategies/[slug].js","/strategies/hedging",{slug:"hedging"})).res.headers.get("location"),/^\/us\/strategies\/hedging$/);
});
test("kalkulator: gotowy wynik przykładu w kodzie strony",async()=>{
 const {html}=await get("functions/[lang]/calculators/[slug].js","/pl/calculators/margin",{lang:"pl",slug:"margin"}); assert.match(html,/<title>Marża bukmachera \| Owltips<\/title>/); assert.ok(html.includes("5,34%")); assert.ok(html.includes('window.__OWLTIPS_PAGE__={"section":"calculators","id":"margin"}'));
 for(const l of LANGS){const d=JSON.parse(fs.readFileSync(path.join(root,"learn",l+".json"),"utf8")); assert.equal(Object.keys(d.strategies).length,14); assert.equal(Object.keys(d.calculators).length,7); for(const s of Object.values(d)) for(const p of Object.values(s)) assert.ok(p.title&&p.desc&&p.html&&!/undefined|NaN/.test(p.html+p.title+p.desc));}
});
test("mapa strony: wszystkie strategie i kalkulatory w 7 językach, przed otwarciem nic",async()=>{
 const real=globalThis.fetch; globalThis.fetch=async()=>Response.json({posts:[]}); try{ const {onRequestGet}=await mod("functions/sitemap.xml.js"),run=async(open)=>(await onRequestGet({env:{...env,SITE_OPEN_AT:open},request:new Request("https://owltips.app/sitemap.xml")})).text();
 const xml=await run("2020-01-01T00:00:00Z"); assert.equal((xml.match(/<loc>[^<]*\/(?:strategies|calculators)(?:\/|<)/g)||[]).length,21*7); assert.ok(!/calculators|strategies/.test(await run("2099-01-01T00:00:00Z"))); } finally { globalThis.fetch=real; }
});
test("strategie: każda ma zalety i ograniczenia",()=>{
 const w={}; new Function("window",fs.readFileSync(path.join(root,"src/strategies-library.js"),"utf8"))(w); for(const s of w.OWLTIPS_STRATEGIES.items) assert.ok(s.pros.length===2&&s.cons.length===2,s.id);
});
