"use strict";
function renderDuel(){
 const data=window.__predyktorStrategy||{};
 const results=data.stats||{};
 const keys=["hades","zeus","hera"];
 const rules={
  hades:{label:"Hades",stake:100,condition:"3 sety",edge:"EDGE 5–15 pp",stakeMode:"Progresja niezależna ×2 po porażce",oddsNote:"Kurs 2,30 — założenie symulacyjne"},
  zeus:{label:"Zeus",stake:50,condition:"Modelowy faworyt 2:0",edge:"EDGE 15–25 pp",stakeMode:"Flat stake",oddsNote:"Kurs 4,00 — założenie symulacyjne"},
  hera:{label:"Hera",stake:100,condition:"Modelowy faworyt wygra",edge:"EDGE 5–25 pp",stakeMode:"Progresja niezależna ×2 po porażce",oddsNote:"Kurs zwycięzcy"}
 };
 const fmt=v=>Number(v||0).toLocaleString("pl-PL",{minimumFractionDigits:2,maximumFractionDigits:2});
 const signed=v=>(Number(v)>0?"+":"")+fmt(v);
 const esc=v=>String(v??"—").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const pct=v=>v==null?"—":(Number(v)*100).toFixed(1)+"%";
 const root=document.getElementById("duel-content");
 if(!root)return;
 const normalized=Object.fromEntries(keys.map(k=>[k,results[k]||{profit:0,turnover:0,wins:0,placed:0,accuracy:0,roi:null,bankroll:1000,starting_bankroll:1000,history:[0],items:[],pending:0,activePaths:0,lossStreak:0}]));
 const allBets=Array.isArray(data.bets)?data.bets:[];
 const matchMap=new Map();
 for(const bet of allBets){
  const id=String(bet.provider_match_id||bet.id);
  if(!matchMap.has(id))matchMap.set(id,{r:bet,items:{}});
  matchMap.get(id).items[bet.strategy]=bet;
 }
 const latest=[...matchMap.values()].sort((a,b)=>new Date(b.r.kickoff_utc||b.r.match_date)-new Date(a.r.kickoff_utc||a.r.match_date));
 const chart=(key,res,detail=false)=>{
  const values=Array.isArray(res.history)&&res.history.length?res.history:[0];
  const w=700,h=210,left=detail?48:62,right=14,top=14,bottom=detail?25:35,plotW=w-left-right,plotH=h-top-bottom;
  const min=Math.min(0,...values),max=Math.max(0,...values),pad=(max-min)*.12||100,lo=detail?Math.floor((min-pad)/300)*300:min-pad,hi=detail?Math.ceil((max+pad)/300)*300:max+pad,range=hi-lo||1;
  const x=i=>left+(values.length<=1?0:i/(values.length-1)*plotW),y=v=>top+(hi-v)/range*plotH;
  const path=values.map((v,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(v).toFixed(1)).join(" ");
  const ticks=Array.from({length:5},(_,i)=>lo+(hi-lo)*i/4);
  const grid=ticks.map(v=>'<g><line class="duel-gridline" x1="'+left+'" y1="'+y(v)+'" x2="'+(w-right)+'" y2="'+y(v)+'"/><text class="duel-axis-label" x="'+(left-8)+'" y="'+(y(v)+3)+'" text-anchor="end">'+Math.round(v).toLocaleString("pl-PL")+'</text></g>').join("");
  const marks=[0,Math.floor((values.length-1)/2),Math.max(0,values.length-1)].filter((v,i,a)=>a.indexOf(v)===i);
  const labels=marks.map(i=>'<text class="duel-axis-label" x="'+x(i)+'" y="'+(h-8)+'" text-anchor="middle">'+i+'</text>').join("");
  const line=key+"-line";
  return '<svg class="duel-chart" viewBox="0 0 700 210" role="img" aria-label="'+rules[key].label+' — skumulowany zysk po kolejnych zakładach">'+(detail?"":'<text class="duel-axis-title" x="12" y="12">ZYSK (j)</text>')+grid+'<line class="duel-zero" x1="'+left+'" y1="'+y(0)+'" x2="'+(w-right)+'" y2="'+y(0)+'"/><path class="'+line+'" d="'+path+'"/>'+values.map((v,i)=>'<circle class="duel-point '+line+'" cx="'+x(i)+'" cy="'+y(v)+'" r="'+(i===values.length-1?3.5:2)+'"/>').join("")+labels+(detail?"":'<text class="duel-axis-title" x="'+(w-right)+'" y="'+(h-1)+'" text-anchor="end">KOLEJNY ZAKŁAD</text>')+'</svg>';
 };
 const card=(key,res,cls)=>{
  const rule=rules[key];
  return '<article class="duel-card '+cls+'"><div class="duel-card-main"><div class="duel-name">'+rule.label.toUpperCase()+'</div><div class="duel-tag">'+rule.condition+'</div><div class="duel-tag">'+rule.edge+'</div><div class="duel-rule">Stawka bazowa '+rule.stake+' j</div><div class="duel-rule">Bankroll '+fmt(res.bankroll??1000)+' j (start '+fmt(res.starting_bankroll??1000)+' j)</div><div class="duel-rule">'+rule.stakeMode+'</div><div class="duel-odds-note">'+rule.oddsNote+'</div><div class="duel-bank">'+signed(res.profit)+' <small>zysku</small></div></div><div class="duel-avatar"><img src="data/'+key+'.png" alt="'+rule.label+'" loading="lazy"></div></article>';
 };
 const chartCard=(key,res)=>'<article class="duel-chart-card '+key+'-chart"><div class="duel-chart-heading"><div><h3>'+rules[key].label+'</h3><p>'+rules[key].condition+'</p></div><strong class="'+(res.profit>=0?"positive":"negative")+'">'+signed(res.profit)+' j</strong></div>'+chart(key,res)+'<div class="duel-chart-footer"><span>'+res.placed+' zakładów</span><span>ROI '+pct(res.roi)+'</span><span>Wynik: '+signed(res.profit)+' j</span></div></article>';
 const badge=item=>!item?'<span class="duel-result no-bet">—</span>':'<span class="duel-result '+(item.won?"won":"lost")+'"><b>'+(item.won?"+":"")+fmt(item.delta)+' j</b><small>'+fmt(item.stake)+' j stawki</small></span>';
 const table=latest.length?latest.map(({r,items})=>'<tr><td><span class="duel-tour">'+esc(r.tour)+'</span></td><td><b>'+esc(r.player_a)+' – '+esc(r.player_b)+'</b></td><td><b>'+esc(r.set_score_a)+':'+esc(r.set_score_b)+'</b></td><td>'+badge(items.hades)+'</td><td>'+badge(items.zeus)+'</td><td>'+badge(items.hera)+'</td></tr>').join(""):'<tr><td colspan="6" class="empty">Brak zakładów w historii.</td></tr>';
 root.innerHTML='<div class="section-title"><div><p class="eyebrow">PERSISTENT STRATEGY LEDGER</p><h2>Wyniki · 3 persony</h2><p class="sub">Bankroll osobno: 1000 J na strategię · brak limitu stawek i aktywnej ekspozycji</p></div><span class="pill">'+allBets.length+' rozliczonych zakładów</span></div>'+
 '<div class="duel-grid">'+card("hades",normalized.hades,"hades")+card("zeus",normalized.zeus,"zeus")+card("hera",normalized.hera,"hera")+'</div>'+
 '<div class="duel-charts">'+keys.map(k=>chartCard(k,normalized[k])).join("")+'</div>'+
 '<div class="section-title duel-history-title"><div><p class="eyebrow">BET LOG</p><h2>Trwała historia zakładów</h2></div></div><div class="table-scroll"><table class="duel-table"><thead><tr><th>Tour</th><th>Mecz</th><th>Wynik</th><th>Hades</th><th>Zeus</th><th>Hera</th></tr></thead><tbody>'+table+'</tbody></table></div>';
 const detailRoot=document.getElementById("persona-detail"),selected=window.__predyktorPersonaDetail;
 if(!detailRoot)return;
 if(!selected||!normalized[selected]){detailRoot.hidden=true;detailRoot.innerHTML="";return;}
 const rule=rules[selected],res=normalized[selected],items=[...(res.items||[])].sort((a,b)=>new Date(b.settled_at||b.kickoff_utc||b.match_date)-new Date(a.settled_at||a.kickoff_utc||a.match_date));
 const dateText=item=>{const d=new Date(item.kickoff_utc||item.match_date);return Number.isNaN(d.getTime())?"—":new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(d);};
 const historyRows=items.map(item=>'<tr><td>'+dateText(item)+'</td><td><b>'+esc(item.player_a)+' – '+esc(item.player_b)+'</b></td><td>'+esc(item.set_score_a)+':'+esc(item.set_score_b)+'</td><td>'+fmt(item.stake)+' j</td><td class="'+(item.won?"positive":"negative")+'">'+(item.won?"+":"")+fmt(item.delta)+' j</td></tr>').join("");
 detailRoot.hidden=false;
 detailRoot.innerHTML='<div class="persona-detail-heading"><div><p class="eyebrow">SZCZEGÓŁY STRATEGII</p></div><button type="button" class="persona-detail-close" aria-label="Zamknij szczegóły">×</button></div>'+
 '<div class="persona-detail-layout"><div class="persona-detail-left"><div class="persona-detail-chart '+selected+'"><div class="persona-detail-chart-head"><strong class="persona-detail-profit '+selected+'">'+signed(res.profit)+' j</strong></div>'+chart(selected,res,true)+'</div><div class="persona-detail-rules"><img class="persona-detail-avatar" src="data/'+selected+'.png" alt="'+rule.label+'"><div class="persona-detail-rules-copy"><b>'+rule.condition+'</b><span>'+rule.edge+'</span><span>Stawka bazowa '+rule.stake+' j</span><span>'+rule.stakeMode+'</span><span>'+rule.oddsNote+'</span><span>Aktywne ścieżki: '+(res.activePaths||0)+'</span></div></div></div>'+
 '<div class="persona-detail-info"><div class="persona-detail-history"><div class="table-scroll"><table class="duel-table"><thead><tr><th>Data</th><th>Mecz</th><th>Wynik</th><th>Stawka</th><th>Rozliczenie</th></tr></thead><tbody>'+(historyRows||'<tr><td colspan="5" class="empty">Brak postawionych zakładów.</td></tr>')+'</tbody></table></div></div></div></div>';
 const syncHistoryHeight=()=>{
  const layout=detailRoot.querySelector(".persona-detail-layout"),left=detailRoot.querySelector(".persona-detail-left"),info=detailRoot.querySelector(".persona-detail-info"),history=detailRoot.querySelector(".persona-detail-history"),scroll=detailRoot.querySelector(".persona-detail-history .table-scroll");
  if(!layout||!left||!info||!history||!scroll)return;
  layout.style.setProperty("align-items","start","important");left.style.setProperty("align-self","start","important");info.style.setProperty("align-self","start","important");
  const targetHeight=Math.ceil(left.getBoundingClientRect().height);
  info.style.setProperty("height",targetHeight+"px","important");info.style.setProperty("max-height",targetHeight+"px","important");info.style.setProperty("min-height","0","important");info.style.setProperty("overflow","hidden","important");
  history.style.setProperty("height","100%","important");history.style.setProperty("max-height","100%","important");history.style.setProperty("min-height","0","important");history.style.setProperty("overflow","hidden","important");
  scroll.style.setProperty("height","100%","important");scroll.style.setProperty("max-height","100%","important");scroll.style.setProperty("min-height","0","important");scroll.style.setProperty("overflow-x","hidden","important");scroll.style.setProperty("overflow-y","auto","important");
 };
 syncHistoryHeight();requestAnimationFrame(syncHistoryHeight);
 if(window.__personaDetailResizeHandler)window.removeEventListener("resize",window.__personaDetailResizeHandler);
 window.__personaDetailResizeHandler=syncHistoryHeight;window.addEventListener("resize",window.__personaDetailResizeHandler);
 if(window.__personaDetailResizeObserver)window.__personaDetailResizeObserver.disconnect();
 if(window.ResizeObserver){window.__personaDetailResizeObserver=new ResizeObserver(syncHistoryHeight);const left=detailRoot.querySelector(".persona-detail-left");if(left)window.__personaDetailResizeObserver.observe(left);}
 const close=detailRoot.querySelector(".persona-detail-close");
 if(close)close.addEventListener("click",()=>{window.__predyktorPersonaDetail=null;detailRoot.hidden=true;detailRoot.innerHTML="";document.querySelectorAll(".edge-persona-card").forEach(card=>{card.classList.remove("selected");card.setAttribute("aria-expanded","false");});});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",renderDuel);else renderDuel();
