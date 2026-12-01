"use strict";
(function(){
  const S={predictions:[],settled:[],stats:null,unsettled:null,discipline:"ALL",date:"TODAY",q:"",valueOnly:false,sort:null};
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num=v=>Number(v||0).toLocaleString("pl-PL");
  const pct=v=>v==null||!Number.isFinite(Number(v))?"—":(Number(v)*100).toFixed(1)+"%";
  const dt=v=>{if(!v)return"—";const d=new Date(v);return Number.isNaN(d.getTime())?esc(v):new Intl.DateTimeFormat("pl-PL",{dateStyle:"medium",timeStyle:"short"}).format(d)};
  const day=v=>{if(!v)return"—";const d=new Date(String(v).slice(0,10)+"T12:00:00Z");return Number.isNaN(d.getTime())?esc(v):new Intl.DateTimeFormat("pl-PL",{dateStyle:"medium"}).format(d)};
  const reasons={awaiting_result:"Oczekiwanie na wynik",nonstandard_or_incomplete_result:"Wynik niepełny / walkower / krecz",player_pair_not_found:"Nie znaleziono pary",date_mismatch:"Niezgodna data",ambiguous_match:"Niejednoznaczne dopasowanie",score_missing:"Brak wyniku",score_unparseable:"Nieczytelny wynik",winner_identity_mismatch:"Niezgodność zwycięzcy",archive_not_available:"Brak archiwum"};
  const relations={both_correct:"Obaj trafili",model_only_correct:"Tylko model",market_only_correct:"Tylko rynek",both_wrong:"Obaj nietrafieni"};
  async function json(file,fallback){try{const r=await fetch("data/badminton/"+file+"?v="+Date.now(),{cache:"no-store"});if(!r.ok)return fallback;return await r.json()}catch{return fallback}}
  async function load(){
    const [p,s,u,h]=await Promise.all([
      json("predictions.json",{predictions:[]}),json("stats.json",null),
      json("unsettled.json",{count:0,by_reason:{},predictions:[]}),
      json("settled.json",{count:0,matches:[]})
    ]);
    S.predictions=Array.isArray(p.predictions)?p.predictions:[];
    S.stats=s;S.unsettled=u;S.settled=Array.isArray(h.matches)?h.matches:[];
    const stamp=s&&s.generated_at||p.generated_at;
    $("badminton-updated").textContent=stamp?"Aktualizacja: "+dt(stamp):"Aktualizacja: —";
    render();
  }
  function warsawOffset(value){
    const d=new Date(value);if(Number.isNaN(d.getTime()))return null;
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);
    const get=(p,k)=>Number(p.find(x=>x.type===k)?.value);
    const now=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    return Math.round((Date.UTC(get(parts,"year"),get(parts,"month")-1,get(parts,"day"))-Date.UTC(get(now,"year"),get(now,"month")-1,get(now,"day")))/86400000);
  }
  function value(r){return !!r.model_favorite_side&&!!r.market_favorite_side&&r.model_favorite_side!==r.market_favorite_side}
  function split(a,b,kind){
    if(a==null||b==null||!Number.isFinite(Number(a))||!Number.isFinite(Number(b)))return '<div class="prob-progress prob-progress-'+kind+' market-muted"><div class="prob-progress-track"><span class="prob-progress-label prob-progress-label-a">—</span><span class="prob-progress-name prob-progress-name-a">'+(kind==="market"?"RYNEK":"MODEL")+'</span></div></div>';
    const pa=Math.max(0,Number(a)),pb=Math.max(0,Number(b)),total=pa+pb||1,left=pa/total*100,right=pb/total*100,side=pa>=pb?"a":"b";
    return '<div class="prob-progress prob-progress-'+kind+'"><div class="prob-progress-track"><div class="prob-progress-fill winner-a" style="width:'+left+'%"></div><div class="prob-progress-fill winner-b" style="width:'+right+'%"></div><span class="prob-progress-label prob-progress-label-'+side+'">'+pct(Math.max(pa,pb))+'</span><span class="prob-progress-name prob-progress-name-'+side+'">'+(kind==="market"?"RYNEK":"MODEL")+'</span></div></div>';
  }
  function renderPredictions(){
    const seen=new Set();
    const source=(S.date==="YESTERDAY"||S.date==="ALL")?[...S.settled,...S.predictions]:S.predictions;
    let rows=source.filter(r=>{
      const key=r.provider&&r.provider_match_id?String(r.provider)+":"+String(r.provider_match_id):String(r.id??[r.player_a,r.player_b,r.kickoff_utc].join("|"));
      if(seen.has(key))return false;seen.add(key);
      const discipline=String(r.discipline||r.tour||"").toUpperCase();
      return (S.discipline==="ALL"||discipline===S.discipline)
        &&(S.date==="ALL"||warsawOffset(r.kickoff_utc)===(S.date==="YESTERDAY"?-1:S.date==="TODAY"?0:1))
        &&(!S.valueOnly||value(r))
        &&(!S.q||[r.player_a,r.player_b,r.tournament,r.league].join(" ").toLocaleLowerCase("pl-PL").includes(S.q));
    });
    rows.sort((a,b)=>{
      if(S.sort?.key==="edge"){
        const ea=Math.max(Math.abs(Number(a.edge_a)||0),Math.abs(Number(a.edge_b)||0));
        const eb=Math.max(Math.abs(Number(b.edge_a)||0),Math.abs(Number(b.edge_b)||0));
        if(ea!==eb)return S.sort.direction==="desc"?eb-ea:ea-eb;
      }
      return new Date(a.kickoff_utc)-new Date(b.kickoff_utc);
    });
    const root=$("badminton-predictions");
    if(!rows.length){root.innerHTML='<div class="empty">Brak spotkań spełniających wybrane kryteria.</div>';return}
    const odds=v=>{const x=Number(v);return Number.isFinite(x)&&x>0?x.toFixed(2):"—"};
    root.innerHTML=rows.map(r=>{
      const a=Number(r.edge_a||0),b=Number(r.edge_b||0),best=Math.max(a,b);
      const kickoff=new Date(r.kickoff_utc),valid=!Number.isNaN(kickoff.getTime());
      const dateLabel=valid?new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"short"}).format(kickoff):"—";
      const timeLabel=valid?new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",minute:"2-digit"}).format(kickoff):"—";
      const discipline=String(r.discipline||r.tour||"").toUpperCase();
      const settled=r.status==="settled";
      const tournament=r.tournament||r.tourney_name||r.league||"—";
      return '<article class="match"><div class="match-info"><b class="tour-label tour-'+esc(discipline.toLowerCase())+'">'+esc(discipline)+'</b><span>'+esc(tournament)+'</span><span class="match-date-time">'+esc(timeLabel)+' '+esc(dateLabel)+(settled?' · WYNIK '+esc(r.games_a)+':'+esc(r.games_b):'')+'</span></div><div class="match-players"><div class="player-line player-a"><span class="player-name">'+esc(r.player_a)+'</span></div><div class="player-line player-b"><span class="player-name">'+esc(r.player_b)+'</span></div></div><div class="match-odds"><div class="player-line player-a"><span class="odds odds-a">'+odds(r.odds_a)+'</span></div><div class="player-line player-b"><span class="odds odds-b">'+odds(r.odds_b)+'</span></div></div><div class="prob-column combined-prob-column"><div class="prob-progress-stack">'+split(r.market_probability_a,r.market_probability_b,"market")+split(r.model_probability_a,r.model_probability_b,"model")+'</div></div><div class="edge-column"><div class="edge '+(best<0?"negative":"")+'">'+(Number.isFinite(best)?(best>=0?"+":"")+(best*100).toFixed(1)+" pp":"—")+'</div></div><div class="strategy-proposals"><span class="pill">'+esc(r.model_name||"Model")+'</span></div></article>';
    }).join("");
  }
  function renderSummary(){
    const o=S.stats&&S.stats.overall||{};
    $("badminton-total").textContent=num(S.stats&&S.stats.total_predictions!=null?S.stats.total_predictions:S.predictions.length+Number(o.settled||0));
    $("badminton-settled").textContent=num(o.settled||0);
    $("badminton-model-acc").textContent=pct(o.model_accuracy);
    $("badminton-market-acc").textContent=pct(o.market_accuracy);
    $("badminton-model-correct").textContent=num(o.model_correct||0)+" trafnych wskazań";
    $("badminton-unsettled").textContent=num(S.unsettled&&S.unsettled.count||0);
    $("badminton-pending-count").textContent=num(S.predictions.length)+" spotkań";
    $("badminton-unsettled-pill").textContent=num(S.unsettled&&S.unsettled.count||0);
    $("badminton-history-count").textContent=num(S.settled.length);
  }
  function renderDisciplineStats(){
    const by=S.stats&&S.stats.by_discipline||{};
    $("badminton-discipline-stats").innerHTML=["MS","WS"].map(d=>{
      const x=by[d]||{};
      return '<tr><td><b>'+d+'</b></td><td>'+num(x.settled||0)+'</td><td>'+pct(x.model_accuracy)+'</td><td>'+pct(x.market_accuracy)+'</td><td>'+num(x.disagreements||0)+'</td><td>'+(x.model_brier_score==null?"—":Number(x.model_brier_score).toFixed(3))+'</td><td>'+(x.market_brier_score==null?"—":Number(x.market_brier_score).toFixed(3))+'</td></tr>';
    }).join("");
  }
  function renderUnsettled(){
    const u=S.unsettled||{},entries=Object.entries(u.by_reason||{}).sort((a,b)=>b[1]-a[1]);
    $("badminton-reasons").innerHTML=entries.length?entries.map(([k,v])=>'<div class="reason"><span>'+esc(reasons[k]||k.replaceAll("_"," "))+'</span><b>'+num(v)+'</b></div>').join(""):'<div class="empty">Brak nierozliczonych spotkań.</div>';
    const rows=u.predictions||[];
    $("badminton-unsettled-rows").innerHTML=rows.length?rows.map(r=>'<tr><td><b>'+esc(r.player_a)+' vs '+esc(r.player_b)+'</b></td><td>'+esc(r.discipline||"—")+' · '+esc(r.tournament||r.league||"—")+'</td><td class="bad">'+esc(reasons[r.settlement_reason]||r.settlement_reason||"—")+'</td><td>'+num(r.settlement_attempts)+'</td><td>'+dt(r.last_checked_at)+'</td><td>'+Number(r.hours_since_kickoff||0).toFixed(1)+' h</td></tr>').join(""):'<tr><td colspan="6" class="empty">Brak nierozliczonych spotkań.</td></tr>';
  }
  function renderHistory(){
    const rows=S.settled;
    $("badminton-history-rows").innerHTML=rows.length?rows.slice(0,200).map(r=>{
      const model=!!r.model_correct,market=!!r.market_correct;
      const relation=model&&market?"both_correct":model?"model_only_correct":market?"market_only_correct":"both_wrong";
      return '<tr><td><b>'+esc(r.player_a)+' vs '+esc(r.player_b)+'</b><br><span class="sub">'+day(r.match_date||r.kickoff_utc)+'</span></td><td>'+esc(r.discipline||"—")+'</td><td>'+esc(r.games_a)+':'+esc(r.games_b)+'</td><td>'+esc(r.winner_name||"—")+'</td><td class="'+(model?"good":"bad")+'">'+(model?"TRAFIONY":"BŁĘDNY")+'</td><td class="'+(market?"good":"bad")+'">'+(market?"TRAFIONY":"BŁĘDNY")+'</td><td>'+esc(relations[relation])+'</td></tr>';
    }).join(""):'<tr><td colspan="7" class="empty">Brak historii.</td></tr>';
  }
  function render(){renderSummary();renderPredictions();renderDisciplineStats();renderUnsettled();renderHistory()}
  document.querySelectorAll("[data-badminton-tab]").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll("[data-badminton-tab]").forEach(x=>x.classList.toggle("active",x===b));
    document.querySelectorAll("#sport-badminton .tab-content").forEach(x=>x.classList.toggle("active",x.id==="badminton-tab-"+b.dataset.badmintonTab));
  }));
  document.querySelectorAll("[data-badminton-date]").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll("[data-badminton-date]").forEach(x=>x.classList.toggle("active",x===b));S.date=b.dataset.badmintonDate;renderPredictions();
  }));
  document.querySelectorAll("[data-badminton-discipline]").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll("[data-badminton-discipline]").forEach(x=>x.classList.toggle("active",x===b));S.discipline=b.dataset.badmintonDiscipline;renderPredictions();
  }));
  $("badminton-search").addEventListener("input",e=>{S.q=e.target.value.toLocaleLowerCase("pl-PL");renderPredictions()});
  $("badminton-value-only").addEventListener("change",e=>{S.valueOnly=e.target.checked;renderPredictions()});
  const sort=document.querySelector('[data-badminton-sort="edge"]');
  const activate=()=>{S.sort={key:"edge",direction:S.sort?.direction==="asc"?"desc":"asc"};renderPredictions()};
  sort.addEventListener("click",activate);sort.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate()}});
  load();
})();