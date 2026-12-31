// Strony newsów renderowane na serwerze (etap 3, 26.12.2026): języki w adresie, kategorie, brak artykułu, awaria.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{pathToFileURL}=require("node:url");
const root=path.join(__dirname,".."),mod=(f)=>import(pathToFileURL(path.join(root,f)).href);
const env={ASSETS:{fetch:async(u)=>new Response(fs.readFileSync(path.join(root,new URL(u).pathname,"index.html")))}},real=globalThis.fetch;
const post={id:"1",slug:"kontuzja-igi",title:"Kontuzja <b>Igi</b>",lead:"Wstęp.",body_md:"Tekst z [linkiem](/news/inny-wpis).",tags:["Iga"],category:"tennis",topic:"injury",source_items:[{source:"BBC",url:"https://bbc.com/a"}],cover_key:"news/covers/a-1734800000000.webp",publish_at:"2026-12-20T10:00:00Z",updated_at:"2026-12-20T10:05:00Z",read_min:2};
const item=(i)=>({kind:"post",slug:"wpis-"+i,title:"Wpis "+i,category:"football",topic:"interview",cover_key:"news/covers/b-1734800000000.webp",published_at:"2026-12-19T10:00:00Z",read_min:1,source:"Sky <Sports>"});
function api(fn){globalThis.fetch=async(u)=>{const r=fn(new URL(u));return r instanceof Response?r:Response.json(r)}}
const get=async(file,url,params,cf)=>{const {onRequestGet}=await mod(file),request=new Request("https://owltips.app"+url);if(cf)Object.defineProperty(request,"cf",{value:cf});const res=await onRequestGet({params,env,request,next:()=>new Response("dalej",{status:299})});return {res,html:await res.text()}};
const slug="functions/[lang]/news/[slug].js";
test.afterEach(()=>{globalThis.fetch=real});

test("artykuł: własny adres, hreflang tylko dla gotowych języków, bez obcego HTML",async()=>{
 api((u)=>({post:{...post,...(u.searchParams.get("lang")==="de"?{lang:"de",title:"Verletzung"}:{})},latest:[item(1)],related:[item(2)],langs:["pl","de","en","us"]}));
 const {res,html}=await get(slug,"/pl/news/kontuzja-igi",{lang:"pl",slug:"kontuzja-igi"}); assert.equal(res.status,200); assert.equal(res.headers.get("content-language"),"pl");
 assert.ok(html.includes('<link rel="canonical" href="https://owltips.app/pl/news/kontuzja-igi">')); assert.deepEqual([...html.matchAll(/hreflang="([\w-]+)" href="https:\/\/owltips\.app(\/[^"]*news\/[^"]*)"/g)].map(m=>m[1]+m[2]),["de/de/news/kontuzja-igi","pl/pl/news/kontuzja-igi","en-US/us/news/kontuzja-igi","x-default/news/kontuzja-igi"]);
 assert.ok(html.includes("<title>Kontuzja &lt;b&gt;Igi&lt;/b&gt;</title>")); assert.ok(html.includes("<h1>Kontuzja &lt;b&gt;Igi&lt;/b&gt;</h1>")&&!html.includes("<b>Igi</b>")); assert.ok(html.includes('href="/pl/news/inny-wpis"')&&html.includes('href="/pl/news/wpis-1"')&&html.includes('<span>Zawodnicy</span></nav>')&&!html.includes('/news/injuries')&&!html.includes('/news/tennis'),"okruszek to kategoria, nie dyscyplina");
 assert.ok(html.includes('id="post-tips" class="post-tips" hidden></div>'),"o typie serwer strony nic nie mówi"); assert.ok(!html.includes("aktualizacja <time"),"zmiana po 5 minutach to nie aktualizacja");
 for(const x of ["x.com/intent","data-copy="]) assert.ok(html.includes(x),x); assert.ok(!/wa\.me|t\.me\/share|facebook/i.test(html));
 assert.ok(html.includes('<section id="home-view" hidden')&&!/<section id="post-view" hidden/.test(html));
 const de=await get(slug,"/de/news/kontuzja-igi",{lang:"de",slug:"kontuzja-igi"}); assert.ok(de.html.includes('<html lang="de"')&&de.html.includes("<h1>Verletzung</h1>")&&de.html.includes('href="https://owltips.app/de/news/kontuzja-igi"'));
 // Brak tłumaczenia: polska treść, więc wyszukiwarka dostaje polski adres.
 const it=await get(slug,"/it/news/kontuzja-igi",{lang:"it",slug:"kontuzja-igi"}); assert.ok(it.html.includes('rel="canonical" href="https://owltips.app/pl/news/kontuzja-igi"')&&it.html.includes('class="post-article" lang="pl"')&&!it.html.includes('hreflang="it" href="https://owltips.app/it/news/kontuzja-igi"'));
});
test("lista: układ, numery stron; adresy dawnych kategorii i dyscyplin do wszystkich newsów (27.12.2026, 18:29: bez filtrów)",async()=>{
 let asked=[];api((u)=>{asked.push(u.search);return {items:[item(1),item(2),item(3),item(4)],pages:9}}); const index="functions/[lang]/news/index.js";
 const a=await get(index,"/us/news?page=2",{lang:"us"}); assert.deepEqual([a.res.status,a.res.headers.get("location")],[301,"/us/news"],"numerów stron nie ma (29.12.2026, 9:57)");
 const b=await get(index,"/pl/news",{lang:"pl"}); assert.equal(asked[0],""); const top=b.html.split('class="nw-top"')[1].split('class="nw-boxes"'); assert.equal((top[0].match(/<article/g)||[]).length,3); assert.ok(top[0].indexOf("wpis-1")<top[0].indexOf("nw-two")&&!b.html.includes("nw-pages"));
 for(const old of ["injuries","events","transfers","interviews","general"]){const x=await get(slug,"/pl/news/"+old,{lang:"pl",slug:old}); assert.deepEqual([x.res.status,x.res.headers.get("location")],[301,"/pl/news"],old);}
 const d=await get(slug,"/pl/news/hockey",{lang:"pl",slug:"hockey"}); assert.deepEqual([d.res.status,d.res.headers.get("location")],[301,"/pl/news"]);
});
test("brak artykułu to 404 z komunikatem, awaria to 503, obcy język idzie dalej",async()=>{
 api((u)=>u.pathname==="/news/post"?new Response("{}",{status:404}):{items:[item(1)]}); const a=await get(slug,"/pl/news/nie-ma",{lang:"pl",slug:"nie-ma"}); assert.equal(a.res.status,404); assert.ok(a.html.includes("Nie ma takiego newsa")&&a.html.includes("Wpis 1")&&a.html.includes("noindex"));
 api(()=>new Response("",{status:500})); const b=await get(slug,"/pl/news/jest",{lang:"pl",slug:"jest"}); assert.equal(b.res.status,503); assert.ok(b.res.headers.get("retry-after")&&!b.html.includes("Nie ma takiego newsa"));
 assert.equal((await get(slug,"/xx/news/jest",{lang:"xx",slug:"jest"})).res.status,299);
});
test("adres bez języka prowadzi do wersji według kraju; strona Wiadomości ma linki w kodzie",async()=>{
 const r=await get("functions/news/[slug].js","/news/abc?x=1",{slug:"abc"},{country:"DE"}); assert.equal(r.res.status,302); assert.equal(r.res.headers.get("location"),"/de/news/abc?x=1"); assert.equal((await get("functions/news/index.js","/news",{},{country:"US"})).res.headers.get("location"),"/us/news");
 api(()=>({items:[1,2,3,4].map(item),pages:3})); const {html}=await get("functions/[lang]/news/index.js","/pl/news",{lang:"pl"});
 for(const x of ['href="/pl/news/wpis-1"','rel="canonical" href="https://owltips.app/pl/news"','hreflang="pt" href="https://owltips.app/pt/news"','class="nw-top"',"<title>Owltips | Wiadomości</title>"]) assert.ok(html.includes(x),x); assert.ok(!html.includes("nw-skel")&&!html.includes("<!--news-->"));
 api(()=>new Response("",{status:500})); assert.ok((await get("functions/[lang]/news/index.js","/pl/news",{lang:"pl"})).html.includes("nw-skel"),"awaria: zostaje szkielet, dane dociągnie przeglądarka");
});
test("RSS i mapa strony we wszystkich gotowych językach",async()=>{
 api(()=>({items:[item(1)]})); const rss=await get("functions/[lang]/news/rss.xml.js","/it/news/rss.xml",{lang:"it"}); assert.ok(rss.html.includes("https://owltips.app/it/news/wpis-1")&&rss.html.includes("<language>it-it</language>"));
 api(()=>({posts:[{slug:"a-b",category:"tennis",topic:"injury",langs:["pl","en","us"],published_at:"2026-12-20T10:00:00Z"}]})); const {onRequestGet}=await mod("functions/sitemap.xml.js"),xml=await (await onRequestGet({env:{SITE_OPEN_AT:"2020-01-01T00:00:00Z"}})).text();
 for(const x of ["<loc>https://owltips.app/pl/news/a-b</loc>","<loc>https://owltips.app/us/news/a-b</loc>"]) assert.ok(xml.includes(x),x); for(const x of ["/news/injuries</loc>","/de/news/a-b</loc>","/en/","/news/tennis</loc>","/news/transfers</loc>"]) assert.ok(!xml.includes(x),x);
 const closed=await (await onRequestGet({env:{SITE_OPEN_AT:"2099-01-01T00:00:00Z"}})).text(); assert.equal((closed.match(/<loc>/g)||[]).length,1);
});

test("zamiast czasu czytania stoi źródło: kafelek, artykuł i strona w przeglądarce (właściciel, 27.12.2026, 19:47)",async()=>{
 const {card}=await mod("functions/_post.js"),{TEXT}=await mod("functions/_text.js"); assert.ok(card(item(1),"pl",TEXT.pl).includes("<span>Źródło: Sky &lt;Sports&gt;</span>")); assert.ok(card(item(1),"de",TEXT.de).includes("Quelle: Sky"));
 api(()=>({post,latest:[],related:[],langs:["pl"]})); const {html}=await get(slug,"/pl/news/kontuzja-igi",{lang:"pl",slug:"kontuzja-igi"});
 assert.equal(html.split('class="post-source"').length,2); assert.ok(html.indexOf('class="post-source"')<html.indexOf('class="post-body"')); assert.ok(!/min czytania/.test(html));
 const fs=require("node:fs"),js=fs.readFileSync(require("node:path").join(__dirname,"../src/platform-v3.js"),"utf8"); assert.ok(js.includes('"Źródło: {s}"')&&!js.includes("min czytania"));
});
test("kategorie Ruchy kursów i Wydarzenia usunięte; news bez kategorii nie pokazuje pustej etykiety (właściciel, 31.12.2026, 19:59)",async()=>{
 const {card,BOXES}=await mod("functions/_post.js"),{TEXT}=await mod("functions/_text.js"); assert.ok(!BOXES.includes("odds")&&!BOXES.includes("general")); for(const T of Object.values(TEXT)) assert.deepEqual(Object.keys(T.topic).sort(),["coach","injury","transfer"]);
 assert.ok(!card({...item(1),topic:null},"pl",TEXT.pl).includes("<b>")); assert.ok(card({...item(1),topic:"coach"},"pl",TEXT.pl).includes("<b>Trenerzy</b>"));
 api(()=>({post:{...post,topic:"coach"},latest:[],related:[1,2,3,4].map(item),langs:["pl"]})); const {html}=await get(slug,"/pl/news/kontuzja-igi",{lang:"pl",slug:"kontuzja-igi"}); assert.ok(html.includes("<span>Trenerzy</span></nav>")); assert.equal(html.split('class="post-more"')[1].split("</section>")[0].split("<article").length,4); assert.ok(html.indexOf('class="post-more"')<html.indexOf("</section></div>"));
 api(()=>({post:{...post,topic:null},latest:[],related:[],langs:["pl"]})); assert.ok(!(await get(slug,"/pl/news/kontuzja-igi",{lang:"pl",slug:"kontuzja-igi"})).html.includes("undefined"));
});
