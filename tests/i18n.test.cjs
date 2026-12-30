"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,".."),read=(f)=>fs.readFileSync(path.join(root,f),"utf8");
const mod=(f)=>import(require("node:url").pathToFileURL(path.join(root,f)).href);
const LANGS=["de","es","it","pt","us"],dict=(l)=>JSON.parse(read("i18n/"+l+".json"));
test("języki: każdy tekst ma tłumaczenie, a zbudowane pliki odpowiadają bieżącym źródłom",async()=>{
 const {build,LOCALE,newsText}=await mod("tools/build-i18n.mjs");assert.deepEqual(Object.keys(LOCALE),LANGS);
 assert.equal(read("functions/_text.js"),newsText(),"uruchom node tools/build-i18n.mjs");
 for(const l of LANGS){const {out,missing,unused}=build(l);
  assert.deepEqual([...missing],[],l+": dopisz brakujące teksty do i18n/"+l+".json");assert.deepEqual(unused,[],l+": nieużywane wpisy");
  for(const [f,s] of Object.entries(out)) assert.ok(fs.existsSync(path.join(root,f))&&read(f)===s,f+": uruchom node tools/build-i18n.mjs");}
});
test("języki: ten sam zestaw tekstów, liczby zgodne z polskimi",()=>{
 const n=(s)=>(s.match(/\d+(?:[.,: ]\d+)*/g)||[]).map((x)=>x.replace(/[., ]/g,"")).sort().join();
 for(const l of LANGS){const d=dict(l);for(const [pl,x] of Object.entries(d.text)) assert.equal(n(x),n(pl),l+": "+pl);
  for(const k of ["exact","units","forms"]) assert.deepEqual(Object.keys(d.server[k]).sort(),Object.keys(dict("us").server[k]).sort(),l+" "+k);
  assert.doesNotMatch(JSON.stringify(Object.values(d.text)),/ zł/,l);}
});
test("języki: nazwy typów i rynków z serwera",()=>{
 const t=(l)=>{const w={};vm.runInNewContext(read(l+"/src/server-text.js"),{window:w});return w.OwlServerText};
 const all=["Arsenal wygra","Powyżej 2,5 gola","Boston Celtics -4,5","Utah Jazz −4,5 w 1. kwarcie","Denver Nuggets wygra i poniżej 236,5 punktu","Poniżej 5,5 gola w 60 minutach","Detroit Pistons wygra 1. kwartę","Colorado Avalanche wygra w 60 minutach","Nikola Jokić powyżej 11,5 zbiórki","Luka Dončić poniżej 45,5 pkt, zb. i as.","Nikola Jokić: bez triple-double","Vitality +1,5 mapy","Dokładny wynik 2:0 (A – B)","Suma punktów w 1. kwarcie","Philadelphia 76ers wygra","Nieznany tekst"];
 assert.deepEqual(all.map(t("us")),["Arsenal to win","Over 2.5 goals","Boston Celtics -4.5","Utah Jazz −4.5 in the 1st quarter","Denver Nuggets to win and under 236.5 points","Under 5.5 goals in 60 minutes","Detroit Pistons to win the 1st quarter","Colorado Avalanche to win in 60 minutes","Nikola Jokić over 11.5 rebounds","Luka Dončić under 45.5 pts + reb + ast","Nikola Jokić: no triple-double","Vitality +1.5 maps","Exact score 2:0 (A – B)","1st quarter total points","Philadelphia 76ers to win","Nieznany tekst"]);
 assert.deepEqual(["Zwycięzca meczu","Handicap w 1. kwarcie","Powyżej 2,5 gola"].map(t("us")),["Moneyline","1st quarter spread","Over 2.5 goals"]);
 assert.deepEqual(all.slice(0,6).map(t("de")),["Arsenal gewinnt","Über 2,5 Tore","Boston Celtics -4,5","Utah Jazz −4,5 im 1. Viertel","Denver Nuggets gewinnt und unter 236,5 Punkte","Unter 5,5 Tore in 60 Minuten"]);
 for(const l of LANGS) for(const s of all.slice(0,-1)) assert.doesNotMatch(t(l)(s),/wygra|owyżej|oniżej|kwar|minutach|gola|punktu|Dokładny|: bez |undefined|\{/,l+": "+s);
});
test("angielski amerykański: osobne słownictwo, bez wersji United Kingdom",()=>{
 const us=JSON.stringify(Object.values(dict("us").text)); assert.doesNotMatch(us,/football|bookmaker|colour|favour|e-mail|\d (January|December)/i);
 for(const f of ["index","login/index","start/index"]) assert.match(read("us/"+f+".html"),/<html lang="en-US" data-lang="us"/);
 assert.ok(!fs.existsSync(path.join(root,"en")),"wersji United Kingdom nie ma (30.12.2026)");
});
test("wybór języka: ciasteczko, potem kraj, potem przeglądarka, inny = angielski",async()=>{
 const src=read("functions/_lang.js"),{pickLang,pagePath}=await import("data:text/javascript,"+encodeURIComponent(src));
 const p=(cookie,al)=>pickLang(new Request("https://owltips.app/",{headers:{...(cookie&&{cookie}),...(al&&{"accept-language":al})}}));
 assert.equal(p("","pl-PL,pl;q=0.9,en;q=0.8"),"pl");assert.equal(p("","en-US,en;q=0.9"),"us");assert.equal(p("","en-GB,en;q=0.9"),"us");assert.equal(p("","de-DE,de;q=0.9"),"de");assert.equal(p("","pt-BR,pt;q=0.9,en;q=0.8"),"pt");assert.equal(p("","uk-UA,uk;q=0.9,en;q=0.8"),"us");assert.equal(p("","sv,pl;q=0.5,en;q=0.3"),"pl");assert.equal(p("","sv-SE"),"us");
 assert.equal(p("a=1; owltips-lang=en","pl"),"us");assert.equal(p("owltips-lang=pl","en"),"pl");assert.equal(p("owltips-lang=xx","pl"),"pl");assert.equal(p("",""),"us");
 const c=(country,cookie="",al="pl")=>pickLang({headers:new Headers({cookie,"accept-language":al}),cf:{country}}); // kraj ma pierwszeństwo przed przeglądarką, wybór użytkownika przed krajem
 for(const [k,l] of Object.entries({PL:"pl",DE:"de",AT:"de",ES:"es",MX:"es",IT:"it",PT:"pt",BR:"pt",UA:"us",GB:"us",JE:"us",US:"us",CA:"us",FR:"us",CZ:"us"})) assert.equal(c(k),l,k); assert.equal(c("DE","owltips-lang=pl"),"pl"); assert.equal(c("XX"),"pl"); assert.equal(c("T1","","sv"),"us");
 assert.equal(pagePath("us","/login/"),"/us/login/");assert.equal(pagePath("pl","/"),"/");
 const listed=[...read("src/platform-v3.js").matchAll(/\["([a-z]{2})", "[A-Z]{2}", "[a-z]{2}", "[^"]+", true\]/g)].map((m)=>m[1]).sort();assert.deepEqual(listed,["de","es","it","pl","pt","us"],"menu języków = języki serwera");
});
test("język po kraju wszędzie: licznik, logowanie, platforma przed otwarciem i po nim, wpis (26.12.2026, 19:00)",async()=>{
 const url=(f)=>require("node:url").pathToFileURL(path.join(root,f)).href,{onRequest}=await import(url("functions/_middleware.js")),{makePass}=await import(url("functions/_start.js"));
 const pass="owl-gate="+await makePass("s",Date.now()+6e4),open={SITE_OPEN_AT:"2026-01-01T00:00:00Z"},closed={SITE_OPEN_AT:"2099-01-01T00:00:00Z",GATE_SECRET:"s"};
 class RW{on(){return this}transform(r){return r}} const had=globalThis.HTMLRewriter; globalThis.HTMLRewriter=RW;
 try{
  const go=async(p,country,env,cookie="")=>{let file=p;const r=new Request("https://owltips.app"+p,{headers:{cookie,"accept-language":"pl"}});Object.defineProperty(r,"cf",{value:{country}});
   const res=await onRequest({request:r,env:{...env,ASSETS:{fetch:async(q)=>{file=new URL(q.url).pathname;return new Response("x")}}},next:async()=>new Response("x")});return [res.headers.get("content-language"),file];};
  for(const [c,l,d] of [["PL","pl",""],["DE","de","/de"],["GB","us","/us"],["FR","us","/us"],["US","us","/us"]]){
   const h=l==="us"?"en-US":l; assert.deepEqual(await go("/",c,closed),[h,d+"/start/"]); assert.deepEqual(await go("/login/",c,closed),[h,d+"/login/"]);
   assert.deepEqual(await go("/",c,closed,pass),[h,d+"/"]); assert.deepEqual(await go("/",c,open),[h,d+"/"]); assert.deepEqual(await go("/login/",c,open),[h,d+"/login/"]); }
  assert.deepEqual(await go("/","FR",closed,pass+"; owltips-lang=it"),["it","/it/"]); // ręczny wybór zostaje po zalogowaniu
 // Stare adresy United Kingdom prowadzą do tej samej strony w United States (30.12.2026, 22:08).
  for(const [from,to] of [["/en","/us/"],["/en/","/us/"],["/en/login/?a=1","/us/login/?a=1"],["/en/news/a-b","/us/news/a-b"]]) for(const env of [open,closed]){const res=await onRequest({request:new Request("https://owltips.app"+from),env,next:()=>assert.fail(from)}); assert.deepEqual([res.status,res.headers.get("location")],[301,to]);}
 }finally{globalThis.HTMLRewriter=had}
});

test("wersja każdego pliku w adresie zgadza się z jego treścią",async()=>{
 const {stamp}=await import("../tools/build-i18n.mjs"); for(const [f,s] of Object.entries(stamp())) assert.equal(read(f),s,f+": uruchom node tools/build-i18n.mjs");
});
