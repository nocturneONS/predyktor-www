const BASE=new URL("../",(document.currentScript&&document.currentScript.src)||location.href).href;
// PREDYKTOR admin console inside the platform (replaces the public admin.html).
// The console is mounted only for a signed-in profile with role "admin". Every
// /admin/* request is authorized server-side by the User API; this loader only
// avoids exposing an admin page or login form to everyone else.
(()=>{
 const VERSION="20261220-01";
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
   loadStyle(BASE+"admin.css?v="+VERSION);
   await loadScript(BASE+"src/admin-console-markup.js?v="+VERSION);
   const root=document.createElement("div");root.id="admin-console-root";root.setAttribute("role","dialog");root.setAttribute("aria-label","Panel administratora");
   root.style.cssText="position:fixed;inset:0;z-index:1000;overflow:auto;background:#0b1220";
   const close=document.createElement("button");close.type="button";close.textContent="Zamknij panel admina";
   close.style.cssText="position:fixed;bottom:16px;right:16px;z-index:1001;padding:8px 12px;border-radius:8px;border:1px solid #334155;background:#111827;color:#e5e7eb;cursor:pointer";
   close.onclick=()=>{root.hidden=true;close.hidden=true};
   root.innerHTML=window.PredyktorAdminConsoleMarkup||"";
   document.body.appendChild(root);document.body.appendChild(close);
   root.querySelectorAll('a[href="./"]').forEach(a=>a.addEventListener("click",e=>{e.preventDefault();close.click()}));
   await loadScript("https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js");
   await loadScript(BASE+"admin.js?v="+VERSION);
   await loadScript(BASE+"admin-tips.js?v="+VERSION);
   await loadScript(BASE+"src/admin-news.js?v="+VERSION);
   await loadScript(BASE+"src/admin-picks.js?v="+VERSION);
   mounted={root,close};
  })();
  try{await loading}finally{loading=null}
 }
 async function open(){
  try{await mount();mounted.root.hidden=false;mounted.close.hidden=false}
  catch(error){alert(error.message||"Nie udało się otworzyć panelu administratora.")}
 }
 function sync(profile){if(button)button.hidden=profile?.role!=="admin"}
 window.addEventListener("predyktor:profile",e=>sync(e.detail?.profile));
 window.addEventListener("predyktor:auth",e=>{if(!e.detail?.user){sync(null);if(mounted){mounted.root.remove();mounted.close.remove();mounted=false}}});
 if(button)button.addEventListener("click",open);
 window.PredyktorAdminConsole={open};
 if(new URLSearchParams(location.search).get("admin")==="1")window.addEventListener("predyktor:profile",e=>{if(e.detail?.profile?.role==="admin")open()},{once:true});
})();
