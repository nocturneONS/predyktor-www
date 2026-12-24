"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,".."),read=(f)=>fs.readFileSync(path.join(root,f),"utf8");
const mod=(f)=>import(require("node:url").pathToFileURL(path.join(root,f)).href);
test("angielski: każdy tekst ma tłumaczenie, a pliki w en/ są zbudowane z bieżących źródeł",async()=>{
 const {build}=await mod("tools/build-i18n.mjs"),{out,missing,unused}=build("en");
 assert.deepEqual([...missing],[],"dopisz brakujące teksty do i18n/en.json");
 assert.deepEqual(unused,[],"nieużywane wpisy w i18n/en.json");
 for(const [f,s] of Object.entries(out)) assert.ok(fs.existsSync(path.join(root,f))&&read(f)===s,f+": uruchom node tools/build-i18n.mjs");
});
test("angielski: liczby w tłumaczeniach zgadzają się z polskimi",()=>{
 const n=(s)=>(s.match(/\d+(?:[.,: ]\d+)*/g)||[]).map((x)=>x.replace(/[., ]/g,"")).sort().join();
 for(const [pl,en] of Object.entries(JSON.parse(read("i18n/en.json")).text)) assert.equal(n(en),n(pl),pl);
});
test("angielski: nazwy typów i rynków z serwera",()=>{
 const w={};vm.runInNewContext(read("i18n/en.server.js"),{window:w});const t=w.OwlServerText;
 for(const [pl,en] of [["Arsenal wygra","Arsenal to win"],["Powyżej 2,5 gola","Over 2.5 goals"],["Boston Celtics -4,5","Boston Celtics -4.5"],["Utah Jazz −4,5 w 1. kwarcie","Utah Jazz −4.5 in the 1st quarter"],
  ["Denver Nuggets wygra i poniżej 236,5 punktu","Denver Nuggets to win and under 236.5 points"],["Poniżej 5,5 gola w 60 minutach","Under 5.5 goals in 60 minutes"],["Detroit Pistons wygra 1. kwartę","Detroit Pistons to win the 1st quarter"],
  ["Nikola Jokić powyżej 11,5 zbiórki","Nikola Jokić over 11.5 rebounds"],["Luka Dončić poniżej 45,5 pkt, zb. i as.","Luka Dončić under 45.5 pts + reb + ast"],["Nikola Jokić: bez triple-double","Nikola Jokić: no triple-double"],
  ["Vitality +1,5 mapy","Vitality +1.5 maps"],["Dokładny wynik 2:0 (A – B)","Exact score 2:0 (A – B)"],["Suma punktów w 1. kwarcie","1st quarter total points"],["Philadelphia 76ers wygra","Philadelphia 76ers to win"],["Nieznany tekst","Nieznany tekst"]]) assert.equal(t(pl),en);
});
test("wybór języka: ciasteczko, potem przeglądarka, inny język = angielski",async()=>{
 const src=read("functions/_lang.js"),{pickLang,pagePath}=await import("data:text/javascript,"+encodeURIComponent(src));
 const p=(cookie,al)=>pickLang(new Request("https://owltips.app/",{headers:{...(cookie&&{cookie}),...(al&&{"accept-language":al})}}));
 assert.equal(p("","pl-PL,pl;q=0.9,en;q=0.8"),"pl");assert.equal(p("","en-US,en;q=0.9"),"en");assert.equal(p("","de-DE,de;q=0.9"),"en");assert.equal(p("","de,pl;q=0.5,en;q=0.3"),"pl");
 assert.equal(p("a=1; owltips-lang=en","pl"),"en");assert.equal(p("owltips-lang=pl","en"),"pl");assert.equal(p("owltips-lang=xx","pl"),"pl");assert.equal(p("",""),"pl");
 assert.equal(pagePath("en","/login/"),"/en/login/");assert.equal(pagePath("pl","/"),"/");
});
