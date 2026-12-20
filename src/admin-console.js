const BASE=new URL("../",(document.currentScript&&document.currentScript.src)||location.href).href;
// Panel admina OwlTips. W platformie v3 (element #admin-view) panel działa jak zwykła zakładka:
// ta sama sesja i wylogowanie co platforma, kolorystyka platformy (jasny/ciemny), a funkcje panelu
// pojawiają się w lewym menu (#admin-subnav). Na stronach bez #admin-view zostaje dawny tryb
// pełnoekranowy. Uprawnienia sprawdza User API przy każdym /admin/*; ten plik nie zawiera danych.
(()=>{
 const VERSION="20261220-03";
 const host=document.getElementById("admin-view");
 let mounted=false,loading=null;
 const button=document.getElementById("admin-console-button");
 function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error("Nie udało się wczytać: "+src));document.body.appendChild(s)})}
 function loadStyle(href){if(document.querySelector('link[data-admin-console]'))return;const l=document.createElement("link");l.rel="stylesheet";l.href=href;l.dataset.adminConsole="1";document.head.appendChild(l)}
 async function mount(){
  if(mounted)return;
  if(loading)return loading;
  loading=(async()=>{
   const session=await window.PredyktorAuth?.getSession?.();
   const profile=await window.PredyktorAuth?.getProfile?.();
   if(!session||profile?.role!=="admin")throw new Error("Panel administratora jest dostępny tylko dla administratorów.");
   loadStyle(BASE+(host?"src/admin-embed.css":"admin.css")+"?v="+VERSION);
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
   // Wykresy monitoringu są opcjonalne: brak biblioteki z CDN nie blokuje reszty panelu.
   await loadScript("https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js").catch(()=>{});
   await loadScript(BASE+"admin.js?v="+VERSION);
   await loadScript(BASE+"admin-tips.js?v="+VERSION);
   await loadScript(BASE+"src/admin-news.js?v="+VERSION);
   await loadScript(BASE+"src/admin-picks.js?v="+VERSION);
   mounted={root,close};
   if(host)buildSubnav();
  })();
  try{await loading}finally{loading=null}
 }
 // ---- tryb osadzony: funkcje panelu w lewym menu platformy ----
 function adminButtons(){return [...(mounted?.root||document).querySelectorAll("#admin-nav .nav-item[data-view]")]}
 function buildSubnav(){
  const nav=document.getElementById("admin-subnav");if(!nav)return;
  nav.innerHTML=adminButtons().map(b=>{
   const label=[...b.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim();
   const count=b.querySelector("i");
   return '<a href="#admin-'+b.dataset.view+'" data-admin-view="'+b.dataset.view+'"><span class="sub-dot" aria-hidden="true"></span>'+label.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))+(count?'<span class="count" data-count-for="'+(count.id||"")+'">'+(count.textContent||"")+'</span>':"")+"</a>";
  }).join("");
  // liczniki kolejek przepisywane z panelu do menu
  const sync=()=>nav.querySelectorAll("[data-count-for]").forEach(c=>{const src=document.getElementById(c.dataset.countFor);if(src)c.textContent=src.textContent});
  new MutationObserver(sync).observe(mounted.root,{subtree:true,characterData:true,childList:true});
  sync();
 }
 async function show(view){
  if(!host)return open();
  try{
   await mount();
   const name=view||document.querySelector("#admin-nav .nav-item.active")?.dataset.view||"overview";
   const btn=adminButtons().find(b=>b.dataset.view===name)||adminButtons()[0];
   btn?.click();
   document.querySelectorAll("#admin-subnav [data-admin-view]").forEach(a=>{if(a.dataset.adminView===btn?.dataset.view)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  }catch(error){host.innerHTML='<p class="placeholder">'+String(error.message||"Nie udało się otworzyć panelu administratora.").replace(/[&<>]/g,"")+"</p>"}
 }
 async function open(){
  if(host){location.hash="admin";return}
  try{await mount();mounted.root.hidden=false;mounted.close.hidden=false}
  catch(error){alert(error.message||"Nie udało się otworzyć panelu administratora.")}
 }
 function unmount(){if(!mounted)return;if(host){host.innerHTML="";const n=document.getElementById("admin-subnav");if(n)n.innerHTML=""}else{mounted.root.remove();mounted.close?.remove()}mounted=false}
 // W platformie v3 panel otwiera się z lewego menu: techniczny przycisk zostaje ukryty (inaczej pojawiał się pod stroną).
 function sync(profile){if(button)button.hidden=!!host||profile?.role!=="admin";if(profile&&profile.role!=="admin")unmount()}
 window.addEventListener("predyktor:profile",e=>sync(e.detail?.profile));
 window.addEventListener("predyktor:auth",e=>{if(!e.detail?.user){sync(null);unmount()}});
 if(button)button.addEventListener("click",open);
 window.PredyktorAdminConsole={open,show,isEmbedded:!!host};
 if(!host&&new URLSearchParams(location.search).get("admin")==="1")window.addEventListener("predyktor:profile",e=>{if(e.detail?.profile?.role==="admin")open()},{once:true});
})();
