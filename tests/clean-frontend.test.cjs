"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {spawnSync}=require("node:child_process");
const root=path.join(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");

test("owltips.app opens the platform, sign-in lives under /login/ (24.12.2026)",()=>{
 const login=read("login/index.html"),home=read("index.html"),auth=read("src/auth.js"),js=read("src/platform-v3.js");
 for(const id of ['id="lg-form"','id="lg-email"','id="lg-pass"','id="tab-signup"','/src/login.js','noindex']) assert.ok(login.includes(id),"missing "+id);
 assert.ok(!/location\.replace/.test(home),"guests stay on the platform");
 assert.match(home,/<div class="top-auth"><a class="top-login main" id="top-login" href="\/login\/\?mode=signup"><span class="is-new">Zarejestruj się<\/span><span class="is-known">Zaloguj się<\/span><\/a><\/div>/,"gość: jeden przycisk (30.12.2026, 18:34)");
 assert.deepEqual([...login.matchAll(/data-oauth="([\w:]+)"/g)].map(m=>m[1]),["google","custom:telegram"]); assert.ok(login.indexOf('class="lg-main"')<login.indexOf('class="lg-side"')); assert.match(login,/Jestem osobą pełnoletnią i oświadczam, że zakładając konto, akceptuję/); assert.match(home,/id="nick-terms"[^]*?Jestem osobą pełnoletnią i oświadczam, że zakładając konto, akceptuję/); for(const h of [login,home]) assert.match(h,/akceptuję<\/span> <a href="\/terms\/"[^>]*>regulamin<\/a> serwisu Owltips i zapoznałem\(-am\) się z <a href="\/privacy\/"[^>]*>polityką prywatności<\/a>\./,"regulamin akceptowany, polityka do zapoznania się (31.12.2026, 0:22)"); assert.ok(!login.includes("lg-docs")); assert.match(read("src/login.js"),/TELEGRAM_ON = true/);
 assert.match(read("_redirects"),/^\/home\/\* \/ 302$/m);
 // Supabase pozwala wracać tylko na /home/**.
 assert.ok(!auth.includes('URL("./"')); assert.equal(auth.split('URL(HOME_PATH').length-1,2); assert.ok(auth.includes('HOME_PATH = "/home/"')); assert.match(read("src/login.js"),/const HOME = location\.origin \+ "\/home\/"/);
 // Etap 2 (26.12.2026): jedno miejsce logowania, bez starego okna; „Wyloguj” tylko na tym urządzeniu; akceptacja regulaminu z wersją.
 assert.ok(!home.includes("auth-dialog")); assert.ok(!/signOut\(\)/.test(auth)&&auth.includes('signOut({ scope: "local" })'));
 for(const id of ["f-terms","lg-terms","lg-again","lg-resend"]) assert.ok(login.includes('id="'+id+'"'),id); assert.ok(!/18/.test(login.slice(login.indexOf('id="f-terms"'),login.indexOf('id="lg-submit"'))));
 const v=/TERMS_VERSION = "([\d-]+)"/; assert.equal(read("src/login.js").match(v)[1],read("tools/build-i18n.mjs").match(v)[1]); assert.ok(js.includes('acceptTerms("'+read("tools/build-i18n.mjs").match(v)[1]+'")'));
 assert.match(js,/e\.detail\?\.user \|\| !state\.session\) return/,"guest page must not reload itself");
});
test("czat: ikona w górnym menu, okno pod nią (29.12.2026, 8:45)",()=>{
 const html=read("index.html"),js=read("src/platform-v3.js"),css=read("src/platform-v3.css"),feed=read("src/notify.js");
 assert.ok(html.indexOf('id="chat"')>html.indexOf("</main>")); for(const id of ["chat-btn","chat-tabs","chat-msgs","chat-form","chat-rules-btn"]) assert.equal(html.split('id="'+id+'"').length,2,id);
 const at=(x)=>html.indexOf(x); assert.ok(at('class="side-foot"')<at('id="chat-btn"')&&at('id="chat-btn"')<at('id="cfg-btn"')&&at('id="cfg-btn"')<at('<aside class="side"'),"czat i konfiguracja w górnym menu (29.12.2026, 8:45)"); assert.doesNotMatch(html+css,/chat-fab|chat-dock/);
 assert.match(css,/\.guest :is\([^)]*#chat-btn\)/,"gość nie ma czatu"); assert.match(css,/\.chat-win\{position:fixed;z-index:42;top:/); assert.match(css,/prefers-reduced-motion:reduce\)\{\.chat-win:is/); assert.ok(js.includes('chatBox.style.setProperty("--from"'));
 assert.match(html,/<section class="panel chat-win" id="chat"[^>]* hidden>/); assert.match(css,/\.chat-win\{position:fixed/); assert.equal(html.split('class="chat-dot" hidden').length,3);
 // Kropka: numery wpisów przychodzą połączeniem powiadomień, także na koncie Free i przy wyłączonych powiadomieniach.
 assert.ok(feed.includes('d.type === "chat"')&&feed.includes("window.OwlFeed")&&feed.includes("if (ws || !P()?.signedIn()) return;")); assert.ok(js.includes('window.OwlFeed?.({ type: "read", channel: c, id })'));
});
test("menu (28.12.2026): Premium u góry, Kalkulatory i Strategie po lewej, bez Społeczności i promocji",()=>{
 const html=read("index.html"),css=read("src/platform-v3.css"),js=read("src/platform-v3.js"),links=(a,b)=>[...html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a))).matchAll(/data-nav="([a-z-]+)"/g)].map((m)=>m[1]);
 assert.deepEqual(links('id="top-nav"',"</nav>"),["dashboard","home","rankings","vip","strategies","help"]); assert.deepEqual(links("user-nav","</nav>"),["tips","market-edge","value","dropping","calculators"]); assert.ok(!html.includes("guest-nav"));
 assert.match(css,/\.guest :is\(\[data-nav=tips\],\[data-nav=market-edge\],\[data-nav=value\],\[data-nav=dropping\]/); assert.doesNotMatch(css,/vip-dance|vip-confetti/); { const i=html.indexOf('id="top-nav"'); assert.doesNotMatch(html.slice(i,html.indexOf("</nav>",i)),/<svg/,"górne menu bez ikon (28.12.2026, 09:32)"); }
 for(const f of [html,js,css]) assert.doesNotMatch(f,/community-view|promotions-view|promotion-grid|OWLTIPS_PROMOTIONS/); assert.doesNotMatch(html,/<a [^>]*>Społeczność</); assert.ok(!fs.existsSync(path.join(root,"src/promotions-library.js")));
 assert.ok(read("src/routes.js").includes("community|promotions?|promocj[ea]"),"dawne adresy prowadzą na stronę główną");
 assert.ok(html.includes(">Rankingi</a>")&&!html.includes("Rankingi i tabele")); assert.ok(!js.includes("/tip-statistics")&&!html.includes("stats-view")); assert.match(js,/PREMIUM = \/\^#tip-\/, MEMBERS = \/\^#\(tips\|market-edge\|value\|dropping\|dashboard\|my-tips\)\$\//);
});
test("Dashboard tylko dla zalogowanych, płynne menu (28.12.2026, 09:32)",()=>{
 const html=read("index.html"),js=read("src/platform-v3.js"),css=read("src/platform-v3.css"),nav=read("src/liquid-nav.js");
 assert.match(css,/\.guest \[data-nav=dashboard\]\{display:none!important\}/); for(const id of ["db-day","db-cal","db-mine","db-news","db-days"]) assert.equal(html.split('id="'+id+'"').length,2,id);
 assert.ok(js.includes("MEMBERS = /^#(tips|market-edge|value|dropping|dashboard|my-tips)$/")); assert.ok(html.indexOf("/src/liquid-nav.js")>html.indexOf("/src/platform-v3.js"));
 assert.ok(read("src/login.js").includes('let to = "/dashboard"')&&read("src/auth.js").includes(': "/dashboard"'),"po zalogowaniu Dashboard"); assert.ok(!html.includes(">Ważne<"));
 assert.ok(css.includes("(prefers-reduced-motion:reduce){.site-top .nav-ink{transition:none}}")); assert.ok(css.includes(".chat-win{")&&css.includes(".ntf{"),"style czatu i powiadomień");
});
test("filtry kursów są w adresie (28.12.2026)",()=>{
 const js=read("src/platform-v3.js"); assert.ok(js.includes('CARDS_VIEW = { "market-edge": "vb", value: "lb", dropping: "do", tips: "ts" }')); assert.ok(js.includes("if (CARDS_VIEW[currentView] === k) filtersToUrl(k);")); assert.ok(!js.includes('setNews("", 1)'));
});
test("classic dashboard is preserved under /home/klasyczny",()=>{
 const html=read("home/klasyczny/index.html");
 for(const token of ['src/dashboard-v2.css','src/auth.js','src/dashboard-v2.js','id="tip-list"','id="tip-filters"','id="auth-dialog"','data-tip-filter="value"','data-tip-filter="dropping_odds"']) assert.ok(html.includes(token),"missing entrypoint token "+token);
 assert.doesNotMatch(html,/id="match-list"|id="right-coupon"|id="show-leaderboard"/);
});
test("dashboard is driven by authenticated published tips, not the general fixtures feed",()=>{
 const js=read("src/dashboard-v2.js");
 assert.match(js,/predyktor-user-api\.psz3ola4\.workers\.dev/);
 assert.match(js,/request\("\/tips\?limit=100/);
 assert.match(js,/predyktor:auth/);
 assert.match(js,/publication_snapshot/);
 assert.match(js,/statistics/);
 assert.match(js,/\/reaction/);
 assert.match(js,/method:liked\?"DELETE":"POST"/);
 assert.doesNotMatch(js,/catalogue|match-list/);
 assert.match(js,/loadStrategyTips/);
  assert.match(js,/request\("\/strategy-picks"\)/);
});
test("product navigation exposes only the approved, active tip categories",()=>{
 const html=read("home/klasyczny/index.html");
 // strategic_value stays hidden until its methodology is validated (Owltips OT-03).
 for(const category of ["all","value","dropping_odds"]) assert.ok(html.includes('data-tip-filter="'+category+'"'));
 assert.doesNotMatch(html,/Ulubione|Ranking użytkowników|Wczoraj|Jutro/);
 assert.doesNotMatch(html,/KUPON DNIA|Kupony|Kupon dnia/);
});
test("signup validates and reads the display name field",()=>{
 const login=read("src/login.js");
 assert.match(login,/nick = \$\("lg-nick"\)\.value\.trim\(\)/);
 assert.match(login,/NICK\.test\(nick\)/);
 assert.match(login,/nickname-available\?name=/);
});
test("dashboard and auth JavaScript pass Node syntax validation",()=>{
 for(const file of ["src/dashboard-v2.js","src/auth.js"]){
  const result=spawnSync(process.execPath,["--check",path.join(root,file)],{encoding:"utf8"});
  assert.equal(result.status,0,file+": "+result.stderr);
 }
});

test("Redakcja (etap 1, 25.12.2026): newsy, dodawanie typu i lista typów podłączone do tras z tokenem",()=>{
 const html=read("src/admin-console-markup.js"),loader=read("src/admin-console.js"),api=read("src/admin-api.js"),news=read("src/admin-newsroom.js"),add=read("src/admin-addtip.js"),list=read("src/admin-tiplist.js");
 for(const f of ["post-md","admin-api","admin-cover-card","admin-newsroom","admin-addtip","admin-tiplist"]){ assert.ok(loader.includes('"'+f+'"'),f); const r=spawnSync(process.execPath,["--check",path.join(root,"src",f+".js")],{encoding:"utf8"}); assert.equal(r.status,0,r.stderr); }
 assert.match(api,/authorization: "Bearer " \+ session\.access_token/);
 for(const t of ["/admin/news?status=pending","/admin/news/posts","/publish","/unpublish","/image","/cover","/admin/ai/edit","/admin/ai/fields","/admin/ai/news-draft","beforeunload"]) assert.ok(news.includes(t),"newsy: "+t);
 for(const t of ["/admin/tips/events","/admin/tips/sport-matches?sport=","/admin/tips/event-markets?event_id=","/admin/tips/sport","/publish"]) assert.ok(add.includes(t),"dodaj typ: "+t);
 for(const t of ["/admin/tips?status=all","/withdraw","/settlement","/correction"]) assert.ok(list.includes(t),"lista typów: "+t);
 // Każdy element, do którego odwołuje się kod, jest w szablonie panelu.
 const made=new Set([...(news+add+list).matchAll(/id="([\w-]+)"/g)].map(m=>m[1])); for(const m of (news+add+list).matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(html.includes('id="'+m[1]+'"')||made.has(m[1])||["admin-view","admin-subnav"].includes(m[1]),"brak elementu #"+m[1]);
 // Decyzja 25.12.2026, 22:50: bez wyboru Free/Premium przy typie i bez dawnej nazwy PRO.
 for(const js of [html.replace(/<select id="us-only"[\s\S]*?<\/select>/,"").replace(/<select class="select" id="post-card-kind"[\s\S]*?<\/select>/,""),read("src/admin-picks.js"),add]) assert.doesNotMatch(js,/value="free"|>PRO<|Poziom dostępu/); assert.match(add,/access_tier: "premium"/);
 for(const gone of ["admin-tips.js","src/admin-news.js","src/admin-posts.js"]) assert.equal(fs.existsSync(path.join(root,gone)),false,gone);
});
test("zdjęcie z Wikimedia: podpis z autorem, licencją i linkiem w 6 językach, bez obcych adresów i HTML (26.12.2026)",async()=>{
 const url=f=>require("node:url").pathToFileURL(path.join(root,f)).href,{photoCredit}=await import(url("functions/_post.js")),{TEXT}=await import(url("functions/_text.js"));
 const c={author:"Jan <b>K</b>",license:"CC BY-SA 4.0",license_url:"https://creativecommons.org/licenses/by-sa/4.0",source:"https://commons.wikimedia.org/wiki/File:A.jpg"};
 for(const [l,T] of Object.entries(TEXT)){const h=photoCredit(c,T);assert.ok(h.includes(c.source)&&h.includes(c.license_url)&&h.includes("Jan &lt;b&gt;K")&&h.includes(T.cropped)&&!/undefined/.test(h),l);}
 assert.equal(Object.keys(TEXT).length,6); assert.equal(photoCredit(null,TEXT.pl),""); assert.equal(photoCredit({...c,source:"javascript:x"},TEXT.pl),""); assert.ok(!photoCredit({...c,license_url:"javascript:x"},TEXT.pl).includes("javascript"));
});
test("Redakcja: newsy z lewej, typy z prawej, bez ikon i Social media; post na X przy dodawaniu newsa (31.12.2026, 21:09)",()=>{
 const js=read("src/admin-console.js"),html=read("src/admin-console-markup.js"),css=read("src/admin-editorial.css"),news=read("src/admin-newsroom.js"),g=[...js.matchAll(/\{id:"([\w-]+)",(area:"editorial",)?label:"([^"]+)"/g)];
 assert.deepEqual(g.filter(m=>m[2]).map(m=>m[3]),["Redakcja"]); assert.ok(!g.some(m=>m[1]==="tools")); assert.doesNotMatch(js+html+css,/ED_ICONS|ed-icons|social/i); assert.equal(fs.existsSync(path.join(root,"src/admin-social.js")),false);
 for(const id of ["desk-switch","desk-tips","post-x","post-x-text","post-x-ai","post-x-open","pick-box"]) assert.ok(html.includes('id="'+id+'"'),id); assert.match(js,/DESK=\["news","pick-proposals","published-tips"\]/);
 // Karta X otwiera się przed zapisem, bo później przeglądarka ją blokuje; po błędzie się zamyka.
 const fn=news.slice(news.indexOf("async function publish(b)"),news.indexOf("async function move(")); assert.ok(fn.indexOf('window.open("", "_blank")')>0&&fn.indexOf('window.open("", "_blank")')<fn.indexOf("await ")); assert.match(fn,/finally \{ b\.disabled = false; tab\?\.close\(\); \}/); assert.match(news,/x\.com\/intent\/post\?text=/); assert.match(news,/"\/admin\/ai\/x-post"/);
});
test("treść newsa: edytor, podgląd i strona wpisu mają tę samą funkcję, bez obcego HTML i skryptów",async()=>{
 const page=read("functions/_post.js"),panel=read("src/post-md.js"),core=page.slice(page.indexOf("export function md("),page.indexOf("// md:end")).replace("export function","function").trim(); assert.ok(core.length>500&&panel.includes(core));
 const {md}=await import(require("node:url").pathToFileURL(path.join(root,"functions/_post.js")).href);
 assert.equal(md("## A\ntekst **b**\n\n- x\n- y\n\n> c"),"<h2>A</h2>\n<p>tekst <strong>b</strong></p>\n<ul><li>x</li><li>y</li></ul>\n<blockquote>c</blockquote>");
 assert.match(md("![Opis](w-ab-1734800000000.webp)"),/^<figure><img src="https:\/\/[^"]+\/news\/cover\/w-ab-1734800000000\.webp" alt="Opis" loading="lazy"><\/figure>$/);
 for(const bad of ["<script>x</script>","[a](javascript:alert(1))","[a](//zly.example)","![a](https://zly.example/a.webp)",'[a](https://x.y/"onclick=alert(1))']){ const h=md(bad); assert.doesNotMatch(h,/<script|href="(?:javascript|\/\/)|<img|" ?onclick/,bad); }
 const pageFn=read("functions/_news.js"); assert.match(pageFn,/"<title>" \+ esc\(title\) \+ "<\/title>"/); assert.match(read("index.html"),/<title>Owltips<\/title>/);
});

test("admin console is not a public page and mounts only for administrators",()=>{
 assert.equal(fs.existsSync(path.join(root,"admin.html")),false,"admin.html must not be published");
 const loader=read("src/admin-console.js");
 assert.match(loader,/profile\?\.role!=="admin"/);
 const platform=read("home/klasyczny/index.html");
 assert.match(platform,/id="admin-console-button" type="button" hidden/);
 assert.ok(platform.includes("src/admin-console.js"));
});
test("Owltips OT-01: Premium data is not published as public files",()=>{
 for(const file of ["predictions","settled","unsettled","stats","strategies","match-intelligence"]) {
  assert.ok(!fs.existsSync(path.join(root,"data",file+".json")),"public Premium data file must not exist: data/"+file+".json");
 }
 const dashboard=read("src/dashboard-v2.js");
 assert.doesNotMatch(dashboard,/strategies\.json/);
 assert.match(dashboard,/request\("\/strategy-picks"\)/);
});
test("Owltips OT-03: inactive Strategic Value module is not in the navigation",()=>{
 const html=read("home/klasyczny/index.html");
 assert.doesNotMatch(html,/data-tip-filter="strategic_value"|Stats Bets/);
});
test("Owltips OT-13: the statistics view shows the real tip history, no demo numbers",()=>{
 const html=read("home/klasyczny/index.html");
 assert.match(html,/id="history-summary"/);
 assert.match(html,/Historia typów/);
 assert.doesNotMatch(html,/248,39|65,6%|Daniel|Najlepsza seria|OSTATNIE OSIĄGNIĘCIA/i);
 const js=read("src/dashboard-v2.js");
 assert.match(js,/\/history\/stats/);
 assert.match(js,/\/history\?limit=/);
});
test("placeholder sections without content are not in the navigation",()=>{
 const html=read("home/klasyczny/index.html");
 assert.match(html,/aria-label="Społeczność" hidden/);
 assert.match(html,/aria-label="Rynek" hidden/);
});

test("platforma v3: approved layout, light theme by default, real data sources",()=>{
 const html=read("index.html");
 for(const token of ['src/platform-v3.css','src/platform-v3.js','src/auth.js','src/admin-console.js','id="admin-console-button" type="button" hidden','id="grid"','id="detail-view"','id="up-mine"','id="cfg-btn"','id="admin-view"','id="admin-subnav"','id="up-admin"']) assert.ok(html.includes(token),"missing v3 token "+token);
 // 20.12: panel admina jako zakładka platformy; bez linku do wersji klasycznej; motyw w menu użytkownika
 assert.ok(!html.includes('href="klasyczny/"'),"classic link must be removed");
 const at=(x)=>html.indexOf(x);assert.ok(at('id="top-nav"')<at('class="top-auth"')&&at('id="bell-btn"')<at('id="cfg-btn"')&&at('id="cfg-btn"')<at('id="up-avatar"')&&at('id="up-avatar"')<at('class="top-auth"'),"dzwonek, konfiguracja, awatar (29.12.2026, 9:05)");assert.match(html,/id="chat-btn" hidden/);assert.match(read("src/platform-v3.js"),/const CHAT_ON = false;/);assert.doesNotMatch(html,/chat-bar|id="chat-x"|chat-online/);{ const head=html.slice(at('<header class="site-top">'),at('<aside class="side"')); assert.ok(head.indexOf('class="top-row"')<head.indexOf('id="top-nav"')&&head.indexOf('id="cfg-btn"')<head.indexOf('class="sub-row"')&&head.indexOf('class="sub-row"')<head.indexOf('user-nav'),"menu w dwóch poziomach (29.12.2026, 8:45)"); assert.equal(html.split('class="ad-section').length,3); }assert.ok(!html.includes("up-nick"));
 assert.match(html,/localStorage\.getItem\("owltips-theme"\)==="dark"\?"dark":"light"/);
 for(const nav of [">Wiadomości<",">Market Edge<",">Value Bets<",">Typy<",">Strategie<",">Premium<"]) assert.ok(html.includes(nav),"missing nav "+nav);
 assert.doesNotMatch(html,/Podgląd na przykładowych|przykładowe|DEMO/i);
 assert.match(html,/<section id="list-view" hidden>\s*<h1 class="sr-only" id="heading">Typy<\/h1>/,"nagłówek sekcji Typy (27.12.2026)"); assert.match(read("src/platform-v3.js"),/class="card slip'/);
 const js=read("src/platform-v3.js");
 assert.match(js,/request\(langQuery\("\/tips\?limit=100"\)\)/);
 assert.doesNotMatch(js,/request\("\/history\?limit=60"\)/, "no anonymous data loads");
 // 24.12.2026: platforma widoczna bez logowania, ale czat i Typy tylko dla zalogowanych.
 assert.doesNotMatch(html,/<body class="locked">/);
 assert.doesNotMatch(js,/type: "guest"/); assert.match(js,/PREMIUM = \/\^#tip-\/, MEMBERS = \/\^#\(tips\|market-edge\|value\|dropping\|dashboard\|my-tips\)\$\//);
 assert.match(js,/wss:\/\/predyktor-chat\.psz3ola4\.workers\.dev\/ws/);
 assert.match(js,/market_odds/);
 assert.match(js,/predyktor:auth/);
 assert.doesNotMatch(js,/Math\.random/);
 // Etap 14: głosowanie, ranking, Users choice
 assert.match(js,/"\/tips\/" \+ encodeURIComponent\(id\) \+ "\/vote"/);
 assert.match(js,/method: "PUT", body: \{ vote: next \}/);
 // Kciuki (24.12.2026): numer typu nie może siedzieć w data-tip, bo dymki (tooltips.js) wpisują tam swój tekst.
 assert.match(js,/data-vote-id="/); assert.match(js,/vote\(b\.dataset\.voteId, b\.dataset\.vote\)/); assert.doesNotMatch(js,/owl-btn|dataset\.tip,/);
 for(const id of ["tips-trending","tips-vip","tips-hot","tips-sport","tips-filters"]) assert.ok(!html.includes('id="'+id+'"'),id);
 assert.match(html,/id="chat-lang" data-chan="lang-pl"/); assert.match(js,/own\.dataset\.chan = "lang-" \+ lang\[0\]/);
 assert.match(js,/Users choice/);
 // 29.12.2026, 8:40: małe okno, para zawsze u góry, cztery karty, bez kuponu.
 const detailMarkup=js.slice(js.indexOf("// Małe okno z kartami"),js.indexOf('tipBox(true);\n    // Wykres'));
 for(const x of ['["h2h", "H2H"','["stats", "Statystyki"','["form", "Forma"','["analysis", "Analiza"']) assert.ok(detailMarkup.includes(x),x);
 assert.ok(!/voteButtons|bestHtml|card\(t/.test(detailMarkup),"bez kuponu w oknie"); assert.ok(detailMarkup.indexOf("esc(words)")<detailMarkup.indexOf("+ pred +"),"analiza nad predykcją");

 const css=read("src/platform-v3.css");
 assert.doesNotMatch(js,/teraz vs otwarcie/);
 assert.doesNotMatch(js,/Głosowanie wkrótce/);
 assert.doesNotMatch(html,/Ranking ruszy razem/);
});
test("match detail: compact odds table (header with title, date and voting removed 21.12.2026)",()=>{
 const js=read("src/platform-v3.js");
 const css=read("src/platform-v3.css");
 const box=read("index.html"); assert.match(box,/id="tip-box" hidden role="dialog" aria-modal="true"[\s\S]{0,120}class="tip-x"[\s\S]{0,400}id="detail-view"/); assert.ok(!js.includes('showView("detail")')); // 29.12.2026, 8:33: szczegóły w okienku z X
 assert.doesNotMatch(js,/<th>Zmiana<|<th>Kurs<|<th>Bukmacher</);
});
test("Owltips strategy library contains 13 complete articles and navigable detail routes",()=>{
 const html=read("index.html");
 const js=read("src/platform-v3.js");
 const library=read("src/strategies-library.js");
 const css=read("src/platform-v3.css");
 assert.ok(html.includes('href="/pl/strategies" data-nav="strategies"'));
 assert.ok(html.includes('id="strategies-view"'));
 assert.ok(html.includes('src/strategies-library.js'));
 const kod=read("src/strategies.js"); assert.ok(kod.includes("window.OWLTIPS_STRATEGIES")&&js.includes("OwlStrategies")); assert.ok(kod.includes("sg-nav")&&!kod.includes("fetch("));
 assert.equal((library.match(/id:"/g)||[]).length,13);
 for(const title of ["Arbitraż bukmacherski","Martingale","System Masaniello","Kryterium Kelly’ego","Value Betting","Zarządzanie bankrollem","Dutching","System D’Alemberta","System Fibonacciego","Hedging","Oscar’s Grind","Gole w końcówkach","Underdogi"]) assert.ok(library.includes(title),"missing strategy "+title);
 assert.ok(library.includes("Stawkaᵢ = S × (1/Oᵢ) ÷ Q"));
 assert.ok(library.includes("Quarter Kelly"));
 assert.ok(library.includes("favourite–longshot bias"));
 assert.ok(css.includes(".sg-nav{position:sticky"));
 assert.ok(css.includes(".strategy-table-wrap"));
});
test("strategy library JavaScript passes Node syntax validation",()=>{
 const result=spawnSync(process.execPath,["--check",path.join(root,"src/strategies-library.js")],{encoding:"utf8"});
 assert.equal(result.status,0,result.stderr);
});
test("profile menu: two actions, three settings tabs and social shortcuts under profile",()=>{
 const html=read("index.html");
 const js=read("src/platform-v3.js");
 const css=read("src/platform-v3.css");
 const auth=read("src/auth.js");
 const alerts=read("src/alerts.js");
 // 25.12.2026: awatar, pseudonim i e-mail w górnym pasku to jeden przycisk; rozwija Panel admina, Ustawienia, Wyloguj.
 const menu=html.slice(html.indexOf('id="up-toggle"'),html.indexOf("<main"));
 assert.ok(!html.includes("up-email")&&!/<header[\s\S]*brand-owl[\s\S]*<\/header>/.test(html),"bez e-maila i sowy w górnym menu (26.12.2026)"); for(const id of ["up-avatar"]) assert.ok(menu.indexOf('id="'+id+'"')>0&&menu.indexOf('id="'+id+'"')<menu.indexOf('id="up-menu"'),id);
 assert.ok(menu.indexOf('id="up-menu"')<menu.indexOf('id="up-mine"') && menu.indexOf('id="up-mine"')<menu.indexOf('id="up-admin"') && menu.indexOf('id="up-admin"')<menu.indexOf('id="up-editorial"') && menu.indexOf('id="up-editorial"')<menu.indexOf('id="up-settings"') && menu.indexOf('id="up-settings"')<menu.indexOf('id="up-logout"'));
 // 26.12.2026, 18:19: jedna strona, powiadomienia po lewej, profil po prawej; język, format i strefa tylko pod kołem zębatym.
 const st=html.slice(html.indexOf('id="settings"'),html.indexOf("</main>")),cut=st.indexOf('id="settings-profile"');
 assert.ok(!html.includes("ntf-form")); for(const id of ["alerts-form"]) assert.ok(st.indexOf('id="'+id+'"')>0&&st.indexOf('id="'+id+'"')<cut,id);
 const order=["set-avatar","ava-pick","ava-remove","set-nick","set-email","set-password-btn","set-plan","ref-link","set-delete"].map(id=>st.indexOf('id="'+id+'"')); assert.ok(order.every((v,i)=>v>cut&&(!i||v>order[i-1])));
 assert.ok(!st.includes("data-pref=")&&!st.includes("Plan Free: do 3")); assert.doesNotMatch(css,/#tg-panel|ntf-free/);
 assert.ok(html.includes('id="alerts-view"') && html.includes('id="alerts-form"'));
 assert.ok(!html.includes('id="alerts-modal"'));
 assert.ok(!html.includes('id="up-alerts"'));
 const cfg=html.slice(html.indexOf('id="cfg-menu"'),html.indexOf('class="top-auth"')); assert.deepEqual([...cfg.matchAll(/data-cfg="(\w+)"/g)].map((m)=>m[1]),["lang","tz","odds"],"kolejność (28.12.2026, 13:15), bez motywu (30.12.2026, 23:50)");
 assert.match(css,/\.cfg-text button\{display:flex;align-items:center;justify-content:flex-end;/,"wszystko do prawej (30.12.2026, 23:33)"); assert.ok(html.indexOf('id="theme-btn"')>html.indexOf('class="top-right"')&&html.indexOf('id="theme-btn"')<html.indexOf('id="bell-btn"'),"przełącznik motywu przed dzwonkiem (30.12.2026, 23:50)"); assert.match(css,/\.cfg-text>\.cfg-b\{justify-content:center\}/); assert.match(css,/\.cfg-sub\{position:fixed;/,"poziom 2 obok poziomu 1"); assert.match(js,/cell = \(mark\) =>/,"w konfiguracji widać samą wartość (30.12.2026, 23:16)"); assert.match(js,/data-v="' \+ esc\(v\) \+ '" aria-label="/,"nazwa zostaje dla czytnika"); assert.match(css,/\.bell-menu\{width:max-content;/); assert.ok(!/fi-|data-flag/.test(cfg),"języki to same napisy"); assert.match(read("src/select.js"),/closest\("\[popover\]"\)/,"lista otwiera się w okienku, nie pod nim");
 assert.ok(html.includes('id="set-password-btn"') && html.includes('id="set-plan"') && html.includes('id="set-avatar"'));
 assert.ok(!html.includes("side-social"),"social media tylko na stronie z licznikiem");
 assert.ok(!html.includes('class="socials"'));
 assert.doesNotMatch(html,/<a class="brand"|data-home/,"logo nie jest linkiem (29.12.2026, 9:15)");
 assert.ok(js.includes('owltips:alerts-open') && js.includes('owltips:alerts-close'));
 const acc=read("src/account.js"); for(const x of ["changePassword","changeEmail","requestPasswordReset","hasPassword"]) assert.ok(acc.includes(x)&&auth.includes(x+":"),x);
 assert.ok(html.indexOf("src/auth.js")<html.indexOf("src/account.js")); assert.match(auth,/confirmPassword\(current\); const \{ error \} = await client\.auth\.updateUser\(\{ password: next \}\)/);
 assert.ok(js.includes('owltips-ui-preferences'));
 assert.ok(js.includes('fractionalOdds'));
 assert.ok(js.includes('preferences.timeZone'));
 assert.ok(auth.includes("requestPasswordReset: async"));
 assert.ok(auth.includes("resetPasswordForEmail"));
 assert.ok(alerts.includes('window.addEventListener("owltips:alerts-open", load)'));
 assert.ok(alerts.includes('window.addEventListener("owltips:alerts-close", stopLinking)'));
 // 26.12.2026 (etap 2E): plan znamy dopiero po odpowiedzi serwera; awaria nie wygląda jak utrata Premium ani nie zmienia zapisanego planu.
 assert.match(auth,/getProfile: async \(\) => \{[^\n]*await profile\(/); assert.ok(html.includes('id="acc-fail"')&&js.includes("logged && state.profileError")&&js.includes('known ? "nie ustawiono" : "—"'));
 // 26.12.2026 (etap 2D): ustawienia Telegrama zapisują się od razu, bez przycisku.
 assert.ok(!st.slice(st.indexOf('id="alerts-form"'),st.indexOf("</form>",st.indexOf('id="alerts-form"'))).includes('type="submit"')&&st.includes('id="al-saved"')&&/form\?\.addEventListener\("change"/.test(alerts));
});
test("profile and alert scripts pass Node syntax validation",()=>{
 for(const file of ["src/auth.js","src/alerts.js"]) {
  const result=spawnSync(process.execPath,["--check",path.join(root,file)],{encoding:"utf8"});
  assert.equal(result.status,0,result.stderr);
 }
});
test("Tenis, szczegóły typu (27.12.2026): bez sygnałów, forma i typ osobno, breakpointy",()=>{
 const js=read("src/platform-v3.js"), css=read("src/platform-v3.css");
 assert.doesNotMatch(js,/signalsHtml|WHALE_ICON|LOGO_WIDE/); assert.doesNotMatch(css,/\.signals?-?/);
 assert.doesNotMatch(js,/cmpTile|cmp-grid/);
 for(const t of ["tennisForm(t)","coverTile(ns)","teamMatch(ns)","% wykorzystanych breakpointów","% obronionych breakpointów","Średnia od 2020","Średnia z ostatnich 5 meczów"]) assert.ok(js.includes(t),t);
});
test("Tips list separates filter toolbar from results grid",()=>{
 const html=read("index.html");
 const css=read("src/platform-v3.css");
 const list=html.slice(html.indexOf('id="list-view"'),html.indexOf('id="strategies-view"'));
 // 27.12.2026, 13:51 (właściciel): Typy bez filtrów i wyszukiwania; zostają w Market Edge, Value Bets i Dropping odds.
 assert.ok(list.includes("vb-filters")&&list.indexOf('id="ts-pager"')<list.indexOf('id="grid"'));
 for (const id of ["vb-q", "lb-q", "do-q"]) assert.ok(html.includes('id="' + id + '"'), id);
 assert.ok(!read("src/platform-v3.js").includes("<b>Porównaj kursy</b>")); // 27.12.2026, 12:36: sama ikona strzałek
 // Sortowanie strzałkami w nagłówkach listy zamiast filtra „Sortuj” (27.12.2026, 12:26).
 assert.doesNotMatch(html, /id="(vb|lb|do)-sort"/); assert.ok(read("src/platform-v3.js").includes('data-sort="'));
 // Kafelki albo lista (27.12.2026, 12:13) w Market Edge, Value Bets i Dropping odds, przed liczbą na stronie.
 for (const k of ["vb", "lb", "do"]) assert.match(html, new RegExp('id="' + k + '-pager" hidden><div class="me-look"[^\\n]*data-look="tiles"[^\\n]*data-look="list"[^\\n]*id="' + k + '-per"'));
 assert.match(css, /\.slip-main\{[^}]*justify-content:center/);
});
test("platforma v3 JavaScript passes Node syntax validation",()=>{
 const result=spawnSync(process.execPath,["--check",path.join(root,"src/platform-v3.js")],{encoding:"utf8"});
 assert.equal(result.status,0,result.stderr);
});

test("admin: silnik typów Market-First — propozycje, dodaj typ, progi", () => {
  const js = fs.readFileSync(path.join(__dirname, "..", "src", "admin-picks.js"), "utf8");
  const markup = fs.readFileSync(path.join(__dirname, "..", "src", "admin-console-markup.js"), "utf8");
  const loader = fs.readFileSync(path.join(__dirname, "..", "src", "admin-console.js"), "utf8");
  assert.match(loader, /src\/admin-picks\.js/);
  for (const id of ["view-pick-proposals", "view-add-tip", "pick-list", "at-bets"]) assert.ok(markup.includes('id="' + id + '"'), id);
  assert.doesNotMatch(loader + markup, /id:"tools"|view-(pick-engine|value-tracking|tennis-model)/); // 31.12.2026, 22:15: bez zakładki „Narzędzia”
  assert.match(js, /\/admin\/picks\/" \+ id \+ "\/approve"/);
  assert.match(js, /\/admin\/picks\/" \+ id \+ "\/reject"/);
  // 27.12.2026 (właściciel): bez powodu odrzucenia; analizę propozycji pisze AI.
  assert.doesNotMatch(js, /[Pp]owód odrzucenia|pick-note|rule-note/);
  assert.ok(js.includes("rule-ai") && js.includes("rule_id: card.dataset.ruleId"));
  assert.match(js, /model niezwalidowany/);
  assert.doesNotMatch(js, /innerHTML = [^;]*\b(p|r|s|m)\.(player_a|reasons|tournament_name)\b(?![^;]*esc)/);
});

test("platforma v3: Home (siatka newsów), zakładka Dropping odds i Alerty Telegram w zakładce ustawień", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const js = fs.readFileSync(path.join(__dirname, "..", "src", "platform-v3.js"), "utf8");
  for (const id of ["home-view", "news-grid", "dropping-view", "do-list", "do-market", "alerts-view", "alerts-form"]) assert.ok(html.includes('id="' + id + '"'), id);
  assert.ok(!html.includes('id="alerts-modal"') && !html.includes('id="up-alerts"'), "alerts are no longer separate profile-menu items or modal");
  assert.ok(html.includes('id="up-settings"') && html.includes('id="up-logout"'), "profile menu exposes only Settings and Logout");
  assert.match(html, /src\/alerts\.js/);
  assert.ok(js.includes('langQuery("/news/home")')&&!js.includes("nw-pages")&&!js.includes("/news/feed"));
  // 26.12.2026, 22:14 (właściciel): duży news, dwa mniejsze, reszta jednakowa; kategorie Ogólne, Transfery, Wywiady, Kontuzje, bez dyscyplin.
  assert.ok(!js.includes("nh-track") && !html.includes("nw-cats") && !html.includes("/pl/news/injuries"), "bez filtrów (27.12.2026, 18:29)");
  for (const id of ["home-trending", "home-dropping", "news-prev", "news-next"]) assert.ok(!html.includes('id="' + id + '"'), id);
  assert.ok(html.indexOf('data-nav="tips"') < html.indexOf('data-nav="market-edge"') && html.indexOf('data-nav="market-edge"') < html.indexOf('data-nav="value"') && html.indexOf('data-nav="value"') < html.indexOf('data-nav="dropping"'), "Typy pierwsze, Dropping odds pod Value Bets (26.12.2026, 22:08)");
  assert.match(js, /request\("\/dropping-odds"\)/);
  assert.match(js, /request\("\/value"\)/);
  assert.doesNotMatch(js, /snapshot\/dropping-odds/, "no anonymous public snapshot");
  assert.match(js, /b\.d\.average\?\.drop_pct \?\? b\.b\.drop_pct\) - \(a\.d/, "największy spadek pierwszy");
  assert.match(js, /owltips:alerts-open/);
  // 22.12.2026: zdjęcia wpisów tylko własne (upload admina do R2, /news/cover/); nigdy obrazki wydawców z RSS.
  for (const m of js.match(/<img[^>]+news[^;]*/gi) || []) assert.match(m, /\/news\/cover\//, "no publisher photos");
  assert.doesNotMatch(js, /image_url|thumbnail|media:content|enclosure/i, "no publisher photos");
});

test("rankingi i tabele: menu, źródło danych i widok (24.12.2026)",()=>{
 const html=read("index.html"),js=read("src/platform-v3.js");
 assert.match(html,/href="\/rankings" data-nav="rankings"/); assert.ok(html.includes('id="tables-view"')&&html.includes('id="tb-menu"'));
 assert.match(js,/request\("\/standings\?id=" \+ id\)/); assert.match(js,/TB_TOURS = \["atp", "wta"\]/); assert.ok(html.indexOf('id="up-mine"')<html.indexOf('id="up-premium"')); assert.match(read("src/platform-v3.css"),/html:not\(\.guest\) #top-nav \[data-nav=vip\]\{display:none\}/);
 for(const id of ["tennis","ekstraklasa","premier-league","nba","nhl","cs2","nfl","f1"]) assert.ok(js.includes('["'+id+'",'),id);
});

test("adresy sekcji po angielsku, dawne polskie prowadzą w to samo miejsce (24.12.2026)",()=>{
 const html=read("index.html"),open=(path,hash="",lang="pl")=>{const w={};const location={pathname:path,search:"",hash,origin:"https://owltips.app"},history={state:null,replaceState:(a,b,u)=>{const x=new URL(u,"https://owltips.app");location.pathname=x.pathname;location.hash=x.hash},pushState:(a,b,u)=>history.replaceState(a,b,u)};
  new Function("window","location","history","document","addEventListener","Event",read("src/routes.js"))(Object.assign(w,{dispatchEvent(){}}),location,history,{documentElement:{dataset:{lang}},addEventListener(){}},()=>{},class{});return [w.OwlRoute,location];};
 const f=(h)=>open("/",h)[0].hash;
 for(const [from,to] of [["#typy","#tips"],["#typ-00000000-0000-4000-8000-000000000001","#tip-00000000-0000-4000-8000-000000000001"],["#strategie","#strategies"],["#strategia-kryterium-kellyego","#strategy-kelly-criterion"],["#strategia-hedging","#strategy-hedging"],["#tabele-nba","#rankings-nba"],["#ustawienia-notifications","#settings-notifications"],["#vip","#premium"],["#tips","#tips"],["#admin-add-tip","#admin-add-tip"],["#statystyki","#premium"],["#order-00000000-0000-4000-8000-000000000001","#order-00000000-0000-4000-8000-000000000001"],["#checkout-year","#checkout-year"],["#calculator-arbitrage","#calculator-arbitrage"],["#market-edge","#market-edge"],["",""]]) assert.equal(f(from),to);
 for(const id of [...read("src/strategies-library.js").matchAll(/id:"([a-z0-9-]+)"/g)].map(m=>m[1])) assert.ok(read("src/strategies.js").includes(id),"brak grafiki lub skrótu: "+id);
 const links=[...html.matchAll(/<a href="([^"]*)" data-nav/g)].map(m=>m[1]); assert.deepEqual(links,["/dashboard","/news","/rankings","/premium","/pl/strategies","/help","/tips","/market-edge","/value-bets","/dropping-odds","/pl/calculators"]);
 const [R,at]=open("/","#tips"); assert.equal(at.pathname+at.hash,"/tips","bez # w pasku"); R.go("tip-00000000-0000-4000-8000-000000000001"); assert.equal(at.pathname,"/tips/00000000-0000-4000-8000-000000000001"); R.go(""); assert.equal(at.pathname,"/news","Wiadomości mają własny adres (28.12.2026, 11:44)"); assert.equal(open("/")[1].pathname,"/news"); assert.equal(open("/pl/news")[1].pathname,"/pl/news"); assert.equal(open("/","#access_token=x")[1].hash,"#access_token=x","powrót z logowania nietknięty"); assert.equal(open("/de/strategies/hedging","","de")[0].hash,"#strategy-hedging");
 // Serwer zna każdy adres sekcji, który układa strona.
 const app=new RegExp(/APP_PATH = \/(.*)\/i;/.exec(read("functions/_app.js"))[1],"i"); for(const h of ["","dashboard","tips","tip-00000000-0000-4000-8000-000000000001","market-edge","value","dropping","my-tips","premium","help","rankings","rankings-ligue-1","settings-notifications","admin-site-stats","editorial-add-tip","checkout-lifetime","order-00000000-0000-4000-8000-000000000001"]) assert.ok(app.test(R.toPath(h)),h);
 for(const p of ["/","/login/","/privacy/","/src/routes.js","/pl/news","/tips/x","/start/"]) assert.ok(!app.test(p),p);
 for(const f of ["platform-v3","checkout","notify","admin-console","admin-newsroom","stats"]) assert.doesNotMatch(read("src/"+f+".js"),/location\.hash|href="\/?#[a-z]/,f);
});

test("awatar: jeden plik 150×150 z przeglądarki, widoczny w czacie (25.12.2026)",()=>{
 const js=read("src/platform-v3.js"),html=read("index.html");
 for(const id of ["ava-pick","ava-remove","ava-file","ava-dialog","ava-crop","ava-zoom","ava-save"]) assert.ok(html.includes('id="'+id+'"'),"brak "+id);
 assert.match(js,/SIDE = 150/); assert.match(js,/avaImg\(m\.avatar\)/); assert.doesNotMatch(js,/user_metadata\?\.avatar_url/);
});
test("statystyki strony i role (25.12.2026): bez cookies i pamięci przeglądarki, redaktor tylko w Redakcji",()=>{
 const stats=read("src/stats.js"),js=read("src/platform-v3.js"),con=read("src/admin-console.js");
 assert.doesNotMatch(stats,/localStorage|sessionStorage|document\.cookie|indexedDB/); assert.match(stats,/globalPrivacyControl/); assert.match(stats,/credentials: "omit"/);
 for(const f of ["index.html","login/index.html"]) assert.ok(read(f).includes('/src/stats.js'),f);
 assert.match(js,/area === "editorial" && !!state\.profile\?\.editor/); assert.match(con,/if\(isAdmin\)\{await loadScript\(BASE\+"src\/admin-site-stats\.js/);
 for(const x of ["Typy redakcji","Alerty Telegram","Analizy premium","Bez reklam"]) assert.ok(js.includes('["'+x+'", '),x);
 assert.match(read("src/platform-v3.css"),/^html\{height:100%\}$/m,"body nie może mieć stałej wysokości: górny pasek przestaje się trzymać");
});

test("strona otwarta dla wyszukiwarek (25.12.2026, 22:50); logowanie, dane i kopie pod innym adresem nie",async()=>{
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,".."),rd=f=>fs.readFileSync(path.join(root,f),"utf8");
 for(const l of ["","de/","es/","it/","pt/","us/"]){ assert.match(rd(l+"index.html"),/name="robots" content="index, follow/); for(const p of ["sources","terms","privacy"]) assert.doesNotMatch(rd(l+p+"/index.html"),/noindex/); assert.match(rd(l+"login/index.html"),/noindex/); }
 assert.doesNotMatch(rd("robots.txt"),/^Disallow/m); assert.match(rd("robots.txt"),/^Sitemap: https:\/\/owltips\.app\/sitemap\.xml$/m);
 const src=rd("functions/_middleware.js"),hidden=new Function("return "+/const hidden = (.+);/.exec(src)[1])();
 for(const u of ["https://owltips.app/","https://owltips.app/news/a-b","https://owltips.app/terms/","https://owltips.app/src/platform-v3.js"]) assert.equal(hidden(new URL(u)),false,u);
 for(const u of ["https://owltips.app/login/","https://owltips.app/us/login/","https://owltips.app/data/x.json","https://abc.owltips.pages.dev/"]) assert.equal(hidden(new URL(u)),true,u);
});

test("logo stoi w górnym menu (29.12.2026, 8:45)",()=>{
 const html=fs.readFileSync("index.html","utf8"),css=fs.readFileSync("src/platform-v3.css","utf8");
 assert.match(html,/<div class="top-row">[\s\S]*?<span class="brand" role="img" aria-label="Owltips"/); assert.ok(!html.includes("<b>wl"),"samo O");
 assert.doesNotMatch(css,/\.side:hover[^{]*\{width/);
 assert.ok(fs.existsSync("favicon.ico"));
});
test("Statystyki poza tenisem i zakłady na zawodników w Dodaj typ (27.12.2026)",()=>{
 const js=read("src/platform-v3.js"),add=read("src/admin-addtip.js");
 for(const k of ["xg:","xga:","sot:","conv:","gf:","ga:","sog:","pp:","pk:","won:","maps:"]) assert.ok(js.includes(" "+k+" { t:"),k);
 for(const t of ["Ostatnie 6 miesięcy","Remisy:","NBA_PLAYER_PRA","NBA_PLAYER_TD"]) assert.ok(js.includes(t),t);
 assert.ok(add.includes("&match_key=")); assert.ok(read("src/admin-console-markup.js").includes('id="at-bq"'));
});
test("„Hot” w statystykach: pomarańczowy po obu stronach i ogień między liczbą a paskiem (27.12.2026, 14:07)",()=>{
 const js=read("src/platform-v3.js"),css=read("src/platform-v3.css");
 assert.ok(!js.includes('"dog"')&&!css.includes(".hot.dog")&&!css.includes("i.dog")); assert.equal(js.split("fire(").length-1,5); assert.ok(js.includes('aria-label="Hot"'));
 for(const k of ["total:","over:","under:","btts:"]) assert.ok(js.includes(" "+k+" { t:"),k);
});
test("piłka: predykcja modelu pod analizą, tylko gdy serwer ją dał (27.12.2026, 14:20)",()=>{
 const js=read("src/platform-v3.js"); assert.ok(js.includes("t.snap.model_event?.rows")&&js.includes(": eventPred;"));
});
test("NBA i NHL: sucha predykcja z dopiskiem, przy linii liczba zamiast szansy (27.12.2026, 14:29)",()=>{
 const js=read("src/platform-v3.js"); for(const t of ["Przewidywana suma goli","Przewidywana różnica punktów","Linia zakładu: ","Bez informacji o kontuzjach i składzie."]) assert.ok(js.includes(t),t); assert.ok(js.includes("me.dry ?"));
});
test("Market Edge: NBA i NHL w filtrze, nazwa rynku z dogrywką, wyjaśnienie w Pomocy (27.12.2026, 14:41)",()=>{
 const html=read("index.html"),js=read("src/platform-v3.js"),vb=/<select id="vb-sport"[^>]*>(.*?)<\/select>/.exec(html)[1]; for(const v of ["football","tennis","nba","nhl"]) assert.ok(vb.includes('value="'+v+'"'),v);
 assert.ok(js.includes('nba: "NBA_WINNER", euroleague: "EUROLEAGUE_WINNER", nhl: "NHL_WINNER"')); assert.ok(html.slice(html.indexOf('id="help-market-edge"'),html.indexOf('id="help-value"')).includes("celowo nie zna kontuzji"));
});
test("rejestracja z USA: potwierdzenie 21 lat, w innych krajach pełnoletność (właściciel, 31.12.2026, 14:54)",()=>{
 for(const l of ["","de/","es/","it/","pt/","us/"]) for(const f of ["login/index.html","index.html"]) assert.match(read(l+f),/<span class="(?:lg-)?age-any">(?:(?!21)[^<])+<\/span><span class="(?:lg-)?age-usa">[^<]*\b21\b[^<]*<\/span> <a href="[^"]*\/terms\/"/,l+f);
 for(const [f,p] of [["src/login.css",".lg-"],["src/platform-v3.css","."]]) assert.ok(read(f).includes(p+"age-usa,html[data-country=us] "+p+"age-any{display:none}html[data-country=us] "+p+"age-usa{display:inline}"),f);
 for(const l of ["","de/","es/","it/","pt/","us/"]) assert.match(read(l+"login/index.html"),/<span class="lg-age-any">[^<]*18\+\.<\/span><span class="lg-age-usa">[^<]*21\+\.<\/span>/,l);
 for(const f of ["src/login.js","src/platform-v3.js"]) assert.match(read(f),/dataset\.country === "us" \? "Potwierdź ukończenie 21 lat/,f);
 assert.match(read("functions/_middleware.js"),/if \(usa\) el\.setAttribute\("data-country", "us"\)/);
});
test("zezwolenia bukmacherów: stopka i §8 regulaminu, tylko kraje z bukmacherami (właściciel, 31.12.2026, 11:43)",async()=>{
 const {BOOKS,TERMS_VERSION}=await import("../tools/build-i18n.mjs"); assert.deepEqual(Object.keys(BOOKS).sort(),["de","es","it","pl","pt","us"]);
 for(const l of ["","de/","es/","it/","pt/","us/"]) for(const f of ["index.html","terms/index.html","privacy/index.html","sources/index.html"]) assert.ok(read(l+f).includes('<p class="foot-books">'+BOOKS[l.slice(0,-1)||"pl"]+"</p>"),l+f);
 for(const f of ["src/platform-v3.css","sources/index.html","terms/index.html"]) assert.ok(read(f).includes("html[data-books=none] .foot-books{display:none}"),f);
 // §8 nie wymienia krajów (nie starzeje się przy nowym kraju), mówi o stanach USA; §1 o wyższym wieku (właściciel, 31.12.2026, 13:04).
 for(const l of ["pl","de","es","en","it","pt"]){ const x=read("i18n/terms/"+l+".txt"),p=x.split("§8.")[1].split("\n")[1]; assert.match(p,/Stanach Zjednoczonych|Vereinigten Staaten|Estados Unidos|United States|Stati Uniti/,l); assert.doesNotMatch(p,/Niem|Deutschland|Alemania|Germany|Germania|Alemanha/,l); assert.match(x.split("§2.")[0],/\b21\b/,l); }
 assert.match(BOOKS.us,/at least one state/); assert.match(BOOKS.it,/non è un invito al gioco/);
 assert.ok(read("terms/index.html").includes(TERMS_VERSION));
});
test("stopka: ostrzeżenie z pomocą z danego kraju i zastrzeżenie w każdym języku, także na stronach prawnych (właściciel, 30.12.2026, 22:45)",async()=>{
 const {HELP}=await import("../tools/build-i18n.mjs"); assert.deepEqual(Object.keys(HELP).sort(),["de","es","it","pl","pt","us"]);
 for(const l of ["","de/","es/","it/","pt/","us/"]) for(const f of ["index.html","terms/index.html","privacy/index.html","sources/index.html"]){ const h=read(l+f),t=h.match(/<footer[^>]*>.*?<\/footer>/s)?.[0]??""; assert.ok([HELP[l.slice(0,-1)||"pl"]].every(([age,url,name,text])=>t.includes('<a href="'+url+'" target="_blank" rel="noopener"><b class="foot-age">'+age+"</b>"+name+'</a><p class="foot-help">'+text+"</p>"))&&!/gambleaware/i.test(h)&&/© 2026</.test(t)&&!/tiktok/i.test(t)&&t.indexOf("x.com/")<t.indexOf("youtube"),l+f); assert.equal(t.includes("Wszelkie prawa"),l==="",l+f); }
 assert.match(read("functions/_middleware.js"),/html\[lang="en-US"\] \.foot-age.*if \(usa\) el\.setInnerContent\("21\+"\)/);
 assert.ok(read("us/index.html").includes("Owltips is not a casino, sports book or gambling operator and does not accept or place wagers of any type."));
});

test("logowanie w okienku nad stroną, czat bez kanału VIP i zamykany kliknięciem obok (28.12.2026, 11:34)",()=>{
 const html=read("index.html"),js=read("src/platform-v3.js"),css=read("src/platform-v3.css"),login=read("login/index.html"),lcss=read("src/login.css"),lib=read("src/login.js");
 assert.match(js,/\$\("\.top-auth"\)/); assert.match(js,/fetch\("\/login\/"/); assert.ok(login.includes("signin-box")&&!/lg-langs|lg-art|stadium/.test(login+lcss)); assert.match(js,/box\.showModal\(\)/); assert.match(lib,/window\.OwlAuthClient \|\|/);
 // Arkusz logowania dokłada się do platformy, więc nie może ruszać jej elementów ani używać jej klas.
 const own=new Set([...css.matchAll(/\.([a-z][\w-]*)/g)].map(m=>m[1])); for(const [,c] of lcss.matchAll(/\.([a-z][\w-]*)/g)) assert.ok(!own.has(c),c); assert.doesNotMatch(lcss.replace(/\/\*[\s\S]*?\*\//g,""),/(?:^|[}\n])\s*(?:\*|html|body|button|input|h1)\s*[,{]/);
 assert.ok(!/data-chan="vip"|ic-lime/.test(html)); assert.doesNotMatch(js,/chan === "vip"/); assert.match(html,/class="chat-send" aria-label="Wyślij"/); assert.match(css,/grid-auto-flow:column;grid-auto-columns:minmax\(0,1fr\)/); assert.match(js,/addEventListener\("pointerdown", \(e\) => \{ if \(!chatIsOpen/);
});
test("Wiadomości: kafelki działów i dyscyplin te same na serwerze i w przeglądarce, z nazwą w każdym języku (29.12.2026, 9:15)", async () => {
 const js=read("src/platform-v3.js"),client=[...js.match(/const NEWS_BOX = \[(.*?)\];/)[1].matchAll(/\["(\w+)"/g)].map(m=>m[1]); const { BOXES, boxes }=await import("../functions/_post.js"),{ TEXT }=await import("../functions/_text.js"); assert.deepEqual(client,BOXES);
 for(const [l,T] of Object.entries(TEXT)){ const h=boxes({},l,T); assert.ok(!h.includes("undefined"),l); assert.equal(h.split("<section").length,11,l); }
});
test("NFL, Euroliga i Formuła 1: statystyki w szczegółach typu i nazwy nowych rynków (30.12.2026, 9:44)",()=>{
 const js=read("src/platform-v3.js"); for(const k of ["npf","npa","nyds","nydsa","ntov","epf","epa","etp","fin","quali","fpts","fpod","ftop10","dnf"]) assert.ok(js.includes(" "+k+": { t:"),k);
 for(const k of ["PASS_YDS","PASS_CMP","PASS_ATT","PASS_TD","RUSH_YDS","CARRIES","REC_YDS","REC"]) assert.ok(js.includes("NFL_PLAYER_"+k+": "),k);
 for(const k of ["F1_TOP2","F1_TOP4","F1_TOP5","F1_TOP8","F1_QUALI_DUEL"]) assert.ok(js.includes(k+": "),k); assert.ok(js.includes('ns.kind === "race" ? raceStats(ns, t.a)')&&js.includes("raceForm(ns)"));
});
test("zawodnicy NHL i NFL: nazwy, statystyki, skrót zakładu i „Dodaj typ” (30.12.2026, 10:35)",()=>{
 const js=read("src/platform-v3.js"),add=read("src/admin-addtip.js"); for(const k of ["GOALS","ASSISTS","POINTS","SHOTS"]) assert.ok(js.includes("NHL_PLAYER_"+k+": "),k);
 for(const k of ["goals","assists","points","shots","toi"]) assert.ok(js.includes(" "+k+": ["),k); assert.ok(js.includes("PLAYER_BET = /^(NBA|NFL|NHL)_PLAYER_/i")); assert.ok(add.includes("/^(nba|nfl|nhl)$/.test(sport)"));
});
test("MLS: liga na kafelkach, w rankingach (dwie konferencje) i w statystykach typu (30.12.2026, 12:34)",()=>{
 const js=read("src/platform-v3.js"); assert.ok(js.includes('MLS: ["MLS", "us"]')&&js.includes('["mls", "MLS", "us"]')&&js.includes("draws: { t:")); assert.ok(js.includes('!two && /^(football|euroleague)$/'));
});

test("zdjęcia Wikimedia: panel podaje adres strony, bo bez niego Wikimedia odrzuca zapytania",()=>{
 const news=require("node:fs").readFileSync(require("node:path").join(__dirname,"../src/admin-newsroom.js"),"utf8");
 assert.doesNotMatch(news,/no-referrer/); assert.match(news,/referrerPolicy: "origin"/);
});

test("grafika newsa z szablonu: angielskie napisy, dane z meczu, podpis o połączeniu, wszystkie pola w panelu (30.12.2026)",async()=>{
 const w={};new Function("window",read("src/admin-cover-card.js"))(w);const f=w.OwlCard.fields,next={home:"Houston Rockets",away:"Los Angeles Lakers",start_at:"2027-01-03T01:00:00Z",league:"NBA",sport:"nba"};
 assert.deepEqual(f({template:"return",person:"Luka Dončić",club:"Los Angeles Lakers",other:null,next}),{template:"return",person:"Luka Dončić",club:"Los Angeles Lakers",other:"Houston Rockets",big:"Back in action",foot:"Next game: Houston Rockets, Sat, Jan 2"});
 assert.equal(f({template:"return",person:"X",club:"A Club",other:"B Club",next:null}).foot,"Next game: B Club"); assert.equal(f({template:"injury",person:"X",club:"A",note:null}).foot,"");
 const p=f({template:"preview",club:"Rangers",next:{home:"Rangers",away:"Dundee",start_at:"2026-12-30T19:45:00Z",league:"Scottish Premiership",sport:"football"}}); assert.equal(p.big,"20:45"); assert.equal(p.foot,"Wed, Dec 30 (CET), Scottish Premiership");
 for(const b of Object.values(w.OwlCard.BACK)) assert.ok(fs.existsSync(path.join(root,"assets",b)),b);
 assert.equal(f({template:"free",person:"X",club:"A",other:"B",big:"Contract extended",foot:null}).big,"Contract extended");
 const st={...w.OwlCard.START,person:"X",club:"A",other:"",big:"Injured",foot:"Out",template:"injury"},s2=w.OwlCard.toState(st); assert.equal(s2.show_photo,true); assert.equal(s2.blur,false); assert.equal(s2.show_text,true); assert.equal(s2.align,"left"); assert.equal(s2.photo_x,50); assert.deepEqual(w.OwlCard.apply(st,{show_photo:false,foot:"",photo_y:40,zly:1}),{...st,showPhoto:false,foot:"",fy:.4});
 const js=read("src/admin-cover-card.js"),html=read("src/admin-console-markup.js"); for(const m of js.matchAll(/\bel\("([\w-]+)"\)/g)) assert.ok(html.includes('id="post-card-'+m[1]+'"'),m[1]); for(const m of js.matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(html.includes('id="'+m[1]+'"'),m[1]); for(const k of ["kind","person","club","other","big","foot","back","side","size","color","photo","clublogo","otherlogo","text","blur","align"]) assert.ok(html.includes('id="post-card-'+k+'"'),k);
 const url=x=>require("node:url").pathToFileURL(path.join(root,x)).href,{photoCredit}=await import(url("functions/_post.js")),{TEXT}=await import(url("functions/_text.js")),c={author:"A",license:"CC BY 4.0",license_url:"https://creativecommons.org/licenses/by/4.0",source:"https://commons.wikimedia.org/wiki/File:A.jpg",card:true}; for(const [l,T] of Object.entries(TEXT)) assert.ok(T.combined&&photoCredit(c,T).includes(T.combined),l);
});

test("propozycje typów: opinia GPT przed decyzją, bez samodzielnej publikacji; newsy bez ocen AI (30.12.2026, 17:19)",()=>{
 const picks=read("src/admin-picks.js"),news=read("src/admin-newsroom.js"),html=read("src/admin-console-markup.js");
 assert.match(html,/id="rule-verdict"/); assert.match(picks,/pending \? aiBox\(p\)/); assert.match(picks,/PLACE = \{ publish: 0, check: 1, none: 2, reject: 3 \}/);
 assert.doesNotMatch(news,/GPT|Gemini|data-why/); assert.match(picks,/"GPT: "/); assert.doesNotMatch(picks.replace(/^\s*\/\/.*$/gm,""),/Gemini/); assert.doesNotMatch(picks,/verdict[^\n]*rule-approve[^\n]*click\(\)/);
});
test("logo i nowości w menu w limonce motywu, jasna limonka tylko w ciemnym (31.12.2026, 0:09 i 0:25)",()=>{
 const css=read("src/platform-v3.css"),login=read("src/login.css");
 assert.match(css,/\.to-top\{[^}]*background:var\(--brand\);color:var\(--brand-ink\)/,"przycisk do góry (0:39)"); assert.match(css,/:root\{--logo:var\(--brand\)\}/); assert.match(css,/:root\{--nav-lime:#5f7300\}/); assert.match(css,/\}:is\(\.site-top,\.side\) \.user-nav a\.is-new svg\.ic\{color:var\(--nav-lime\)\}/);
 assert.match(login,/#lg-title span\{color:var\(--lime\)\}/); for(const [f,s] of [["platform",css],["login",login]]) for(const m of s.replace(/\/\*[\s\S]*?\*\//g,"").matchAll(/([^{}]*)\{([^{}]*(?:#d2f51d|#c6e515|#c3e60f|#b1d600|#94b300)[^{}]*)\}/gi)) assert.match(m[1],/data-theme=dark|\.lg-dots/,f+": jasna limonka poza ciemnym motywem: "+m[1].trim()); assert.match(login,/\.lg-logo\{[^}]*color:var\(--lime\)\}/);
});
test("nowy typ jest na liście od razu, także gdy doszedł w innej sekcji (31.12.2026, 20:58)",()=>{
 const js=read("src/platform-v3.js"),body=js.slice(js.indexOf("    reload: async () => {"),js.indexOf("// Co minutę: typy")); assert.match(body,/state\.tips = [^\n]*\n\s+render\(\);/); assert.doesNotMatch(body,/if \(R\.hash === "#tips"\) render/);
});
test("komputer w skali 90%, telefon bez zmian (31.12.2026, 21:03)",()=>{
 assert.match(read("src/platform-v3.css"),/@media \(min-width:53\.8125em\)\{html\{font-size:90%\}/); assert.match(read("src/platform-v3.css"),/@media \(max-width:53\.75em\)\{html\{font-size:clamp\(90%,4\.1026vw,106\.25%\)\}/); assert.match(read("src/login.css"),/@media \(min-width:53\.8125em\)\{html:has\(\.lg-page\)\{font-size:90%\}\}/);
});
test("typy społeczności: progi głosów, typ na NIE i Telegram od wybranego udziału na TAK (31.12.2026, 21:23)",()=>{
 const js=read("src/platform-v3.js"),al=read("src/alerts.js"),html=read("index.html"),mk=read("src/admin-console-markup.js"),ed=read("src/admin-editorial.css"); assert.match(js,/community_side === "down"/); for(const id of ["al-tips-min","al-crowd","al-crowd-min"]){assert.ok(html.includes('id="'+id+'"'),id);assert.ok(al.includes('"#'+id+'"'),id);} assert.match(mk,/id="tl-share"[^>]*min="51"/);
 // Redakcja bez okienek z przewijaniem (21:26): zwykła strona i „Pokaż więcej”.
 assert.doesNotMatch(ed,/overflow-y:auto;overscroll|desk-scroll|height:max\(32rem/); assert.match(mk,/id="nr-more"/); assert.match(mk,/id="rule-more"/);
});
test("CS2: krótkie nazwy turniejów, pełna w dymku (31.12.2026, 22:02)",()=>{
 const js=read("src/platform-v3.js"),a=js.indexOf("  const CS_LEAGUES = "),b=js.indexOf("  const leagueTag = "),{csLeague,csStage}=new Function(js.slice(a,b)+";return {csLeague,csStage}")();
 assert.deepEqual(["Asian Champions League · Challenger season 1 2027 Playoffs","CCT Europe · Series #16 2026","Gamers Club Liga Série A","IEM · Beijing 2026","Conquest of Prague"].map(csLeague),["ACL","CCT EU","GC Série A","IEM","Conquest of Prague"]);
 for(const x of ["Perfect World National League Community Series","Chennai Esports Global Championship","Thunderpick World Championship","Supercalifragilistic Tournament Of Champions"]) assert.ok(csLeague(x).length<=18,x);
 assert.equal(csStage("Asian Champions League · Challenger season 1 2027 Playoffs"),"Challenger S1 Playoffs"); assert.match(js,/leagueTag\(csLeague\(league\), null, league\)/);
});
test("Value Bets: jeden kurs z bukmacherem, bez porównania (31.12.2026, 22:07)",()=>{
 const js=read("src/platform-v3.js"),row=js.slice(js.indexOf("function lateRow("),js.indexOf("function drawLate(")); assert.match(row,/list: \[\], one: true/); assert.match(row,/books: i\.books/); assert.match(js,/seesBooks\(\) && k !== "lb" \? "Kursy" : "Kurs"/); assert.doesNotMatch(read("index.html"),/Porównaj kursy/);
});
