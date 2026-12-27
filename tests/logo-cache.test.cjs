const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,".."),read=(f)=>fs.readFileSync(path.join(root,f),"utf8");
function worker(fetch){ const on={},store=new Map(); let now=Date.now();
 const cache={match:async(u)=>store.get(u)?.clone(),put:async(u,r)=>{store.set(u,r)},keys:async()=>[...store.keys()],delete:async(u)=>store.delete(u)};
 const ctx={self:{addEventListener:(k,f)=>{on[k]=f},registration:{scope:"https://owltips.app/"},skipWaiting(){},clients:{claim:async()=>{}}},caches:{open:async()=>cache,keys:async()=>[]},fetch,Response,Map,Number,String,Math,Date:{now:()=>now}};
 vm.runInNewContext(read("sw.js"),ctx); const ask=async(url,method="GET")=>{let p=null;on.fetch({request:{url,method},respondWith:(x)=>{p=x}});return p&&await p;};
 return {ask,store,later:(d)=>{now+=d*86400e3}}; }
const LOGO="https://thumb.wikimedia.org/wikipedia/en/thumb/a/a1/X.svg/120px-X.svg.png",png=()=>new Response("obraz",{headers:{"content-type":"image/png"}});
test("loga: jedno pobranie na 30 dni, z adresem naszej strony, reszta zapytań nietknięta (27.12.2026, 17:51)",async()=>{
 const calls=[],w=worker(async(u,o)=>{calls.push([u,o]);return png();});
 assert.deepEqual((await Promise.all([w.ask(LOGO),w.ask(LOGO),w.ask(LOGO)])).map((r)=>r.status),[200,200,200]); assert.equal(await (await w.ask(LOGO)).text(),"obraz"); assert.equal(calls.length,1);
 assert.equal(calls[0][1].referrerPolicy,"origin"); assert.equal(calls[0][1].credentials,"omit");
 w.later(29); await w.ask(LOGO); assert.equal(calls.length,1); w.later(2); await w.ask(LOGO); assert.equal(calls.length,2);
 for(const u of ["https://owltips.app/","https://owltips.app/src/platform-v3.js","https://evil.example/thumb/x.png"]) assert.equal(await w.ask(u),null,u); assert.equal(await w.ask(LOGO,"POST"),null);
});
test("loga: blokada albo awaria Wikimedia nie zapisuje błędu i oddaje starszy obraz",async()=>{
 let mode="429"; const w=worker(async()=>{ if(mode==="ok") return png(); if(mode==="off") throw Error("sieć"); return new Response("nie",{status:429,headers:{"content-type":"text/html"}}); });
 assert.equal((await w.ask(LOGO)).status,429); assert.equal(w.store.size,0); mode="ok"; await w.ask(LOGO); assert.equal(w.store.size,1); w.later(40);
 mode="429"; assert.equal(await (await w.ask(LOGO)).text(),"obraz"); mode="off"; assert.equal(await (await w.ask(LOGO)).text(),"obraz");
});
test("loga mówią Wikimedia, z jakiej strony są; kursy amerykańskie domyślnie tylko z USA",()=>{
 const p=read("src/platform-v3.js"); assert.ok(p.includes('referrerpolicy="origin"')&&!p.includes('referrerpolicy="no-referrer"')); assert.match(p,/serviceWorker\.register\("\/sw\.js"\)/);
 assert.match(p,/dataset\.country === "us" \? "american" : "dec"/); assert.match(read("functions/_middleware.js"),/country === "US"/);
});
