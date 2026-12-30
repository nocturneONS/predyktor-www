const BASE=new URL("../",(document.currentScript&&document.currentScript.src)||location.href).href;
// Panel admina Owltips. W platformie v3 (element #admin-view) panel działa jak zwykła zakładka:
// ta sama sesja i wylogowanie co platforma, kolorystyka platformy (jasny/ciemny), a funkcje panelu
// pojawiają się w lewym menu (#admin-subnav). Na stronach bez #admin-view zostaje dawny tryb
// pełnoekranowy. Uprawnienia sprawdza User API przy każdym /admin/*; ten plik nie zawiera danych.
(()=>{
 const VERSION="d8b0b9a9e4";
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
   for(const f of ["post-md","admin-api","admin-cover-card","admin-newsroom","admin-social","admin-addtip","admin-tiplist"])await loadScript(BASE+"src/"+f+".js?v="+VERSION);
   await loadScript(BASE+"src/admin-value-tracking.js?v="+VERSION);
   if(isAdmin){await loadScript(BASE+"src/admin-site-stats.js?v="+VERSION);await loadScript(BASE+"src/admin-users.js?v="+VERSION)}
   await loadScript(BASE+"src/admin-billing.js?v="+VERSION);
   await loadScript(BASE+"src/admin-tennis-model.js?v="+VERSION);
   await loadScript(BASE+"src/admin-system.js?v="+VERSION);
   await loadScript(BASE+"src/admin-picks.js?v="+VERSION);
   mounted={root,close};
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
 // 25.12.2026, 22:03 (decyzja właściciela): Typy, Prasa i Social media to osobny panel „Redakcja” (#editorial-…), reszta zostaje w Panelu admina (#admin-…). Redakcję widzi też Redaktor (22:12).
 const GROUPS=[
  {id:"news",area:"editorial",label:"Newsy",views:[["news","Newsy","news-review-count"]]},
  {id:"social",area:"editorial",label:"Social media",views:[["social","Social media","social-count"]]},
  {id:"tips",area:"editorial",label:"Typy",views:[["pick-proposals","Propozycje","pick-proposals-count"],["add-tip","Dodaj typ"],["published-tips","Lista typów"]]},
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
  bar.hidden=views.length<2;
  bar.innerHTML=views.map(([v,l,c])=>'<a href="'+OwlRoute.toPath(hashOf(v))+'" data-admin-view="'+v+'"'+(v===current?' aria-current="page"':"")+'>'+esc(l)+(c&&num(c)?'<span class="count">'+num(c)+'</span>':"")+"</a>").join("");
 }
 // Redakcja (26.12.2026): trzy duże ikony na środku zamiast zakładek. Nazwa jest w dymku i dla czytników ekranu.
 const ED_ICONS={news:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.5 3.5h13A2.5 2.5 0 0 1 21 6v12a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18V6a2.5 2.5 0 0 1 2.5-2.5zM8 7.8a1.2 1.2 0 0 0 0 2.4h8a1.2 1.2 0 0 0 0-2.4zM8 13.8a1.2 1.2 0 0 0 0 2.4h4.5a1.2 1.2 0 0 0 0-2.4z"/></svg>',social:'<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M200,72H160.2c-2.91-.17-53.62-3.74-101.91-44.24A16,16,0,0,0,32,40V200a16,16,0,0,0,26.29,12.25c37.77-31.68,77-40.76,93.71-43.3v31.72A16,16,0,0,0,159.12,214l11,7.33A16,16,0,0,0,194.5,212l11.77-44.36A48,48,0,0,0,200,72ZM179,207.89l0,.11-11-7.33V168h21.6ZM200,152H168V88h32a32,32,0,1,1,0,64Z"/></svg>',tips:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.500 2h13A1.500 1.500 0 0 1 20 3.500V21.300a.7.7 0 0 1-1.120.560L16.700 20.200l-2.300 1.700a.7.7 0 0 1-.830 0L12 20.700l-1.570 1.200a.7.7 0 0 1-.830 0L7.300 20.200l-2.180 1.660A.7.7 0 0 1 4 21.300V3.500A1.500 1.500 0 0 1 5.500 2zM12 5.600l1.700 3.450 3.800.55-2.750 2.680.65 3.790L12 14.280l-3.400 1.790.65-3.790L6.500 9.600l3.800-.55z"/></svg>'};
 // Na telefonie działy i karty są w jednym przesuwanym wierszu: wybrany ustawia się na środku.
 const middle=n=>{const on=n?.querySelector("[aria-current=page],[aria-pressed=true]");if(on&&n.scrollWidth>n.clientWidth)n.scrollLeft=on.offsetLeft-(n.clientWidth-on.offsetWidth)/2};
 let centred=null;
 const middleAll=()=>{if(centred===current)return;centred=current;requestAnimationFrame(()=>document.querySelectorAll("#admin-subnav,#admin-view .admin-tabs").forEach(middle))};
 document.addEventListener("click",e=>{const n=e.target.closest?.("#ss-tabs");if(n)requestAnimationFrame(()=>middle(n))});
 function buildSubnav(){
  const nav=document.getElementById("admin-subnav");if(!nav)return;
  const draw=()=>{
   const g0=groupOf(current);
   const ed=areaOf(g0)==="editorial";nav.classList.toggle("ed-icons",ed);
   nav.setAttribute("aria-label",areaOf(g0)==="editorial"?"Redakcja":"Panel admina");
   nav.innerHTML=GROUPS.filter(g=>areaOf(g)===areaOf(g0)).map(g=>{const total=g.views.reduce((s,v)=>s+num(v[2]),0);
    if(ed)return '<a href="'+OwlRoute.toPath(hashOf(g.views[0][0]))+'" data-admin-view="'+g.views[0][0]+'" title="'+esc(g.label)+'" aria-label="'+esc(g.label)+(total?", do sprawdzenia: "+total:"")+'"'+(g===g0?' aria-current="page"':"")+">"+ED_ICONS[g.id]+(total?'<span class="count" aria-hidden="true">'+(total>99?"99+":total)+"</span>":"")+"</a>";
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
   adminButtons().find(b=>b.dataset.view===name)?.click();
   const nav=document.getElementById("admin-subnav");if(nav&&!nav.children.length)buildSubnav();else redraw?.();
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
