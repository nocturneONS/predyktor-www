"use strict";
(()=> {
 const PROFILE="https://predyktor-user-api.psz3ola4.workers.dev";
 const $=s=>document.querySelector(s), state={user:null,profile:null,session:null,items:[],droppingItems:[],valueItems:[],valueModel:null,moveItems:[],moveMeta:null,newsItems:[],valueTab:"market",valueMeta:null,type:"all",discipline:"all",todayOnly:false,query:"",busy:false,entitlements:{}};
 const labels={standard:"Typy",value:"Value Bets",strategic_value:"Stats Bets",dropping_odds:"Dropping Odds"};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fmtDate=v=>{if(!v)return"Termin nieznany";const d=new Date(v);return Number.isNaN(d.getTime())?"Termin nieznany":new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(d)};
 const dateKey=v=>{if(!v)return"";const d=new Date(v);return Number.isNaN(d.getTime())?"":new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).format(d)};
 const isToday=v=>!!dateKey(v)&&dateKey(v)===dateKey(new Date());
 const itemDate=t=>t.event_start||t.kickoff_utc||t.kickoffUtc||t.match_start||t.scheduled_at||t.starts_at||t.event?.start_time||t.match?.kickoffUtc||t.publication_snapshot?.event_start||t.publication_snapshot?.match?.kickoffUtc||null;
 const fmtOdd=v=>{const n=Number(v);return Number.isFinite(n)&&n>1?n.toFixed(2):"—"};
 const flag=v=>{const code=String(v||"").trim().toUpperCase();return /^[A-Z]{2}$/.test(code)?String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0))):""};
 const playerCountry=(t,side,snap)=>t["player_"+side+"_country"]||t["player_"+side+"_nationality"]||snap["player_"+side+"_country"]||snap["player_"+side+"_nationality"]||"";
 const movementText=m=>{if(typeof m==="string")return m;if(!m||typeof m!=="object")return "";const from=m.opening??m.open??m.previous??m.from;const to=m.current??m.latest??m.now??m.to;const pct=m.change_pct??m.change_percent??m.percent;if(from!=null&&to!=null)return "Otwarcie "+fmtOdd(from)+" → teraz "+fmtOdd(to)+(pct!=null?" ("+Number(pct).toFixed(1)+"%)":"");return Object.entries(m).slice(0,4).map(([k,v])=>k.replace(/_/g," ")+": "+String(v)).join(" · ")};
 function accountName(){const u=state.user||{};const p=state.profile||{};return p.display_name||p.username||p.nickname||u.user_metadata?.full_name||u.user_metadata?.name||(u.email?u.email.split("@")[0]:"Konto")}
 function accountPlan(){const role=String(state.profile?.role||state.user?.app_metadata?.role||"").toLowerCase();const plan=String(state.entitlements?.plan||state.profile?.plan||"free").toLowerCase();return role==="admin"?"ADMIN":(["vip","premium"].includes(plan)||role==="premium"||role==="vip")?"VIP":"FREE"}
 function renderAccount(){const name=accountName();const label=$("#account-label");if(label)label.textContent=name;const avatar=$("#account-avatar");if(avatar)avatar.textContent=(name.trim()[0]||"?").toLocaleUpperCase("pl");const plan=$("#plan-label");if(plan)plan.textContent=accountPlan()}
 function headers(){return state.session?{authorization:"Bearer "+state.session.access_token,accept:"application/json"}:{accept:"application/json"}}
 async function request(path,options={}){const r=await fetch(PROFILE+path,{...options,headers:{...headers(),...(options.headers||{})},cache:"no-store"});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data?.error?.message||data?.message||"Nie udało się pobrać danych");return data}
 function status(message,error=false){const el=$("#feed-status");if(el){el.textContent=message;el.dataset.error=error?"true":"false";el.hidden=!message}}
 function card(t){
  const snap=t.publication_snapshot&&typeof t.publication_snapshot==="object"?t.publication_snapshot:{};
  const stats=snap.statistics&&typeof snap.statistics==="object"?snap.statistics:null;
  const movement=snap.odds_movement||snap.movement||null;
  const h2h=snap.h2h||snap.head_to_head||null;
  const a=t.player_a||"Zawodnik A",b=t.player_b||"Zawodnik B";
  const flagA=flag(playerCountry(t,"a",snap)),flagB=flag(playerCountry(t,"b",snap));
  const pick=t.is_strategy_pick?(t.strategy_pick?.selection||"Zeus"):snap.selection_label||snap.pick_label||t.selection_key||"Wybór";
  const settled=t.status==="settled";
  const settlement=snap.settlement&&typeof snap.settlement==="object"?snap.settlement:{};
  const resultLabel=settlement.result_label||settlement.result||snap.result_label||snap.result||"Rozliczony";
  const scoreLabel=settlement.score||settlement.official_score||snap.official_score||snap.score||"";

  const odds=snap.odds||snap.publication_odds||{};
  const oddA=fmtOdd(odds.a||odds.odds_a||snap.odds_a),oddB=fmtOdd(odds.b||odds.odds_b||snap.odds_b);
  const strategyQuote=t.is_strategy_pick?'<div class="strategy-quote"><small>KURS ZEUS</small><strong>'+fmtOdd(t.strategy_pick?.odds)+'</strong><span>'+esc(String(t.strategy_pick?.oddsSource||"").toUpperCase())+'</span></div>':'<div class="odds-pair"><div><small>KURS A</small><strong>'+oddA+'</strong></div><div><small>KURS B</small><strong>'+oddB+'</strong></div></div>';
  const strategyScore=t.is_strategy_pick&&t.strategy_score_pick?'<div class="strategy-score-pick"><span>DODATKOWA SELEKCJA · DOKŁADNY WYNIK</span><b>'+esc(t.strategy_score_pick.selection)+'</b><strong>'+fmtOdd(t.strategy_score_pick.odds)+'</strong><small>'+esc(String(t.strategy_score_pick.oddsSource||"").toUpperCase())+'</small></div>':"";
  const statHtml=stats?'<section class="tip-extra"><h3>STATYSTYKI</h3><div class="stat-grid">'+Object.entries(stats).slice(0,8).map(([k,v])=>'<div><small>'+esc(k.replace(/_/g," "))+'</small><b>'+esc(typeof v==="object"?JSON.stringify(v):v)+'</b></div>').join("")+'</div></section>':'';
  const h2hHtml=h2h?'<section class="tip-extra"><h3>HEAD TO HEAD</h3><p>'+esc(typeof h2h==="string"?h2h:JSON.stringify(h2h))+'</p></section>':'';
  const movementObject=movement&&typeof movement==="object"?movement:{};
  const moveFrom=movementObject.opening??movementObject.open??movementObject.previous??movementObject.from;
  const moveTo=movementObject.current??movementObject.latest??movementObject.now??movementObject.to;
  const movePct=Number(movementObject.change_pct??movementObject.change_percent??movementObject.percent);
  const hasMovePct=Number.isFinite(movePct);
  const movementHtml=movement?'<section class="tip-extra movement-extra"><h3>RUCH KURSU</h3><div class="movement-row">'+(moveFrom!=null&&moveTo!=null?'<div><small>OTWARCIE</small><b>'+fmtOdd(moveFrom)+'</b></div><span class="movement-arrow">→</span><div><small>AKTUALNIE</small><b>'+fmtOdd(moveTo)+'</b></div>':'<p>'+esc(movementText(movement))+'</p>')+(hasMovePct?'<span class="movement-change '+(movePct<0?'down':movePct>0?'up':'flat')+'">'+(movePct>0?'+':'')+movePct.toFixed(1)+'%</span>':'')+'</div></section>':'';
  const detailsHtml=h2hHtml||movementHtml||statHtml?'<details class="tip-details"><summary>Analiza i statystyki <span>Rozwiń</span></summary><div class="tip-details-body">'+h2hHtml+movementHtml+statHtml+'</div></details>':'';
  return '<article class="tip-card" data-tip="'+esc(t.id)+'"><div class="tip-card-top"><span class="tip-category">'+esc(t.is_strategy_pick?"ZEUS":(labels[t.tip_type]||t.tip_type))+'</span><span class="tip-date">'+esc(fmtDate(t.scheduled_at||t.published_at))+'</span></div><div class="match-heading"><div class="match-context"><span>'+esc(t.tournament_name||t.competition_label||"TENIS")+'</span><i>·</i><span>'+esc(t.surface||"")+'</span></div><div class="players-block"><div class="player-line"><span class="player-flag">'+flagA+'</span><strong>'+esc(a)+'</strong><span class="player-side">A</span></div><div class="player-line"><span class="player-flag">'+flagB+'</span><strong>'+esc(b)+'</strong><span class="player-side">B</span></div></div></div><section class="pick-panel"><div class="pick-title"><span>WYTYPOWANO</span><b>'+esc(pick)+'</b></div>'+strategyQuote+strategyScore+'</section><div class="tip-meta"><span>RYNEK<b>'+esc(t.market_key||"—")+'</b></span><span>STATUS<b>'+(settled?"ROZLICZONY":"OPUBLIKOWANY")+'</b></span></div>'+(settled?'<div class="settlement-result"><span>WYNIK ROZLICZENIA</span><b>'+esc(resultLabel)+'</b>'+(scoreLabel?'<strong>'+esc(scoreLabel)+'</strong>':'')+'</div>':'')+detailsHtml+'<footer class="tip-actions"><span class="tip-status">'+(t.is_strategy_pick?"STRATEGIA ZEUS":esc(t.tournament_name||"PREDYKTOR"))+'</span>'+(t.is_strategy_pick?"":'<button class="like-button '+(t.liked_by_me?"liked":"")+'" type="button" data-like="'+esc(t.id)+'" aria-pressed="'+(!!t.liked_by_me)+'">♥ <span>'+Number(t.like_count||0)+'</span></button>')+'</footer></article>';
 }
 function renderDroppingCard(event){
  const drops=event.drops||[];
  const primaryDrop=drops[0]||{};
  const best=primaryDrop.best_drop||{};
  const market=primaryDrop.market||{};
  const providerKey=String(best.provider||"").toLowerCase().replace(/^efortuna$/,"fortuna");
  const names={sts:"STS",betclic:"Betclic",superbet:"Superbet",lvbet:"LVBet",betfan:"Betfan",fortuna:"Fortuna",comeon:"ComeOn",etoto:"eTOTO",forbet:"Forbet"};
  const logo=name=>{
   const key=String(name||"").toLowerCase().replace(/^efortuna$/,"fortuna");
   const label=names[key]||String(name||"").toUpperCase();
   return '<span class="dropping-book-logo"><img src="/assets/'+esc(key)+'.webp" alt="'+esc(label)+'" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'inline\'"><b>'+esc(label)+'</b></span>';
  };
  const quotes=drops.flatMap(d=>(d.bookmakers||[]).map(q=>({market:d.market,selection:d.selection,...q})))
   .filter(q=>String(q.provider||"").toLowerCase()!==String(best.provider||"").toLowerCase());
  const sportIcon='<img class="dropping-sport-icon" src="/assets/sport-tennis.webp" alt="Tenis">';
  const lineName=market.name||market.kind||"Rynek";
  const dropPct=Number(best.drop_pct||0);
  return '<article class="tip-card dropping-card"><div class="dropping-main-row"><div class="dropping-sport">'+sportIcon+'</div><time class="dropping-date">'+esc(fmtDate(event.event_start))+'</time><div class="dropping-players"><strong>'+esc(event.home_player||"Zawodnik A")+'</strong><span>vs</span><strong>'+esc(event.away_player||"Zawodnik B")+'</strong></div><div class="dropping-line">'+esc(lineName)+'</div><div class="dropping-main-book">'+logo(best.provider)+'</div><strong class="dropping-percent">−'+dropPct.toFixed(1)+'%</strong><div class="dropping-odds"><del>'+fmtOdd(best.opening_odds)+'</del><span>→</span><b>'+fmtOdd(best.current_odds)+'</b></div><span class="dropping-chevron">⌄</span></div><details class="dropping-details"><summary><span>'+quotes.length+' pozostałych bukmacherów</span><span class="dropping-expand">Pokaż kursy　⌄</span></summary><div class="dropping-quotes"><div class="dropping-quotes-head"><span>Bukmacher</span><span>Kurs początkowy</span><span>Kurs aktualny</span><span>Spadek</span></div>'+quotes.map(q=>'<div class="dropping-quote-row"><div>'+logo(q.provider)+'</div><span>'+fmtOdd(q.opening_odds)+'</span><span>'+fmtOdd(q.current_odds)+'</span><strong>−'+Number(q.drop_pct||0).toFixed(1)+'%</strong></div>').join("")+'</div></details></article>';
 }
 async function loadDroppingOdds(){
  status("Ładowanie spadających kursów…");
  try{
   // Signed-in users get their plan's scope from the User API (Free 3, Premium full list).
   // Anonymous visitors get the public Free scope. Limits are enforced server-side.
   const data=state.session?await request("/dropping-odds"):await (async()=>{const response=await fetch("https://predyktor-public-api.psz3ola4.workers.dev/snapshot/dropping-odds",{cache:"no-store",credentials:"omit"});const body=await response.json().catch(()=>({}));if(!response.ok)throw Error(body.error||"Nie udało się pobrać spadających kursów.");return body})();
   state.droppingItems=Array.isArray(data.events)?data.events:[];render();
   const total=Number(data.total_count||state.droppingItems.length),shown=state.droppingItems.length;
   status(!shown?"Brak meczów spełniających kryteria spadku kursów.":total>shown?("Widzisz "+shown+" z "+total+" sygnałów. Pełna lista spadających kursów jest dostępna w planie Premium."+(state.session?"":" Zaloguj się, aby sprawdzić swój plan.")):"");
  }
  catch(error){state.droppingItems=[];render();status(error.message,true)}
 }
 // Valuebety: sekcja rynkowa (kurs bukmachera vs mediana bez marży z ≥3 innych)
 // i modelowa (włączana dopiero po walidacji modelu). Zakres planu przycina serwer.
 const BOOKS={sts:"STS",betclic:"Betclic",superbet:"Superbet",lvbet:"LV BET",betfan:"Betfan",fortuna:"Fortuna"};
 const MARKETS={TENNIS_MATCH_WINNER:"Zwycięzca meczu",TENNIS_MATCH_TOTAL_GAMES:"Liczba gemów",TENNIS_MATCH_TOTAL_SETS:"Liczba setów"};
 const bookLogo=name=>{const key=String(name||"").toLowerCase().replace(/^efortuna$/,"fortuna");const label=BOOKS[key]||String(name||"").toUpperCase();return '<span class="dropping-book-logo"><img src="/assets/'+esc(key)+'.webp" alt="'+esc(label)+'" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'inline\'"><b>'+esc(label)+'</b></span>'};
 function valueSelection(s,e){const line=s.market?.canonical_line;if(s.selection==="player_a")return e.home_player||"Zawodnik A";if(s.selection==="player_b")return e.away_player||"Zawodnik B";if(s.selection==="over")return "Powyżej "+line;if(s.selection==="under")return "Poniżej "+line;return s.selection}
 function renderValueCard({e,s}){
  const stale=s.signal_type==="stale_bookmaker";
  return '<article class="tip-card value-card"><div class="tip-card-top"><span class="tip-category">Value rynkowe · '+(stale?"spóźniony bukmacher":"własny ruch kursu")+'</span><time class="tip-date">'+esc(fmtDate(e.event_start))+'</time></div>'
   +'<div class="tip-match"><div><small>'+esc(e.tournament_name||"Tenis")+'</small><h2>'+esc(e.home_player||"Zawodnik A")+' <span>vs</span> '+esc(e.away_player||"Zawodnik B")+'</h2></div><div class="tip-pick"><small>'+esc(MARKETS[s.market?.canonical_market_id]||s.market?.name||"Rynek")+'</small><b>'+esc(valueSelection(s,e))+'</b></div></div>'
   +'<div class="tip-meta value-meta"><span>BUKMACHER<b>'+bookLogo(s.provider)+' '+fmtOdd(s.odds)+'</b></span><span>KURS RYNKU BEZ MARŻY<b>'+fmtOdd(s.fair_odds)+'</b></span><span>ŚREDNI KURS RYNKU<b>'+fmtOdd(s.market_average_odds)+'</b></span><span>PRZEWAGA<b class="value-edge">+'+Number(s.ev_pct||0).toFixed(1)+'%</b></span></div>'
   +'<p class="value-note">'+(stale?"Kurs tego bukmachera stoi, a reszta rynku już się przesunęła. ":"Przewaga powstała po ruchu kursu u tego bukmachera. ")+'Porównanie z '+esc(s.reference_count)+' bukmacherami.</p></article>';
 }
 // Ruch rynku — szacunek z ruchu kursów (wariant A planu), nie kwoty postawione.
 const STRENGTH={moderate:"Umiarkowany",strong:"Silny",very_strong:"Bardzo silny"};
 const pp=v=>(v>=0?"+":"")+Number(v||0).toFixed(1)+" pp";
 const prob=v=>Math.round(Number(v||0)*100)+"%";
 function renderMoveCard(e){
  const m=e.move||{};const who=m.side==="player_a"?e.home_player:e.away_player;
  const rows=(m.providers||[]).map(p=>'<div class="dropping-quote-row"><div>'+bookLogo(p.provider)+'</div><span>'+fmtOdd(p.open_odds)+'</span><span>'+fmtOdd(p.current_odds)+'</span><strong>'+pp(p.shift_pp)+'</strong></div>').join("");
  return '<article class="tip-card value-card move-card"><div class="tip-card-top"><span class="tip-category">Ruch rynku · '+esc(STRENGTH[m.strength]||"")+'</span><time class="tip-date">'+esc(fmtDate(e.event_start))+'</time></div>'
   +'<div class="tip-match"><div><small>'+esc(e.tournament_name||"Tenis")+'</small><h2>'+esc(e.home_player||"Zawodnik A")+' <span>vs</span> '+esc(e.away_player||"Zawodnik B")+'</h2></div><div class="tip-pick"><small>Rynek przesuwa się na</small><b>'+esc(who||"")+'</b></div></div>'
   +'<div class="tip-meta value-meta"><span>SZANSA WG KURSÓW<b>'+prob(m.open_prob)+' → '+prob(m.current_prob)+'</b></span><span>ZMIANA<b class="value-edge">'+pp(m.shift_pp)+'</b></span><span>OSTATNIE 24 H<b>'+pp(m.shift_24h_pp)+'</b></span><span>ZGODNYCH BUKMACHERÓW<b>'+esc(m.agreeing)+' z '+esc(m.providers_total)+'</b></span></div>'
   +'<p class="value-note">'+(m.first_mover?'Pierwszy ruszył <b>'+esc(BOOKS[String(m.first_mover.provider).toLowerCase().replace(/^efortuna$/,"fortuna")]||m.first_mover.provider)+'</b> ('+esc(fmtDate(m.first_mover.at))+'). ':'')+'Szacunek z ruchu kursów bez marży, nie kwoty postawione.</p>'
   +'<details class="dropping-details"><summary><span>Kursy u bukmacherów</span><span class="dropping-expand">Pokaż　⌄</span></summary><div class="dropping-quotes"><div class="dropping-quotes-head"><span>Bukmacher</span><span>Otwarcie</span><span>Teraz</span><span>Zmiana szansy</span></div>'+rows+'</div></details></article>';
 }
 async function loadMoves(){
  status("Ładowanie ruchu rynku…");
  try{
   const data=state.session?await request("/market-moves"):await (async()=>{const response=await fetch("https://predyktor-public-api.psz3ola4.workers.dev/snapshot/market-moves",{cache:"no-store",credentials:"omit"});const body=await response.json().catch(()=>({}));if(!response.ok)throw Error(body.error||"Nie udało się pobrać ruchu rynku.");return body})();
   state.moveItems=Array.isArray(data.events)?data.events:[];state.moveMeta={total:Number(data.total_count||0),shown:state.moveItems.length,generated:data.generated_at||null};
   render();
   const m=state.moveMeta,updated=m.generated?" Kursy z "+fmtDate(m.generated)+" (aktualizacja co ok. 4 h).":"";
   status(!m.shown?"Brak meczów z wyraźnym ruchem rynku."+updated:m.total>m.shown?("Widzisz "+m.shown+" z "+m.total+" meczów. Pełna lista jest dostępna w planie Premium."+(state.session?"":" Zaloguj się, aby sprawdzić swój plan.")+updated):updated.trim());
  }catch(error){state.moveItems=[];render();status(error.message,true)}
 }
 // Informacje prasowe: streszczenie redakcji + link do źródła (bez kopiowania artykułów).
 function renderNewsCard(n){
  const url=/^https:\/\//i.test(n.url||"")?n.url:"";
  return '<article class="tip-card value-card news-card"><div class="tip-card-top"><span class="tip-category">'+esc(n.type_label||"Informacja")+'</span><time class="tip-date">'+esc(fmtDate(n.reviewed_at||n.published_at))+'</time></div>'
   +(n.match_label?'<div class="tip-match"><div><small>Mecz</small><h2>'+esc(n.match_label)+'</h2></div><div class="tip-pick"><small>Start</small><b>'+esc(n.event_start?fmtDate(n.event_start):"—")+'</b></div></div>':'')
   +'<p class="news-summary">'+esc(n.summary)+'</p><p class="value-note">Źródło: '+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(n.source)+'</a>':esc(n.source))+'</p></article>';
 }
 async function loadNews(){
  status("Ładowanie informacji…");
  try{const r=await fetch(PROFILE+"/news?limit=50",{cache:"no-store"});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error("Nie udało się pobrać informacji prasowych.");state.newsItems=Array.isArray(d.items)?d.items:[];render();status("")}
  catch(error){state.newsItems=[];render();status(error.message,true)}
 }
 function renderValueTabs(){
  const tabs=$("#value-tabs");if(!tabs)return;tabs.hidden=state.type!=="value";
  tabs.querySelectorAll("[data-value-tab]").forEach(b=>{const on=b.dataset.valueTab===state.valueTab;b.classList.toggle("active",on);b.setAttribute("aria-selected",String(on))});
 }
 async function loadValue(){
  status("Ładowanie valuebetów…");
  try{
   const data=state.session?await request("/value"):await (async()=>{const response=await fetch("https://predyktor-public-api.psz3ola4.workers.dev/snapshot/value",{cache:"no-store",credentials:"omit"});const body=await response.json().catch(()=>({}));if(!response.ok)throw Error(body.error||"Nie udało się pobrać valuebetów.");return body})();
   state.valueItems=Array.isArray(data.market?.events)?data.market.events:[];state.valueModel=data.model||null;state.valueMeta={total:Number(data.market?.total_count||0),shown:state.valueItems.length,generated:data.generated_at||null};
   render();valueStatus();
  }catch(error){state.valueItems=[];render();status(error.message,true)}
 }
 function valueStatus(){
  if(state.valueTab==="model"){status("");return}
  const m=state.valueMeta||{};const updated=m.generated?" Kursy z "+fmtDate(m.generated)+" (aktualizacja co ok. 4 h).":"";
  status(!m.shown?"Brak valuebetów spełniających kryteria."+updated:m.total>m.shown?("Widzisz "+m.shown+" z "+m.total+" meczów z valuebetami. Pełna lista jest dostępna w planie Premium."+(state.session?"":" Zaloguj się, aby sprawdzić swój plan.")+updated):updated.trim());
 }
 function render(){
  const list=$("#tip-list");if(!list)return;
  renderValueTabs();
  if(state.type==="news"){
   const q=state.query.trim().toLocaleLowerCase("pl");
   const rows=state.newsItems.filter(n=>(!state.todayOnly||isToday(n.event_start||n.reviewed_at))&&(!q||[n.match_label,n.summary,n.source].some(v=>String(v||"").toLocaleLowerCase("pl").includes(q))));
   list.innerHTML=rows.length?rows.map(renderNewsCard).join(""):'<div class="empty-state">Brak opublikowanych informacji. Publikujemy wycofania, kontuzje, walkowery i zmiany godzin dotyczące meczów z naszej oferty — zawsze z linkiem do źródła.</div>';
   const n=$("#feed-count");if(n)n.textContent=String(rows.length);
   if(!$("#tips-view")?.hidden)document.querySelectorAll("[data-tip-filter]").forEach(b=>b.classList.toggle("active",b.dataset.tipFilter==="news"));
   return;
  }
  if(state.type==="market_move"){
   const q=state.query.trim().toLocaleLowerCase("pl");
   const rows=state.moveItems.filter(e=>(state.discipline==="all"||state.discipline==="tennis")&&(!state.todayOnly||isToday(e.event_start))&&(!q||[e.home_player,e.away_player,e.tournament_name].some(v=>String(v||"").toLocaleLowerCase("pl").includes(q))));
   list.innerHTML=rows.length?rows.map(renderMoveCard).join(""):'<div class="empty-state">Brak meczów z wyraźnym ruchem rynku. Pokazujemy mecz, gdy szansa wynikająca z kursów (bez marży) przesunęła się o co najmniej 3 punkty procentowe u co najmniej 3 bukmacherów.</div>';
   const n=$("#feed-count");if(n)n.textContent=String(rows.length);
   if(!$("#tips-view")?.hidden)document.querySelectorAll("[data-tip-filter]").forEach(b=>b.classList.toggle("active",b.dataset.tipFilter==="market_move"));
   return;
  }
  if(state.type==="value"){
   const setText=(id,t)=>{const el=$(id);if(el)el.textContent=t};
   if(state.valueTab==="model"){list.innerHTML='<div class="empty-state"><b>Value modelowe — wkrótce.</b><br>Gdy nasz model predykcyjny przejdzie walidację, porównamy tu średni kurs rynku z szansami wyliczonymi przez model i pokażemy, u którego bukmachera kurs jest najwyższy.</div>';setText("#feed-count","0");return}
   const q=state.query.trim().toLocaleLowerCase("pl");
   const rows=state.valueItems.filter(e=>(state.discipline==="all"||state.discipline==="tennis")&&(!state.todayOnly||isToday(e.event_start))&&(!q||[e.home_player,e.away_player,e.tournament_name].some(v=>String(v||"").toLocaleLowerCase("pl").includes(q)))).flatMap(e=>(e.signals||[]).map(s=>({e,s})));
   list.innerHTML=rows.length?rows.map(renderValueCard).join(""):'<div class="empty-state">Brak valuebetów spełniających kryteria. Sygnał pojawia się, gdy kurs bukmachera jest co najmniej 3% powyżej kursu rynku bez marży (mediana z co najmniej 3 innych bukmacherów).</div>';
   setText("#feed-count",String(rows.length));setText("#rail-tip-count",String(rows.length));
   if(!$("#tips-view")?.hidden)document.querySelectorAll("[data-tip-filter]").forEach(b=>b.classList.toggle("active",b.dataset.tipFilter==="value"));
   return;
  }
  if(state.type==="dropping_odds"){const q=state.query.trim().toLocaleLowerCase("pl");const rows=state.droppingItems.filter(e=>(state.discipline==="all"||state.discipline==="tennis")&&(!state.todayOnly||isToday(e.event_start))&&(!q||[e.home_player,e.away_player,e.tournament_name].some(v=>String(v||"").toLocaleLowerCase("pl").includes(q))));list.innerHTML=rows.length?rows.map(renderDroppingCard).join(""):'<div class="empty-state">Brak meczów ze spadkiem kursów spełniającym kryteria.</div>';const n=$("#feed-count");if(n)n.textContent=String(rows.length);const r=$("#rail-tip-count");if(r)r.textContent=String(rows.length);const title=$("#feed-title");if(title)title.textContent="Dropping Odds";const sub=$("#feed-subtitle");if(sub)sub.textContent="Mecze z potwierdzonym spadkiem kursu u minimum 3 bukmacherów.";document.querySelectorAll("[data-tip-filter]").forEach(b=>b.classList.toggle("active",b.dataset.tipFilter==="dropping_odds"));return}
  const byType=state.type==="all"?state.items:state.items.filter(t=>t.tip_type===state.type);
  const sportOf=t=>{const raw=String(t.sport||t.sport_key||t.discipline||t.sport_name||t.category||"tennis").toLowerCase();if(/football|soccer|piłk|pilk/.test(raw))return "football";if(/basket|koszyk/.test(raw))return "basketball";if(/hockey|hokej/.test(raw))return "hockey";if(/cs2|counter.?strike|esport/.test(raw))return "cs2";return "tennis"};
  const byDiscipline=state.discipline==="all"?byType:byType.filter(t=>sportOf(t)===state.discipline);
  const byDate=state.todayOnly?byDiscipline.filter(t=>isToday(itemDate(t))):byDiscipline;
  const q=state.query.trim().toLocaleLowerCase("pl");
  const filtered=q?byDate.filter(t=>[t.player_a,t.player_b,t.tournament_name,t.competition_label,t.market_key,t.selection_key].some(v=>String(v||"").toLocaleLowerCase("pl").includes(q))):byDate;
  list.innerHTML=filtered.length?filtered.map(card).join(""):'<div class="empty-state">Brak opublikowanych typów w tej kategorii.</div>';
  const feedCount=$("#feed-count");if(feedCount)feedCount.textContent=String(filtered.length);
  const railCount=$("#rail-tip-count");if(railCount)railCount.textContent=String(filtered.length);
  const feedTitle=$("#feed-title");if(feedTitle)feedTitle.textContent=state.discipline!=="all"?({football:"Piłka nożna",tennis:"Tenis",basketball:"Koszykówka",hockey:"Hokej",cs2:"CS2"}[state.discipline]||"Najnowsze typy"):state.type==="all"?"Najnowsze typy":labels[state.type];
  const feedSubtitle=$("#feed-subtitle");if(feedSubtitle)feedSubtitle.textContent=state.user?"Opublikowane typy dostępne na Twoim koncie":"Zaloguj się, aby zobaczyć typy i uprawnienia konta.";
 if(!$("#tips-view")?.hidden)document.querySelectorAll("[data-tip-filter]").forEach(b=>b.classList.toggle("active",b.dataset.tipFilter===state.type));
 }
 async function loadStrategyTips(){
  // Owltips OT-01: picks come from the User API with the plan scope (Free: first 3, Premium: all).
  if(!state.session)return [];
  const strategyData=await request("/strategy-picks");
  const now=Date.now();
  return Object.entries(strategyData.allocations||{}).flatMap(([id,allocation])=>{
   const match=allocation?.match;
   const kickoff=Date.parse(match?.kickoffUtc||"");
   if(!match||match.status!=="pending"||!Number.isFinite(kickoff)||kickoff<=now||!allocation?.zeus)return [];
   return [{
    id:"zeus-"+id,tip_type:"standard",sport:"tennis",is_strategy_pick:true,
    strategy_pick:allocation.zeus,strategy_score_pick:allocation.zeus_score||null,
    player_a:match.playerA,player_b:match.playerB,
    tournament_name:match.tournament||"Tenis",
    scheduled_at:match.kickoffUtc,surface:match.surface||"",
    market_key:"match_winner",selection_key:allocation.zeus.selection,
    status:"pending",publication_snapshot:{selection_label:allocation.zeus.selection}
   }];
  }).sort((a,b)=>Date.parse(a.scheduled_at)-Date.parse(b.scheduled_at));
 }
 async function load(){
  if(state.busy)return;
  if(!state.session){state.items=[];render();status("Zaloguj się, aby wyświetlić opublikowane typy.");return}
  state.busy=true;status("Ładowanie opublikowanych typów…");
  try{const data=await request("/tips?limit=100");let strategyTips=[];try{strategyTips=await loadStrategyTips()}catch(strategyError){console.warn("Zeus strategy feed unavailable:",strategyError)}state.items=[...(Array.isArray(data.tips)?data.tips:[]),...strategyTips];const ent=data.entitlements||{};state.entitlements=ent;renderAccount();const planName=String(ent.plan||"free").toUpperCase();const railPlan=$("#rail-plan");if(railPlan)railPlan.textContent=planName;const railDesc=$("#rail-plan-description");if(railDesc)railDesc.textContent=planName==="PREMIUM"?"Aktywny dostęp Premium — pełny zakres opublikowanych typów.":"Konto bez aktywnego planu Premium.";$("#stats-access").textContent=ent.statistics?"STATYSTYKI PREMIUM AKTYWNE":"STATYSTYKI PREMIUM";const railStats=$("#rail-stat-access");if(railStats)railStats.textContent=ent.statistics?"Pełny dostęp":"Premium";render();status(state.items.length?"":"Nie ma obecnie opublikowanych typów.");}
  catch(e){status(e.message,true)}finally{state.busy=false}
 }
 async function react(button){
  if(!state.session){status("Zaloguj się, aby polubić typ.",true);return}
  const id=button.dataset.like,tip=state.items.find(x=>x.id===id);if(!tip)return;
  button.disabled=true;
  try{const liked=!!tip.liked_by_me;await request("/tips/"+encodeURIComponent(id)+"/reaction",{method:liked?"DELETE":"POST"});tip.liked_by_me=!liked;tip.like_count=Math.max(0,Number(tip.like_count||0)+(liked?-1:1));render();}
  catch(e){status(e.message,true)}finally{button.disabled=false}
 }

 // Owltips OT-13: public, complete history of settled and withdrawn tips from the
 // User API (no sign-in needed). Replaces the former static demo statistics.
 const resultLabel={won:"Wygrany",lost:"Przegrany",void:"Zwrot"};
 const voidLabel={retirement:"krecz",cancelled:"mecz odwołany",walkover:"walkower",other:"inny powód"};
 const pct=v=>v==null?"—":(Number(v)*100).toLocaleString("pl-PL",{maximumFractionDigits:1})+"%";
 async function loadHistory(){
  const summaryEl=$("#history-summary"),listEl=$("#history-list"),methodEl=$("#history-method");
  if(!summaryEl||!listEl)return;
  try{
   const [stats,history]=await Promise.all([
    fetch(PROFILE+"/history/stats",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("stats");return r.json()}),
    fetch(PROFILE+"/history?limit=100",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("history");return r.json()})
   ]);
   const c=stats.counts||{};
   if(!c.total){summaryEl.innerHTML='<p class="history-empty">Nie ma jeszcze rozliczonych typów. Każdy opublikowany typ trafi tutaj po rozliczeniu — także przegrany.</p>';listEl.innerHTML="";if(methodEl)methodEl.textContent="";return}
   const cell=(label,value)=>'<div class="history-stat"><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>';
   summaryEl.innerHTML=cell("Rozliczone",c.settled)+cell("Wygrane",c.won)+cell("Przegrane",c.lost)+cell("Zwroty",c.void)+cell("Wycofane",c.withdrawn)+cell("Skuteczność",pct(stats.hit_rate))+cell("Zysk (1 j. stawki)",(stats.profit_units>0?"+":"")+Number(stats.profit_units).toLocaleString("pl-PL",{maximumFractionDigits:2})+" j.")+cell("Yield",pct(stats.yield));
   if(methodEl)methodEl.textContent="Skuteczność = wygrane / (wygrane + przegrane). Zysk przy stałej stawce 1 jednostki na kursie z chwili publikacji; zwroty i typy wycofane pokazane osobno.";
   listEl.innerHTML=(history.tips||[]).map(t=>{
    const res=t.status==="withdrawn"?"Wycofany":(resultLabel[t.result]||"Oczekuje");
    const notes=[t.status==="withdrawn"?t.withdrawal_reason:(t.result==="void"&&t.void_reason?(voidLabel[t.void_reason]||t.void_reason):""),t.version>1?"wersja "+t.version:""].filter(Boolean).join(" · ");
    return '<li class="history-item" data-result="'+esc(t.status==="withdrawn"?"withdrawn":t.result||"")+'"><div><b>'+esc(t.player_a)+' — '+esc(t.player_b)+'</b><small>'+esc(fmtDate(t.scheduled_at))+' · '+esc(t.tournament_name||t.competition_label||"")+'</small></div><div><span>'+esc(t.selection_label||t.selection_key)+'</span><small>'+esc(t.market||"")+(t.line_value!=null?" · linia "+esc(t.line_value):"")+'</small></div><div><b>'+fmtOdd(t.publication_odds)+'</b><small>'+esc(String(t.odds_source||"").toUpperCase())+'</small></div><div class="history-result"><b>'+esc(res)+'</b><small>'+esc(notes)+'</small></div></li>';
   }).join("");
  }catch(e){summaryEl.innerHTML='<p class="history-empty">Nie udało się pobrać historii typów. Spróbuj odświeżyć stronę.</p>'}
 }
 loadHistory();

 document.querySelectorAll("[data-section]").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll("[data-section]").forEach(x=>{x.classList.remove("active");x.removeAttribute("aria-current")});
  b.classList.add("active");b.setAttribute("aria-current","page");
  const section=b.dataset.section;
  const stats=$("#my-statistics-view"),tips=$("#tips-view"),alerts=$("#alerts-view");
  if(alerts)alerts.hidden=section!=="alerts";
  if(section==="alerts"){if(stats)stats.hidden=true;if(tips)tips.hidden=true;window.dispatchEvent(new CustomEvent("owltips:alerts-open"));return}
  if(section==="my-statistics"){if(stats)stats.hidden=false;if(tips)tips.hidden=true;return}
  if(["tips","value-bets","stats-bets","dropping-odds","market-move","news-feed"].includes(section)){
   if(stats)stats.hidden=true;if(tips)tips.hidden=false;
   state.type=section==="value-bets"?"value":section==="stats-bets"?"strategic_value":section==="dropping-odds"?"dropping_odds":section==="market-move"?"market_move":section==="news-feed"?"news":"all";
   if(state.type==="strategic_value")state.type="all"; // OT-03: module not offered
   if(state.type==="dropping_odds"){loadDroppingOdds();return}if(state.type==="value"){loadValue();return}if(state.type==="market_move"){loadMoves();return}if(state.type==="news"){loadNews();return}render();status("");
  }
 }));
 $("#value-tabs")?.addEventListener("click",e=>{const b=e.target.closest("[data-value-tab]");if(!b)return;state.valueTab=b.dataset.valueTab;render();valueStatus()});

 document.querySelectorAll("[data-tip-filter]").forEach(b=>b.addEventListener("click",()=>{state.type=b.dataset.tipFilter;if(state.type==="strategic_value")state.type="all";if(state.type==="dropping_odds"){loadDroppingOdds();return}if(state.type==="value"){loadValue();return}if(state.type==="market_move"){loadMoves();return}if(state.type==="news"){loadNews();return}render();status("")}));
 $("#discipline-switcher")?.addEventListener("click",e=>{const b=e.target.closest("[data-discipline]");if(!b)return;state.discipline=b.dataset.discipline;document.querySelectorAll("[data-discipline]").forEach(x=>{const active=x===b;x.classList.toggle("active",active);x.setAttribute("aria-pressed",String(active))});render();status("")});
  $("#discipline-switcher")?.addEventListener("click",e=>{const b=e.target.closest("[data-today-filter]");if(!b)return;state.todayOnly=!state.todayOnly;b.classList.toggle("active",state.todayOnly);b.setAttribute("aria-pressed",String(state.todayOnly));render();status("")});
 $("#tip-search")?.addEventListener("input",e=>{state.query=e.target.value;render()});
 $("#tip-list")?.addEventListener("click",e=>{const b=e.target.closest("[data-like]");if(b)react(b)});
 $("#refresh-tips")?.addEventListener("click",load);
 window.addEventListener("predyktor:auth",async e=>{state.user=e.detail?.user||null;state.profile=e.detail?.profile||null;try{state.session=await window.PredyktorAuth?.getSession?.()||null}catch{state.session=null}renderAccount();load()});
 window.addEventListener("predyktor:profile",e=>{state.profile=e.detail?.profile||null;renderAccount()});
 window.PredyktorAuth?.getSession?.().then(async session=>{state.session=session;state.user=session?.user||null;try{state.profile=await window.PredyktorAuth?.getProfile?.()||null}catch{}renderAccount();load()}).catch(()=>{renderAccount();load()});
})();