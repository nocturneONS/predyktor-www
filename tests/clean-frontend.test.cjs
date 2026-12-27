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
 assert.match(home,/<div class="top-auth"><a class="top-login" id="top-login" href="\/login\/">Zaloguj<\/a><a class="top-login main" href="\/login\/\?mode=signup">Rejestracja<\/a>/,"gość: dwa przyciski w górnym pasku (25.12.2026)");
 assert.match(read("_redirects"),/^\/home\/\* \/ 302$/m);
 // Supabase pozwala wracać tylko na /home/**.
 assert.ok(!auth.includes('URL("./"')); assert.equal(auth.split('URL(HOME_PATH').length-1,2); assert.ok(auth.includes('HOME_PATH = "/home/"')); assert.match(read("src/login.js"),/const HOME = location\.origin \+ "\/home\/"/);
 // Etap 2 (26.12.2026): jedno miejsce logowania, bez starego okna; „Wyloguj” tylko na tym urządzeniu; akceptacja regulaminu z wersją.
 assert.ok(!home.includes("auth-dialog")); assert.ok(!/signOut\(\)/.test(auth)&&auth.includes('signOut({ scope: "local" })'));
 for(const id of ["f-terms","lg-terms","lg-again","lg-resend"]) assert.ok(login.includes('id="'+id+'"'),id); assert.ok(!/18/.test(login.slice(login.indexOf('id="f-terms"'),login.indexOf('id="lg-submit"'))));
 const v=/TERMS_VERSION = "([\d-]+)"/; assert.equal(read("src/login.js").match(v)[1],read("tools/build-i18n.mjs").match(v)[1]); assert.ok(js.includes('acceptTerms("'+read("tools/build-i18n.mjs").match(v)[1]+'")'));
 assert.match(js,/e\.detail\?\.user \|\| !state\.session\) return/,"guest page must not reload itself");
});
test("czat jako okno z lewego menu, Społeczność to sam ranking (27.12.2026, 13:51)",()=>{
 const html=read("index.html"),js=read("src/platform-v3.js"),css=read("src/platform-v3.css"),feed=read("src/notify.js"),view=html.slice(html.indexOf('id="community-view"'),html.indexOf('id="settings"'));
 assert.ok(view.includes('id="ranking"')&&!view.includes('id="chat"')); assert.ok(html.indexOf('id="chat"')>html.indexOf("</main>")); for(const id of ["chat-btn","chat-x","chat-tabs","chat-msgs","chat-form","chat-rules-btn"]) assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/<section class="panel chat-win" id="chat"[^>]* hidden>/); assert.match(css,/\.chat-win\{position:fixed/); assert.equal(html.split('class="chat-dot" hidden').length,3);
 // Kropka: numery wpisów przychodzą połączeniem powiadomień, także na koncie Free i przy wyłączonych powiadomieniach.
 assert.ok(feed.includes('d.type === "chat"')&&feed.includes("window.OwlFeed")&&feed.includes("if (ws || !P()?.signedIn()) return;")); assert.ok(js.includes('window.OwlFeed?.({ type: "read", channel: c, id })'));
});
test("menu: gość ma linki tylko po lewej, zalogowany u góry i po lewej (25.12.2026, 22:25)",()=>{
 const html=read("index.html"),css=read("src/platform-v3.css"),links=(a,b)=>[...html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a))).matchAll(/data-nav="([a-z-]+)"/g)].map((m)=>m[1]);
 assert.deepEqual(links('id="top-nav"',"</nav>"),["home","rankings","strategies","calculators","community","help"]); assert.deepEqual(links("guest-nav","</nav>"),["home","rankings","strategies","calculators","community","help","vip"]);
 assert.deepEqual(links("user-nav","</nav>"),["tips","market-edge","value","dropping","vip"]); assert.ok(html.indexOf('id="chat-btn"')>html.indexOf("user-nav")&&html.indexOf('id="chat-btn"')<html.indexOf('class="side-foot"')); assert.match(css,/\.guest :is\(\.top-nav,\.user-nav/); assert.match(css,/html:not\(\.guest\) :is\(\.guest-nav/);
 assert.ok(html.includes(">Rankingi</a>")&&!html.includes("Rankingi i tabele")); const js=read("src/platform-v3.js"); assert.ok(!js.includes("/tip-statistics")&&!html.includes("stats-view")); assert.match(js,/PREMIUM = \/\^#\(tips\$\|tip-\|market-edge\$\)\/, MEMBERS = \/\^#\(value\|dropping\)\$\//);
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
 for(const f of ["post-md","admin-api","admin-newsroom","admin-social","admin-addtip","admin-tiplist"]){ assert.ok(loader.includes('"'+f+'"'),f); const r=spawnSync(process.execPath,["--check",path.join(root,"src",f+".js")],{encoding:"utf8"}); assert.equal(r.status,0,r.stderr); }
 assert.match(api,/authorization: "Bearer " \+ session\.access_token/);
 for(const t of ["/admin/news?status=pending","/admin/news/posts","/publish","/unpublish","/image","/cover","/admin/ai/edit","/admin/ai/fields","/admin/ai/news-draft","beforeunload"]) assert.ok(news.includes(t),"newsy: "+t);
 for(const t of ["/admin/tips/events","/admin/tips/sport-matches?sport=","/admin/tips/event-markets?event_id=","/admin/tips/sport","/publish"]) assert.ok(add.includes(t),"dodaj typ: "+t);
 for(const t of ["/admin/tips?status=all","/withdraw","/settlement","/correction"]) assert.ok(list.includes(t),"lista typów: "+t);
 // Każdy element, do którego odwołuje się kod, jest w szablonie panelu.
 const social=read("src/admin-social.js"),made=new Set([...(news+add+list+social).matchAll(/id="([\w-]+)"/g)].map(m=>m[1])); for(const m of (news+add+list+social).matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(html.includes('id="'+m[1]+'"')||made.has(m[1])||["admin-view","admin-subnav"].includes(m[1]),"brak elementu #"+m[1]);
 // Decyzja 25.12.2026, 22:50: bez wyboru Free/Premium przy typie i bez dawnej nazwy PRO.
 for(const js of [html,read("src/admin-picks.js"),add]) assert.doesNotMatch(js,/value="free"|>PRO<|Poziom dostępu/); assert.match(add,/access_tier: "premium"/);
 for(const gone of ["admin-tips.js","src/admin-news.js","src/admin-posts.js"]) assert.equal(fs.existsSync(path.join(root,gone)),false,gone);
});
test("zdjęcie z Wikimedia: podpis z autorem, licencją i linkiem w 7 językach, bez obcych adresów i HTML (26.12.2026)",async()=>{
 const url=f=>require("node:url").pathToFileURL(path.join(root,f)).href,{photoCredit}=await import(url("functions/_post.js")),{TEXT}=await import(url("functions/_text.js"));
 const c={author:"Jan <b>K</b>",license:"CC BY-SA 4.0",license_url:"https://creativecommons.org/licenses/by-sa/4.0",source:"https://commons.wikimedia.org/wiki/File:A.jpg"};
 for(const [l,T] of Object.entries(TEXT)){const h=photoCredit(c,T);assert.ok(h.includes(c.source)&&h.includes(c.license_url)&&h.includes("Jan &lt;b&gt;K")&&h.includes(T.cropped)&&!/undefined/.test(h),l);}
 assert.equal(Object.keys(TEXT).length,7); assert.equal(photoCredit(null,TEXT.pl),""); assert.equal(photoCredit({...c,source:"javascript:x"},TEXT.pl),""); assert.ok(!photoCredit({...c,license_url:"javascript:x"},TEXT.pl).includes("javascript"));
});
test("Redakcja: trzy ikony (Newsy, Social media, Typy), Narzędzia w Panelu admina (26.12.2026)",()=>{
 const js=read("src/admin-console.js"),g=[...js.matchAll(/\{id:"([\w-]+)",(area:"editorial",)?label:"([^"]+)"/g)]; assert.deepEqual(g.filter(m=>m[2]).map(m=>m[3]),["Newsy","Social media","Typy"]); assert.ok(g.some(m=>m[1]==="tools"&&!m[2]));
 for(const k of ["news","social","tips"]) assert.match(js,new RegExp("ED_ICONS=\\{.*"+k+":'<svg")); assert.match(js,/aria-label="'\+esc\(g\.label\)/);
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
 for(const token of ['src/platform-v3.css','src/platform-v3.js','src/auth.js','src/admin-console.js','id="admin-console-button" type="button" hidden','id="grid"','id="detail-view"','id="community-view"','id="userpanel"','id="cfg-btn"','id="admin-view"','id="admin-subnav"','id="up-admin"']) assert.ok(html.includes(token),"missing v3 token "+token);
 // 20.12: panel admina jako zakładka platformy; bez linku do wersji klasycznej; motyw w menu użytkownika
 assert.ok(!html.includes('href="klasyczny/"'),"classic link must be removed");
 const right=['id="bell"','id="cfg-btn"','id="up-toggle"'].map((x)=>html.indexOf(x));assert.ok(html.indexOf("</header>")<right[0]&&right[0]<right[1]&&right[1]<right[2]&&right[2]<html.indexOf("<main"),"dzwonek, koło zębate i awatar w lewym menu (27.12.2026, 13:51)");assert.ok(!html.includes("up-nick"));
 assert.match(html,/localStorage\.getItem\("owltips-theme"\)==="dark"\?"dark":"light"/);
 for(const nav of [">Wiadomości<",">Market Edge<",">Value Bets<",">Typy<",">Strategie<",">Społeczność<",">Premium<"]) assert.ok(html.includes(nav),"missing nav "+nav);
 assert.doesNotMatch(html,/Podgląd na przykładowych|przykładowe|DEMO/i);
 assert.match(html,/<section id="list-view" hidden>\s*<h1 class="me-h" id="heading">Typy<\/h1>/,"nagłówek sekcji Typy (27.12.2026)"); assert.match(read("src/platform-v3.js"),/class="card slip"/);
 const js=read("src/platform-v3.js");
 assert.match(js,/request\(langQuery\("\/tips\?limit=100"\)\)/);
 assert.doesNotMatch(js,/request\("\/history\?limit=60"\)/, "no anonymous data loads");
 // 24.12.2026: platforma widoczna bez logowania, ale czat, Typy i Społeczność tylko dla zalogowanych.
 assert.doesNotMatch(html,/<body class="locked">/);
 assert.doesNotMatch(js,/type: "guest"/); assert.match(js,/PREMIUM = \/\^#\(tips\$\|tip-\|market-edge\$\)\/, MEMBERS = \/\^#\(value\|dropping\)\$\//);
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
 assert.match(js,/\/community\/ranking\?period=/);
 assert.match(js,/Users choice/);
 const detailMarkup=js.slice(js.indexOf('<div class="d-grid">'),js.indexOf('showView("detail")'));
 // 21.12.2026 22:51: H2H i statystyki (65%) obok Porównania kursów (35%); po prawej Predykcja modelu i pod nią Analiza.
 assert.equal(detailMarkup.split("H2H i statystyki").length - 1,1);
 assert.ok(!detailMarkup.includes('class="panel chart-panel"'), "chart tile removed");
 const side=detailMarkup.slice(detailMarkup.indexOf('<aside class="d-side">'));
 assert.ok(side.includes('tennis || me ? "Analiza i predykcja modelu" : "Analiza"') && side.indexOf('H2H i statystyki') < 0);
 assert.ok(side.indexOf('t.raw.analysis') < side.indexOf('<div class="prob">'), "analysis above prediction");
 assert.ok(!js.includes('<div class="d-head">'), "detail header removed");
 assert.ok(detailMarkup.includes('class="panel prediction-section detail-analysis"'));

 const css=read("src/platform-v3.css");
 assert.doesNotMatch(js,/teraz vs otwarcie/);
 assert.doesNotMatch(js,/Głosowanie wkrótce/);
 assert.ok(html.includes('id="ranking"') && !html.includes('id="rank-tabs"'),"missing ranking container");
 assert.doesNotMatch(html,/Ranking ruszy razem/);
});
test("match detail: compact odds table (header with title, date and voting removed 21.12.2026)",()=>{
 const js=read("src/platform-v3.js");
 const css=read("src/platform-v3.css");
 assert.ok(!js.includes("</svg>Wstecz</button>")); // 22.12.2026: bez przycisku Wstecz
 assert.doesNotMatch(js,/<th>Zmiana<|<th>Kurs<|<th>Bukmacher</);
 assert.ok(css.includes(".d-head{display:flex;flex-direction:column;align-items:flex-start"));
 assert.ok(css.includes("#detail-view .d-votes{width:100%;display:flex;align-self:stretch;justify-content:flex-end"));
 assert.ok(css.includes("#detail-view .d-head-info{width:100%;min-width:0;display:grid"));
 assert.ok(css.includes("#detail-view .d-votes{width:100%;display:flex;align-self:stretch;justify-content:flex-end"));
 assert.ok(css.includes("#detail-view>.back{"));
});
test("Owltips strategy library contains 13 complete articles and navigable detail routes",()=>{
 const html=read("index.html");
 const js=read("src/platform-v3.js");
 const library=read("src/strategies-library.js");
 const css=read("src/platform-v3.css");
 assert.ok(html.includes('href="#strategies" data-nav="strategies"'));
 assert.ok(html.includes('id="strategies-view"'));
 assert.ok(html.includes('src/strategies-library.js'));
 assert.ok(js.includes("window.OWLTIPS_STRATEGIES"));
 assert.ok(js.includes('card.dataset.libraryRoute.startsWith("strategy-")'));
 assert.ok(js.includes('location.hash = card.dataset.libraryRoute'));
 assert.ok(js.includes('class="library-card-title"'));
 assert.doesNotMatch(js,/strategy-number|strategy-card-type|Czytaj poradnik/);
 assert.ok(js.includes("data-strategy-back"));
 assert.equal((library.match(/id:"/g)||[]).length,13);
 for(const title of ["Arbitraż bukmacherski","Martingale","System Masaniello","Kryterium Kelly’ego","Value Betting","Zarządzanie bankrollem","Dutching","System D’Alemberta","System Fibonacciego","Hedging","Oscar’s Grind","Gole w końcówkach","Underdogi"]) assert.ok(library.includes(title),"missing strategy "+title);
 assert.ok(library.includes("Stawkaᵢ = S × (1/Oᵢ) ÷ Q"));
 assert.ok(library.includes("Quarter Kelly"));
 assert.ok(library.includes("favourite–longshot bias"));
 assert.ok(css.includes(".strategy-grid{display:grid"));
 assert.ok(css.includes(".strategy-table-wrap"));
});
test("Owltips promotions library contains six detailed operator profiles and image cards",()=>{
 const html=read("index.html");
 const js=read("src/platform-v3.js");
 const library=read("src/promotions-library.js");
 const css=read("src/platform-v3.css");
 // 24.12.2026 (23:00): Promocje i logo sowy usunięte z lewego menu; zawartość biblioteki zostaje w kodzie.
 assert.ok(!html.includes(">Promocje<")); assert.ok(!html.slice(html.indexOf('<aside class="side"'),html.indexOf("</aside>")).includes("data-owl-eyes"));
 assert.ok(html.includes('id="promotions-view"'));
 assert.ok(html.includes('src/promotions-library.js'));
 assert.ok(html.indexOf("promotions-library.js") < html.indexOf("platform-v3.js"));
 assert.ok(js.includes("window.OWLTIPS_PROMOTIONS"));
 assert.ok(js.includes('location.hash = card.dataset.libraryRoute'));
 assert.ok(js.includes('location.hash === "#promotions"'));
 assert.ok(js.includes("function renderPromotionDetail"));
 assert.equal((library.match(/"id":"[^"]+"/g)||[]).length,6);
 for(const title of ["Superbet","Fortuna","STS","Betclic","LVBET","BETFAN"]) assert.ok(library.includes('"title":"'+title+'"'),"missing operator "+title);
 assert.ok(library.includes("4x, 3x i 2x"));
 assert.ok(library.includes("jednokrotnego obrotu kuponem AKO"));
 assert.ok(library.includes("konsekwencjami prawnymi"));
 assert.ok(library.includes("ryzykiem utraty pieniędzy"));
 assert.ok(library.includes("18+"));
 assert.ok(js.includes('class="library-card-title"'));
 assert.ok(css.includes(".library-grid{display:grid"));
 assert.ok(css.includes(".promotion-notices"));
 assert.doesNotMatch(library,/Fuksiarz|FUKSIARZ|fuksiarz/);
 assert.doesNotMatch(js,/Czytaj promocję|Przejdź do bukmachera|Skorzystaj teraz/);
});
test("promotions library JavaScript passes Node syntax validation",()=>{
 const result=spawnSync(process.execPath,["--check",path.join(root,"src/promotions-library.js")],{encoding:"utf8"});
 assert.equal(result.status,0,result.stderr);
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
 assert.ok(menu.indexOf('id="up-menu"')<menu.indexOf('id="up-admin"') && menu.indexOf('id="up-admin"')<menu.indexOf('id="up-editorial"') && menu.indexOf('id="up-editorial"')<menu.indexOf('id="up-settings"') && menu.indexOf('id="up-settings"')<menu.indexOf('id="up-logout"'));
 // 26.12.2026, 18:19: jedna strona, powiadomienia po lewej, profil po prawej; język, format i strefa tylko pod kołem zębatym.
 const st=html.slice(html.indexOf('id="settings"'),html.indexOf("</main>")),cut=st.indexOf('id="settings-profile"');
 for(const id of ["ntf-form","alerts-form"]) assert.ok(st.indexOf('id="'+id+'"')>0&&st.indexOf('id="'+id+'"')<cut,id);
 const order=["set-avatar","ava-pick","ava-remove","set-nick","set-email","set-password-btn","set-plan","ref-link","set-delete"].map(id=>st.indexOf('id="'+id+'"')); assert.ok(order.every((v,i)=>v>cut&&(!i||v>order[i-1])));
 assert.ok(!st.includes("data-pref=")&&!st.includes("Plan Free: do 3")); assert.match(css,/html:not\(\.premium\) :is\([^)]*#tg-panel\)/);
 assert.ok(html.includes('id="alerts-view"') && html.includes('id="alerts-form"'));
 assert.ok(!html.includes('id="alerts-modal"'));
 assert.ok(!html.includes('id="up-alerts"'));
 const cfg=html.slice(html.indexOf('id="cfg-menu"'),html.indexOf("</aside>")); for(const x of ['data-pref="odds"','data-pref="tz"','data-pref="lang"','data-theme-set="light"','data-theme-set="dark"']) assert.ok(cfg.includes(x),x);
 assert.equal((cfg.match(/data-flag="/g)||[]).length,7,"flaga przy każdym języku"); assert.match(read("src/select.js"),/closest\("\[popover\]"\)/,"lista otwiera się w okienku, nie pod nim");
 assert.ok(html.includes('id="set-password-btn"') && html.includes('id="set-plan"') && html.includes('id="set-avatar"'));
 assert.ok(!html.includes("side-social"),"social media tylko na stronie z licznikiem");
 assert.ok(!html.includes('class="socials"'));
 assert.match(html,/<a class="brand" href="\/" data-nav="home"/);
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
 for(const t of ["tipTile(t) + (tennis ? tennisForm(t)","coverTile(ns)","teamMatch(ns)","% wykorzystanych breakpointów","% obronionych breakpointów","Średnia od 2020","Średnia z ostatnich 5 meczów"]) assert.ok(js.includes(t),t);
});
test("Tips list separates filter toolbar from results grid",()=>{
 const html=read("index.html");
 const css=read("src/platform-v3.css");
 const list=html.slice(html.indexOf('id="list-view"'),html.indexOf('id="detail-view"'));
 // 27.12.2026, 13:51 (właściciel): Typy bez filtrów i wyszukiwania; zostają w Market Edge, Value Bets i Dropping odds.
 assert.ok(!list.includes("vb-filters")&&list.includes('id="grid"'));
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
  for (const id of ["view-pick-proposals", "view-add-tip", "view-pick-engine", "pick-list", "at-bets", "pick-config-form", "pick-report"]) assert.ok(markup.includes('id="' + id + '"'), id);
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
  assert.ok(js.includes('langQuery("/news/list?page="')&&js.includes("data-page")&&!js.includes("/news/feed"));
  // 26.12.2026, 22:14 (właściciel): duży news, dwa mniejsze, reszta jednakowa; kategorie Ogólne, Transfery, Wywiady, Kontuzje, bez dyscyplin.
  assert.ok(!js.includes("nh-track") && !html.includes("nw-cats") && !html.includes("/pl/news/injuries"), "bez filtrów (27.12.2026, 18:29)");
  for (const id of ["home-trending", "home-dropping", "news-prev", "news-next"]) assert.ok(!html.includes('id="' + id + '"'), id);
  assert.ok(html.indexOf('data-nav="tips"') < html.indexOf('data-nav="market-edge"') && html.indexOf('data-nav="market-edge"') < html.indexOf('data-nav="value"') && html.indexOf('data-nav="value"') < html.indexOf('data-nav="dropping"'), "Typy pierwsze, Dropping odds pod Value Bets (26.12.2026, 22:08)");
  assert.match(js, /request\("\/dropping-odds"\)/);
  assert.match(js, /request\("\/value"\)/);
  assert.doesNotMatch(js, /snapshot\/dropping-odds/, "no anonymous public snapshot");
  assert.match(js, /b\.b\.drop_pct - a\.b\.drop_pct/, "największy spadek pierwszy");
  assert.match(js, /owltips:alerts-open/);
  // 22.12.2026: zdjęcia wpisów tylko własne (upload admina do R2, /news/cover/); nigdy obrazki wydawców z RSS.
  for (const m of js.match(/<img[^>]+news[^;]*/gi) || []) assert.match(m, /\/news\/cover\//, "no publisher photos");
  assert.doesNotMatch(js, /image_url|thumbnail|media:content|enclosure/i, "no publisher photos");
});

test("rankingi i tabele: menu, źródło danych i widok (24.12.2026)",()=>{
 const html=read("index.html"),js=read("src/platform-v3.js");
 assert.match(html,/href="#rankings" data-nav="rankings"/); assert.ok(html.includes('id="tables-view"')&&html.includes('id="tb-menu"'));
 assert.match(js,/request\("\/standings\?id=" \+ next\)/);
 for(const id of ["atp","wta","ekstraklasa","premier-league","nba","nhl","cs2"]) assert.ok(js.includes('["'+id+'",'),id);
});

test("adresy sekcji po angielsku, dawne polskie prowadzą w to samo miejsce (24.12.2026)",()=>{
 const js=read("src/platform-v3.js"),html=read("index.html"),a=js.indexOf("const OLD_ROUTE"),b=js.indexOf("function route()",a);
 const f=new Function(js.slice(a,b)+";return englishHash")();
 for(const [from,to] of [["#typy","#tips"],["#typ-00000000-0000-4000-8000-000000000001","#tip-00000000-0000-4000-8000-000000000001"],["#strategie","#strategies"],["#strategia-kryterium-kellyego","#strategy-kelly-criterion"],["#strategia-hedging","#strategy-hedging"],["#tabele-nba","#rankings-nba"],["#ustawienia-notifications","#settings-notifications"],["#promocje","#promotions"],["#vip","#premium"],["#tips","#tips"],["#admin-add-tip","#admin-add-tip"],["#market-edge","#market-edge"],["",""]]) assert.equal(f(from),to);
 for(const id of [...read("src/strategies-library.js").matchAll(/id:"([a-z0-9-]+)"/g)].map(m=>m[1])) assert.ok(js.includes(id),"brak grafiki lub skrótu: "+id);
 assert.deepEqual([...html.matchAll(/<a href="#([a-z-]*)" data-nav/g)].map(m=>m[1]),["","rankings","strategies","calculators","community","help","","rankings","strategies","calculators","community","help","premium","tips","market-edge","value","dropping","premium"]);
});

test("awatar: jeden plik 150×150 z przeglądarki, widoczny w czacie i rankingu (25.12.2026)",()=>{
 const js=read("src/platform-v3.js"),html=read("index.html");
 for(const id of ["ava-pick","ava-remove","ava-file","ava-dialog","ava-crop","ava-zoom","ava-save"]) assert.ok(html.includes('id="'+id+'"'),"brak "+id);
 assert.match(js,/SIDE = 150/); assert.match(js,/avaImg\(m\.avatar\)/); assert.match(js,/nickAva\(nick, r\.avatar\)/); assert.doesNotMatch(js,/user_metadata\?\.avatar_url/);
});
test("statystyki strony i role (25.12.2026): bez cookies i pamięci przeglądarki, redaktor tylko w Redakcji",()=>{
 const stats=read("src/stats.js"),js=read("src/platform-v3.js"),con=read("src/admin-console.js");
 assert.doesNotMatch(stats,/localStorage|sessionStorage|document\.cookie|indexedDB/); assert.match(stats,/globalPrivacyControl/); assert.match(stats,/credentials: "omit"/);
 for(const f of ["index.html","login/index.html"]) assert.ok(read(f).includes('/src/stats.js'),f);
 assert.match(js,/area === "editorial" && !!state\.profile\?\.editor/); assert.match(con,/if\(isAdmin\)\{await loadScript\(BASE\+"src\/admin-site-stats\.js/);
 assert.match(js,/PLAN_ROWS = \["Typy i analizy", "Market Edge", "Alerty na telefon", "Szczegółowe statystyki"\]/);
 assert.match(read("src/platform-v3.css"),/^html\{height:100%\}$/m,"body nie może mieć stałej wysokości: górny pasek przestaje się trzymać");
});

test("strona otwarta dla wyszukiwarek (25.12.2026, 22:50); logowanie, dane i kopie pod innym adresem nie",async()=>{
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,".."),rd=f=>fs.readFileSync(path.join(root,f),"utf8");
 for(const l of ["","de/","en/","es/","it/","pt/","us/"]){ assert.match(rd(l+"index.html"),/name="robots" content="index, follow/); for(const p of ["sources","terms","privacy"]) assert.doesNotMatch(rd(l+p+"/index.html"),/noindex/); assert.match(rd(l+"login/index.html"),/noindex/); }
 assert.doesNotMatch(rd("robots.txt"),/^Disallow/m); assert.match(rd("robots.txt"),/^Sitemap: https:\/\/owltips\.app\/sitemap\.xml$/m);
 const src=rd("functions/_middleware.js"),hidden=new Function("return "+/const hidden = (.+);/.exec(src)[1])();
 for(const u of ["https://owltips.app/","https://owltips.app/news/a-b","https://owltips.app/terms/","https://owltips.app/src/platform-v3.js"]) assert.equal(hidden(new URL(u)),false,u);
 for(const u of ["https://owltips.app/login/","https://owltips.app/en/login/","https://owltips.app/data/x.json","https://abc.owltips.pages.dev/"]) assert.equal(hidden(new URL(u)),true,u);
});

test("logo stoi w lewym menu, a nie w górnym pasku komputera (26.12.2026, 16:08)",()=>{
 const html=fs.readFileSync("index.html","utf8"),css=fs.readFileSync("src/platform-v3.css","utf8");
 assert.match(html,/<aside class="side"[^>]*>\s*<a class="side-brand" href="\/" data-nav="home"/); assert.ok(!html.includes("<b>wl"),"samo O");
 assert.match(css,/\.site-top a\.brand\{display:none\}/); assert.doesNotMatch(css,/\.side:hover[^{]*\{width/);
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
 for(const k of ["total:","over:","under:","btts:"]) assert.ok(js.includes(" "+k+" { t:"),k); assert.ok(js.includes('st.sport === "nba" ? 8 : 4'));
});
test("piłka: predykcja modelu pod analizą, tylko gdy serwer ją dał (27.12.2026, 14:20)",()=>{
 const js=read("src/platform-v3.js"); assert.ok(js.includes("t.snap.model_event?.rows")&&js.includes(": eventPred)")); assert.ok(js.includes('tennis || me ? "Analiza i predykcja:" : "Analiza:"'));
});
test("NBA i NHL: sucha predykcja z dopiskiem, przy linii liczba zamiast szansy (27.12.2026, 14:29)",()=>{
 const js=read("src/platform-v3.js"); for(const t of ["Przewidywana suma goli","Przewidywana różnica punktów","Linia zakładu: ","Bez informacji o kontuzjach i składzie."]) assert.ok(js.includes(t),t); assert.ok(js.includes("me.dry ?"));
});
test("Market Edge: NBA i NHL w filtrze, nazwa rynku z dogrywką, wyjaśnienie w Pomocy (27.12.2026, 14:41)",()=>{
 const html=read("index.html"),js=read("src/platform-v3.js"),vb=/<select id="vb-sport"[^>]*>(.*?)<\/select>/.exec(html)[1]; for(const v of ["football","tennis","nba","nhl"]) assert.ok(vb.includes('value="'+v+'"'),v);
 assert.ok(js.includes('nba: "NBA_WINNER", nhl: "NHL_WINNER"')); assert.ok(html.slice(html.indexOf('id="help-market-edge"'),html.indexOf('id="help-value"')).includes("celowo nie zna kontuzji"));
});
test("stopka: link BeGambleAware i zastrzeżenie w każdym języku, także na stronach prawnych (właściciel, 27.12.2026)",()=>{
 for(const l of ["","de/","en/","es/","it/","pt/","us/"]) for(const f of ["index.html","terms/index.html","privacy/index.html","sources/index.html"]){ const h=read(l+f),t=h.match(/<footer[^>]*>.*?<\/footer>/s)?.[0]??""; assert.ok(t.includes('href="https://www.begambleaware.org/"')&&t.includes("© 2026 Owltips."),l+f); assert.equal(t.includes("Wszelkie prawa"),l==="",l+f); }
 assert.ok(read("us/index.html").includes("Owltips is not a casino, sports book or gambling operator and does not accept or place wagers of any type."));
});
