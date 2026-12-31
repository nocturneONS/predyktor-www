const BASE=new URL("../",(document.currentScript&&document.currentScript.src)||location.href).href;
// Panel admina Owltips. W platformie v3 (element #admin-view) panel działa jak zwykła zakładka:
// ta sama sesja i wylogowanie co platforma, kolorystyka platformy (jasny/ciemny), a funkcje panelu
// pojawiają się w lewym menu (#admin-subnav). Na stronach bez #admin-view zostaje dawny tryb
// pełnoekranowy. Uprawnienia sprawdza User API przy każdym /admin/*; ten plik nie zawiera danych.
(()=>{
 const VERSION="7c2b4ba698";
 const host=document.getElementById("admin-view");
 let mounted=false,loading=null,isAdmin=false;
 const button=document.getElementById("admin-console-button");
 function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error("Nie udało się wczytać: "+src));document.body.appendChild(s)})}
 function loadStyle(href,id="1"){if(document.querySelector('link[data-admin-console="'+id+'"]'))return;const l=document.createElement("link");l.rel="stylesheet";l.href=href;l.dataset.adminConsole=id;document.head.appendChild(l)}
 async function mount(){
  if(mounted)return;
  if(loading)return loading;
  loading=(async()=>{
   const session=await window.PredyktorAuth?.getSession?.();
   const profile=await window.PredyktorAuth?.getProfile?.();
   isAdmin=profile?.role==="admin";
   if(!session||!(isAdmin||profile?.editor))throw new Error("Ten panel jest dostępny tylko dla redakcji i administratorów.");
   loadStyle(BASE+(host?"src/admin-embed.css":"admin.css")+"?v="+VERSION);
   loadStyle(BASE+"src/admin-editorial.css?v="+VERSION,"editorial");
   await loadScript(BASE+"src/admin-console-markup.js?v="+VERSION);
   let root,close=null;
   if(host){
    root=host;root.innerHTML=window.PredyktorAdminConsoleMarkup||"";
   }else{
    root=document.createElement("div");root.id="admin-console-root";root.setAttribute("role","dialog");root.setAttribute("aria-label","Panel administratora");
    root.style.cssText="position:fixed;inset:0;z-index:1000;overflow:auto;background:#0b1220";
    close=document.createElement("button");close.type="button";close.textContent="Zamknij panel admina";
    close.style.cssText="position:fixed;bottom:16px;right:16px;z-index:1001;padding:8px 12px;border-radius:8px;border:1px solid #334155;background:#111827;color:#e5e7eb;cursor:pointer";
    close.onclick=()=>{root.hidden=true;close.hidden=true};
    root.innerHTML=window.PredyktorAdminConsoleMarkup||"";
    document.body.appendChild(root);document.body.appendChild(close);
    root.querySelectorAll('a[href="./"]').forEach(a=>a.addEventListener("click",e=>{e.preventDefault();close.click()}));
   }
   await loadScript(BASE+"admin.js?v="+VERSION);
   for(const f of ["post-md","admin-api","admin-cover-card","admin-newsroom","admin-addtip","admin-tiplist"])await loadScript(BASE+"src/"+f+".js?v="+VERSION);
   await loadScript(BASE+"src/admin-value-tracking.js?v="+VERSION);
   if(isAdmin){await loadScript(BASE+"src/admin-site-stats.js?v="+VERSION);await loadScript(BASE+"src/admin-users.js?v="+VERSION)}
   await loadScript(BASE+"src/admin-billing.js?v="+VERSION);
   await loadScript(BASE+"src/admin-tennis-model.js?v="+VERSION);
   await loadScript(BASE+"src/admin-system.js?v="+VERSION);
   await loadScript(BASE+"src/admin-picks.js?v="+VERSION);
   mounted={root,close};
   root.addEventListener("click",e=>{const a=e.target.closest("#desk-tips [data-admin-view],#desk-switch [data-admin-view],#view-add-tip a[data-admin-view]");if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();const h=hashOf(a.dataset.adminView);if(OwlRoute.hash===h)show(a.dataset.adminView);else OwlRoute.go(h)});
   // „Odśwież dane na stronie” to czynność techniczna: od 25.12.2026 stoi w Panel admina → System.
   const pub=document.getElementById("publish-snapshot-button"),sys=document.querySelector("#view-system .news-admin-actions");if(host&&pub&&sys){pub.className="button secondary";sys.append(pub)}
   if(host)buildSubnav();
  })();
  try{await loading}finally{loading=null}
 }
 // ---- tryb osadzony: funkcje panelu w lewym menu platformy ----
 // Menu zwarte; widoki z kilkoma funkcjami mają zakładki nad treścią.
 // Przegląd (stan systemu) nie ma pozycji w menu — liczniki kolejek są przy grupach.
 // Ranking pojawia się w Zawodnikach tylko, gdy kolejka rankingu nie jest pusta.
 // 25.12.2026, 22:03 (decyzja właściciela): Typy i Prasa to osobny panel „Redakcja” (#editorial-…), reszta zostaje w Panelu admina (#admin-…). Redakcję widzi też Redaktor (22:12).
 const GROUPS=[
  // Redakcja to jeden ekran od 31.12.2026, 21:09: newsy z lewej, typy z prawej.
  {id:"desk",area:"editorial",label:"Redakcja",views:[["news","Newsy","news-review-count"],["pick-proposals","Propozycje typów","pick-proposals-count"],["published-tips","Lista typów"],["add-tip","Dodaj typ"]]},
  {id:"site-stats",label:"Statystyki",views:[["site-stats","Statystyki"]]},
  {id:"users",label:"Użytkownicy",views:[["users","Użytkownicy"]]},
  {id:"billing",label:"Płatności",views:[["billing","Zamówienia","billing-review-count"]]},
  // Kolejki dopasowań stoją razem od 27.12.2026 (etap 10): menu ma 6 pozycji zamiast 10.
  {id:"sport-data",label:"Dane sportowe",views:[["players","Zawodnicy","players-count"],["rankings","Ranking","ranking-review-count",true],["fixtures","Nierozpoznane mecze","fixture-review-count"],["events","Duplikaty"],["results","Wyniki","result-review-count"],["csv","Archiwum","archive-review-count"]]},
  // Narzędzia od 26.12.2026 (12:05) w Panelu admina: redaktor ich nie widzi.
  {id:"tools",label:"Narzędzia",views:[["pick-engine","Silnik"],["value-tracking","Skuteczność Value"],["tennis-model","Model tenisa"]]},
  {id:"system",label:"System",views:[["system","Stan systemu"]]},
 ];
 // Dawne adresy: osobne „Wpisy” są od 25.12.2026 częścią Newsów.
 const MOVED={"news-posts":"news"};
 const DEFAULTS={admin:"site-stats",editorial:"news"};
 const areaOf=g=>g.area||"admin";
 const hashOf=view=>"#"+areaOf(groupOf(view))+"-"+view;
 const esc=v=>String(v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const num=id=>{const t=id&&document.getElementById(id)?.textContent;const n=parseInt(String(t||"").replace(/\D/g,""),10);return Number.isFinite(n)?n:0};
 const groupOf=view=>GROUPS.find(g=>g.views.some(v=>v[0]===view))||GROUPS[0];
 const visibleViews=g=>g.views.filter(v=>!v[3]||num(v[2])>0);
 function adminButtons(){return [...(mounted?.root||document).querySelectorAll("#admin-nav .nav-item[data-view]")]}
 let current=DEFAULTS.admin;
 function renderTabs(){
  let bar=document.getElementById("admin-tabs");
  if(!bar){const first=mounted?.root?.querySelector(".view");if(!first)return;bar=document.createElement("nav");bar.id="admin-tabs";bar.className="admin-tabs";bar.setAttribute("aria-label","Funkcje w grupie");first.parentElement.insertBefore(bar,first);
   bar.addEventListener("click",e=>{const a=e.target.closest("[data-admin-view]");if(!a)return;e.preventDefault();const h=hashOf(a.dataset.adminView);if(OwlRoute.hash===h)show(a.dataset.adminView);else OwlRoute.hash=h})}
  const views=visibleViews(groupOf(current));
  bar.hidden=views.length<2||areaOf(groupOf(current))==="editorial";
  bar.innerHTML=views.map(([v,l,c])=>'<a href="'+OwlRoute.toPath(hashOf(v))+'" data-admin-view="'+v+'"'+(v===current?' aria-current="page"':"")+'>'+esc(l)+(c&&num(c)?'<span class="count">'+num(c)+'</span>':"")+"</a>").join("");
 }
 // Ekrany z dwiema kolumnami. Prawa pokazuje propozycje albo listę typów; na wąskim oknie widać jedną kolumnę naraz (src/admin-editorial.css, data-desk).
 const DESK=["news","pick-proposals","published-tips"];
 function drawDesk(){
  if(!mounted)return;const root=mounted.root,desk=DESK.includes(current)?current:"";if(desk)root.dataset.desk=desk;else delete root.dataset.desk;
  const right=desk==="published-tips"?desk:"pick-proposals";
  root.querySelectorAll("#desk-tips .ed-tabs a").forEach(a=>{if(a.dataset.adminView===right)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  root.querySelectorAll("#desk-switch a").forEach(a=>{if((a.dataset.adminView==="news")===(desk==="news"))a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  for(const [v,id] of [["news","news-review-count"],["pick-proposals","pick-proposals-count"]])root.querySelectorAll('[data-admin-view="'+v+'"]>span').forEach(x=>{const t=String(num(id)||"");if(x.textContent!==t)x.textContent=t});
 }
 // Na telefonie działy i karty są w jednym przesuwanym wierszu: wybrany ustawia się na środku.
 const middle=n=>{const on=n?.querySelector("[aria-current=page],[aria-pressed=true]");if(on&&n.scrollWidth>n.clientWidth)n.scrollLeft=on.offsetLeft-(n.clientWidth-on.offsetWidth)/2};
 let centred=null;
 const middleAll=()=>{if(centred===current)return;centred=current;requestAnimationFrame(()=>document.querySelectorAll("#admin-subnav,#admin-view .admin-tabs").forEach(middle))};
 document.addEventListener("click",e=>{const n=e.target.closest?.("#ss-tabs");if(n)requestAnimationFrame(()=>middle(n))});
 function buildSubnav(){
  const nav=document.getElementById("admin-subnav");if(!nav)return;
  const draw=()=>{
   const g0=groupOf(current);
   if(areaOf(g0)==="editorial"){nav.innerHTML="";nav.style.display="none";renderTabs();drawDesk();return}nav.style.display="";delete mounted.root.dataset.desk;
   nav.setAttribute("aria-label","Panel admina");
   nav.innerHTML=GROUPS.filter(g=>areaOf(g)===areaOf(g0)).map(g=>{const total=g.views.reduce((s,v)=>s+num(v[2]),0);
    return '<a href="'+OwlRoute.toPath(hashOf(g.views[0][0]))+'" data-admin-view="'+g.views[0][0]+'"'+(g===g0?' aria-current="page"':"")+'><span class="sub-dot" aria-hidden="true"></span>'+esc(g.label)+(total?'<span class="count">'+total+"</span>":"")+"</a>"}).join("");
   renderTabs();middleAll();
  };
  // liczniki kolejek przeliczane z panelu do menu i zakładek
  let pending=false;
  new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;draw()})}).observe(document.getElementById("admin-nav")||mounted.root,{subtree:true,characterData:true,childList:true});
  redraw=draw;draw();
 }
 let redraw=null;
 async function show(view,area="admin"){
  if(!host)return open();
  try{
   await mount();
   view=MOVED[view]||view;
   const known=adminButtons().map(b=>b.dataset.view);
   // Redaktor ma tylko Redakcję; adres innej zakładki prowadzi go na początek jego panelu.
   const allowed=known.includes(view)&&view!=="overview"&&(isAdmin||areaOf(groupOf(view))==="editorial");
   const name=allowed?view:DEFAULTS[isAdmin?area:"editorial"]||DEFAULTS.admin;
   current=name;mounted.root.dataset.area=areaOf(groupOf(name));mounted.root.dataset.group=groupOf(name).id;mounted.root.dataset.own=String(!!document.querySelector("#view-"+name+".ed"));
   // Stary adres (np. #admin-news) przechodzi na adres właściwego panelu.
   if(view&&OwlRoute.hash!==hashOf(name))OwlRoute.replace(hashOf(name));
   // Dwie kolumny: po wejściu wczytują się obie, przy zmianie prawej lewa zostaje bez zmian.
   const load=v=>adminButtons().find(b=>b.dataset.view===v)?.click(),was=mounted.root.dataset.desk;
   if(DESK.includes(name)&&(!was||was===name))load(name==="news"?"pick-proposals":"news");
   load(name);
   redraw?.();
  }catch(error){host.innerHTML='<p class="placeholder">'+String(error.message||"Nie udało się otworzyć panelu administratora.").replace(/[&<>]/g,"")+"</p>"}
 }
 async function open(){
  if(host){OwlRoute.hash="admin";return}
  try{await mount();mounted.root.hidden=false;mounted.close.hidden=false}
  catch(error){alert(error.message||"Nie udało się otworzyć panelu administratora.")}
 }
 function unmount(){if(!mounted)return;if(host){host.innerHTML="";const n=document.getElementById("admin-subnav");if(n)n.innerHTML=""}else{mounted.root.remove();mounted.close?.remove()}mounted=false}
 // W platformie v3 panel otwiera się z lewego menu: techniczny przycisk zostaje ukryty (inaczej pojawiał się pod stroną).
 function sync(profile){if(button)button.hidden=!!host||profile?.role!=="admin";if(profile&&profile.role!=="admin"&&!profile.editor)unmount()}
 window.addEventListener("predyktor:profile",e=>sync(e.detail?.profile));
 window.addEventListener("predyktor:auth",e=>{if(!e.detail?.user){sync(null);unmount()}});
 if(button)button.addEventListener("click",open);
 window.PredyktorAdminConsole={open,show,isEmbedded:!!host};
 if(!host&&new URLSearchParams(location.search).get("admin")==="1")window.addEventListener("predyktor:profile",e=>{if(e.detail?.profile?.role==="admin")open()},{once:true});
})();
