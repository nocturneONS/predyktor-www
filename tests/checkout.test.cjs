"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=(f)=>fs.readFileSync(path.join(__dirname,"..",f),"utf8"),js=read("src/checkout.js"),platform=read("src/platform-v3.js"),html=read("index.html");
test("zakup: skrypt przed platformą, adresy sekcji i plany zgodne z serwerem",()=>{
 assert.ok(html.indexOf("/src/checkout.js")>html.indexOf("/src/vendor/qrcode.min.js")&&html.indexOf("/src/checkout.js")<html.indexOf("/src/platform-v3.js"));
 assert.deepEqual([...platform.matchAll(/\{ id: "(\w+)", name: "Premium /g)].map((m)=>m[1]),["month","year","lifetime"]);
 assert.match(platform,/OwlCheckout\?\.match\(location\.hash\)\) \{ showView\("vip"\)/);
});
test("zakup: bez włączonych płatności przyciski zostają nieaktywne",()=>{
 assert.match(platform,/data-plan="' \+ p\.id \+ '" disabled>/); assert.match(js,/e\.status === 404\) enabled = false/);
});
test("zakup: kwota i adres tylko z serwera, kod QR powstaje lokalnie",()=>{
 assert.doesNotMatch(js,/19[.,]99|0x[0-9a-fA-F]{40}|https?:\/\//); assert.match(js,/body: \{ plan: p\.code, asset: pick, consent: true, consent_version: options\.consent\.version/); assert.match(js,/window\.qrcode/);
});
test("zakup: zgoda niezaznaczona z góry, jednoznaczny przycisk, regulamin pod /terms/",()=>{
 assert.match(js,/id="co-consent"' \+ \(agreed \? " checked" : ""\)/); assert.match(js,/agreed = false;\n    renderCheckout/); assert.match(js,/Zamawiam z obowiązkiem zapłaty/); assert.doesNotMatch(js,/Wyrażam zgodę/,"treść zgody tylko z serwera");
 assert.match(js,/options\.terms\.lang/);
 const shape=(t)=>t.trim().split("\n").map((l)=>l.match(/^(§\d|\d+\.|-)/)?.[0]||"p").join(" "), source=(l)=>read("i18n/terms/"+l+".txt");
 for(const l of ["pl","en","de","es","fr","it","pt","uk"]){
  assert.equal(shape(source(l)),shape(source("pl")),l+": te same punkty co po polsku");
  const page=read((l==="pl"?"":l+"/")+"terms/index.html"); assert.equal((page.match(/<h2>/g)||[]).length,8,l); assert.match(page,new RegExp('<html lang="'+l+'"')); assert.equal((page.match(/<ol>/g)||[]).length,(page.match(/<\/ol>/g)||[]).length,l);
 }
});
