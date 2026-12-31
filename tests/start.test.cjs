"use strict";
// Licznik do otwarcia (26.12.2026): co widać z zewnątrz, kto wchodzi, kiedy strona otwiera się sama.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8"),mod=f=>import(require("node:url").pathToFileURL(path.join(root,f)).href);
test("otwarcie: 14.01.2027, 00:00:01 czasu polskiego, ta sama data w liczniku; przed nią zamknięte, od niej otwarte",async()=>{
 const {OPEN_AT,isClosed}=await mod("functions/_start.js");
 assert.equal(new Date(OPEN_AT).toLocaleString("pl-PL",{timeZone:"Europe/Warsaw"}),"14.01.2027, 00:00:01"); assert.ok(read("src/countdown.js").includes(OPEN_AT));
 const at=Date.parse(OPEN_AT); assert.equal(isClosed({},at-1),true); assert.equal(isClosed({},at),false); assert.equal(isClosed({SITE_OPEN_AT:"2026-01-01T00:00:00Z"},at-1),false);
});
test("bez przepustki widać tylko logowanie, regulamin, prywatność i ich pliki",async()=>{
 const {PUBLIC_WHEN_CLOSED:ok}=await mod("functions/_start.js");
 for(const p of ["/login/","/terms/","/privacy/","/us/terms/","/de/privacy/","/src/login.js","/de/src/login.js","/src/countdown.css","/src/waitlist.js","/de/src/waitlist.js","/assets/favicon.svg","/assets/owltips-logo-limonka.svg","/assets/arena-football.webp","/robots.txt","/favicon.ico","/assets/start-stadium.webp","/sitemap.xml","/gate"]) assert.ok(ok.test(p),p);
 for(const p of ["/index.html","/index","/de/index.html","/news/abc","/news/rss.xml","/sources/","/src/platform-v3.js","/src/admin-console.js","/data/rankings/atp.json","/home/","/admin.js","/start/","/i18n/en.json","/assets/hero-sports.jpg"]) assert.ok(!ok.test(p),p);
});
test("przepustka: podpis, termin, cudzy klucz",async()=>{
 const {makePass,hasPass}=await mod("functions/_start.js"),now=Date.now(),r=c=>new Request("https://owltips.app/",{headers:{cookie:"a=1; owl-gate="+c}}),env={GATE_SECRET:"s1"};
 const good=await makePass("s1",now+60000); assert.equal(await hasPass(r(good),env),true); assert.equal(await hasPass(r(good),{}),false);
 assert.equal(await hasPass(r(await makePass("s2",now+60000)),env),false); assert.equal(await hasPass(r(await makePass("s1",now-1)),env),false); assert.equal(await hasPass(r(good.replace(/^\d{13}/,String(now+9e9))),env),false);
});
test("wejście: przepustkę dostaje tylko admin i redaktor",async()=>{
 const {onRequestPost}=await mod("functions/gate.js"),real=globalThis.fetch,call=(res,auth="Bearer "+"a".repeat(30),env={GATE_SECRET:"s"})=>{globalThis.fetch=async()=>res;return onRequestPost({request:new Request("https://owltips.app/gate",{method:"POST",headers:auth?{authorization:auth}:{}}),env})};
 try{
  for(const [p,want] of [[{role:"admin"},true],[{role:"user",editor:true},true],[{role:"user",vip:true},false],[{role:"premium",chat_mod:true},false]]){const r=await call(Response.json({profile:p}));assert.equal((await r.json()).ok,want);const c=r.headers.get("set-cookie");assert.equal(!!c,want);if(want)assert.match(c,/HttpOnly; Secure; SameSite=Lax/);}
  assert.deepEqual(await (await call(Response.json({error:"not_open"},{status:403}))).json(),{ok:false}); assert.equal((await call(Response.json({}),null)).status,401); assert.equal((await call(Response.json({profile:{role:"admin"}}),undefined,{})).status,503); assert.equal((await call(new Response("",{status:500}))).status,503);
  assert.deepEqual(await (await call(Response.json({}),undefined,{SITE_OPEN_AT:"2026-01-01T00:00:00Z"})).json(),{open:true});
 }finally{globalThis.fetch=real}
});
test("mapa strony przed otwarciem ma tylko stronę główną",async()=>{
 const {onRequestGet}=await mod("functions/sitemap.xml.js"); assert.deepEqual([...(await (await onRequestGet({env:{SITE_OPEN_AT:"2099-01-01T00:00:00Z"}})).text()).matchAll(/<loc>([^<]+)/g)].map(m=>m[1]),["https://owltips.app/"]);
});
test("strona z licznikiem: zapis na listę, trzy ikony social i nic więcej",()=>{
 const h=read("start/index.html"),main=h.slice(h.indexOf("<main>"),h.indexOf("</main>"));
 for(const gone of ["Graj odpowiedzialnie","/terms/","o północy","Obserwuj nas","w jednym miejscu"]) assert.ok(!main.includes(gone),gone);
 const at=["Owltips na X","Owltips na YouTube"].map(x=>main.indexOf(x)); assert.ok(at.every((v,i)=>v>0&&(!i||v>at[i-1]))); assert.ok(!/facebook\.com|tiktok\.com/.test(main)); assert.ok(main.includes('id="wl-open"'));
 for(const id of new Set([...(read("src/waitlist.js")+read("src/countdown.js")).matchAll(/\$\("([\w-]+)"\)/g)].map(m=>m[1]))) assert.ok(h.includes('id="'+id+'"'),id);
 // 26.12.2026, 18:52: bez okienka i bez zgód; przycisk zamienia się w pole e-mail, języki to flagi.
 assert.ok(!h.includes("<dialog")&&!h.includes("wl-adult")&&!/18 lat/.test(h)); assert.ok(main.indexOf('id="wl-email"')<main.indexOf('id="wl-send"')&&main.indexOf('id="wl-send"')<main.indexOf('class="socials"')&&main.indexOf('class="socials"')<main.indexOf('class="langs"')); assert.equal((h.match(/class="flag f-/g)||[]).length,6);
});
test("link do zmiany hasła prowadzi na stronę logowania przed otwarciem i po nim (etap 2)",async()=>{
 const {onRequest}=await mod("functions/_middleware.js"),go=async(u,env={})=>{const r=await onRequest({request:new Request("https://owltips.app"+u),env,next:async()=>new Response("ok")});return r.headers.get("location")},open={SITE_OPEN_AT:"2026-01-01T00:00:00Z",ASSETS:{fetch:async()=>new Response("ok")}};
 for(const env of [{},open]){ assert.equal(await go("/?auth=reset-password&code=abc",env),"/login/?auth=reset-password&code=abc"); assert.equal(await go("/home/?token_hash=x&type=recovery",env),"/login/?token_hash=x&type=recovery"); }
 assert.equal(await go("/?code=abc",open),null);
});
test("adresy sekcji bez #: serwer oddaje platformę w języku czytelnika, a przed otwarciem odsyła na licznik (28.12.2026, 11:18)",async()=>{
 const {onRequest}=await mod("functions/_middleware.js"),go=async(u,cookie,open)=>{let file=null;const r=await onRequest({request:new Request("https://owltips.app"+u,{headers:{cookie}}),env:{SITE_OPEN_AT:open?"2020-01-01T00:00:00Z":"2099-01-01T00:00:00Z",ASSETS:{fetch:async(q)=>{file=new URL(q.url).pathname;return new Response("x");}}},next:async()=>new Response("nf",{status:404})});return [r.status,file||r.headers.get("location")];};
 assert.deepEqual(await go("/dashboard","owltips-lang=pl",true),[200,"/"]); assert.deepEqual(await go("/rankings/nba","owltips-lang=de",true),[200,"/de/"]); assert.deepEqual(await go("/dashboard","owltips-lang=pl",false),[302,"/"]); assert.equal((await go("/nie-ma","owltips-lang=pl",true))[0],404);
});
test("zalogowany nie widzi formularza logowania (30.12.2026)",async()=>{
 const {onRequest}=await mod("functions/_middleware.js"),{makePass}=await mod("functions/_start.js"),env={GATE_SECRET:"s1",SITE_OPEN_AT:"2099-01-01T00:00:00Z",ASSETS:{fetch:async()=>new Response("<html></html>")}},real=globalThis.HTMLRewriter;
 const attrs=async cookie=>{const set=[];globalThis.HTMLRewriter=class{on(sel,h){if(sel==="html")h.element({setAttribute:n=>set.push(n)});return this}transform(r){return r}};await onRequest({request:new Request("https://owltips.app/login/",{headers:cookie?{cookie:"owl-gate="+cookie}:{}}),env,next:async()=>new Response("ok")});return set};
 try{ assert.ok((await attrs(await makePass("s1",Date.now()+60000))).includes("data-pass")); assert.ok(!(await attrs(await makePass("s1",Date.now()-1))).includes("data-pass")); assert.ok(!(await attrs()).includes("data-pass")); }finally{globalThis.HTMLRewriter=real}
 const h=read("login/index.html"),js=read("src/login.js"); assert.ok(h.indexOf('r.hasAttribute("data-pass")')>0&&h.indexOf('r.hasAttribute("data-pass")')<h.indexOf("<body")); assert.match(read("src/login.css"),/\.lg-entering \.lg-page main\{visibility:hidden\}/); assert.match(js,/if \(!\(await allowed\(\)\)\) \{ show\(\); return; \}/); assert.match(js,/go\(\); else \{ show\(\);/); /* powrót z Google: znak ładowania zamiast formularza (31.12.2026, 20:58) */ assert.ok(h.indexOf("[?&]code=")>0&&h.indexOf("[?&]code=")<h.indexOf("<body")); assert.ok(read("index.html").includes('classList.add("entering")')&&read("src/auth.js").includes('classList.remove("entering")'));
});
test("bukmacherzy według adresu IP: język niczego nie zmienia (30.12.2026)",async()=>{
 const {onRequest}=await mod("functions/_middleware.js"),env={SITE_OPEN_AT:"2026-01-01T00:00:00Z",ASSETS:{fetch:async()=>new Response("<html></html>",{headers:{"content-type":"text/html",etag:'"x"'}})}},real=globalThis.HTMLRewriter;
 const ask=async(country,lang)=>{const set={};globalThis.HTMLRewriter=class{on(sel,h){h.element({setAttribute:(n,v)=>set[n]=v,setInnerContent(){}});return this}transform(r){return r}};const request=new Request("https://owltips.app/tips",{headers:{cookie:"owltips-lang="+lang,"cf-ipcountry":"PL"}});Object.defineProperty(request,"cf",{value:country&&{country}});const r=await onRequest({request,env,next:async()=>new Response("ok")});return [set["data-books"],r.headers.get("etag")]};
 try{ for(const lang of ["pl","de","us"]){ assert.equal((await ask("PL",lang))[0],undefined); for(const c of ["US","FR","T1",null]) assert.equal((await ask(c,lang))[0],"none"); assert.equal((await ask("DE",lang))[0],"de"); assert.equal((await ask("ES",lang))[0],"es"); assert.equal((await ask("PT",lang))[0],"pt"); assert.equal((await ask("IT",lang))[0],"it"); assert.notEqual((await ask("DE",lang))[1],(await ask("ES",lang))[1]); assert.notEqual((await ask("PL",lang))[1],(await ask("DE",lang))[1]); } }finally{globalThis.HTMLRewriter=real}
 const js=read("src/platform-v3.js"); assert.match(js,/NO_BOOKS = document\.documentElement\.dataset\.books === "none"/); assert.match(js,/vb\.data\?\.region === null\) noBooks\("lb"/); assert.ok(!js.includes('noBooks("vb"')&&!js.includes('noBooks("do"'),"Market Edge i Dropping odds są w każdym kraju (23:09)");
 assert.match(read("src/platform-v3.css"),/html\[data-books=none\] :is\(\.at-home,#help-value,\[data-nav=value\]\)\{display:none!important\}/); assert.match(read("src/alerts.js"),/status\.region === null/);
 // Każda firma z Niemiec i Hiszpanii ma nazwę i logo (31.12.2026).
 for(const p of ["winamax_de","betano_de","betway_de","sportingbet_de","bet365_de","williamhill_es","placard_pt","solverde_pt","bwin_de"]){ assert.ok(js.includes(p+": \"")); assert.ok(require("node:fs").statSync("assets/"+p.replace(/_[a-z]{2}$/,"")+".webp").size>1000); }
});
