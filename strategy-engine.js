"use strict";
(function(){
 const START_BANKROLL=1000;
 const RULES={
  hades:{base:100,odds:2.3,progressive:true},
  zeus:{base:50,odds:4,progressive:false},
  hera:{base:100,odds:null,progressive:true}
 };
 const keys=Object.keys(RULES);
 const num=v=>{const x=Number(v);return Number.isFinite(x)?x:NaN};
 const gapOf=r=>Math.abs(num(r.model_probability_a)-num(r.market_probability_a));
 const modelProb=r=>r.model_favorite_side==="A"?num(r.model_probability_a):r.model_favorite_side==="B"?num(r.model_probability_b):0;
 const isValue=r=>!!r.model_favorite_side&&!!r.market_favorite_side&&r.model_favorite_side!==r.market_favorite_side;
 function qualifies(key,r){
  const gap=gapOf(r);
  if(!Number.isFinite(gap)||!isValue(r))return false;
  if(key==="hades")return gap>=.05&&gap<.15;
  if(key==="zeus")return gap>=.15&&gap<.25;
  const odds=num(r.model_favorite_side==="A"?r.odds_a:r.model_favorite_side==="B"?r.odds_b:NaN);
  return gap>=.05&&gap<.25&&Number.isFinite(odds)&&odds>1;
 }
 function outcome(key,r){
  const a=num(r.set_score_a),b=num(r.set_score_b),side=r.model_favorite_side;
  if(!Number.isFinite(a)||!Number.isFinite(b))return null;
  if(key==="hades")return a+b===3;
  if(key==="zeus")return (side==="A"&&a===2&&b===0)||(side==="B"&&b===2&&a===0);
  return (side==="A"&&a===2&&b<=1)||(side==="B"&&b===2&&a<=1);
 }
 function oddsFor(key,r){return key==="hera"?num(r.model_favorite_side==="A"?r.odds_a:r.model_favorite_side==="B"?r.odds_b:NaN):RULES[key].odds;}
 function kickoff(r){const t=Date.parse(r.kickoff_utc||r.match_date||"");return Number.isFinite(t)?t:Number.MAX_SAFE_INTEGER;}
 function sortCandidates(a,b){
  return b.edgeGap-a.edgeGap||b.modelProbability-a.modelProbability||b.odds-a.odds||a.key.localeCompare(b.key)||String(a.row.id??"").localeCompare(String(b.row.id??""));
 }
 function emptyStats(){return Object.fromEntries(keys.map(k=>[k,{profit:0,turnover:0,wins:0,placed:0,history:[0],items:[],skipped:0,activePaths:0,bank:START_BANKROLL,accuracy:0,roi:null,lossStreak:0}]))}
 function makeCandidates(rows,settled){
  const candidates=[];
  for(const row of rows){
   for(const key of keys){
    if(!qualifies(key,row))continue;
    const odds=oddsFor(key,row),won=settled?outcome(key,row):null;
    if(!Number.isFinite(odds)||odds<=1)continue;
    candidates.push({key,row,odds,won,edgeGap:gapOf(row),modelProbability:modelProb(row),stake:0,path:null});
   }
  }
  return candidates.sort(sortCandidates);
 }
 function process(rows,{startBankroll=START_BANKROLL,settled=true,initialPaths=null}={}){
  let bank=startBankroll;
  const paths={hades:(initialPaths?.hades||[]).map(p=>({...p})),hera:(initialPaths?.hera||[]).map(p=>({...p}))},stats=emptyStats(),allocations={};
  let sequence=Math.max(0,...keys.flatMap(k=>paths[k]||[]).map(p=>Number(String(p.id).split("-").at(-1))||0));
  const ordered=[...rows].sort((a,b)=>kickoff(a)-kickoff(b));
  const groups=[];let totalReserved=0;const lockedPaths=new Set();
  for(const row of ordered){
   const t=Math.floor(kickoff(row)/3600000),last=groups.at(-1);
   if(last&&last.time===t)last.rows.push(row);else groups.push({time:t,rows:[row]});
  }
  for(const group of groups){
   const candidates=makeCandidates(group.rows,settled);
   const reserved=[],usedPaths=new Set();
   for(const candidate of candidates){
    const key=candidate.key,rule=RULES[key];
    let path=null,stake=rule.base;
    if(rule.progressive){
     path=paths[key].filter(p=>!usedPaths.has(p.id)&&!lockedPaths.has(p.id)).sort((a,b)=>b.losses-a.losses||String(a.id).localeCompare(String(b.id)))[0]||null;
     if(path)stake=rule.base*Math.pow(2,path.losses);
    }
    if(!Number.isFinite(stake)||stake<=0||bank-(settled?reserved.reduce((s,x)=>s+x.stake,0):totalReserved)<stake){
     stats[key].skipped++;
     continue;
    }
    if(rule.progressive&&!path)path={id:key+"-"+(++sequence),losses:0};
    candidate.stake=stake;candidate.path=path;
    reserved.push(candidate);totalReserved+=settled?0:stake;
    if(rule.progressive&&path){usedPaths.add(path.id);if(!settled)lockedPaths.add(path.id);}
    const id=candidate.row.id??(String(kickoff(candidate.row))+":"+candidate.key+":"+String(candidate.row.player_a)+":"+String(candidate.row.player_b));
    allocations[id]=allocations[id]||{};
    allocations[id][key]={stake,odds:candidate.odds,pathId:path?.id??null,losses:path?.losses??0,edgeGap:candidate.edgeGap,modelProbability:candidate.modelProbability};
    if(rule.progressive&&path&&!paths[key].includes(path)){paths[key].push(path);usedPaths.add(path.id);if(!settled)lockedPaths.add(path.id);}
   }
   if(!settled)continue;
   for(const bet of reserved){
    const key=bet.key,won=bet.won,delta=won?bet.stake*(bet.odds-1):-bet.stake;
    bank+=delta;
    const stat=stats[key];stat.profit+=delta;stat.turnover+=bet.stake;stat.placed++;if(won)stat.wins++;
    stat.history.push(stat.profit);
    stat.items.push({...bet.row,stake:bet.stake,odds:bet.odds,delta,won,pathId:bet.path?.id??null,lossesBefore:bet.path?.losses??0,bankAfter:bank,profit:stat.profit});
    if(RULES[key].progressive&&bet.path){
     const idx=paths[key].findIndex(p=>p.id===bet.path.id);
     if(won){if(idx>=0)paths[key].splice(idx,1);}
     else bet.path.losses++;
    }
   }
  }
  for(const key of keys){
   const stat=stats[key];stat.bank=START_BANKROLL+stat.profit;stat.accuracy=stat.placed?stat.wins/stat.placed:0;stat.roi=stat.turnover?stat.profit/stat.turnover:null;stat.lossStreak=paths[key]?.length?Math.max(...paths[key].map(p=>p.losses)):0;stat.activePaths=paths[key]?.length||0;
  }
  return {startBankroll,bank,profit:bank-startBankroll,exposure:Object.values(allocations).reduce((s,x)=>s+Object.values(x).reduce((n,b)=>n+b.stake,0),0),allocations,paths,stats,groups:groups.length};
 }
 function simulateHistory(rows,startBankroll=START_BANKROLL){return process(rows,{startBankroll,settled:true});}
 function allocateUpcoming(history,predictions,startBankroll=START_BANKROLL){
  const past=simulateHistory(history,startBankroll);
  const plan=process(predictions,{startBankroll:past.bank,settled:false,initialPaths:past.paths});
  return { ...plan, historyBank:past.bank, bank:past.bank, startBankroll, allocations:plan.allocations, history:past };
 }
 window.PredyktorStrategyEngine={START_BANKROLL,RULES,qualifies,simulateHistory,allocateUpcoming};
})();