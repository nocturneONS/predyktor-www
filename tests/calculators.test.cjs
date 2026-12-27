const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../src/calculators.js"),"utf8"),win={};
new Function("window","document",src)(win,{addEventListener(){},getElementById(){return null}});
const {parseNum,parseOdds,margin,value,kelly,arbitrage,accumulator}=win.OwlCalc.math,near=(a,b,d=1e-6)=>assert.ok(Math.abs(a-b)<d,a+" ≠ "+b);
test("kalkulatory: liczby i kursy w każdym zapisie",()=>{
 assert.equal(parseNum("1 234,5",false),1234.5); assert.equal(parseNum("1,234.5",true),1234.5); assert.equal(parseNum("1.85",false),1.85); assert.equal(parseNum("1,85",true),1.85); assert.equal(parseNum("1.234,5",false),1234.5); for(const x of ["","abc","1..2","1,2,3"]) assert.equal(parseNum(x,false),null);
 near(parseOdds("1,85","dec",false),1.85); near(parseOdds("17/20"),1.85); near(parseOdds("−110"),1+100/110); near(parseOdds("+150"),2.5); near(parseOdds("150","american"),2.5); near(parseOdds("2.5","american",true),2.5);
 for(const x of ["1","0,5","-50","+20","5/0","","1/","-1,5"]) assert.equal(parseOdds(x,"dec",false),null,x);
});
test("kalkulatory: rachunki na znanych przykładach",()=>{
 const m=margin([1.9,1.9]); near(m.margin,2/1.9-1); near(m.fair[0].odds,2); near(m.fair[0].chance,.5); near(m.payout,.95);
 const v=value(2.1,.52,100,0); near(v.ev,.092); near(v.amount,9.2); near(v.breakEven,1/2.1); near(v.minOdds,1/.52); near(value(2.1,.52,100,12).ev,.52*2.1*.88-1); near(value(value(2.1,.52,1,12).minOdds,.52,1,12).ev,0);
 const k=kelly(1000,2.1,.52,.5,0); near(k.full,.092/1.1); near(k.stake,1000*.092/1.1/2); assert.equal(kelly(1000,1.5,.5,1,0).stake,0); assert.equal(kelly(1000,1.05,.99,1,12).stake,0);
 const a=arbitrage(100,[2.1,2.05],0); near(a.stakes[0]+a.stakes[1],100); near(a.stakes[0]*2.1,a.payout); near(a.stakes[1]*2.05,a.payout); near(a.profit,a.payout-100); assert.ok(a.profit>0); assert.ok(arbitrage(100,[2.1,2.05],12).profit<0);
 const c=accumulator(10,[1.5,1.8,2],0); near(c.total,5.4); near(c.payout,54); near(c.profit,44); near(accumulator(10,[1.5,1.8,2],12).payout,47.52); near(c.chance,1/5.4);
});
test("kalkulatory: sekcja dla każdego, w górnym menu po Strategiach, bez wysyłania danych (właściciel, 27.12.2026, 22:16)",()=>{
 const read=(f)=>fs.readFileSync(path.join(__dirname,"..",f),"utf8"); assert.equal(win.OwlCalc.ids.length,6); assert.ok(!/fetch\(|localStorage|sessionStorage/.test(src)); assert.ok(read("src/platform-v3.js").includes('calculators: "#calculators-view"'));
 const ids=[...read("src/strategies-library.js").matchAll(/id:"([a-z0-9-]+)"/g)].map(m=>m[1]); for(const m of src.matchAll(/strategy: "([a-z-]+)"/g)) assert.ok(ids.includes(m[1]),m[1]);
 for(const l of ["de","en","es","it","pt","us"]) assert.ok(!/Kalkulator|Stawka|Szansa/.test(read(l+"/src/calculators.js").replace(/^\s*\/\/.*$|\/\*\*.*?\*\/|\/\/.*$/gm,"")),l);
});
