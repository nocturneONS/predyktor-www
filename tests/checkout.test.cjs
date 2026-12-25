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
 assert.doesNotMatch(js,/19[.,]99|0x[0-9a-fA-F]{40}|https?:\/\//); assert.match(js,/body: \{ plan: p\.code, asset: pick \}/); assert.match(js,/window\.qrcode/);
});
