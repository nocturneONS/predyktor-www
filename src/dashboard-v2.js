"use strict";
(()=> {
 const PROFILE="https://predyktor-user-api.psz3ola4.workers.dev";
 const $=s=>document.querySelector(s), state={user:null,session:null,items:[],type:"all",busy:false};
 const labels={standard:"Typy",value:"Value typy",strategic_value:"Value strategiczne",dropping_odds:"Dropping Odds"};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fmtDate=v=>{if(!v)return"Termin nieznany";const d=new Date(v);return Number.isNaN(d.getTime())?"Termin nieznany":new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(d)};
 const fmtOdd=v=>{const n=Number(v);return Number.isFinite(n)&&n>1?n.toFixed(2):"—"};
 function headers(){return state.session?{authorization:"Bearer "+state.session.access_token,accept:"application/json"}:{accept:"application/json"}}
 async function request(path,options={}){const r=await fetch(PROFILE+path,{...options,headers:{...headers(),...(options.headers||{})},cache:"no-store"});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data?.error?.message||data?.message||"Nie udało się pobrać danych");return data}
 function status(message,error=false){const el=$("#feed-status");if(el){el.textContent=message;el.dataset.error=error?"true":"false";el.hidden=!message}}
 function card(t){
  const snap=t.publication_snapshot&&typeof t.publication_snapshot==="object"?t.publication_snapshot:{};
  const stats=snap.statistics&&typeof snap.statistics==="object"?snap.statistics:null;
  const movement=snap.odds_movement||snap.movement||null;
  const h2h=snap.h2h||snap.head_to_head||null;
  const a=t.player_a||"Zawodnik A",b=t.player_b||"Zawodnik B";
  const pick=snap.selection_label||snap.pick_label||t.selection_key||"Wybór";
  const odds=snap.odds||snap.publication_odds||{};
  const statHtml=stats?'<section class="tip-extra"><h3>STATYSTYKI</h3><div class="stat-grid">'+Object.entries(stats).slice(0,8).map(([k,v])=>'<div><small>'+esc(k.replace(/_/g," "))+'</small><b>'+esc(typeof v==="object"?JSON.stringify(v):v)+'</b></div>').join("")+'</div></section>':'';
  const h2hHtml=h2h?'<section class="tip-extra"><h3>HEAD TO HEAD</h3><p>'+esc(typeof h2h==="string"?h2h:JSON.stringify(h2h))+'</p></section>':'';
  const movementHtml=movement?'<section class="tip-extra"><h3>RUCH KURSU</h3><p>'+esc(typeof movement==="string"?movement:JSON.stringify(movement))+'</p></section>':'';
  return '<article class="tip-card" data-tip="'+esc(t.id)+'"><div class="tip-card-top"><span class="tip-category">'+esc(labels[t.tip_type]||t.tip_type)+'</span><span class="tip-date">'+esc(fmtDate(t.scheduled_at||t.published_at))+'</span></div><div class="tip-match"><div><small>'+esc(t.tournament_name||t.competition_label||"TENIS")+' · '+esc(t.surface||"")+'</small><h2>'+esc(a)+' <span>vs</span> '+esc(b)+'</h2></div><div class="tip-pick"><small>WYTYPOWANO</small><b>'+esc(pick)+'</b></div></div><div class="tip-meta"><span>KURS A <b>'+fmtOdd(odds.a||odds.odds_a||snap.odds_a)+'</b></span><span>KURS B <b>'+fmtOdd(odds.b||odds.odds_b||snap.odds_b)+'</b></span><span>RYNEK <b>'+esc(t.market_key)+'</b></span></div>'+h2hHtml+movementHtml+statHtml+'<footer class="tip-actions"><span class="tip-status">'+(t.status==="settled"?"ROZLICZONY":"OPUBLIKOWANY")+'</span><button class="like-button '+(t.liked_by_me?"liked":"")+'" type="button" data-like="'+esc(t.id)+'" aria-pressed="'+(!!t.liked_by_me)+'">♥ <span>'+Number(t.like_count||0)+'</span></button></footer></article>';
 }
 function render(){
  const list=$("#tip-list");if(!list)return;
  const filtered=state.type==="all"?state.items:state.items.filter(t=>t.tip_type===state.type);
  list.innerHTML=filtered.length?filtered.map(card).join(""):'<div class="empty-state">Brak opublikowanych typów w tej kategorii.</div>';
  $("#feed-count").textContent=String(filtered.length);\n  const railCount=$("#rail-tip-count");if(railCount)railCount.textContent=String(filtered.length);
  $("#feed-title").textContent=state.type==="all"?"Najnowsze typy":labels[state.type];
  $("#feed-subtitle").textContent=state.user?"Opublikowane typy dostępne na Twoim koncie":"Zaloguj się, aby zobaczyć typy i uprawnienia konta.";
  document.querySelectorAll("[data-tip-filter]").forEach(b=>b.classList.toggle("active",b.dataset.tipFilter===state.type));
 }
 async function load(){
  if(!state.session){state.items=[];render();status("Zaloguj się, aby wyświetlić opublikowane typy.");return}
  status("Ładowanie opublikowanych typów…");
  try{const data=await request("/tips?limit=100"+(state.type!=="all"?"&type="+encodeURIComponent(state.type):""));state.items=Array.isArray(data.tips)?data.tips:[];const ent=data.entitlements||{};$("#plan-label").textContent=String(ent.plan||"free").toUpperCase();const planName=String(ent.plan||"free").toUpperCase();const railPlan=$("#rail-plan");if(railPlan)railPlan.textContent=planName;const railDesc=$("#rail-plan-description");if(railDesc)railDesc.textContent=planName==="PREMIUM"?"Aktywny dostęp Premium — pełny zakres opublikowanych typów.":"Konto bez aktywnego planu Premium.";$("#stats-access").textContent=ent.statistics?"STATYSTYKI PREMIUM AKTYWNE":"STATYSTYKI PREMIUM";const railStats=$("#rail-stat-access");if(railStats)railStats.textContent=ent.statistics?"Pełny dostęp":"Premium";render();status(state.items.length?"":"Nie ma obecnie opublikowanych typów.");}
  catch(e){status(e.message,true)}
 }
 async function react(button){
  if(!state.session){status("Zaloguj się, aby polubić typ.",true);return}
  const id=button.dataset.like,tip=state.items.find(x=>x.id===id);if(!tip)return;
  button.disabled=true;
  try{const liked=!!tip.liked_by_me;await request("/tips/"+encodeURIComponent(id)+"/reaction",{method:liked?"DELETE":"POST"});tip.liked_by_me=!liked;tip.like_count=Math.max(0,Number(tip.like_count||0)+(liked?-1:1));render();}
  catch(e){status(e.message,true)}finally{button.disabled=false}
 }
 document.querySelectorAll("[data-tip-filter]").forEach(b=>b.addEventListener("click",()=>{state.type=b.dataset.tipFilter;load()}));
 $("#tip-list")?.addEventListener("click",e=>{const b=e.target.closest("[data-like]");if(b)react(b)});
 $("#refresh-tips")?.addEventListener("click",load);
 window.addEventListener("predyktor:auth",async e=>{state.user=e.detail?.user||null;try{state.session=await window.PredyktorAuth?.getSession?.()||null}catch{state.session=null}$("#account-label").textContent=state.user?"Moje konto":"Konto";load()});
 window.PredyktorAuth?.getSession?.().then(session=>{state.session=session;state.user=session?.user||null;load()}).catch(()=>load());
})();