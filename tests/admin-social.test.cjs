"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
test("Social media: ekran podłączony do menu, kodu i tras admina",()=>{
 const html=read("src/admin-console-markup.js"),loader=read("src/admin-console.js"),js=read("src/admin-social.js");
 for(const t of ['data-view="social"','id="view-social"','id="social-list"','id="social-history"','id="social-count"']) assert.ok(html.includes(t),"brak "+t);
 assert.ok(loader.includes('"admin-social"')&&loader.includes('["social","Social media","social-count"]'));
 for(const t of ['"/admin/social"','"/admin/social/ai"','https://x.com/intent/post?text=']) assert.ok(js.includes(t),"brak "+t);
 for(const p of ["X","TikTok","YouTube"]) assert.ok(js.includes('"'+p+'"'),p);
 assert.ok(!/facebook/i.test(js),"Facebook usunięty (właściciel, 27.12.2026)");
 assert.equal(loader.match(/VERSION="([^"]+)"/)[1],read("index.html").match(/admin-console\.js\?v=([^"]+)"/)[1]);
});
