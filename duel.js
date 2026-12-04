"use strict";
function renderDuel(){
 const root=document.getElementById("duel-content");
 if(!root)return;
 const rules={
  hades:{label:"Hades",condition:"Powyżej 2,5 seta",edge:"EDGE 5–15 pp",detail:"Rozbieżność model–rynek od 5 pp do poniżej 15 pp."},
  zeus:{label:"Zeus",condition:"Faworyt modelu 2:0",edge:"EDGE 15–25 pp",detail:"Format BO3. Rozbieżność model–rynek od 15 pp do poniżej 25 pp."},
  hera:{label:"Hera",condition:"Zwycięstwo faworyta modelu",edge:"EDGE 5–25 pp",detail:"Rozbieżność model–rynek od 5 pp do poniżej 25 pp."}
 };
 const allocations=window.__predyktorUpcomingAllocations||{};
 const counts=Object.fromEntries(Object.keys(rules).map(key=>[key,0]));
 for(const picks of Object.values(allocations))for(const key of Object.keys(rules))if(picks&&picks[key])counts[key]++;
 const selected=window.__predyktorPersonaDetail;
 const keys=selected&&rules[selected]?[selected]:Object.keys(rules);
 root.innerHTML='<div class="section-title"><div><p class="eyebrow">STRATEGY RULES</p><h2>Reguły generowania typów</h2><p class="sub">Strategie wybierają typy na podstawie modelu, rynku i aktualnych kursów BETFAN. Bez stawek, progresji i rozliczania wyników.</p></div></div><div class="duel-grid">'+keys.map(key=>{
  const rule=rules[key];
  return '<article class="duel-card '+key+'"><div class="duel-card-main"><div class="duel-name">'+rule.label.toUpperCase()+'</div><div class="duel-tag">'+rule.condition+'</div><div class="duel-tag">'+rule.edge+'</div><div class="duel-rule">'+rule.detail+'</div><div class="duel-rule">Aktualnie kwalifikujące się typy: '+counts[key]+'</div></div><div class="duel-avatar"><img src="data/'+key+'.png" alt="'+rule.label+'" loading="lazy"></div></article>';
 }).join("")+'</div>';
 const detail=document.getElementById("persona-detail");
 if(detail){detail.hidden=true;detail.innerHTML="";}
}
window.renderDuel=renderDuel;
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",renderDuel);else renderDuel();
