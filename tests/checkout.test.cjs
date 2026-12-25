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
 const terms=read("terms/index.html"); assert.match(terms,/§5\. Refunds and withdrawal from the contract/); assert.equal((terms.match(/<h2>/g)||[]).length,8);
});
