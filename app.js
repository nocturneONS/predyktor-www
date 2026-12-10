"use strict";
// Frontend-only theme preference; no backend dependency.
(function(){const key="predyktor-theme";const root=document.documentElement;const saved=localStorage.getItem(key);const initial=saved==="light"?"light":"dark";root.dataset.theme=initial;const button=document.getElementById("theme-toggle");const paint=theme=>{root.dataset.theme=theme;localStorage.setItem(key,theme);if(button){button.setAttribute("aria-label",theme==="dark"?"Przełącz na jasny motyw":"Przełącz na ciemny motyw");button.setAttribute("aria-pressed",String(theme==="dark"));}};if(button){paint(initial);button.addEventListener("click",()=>paint(root.dataset.theme==="dark"?"light":"dark"));}})();

const SESSION_STATE_KEY="predyktor-session-state-v1";
function readSessionState(){
 try{
  const raw=sessionStorage.getItem(SESSION_STATE_KEY);
  if(!raw)return {};
  const value=JSON.parse(raw);
  if(!value||typeof value!=="object")return {};
  return {
   sport:["FOOTBALL","TENNIS","BASKETBALL","HOCKEY","VOLLEYBALL","SNOOKER","CS2"].includes(value.sport)?value.sport:"TENNIS",
   view:["upcoming","typy"].includes(value.view)?value.view:"upcoming",
   betfanTour:["ALL","ATP","WTA","CHALLENGER"].includes(value.betfanTour)?value.betfanTour:"ALL",
   matchDay:["YESTERDAY","TODAY","TOMORROW"].includes(value.matchDay)?value.matchDay:"TODAY",
   betfanSegment:value.version===3&&["ALL","VALUE","SPADKI"].includes(value.betfanSegment)?value.betfanSegment:"ALL"
  };
 }catch{return {}}
}
const restoredSessionState=readSessionState();
function persistSessionState(){
 try{
  sessionStorage.setItem(SESSION_STATE_KEY,JSON.stringify({
   version:3,
   sport:S.sport,
   view:S.view||"upcoming",
   betfanTour:S.betfanTour,
   matchDay:S.matchDay,
   betfanSegment:S.betfanSegment
  }));
 }catch(error){console.warn("[PREDYKTOR] Nie udało się zapisać stanu sesji:",error)}
}
const S={openMatchMarket:{},betfanUpcoming:[],databaseUpcoming:[],efortunaUpcoming:[],lvbetUpcoming:[],superbetUpcoming:[],stsUpcoming:[],betclicUpcoming:[],favorites:new Set(JSON.parse(localStorage.getItem("predyktor-favorite-players")||"[]")),favoriteMatches:new Set(JSON.parse(localStorage.getItem("predyktor-favorite-matches")||"[]")),favoriteOnly:false,betfanTour:restoredSessionState.betfanTour||"ALL",matchDay:restoredSessionState.matchDay||"TODAY",betfanSegment:restoredSessionState.betfanSegment||"ALL",sport:restoredSessionState.sport||"TENNIS",view:restoredSessionState.view||"upcoming",betfanQuery:"",predictions:[],settled:[],stats:null,unsettled:null,strategy:null,tour:"ALL",date:"TODAY",analyticsTour:"overall",q:"",valueOnly:false,edgePlayer:"hades",predictionSort:null,openMatchId:null,openMatchTab:"h2h",coupon:JSON.parse(localStorage.getItem("predyktor-coupon-v1")||"[]"),couponStake:10};
const $=id=>document.getElementById(id);
const n=v=>v==null||v===""?null:Number(v);
const pct=v=>v==null||!Number.isFinite(Number(v))?"—":(Number(v)*100).toFixed(1)+"%";
const count=v=>Number(v||0).toLocaleString("pl-PL");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dt=v=>{if(!v)return"—";const d=new Date(v);return Number.isNaN(d.getTime())?esc(v):new Intl.DateTimeFormat("pl-PL",{dateStyle:"medium",timeStyle:"short"}).format(d)};
const day=v=>{if(!v)return"—";const d=new Date(String(v).slice(0,10)+"T12:00:00Z");return Number.isNaN(d.getTime())?esc(v):new Intl.DateTimeFormat("pl-PL",{dateStyle:"medium"}).format(d)};
const reasons={awaiting_result:"Oczekiwanie na wynik",nonstandard_or_incomplete_result:"Wynik niepełny / walkower / krecz",player_pair_not_found:"Nie znaleziono pary",date_mismatch:"Niezgodna data",ambiguous_match:"Niejednoznaczne dopasowanie",score_missing:"Brak wyniku",score_unparseable:"Nieczytelny wynik",winner_identity_mismatch:"Niezgodność zwycięzcy",archive_not_available:"Brak archiwum"};
const relations={both_correct:"Obaj trafili",model_only_correct:"Tylko model",market_only_correct:"Tylko rynek",both_wrong:"Obaj nietrafieni"};
async function json(file,fallback){try{const r=await fetch("data/"+file+"?v="+Date.now(),{cache:"no-store"});if(!r.ok)return fallback;return await r.json()}catch{return fallback}}
const ODDS_API_URL="https://predyktor-public-api.psz3ola4.workers.dev/odds";
async function fetchJsonWithTimeout(url,timeoutMs=12000){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const response=await fetch(url,{cache:"no-store",signal:controller.signal});
  if(!response.ok)throw new Error("HTTP "+response.status+" for "+url);
  return await response.json();
 }finally{clearTimeout(timeout)}
}
async function load(){
 const loadingStarted=Date.now();
 const list=$("betfan-upcoming-list");
 const valueList=$("betfan-value-list");
 const favouriteList=$("betfan-favorites-list");
 const typeGrid=$("types-grid");

 if(list&&S.databaseUpcoming.length===0)list.innerHTML='<div class="empty">Ładowanie meczów tenisowych z NeonDB…</div>';
 if(valueList&&S.databaseUpcoming.length===0)valueList.innerHTML='<div class="empty">Ładowanie meczów tenisowych…</div>';
 if(typeGrid&&S.predictions.length===0)typeGrid.innerHTML='<div class="empty">Ładowanie typów…</div>';

 // Static views never depend on the odds Worker or the Neon catalogue.
 const [p,s,u,h,strategy]=await Promise.all([
  json("predictions.json",{predictions:[]}),
  json("stats.json",null),
  json("unsettled.json",{count:0,by_reason:{},predictions:[]}),
  json("settled.json",{count:0,matches:[]}),
  json("strategies.json",{effective_from:"2026-11-30T23:00:00Z",unlimited_stakes:true,allocations:{},stats:{},bets:[]})
 ]);
 S.predictions=Array.isArray(p.predictions)?p.predictions:[];
 S.stats=s;S.unsettled=u;S.settled=Array.isArray(h.matches)?h.matches:[];S.strategy=strategy;
 window.__predyktorSettled=S.settled;window.__predyktorStrategy=S.strategy;
 window.__predyktorUpcomingAllocations=S.strategy&&S.strategy.allocations||{};
 const footerUpdated=$("footer-updated");
 if(footerUpdated)footerUpdated.textContent=(s&&s.generated_at||p.generated_at)?"Aktualizacja: "+dt(s&&s.generated_at||p.generated_at):"Aktualizacja: —";
 render();

 // The catalogue is the source of truth for the match list. Bookmaker quotes
 // are optional enrichment and must never prevent catalogue events from rendering.
 const cataloguePromise=fetchJsonWithTimeout(
  "https://predyktor-public-api.psz3ola4.workers.dev/odds/catalogue?v="+Date.now(),15000
 ).catch(error=>{
  console.error("[PREDYKTOR] Neon catalogue request failed:",error);
  return null;
 });
 const quotesPromise=fetchJsonWithTimeout(
  "https://predyktor-public-api.psz3ola4.workers.dev/odds?v="+Date.now(),12000
 ).catch(error=>{
  console.warn("[PREDYKTOR] Optional bookmaker quotes unavailable:",error);
  return null;
 });

 try{
  const [bf,ef,lv,catalogue]=await Promise.all([
   json("betfan-upcoming.json",{events:[]}),
   json("efortuna-upcoming.json",{events:[]}),
   json("lvbet-upcoming.json",{events:[]}),
   cataloguePromise
  ]);

  const catalogueEvents=Array.isArray(catalogue?.events)?catalogue.events:[];
  if(!catalogueEvents.length){
   throw new Error(catalogue?.error||"Neon catalogue returned zero events");
  }

  // Render the catalogue immediately; a slow /odds route cannot block it.
  S.databaseUpcoming=catalogueEvents.map(event=>({
   ...event,
   canonical_event_id:event.event_id,
   participants:Array.isArray(event.participants)&&event.participants.length
    ?event.participants:[event.home_player,event.away_player].filter(Boolean),
   bookmakers:{...(event.bookmakers||{})},
   source:"neondb"
  }));
  S.betfanUpcoming=(Array.isArray(bf.events)?bf.events:[]).filter(event=>Boolean(classifyTennisTour(event)));
  S.efortunaUpcoming=Array.isArray(ef.events)?ef.events:[];
  S.lvbetUpcoming=Array.isArray(lv.events)?lv.events:[];

  renderBetfanUpcoming();
  renderBetfanUpcoming("betfan-value-list");
  renderBetfanUpcoming("betfan-favorites-list",true);
  renderCoupon();
  const favoriteCount=$("betfan-favorites-count");
  if(favoriteCount)favoriteCount.textContent=S.favorites.size+" zawodników";

  // Quotes only enrich existing catalogue events. Failure is non-fatal.
  quotesPromise.then(live=>{
   if(!live||!Array.isArray(live.events)||!live.events.length)return;
   const byId=new Map(live.events.map(event=>[String(event.event_id),event]));
   S.databaseUpcoming=S.databaseUpcoming.map(event=>{
    const quote=byId.get(String(event.event_id));
    if(!quote)return event;
    const providers=new Set([...Object.keys(event.bookmakers||{}),...Object.keys(quote.bookmakers||{})]);
    const bookmakers=Object.fromEntries([...providers].map(provider=>[provider,{
     ...(event.bookmakers?.[provider]||{}),
     ...(quote.bookmakers?.[provider]||{}),
     markets:event.bookmakers?.[provider]?.markets||[]
    }]));
    return {...event,bookmakers};
   });
   renderBetfanUpcoming();
   renderBetfanUpcoming("betfan-value-list");
   renderBetfanUpcoming("betfan-favorites-list",true);
  });
 }catch(error){
  console.error("[PREDYKTOR] Required Neon catalogue failed:",error);
  const message="Nie udało się pobrać katalogu meczów z NeonDB. Sprawdź połączenie API lub spróbuj ponownie.";
  for(const target of [list,valueList,favouriteList]){
   if(target)target.innerHTML='<div class="empty">'+esc(message)+' <button type="button" class="inline-retry" data-retry-matches>Spróbuj ponownie</button></div>';
  }
  document.querySelectorAll("[data-retry-matches]").forEach(button=>button.addEventListener("click",load,{once:true}));
 }
 render();
 if(Date.now()-loadingStarted>20000)console.warn("[PREDYKTOR] Load completed after",Date.now()-loadingStarted,"ms");
}

function playerWatchKey(player){return "player:"+String(player??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim()}
function eventPlayerNames(event){const source=Array.isArray(event.participants)&&event.participants.length?event.participants:[event.team1||event.player_a,event.team2||event.player_b];return source.map(player=>String(player??"").trim()).filter(Boolean).slice(0,2)}
function eyeIcon(open){return open?'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>':'<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/></svg>'}
function eventId(event){const name=event.event_name||event.name||"Wydarzenie";return String(event.event_id??event.eventId??event.id??[name,event.event_start||event.start_at||""].join("|"))}
function playerFavoriteButton(player){const key=playerWatchKey(player),active=S.favorites.has(key);return '<button class="betfan-player-favorite-toggle'+(active?" is-favorite":"")+'" type="button" data-player-favorite-id="'+esc(key)+'" aria-pressed="'+String(active)+'" aria-label="'+(active?"Usuń z ulubionych":"Dodaj do ulubionych")+' zawodnika '+esc(player)+'" title="'+(active?"Usuń z ulubionych":"Dodaj do ulubionych")+' zawodnika '+esc(player)+'">'+(active?"★":"☆")+'</button>'}

function upcomingPlayerKey(value){return String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim()}
function upcomingMatchWinner(match){
 if(match.winner_name)return String(match.winner_name);
 if(match.winner_side==="A")return String(match.player_a||"");
 if(match.winner_side==="B")return String(match.player_b||"");
 return "";
}
function upcomingMatchStamp(match){
 const raw=match.match_date||match.kickoff_utc||match.settled_at;
 if(!raw)return "—";
 const date=new Date(raw);
 return Number.isNaN(date.getTime())?"—":new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"2-digit",month:"short",year:"numeric"}).format(date);
}
function upcomingMatchScore(match){
 return match.score_raw||((match.set_score_a!=null&&match.set_score_b!=null)?String(match.set_score_a)+":"+String(match.set_score_b):"—");
}
function renderUpcomingDetailTab(event,tab){
 const players=eventPlayerNames(event),a=players[0]||"Zawodnik 1",b=players[1]||"Zawodnik 2";
 const keyA=upcomingPlayerKey(a),keyB=upcomingPlayerKey(b);
 const dateSort=(x,y)=>new Date(y.match_date||y.kickoff_utc||y.settled_at||0)-new Date(x.match_date||x.kickoff_utc||x.settled_at||0);
 if(tab==="h2h"){
  const matches=S.settled.filter(match=>{
   const x=upcomingPlayerKey(match.player_a),y=upcomingPlayerKey(match.player_b);
   return (x===keyA&&y===keyB)||(x===keyB&&y===keyA);
  }).sort(dateSort);
  if(!matches.length)return '<div class="betfan-details-empty">Brak bezpośrednich spotkań w aktualnej historii PREDYKTOR.</div>';
  const winsA=matches.filter(match=>upcomingPlayerKey(upcomingMatchWinner(match))===keyA).length;
  const winsB=matches.filter(match=>upcomingPlayerKey(upcomingMatchWinner(match))===keyB).length;
  return '<div class="betfan-details-summary"><div><span>'+esc(a)+'</span><b>'+winsA+'</b></div><div class="betfan-details-h2h-total"><span>Spotkania</span><b>'+matches.length+'</b></div><div><span>'+esc(b)+'</span><b>'+winsB+'</b></div></div><div class="betfan-details-match-list">'+matches.map(match=>'<div class="betfan-details-match"><time>'+upcomingMatchStamp(match)+'</time><span>'+esc(match.tourney_name||match.league||match.tour||"Mecz")+'</span><b>'+esc(upcomingMatchWinner(match)||"Brak zwycięzcy")+'</b><strong>'+esc(upcomingMatchScore(match))+'</strong></div>').join("")+'</div><p class="betfan-details-note">Dane obejmują wyłącznie mecze zapisane w historii PREDYKTOR, nie pełne archiwum kariery.</p>';
 }
 if(tab==="form"){
  return '<div class="betfan-details-form-grid">'+[a,b].map(player=>{
   const key=upcomingPlayerKey(player);
   const matches=S.settled.filter(match=>upcomingPlayerKey(match.player_a)===key||upcomingPlayerKey(match.player_b)===key).sort(dateSort).slice(0,5);
   const wins=matches.filter(match=>upcomingPlayerKey(upcomingMatchWinner(match))===key).length;
   const losses=matches.filter(match=>upcomingMatchWinner(match)&&upcomingPlayerKey(upcomingMatchWinner(match))!==key).length;
   return '<section class="betfan-details-form-player"><div class="betfan-details-form-heading"><b>'+esc(player)+'</b><span>'+wins+'W – '+losses+'L</span></div>'+(matches.length?'<div class="betfan-details-form-results">'+matches.map(match=>{
    const winner=upcomingPlayerKey(upcomingMatchWinner(match)),won=winner===key,lost=!!winner&&winner!==key;
    return '<div class="betfan-details-form-result"><span class="betfan-form-badge '+(won?"won":lost?"lost":"unknown")+'">'+(won?"W":lost?"L":"—")+'</span><span>'+esc(upcomingMatchStamp(match))+'</span><b>'+esc(upcomingMatchScore(match))+'</b><small>'+esc(match.tourney_name||match.league||match.tour||"")+'</small></div>';
   }).join("")+'</div>':'<div class="betfan-details-empty">Brak zapisanych ostatnich meczów tego zawodnika.</div>')+'</section>';
  }).join("")+'</div><p class="betfan-details-note">Forma na podstawie maksymalnie 5 ostatnich rozliczonych spotkań dostępnych w historii PREDYKTOR.</p>';
 }
 if(tab==="odds"){
  const markets=(Array.isArray(event.markets)?event.markets:[]).map(market=>({name:market.game_name||market.name||"Rynek",outcomes:(Array.isArray(market.outcomes)?market.outcomes:[]).filter(outcome=>Number.isFinite(Number(outcome.odds))&&Number(outcome.odds)>1)})).filter(market=>market.outcomes.length);
  if(!markets.length)return '<div class="betfan-details-empty">Dodatkowe kursy nie są jeszcze dostępne dla tego spotkania.</div>';
  return '<div class="betfan-details-markets">'+markets.map(market=>'<section class="betfan-details-market"><b>'+esc(market.name)+'</b><div>'+market.outcomes.map(outcome=>'<span class="betfan-details-outcome"><span>'+esc(outcome.name||"—")+'</span><strong>'+Number(outcome.odds).toFixed(2)+'</strong></span>').join("")+'</div></section>').join("")+'</div>';
 }
 return "";
}
function tennisPlayerMatchKeys(value){
 const normalized=String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim();
 const parts=normalized.split(" ").filter(Boolean);
 if(parts.length<2)return [normalized];
 const first=parts[0],last=parts[parts.length-1];
 if(last.length===1&&first.length>1)return [last+"|"+first];
 if(first.length===1)return [first+"|"+last];
 return [first.slice(0,1)+"|"+last,last.slice(0,1)+"|"+first];
}
function classifyTennisTour(event){
 const categoryId=Number(event?.category_id);
 if(categoryId===210)return "CHALLENGER";
 if(categoryId===1238)return "WTA_125";
 if(categoryId===396)return "ATP";
 if(categoryId===399)return "WTA";
 const normalize=value=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const tournament=normalize(event?.tournament_name||event?.location||"");
 const label=normalize(event?.competition_label||event?.category_name||event?.tour||event?.category||"");
 if(tournament.includes("challenger")||tournament.startsWith("m atp chall")||label.includes("challenger"))return "CHALLENGER";
 if(tournament.includes("wta 125")||tournament.startsWith("k wta")||["wta 125","wta 125 x","wta 125x","wta125"].includes(label))return "WTA_125";
 if(/^wta( |$)/.test(tournament)||label==="wta")return "WTA";
 if(/^atp( |$)/.test(tournament)||label==="atp")return "ATP";
 return null;
}

function findEventModelPrediction(event){
 const normalize=value=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim();
 const players=eventPlayerNames(event).map(normalize);
 const eventIds=[event.betfan_event_id,event.provider_event_id,event.event_id,event.eventId,event.id].filter(value=>value!=null).map(String);
 const byId=S.predictions.find(item=>[item.betfan_event_id,item.provider_match_id,item.id].some(value=>value!=null&&eventIds.includes(String(value))));
 if(byId)return byId;
 if(players.length!==2||!players[0]||!players[1])return null;
 const start=new Date(event.event_start||event.start_at||event.kickoff_utc||0).getTime();
 if(!Number.isFinite(start))return null;
 const eventTour=classifyTennisTour(event);
 return S.predictions.find(item=>{
  const pair=[normalize(item.player_a),normalize(item.player_b)];
  if(!((players[0]===pair[0]&&players[1]===pair[1])||(players[0]===pair[1]&&players[1]===pair[0])))return false;
  const predictedStart=new Date(item.kickoff_utc||0).getTime();
  if(!Number.isFinite(predictedStart)||Math.abs(predictedStart-start)>90*60*1000)return false;
  const predictionTour=String(item.tour||"").toUpperCase();
  return !eventTour||predictionTour===eventTour||(eventTour==="WTA"&&predictionTour==="WTA_125");
 })||null;
}
function renderEventPrediction(event){
 const prediction=findEventModelPrediction(event)||event;
 const rawA=Number(prediction.model_probability_a),rawB=Number(prediction.model_probability_b);
 if(prediction.model_probability_a==null||prediction.model_probability_b==null||prediction.model_probability_a===""||prediction.model_probability_b===""||!Number.isFinite(rawA)||!Number.isFinite(rawB)||rawA<0||rawB<0||rawA+rawB<=0)return '<div class="model-prediction model-prediction-empty" aria-label="Brak predykcji modelu">—</div>';
 const total=rawA+rawB,a=rawA/total,b=rawB/total;
 const percentA=Math.round(a*100),percentB=100-percentA;
 const eventPlayers=eventPlayerNames(event).map(value=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim());
 const predictionA=String(prediction.player_a??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim();
 const predictionB=String(prediction.player_b??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim();
 const reversed=eventPlayers[0]===predictionB&&eventPlayers[1]===predictionA;
 const first=reversed?percentB:percentA,second=100-first;
 return '<div class="model-prediction" aria-label="Predykcja modelu: '+first+'% do '+second+'%"><div class="model-prediction-bar"><span class="model-prediction-a" style="width:'+first+'%"></span><span class="model-prediction-b" style="width:'+second+'%"></span></div><div class="model-prediction-values"><b>'+first+'%</b><b>'+second+'%</b></div></div>';
}
function getOddsDropAggregate(event,side){
 const drops=ODDS_DROP_PROVIDERS.flatMap(provider=>{
  const quote=event?.bookmakers?.[provider]?.odds?.[side];
  const movement=calculateOddsMovement(quote);
  return movement&&movement.percent<=-5?[{provider,percent:movement.percent,opening:movement.opening,current:movement.current}]:[];
 });
 if(drops.length<3)return null;
 return drops.sort((left,right)=>left.percent-right.percent)[0];
}

function isModelSelectedEvent(event){
 const predictions=S.predictions.filter(item=>!item.status||item.status==="pending");
 const eventIds=[event.betfan_event_id,event.provider_event_id,event.event_id,event.eventId,event.id].filter(value=>value!=null).map(String);
 if(predictions.some(item=>(item.betfan_event_id!=null&&eventIds.includes(String(item.betfan_event_id)))||(item.provider_match_id!=null&&eventIds.includes(String(item.provider_match_id)))))return true;
 const normalize=value=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim();
 const players=eventPlayerNames(event).map(normalize);
 if(players.length!==2||!players[0]||!players[1])return false;
 const start=new Date(event.event_start||event.start_at||event.kickoff_utc||0).getTime();
 if(!Number.isFinite(start))return false;
 const eventTour=classifyTennisTour(event);
 return predictions.some(item=>{
  const pair=[normalize(item.player_a),normalize(item.player_b)];
  if(!((players[0]===pair[0]&&players[1]===pair[1])||(players[0]===pair[1]&&players[1]===pair[0])))return false;
  const predictedStart=new Date(item.kickoff_utc||0).getTime();
  if(!Number.isFinite(predictedStart)||Math.abs(predictedStart-start)>90*60*1000)return false;
  const predictionTour=String(item.tour||"").toUpperCase();
  return !eventTour||predictionTour===eventTour||(eventTour==="WTA"&&predictionTour==="WTA_125");
 });
}
const ODDS_DROP_PROVIDERS=["betfan","efortuna","lvbet","superbet","betclic","sts"];
const ODDS_DROP_PROVIDER_LABELS={betfan:"BETFAN",efortuna:"eFortuna",lvbet:"LVBet",superbet:"Superbet",betclic:"Betclic",sts:"STS"};
const oddsDropSignalCache=new WeakMap();
function calculateOddsMovement(quote,currentValue){
 const current=Number(currentValue??quote?.odds);
 if(!Number.isFinite(current)||current<=1)return null;
 const snapshots=Array.isArray(quote?.history)?quote.history.filter(item=>Number.isFinite(Number(item?.odds))&&Number(item.odds)>1):[];
 snapshots.sort((left,right)=>new Date(left.updated_at||left.observed_at||0)-new Date(right.updated_at||right.observed_at||0));
 const opening=Number(quote?.opening_odds??snapshots[0]?.odds);
 if(!Number.isFinite(opening)||opening<=1)return null;
 return {opening,current,percent:((current-opening)/opening)*100};
}
function oddsMovementTooltip(quote,current){
 const movement=calculateOddsMovement(quote,current);
 if(!movement)return '<b>Zmiana od pierwszego zapisu</b><span class="betfan-odds-history-row"><b>'+Number(current).toFixed(2)+'</b><em class="flat">Brak kursu początkowego</em></span>';
 const percent=movement.percent;
 const label=(percent<0?"−":percent>0?"+":"")+Math.abs(percent).toFixed(2)+"%";
 const direction=percent<0?"down":percent>0?"up":"flat";
 return '<b>Zmiana od pierwszego zapisu</b><span class="betfan-odds-history-row"><b>'+movement.opening.toFixed(2)+' → '+movement.current.toFixed(2)+'</b><em class="'+direction+'">'+label+'</em></span>';
}
function getOddsDropSignals(event){
 if(!event||typeof event!=="object")return [];
 const cached=oddsDropSignalCache.get(event);
 if(cached)return cached;
 // A drop is considered confirmed when at least three bookmakers show >=5% movement down.
 // Display only the single strongest individual drop across both match-winner outcomes.
 const candidates=["1","2"].flatMap(side=>{
  const drops=ODDS_DROP_PROVIDERS.flatMap(provider=>{
   const quote=event.bookmakers?.[provider]?.odds?.[side];
   const movement=calculateOddsMovement(quote);
   return movement&&movement.percent<=-5?[{provider,side,percent:movement.percent,opening:movement.opening,current:movement.current}]:[];
  });
  if(drops.length<3)return [];
  return [drops.sort((left,right)=>left.percent-right.percent)[0]];
 });
 const strongest=candidates.sort((left,right)=>left.percent-right.percent)[0];
 const signals=strongest?[strongest]:[];
 oddsDropSignalCache.set(event,signals);
 return signals;
}
function databaseTournamentLocation(value){
 const raw=String(value??"").trim();
 if(!raw)return "Turniej";
 let location=raw
  .replace(/^m-atp-chall-/i,"")
  .replace(/^k-wta-/i,"")
  .replace(/-singiel$/i,"")
  .replace(/-[0-9]+$/,"")
  .replace(/^ATP Challenger */i,"")
  .replace(/^ATP */i,"")
  .replace(/^WTA *(125K?)? */i,"")
  .replace(/ *[-–] *korty.*$/i,"")
  .replace(/ *[(]Oglądaj na żywo![)]/i,"")
  .replace(/-/g," ")
  .trim();
 if(!location)return raw;
 if(/^(m atp chall|k wta)/i.test(location))return raw;
 return location.replace(/(^| )([a-z])/g,(_,space,char)=>space+char.toUpperCase());
}
function tourCategoryId(tour){
 return tour==="CHALLENGER"?210:tour==="WTA_125"?1238:tour==="WTA"?399:tour==="ATP"?396:null;
}
function buildDatabaseEventFeed(live){
 const sources=["efortuna","lvbet","superbet","sts","betclic"];
 const events=new Map();
 for(const source of sources){
  const rows=Array.isArray(live?.[source]?.events)?live[source].events:[];
  for(const row of rows){
   const id=String(row?.event_id||"");
   const home=String(row?.home_player||"").trim(),away=String(row?.away_player||"").trim();
   const start=row?.event_start;
   if(!id||!home||!away||!start)continue;
   const tour=row.tour||classifyTennisTour(row);
   if(!["ATP","WTA","WTA_125","CHALLENGER"].includes(tour))continue;
   const current=events.get(id);
   const candidate={
    event_id:id,canonical_event_id:id,event_name:row.event_name||home+" - "+away,
    event_start:start,participants:[home,away],home_player:home,away_player:away,
    tour,category_name:tour,category_id:Number(row.category_id)||tourCategoryId(tour),
    tournament_name:row.tournament_name||"Tenis",location:databaseTournamentLocation(row.tournament_name),
    markets:[],source:"neondb"
   };
   if(!current||current.tour==="WTA"&&tour==="WTA_125")events.set(id,candidate);
  }
 }
 return [...events.values()];
}
function mergePrimaryEvents(betfanEvents,databaseEvents){
 const dbById=new Map(databaseEvents.map(event=>[String(event.event_id),event]));
 const merged=[];
 for(const event of betfanEvents){
  const tour=classifyTennisTour(event);
  if(!tour)continue;
  const canonical=String(event.canonical_event_id||"");
  let databaseEvent=canonical?dbById.get(canonical):null;
  if(!databaseEvent)databaseEvent=findProviderMatch(event,[...dbById.values()]);
  if(databaseEvent){
   const key=String(databaseEvent.event_id);
   dbById.delete(key);
   merged.push({
    ...databaseEvent,...event,event_id:key,canonical_event_id:key,betfan_event_id:event.betfan_event_id??event.event_id,
    event_start:databaseEvent.event_start||event.event_start,
    participants:Array.isArray(event.participants)&&event.participants.length===2?event.participants:databaseEvent.participants,
    tour:databaseEvent.tour==="WTA_125"||tour==="WTA_125"?"WTA_125":databaseEvent.tour||tour,
    category_id:databaseEvent.tour==="WTA_125"||tour==="WTA_125"?1238:databaseEvent.category_id||tourCategoryId(tour),
    category_name:databaseEvent.tour==="WTA_125"||tour==="WTA_125"?"WTA_125":databaseEvent.category_name||tour
   });
  }else{
   merged.push({...event,tour,category_id:Number(event.category_id)||tourCategoryId(tour)});
  }
 }
 return [...merged,...dbById.values()];
}
function tennisPlayersMatch(first,second){
 const keys=tennisPlayerMatchKeys(first),other=tennisPlayerMatchKeys(second);
 return keys.some(key=>other.includes(key));
}
function canonicalEventId(event){
 const raw=String(event?.canonical_event_id||event?.event_id||event?.eventId||"").trim();
 return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw)?raw.toLowerCase():"";
}
function findProviderMatch(event,candidates,matcher=tennisPlayersMatch,maxMinutes=90){
 if(!event||!Array.isArray(candidates)||!candidates.length)return null;
 const canonicalId=canonicalEventId(event);
 if(canonicalId){
  const exact=candidates.filter(candidate=>canonicalEventId(candidate)===canonicalId);
  if(exact.length===1)return exact[0];
  if(exact.length>1)return null;
 }
 const players=eventPlayerNames(event);
 if(players.length!==2)return null;
 const start=new Date(event.event_start||event.start_at||event.kickoff_utc||0).getTime();
 if(!Number.isFinite(start))return null;
 const matches=candidates.filter(candidate=>{
  const candidateId=canonicalEventId(candidate);
  if(canonicalId&&candidateId&&candidateId!==canonicalId)return false;
  const sameOrder=matcher(players[0],candidate.home_player)&&matcher(players[1],candidate.away_player);
  const reverseOrder=matcher(players[0],candidate.away_player)&&matcher(players[1],candidate.home_player);
  const candidateStart=new Date(candidate.event_start||candidate.start||0).getTime();
  return (sameOrder||reverseOrder)&&Number.isFinite(candidateStart)
   &&Math.abs(candidateStart-start)<=maxMinutes*60*1000;
 });
 // Fail closed: never choose the first candidate when two fixtures are plausible.
 return matches.length===1?matches[0]:null;
}
function findBetfanMatch(event){
 return findProviderMatch(event,S.betfanUpcoming);
}
function findEfortunaMatch(event){
 return findProviderMatch(event,S.efortunaUpcoming);
}
function findLvbetMatch(event){
 return findProviderMatch(event,S.lvbetUpcoming);
}
function findSuperbetMatch(event){
 return findProviderMatch(event,S.superbetUpcoming);
}
function findBetclicMatch(event){
 return findProviderMatch(event,S.betclicUpcoming);
}
function stsPlayerKey(value){
 return String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
  .toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim().split(/\s+/).filter(Boolean).sort().join(" ");
}
function stsPlayersMatch(first,second){
 const a=stsPlayerKey(first),b=stsPlayerKey(second);
 return !!a&&a===b;
}
function findStsMatch(event){
 return findProviderMatch(event,S.stsUpcoming,stsPlayersMatch);
}
function couponOddsButton(event,player,current,bookmaker){
  const players=eventPlayerNames(event),playerA=players[0]||"Zawodnik 1",playerB=players[1]||"Zawodnik 2";
  const side=tennisPlayersMatch(player,playerA)?"winner_a":"winner_b",selection=side==="winner_a"?playerA:playerB;
  const matchId=eventId(event),tournament=String(event.tournament_name||event.location||event.category_name||"Tenis");
  const selected=S.coupon.some(p=>p.matchId===matchId&&p.side===side&&p.bookmaker===bookmaker);
  return '<button type="button" class="coupon-odds-button bookmaker-coupon-button'+(selected?" is-in-coupon":"")+'" data-coupon-match="'+esc(matchId)+'" data-coupon-side="'+side+'" data-coupon-player-a="'+esc(playerA)+'" data-coupon-player-b="'+esc(playerB)+'" data-coupon-selection="'+esc(selection)+'" data-coupon-tournament="'+esc(tournament)+'" data-coupon-bookmaker="'+esc(bookmaker)+'" data-coupon-odds="'+current.toFixed(2)+'" aria-pressed="'+String(selected)+'" title="Dodaj do kuponu">'+current.toFixed(2)+'</button>';
 }
 function renderEfortunaOdds(candidate,player,event,bookmaker){
 if(!candidate)return '<span class="bookmaker-odd">—</span>';
 const quote=tennisPlayersMatch(player,candidate.home_player)?candidate.odds?.["1"]:candidate.odds?.["2"];
 const current=Number(quote?.odds);
 if(!Number.isFinite(current)||current<=1)return '<span class="bookmaker-odd">—</span>';
 const movement=calculateOddsMovement(quote,current);
 const direction=movement?(movement.percent<0?"down":movement.percent>0?"up":""):"";
 const arrow=direction?'<span class="bookmaker-arrow '+direction+'" aria-label="'+(direction==="up"?"Kurs wzrósł":"Kurs spadł")+'">'+(direction==="up"?"↑":"↓")+'</span>':"";
 const tooltip=oddsMovementTooltip(quote,current);
 return '<span class="bookmaker-odd betfan-odds-wrap" tabindex="0" aria-label="Kurs '+current.toFixed(2)+', zmiana od pierwszego zapisu">'+couponOddsButton(event,player,current,bookmaker)+arrow+'<span class="betfan-odds-tooltip">'+tooltip+'</span></span>';
}
function renderSuperbetOdds(candidate,player,event,bookmaker,matcher=tennisPlayersMatch){
 if(!candidate)return '<span class="bookmaker-odd">—</span>';
 const quote=matcher(player,candidate.home_player)?candidate.odds?.["1"]:candidate.odds?.["2"];
 const current=Number(quote?.odds);
 if(!Number.isFinite(current)||current<=1)return '<span class="bookmaker-odd">—</span>';
 const movement=calculateOddsMovement(quote,current);
 const direction=movement?(movement.percent<0?"down":movement.percent>0?"up":""):"";
 const arrow=direction?'<span class="bookmaker-arrow '+direction+'" aria-label="'+(direction==="up"?"Kurs wzrósł":"Kurs spadł")+'">'+(direction==="up"?"↑":"↓")+'</span>':"";
 const tooltip=oddsMovementTooltip(quote,current);
 return '<span class="bookmaker-odd betfan-odds-wrap" tabindex="0" aria-label="Kurs '+current.toFixed(2)+', zmiana od pierwszego zapisu">'+couponOddsButton(event,player,current,bookmaker)+arrow+'<span class="betfan-odds-tooltip">'+tooltip+'</span></span>';
}
function selectCatalogueWinnerMarket(book){
 const markets=Array.isArray(book?.markets)?book.markets:[];
 const candidates=markets.filter(market=>(market?.kind==="match_winner"&&detailMarketCategory(market?.name||market?.label||"")!=="set-winner")||(!market?.kind&&detailMarketCategory(market?.name||market?.label||"")==="winner"));
 const latest=market=>Math.max(0,...(market.outcomes||[]).map(outcome=>Date.parse(outcome.updated_at)||0));
 const valid=market=>(market.outcomes||[]).filter(outcome=>Number.isFinite(Number(outcome.odds))&&Number(outcome.odds)>1).length;
 const priority=market=>{
  const name=String(market.name||market.label||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  return /krecz\s*=\s*zwrot/.test(name)?2:market.source_market_kind==="Rynki główne"?1:0;
 };
 return candidates.sort((a,b)=>valid(b)-valid(a)||priority(b)-priority(a)||latest(b)-latest(a))[0]||null;
}
function catalogueWinnerOutcome(event,market,player,playerIndex){
 const outcomes=Array.isArray(market?.outcomes)?market.outcomes:[];
 const normalizeOutcome=value=>String(value??"").replace(/\s+wygra\s*$/i,"").replace(/\s+/g," ").trim();
 const named=outcomes.find(outcome=>tennisPlayersMatch(player,normalizeOutcome(outcome.name||outcome.label||"")));
 if(named)return named;
 const side=outcomes.find(outcome=>{
  const value=String(outcome.name||outcome.label||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  return playerIndex===0?/^(?:1|home|player 1|gracz 1|zawodnik 1)$/.test(value):/^(?:2|away|player 2|gracz 2|zawodnik 2)$/.test(value);
 });
 if(side)return side;
 const matchesHome=tennisPlayersMatch(player,String(event.home_player||""));
 const matchesAway=tennisPlayersMatch(player,String(event.away_player||""));
 if(matchesHome||matchesAway){
  const wanted=matchesHome?0:1;
  return outcomes.find(outcome=>{
   const value=String(outcome.name||outcome.label||"").trim();
   return wanted===0?/^(?:1|home)$/i.test(value):/^(?:2|away)$/i.test(value);
  })||null;
 }
 return null;
}
function renderCatalogueWinnerOdd(event,market,player,bookmaker){
 const players=eventPlayerNames(event);
 const playerIndex=players.findIndex(name=>tennisPlayersMatch(player,name));
 const quote=catalogueWinnerOutcome(event,market,player,playerIndex<0?0:playerIndex);
 const current=Number(quote?.odds);
 if(!Number.isFinite(current)||current<=1)return '<span class="bookmaker-odd">—</span>';
 const movement=calculateOddsMovement(quote,current);
 const direction=movement?(movement.percent<0?"down":movement.percent>0?"up":""):"";
 const arrow=direction?'<span class="bookmaker-arrow '+direction+'" aria-label="'+(direction==="up"?"Kurs wzrósł":"Kurs spadł")+'">'+(direction==="up"?"↑":"↓")+'</span>':"";
 const tooltip=oddsMovementTooltip(quote,current);
 return '<span class="bookmaker-odd betfan-odds-wrap" tabindex="0" aria-label="Kurs '+current.toFixed(2)+', '+esc(bookmaker)+'">'+couponOddsButton(event,player,current,bookmaker)+arrow+'<span class="betfan-odds-tooltip">'+tooltip+'</span></span>';
}
function renderCatalogueMarkets(event){
 const providers=Object.entries(event.bookmakers||{}).filter(([,book])=>Array.isArray(book.markets)&&book.markets.length);
 if(!providers.length)return "";
 const labels={betfan:"BETFAN",efortuna:"eFortuna",lvbet:"LVBet",superbet:"Superbet",betclic:"Betclic",sts:"STS"};
 const blocks=providers.map(([provider,book])=>{
  const markets=book.markets.map(market=>{
   const spec=market.specifiers||{};
   const line=spec.line??spec.total??spec.special_bet_value??spec.line_value??spec.line_label??null;
   const title=String(market.name||market.label||"Rynek")+(line!=null&&String(line).trim()? " · "+String(line):"");
   const outcomes=(market.outcomes||[]).map(outcome=>{
    const price=Number(outcome.odds);
    return '<span class="catalogue-outcome"><span>'+esc(outcome.name||"—")+'</span><b>'+(Number.isFinite(price)&&price>1?price.toFixed(2):"—")+'</b></span>';
   }).join("");
   return '<div class="catalogue-market"><b class="catalogue-market-title">'+esc(title)+'</b><div class="catalogue-outcomes">'+outcomes+'</div></div>';
  }).join("");
  return '<section class="catalogue-provider"><h5>'+esc(labels[provider]||provider)+'</h5>'+markets+'</section>';
 }).join("");
 return '<section class="catalogue-markets"><h4>Pełna oferta bukmacherska</h4>'+blocks+'</section>';
}

function detailMarketCategory(name){
 const value=String(name??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[–—]/g,"-");
 if(/zwyciezca seta|set winner|winner of set/.test(value))return "set-winner";
 if(/dokladny wynik|wynik w setach|correct score|set score/.test(value))return "set-score";
 if(/liczba setow|suma setow|total sets|sets total|number of sets|set handicap/.test(value))return "sets";
 if(/gemy zawodnika|gemow zawodnika|player.*games|games.*player/.test(value))return "player-games";
 if(/(?:^|\s)[a-z]+(?:\s+[a-z]+){0,2}\s+(?:suma|liczba)\s+gemow/.test(value))return "player-games";
 if(/(?:^|\s)(?:mecz\s*[-:]\s*)?(?:laczna\s+liczba\s+gemow|liczba\s+gemow|suma\s+gemow|total\s+games|games\s+total|number\s+of\s+games|match\s+games)(?:\s|$)/.test(value))return "games";
 if(/zwyciezca meczu|wynik meczu|match winner|match result|winner/.test(value))return "winner";
 return "other";
}
function detailMarketGroups(event){
 const labels={sets:"Liczba setów",games:"Liczba gemów","player-games":"Gemy zawodników","set-score":"Wynik w setach","set-winner":"Zwycięzca seta",winner:"Zwycięzca meczu",other:"Pozostałe rynki"};
 const groups=new Map();
 const normalize=value=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL");
 const canonicalScore=value=>{const match=String(value??"").match(/(?:^|\D)([0-2])\s*[-:–]\s*([0-2])(?:$|\D)/);return match?match[1]+"-"+match[2]:null;};
 for(const [provider,book] of Object.entries(event.bookmakers||{})){
  if(!Array.isArray(book?.markets))continue;
  const selectedWinner=selectCatalogueWinnerMarket(book);
  for(const market of book.markets){
   if((market?.kind==="match_winner"||detailMarketCategory(market?.name||market?.label||"")==="winner")&&market!==selectedWinner)continue;
   const outcomes=(Array.isArray(market.outcomes)?market.outcomes:[]).filter(outcome=>Number.isFinite(Number(outcome.odds))&&Number(outcome.odds)>1);
   if(!outcomes.length)continue;
   const spec=market.specifiers||{};
   const name=String(market.name||market.label||"Rynek");
   const sourceKind=String(market.source_market_kind||"").toLowerCase();
   const marketDescriptor=(sourceKind+" "+name+" "+String(market.label||"")).toLocaleLowerCase("pl-PL");
   if(sourceKind.includes("player_total")||sourceKind.includes("player total")||marketDescriptor.includes("zakłady specjalne na zawodników")||["gracz 1","gracz 2","player 1","player 2","zawodnik 1","zawodnik 2"].some(part=>marketDescriptor.includes(part))||spec.player!=null)continue;
   const marketKind=String(market.kind||"");
   const key=marketKind==="match_winner"?"winner":marketKind==="total_sets"?"sets":marketKind==="total_games"?"games":marketKind==="correct_score"?"set-score":detailMarketCategory(name);
   if(key==="other"||key==="player-games"||key==="set-winner")continue;
   let line=spec.line??spec.total??spec.special_bet_value??spec.line_value??spec.line_label??null;
   if(line==null){const match=name.match(/[·:]\s*(\d+(?:[.,]\d+)?)/);if(match)line=match[1].replace(",",".");}
   if(key==="set-score"){
    for(const outcome of outcomes){
     const score=canonicalScore(outcome.name||outcome.label);
     if(!score)continue;
     if(!groups.has(key))groups.set(key,{key,label:labels[key],lines:new Map()});
     const group=groups.get(key);
     if(!group.lines.has(score))group.lines.set(score,{key:score,label:score,providers:new Map()});
     const lineGroup=group.lines.get(score);
     if(!lineGroup.providers.has(provider))lineGroup.providers.set(provider,{provider,outcomes:[],marketName:name,market});
     lineGroup.providers.get(provider).outcomes.push({name:score,kind:"score",odds:Number(outcome.odds)});
    }
    continue;
   }
   const lineKey=key==="winner"?"all":(line!=null&&String(line).trim()?String(line).replace(",","."):"all");
   if(!groups.has(key))groups.set(key,{key,label:labels[key],lines:new Map()});
   const group=groups.get(key);
   if(!group.lines.has(lineKey))group.lines.set(lineKey,{key:lineKey,label:lineKey==="all"?"":lineKey,providers:new Map()});
   const lineGroup=group.lines.get(lineKey);
   if(!lineGroup.providers.has(provider))lineGroup.providers.set(provider,{provider,outcomes:[],marketName:name,market});
   const providerMarket=lineGroup.providers.get(provider);
   for(const outcome of outcomes){
    const outcomeName=String(outcome.name||outcome.label||"");
    const side=normalize(outcomeName);
    const kind=/\b(under|below|less|ponizej|mniej)\b/.test(side)?"under":/\b(over|above|more|powyzej|wiecej)\b/.test(side)?"over":null;
    const existing=providerMarket.outcomes.find(item=>item.kind===kind&&kind);
    if(existing){if(Number(outcome.odds)>1)existing.odds=Number(outcome.odds);}
    else providerMarket.outcomes.push({name:outcomeName,kind,odds:Number(outcome.odds)});
   }
  }
 }
 return ["winner","sets","games","set-score"].map(key=>groups.get(key)).filter(Boolean).map(group=>({...group,lines:[...group.lines.values()].sort((a,b)=>a.key==="all"?-1:b.key==="all"?1:(/^\d/.test(a.key)&&/^\d/.test(b.key)?Number(a.key)-Number(b.key):a.key.localeCompare(b.key,"pl")))}));
}
function renderMarketGroup(group,lineKey,event){
 if(!group)return '<div class="detail-market-empty">Brak dostępnych rynków w tej kategorii.</div>';
 const line=group.lines.find(item=>item.key===lineKey)||group.lines[0];
 if(!line)return '<div class="detail-market-empty">Brak dostępnych kursów dla tej linii.</div>';
 const logos={betfan:"betfan.webp",efortuna:"fortuna.webp",lvbet:"lvbet.webp",superbet:"superbet.webp",betclic:"betclic.webp",sts:"sts.webp"};
 const labels={betfan:"BETFAN",efortuna:"eFortuna",lvbet:"LVBet",superbet:"Superbet",betclic:"Betclic",sts:"STS"};
 const isTotal=["sets","games"].includes(group.key);
 const isScore=group.key==="set-score";
 const rows=[...line.providers.values()];
 if(!rows.length)return '<div class="detail-market-empty">Brak dostępnych kursów dla tej linii.</div>';
 const players=eventPlayerNames(event||{});
 const cell=(item,label)=>'<div class="detail-market-price"><span>'+esc(isTotal||group.key==="winner"?label:(item?.name||label))+'</span><strong>'+(item&&Number.isFinite(Number(item.odds))&&Number(item.odds)>1?Number(item.odds).toFixed(2):"—")+'</strong></div>';
 const rendered=rows.map(market=>{
  let prices="";
  if(group.key==="winner"){
   const first=catalogueWinnerOutcome(event||{},market.market,players[0]||"Zawodnik 1",0);
   const second=catalogueWinnerOutcome(event||{},market.market,players[1]||"Zawodnik 2",1);
   prices='<div class="detail-market-provider-prices">'+cell(first,players[0]||"Zawodnik 1")+cell(second,players[1]||"Zawodnik 2")+'</div>';
  }else if(isScore){
   prices='<div class="detail-market-provider-prices detail-market-score-price">'+cell(market.outcomes[0],line.label)+'</div>';
  }else{
   let under=market.outcomes.find(item=>item.kind==="under"),over=market.outcomes.find(item=>item.kind==="over");
   if(!under&&!over&&market.outcomes.length>=2){under=market.outcomes[0];over=market.outcomes[1];}
   prices='<div class="detail-market-provider-prices">'+cell(under,"Under")+cell(over,"Over")+'</div>';
  }
  return '<section class="detail-market-book detail-market-provider-row"><div class="detail-market-provider-logo"><img src="assets/'+(logos[market.provider]||"")+'" alt="" aria-hidden="true" loading="lazy"><span>'+esc(labels[market.provider]||market.provider)+'</span></div>'+prices+'</section>';
 }).join("");
 const header=group.key==="winner"?'<div class="detail-market-table-head"><span>Bukmacher</span><span>'+esc(players[0]||"Zawodnik 1")+'</span><span>'+esc(players[1]||"Zawodnik 2")+'</span></div>':"";
 return rendered?'<div class="detail-market-results">'+header+rendered+'</div>':'<div class="detail-market-empty">Brak dostępnych kursów dla tej linii.</div>';
}

function renderModelGauge(event){
 const prediction=findEventModelPrediction(event)||event;
 const rawA=Number(prediction.model_probability_a),rawB=Number(prediction.model_probability_b);
 if(prediction.model_probability_a==null||prediction.model_probability_b==null||prediction.model_probability_a===""||prediction.model_probability_b===""||!Number.isFinite(rawA)||!Number.isFinite(rawB)||rawA<0||rawB<0||rawA+rawB<=0)return '<div class="detail-gauge-empty">Brak predykcji modelu</div>';
 const players=eventPlayerNames(event);
 const normalize=value=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim();
 const reversed=normalize(players[0])===normalize(prediction.player_b)&&normalize(players[1])===normalize(prediction.player_a);
 const probabilityA=(reversed?rawB:rawA)/(rawA+rawB);
 const percentA=Math.round(probabilityA*100),percentB=100-percentA;
 const favored=percentA>=percentB?(players[0]||"zawodnika A"):(players[1]||"zawodnika B");
 return '<div class="detail-gauge detail-gauge-horizontal" role="img" aria-label="Predykcja modelu: '+percentA+'% dla '+esc(players[0]||"zawodnika A")+' i '+percentB+'% dla '+esc(players[1]||"zawodnika B")+'"><div class="detail-gauge-values"><div><strong class="is-a">'+percentA+'%</strong><span>'+esc(players[0]||"Zawodnik 1")+'</span></div><div><strong class="is-b">'+percentB+'%</strong><span>'+esc(players[1]||"Zawodnik 2")+'</span></div></div><div class="detail-gauge-bar" aria-hidden="true"><span class="detail-gauge-bar-a" style="width:'+percentA+'%"></span><span class="detail-gauge-bar-b" style="width:'+percentB+'%"></span></div></div>';
}
function renderUpcomingMatchDetails(event,id,otherBookmakers=[],targetId="betfan-upcoming-list"){
 const open=S.openMatchId===String(id),panelId="betfan-details-"+(targetId==="betfan-value-list"?"value-":"")+encodeURIComponent(String(id));
 if(!open)return '<section class="betfan-match-details" id="'+esc(panelId)+'" hidden></section>';
 const players=eventPlayerNames(event),playerA=players[0]||"Zawodnik 1",playerB=players[1]||"Zawodnik 2";
 const tournament=tournamentLabel(event,otherBookmakers.map(item=>item.providerEvent));
 const tournamentTitle=tournament.detail+(tournament.qualification?", kwalifikacje":"");
 const groups=detailMarketGroups(event);
 const selected=S.openMatchMarket?.[String(id)]||"winner";
 const active=groups.find(group=>group.key===selected);
 const selectedLine=S.openMatchLine?.[String(id)]||active?.lines[0]?.key||"all";
 const tabs=[["winner","Zwycięzca meczu"],["sets","Liczba setów"],["games","Liczba gemów"],["set-score","Wynik w setach"]];
 const categories='<nav class="detail-market-categories" aria-label="Rynki bukmacherskie">'+tabs.map(([key,label])=>'<button type="button" class="detail-market-category'+(key===selected?" is-active":"")+'" data-detail-market="'+key+'" data-match-id="'+esc(id)+'" aria-pressed="'+String(key===selected)+'">'+label+"</button>").join("")+"</nav>";
 const lineTabs=active&&active.lines.length>1?'<div class="detail-market-lines" aria-label="Linia rynku">'+active.lines.map(line=>'<button type="button" class="detail-market-line'+(line.key===selectedLine?" is-active":"")+'" data-detail-line="'+esc(line.key)+'" data-market-category="'+esc(selected)+'" data-match-id="'+esc(id)+'">'+esc(line.label||"Wszystkie")+"</button>").join("")+"</div>":"";
 const table=renderMarketGroup(active,selectedLine,event);
 const prediction='<section class="detail-prediction-card"><h4 class="detail-section-title"><span class="detail-prediction-pulse" aria-hidden="true">⌁</span>Predykcja modelu</h4>'+renderModelGauge(event)+'</section>';
 const odds='<section class="detail-odds-section"><h3 class="detail-section-title">Porównanie kursów</h3>'+categories+lineTabs+'<div class="detail-market-selection" data-detail-market-content>'+table+'</div></section>';
 return '<section class="betfan-match-details detail-match-layout" id="'+esc(panelId)+'"><header class="detail-match-heading"><h2>Szczegóły meczu</h2><span>'+esc(tournamentTitle)+'</span></header>'+prediction+odds+'</section>';
}

function saveCoupon(){try{localStorage.setItem("predyktor-coupon-v1",JSON.stringify(S.coupon))}catch{}}
function couponTotal(){return S.coupon.reduce((total,pick)=>total*Number(pick.odds),1)}
function renderCoupon(){
 const card=document.querySelector(".coupon-sidebar");if(!card)return;
 const total=couponTotal(),stake=Math.max(0,Number(S.couponStake)||0),potential=stake*total;
 const body=S.coupon.length?'<div class="coupon-picks">'+S.coupon.map((pick,index)=>'<article class="coupon-pick"><div class="coupon-pick-main"><b>'+esc(pick.playerA)+' – '+esc(pick.playerB)+'</b><small>'+esc(pick.tournament||"Tenis")+' · '+esc(pick.selection)+' · '+esc(pick.bookmaker||"Bukmacher")+'</small></div><strong class="coupon-pick-odds">'+Number(pick.odds).toFixed(2)+'</strong><button type="button" class="coupon-remove" data-coupon-remove="'+index+'" aria-label="Usuń typ">×</button></article>').join("")+'</div><div class="coupon-summary"><div><span>Kurs łączny</span><b>'+total.toFixed(2)+'</b></div><label>Stawka <span><input class="coupon-stake" type="number" min="0" step="0.01" value="'+stake.toFixed(2)+'"> zł</span></label><div class="coupon-potential"><span>Potencjalna wygrana</span><b>'+potential.toFixed(2)+' zł</b></div><small>Kwota orientacyjna, przed ewentualnymi podatkami.</small><button type="button" class="coupon-clear">Wyczyść kupon</button></div>':'<div class="coupon-sidebar-empty"><div><b>♧</b><strong>Twój kupon jest pusty</strong><small>Kliknij kurs przy wybranym meczu, aby dodać typ.</small></div></div>';
 card.innerHTML=body;
 const countLabel=document.getElementById("coupon-tab-count");if(countLabel)countLabel.textContent=String(S.coupon.length);
 card.querySelectorAll("[data-coupon-remove]").forEach(button=>button.addEventListener("click",()=>{S.coupon.splice(Number(button.dataset.couponRemove),1);saveCoupon();renderCoupon();refreshCouponSelections()}));
 const stakeInput=card.querySelector(".coupon-stake");if(stakeInput)stakeInput.addEventListener("change",()=>{S.couponStake=Math.max(0,Number(stakeInput.value)||0);renderCoupon()});
 const clear=card.querySelector(".coupon-clear");if(clear)clear.addEventListener("click",()=>{S.coupon=[];saveCoupon();renderCoupon();refreshCouponSelections()});
}
function renderSidebarStats(){
 const root=document.getElementById("sidebar-stats-content");if(!root)return;
 const overall=S.stats&&S.stats.overall||{},byTour=S.stats&&S.stats.by_tour||{};
 const metric=(label,value,detail="")=>'<div class="sidebar-stat"><small>'+label+'</small><strong>'+value+'</strong>'+(detail?'<span>'+detail+'</span>':'')+'</div>';
 const accuracy=v=>v==null?"—":(Number(v)*100).toFixed(1)+"%";
 root.innerHTML='<div class="sidebar-stat-grid">'+metric("Rozliczone mecze",count(overall.settled||0))+metric("Skuteczność modelu",accuracy(overall.model_accuracy))+metric("Skuteczność rynku",accuracy(overall.market_accuracy))+metric("Trafne typy modelu",count(overall.model_correct||0))+'</div><div class="sidebar-tour-stats"><h4>Skuteczność według rozgrywek</h4>'+["ATP","WTA","CHALLENGER"].map(t=>{const x=byTour[t]||{};return '<div class="sidebar-tour-row"><b>'+t+'</b><span>'+count(x.settled||0)+' meczów</span><strong>'+accuracy(x.model_accuracy)+'</strong></div>'}).join("")+'</div>';
}
function setRightSidebarTab(tab){
 document.querySelectorAll("[data-right-tab]").forEach(button=>{const active=button.dataset.rightTab===tab;button.classList.toggle("active",active);button.setAttribute("aria-selected",String(active))});
 document.querySelectorAll("[data-right-panel]").forEach(panel=>{panel.hidden=panel.dataset.rightPanel!==tab});
 try{sessionStorage.setItem("predyktor-right-sidebar-tab",tab)}catch{}
}
document.querySelectorAll("[data-right-tab]").forEach(button=>button.addEventListener("click",()=>setRightSidebarTab(button.dataset.rightTab)));
let initialRightTab="coupon";try{const saved=sessionStorage.getItem("predyktor-right-sidebar-tab");if(["coupon","stats","news"].includes(saved))initialRightTab=saved}catch{}
setRightSidebarTab(initialRightTab);

function refreshCouponSelections(){
 document.querySelectorAll("[data-coupon-match]").forEach(button=>{const selected=S.coupon.some(p=>p.matchId===button.dataset.couponMatch&&p.side===button.dataset.couponSide&&p.bookmaker===(button.dataset.couponBookmaker||"Bukmacher"));button.classList.toggle("is-in-coupon",selected);button.setAttribute("aria-pressed",String(selected))});
}
function addCouponPick(button){
 const pick={matchId:button.dataset.couponMatch,side:button.dataset.couponSide,playerA:button.dataset.couponPlayerA,playerB:button.dataset.couponPlayerB,selection:button.dataset.couponSelection,tournament:button.dataset.couponTournament,bookmaker:button.dataset.couponBookmaker||"Bukmacher",odds:Number(button.dataset.couponOdds)};
 if(!(pick.odds>1))return;
 const index=S.coupon.findIndex(item=>item.matchId===pick.matchId);
 if(index>=0&&S.coupon[index].side===pick.side&&S.coupon[index].bookmaker===(pick.bookmaker||"Bukmacher"))S.coupon.splice(index,1);
 else if(index>=0)S.coupon[index]=pick;
 else S.coupon.push(pick);
 saveCoupon();renderCoupon();refreshCouponSelections();
}
document.addEventListener("click",event=>{const button=event.target.closest("[data-coupon-match]");if(button){event.preventDefault();event.stopPropagation();addCouponPick(button)}});

function renderBetfanUpcoming(targetId="betfan-upcoming-list",onlyFavorites=false){
 const root=$(targetId);if(!root)return;
 if(targetId==="betfan-upcoming-list"&&S.sport!=="TENNIS"){root.innerHTML='<div class="empty">Oferta piłkarska zostanie wyświetlona tutaj po podłączeniu źródła meczów.</div>';return;}
 const name=event=>event.event_name||event.name||"Wydarzenie";
 const eventFeed=S.databaseUpcoming;
 const warsawDateKey=value=>new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).format(value);
 const selectedDate=new Date(warsawDateKey(new Date())+"T12:00:00Z");
 selectedDate.setUTCDate(selectedDate.getUTCDate()+(S.matchDay==="YESTERDAY"?-1:S.matchDay==="TOMORROW"?1:0));
 const selectedDateKey=selectedDate.toISOString().slice(0,10);
 let rows=eventFeed.filter(e=>{const id=eventId(e);const start=new Date(e.event_start||e.start_at||e.kickoff_utc);return (!onlyFavorites||S.favoriteMatches.has(id))&&(targetId!=="betfan-upcoming-list"||!S.favoriteOnly||S.favoriteMatches.has(id))&&Number.isFinite(start.getTime())&&warsawDateKey(start)===selectedDateKey});
 const polishPlayers=new Set(["iga swiatek","hubert hurkacz","magda linette","magdalena frech","magdalena fręch","maja chwalinska","maja chwalińska","katarzyna kawa","linda klimovicova","martyna kubka","weronika falkowska","weronika ewald","urszula radwanska","urszula radwańska","kamil majchrzak","maks kasnikowski","maksymilian kasnikowski","olaf pieczkowski","daniel michalski","filip pieczonka","jan zielinski","jan zieliński"]);
 const isPolishEvent=e=>{const normalize=v=>String(v??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim();const players=[...(Array.isArray(e.participants)?e.participants:[]),e.team1,e.team2,e.player_a,e.player_b].map(p=>typeof p==="string"?p:(p?.name||p?.player_name||""));if(players.some(p=>polishPlayers.has(normalize(p))))return true;const nationalities=[e.team1_nationality,e.team2_nationality,e.player_a_nationality,e.player_b_nationality,e.team1_country_code,e.team2_country_code,e.player_a_country_code,e.player_b_country_code,...(Array.isArray(e.participant_nationalities)?e.participant_nationalities:[])];return nationalities.some(v=>["PL","POL","POLAND","POLSKA"].includes(String(v??"").toUpperCase()))};
 rows=rows.filter(e=>{const tour=classifyTennisTour(e)||String(e.tour||e.category||e.category_name||"").toUpperCase().replace(/[^A-Z0-9]/g,"");const wanted=S.betfanTour;if(wanted==="ALL")return true;if(wanted==="CHALLENGER")return tour==="CHALLENGER"||Number(e.category_id)===210;if(wanted==="ATP")return tour==="ATP";if(wanted==="WTA")return tour==="WTA"||tour==="WTA_125"||Number(e.category_id)===1238;return true});
 if(S.betfanSegment==="VALUE")rows=rows.filter(isModelSelectedEvent);
 else if(S.betfanSegment==="SPADKI")rows=rows.filter(e=>getOddsDropSignals(e).length>0);
 rows=rows.filter(e=>!S.betfanQuery||[name(e),...(e.participants||[])].join(" ").toLocaleLowerCase("pl-PL").includes(S.betfanQuery));
 rows.sort((a,b)=>{
  if(S.betfanSegment==="SPADKI"){
   const dropA=getOddsDropSignals(a)[0]?.percent??0,dropB=getOddsDropSignals(b)[0]?.percent??0;
   if(dropA!==dropB)return dropA-dropB;
  }
  return new Date(a.event_start||a.start_at||0)-new Date(b.event_start||b.start_at||0);
 });
 if(!rows.length){root.innerHTML='<div class="empty">Brak meczów dla wybranych filtrów. Sprawdź ponownie po kolejnej synchronizacji danych.</div>';return}
  const tourLabel=e=>{const id=Number(e.category_id);if(id===396)return "ATP";if(id===399)return "WTA";if(id===1238)return "WTA 125";if(id===210)return "Challenger";const raw=String(e.tour||e.category_name||e.category||"Tenis").toUpperCase();return raw.includes("CHALLENGER")?"Challenger":raw.includes("WTA 125")?"WTA 125":raw.includes("WTA")?"WTA":raw.includes("ATP")?"ATP":raw};
  const tournamentNameFields=["tournament_name","tournament","tournament_city","city","venue","location","competition_name","competition_label","league","category_name"];
  const tournamentText=event=>tournamentNameFields.map(key=>event?.[key]).filter(value=>typeof value==="string"&&value.trim()).join(" ");
  const isQualificationEvent=event=>/\b(?:qualif(?:ication|ications|ying)?|qualy|quali|pre[- ]?qualif(?:ication)?|kwali(?:fikacje|fikacyjny|fikacyjna)?)\b/i.test(tournamentText(event));
  const normalizeTournamentCandidate=value=>{
   let text=String(value??"").replace(/[_]+/g," ").trim();
   if(!text)return "";
   // Provider feeds sometimes expose internal tournament slugs instead of display names.
   text=text.replace(/^Challenger(?=m-atp-chall-|[-_])/i,"Challenger ")
    .replace(/^Challenger\s*m[-_]atp[-_]chall[-_]/i,"")
    .replace(/^m[-_]atp[-_]chall[-_]/i,"")
    .replace(/^k[-_]wta[-_]/i,"")
    .replace(/^atp[-_]challenger[-_]/i,"")
    .replace(/[-_](?:singie|singiel|singles?)$/i,"")
    .replace(/[-_](?:qual(?:y|i|ifying)?|qualifications?)$/i,"")
    .replace(/[-_]+/g," ")
    .replace(/\s+/g," ").trim();
   text=text.replace(/^ATP\s+Challenger\s*/i,"").replace(/^Challenger\s*/i,"")
    .replace(/^WTA\s*125(?:K)?\s*/i,"").replace(/^WTA\s*/i,"").replace(/^ATP\s*/i,"")
    .replace(/\b(?:qualif(?:ication|ications|ying)?|qualy|quali|pre[- ]?qualif(?:ication)?|kwali(?:fikacje|fikacyjny|fikacyjna)?)\b/ig,"")
    .replace(/[|,;–—-]+\s*$/,"").replace(/^[-–—:,]+\s*/,"").replace(/\s+/g," ").trim();
   if(!text||/^(?:m atp chall|k wta)$/i.test(text))return "";
   return text.replace(/(^|\s)([a-ząćęłńóśźż])/g,(_,space,char)=>space+char.toLocaleUpperCase("pl-PL"));
  };
  const tournamentLabel=(e,providerEvents=[])=>{
   const tour=tourLabel(e),candidates=[e,...providerEvents.filter(Boolean)];
   const playerNames=eventPlayerNames(e).filter(Boolean).map(name=>String(name).trim().toLocaleLowerCase("pl-PL"));
   const names=candidates.flatMap(candidate=>tournamentNameFields.map(key=>candidate?.[key]).filter(value=>{
    if(typeof value!=="string"||!value.trim())return false;
    const normalized=value.trim().toLocaleLowerCase("pl-PL");
    if(normalized.length<3||/^(?:x|n\/?a|unknown|none|null|tennis|challenger|wta 125|atp)$/i.test(normalized))return false;
    return !playerNames.some(player=>normalized===player||normalized.includes(player));
   }));
   const ranked=names.map(raw=>({raw:String(raw).trim(),detail:normalizeTournamentCandidate(raw)}))
    .filter(item=>item.detail)
    .sort((a,b)=>{
     const score=item=>(/^(?:m-atp-chall|k-wta|atp[-_ ]challenger)/i.test(item.raw)?-5:0)+(item.raw.length>item.detail.length?1:0)+(item.detail.split(" ").length>1?2:0)+(/\d/.test(item.detail)?1:0);
     return score(b)-score(a);
    });
   const detail=ranked[0]?.detail||"Turniej";
   return {tour,detail,qualification:candidates.some(isQualificationEvent)||names.some(name=>/\b(?:qualif(?:ication|ications|ying)?|qualy|quali|kwali(?:fikacje|fikacyjny|fikacyjna)?)\b/i.test(name))};
  };
 const fmtDate=e=>{const d=new Date(e.event_start||e.start_at||e.kickoff_utc);return Number.isNaN(d.getTime())?"—":new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"2-digit",month:"2-digit",year:"numeric"}).format(d)};const fmtTime=e=>{const d=new Date(e.event_start||e.start_at||e.kickoff_utc);return Number.isNaN(d.getTime())?"—":new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",minute:"2-digit"}).format(d)};
 const norm=value=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pl-PL").replace(/[^a-z0-9]+/g," ").trim();
 const matchRows=rows.map(e=>{
  const players=eventPlayerNames(e),a=players[0]||"Zawodnik 1",b=players[1]||"Zawodnik 2";
  const id=eventId(e),active=S.favoriteMatches.has(id),action=active?"Usuń mecz z ulubionych":"Dodaj mecz do ulubionych";
  const external=(name,logo,cls,provider,candidate,renderer,matcher=tennisPlayersMatch)=>{
   const catalogueMarket=selectCatalogueWinnerMarket(e.bookmakers?.[provider]);
   if(catalogueMarket){
    const values=players.slice(0,2).map((player,index)=>{
     const quote=catalogueWinnerOutcome(e,catalogueMarket,player,index),v=Number(quote?.odds);
     return Number.isFinite(v)&&v>1?v:null;
    });
    const html='<div class="bookmaker-odds-pair '+cls+'"><img class="bookmaker-logo" src="assets/'+logo+'" alt="'+name+'" loading="lazy">'+renderCatalogueWinnerOdd(e,catalogueMarket,players[0],name)+renderCatalogueWinnerOdd(e,catalogueMarket,players[1],name)+'</div>';
    return {name,values,provider,providerEvent:null,catalogueMarket,html};
   }
   const values=players.slice(0,2).map(player=>{if(!candidate)return null;const q=candidate.odds?.[matcher(player,candidate.home_player)?"1":"2"];const v=Number(q?.odds);return Number.isFinite(v)&&v>1?v:null});
   return {name,values,provider,providerEvent:candidate,html:'<div class="bookmaker-odds-pair '+cls+'"><img class="bookmaker-logo" src="assets/'+logo+'" alt="'+name+'" loading="lazy">'+renderer(candidate,players[0],e,name)+renderer(candidate,players[1],e,name)+'</div>'};
  };
  const bookies=[
   external("BETFAN","betfan.webp","betfan-bookmaker-pair","betfan",findBetfanMatch(e),renderEfortunaOdds),
   external("eFortuna","fortuna.webp","efortuna-bookmaker-pair","efortuna",findEfortunaMatch(e),renderEfortunaOdds),
   external("LVBet","lvbet.webp","lvbet-bookmaker-pair","lvbet",findLvbetMatch(e),renderEfortunaOdds),
   external("Superbet","superbet.webp","superbet-bookmaker-pair","superbet",findSuperbetMatch(e),renderSuperbetOdds),
   external("Betclic","betclic.webp","betclic-bookmaker-pair","betclic",findBetclicMatch(e),renderSuperbetOdds),
   external("STS","sts.webp","sts-bookmaker-pair","sts",findStsMatch(e),(candidate,player,event,bookmaker)=>renderSuperbetOdds(candidate,player,event,bookmaker,stsPlayersMatch),stsPlayersMatch)
  ];
  const score=item=>Math.max(-1,...item.values.filter(v=>Number.isFinite(v)));
  bookies.sort((x,y)=>score(y)-score(x));
  const dropSignal=S.betfanSegment==="SPADKI"?getOddsDropSignals(e)[0]:null;
  const top=dropSignal?(bookies.find(item=>item.provider===dropSignal.provider)||bookies[0]):bookies[0];
  const rest=S.betfanSegment==="SPADKI"?bookies:bookies.filter(item=>item!==top);
  const playerInitials=name=>String(name||"").trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]||"").join("").toUpperCase();
  const playersMarkup='<div class="betfan-event-players betfan-event-players-inline"><div class="betfan-event-player-names"><span class="betfan-player-avatar betfan-player-avatar-a" aria-hidden="true">'+esc(playerInitials(a))+'</span><b>'+esc(a)+'</b><span class="betfan-player-vs">vs.</span><span class="betfan-player-avatar betfan-player-avatar-b" aria-hidden="true">'+esc(playerInitials(b))+'</span><span class="betfan-player-name-b">'+esc(b)+'</span></div></div>';
  const dropMovement=S.betfanSegment==="SPADKI"&&dropSignal?getOddsDropAggregate(e,dropSignal.side):null;
  const dropTitle=dropMovement?(ODDS_DROP_PROVIDER_LABELS[dropMovement.provider]||dropMovement.provider)+": "+dropMovement.opening.toFixed(2)+" → "+dropMovement.current.toFixed(2):"Brak potwierdzonego spadku";
  const predictionMarkup=S.betfanSegment==="SPADKI"?'<div class="model-prediction model-prediction-drop" title="'+esc(dropTitle)+'" aria-label="Największy potwierdzony spadek kursu"><b>'+(dropMovement?"−"+Math.abs(dropMovement.percent).toFixed(2)+"%":"—")+'</b></div>':"";
  const detailsToggle='<button class="betfan-details-toggle" type="button" data-match-details-toggle="'+esc(id)+'" aria-expanded="'+String(S.openMatchId===id)+'" aria-controls="betfan-details-'+(targetId==="betfan-value-list"?"value-":"")+encodeURIComponent(id)+'" aria-label="Rozwiń szczegóły meczu '+esc(a)+' – '+esc(b)+'">⌄</button>';
  const rowClass="betfan-event-row"+(dropSignal?" betfan-event-row-spadki":"");
  const tournament=tournamentLabel(e,bookies.map(item=>item.providerEvent));
  const tournamentTitle=tournament.detail+(tournament.qualification?", kwalifikacje":"");
  const tournamentKey=norm(tournament.tour+"|"+tournamentTitle)+(tournament.detail==="Turniej"?"|"+String(e.tournament_id||e.competition_id||e.league_id||id):"");
  const markup='<div class="betfan-match-group"><article class="'+rowClass+'"><button class="betfan-match-favorite-toggle'+(active?" is-favorite":"")+'" type="button" data-match-favorite-id="'+esc(id)+'" aria-pressed="'+String(active)+'" aria-label="'+action+'" title="'+action+'">'+(active?"★":"☆")+'</button><time class="betfan-event-start"><span class="betfan-event-date">'+fmtDate(e)+'</span><strong>'+fmtTime(e)+'</strong></time>'+playersMarkup+predictionMarkup+top.html+detailsToggle+'</article>'+renderUpcomingMatchDetails(e,id,bookies,targetId)+'</div>';
  return {key:tournamentKey,title:tournamentTitle,tour:tournament.tour,markup};
 });
 const groupedTournaments=new Map();
 matchRows.forEach(match=>{
  if(!groupedTournaments.has(match.key))groupedTournaments.set(match.key,{title:match.title,tour:match.tour,matches:[]});
  groupedTournaments.get(match.key).matches.push(match.markup);
 });
 const tournamentMarkup=Array.from(groupedTournaments.values()).map(group=>'<section class="betfan-tournament-group"><header class="betfan-tournament-heading"><span class="betfan-tournament-heading-name"><span class="betfan-tournament-heading-icon" aria-hidden="true">◉</span><strong>'+esc(group.title)+'</strong></span><span class="betfan-tournament-heading-tour">'+esc(group.tour)+'</span></header>'+group.matches.join("")+'</section>').join("");
 root.innerHTML='<section class="betfan-tournament"><div class="betfan-tournament-content">'+tournamentMarkup+'</div></section>';
 root.onclick=event=>{
  const toggle=event.target.closest("[data-match-details-toggle]");
  if(toggle&&root.contains(toggle)){
   event.preventDefault();event.stopPropagation();
   const id=String(toggle.dataset.matchDetailsToggle);
   S.openMatchId=S.openMatchId===id?null:id;
   renderBetfanUpcoming(targetId,onlyFavorites);
   return;
  }
  const market=event.target.closest("[data-detail-market]");
  if(market&&root.contains(market)){
   event.preventDefault();event.stopPropagation();
   const matchId=String(market.dataset.matchId),marketKey=market.dataset.detailMarket;
   S.openMatchMarket=S.openMatchMarket||{};S.openMatchLine=S.openMatchLine||{};
   S.openMatchMarket[matchId]=marketKey;
   const group=detailMarketGroups(rows.find(event=>String(eventId(event))===matchId)||{}).find(item=>item.key===marketKey);
   S.openMatchLine[matchId]=group?.lines[0]?.key||"all";
   renderBetfanUpcoming(targetId,onlyFavorites);
   return;
  }
  const line=event.target.closest("[data-detail-line]");
  if(line&&root.contains(line)){
   event.preventDefault();event.stopPropagation();
   const matchId=String(line.dataset.matchId);
   S.openMatchLine=S.openMatchLine||{};
   S.openMatchLine[matchId]=line.dataset.detailLine;
   renderBetfanUpcoming(targetId,onlyFavorites);
  }
 };
 root.querySelectorAll("[data-player-favorite-id]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.playerFavoriteId;if(S.favorites.has(key))S.favorites.delete(key);else S.favorites.add(key);localStorage.setItem("predyktor-favorite-players",JSON.stringify([...S.favorites]));renderBetfanUpcoming();renderBetfanUpcoming("betfan-value-list");}));
 root.querySelectorAll("[data-match-favorite-id]").forEach(button=>button.addEventListener("click",()=>{const id=button.dataset.matchFavoriteId;if(S.favoriteMatches.has(id))S.favoriteMatches.delete(id);else S.favoriteMatches.add(id);localStorage.setItem("predyktor-favorite-matches",JSON.stringify([...S.favoriteMatches]));renderBetfanUpcoming();renderBetfanUpcoming("betfan-value-list");renderBetfanUpcoming("betfan-favorites-list",true);const count=$("betfan-favorites-count");if(count)count.textContent=S.favoriteMatches.size+" meczów";}));
}

function value(r){return !!r.model_favorite_side&&!!r.market_favorite_side&&r.model_favorite_side!==r.market_favorite_side}
function renderSummary(){
 const o=S.stats&&S.stats.overall||{};
 const setText=(id,value)=>{const node=$(id);if(node)node.textContent=value};
 setText("total",count(S.stats&&S.stats.total_predictions!=null?S.stats.total_predictions:S.predictions.length+Number(o.settled||0)));
 setText("settled",count(o.settled||0));
 setText("model-acc",pct(o.model_accuracy));
 setText("market-acc",pct(o.market_accuracy));
 setText("model-correct",count(o.model_correct||0)+" trafnych wskazań");
 setText("unsettled",count(S.unsettled&&S.unsettled.count||0));
 setText("pending-count",count(S.predictions.length)+" spotkań");
 setText("unsettled-pill",count(S.unsettled&&S.unsettled.count||0));
 setText("history-count",count(S.settled.length));
}
function playerLabel(name,days){const safe=esc(name);if(days==null||!Number.isFinite(Number(days)))return safe;const d=Number(days),when=d===0?"dzisiaj":d===1?"1 dzień temu":d+" dni temu";return '<span class="mto-flag" title="MTO: '+when+'" aria-label="MTO: '+when+'">✚</span> '+safe}

const edgeRules={
 zeus:{label:"Zeus",description:"VALUE ≥5 pp · WIN + dokładny wynik 2:0",edge:"RYNEK + ruch kursów u bukmacherów"}
};
function edgePick(r,key){
 const id=String(r.id??"");
 const allocation=window.__predyktorUpcomingAllocations?.[id]?.[key];
 if(!allocation)return {line:"",odds:NaN};
 const gap=Math.abs(Number(r.model_probability_a)-Number(r.market_probability_a));
 const modelFull=r.model_favorite_side==="A"?r.player_a:r.model_favorite_side==="B"?r.player_b:null;
 const shortName=name=>name?String(name).trim().split(/\s+/).filter(Boolean).at(-1):null;
 const model=shortName(modelFull);
 const line=allocation.selection||((model||"Faworyt rynku")+" WIN");
 return {line,selection:allocation.selection,odds:allocation.odds,edgeGap:gap,selectionSide:allocation.selectionSide,oddsSource:allocation.oddsSource};
}
function renderEdgeOverview(){
 const root=$("edge-persona-stats");if(!root)return;
 const keys=["zeus"];
 root.innerHTML=keys.map(key=>{
  const rule=edgeRules[key],label=rule.label,portrait="data/"+key+".png";
  return '<article class="edge-persona-card edge-persona-'+key+'"><div class="edge-persona-portrait"><img src="'+portrait+'" alt="'+label+'" loading="lazy"></div><div class="edge-persona-content"><div class="edge-persona-heading"><b>'+label+'</b></div><strong>'+rule.description+'</strong><div class="edge-result"><span>'+rule.edge+'</span></div><div class="edge-best-strategy-footer edge-best-strategy-'+key+'">Reguły selekcji · bez stawek i rozliczeń</div></div></article>';
 }).join("");
}

function warsawDayOffset(instant){
 const date=new Date(instant);if(Number.isNaN(date.getTime()))return null;
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
 const get=k=>Number(parts.find(p=>p.type===k)?.value);
 const nowParts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const now=k=>Number(nowParts.find(p=>p.type===k)?.value);
 return Math.round((Date.UTC(get("year"),get("month")-1,get("day"))-Date.UTC(now("year"),now("month")-1,now("day")))/86400000);
}
function renderPredictions(){
 const predictionsRoot=$("predictions");if(!predictionsRoot)return;
 window.__predyktorUpcomingAllocations=S.strategy&&S.strategy.allocations||{};
 const seenDaily=new Set();const dailySource=(S.date==="YESTERDAY"||S.date==="ALL"?[...S.settled,...S.predictions]:S.predictions).filter(r=>{const key=r.provider&&r.provider_match_id?String(r.provider)+":"+String(r.provider_match_id):String(r.id??[r.player_a,r.player_b,r.kickoff_utc].join("|"));if(seenDaily.has(key))return false;seenDaily.add(key);return true});
 let rows=dailySource.filter(r=>(S.tour==="ALL"||r.tour===S.tour)&&(S.date==="ALL"||warsawDayOffset(r.kickoff_utc)===(S.date==="YESTERDAY"?-1:S.date==="TODAY"?0:1))&&(!S.valueOnly||value(r))&&Math.max(Math.abs(Number(r.edge_a)||0),Math.abs(Number(r.edge_b)||0))>=0.05&&(!S.q||[r.player_a,r.player_b,r.league,r.tourney_name].join(" ").toLocaleLowerCase("pl-PL").includes(S.q)));
 const timeSort=(a,b)=>{
   const ta=new Date(a.kickoff_utc).getTime(),tb=new Date(b.kickoff_utc).getTime();
   return (Number.isFinite(ta)?ta:Infinity)-(Number.isFinite(tb)?tb:Infinity);
  };
 const hasTypes=r=>Number((edgePick(r,"zeus")||{}).odds)>1||Number((edgePick(r,"zeus_score")||{}).odds)>1;
 const edgeValue=r=>Math.max(Math.abs(Number(r.edge_a)||0),Math.abs(Number(r.edge_b)||0));
 rows.sort((a,b)=>{
  const groupOrder=Number(hasTypes(b))-Number(hasTypes(a));
  if(groupOrder)return groupOrder;
  if(S.predictionSort?.key==="edge"){
   const edgeOrder=edgeValue(a)-edgeValue(b);
   if(edgeOrder)return S.predictionSort.direction==="desc"?-edgeOrder:edgeOrder;
  }
  return timeSort(a,b);
 });
 document.querySelectorAll(".match-header [data-prediction-sort]").forEach(el=>{
  const active=S.predictionSort?.key===el.dataset.predictionSort;
  el.dataset.sortDirection=active?S.predictionSort.direction:"";
  el.classList.toggle("sort-active",active);
 });
 if(!rows.length){predictionsRoot.innerHTML='<div class="empty">Brak spotkań spełniających wybrane kryteria.</div>';return}
 const width=v=>Math.max(0,Math.min(100,Number(v||0)*100)),odds=v=>{const x=Number(v);return Number.isFinite(x)&&x>0?x.toFixed(2):"—"};
 const split=(a,b,muted=false,kind="market")=>{const pa=Math.max(0,Number(a||0)),pb=Math.max(0,Number(b||0)),total=pa+pb||1,left=pa/total*100,right=pb/total*100,side=pa>=pb?"a":"b",best=Math.max(pa,pb),label=pct(best),name=kind==="market"?"RYNEK":"MODEL";return '<div class="prob-progress prob-progress-'+kind+(muted?' market-muted':'')+'"><div class="prob-progress-track"><div class="prob-progress-fill winner-a" style="width:'+left+'%"></div><div class="prob-progress-fill winner-b" style="width:'+right+'%"></div><span class="prob-progress-label prob-progress-label-'+side+'">'+label+'</span><span class="prob-progress-name prob-progress-name-'+side+'">'+name+'</span></div></div>'};
 const personas=["zeus","zeus_score"];
 const proposal=(key,pick,r)=>{const quote=Number(pick.odds);if(!(quote>1))return "";const side=(pick.selectionSide||r.market_favorite_side)==="B"?"b":"a";const type=pick.selection||"WIN",assetKey="zeus";return '<div class="edge-pick-mini edge-pick-'+assetKey+'" tabindex="0" role="img" aria-label="'+esc(type+" · kurs "+({sts:"STS",efortuna:"eFortuna",betclic:"Betclic",lvbet:"LVBet",superbet:"Superbet",betfan:"BETFAN"}[pick.oddsSource]||String(pick.oddsSource||""))+" "+odds(quote))+'"><div class="edge-pick-flip"><div class="edge-pick-face edge-pick-front"><img src="data/'+assetKey+'.png" alt="" loading="lazy"></div><div class="edge-pick-face edge-pick-back"><span class="edge-pick-type edge-pick-name player-'+side+'">'+esc(type+" @ "+odds(quote))+'</span></div></div></div>'};
 predictionsRoot.innerHTML=rows.map(r=>{const a=Number(r.edge_a||0),b=Number(r.edge_b||0),best=Math.max(a,b);
 const settled=r.status==="settled";const picks=settled?"":personas.map(key=>proposal(key,edgePick(r,key),r)).filter(Boolean).join("");
 const proposals='<div class="strategy-proposals">'+picks+'</div>';
 const kickoff=new Date(r.kickoff_utc),validKickoff=!Number.isNaN(kickoff.getTime()),warsaw={timeZone:"Europe/Warsaw"},dateParts=validKickoff?new Intl.DateTimeFormat("en-CA",{...warsaw,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(kickoff):[],datePart=k=>dateParts.find(p=>p.type===k)?.value,currentParts=new Intl.DateTimeFormat("en-CA",{...warsaw,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()),currentPart=k=>currentParts.find(p=>p.type===k)?.value,matchDay=validKickoff?Date.UTC(Number(datePart("year")),Number(datePart("month"))-1,Number(datePart("day"))):NaN,today=Date.UTC(Number(currentPart("year")),Number(currentPart("month"))-1,Number(currentPart("day"))),dayDiff=Math.round((matchDay-today)/86400000),dateLabel=!validKickoff?"—":dayDiff===-1?"Wczoraj":dayDiff===0?"Dzisiaj":dayDiff===1?"Jutro":new Intl.DateTimeFormat("pl-PL",{...warsaw,day:"numeric",month:"short",year:"numeric"}).format(kickoff),timeLabel=validKickoff?new Intl.DateTimeFormat("pl-PL",{...warsaw,hour:"2-digit",minute:"2-digit"}).format(kickoff):"—",rawTournament=r.tourney_name||r.league||"—",tournamentLabel=String(rawTournament).replace(/^(?:(?:ATP|WTA)\s+|Challenger\s+)/i,"").trim()||rawTournament;
 const playerAvatar=name=>{const parts=String(name||"").trim().split(/\\s+/).filter(Boolean);return esc((parts.length>1?parts[0][0]+parts[parts.length-1][0]:(parts[0]||"?").slice(0,2)).toUpperCase())};
  return '<article class="match"><div class="match-info"><b class="tour-label tour-'+String(r.tour||"").toLowerCase()+'">'+esc(r.tour==="CHALLENGER"?"CHALLENGER":r.tour)+'</b><span>'+esc(tournamentLabel)+'</span><span class="match-time">'+esc(timeLabel)+(settled?' · WYNIK '+esc(r.set_score_a)+':'+esc(r.set_score_b)+' · '+esc(r.winner_name||"ROZLICZONY"):'')+'</span></div><div class="match-players"><div class="match-player-card player-a"><span class="match-player-avatar" aria-hidden="true">'+playerAvatar(r.player_a)+'</span><span class="player-name">'+playerLabel(r.player_a,r.mto_a_days_ago)+'</span></div><span class="match-player-vs">vs.</span><div class="match-player-card player-b"><span class="match-player-avatar" aria-hidden="true">'+playerAvatar(r.player_b)+'</span><span class="player-name">'+playerLabel(r.player_b,r.mto_b_days_ago)+'</span></div></div><div class="match-odds" title="Kurs otwarcia · '+esc(({sts:"STS",efortuna:"eFortuna",betclic:"Betclic"}[r.odds_bookmaker]||"NeonDB"))+' · '+dt(r.first_odds_observed_at)+'"><div class="player-line player-a"><span class="odds odds-a">'+odds(r.odds_a)+'</span></div><div class="player-line player-b"><span class="odds odds-b">'+odds(r.odds_b)+'</span></div>'+(({sts:"sts-detail.webp",efortuna:"fortuna-detail.webp",fortuna:"fortuna-detail.webp",betclic:"betclic-detail.webp",superbet:"superbet-detail.webp",lvbet:"lvbet-detail.webp",betfan:"betfan-detail.webp"})[String(r.odds_bookmaker||"").toLowerCase().replace(/[^a-z]/g,"")]?'<img class="match-row-bookmaker-logo" src="assets/bookmakers-detail/'+({sts:"sts-detail.webp",efortuna:"fortuna-detail.webp",fortuna:"fortuna-detail.webp",betclic:"betclic-detail.webp",superbet:"superbet-detail.webp",lvbet:"lvbet-detail.webp",betfan:"betfan-detail.webp"})[String(r.odds_bookmaker||"").toLowerCase().replace(/[^a-z]/g,"")]+'" alt="'+esc(({sts:"STS",efortuna:"Fortuna",fortuna:"Fortuna",betclic:"Betclic",superbet:"Superbet",lvbet:"LV BET",betfan:"Betfan"})[String(r.odds_bookmaker||"").toLowerCase().replace(/[^a-z]/g,"")]||"Bukmacher")+'" loading="lazy">':"")+'</div><div class="prob-column combined-prob-column"><div class="prob-progress-stack">'+split(r.market_probability_a,r.market_probability_b,true,"market")+split(r.model_probability_a,r.model_probability_b,false,"model")+'</div></div><div class="edge-column"><div class="edge '+(best<0?"negative":"")+'">'+(best>=0?"+":"")+(best*100).toFixed(1)+' pp</div></div>'+proposals+'</article>'}).join("");
}
function renderOutcomes(){
 const v=S.stats&&S.stats.match_intelligence&&S.stats.match_intelligence.overall||{};
 $("both").textContent=count(v.value_count?Math.max(0,v.value_count-v.value_model_only-v.value_market_only-v.value_both_wrong):0);
 $("model-only").textContent=count(v.value_model_only||0);
 $("market-only").textContent=count(v.value_market_only||0);
 $("both-wrong").textContent=count(v.value_both_wrong||0);
 $("disagreements").textContent=count(v.value_count||0);
 $("model-disagree-acc").textContent=pct(v.value_model_accuracy);
 $("market-disagree-acc").textContent=pct(v.value_market_accuracy);
}
function renderSets(){
 const root=$("intel-content"),all=S.stats&&S.stats.match_intelligence;
 if(!all){root.innerHTML='<div class="empty">Brak analityki. Dane pojawią się po kolejnym eksporcie pipeline.</div>';return}
 const key=S.analyticsTour||"overall",data=key==="overall"?all.overall:(all.by_tour||{})[key];
 if(!data||!data.sample_size){$("intel-sample").textContent="0 meczów";root.innerHTML='<div class="empty">Brak rozliczonych spotkań dla wybranego touru.</div>';return}
 const pct=v=>v==null?"—":(Number(v)*100).toFixed(1)+"%";
 const num=v=>Number(v||0).toLocaleString("pl-PL");
 const topScore=obj=>{const entries=Object.entries(obj||{}).sort((a,b)=>b[1]-a[1]);return entries.length?entries[0][0]+" · "+num(entries[0][1]):"—"};
 const outcomes=data.outcomes||{},configs=data.configurations||{};
 $("intel-sample").textContent=num(data.sample_size)+" meczów";
 const cards=[["VALUE · MECZE",num(data.value_count),pct(data.value_rate)+" wszystkich rozliczonych","#4de0ad"],["VALUE · 3 SETY",num(data.value_three_set_count),pct(data.value_three_set_rate)+" spotkań VALUE","#61b6ff"],["MODEL TRAFIA",num(data.value_model_correct),pct(data.value_model_accuracy)+" w VALUE","#61b6ff"],["RYNEK TRAFIA",num(data.value_market_correct),pct(data.value_market_accuracy)+" w VALUE","#f0b66c"]];
 let out='<div class="intel-kpis">'+cards.map(c=>'<article><small>'+c[0]+'</small><strong style="color:'+c[3]+'">'+c[1]+'</strong><span>'+c[2]+'</span></article>').join("")+'</div>';
 out+='<div class="intel-block"><div class="intel-heading"><div><b>Gdy pojawia się VALUE</b><small>Rozbieżne wskazania · A/B oznacza stronę faworyta</small></div><span>3-setowe / próba</span></div><div class="table-scroll"><table class="intel-table"><thead><tr><th>Model / rynek</th><th>Mecze</th><th>3 sety</th><th>Model fav. 2:0</th><th>Model fav. 2:1</th><th>Rynek fav. 2:0</th><th>Rynek fav. 2:1</th><th>Trafił model</th><th>Trafił rynek</th><th>Obaj błędnie</th></tr></thead><tbody>'+["A/A","B/B","A/B","B/A"].map(k=>{const x=configs[k]||{};return '<tr><td><b class="config-chip">'+k+'</b></td><td>'+num(x.count)+'</td><td>'+num(x.three_set_count)+' <span class="muted">('+pct(x.three_set_rate)+')</span></td><td>'+num((x.model_favorite_scores||{})["2:0"])+'</td><td>'+num((x.model_favorite_scores||{})["2:1"])+'</td><td>'+num((x.market_favorite_scores||{})["2:0"])+'</td><td>'+num((x.market_favorite_scores||{})["2:1"])+'</td><td class="good">'+num(x.model_correct)+'</td><td class="market-cell">'+num(x.market_correct)+'</td><td class="bad">'+num(x.both_wrong_count)+'</td></tr>'}).join("")+'</tbody></table></div><p class="hint">A/A i B/B oznaczają zgodnych faworytów. A/B i B/A to VALUE — model i rynek wskazują różne strony. Procenty liczone są w obrębie konfiguracji.</p></div>';
 out+='<div class="intel-columns"><div class="intel-block"><div class="intel-heading"><div><b>Co dzieje się, gdy wskazania…</b><small>Wyniki w czterech scenariuszach</small></div></div><div class="outcome-list">'+[["both_correct","Obaj trafili"],["model_only_correct","Tylko model"],["market_only_correct","Tylko rynek"],["both_wrong","Obaj się pomylili"]].map(([k,label])=>{const x=outcomes[k]||{};return '<div class="outcome-row"><div><b>'+label+'</b><small>'+num(x.count)+' meczów · '+num(x.three_set_count)+' trzysetowych ('+pct(x.three_set_rate)+')</small></div><strong>'+topScore(x.scores)+'</strong></div>'}).join("")+'</div></div>';
 out+='<div class="intel-block"><div class="intel-heading"><div><b>Wynik zwycięzcy</b><small>Bez względu na to, czy wygrał A czy B</small></div></div><div class="score-tiles">'+["2:0","2:1"].map(k=>'<div><strong>'+num((data.winner_score_distribution||{})[k])+'</strong><small>Wygrana '+k+'</small></div>').join("")+'</div><div class="score-tiles secondary">'+["upset_0:2","upset_1:2"].map(k=>'<div><strong>'+num((data.model_favorite_score_distribution||{})[k])+'</strong><small>'+(k==="upset_0:2"?"Faworyt modelu przegrywa 0:2":"Faworyt modelu przegrywa 1:2")+'</small></div>').join("")+'</div></div></div>';
 out+='<div class="intel-block"><div class="intel-heading"><div><b>Najczęstsze wyniki w pomyłkach</b><small>Porównanie błędnych wskazań z rezultatem</small></div></div><div class="mistake-grid">'+[["model_only_correct","Model miał rację"],["market_only_correct","Rynek miał rację"],["both_wrong","Obaj się mylili"]].map(([k,label])=>{const x=outcomes[k]||{};return '<div><small>'+label+'</small><strong>'+topScore(x.scores)+'</strong><span>'+num(x.count)+' spotkań</span></div>'}).join("")+'</div></div>';
 root.innerHTML=out;
}
function renderTours(){const tours=S.stats&&S.stats.by_tour||{};$("tour-stats").innerHTML=["ATP","WTA","CHALLENGER"].map(t=>{const x=tours[t]||{};return '<tr><td><b>'+t+'</b></td><td>'+count(x.settled||0)+'</td><td>'+pct(x.model_accuracy)+'</td><td>'+pct(x.market_accuracy)+'</td><td>'+count(x.disagreements||0)+'</td><td>'+(x.model_brier_score==null?"—":Number(x.model_brier_score).toFixed(3))+'</td><td>'+(x.market_brier_score==null?"—":Number(x.market_brier_score).toFixed(3))+'</td></tr>'}).join("")}
function renderUnsettled(){const u=S.unsettled||{},entries=Object.entries(u.by_reason||{}).sort((a,b)=>b[1]-a[1]);$("reasons").innerHTML=entries.length?entries.map(([k,v])=>'<div class="reason"><span>'+esc(reasons[k]||k.replaceAll("_"," "))+'</span><b>'+count(v)+'</b></div>').join(""):'<div class="empty">Brak nierozliczonych spotkań.</div>';const rows=u.predictions||[];$("unsettled-rows").innerHTML=rows.length?rows.map(r=>'<tr><td><b>'+esc(r.player_a)+' vs '+esc(r.player_b)+'</b></td><td>'+esc(r.tour)+' · '+esc(r.league||"—")+'</td><td class="bad">'+esc(reasons[r.settlement_reason]||r.settlement_reason||"—")+'</td><td>'+count(r.settlement_attempts)+'</td><td>'+dt(r.last_checked_at)+'</td><td>'+Number(r.hours_since_kickoff||0).toFixed(1)+' h</td></tr>').join(""):'<tr><td colspan="6" class="empty">Brak nierozliczonych meczów.</td></tr>'}
function renderHistory(){const rows=S.settled;if(!rows.length){$("history-rows").innerHTML='<tr><td colspan="7" class="empty">Brak historii.</td></tr>';return}$("history-rows").innerHTML=rows.slice(0,200).map(r=>'<tr><td><b>'+esc(r.player_a)+' vs '+esc(r.player_b)+'</b><br><span class="sub">'+day(r.match_date)+'</span></td><td>'+esc(r.tour)+'</td><td>'+esc(r.set_score_a)+':'+esc(r.set_score_b)+'</td><td>'+esc(r.winner_name||"—")+'</td><td class="'+(r.model_correct?"good":"bad")+'">'+(r.model_correct?"TRAFIONY":"BŁĘDNY")+'</td><td class="'+(r.market_correct?"good":"bad")+'">'+(r.market_correct?"TRAFIONY":"BŁĘDNY")+'</td><td>'+esc(relations[r.model_market_relation]||"—")+'</td></tr>').join("")}
function renderTypes(){
 const root=$("types-grid");if(!root)return;
 const rows=buildTypeRows(S.predictions,S.strategy&&S.strategy.allocations||{});
 if(!rows.length){root.innerHTML='<div class="empty types-empty">Brak typów spełniających reguły strategii.</div>';return}
 root.innerHTML=rows.map(item=>{
  const {key,match,odds,date,time,selection,oddsSource,strategyKey}=item;
  const tour=match.tour==="CHALLENGER"?"CHALLENGER":String(match.tour||"TENNIS").toUpperCase();
  const tournament=String(match.tourney_name||match.league||"Turniej").replace(/^(?:(?:ATP|WTA)\\s+|Challenger\\s+)/i,"").trim();
  const meta=[tour,tournament].filter(Boolean).join(" · ");
  const bookmaker=({sts:"STS",efortuna:"eFortuna",betclic:"Betclic"})[oddsSource]||String(oddsSource||"").toUpperCase()||"—";
  const side=String(item.selectionSide||"A")==="B"?"B":"A";
  const matchId=String(match.id??match.match_id??[match.player_a,match.player_b,match.kickoff_utc].join("|"))+":"+String(strategyKey||key);
  const selected=S.coupon.some(p=>String(p.matchId)===matchId);
  const risk=key==="zeus"?"ŚREDNIE RYZYKO":"PODWYŻSZONE RYZYKO";
  return '<article class="type-card type-card-'+key+'">'+
   '<header class="type-card-top"><div class="type-card-heading"><span class="type-card-kicker">'+esc(meta)+'</span><span class="type-date">'+esc(date)+(time?" · "+esc(time):"")+'</span></div><div class="type-card-badges"><b class="type-strategy-label">'+esc(edgeRules[key].label)+'</b><span class="type-risk '+(key==="zeus"?"type-risk-medium":"type-risk-high")+'">'+risk+'</span></div></header>'+
   '<div class="type-match"><b>'+esc(match.player_a)+' <span class="type-vs">VS</span> '+esc(match.player_b)+'</b></div>'+
   '<div class="type-pick-row"><div class="type-pick-copy"><span class="type-pick-label">REKOMENDOWANY TYP</span><strong>'+esc(selection)+'</strong><small>'+esc(bookmaker)+'</small></div>'+
   '<button type="button" class="type-odds-button'+(selected?" is-in-coupon":"")+'" data-coupon-match="'+esc(matchId)+'" data-coupon-side="'+side+'" data-coupon-player-a="'+esc(match.player_a)+'" data-coupon-player-b="'+esc(match.player_b)+'" data-coupon-selection="'+esc(selection)+'" data-coupon-tournament="'+esc(meta)+'" data-coupon-bookmaker="'+esc(bookmaker)+'" data-coupon-odds="'+odds.toFixed(2)+'" aria-pressed="'+String(selected)+'" title="Dodaj typ do kuponu"><span>KURS</span><strong>'+odds.toFixed(2)+'</strong><small>'+(selected?"W KUPONIE":"+ DODAJ")+'</small></button></div>'+
   '<section class="type-analysis" aria-label="Analiza typu"><div class="type-analysis-heading"><span class="type-analysis-icon">⌁</span><b>ANALIZA</b><span class="type-analysis-status">MODUŁ W PRZYGOTOWANIU</span></div><p>Miejsce na przyszłe uzasadnienie wyboru: forma zawodników, statystyki, nawierzchnia, historia bezpośrednich spotkań i ocena modelu.</p></section>'+
  '</article>';
 }).join("");
 refreshCouponSelections();
}
function safeRenderSection(name,fn){try{fn()}catch(error){console.error("[PREDYKTOR] render section failed:",name,error);if(name==="types"){const root=$("types-grid");if(root)root.innerHTML='<div class="empty types-empty">Nie udało się wyświetlić typów. Szczegóły zapisano w konsoli.</div>';}}}
function render(){
 renderCoupon();renderSidebarStats();safeRenderSection("types",renderTypes);safeRenderSection("summary",renderSummary);safeRenderSection("strategy-stats",renderEdgeOverview);safeRenderSection("predictions",renderPredictions);safeRenderSection("tours",renderTours);safeRenderSection("unsettled",renderUnsettled);safeRenderSection("history",renderHistory);if(typeof renderDuel==="function")safeRenderSection("duel",renderDuel)}
const sidebarNavButtons=document.querySelectorAll(".sport-sidebar [data-sport],.sport-sidebar [data-tab],.sport-sidebar [data-favorite-filter]");
const setSidebarActive=button=>{sidebarNavButtons.forEach(item=>item.classList.toggle("active",item.matches("[data-favorite-filter]")?Boolean(S.favoriteOnly):item===button));};
document.querySelectorAll("[data-bf-tour]").forEach(control=>control.addEventListener(control.tagName==="SELECT"?"change":"click",()=>{S.betfanTour=control.tagName==="SELECT"?control.value:control.dataset.bfTour;document.querySelectorAll("[data-bf-tour]").forEach(item=>{if(item.tagName==="SELECT")item.value=S.betfanTour;else item.classList.toggle("active",item.dataset.bfTour===S.betfanTour)});S.sport="TENNIS";document.body.classList.remove("tennis-sidebar-open");S.view="upcoming";const tennisButton=document.querySelector('.sport-sidebar [data-sport="TENNIS"]');if(tennisButton)setSidebarActive(tennisButton);setMainTab("upcoming");persistSessionState();renderBetfanUpcoming();renderBetfanUpcoming("betfan-value-list")}));
document.querySelectorAll("[data-bf-day]").forEach(control=>control.addEventListener("click",()=>{S.matchDay=control.dataset.bfDay;document.querySelectorAll("[data-bf-day]").forEach(item=>{item.classList.toggle("active",item.dataset.bfDay===S.matchDay);item.setAttribute("aria-selected",String(item.dataset.bfDay===S.matchDay))});persistSessionState();renderBetfanUpcoming();renderBetfanUpcoming("betfan-value-list");renderBetfanUpcoming("betfan-favorites-list",true)}));
document.querySelectorAll("[data-favorite-filter]").forEach(button=>button.addEventListener("click",()=>{S.favoriteOnly=!S.favoriteOnly;document.querySelectorAll("[data-favorite-filter]").forEach(item=>{item.classList.toggle("active",S.favoriteOnly);item.setAttribute("aria-pressed",String(S.favoriteOnly))});if(button.closest(".sport-sidebar")){S.sport="TENNIS";S.view="upcoming";const tennisButton=document.querySelector('.sport-sidebar [data-sport="TENNIS"]');if(tennisButton)setSidebarActive(tennisButton);setMainTab("upcoming");persistSessionState()}renderBetfanUpcoming();}));
 document.querySelectorAll("[data-bf-segment]").forEach(b=>b.addEventListener("click",()=>{if(b.disabled)return;S.betfanSegment=S.betfanSegment===b.dataset.bfSegment?"ALL":b.dataset.bfSegment;document.querySelectorAll("[data-bf-segment]").forEach(x=>x.classList.toggle("active",x.dataset.bfSegment===S.betfanSegment));S.sport="TENNIS";S.view="upcoming";const tennisButton=document.querySelector('.sport-sidebar [data-sport="TENNIS"]');if(tennisButton)setSidebarActive(tennisButton);setMainTab("upcoming");persistSessionState();renderBetfanUpcoming();renderBetfanUpcoming("betfan-value-list")}));
const setMainTab=tab=>{document.querySelectorAll(".tab-content").forEach(panel=>panel.classList.toggle("active",panel.id==="tab-"+tab));};
document.querySelectorAll(".topbar-nav [data-main-tab]").forEach(button=>button.addEventListener("click",()=>{
 const tab=button.dataset.mainTab;
 S.view=tab;
 document.querySelectorAll(".topbar-nav [data-main-tab]").forEach(item=>item.classList.toggle("active",item===button));
 setMainTab(tab);
 persistSessionState();
}));

document.querySelectorAll(".sport-sidebar [data-sport]").forEach(b=>b.addEventListener("click",()=>{
 // Tennis selection no longer opens a secondary dropdown rail.
 document.body.classList.remove("tennis-sidebar-open");
 setSidebarActive(b);
 S.sport=b.dataset.sport;
 S.view="upcoming";
 setMainTab("upcoming");
 persistSessionState();
 const list=$("betfan-upcoming-list");
 if(!list)return;
 if(S.sport==="TENNIS"){renderBetfanUpcoming();renderBetfanUpcoming("betfan-value-list");}
 else list.innerHTML='<div class="empty">'+(S.sport==="FOOTBALL"?"Oferta piłkarska zostanie wyświetlona tutaj po podłączeniu źródła meczów.":"Oferta tej dyscypliny zostanie podłączona w kolejnym etapie.")+'</div>';
}));
document.querySelectorAll(".sport-sidebar [data-tab]").forEach(b=>b.addEventListener("click",()=>{
 setSidebarActive(b);
 S.view=b.dataset.tab;
 setMainTab(S.view);
document.querySelectorAll(".topbar-nav [data-main-tab]").forEach(button=>button.classList.toggle("active",button.dataset.mainTab===S.view));
 persistSessionState();
}));

// Przywróć wybór zakładki i filtrów z bieżącej karty przeglądarki.
const restoredNavButton=document.querySelector(S.view==="upcoming"?'.sport-sidebar [data-sport="'+S.sport+'"]':'.sport-sidebar [data-tab="'+S.view+'"]');
if(restoredNavButton)setSidebarActive(restoredNavButton);
setMainTab(S.view);
document.querySelectorAll(".topbar-nav [data-main-tab]").forEach(button=>button.classList.toggle("active",button.dataset.mainTab===S.view));
 document.body.classList.remove("tennis-sidebar-open");
document.querySelectorAll("[data-bf-tour]").forEach(b=>{if(b.tagName==="SELECT")b.value=S.betfanTour;else b.classList.toggle("active",b.dataset.bfTour===S.betfanTour)});
document.querySelectorAll("[data-bf-day]").forEach(b=>{b.classList.toggle("active",b.dataset.bfDay===S.matchDay);b.setAttribute("aria-selected",String(b.dataset.bfDay===S.matchDay))});
document.querySelectorAll("[data-bf-segment]").forEach(b=>b.classList.toggle("active",b.dataset.bfSegment===S.betfanSegment));
 document.querySelectorAll("[data-favorite-filter]").forEach(b=>{b.classList.toggle("active",S.favoriteOnly);b.setAttribute("aria-pressed",String(S.favoriteOnly))});
if(S.view==="upcoming"&&S.sport!=="TENNIS"){
 const upcomingList=$("betfan-upcoming-list");
 if(upcomingList)upcomingList.innerHTML='<div class="empty">'+(S.sport==="FOOTBALL"?"Oferta piłkarska zostanie wyświetlona tutaj po podłączeniu źródła meczów.":"Oferta tej dyscypliny zostanie podłączona w kolejnym etapie.")+'</div>';
}
persistSessionState();

// Sidebar navigation is fixed and non-expandable.
function parseCSV(text){const rows=[];let row=[],cell="",quoted=false;for(let i=0;i<text.length;i++){const c=text[i],next=text[i+1];if(c==='"'&&quoted&&next==='"'){cell+='"';i++}else if(c==='"')quoted=!quoted;else if(c===","&&!quoted){row.push(cell);cell=""}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&next==="\n")i++;row.push(cell);cell="";if(row.some(x=>x.trim()))rows.push(row);row=[]}else cell+=c}row.push(cell);if(row.some(x=>x.trim()))rows.push(row);if(rows.length<2)return[];const h=rows[0].map(x=>x.trim().replace(/^\uFEFF/,""));return rows.slice(1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??""])))}
async function importFile(file){const raw=await file.text();let rows=file.name.toLowerCase().endsWith(".json")?JSON.parse(raw):parseCSV(raw);if(!Array.isArray(rows))rows=rows.predictions||rows.matches||[];S.predictions=rows.map(r=>({...r,tour:String(r.tour||"").toUpperCase(),model_probability_a:n(r.model_probability_a),model_probability_b:n(r.model_probability_b),market_probability_a:n(r.market_probability_a),market_probability_b:n(r.market_probability_b)}));renderPredictions();$("pending-count").textContent=count(S.predictions.length)+" zaimportowanych"}
document.querySelectorAll("[data-intel-tour]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-intel-tour]").forEach(x=>x.classList.remove("active"));b.classList.add("active");S.analyticsTour=b.dataset.intelTour;renderSets()}));
document.querySelectorAll("[data-date]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-date]").forEach(x=>x.classList.remove("active"));b.classList.add("active");S.date=b.dataset.date;renderPredictions()}));
document.querySelectorAll("[data-tour]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-tour]").forEach(x=>x.classList.remove("active"));b.classList.add("active");S.tour=b.dataset.tour;renderPredictions()}));
const predictionSearch=$("search");if(predictionSearch)predictionSearch.addEventListener("input",e=>{S.q=e.target.value.toLocaleLowerCase("pl-PL");renderPredictions()});const valueOnly=$("value-only");if(valueOnly)valueOnly.addEventListener("change",e=>{S.valueOnly=e.target.checked;renderPredictions()});document.querySelectorAll('.match-header [data-prediction-sort="edge"]').forEach(el=>{
  const activate=()=>{
   const direction=S.predictionSort?.key==="edge"&&S.predictionSort.direction==="asc"?"desc":"asc";
   S.predictionSort={key:"edge",direction};
   renderPredictions();
  };
  el.addEventListener("click",activate);
  el.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();activate()}});
 });
 const refreshButton=$("refresh");if(refreshButton)refreshButton.addEventListener("click",load);
const fileInput=$("file-input");if(fileInput)fileInput.addEventListener("change",async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;try{await importFile(f);$("updated").textContent="Import: "+f.name}catch(err){alert("Błąd importu: "+err.message)}finally{e.target.value=""}});
load();
window.setInterval(()=>{if(document.visibilityState!=="hidden")load();},5*60*1000);
