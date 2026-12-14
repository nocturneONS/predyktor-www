"use strict";
(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const state={events:[],predictions:[],settledByEventId:new Map(),stats:null,matchIntelligence:{},rankings:new Map(),rankingCountries:new Map(),playerCountries:new Map(),rankingTokenFallback:new Map(),rankingInitialFallback:new Map(),day:0,tour:"all",query:"",countryFilter:"all",segment:"all",expanded:new Set(),detailTabs:new Map(),marketTabs:new Map(),favorites:new Set(JSON.parse(localStorage.getItem("predyktor-favs")||"[]")),coupon:JSON.parse(localStorage.getItem("predyktor-coupon")||"[]"),couponStake:1,couponRequestKey:localStorage.getItem("predyktor-coupon-request-key")||null,user:null,profileReady:false,userCoupons:[],userStats:null,limit:30};
const books=[["sts","STS","assets/sts.webp"],["efortuna","eFortuna","assets/fortuna.webp"],["betclic","Betclic","assets/betclic.webp"],["betfan","BETFAN","assets/betfan.webp"],["lvbet","LV BET","assets/lvbet.webp"],["superbet","Superbet","assets/superbet.webp"]];
const norm=x=>String(x??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim(),esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const players=e=>Array.isArray(e.participants)&&e.participants.length?e.participants.slice(0,2):[e.player_a||e.home_player||e.team1,e.player_b||e.away_player||e.team2].filter(Boolean);
const eid=e=>String(e.event_id??e.id??e.eventId??players(e).join("|")+e.event_start);
const date=e=>new Date(e.event_start||e.start_at||e.kickoff_utc||e.commence_time||0);
const tour=e=>{const canonical=String(e.calendar_tour||"").toUpperCase();if(canonical==="WTA_125"||canonical==="WTA")return"WTA";if(canonical==="ATP"||canonical==="CHALLENGER")return canonical;const n=norm(e.tournament_name||e.competition_label||e.category_name||e.tour||"");if(n.includes("challenger"))return"CHALLENGER";if(n.includes("wta 125")||n.startsWith("wta "))return"WTA";if(n.startsWith("atp "))return"ATP";return""};
const offset=d=>{const f=x=>new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).format(x);return Math.round((Date.parse(f(d)+"T00:00Z")-Date.parse(f(new Date())+"T00:00Z"))/86400000)};
const fmt=d=>new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",minute:"2-digit"}).format(d);
function quote(e,k){const o=e.bookmakers||{};let q=o[k]||o[k.toUpperCase()];if(!q)return{};q=q.odds||q;const a=Number(q["1"]?.odds??q["1"]??q.home??q.home_odds),b=Number(q["2"]?.odds??q["2"]??q.away??q.away_odds);return{a:a>1?a:null,b:b>1?b:null}}
function best(e,s){let out={};for(const [k,n] of books){const v=quote(e,k)[s];if(v&&(!out.value||v>out.value))out={value:v,name:n}}return out}
function cleanTournamentName(value){return String(value??"").replace(/\s*\(\s*oglądaj na żywo!?\s*\)\s*/ig,"").replace(/\s+/g," ").replace(/\s+-\s+korty\s+(twarde|ziemne|trawiaste).*$/i,"").trim()}
const TOURNAMENT_NAME_ALIASES=new Map([
 ["kjobenhavn open","Copenhagen Challenger"],["copenhagen","Copenhagen Challenger"],["copenhagen challenger","Copenhagen Challenger"],["atp challenger kopenhaga","Copenhagen Challenger"],["atp challenger copenhagen","Copenhagen Challenger"],["m atp chall copenhagen singiel","Copenhagen Challenger"],["atp chall copenhagen","Copenhagen Challenger"],
 ["bangkok open 3","Nonthaburi Challenger"],["nonthaburi","Nonthaburi Challenger"],["nonthaburi challenger","Nonthaburi Challenger"],["nonthaburi 3 challenger","Nonthaburi Challenger"],["atp challenger nonthaburi","Nonthaburi Challenger"],["m atp chall nonthaburi singiel","Nonthaburi Challenger"],
 ["monastir open 3","Monastir Challenger"],["monastir","Monastir Challenger"],["monastir challenger","Monastir Challenger"],["monastir 3 challenger","Monastir Challenger"],["atp challenger monastir","Monastir Challenger"],["m atp chall monastir singiel","Monastir Challenger"],
 ["la paz open","La Paz Challenger"],["la paz","La Paz Challenger"],["la paz challenger","La Paz Challenger"],["atp challenger la paz","La Paz Challenger"],["m atp chall la paz singiel","La Paz Challenger"],
 ["corcovado tennis open","Rio de Janeiro Challenger"],["rio de janeiro","Rio de Janeiro Challenger"],["rio de janeiro challenger","Rio de Janeiro Challenger"],["m atp chall rio de janeiro singiel","Rio de Janeiro Challenger"],
 ["trnava","Trnava Challenger"],["trnava 2 challenger","Trnava Challenger"],["atp challenger trnava","Trnava Challenger"],["empire trnava open 2","Trnava Challenger"],["m atp chall trnava singiel","Trnava Challenger"]
]);
function providerTournamentName(e,provider){const raw=(e.bookmakers||{})[provider]||(e.bookmakers||{})[provider.toUpperCase()]||{};const keys=["tournament_name","tournamentName","competition_name","competitionName","league_name","leagueName","tournament","competition","league"];for(const key of keys){const value=raw[key]??raw.event?.[key]??raw.competition?.[key];if(typeof value==="string"&&value.trim())return cleanTournamentName(value)}return""}
function meaningfulTournamentName(value){const cleaned=cleanTournamentName(value),key=norm(cleaned);if(!key||/^(atp|wta|atp challenger|challenger|wta 125|tennis|atp chall|wta tour)$/.test(key))return"";return cleaned}
function tournamentBase(e){
 const slugs=[e.calendar_tournament_slug,e.tournament_slug,e.tournament_slug_name,e.competition_slug,e.category_slug,e.slug,e.event_slug].map(norm).filter(Boolean);
 const mappedSlug=slugs.map(slug=>TOURNAMENT_NAME_ALIASES.get(slug)).find(Boolean);
 if(mappedSlug)return mappedSlug;
 // Never use event/tournament fields that can contain the fixture title
 // ("Player A - Player B"). Prefer explicit competition metadata and provider
 // tournament labels; the fixture title is not a tournament name.
 const candidates=[e.calendar_tournament_name,e.tournament_name,e.competition,providerTournamentName(e,"lvbet"),providerTournamentName(e,"sts"),providerTournamentName(e,"efortuna"),providerTournamentName(e,"betclic"),providerTournamentName(e,"superbet"),e.competition_label,e.category_name,e.calendar_city,e.location];
 const selected=candidates.map(meaningfulTournamentName).find(Boolean)||"Turniej";
 return TOURNAMENT_NAME_ALIASES.get(norm(selected))||selected;
}
function tournamentGroups(events){
 const map=new Map();
 for(const e of events){
  const calendarId=String(e.calendar_tournament_id||"").trim(),calendarName=meaningfulTournamentName(e.calendar_tournament_name);
  const title=tournamentBase(e),key=calendarId&&calendarName?"calendar:"+calendarId:"tournament:"+norm(title);
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(e);
 }
 return [...map.values()].map(items=>({name:tournamentBase(items[0]),events:items}));
}
function predictionFor(event){return state.predictions.find(p=>String(p.provider_match_id)===String(event.event_id))||null}
function strategySuggestions(prediction){const suggestions=prediction?.market_analysis?.suggestions;return Array.isArray(suggestions)?suggestions.filter(item=>item&&typeof item.selection==="string"&&item.selection.trim()):[]}
function strategyMarketLabel(value){return({match_winner:"ZWYCIĘZCA MECZU",correct_score:"DOKŁADNY WYNIK",set_handicap:"HANDICAP SETOWY",total_sets:"LICZBA SETÓW",total_games:"LICZBA GEMÓW",game_handicap:"HANDICAP GEMOWY"})[String(value||"").toLowerCase()]||String(value||"TYP STRATEGII").replace(/[_-]+/g," ").toLocaleUpperCase("pl-PL")}

function totalSetsOverOdds(event,provider){
 const raw=(event.bookmakers||{})[provider]||(event.bookmakers||{})[provider.toUpperCase()]||{},found=[];
 const walk=(node,path=[],depth=0)=>{
  if(depth>9||node==null)return;
  if(Array.isArray(node)){node.forEach((v,i)=>walk(v,path.concat(String(i)),depth+1));return}
  if(typeof node!=="object")return;
  const p=norm(path.join(" ")),market=p.includes("total sets")||p.includes("total set")||p.includes("total_sets")||p.includes("sets total")||p.includes("sets_total")||(p.includes("totals")&&p.includes("sets"));
  if(market){
   const label=norm([node.name,node.label,node.selection,node.outcome,node.description,node.handicap,node.line,node.market_name].filter(Boolean).join(" "));
   const key=norm(path.slice(-3).join(" "));
   if(label.includes("over")&&label.includes("2 5")){const n=Number(node.odds??node.price??node.decimal_odds??node.value??node.odd);if(n>1&&Number.isFinite(n))found.push(n)}
   if(key.includes("over")&&key.includes("2 5")){const n=Number(node.odds??node.price??node.decimal_odds??node.value??node.odd??node);if(n>1&&Number.isFinite(n))found.push(n)}
   for(const [k,v] of Object.entries(node)){const nk=norm(k);if((nk==="over 2 5"||nk==="over_2_5"||nk==="over 2 5 sets")&&typeof v!=="object"){const n=Number(v);if(n>1&&Number.isFinite(n))found.push(n)}if((nk==="over"||nk==="over_2_5")&&v&&typeof v==="object"){const n=Number(v["2.5"]??v["2_5"]??v.odds??v.price);if(n>1&&Number.isFinite(n))found.push(n)}}
  }
  for(const [k,v] of Object.entries(node))walk(v,path.concat(k),depth+1);
 };
 walk(raw);return found.length?Math.max(...found):null;
}
function totalSetsOver25Selection(suggestion){
 const value=String(suggestion.selection||""),folded=norm(value);
 return (/total sets?\s*:\s*3/i.test(value)||(folded.includes("total sets")&&(folded.includes("3")||folded.includes("over 2 5"))))?"Powyżej 2.5 seta":value;
}
function strategyTipCard(event,prediction,suggestions){
 const [a,b]=players(event),kickoff=date(event),analysis=prediction?.market_analysis||{};
 const tournament=tournamentBase(event)||event.tournament_name||event.competition_label||"Turniej";
 const dateLabel=Number.isFinite(kickoff.getTime())?new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"2-digit",month:"short"}).format(kickoff):"Termin nieznany";
 const picks=suggestions.map(suggestion=>{
  const market=String(suggestion.market||"").toLowerCase(),isTotal=market==="total_sets",selection=isTotal?totalSetsOver25Selection(suggestion):String(suggestion.selection||""),folded=norm(selection);
  let side=String(suggestion.selectionSide||suggestion.selection_side||suggestion.side||analysis.interpreted_side||"").toUpperCase();
  if(side!=="A"&&side!=="B"){if(b&&folded.includes(norm(b)))side="B";else if(a&&folded.includes(norm(a)))side="A"}
  const player=side==="B"?b:a;let provider=String(suggestion.oddsSource||suggestion.odds_source||suggestion.bookmaker||prediction?.odds_bookmaker||"").toLowerCase(),odds=null;
  if(isTotal){const providers=books.map(x=>x[0]),offers=providers.map(key=>({key,price:totalSetsOverOdds(event,key)})).filter(x=>x.price);offers.sort((x,y)=>y.price-x.price);if(offers.length){provider=offers[0].key;odds=offers[0].price}}
  else{const n=Number(suggestion.odds??suggestion.price??suggestion.decimal_odds??(market==="match_winner"?analysis.main_market_odds:NaN));odds=Number.isFinite(n)&&n>1?n:null}
  const book=books.find(x=>x[0]===provider),supported=market==="match_winner"&&odds&&(side==="A"||side==="B")&&book;
  const oddsHtml=supported?'<div class="type-odds-wrap"><span class="type-odds-book">'+esc(book[1])+'</span>'+odd(event,player,odds,provider,side.toLowerCase())+'</div>':odds?'<div class="type-odds-wrap"><span class="type-odds-book">'+esc(book?.[1]||provider.toUpperCase()||"KURS")+'</span><span class="type-odds-static">'+odds.toFixed(2)+'</span><small class="type-odds-note">Pozycja nieobsługiwana w kuponie</small></div>':'<div class="type-odds-wrap"><span class="type-odds-book">KURS</span><span class="type-odds-missing">NIEDOSTĘPNY</span></div>';
  return '<div class="type-card-pick"><div class="type-card-pick-copy"><span class="type-card-market">'+esc(strategyMarketLabel(market))+'</span><strong>'+esc(selection)+'</strong></div>'+oddsHtml+'</div>';
 }).join("");
 return '<article class="type-card"><header class="type-card-head"><div class="type-card-event"><span class="type-card-tournament">'+esc(tour(event)||"TENIS")+' · '+esc(tournament)+'</span><span class="type-card-date">'+esc(dateLabel)+' · '+esc(fmt(kickoff))+'</span></div></header><div class="type-card-match"><b>'+playerDisplay(a,tour(event))+' <span>VS</span> '+playerDisplay(b,tour(event))+'</b></div><div class="type-card-picks">'+picks+'</div><section class="type-analysis"><div class="type-analysis-head"><b>ANALIZA</b><span>MODUŁ W PRZYGOTOWANIU</span></div><p>W tym miejscu pojawi się uzasadnienie wyboru typu.</p></section></article>';
}
function sideNumber(value,side,sideKey){if(value==null)return NaN;if(typeof value==="number"||typeof value==="string")return Number(value);if(typeof value!=="object")return NaN;const selected=value[sideKey]??value[side]??value[side==="a"?"home":"away"]??value[side==="a"?"home_odds":"away_odds"];if(selected!=null)return sideNumber(selected,side,sideKey);return Number(value.odds??value.value??value.price)}
function oddsMovementFromQuote(quote,current){
 if(!quote||typeof quote!=="object"||!Number.isFinite(current)||current<=1)return null;
 const candidates=[quote.first_update_odds,quote.opening_odds,quote.opening,quote.start_odds,quote.first_odds,quote.initial_odds,quote.raw_payload?.first_update_odds,quote.raw_payload?.opening_odds];
 let opening=candidates.map(Number).find(v=>Number.isFinite(v)&&v>1);
 const history=Array.isArray(quote.history)?quote.history:(Array.isArray(quote.odds_history)?quote.odds_history:[]);
 if(!(opening>1)&&history.length){const rows=history.map(x=>({odds:Number(x?.odds??x?.price??x?.value),time:Date.parse(x?.updated_at||x?.observed_at||x?.timestamp||0)})).filter(x=>Number.isFinite(x.odds)&&x.odds>1).sort((a,b)=>(a.time||0)-(b.time||0));opening=rows[0]?.odds}
 if(!(opening>1)||Math.abs(opening-current)<.000001)return null;
 return{opening,current,percent:(current-opening)/opening*100};
}
function oddsMovement(event,provider,side){
 const raw=(event.bookmakers||{})[provider]||(event.bookmakers||{})[provider.toUpperCase()]||{},root=raw.odds&&typeof raw.odds==="object"?raw.odds:raw,key=side==="a"?"1":"2";
 const quote=root[key]??root[side]??root[side==="a"?"home":"away"]??root[side==="a"?"home_odds":"away_odds"],current=sideNumber(quote,side,key),nested=quote&&typeof quote==="object"?quote:{};
 return oddsMovementFromQuote({...raw,...nested,history:nested.history||raw.history?.[key]||raw.odds_history?.[key]},current);
}
function oddsMovementMarkup(m){
 if(!m)return"";
 const up=m.percent>0,arrow=up?"↑":"↓";
 return '<span class="odds-movement '+(up?"odds-up":"odds-down")+'" aria-hidden="true">'+arrow+'</span>';
}
function oddsPriceMarkup(value,movement){
 const tip=movement?movement.opening.toFixed(2)+" → "+movement.current.toFixed(2):"";
 return '<span class="odd-price" '+(tip?'data-odds-tooltip="'+esc(tip)+'" tabindex="0" aria-label="'+esc(tip)+'"':"")+'>'+oddsMovementMarkup(movement)+'<span>'+Number(value).toFixed(2)+'</span></span>';
}
function dropConsensus(event){
 const candidates=["a","b"].map(side=>{
  const movements=books.flatMap(([provider,name])=>{const movement=oddsMovement(event,provider,side);return movement&&movement.percent<=-5?[{provider,name,...movement}]:[]});
  return{side,movements};
 }).filter(item=>item.movements.length>=3).sort((a,b)=>b.movements.length-a.movements.length||Math.min(...a.movements.map(x=>x.percent))-Math.min(...b.movements.map(x=>x.percent)));
 if(!candidates.length)return null;
 const best=candidates[0],strongest=best.movements.reduce((a,b)=>a.percent<=b.percent?a:b);
 return{side:best.side,count:best.movements.length,total:books.length,movements:best.movements,strongest};
}

function nationalityKey(player,eventTour){const info=playerRankingInfo(player,eventTour);if(!info)return"none";const code=String(info.countryCode||"").toUpperCase();return COUNTRY_ALPHA3_TO_ALPHA2.has(code)?code:"world"}
function countryFlagMarkup(code){const alpha2=COUNTRY_ALPHA3_TO_ALPHA2.get(code);return alpha2?'<img class="flag-option-image" src="https://flagcdn.com/24x18/'+alpha2+'.png" srcset="https://flagcdn.com/48x36/'+alpha2+'.png 2x" width="18" height="14" alt="" loading="lazy">':code==="world"?"🌐":code==="none"?" ":"🌍"}
function countryLabel(code){if(code==="world")return"World";if(code==="none")return"No flag";const alpha2=COUNTRY_ALPHA3_TO_ALPHA2.get(code);try{return new Intl.DisplayNames(["pl"],{type:"region"}).of(alpha2.toUpperCase())||code}catch{return code}}
function updateFlagPicker(events){const menu=$("#flag-picker-menu"),button=$("#flag-picker-button");if(!menu||!button)return;const countries=new Set();for(const event of events){const [a,b]=players(event),eventTour=tour(event);if(a)countries.add(nationalityKey(a,eventTour));if(b)countries.add(nationalityKey(b,eventTour));}const ordered=[...countries].filter(code=>code!=="none").sort((a,b)=>countryLabel(a).localeCompare(countryLabel(b),"pl"));const options=[{code:"all",label:"Wszystkie",icon:"🌍"},...(countries.has("none")?[{code:"none",label:"No flag",icon:""}]:[]),...ordered.map(code=>({code,label:countryLabel(code),icon:countryFlagMarkup(code)}))];menu.innerHTML=options.map(option=>'<button type="button" data-flag-filter="'+option.code+'" class="'+(state.countryFilter===option.code?"selected":"")+'" aria-label="'+esc(option.label)+'" title="'+esc(option.label)+'"><span class="flag-option-icon">'+(option.code==="all"?"🌍":option.icon)+'</span><span class="flag-option-label">'+esc(option.label)+'</span></button>').join("");const selected=options.find(option=>option.code===state.countryFilter)||options[0];button.querySelector(".current-flag").innerHTML=selected.code==="all"?"🌍":selected.icon;button.setAttribute("aria-label","Filtr narodowości: "+selected.label);button.title=selected.label;}
function matchesNationality(event,filter){if(filter==="all")return true;const eventTour=tour(event);return players(event).some(player=>nationalityKey(player,eventTour)===filter)}

function render(){
 let es=state.events.filter(e=>{
  const d=date(e),[a,b]=players(e);
  if(!Number.isFinite(d.getTime())||offset(d)!==state.day||(state.day===0&&d.getTime()<=Date.now()&&!e.metadata?.result))return false;
  if(state.tour!=="all"&&tour(e)!==state.tour)return false;
  if(state.query&&!norm([a,b,e.calendar_tournament_name,e.calendar_city,e.tournament_name,e.location].join(" ")).includes(norm(state.query)))return false;
  if(state.segment==="favorites"&&!state.favorites.has(norm(a))&&!state.favorites.has(norm(b)))return false;
  const prediction=predictionFor(e);
  // Permanent presentation rule: never show a fixture without a model prediction.
  // This only filters the rendered catalogue; source events and backend data remain untouched.
  if(!prediction)return false;
  if(state.segment==="types"&&!strategySuggestions(prediction).length)return false;
  if(state.segment==="value"&&(!prediction||Math.max(Number(prediction.edge_a)||0,Number(prediction.edge_b)||0)<=0))return false;
  if(state.segment==="drops"&&!dropConsensus(e))return false;
  return true;
 });
 es.sort((a,b)=>date(a)-date(b));
 updateFlagPicker(es);
 if(state.countryFilter!=="all")es=es.filter(event=>matchesNationality(event,state.countryFilter));
 const matchCount=$("#match-count");if(matchCount)matchCount.textContent=es.length;
 if(state.segment==="types"){
  const rows=es.map(event=>({event,prediction:predictionFor(event),suggestions:strategySuggestions(predictionFor(event)).slice(0,2)}));
  const visible=rows.slice(0,state.limit);
  if(matchCount)matchCount.textContent=rows.length;
  $("#match-list").className="matches type-list";
  $("#load-state").className="status";
  $("#load-state").textContent=rows.length?rows.length+" meczów z typami":"Brak typów dla wybranych filtrów";
  $("#match-list").innerHTML=visible.length?visible.map(row=>strategyTipCard(row.event,row.prediction,row.suggestions)).join("") : '<div class="empty">Brak typów spełniających wybrane filtry.</div>';
  $("#load-more").hidden=rows.length<=state.limit;
  $("#updated-at").textContent="Odświeżono "+fmt(new Date());
  return;
 }
 if(matchCount)matchCount.textContent=es.length;
 $("#match-list").className="matches";
 $("#load-state").className="status";
 $("#load-state").textContent=es.length?es.length+" spotkań · katalog kursów":"Brak spotkań dla wybranych filtrów";
 const visible=es.slice(0,state.limit),groups=tournamentGroups(visible);
 $("#match-list").innerHTML=es.length?'<div class="fixture-board"><div class="fixture-columns"><span></span><span>Start</span><span>Zawodnicy</span><span>Wynik</span><span>Predykcja</span><span></span></div>'+groups.map(g=>'<section class="tournament-group"><header class="tournament-heading"><span>'+esc(g.name)+'</span></header>'+g.events.map(card).join("")+'</section>').join("")+'</div>':'<div class="empty">Brak spotkań spełniających wybrane filtry.</div>';
 $("#load-more").hidden=es.length<=state.limit;
 $("#updated-at").textContent="Odświeżono "+fmt(new Date());
}
const RANKING_NAME_ALIASES=new Map([["luis carlos alvarez valdes","luis carlos alvarez"]]);
function rankingNameFold(value){return norm(value).replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u")}
function rankingTokenKey(value){const tokens=rankingNameFold(value).split(" ").filter(token=>token.length>=2).sort();return tokens.length>=2?tokens.join(" "):""}
function rankingInitialParts(value){const tokens=rankingNameFold(value).split(" ").filter(Boolean);const initials=tokens.filter(token=>token.length===1);const surname=tokens.filter(token=>token.length>=2);return initials.length&&surname.length?{surname:surname.join(" "),initials:initials.join("")}:null}
const COUNTRY_ALPHA3_TO_ALPHA2=new Map(Object.entries({CIV:"ci",CMR:"cm",COD:"cd",FIJ:"fj",GUM:"gu",GUY:"gy",LCA:"lc",LES:"ls",LBA:"ly",MAW:"mw",MLI:"ml",MNE:"me",MOZ:"mz",NAM:"na",NCA:"ni",NIG:"ne",PNG:"pg",RWA:"rw",SAM:"ws",SLE:"sl",SRI:"lk",SWZ:"sz",TAN:"tz",TOG:"tg",TTO:"tt",UGA:"ug",VIN:"vc",YEM:"ye",ZAM:"zm",AFG:"af",ALB:"al",ALG:"dz",AND:"ad",ANG:"ao",ARG:"ar",ARM:"am",AUS:"au",AUT:"at",AZE:"az",BAH:"bs",BAN:"bd",BAR:"bb",BEL:"be",BEN:"bj",BER:"bm",BIH:"ba",BLR:"by",BOL:"bo",BRA:"br",BRN:"bh",BUL:"bg",BUR:"bf",CAN:"ca",CHI:"cl",CHN:"cn",COL:"co",CRC:"cr",CRO:"hr",CUB:"cu",CYP:"cy",CZE:"cz",DEN:"dk",DOM:"do",ECU:"ec",EGY:"eg",ESA:"sv",ESP:"es",EST:"ee",FIN:"fi",FRA:"fr",GBR:"gb",GEO:"ge",GER:"de",GHA:"gh",GRE:"gr",GUA:"gt",HKG:"hk",HON:"hn",HUN:"hu",INA:"id",IND:"in",IRI:"ir",IRL:"ie",IRQ:"iq",ISL:"is",ISR:"il",ITA:"it",JAM:"jm",JPN:"jp",KAZ:"kz",KEN:"ke",KGZ:"kg",KOR:"kr",KSA:"sa",LAT:"lv",LBN:"lb",LIE:"li",LTU:"lt",LUX:"lu",MAD:"mg",MAR:"ma",MDA:"md",MEX:"mx",MKD:"mk",MLT:"mt",MON:"mc",MRI:"mu",NED:"nl",NEP:"np",NGR:"ng",NOR:"no",NZL:"nz",PAK:"pk",PAN:"pa",PAR:"py",PER:"pe",PHI:"ph",POL:"pl",POR:"pt",PUR:"pr",QAT:"qa",ROU:"ro",RSA:"za",RUS:"ru",SEN:"sn",SGP:"sg",SLO:"si",SRB:"rs",SUI:"ch",SVK:"sk",SWE:"se",THA:"th",TJK:"tj",TPE:"tw",TUN:"tn",TUR:"tr",UAE:"ae",UKR:"ua",URU:"uy",USA:"us",UZB:"uz",VEN:"ve",VIE:"vn",ZIM:"zw"}));
function playerRankingInfo(p,eventTour){
 const rankTour=eventTour==="WTA"?"WTA":"ATP",key=norm(p),aliasKey=RANKING_NAME_ALIASES.get(key)||key;
 let rank=state.rankings.get(rankTour+":"+key)??state.rankings.get(rankTour+":"+aliasKey),countryCode=state.rankingCountries.get(rankTour+":"+key)??state.rankingCountries.get(rankTour+":"+aliasKey);
 if(!rank){const fallback=state.rankingTokenFallback.get(rankTour+":"+rankingTokenKey(p));if(fallback){rank=fallback.rank;countryCode=fallback.countryCode;}}
 if(!rank){const parts=rankingInitialParts(p);if(parts){const candidates=state.rankingInitialFallback.get(rankTour+":"+parts.surname)||[],matches=candidates.filter(item=>parts.initials.startsWith(item.initials)||item.initials.startsWith(parts.initials)),unique=[...new Map(matches.map(item=>[item.rank,item])).values()];if(unique.length===1){rank=unique[0].rank;countryCode=unique[0].countryCode;}}}
 return rank?{rank,countryCode}:null;
}
function playerDisplay(p,eventTour){const info=playerRankingInfo(p,eventTour),countryCode=info?.countryCode||state.playerCountries.get(norm(p))||"";const alpha2=COUNTRY_ALPHA3_TO_ALPHA2.get(String(countryCode).toUpperCase());const flag=alpha2?'<img class="player-flag" src="https://flagcdn.com/24x18/'+alpha2+'.png" srcset="https://flagcdn.com/48x36/'+alpha2+'.png 2x" width="16" height="12" alt="" loading="lazy" decoding="async">':'<span class="player-world-flag" aria-label="World" title="Brak potwierdzonego kraju">🌐</span>';return flag+'<span class="player-name">'+esc(p)+'</span>'}
function parseMatchSetScore(raw,resultType="regular"){
 const matches=[...String(raw||"").matchAll(/(\d+)\s*[-:]\s*(\d+)(?:\s*\(\s*(\d+)\s*[-:]\s*(\d+)\s*\))?/g)];
 const pairs=[];
 for(let i=0;i<matches.length;i++){
  const m=matches[i],pair={a:Number(m[1]),b:Number(m[2]),tbA:m[3]==null?null:Number(m[3]),tbB:m[4]==null?null:Number(m[4])};
  const isTieBreakSet=(pair.a===7&&pair.b===6)||(pair.a===6&&pair.b===7);
  if(isTieBreakSet&&pair.tbA==null&&matches[i+1]){pair.tbA=Number(matches[i+1][1]);pair.tbB=Number(matches[i+1][2]);i++;}
  pairs.push(pair);
 }
 const valid=pairs.filter(p=>Number.isFinite(p.a)&&Number.isFinite(p.b));
 if(!valid.length)return null;
 // A retirement score can include an unfinished final set (e.g. 3-6 0-2).
 // Keep its games visible, but do not count that partial set as won by either player.
 const completed=resultType==="retirement"?valid.filter(p=>(p.a===7&&p.b===6)||(p.a===6&&p.b===7)||(Math.max(p.a,p.b)>=6&&Math.abs(p.a-p.b)>=2)):valid;
 const wonA=completed.filter(p=>p.a>p.b).length,wonB=completed.filter(p=>p.b>p.a).length;
 return {a:{sets:wonA,games:valid.map(p=>({games:p.a,tieBreak:((p.a===7&&p.b===6)||(p.a===6&&p.b===7))&&p.tbA!=null?[p.tbA,p.tbB]:null}))},b:{sets:wonB,games:valid.map(p=>({games:p.b,tieBreak:((p.a===7&&p.b===6)||(p.a===6&&p.b===7))&&p.tbA!=null?[p.tbB,p.tbA]:null}))}};
}
function card(e){
 let key=eid(e),[a,b]=players(e),d=date(e),x=best(e,"a"),y=best(e,"b"),canExpand=state.day!==-1,open=canExpand&&state.expanded.has(key),model=predictionFor(e),drop=state.segment==="drops"?dropConsensus(e):null;
 const dropMarkup=drop?'<div class="drop-consensus"><b>SPADEK POTWIERDZONY</b><span>'+drop.count+'/'+drop.total+' bukmacherów · '+esc(drop.strongest.name)+'</span><strong>−'+Math.abs(drop.strongest.percent).toFixed(2)+'%</strong><small>'+drop.strongest.opening.toFixed(2)+' → '+drop.strongest.current.toFixed(2)+'</small></div>':"";
 const result=e.metadata?.result || (() => {
   const settled=state.settledByEventId.get(String(e.event_id ?? e.id ?? ""));
   if(!settled)return null;
   return {winner_name:settled.winner_name||null,winner_side:settled.winner_side||null,score_raw:settled.score_raw||null,result_type:settled.result_type||"regular"};
 })();
 const winnerSide=result?.winner_side||((result?.winner_name&&norm(result.winner_name)===norm(a))?"A":(result?.winner_name&&norm(result.winner_name)===norm(b))?"B":"");
 const resultType=String(result?.result_type||"regular").toLowerCase();
 const isFinished=!!result&&(resultType==="regular"||resultType==="retirement"||resultType==="walkover"||resultType==="cancelled");
 const hasScore=!!result&&resultType!=="cancelled";
 const matchFavorite=state.favorites.has(norm(a))&&state.favorites.has(norm(b));
 const parsedScore=hasScore?parseMatchSetScore(result.score_raw,resultType):null;
 const scoreLine=(side)=>{const s=parsedScore?.[side];const sets=s?.games?.map(set=>'<span class="set-cell"><span class="set-games">'+set.games+'</span>'+(set.tieBreak?'<small class="tiebreak-score">'+set.tieBreak[0]+'</small>':'')+'</span>').join("");return '<div class="score-line"><b class="sets-won">'+(isFinished&&parsedScore?s.sets:"")+'</b><span class="set-games-list">'+(isFinished&&parsedScore?sets:"")+'</span></div>'};
 const playerMarkup=(player,side)=>'<div class="player '+(state.day===-1&&winnerSide===side?'winner':'')+'"><span>'+playerDisplay(player,tour(e))+'</span></div>';
 const validPrediction=Number.isFinite(Number(model?.model_probability_a))&&Number.isFinite(Number(model?.model_probability_b))&&Number(model.model_probability_a)>=0&&Number(model.model_probability_b)>=0&&(Number(model.model_probability_a)+Number(model.model_probability_b))>0;const probabilityA=validPrediction?Number(model.model_probability_a)/(Number(model.model_probability_a)+Number(model.model_probability_b))*100:null,probabilityB=validPrediction?100-probabilityA:null;const predictionLine=(pct,side)=>'<div class="prediction-line prediction-'+side+'" title="Prawdopodobieństwo modelu · zawodnik '+side+'"><b>'+(pct==null?"—":pct.toFixed(0)+"%")+'</b><span class="prediction-track"><span class="prediction-line-fill" style="width:'+(pct??0)+'%"></span></span></div>';
 const statusLabel=resultType==="retirement"?"Krecz":resultType==="cancelled"?"Odwołany":resultType==="walkover"?"Zakończony (walkower)":isFinished?"Zakończony":fmt(d);
 return `<article class="match-card"><div class="match-row"><button class="match-favorite ${matchFavorite?"fav":""}" data-fav-match="${esc(a)}|${esc(b)}" aria-label="Dodaj mecz do ulubionych">${matchFavorite?"★":"☆"}</button><div class="time-cell"><span class="time ${isFinished?"finished":""}">${esc(statusLabel)}</span></div><div class="players">${playerMarkup(a,"A")}${playerMarkup(b,"B")}</div><div class="match-score">${scoreLine("a")}${scoreLine("b")}</div><div class="best"><div class="prediction-bars">${predictionLine(probabilityA,"a")}${predictionLine(probabilityB,"b")}</div></div>${canExpand?'<button class="expand" data-expand="'+esc(key)+'" aria-label="Pokaż szczegóły">'+(open?"⌃":"⌄")+'</button>':""}</div>${dropMarkup}${open?detail(e,model):""}</article>`;
}
function marketTabContent(e,kind){
 const providerLines=[],[playerA,playerB]=players(e),nameA=norm(playerA),nameB=norm(playerB);
 for(const [provider,label] of books){
  const source=(e.bookmakers||{})[provider]||(e.bookmakers||{})[provider.toUpperCase()],markets=Array.isArray(source?.markets)?source.markets:[],lines=new Map();
  for(const market of markets){
   const descriptor=norm([market.kind,market.source_market_kind,market.name,market.market_name,market.marketName,market.source_market_name,market.label,market.market_type_name,market.marketTypeName,...Object.values(market.specifiers||{})].join(" "));
   const hasPlayerName=name=>{const tokens=name.split(" ").filter(t=>t.length>2);return tokens.length>=2&&tokens.filter(t=>descriptor.split(" ").includes(t)).length>=2};
   const playerSpecific=descriptor.includes("player total")||descriptor.includes("player_total")||descriptor.includes("zaklady specjalne na zawodnikow")||descriptor.includes("gracz 1")||descriptor.includes("gracz 2")||descriptor.includes("player 1")||descriptor.includes("player 2")||descriptor.includes("zawodnik 1")||descriptor.includes("zawodnik 2")||["player","player_name","playerName","participant","participant_name","competitor","competitor_name"].some(k=>market.specifiers?.[k]!=null)||hasPlayerName(nameA)||hasPlayerName(nameB);
   const setSpecific=/(^| )(1|2|3|4|5) set( |$)/.test(descriptor)||/(first|second|third|fourth|fifth) set/.test(descriptor);
   if(playerSpecific||setSpecific)continue;
   const isKind=String(market.kind||"").toLowerCase()===kind||String(market.source_market_kind||"").toLowerCase()===kind,labelMatch=kind==="total_sets"?/(total sets|liczba setow|suma setow|set total)/.test(descriptor):/(total games|liczba gemow|suma gemow|gem total)/.test(descriptor);
   if(!isKind&&!labelMatch)continue;
   const outcomes=Array.isArray(market.outcomes)?market.outcomes:[],sideOf=o=>{const n=norm(o.name||o.outcome_name||"");if(/^(over|powyzej|ponad)( |$)/.test(n))return"over";if(/^(under|ponizej)( |$)/.test(n))return"under";return""};
   const over=outcomes.find(o=>sideOf(o)==="over"),under=outcomes.find(o=>sideOf(o)==="under");if(!over&&!under)continue;
   const rawLine=market.specifiers?.line??market.specifiers?.total??market.specifiers?.special_bet_value??over?.name?.match(/\d{1,2}(?:[.,]\d+)?/)?.[0]??under?.name?.match(/\d{1,2}(?:[.,]\d+)?/)?.[0]??"";
   const line=String(rawLine).replace(",",".");if(!line)continue;
   const item={line,over:Number(over?.odds)>1?Number(over.odds):null,under:Number(under?.odds)>1?Number(under.odds):null,overMovement:over?oddsMovementFromQuote(over,Number(over.odds)):null,underMovement:under?oddsMovementFromQuote(under,Number(under.odds)):null,updatedAt:market.updated_at||""};
   const prev=lines.get(line);if(!prev||String(item.updatedAt)>String(prev.updatedAt))lines.set(line,item);
  }
  if(lines.size)providerLines.push({provider,lines});
 }
 let available=[...new Set(providerLines.flatMap(b=>[...b.lines.keys()]))].sort((a,b)=>Number(a)-Number(b));
 if(kind==="total_sets")available=available.filter(x=>["2.5","3.5","4.5"].includes(x));
 if(!available.length)return '<div class="detail-empty"><b>'+(kind==="total_sets"?"Liczba setów":"Liczba gemów")+'</b><span>Brak dostępnych kursów tego rynku dla tego spotkania.</span></div>';
 const selected=kind==="total_sets"?(available.includes("2.5")?"2.5":available[0]):available[0],bestOver=new Map(),bestUnder=new Map();
 for(const b of providerLines)for(const line of available){const r=b.lines.get(line);if(!r)continue;if(r.over!=null)bestOver.set(line,Math.max(bestOver.get(line)||0,r.over));if(r.under!=null)bestUnder.set(line,Math.max(bestUnder.get(line)||0,r.under))}
 const options=available.map(line=>'<option value="'+esc(line)+'" '+(line===selected?"selected":"")+'>'+esc(line.replace(".",","))+'</option>').join("");
 const rows=providerLines.flatMap(({provider,lines})=>available.map(line=>{
  const image=provider==="efortuna"?"fortuna":provider,row=lines.get(line);if(!row)return"";
  const over=row.over==null?"—":'<span class="odd '+(row.over===bestOver.get(line)?"picked":"")+'">'+oddsPriceMarkup(row.over,row.overMovement)+'</span>';
  const under=row.under==null?"—":'<span class="odd '+(row.under===bestUnder.get(line)?"picked":"")+'">'+oddsPriceMarkup(row.under,row.underMovement)+'</span>';
  return '<tr data-market-provider="'+provider+'" data-market-line-row="'+esc(line)+'" '+(line===selected?"":"hidden")+'><td>'+over+'</td><td>'+under+'</td><th class="bookmaker-cell"><span class="book"><img src="assets/bookmakers-detail/'+image+'-detail.webp" alt=""></span></th></tr>';
 })).join("");
 return '<div class="market-line-filter"><div class="market-line-buttons" role="group" aria-label="Wybierz linię" data-market-line-buttons="'+kind+'">'+available.map(line=>'<button type="button" class="market-line-button '+(line===selected?"active":"")+'" data-market-line-choice="'+esc(line)+'" aria-pressed="'+(line===selected?"true":"false")+'">'+esc(line.replace(".",","))+'</button>').join("")+'</div></div><div class="market-books"><table class="market-lines"><thead><tr><th>Powyżej</th><th>Poniżej</th><th class="bookmaker-cell">Bukmacher</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
 }
function intelligenceFor(e){return e.match_intelligence||state.matchIntelligence?.[eid(e)]||null}
function intelligenceDate(value){if(!value)return"—";const d=new Date(value+"T00:00:00");return Number.isNaN(d.getTime())?esc(value):d.toLocaleDateString("pl-PL",{day:"2-digit",month:"2-digit",year:"numeric"})}
function intelligenceTime(minutes){if(minutes==null||!Number.isFinite(Number(minutes)))return"—";const total=Math.round(Number(minutes)),hours=Math.floor(total/60),mins=total%60;return hours?hours+" h "+mins+" min":mins+" min"}
function intelligencePct(value){return value==null||!Number.isFinite(Number(value))?"—":Number(value).toFixed(1)+"%"}
function intelligenceH2H(data){
 const h=data?.head_to_head;if(!h?.available)return'<div class="detail-empty"><b>Brak historii H2H</b><span>Nie znaleziono wcześniejszych bezpośrednich spotkań w archiwum.</span></div>';
 const rows=(h.matches||[]).map(m=>'<tr><td>'+intelligenceDate(m.date)+'</td><td>'+esc(m.surface||"—")+'</td><td>'+esc(m.tournament||"—")+'</td><td>'+esc(m.winner||"—")+'</td><td>'+esc(m.score||"—")+'</td></tr>').join("");
 return '<div class="intel-h2h-score"><span>Bilans bezpośredni</span><strong>'+(h.player_a_wins??0)+' : '+(h.player_b_wins??0)+'</strong><small>'+Number(h.total_matches||0)+' meczów</small></div><div class="intel-table-wrap"><table class="intel-table"><thead><tr><th>Data</th><th>Nawierzchnia</th><th>Turniej</th><th>Zwycięzca</th><th>Wynik</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function intelligenceStats(data){
 if(!data)return'<div class="detail-empty"><b>Brak danych statystycznych</b><span>Nie udało się powiązać zawodników z archiwum meczów.</span></div>';
 const a=data.players?.a||{},b=data.players?.b||{},ra=a.ranking||{},rb=b.ranking||{},sa=a.stats||{},sb=b.stats||{};
 const rows=[
  ["Ranking",ra.rank?"#"+ra.rank:"—",rb.rank?"#"+rb.rank:"—"],
  ["Czas na korcie · 7 dni",intelligenceTime(sa.court_minutes_7d),intelligenceTime(sb.court_minutes_7d)],
  ["Czas na korcie · 30 dni",intelligenceTime(sa.court_minutes_30d),intelligenceTime(sb.court_minutes_30d)],
  ["1. serwis · skuteczność wejścia",intelligencePct(sa.first_serve_in_pct_30d),intelligencePct(sb.first_serve_in_pct_30d)],
  ["Punkty wygrane po 1. serwisie",intelligencePct(sa.first_serve_points_won_pct_30d),intelligencePct(sb.first_serve_points_won_pct_30d)],
  ["Punkty wygrane po 2. serwisie",intelligencePct(sa.second_serve_points_won_pct_30d),intelligencePct(sb.second_serve_points_won_pct_30d)]
 ];
 return '<div class="intel-stats-head"><span></span><b>'+esc(a.name||"Zawodnik A")+'</b><b>'+esc(b.name||"Zawodnik B")+'</b></div><div class="intel-stats-grid">'+rows.map(row=>'<div class="intel-stat-row"><span>'+row[0]+'</span><b>'+row[1]+'</b><b>'+row[2]+'</b></div>').join("")+'</div><p class="intel-note">Statystyki serwisowe: ostatnie 30 dni · próba: '+(sa.serve_sample_matches_30d??0)+' / '+(sb.serve_sample_matches_30d??0)+' meczów. Ranking: '+esc(data.ranking_date||"brak daty")+'.</p>';
}
function intelligenceForm(data){
 if(!data)return'<div class="detail-empty"><b>Brak danych formy</b><span>Nie udało się powiązać zawodników z archiwum meczów.</span></div>';
 const renderPlayer=(player,key)=>'<section class="intel-form-player"><h4>'+esc(player?.name||("Zawodnik "+key.toUpperCase()))+'</h4>'+((player?.form||[]).length?'<div class="intel-form-list">'+player.form.map(m=>'<article class="intel-form-match"><b class="'+(m.result==="W"?"win":"loss")+'">'+esc(m.result||"—")+'</b><div><strong>'+esc(m.opponent||"Nieznany rywal")+'</strong><small>'+intelligenceDate(m.date)+' · '+esc(m.tournament||"Turniej")+' · '+esc(m.surface||"—")+'</small></div><span>'+esc(m.score||"—")+'</span></article>').join("")+'</div>':'<p class="intel-note">Brak pięciu ostatnich spotkań w archiwum.</p>')+'</section>';
 return '<div class="intel-form-grid">'+renderPlayer(data.players?.a,"a")+renderPlayer(data.players?.b,"b")+'</div>';
}
function detail(e,model){
 let [a,b]=players(e);
 const bestA=best(e,"a").value,bestB=best(e,"b").value;
 let rows=books.map(([k,n])=>{let q=quote(e,k);if(!q.a&&!q.b)return "";let img="assets/bookmakers-detail/"+k.replace("efortuna","fortuna")+"-detail.webp";return `<tr><td>${odd(e,a,q.a,k,"a",q.a===bestA)}</td><td>${odd(e,b,q.b,k,"b",q.b===bestB)}</td><th class="bookmaker-cell"><span class="book"><img src="${img}" alt=""></span></th></tr>`}).join("");
 const intelligence=intelligenceFor(e),activeInfo=state.detailTabs.get(eid(e))||"h2h",activeMarket=state.marketTabs.get(eid(e))||"winner";
 const infoPanel=(key,content)=>`<section class="detail-tab-panel ${key===activeInfo?"active":""}" data-detail-panel="${key}">${content}</section>`;
 const marketPanel=(key,title,content)=>`<section class="detail-tab-panel ${key===activeMarket?"active":""}" data-market-panel="${key}">${content}</section>`;
 const leftTabs=[["h2h","Head-2-head"],["stats","Statystyki"],["form","Forma"]].map(([key,label],i)=>`<button type="button" class="detail-tab ${key===activeInfo?"active":""}" data-detail-tab="${key}">${label}</button>`).join("");
 const rightTabs=[["winner","Zwycięzca meczu"],["sets","Liczba setów"],["games","Liczba gemów"]].map(([key,label],i)=>`<button type="button" class="detail-tab ${key===activeMarket?"active":""}" data-market-tab="${key}">${label}</button>`).join("");
 return `<section class="details-split">
  <div class="details-column details-info"><nav class="detail-tabs" aria-label="Informacje o meczu">${leftTabs}</nav>
   <div class="detail-tab-content">${infoPanel("h2h",intelligenceH2H(intelligence))}${infoPanel("stats",intelligenceStats(intelligence))}${infoPanel("form",intelligenceForm(intelligence))}</div>
  </div>
  <div class="details-column details-markets"><nav class="detail-tabs" aria-label="Rynki kursów">${rightTabs}</nav>
   <div class="detail-tab-content">${marketPanel("winner","",`<table class="odds-table"><thead><tr><th>${esc(String(a).trim().split(/\s+/)[0]||a)}</th><th>${esc(String(b).trim().split(/\s+/)[0]||b)}</th><th class="bookmaker-cell">Bukmacher</th></tr></thead><tbody>${rows}</tbody></table>`)}${marketPanel("sets","",marketTabContent(e,"total_sets"))}${marketPanel("games","",marketTabContent(e,"total_games"))}</div>
  </div>
 </section>`
}
function odd(e,p,v,k,s,isBest=false){if(!v)return"—";let picked=state.coupon.some(x=>x.event===eid(e)&&x.side===s&&x.provider===k),movement=oddsMovement(e,k,s);return `<button class="odd ${isBest?"best-price":""} ${picked?"in-coupon":""}" data-pick="${esc(eid(e))}" data-player="${esc(p)}" data-price="${v}" data-provider="${k}" data-side="${s}">${oddsPriceMarkup(v,movement)}</button>`}
function coupon(){
 const root=$("#coupon-items"),controls=$("#coupon-controls"),summary=$("#coupon-summary"),stake=$("#coupon-stake"),place=$("#place-coupon");
 const couponCount=$("#coupon-count");if(couponCount)couponCount.textContent=state.coupon.length;
 if(!root)return;
 const clear=$("#clear-coupon");if(clear)clear.disabled=Boolean(state.couponRequestKey);
 if(stake)state.couponStake=Number(stake.value)||state.couponStake||1;
 if(!state.coupon.length){
  root.className="coupon-empty";root.textContent="Wybierz kurs w szczegółach meczu, aby zbudować kupon.";
  if(controls)controls.hidden=true;
 }else{
  root.className="";if(controls)controls.hidden=false;
  root.innerHTML=state.coupon.map(x=>'<div class="coupon-item"><button type="button" data-remove="'+esc(x.key)+'" aria-label="Usuń typ" '+(state.couponRequestKey?"disabled":"")+'>×</button><b>'+esc(x.player)+'</b><small>'+esc(x.book)+' · '+Number(x.price).toFixed(2)+'</small></div>').join("");
  const totalOdds=state.coupon.reduce((total,x)=>total*Number(x.price),1),stakeValue=state.couponStake||1;
  if(summary)summary.innerHTML='<div><span>'+state.coupon.length+' '+(state.coupon.length===1?'typ · SINGLE':'typy · AKO')+'</span><b>Kurs łączny '+totalOdds.toFixed(2)+'</b></div><div><span>Potencjalna wypłata</span><b>'+ (stakeValue*totalOdds).toFixed(2)+' J</b></div>';
 }
 if(place){place.disabled=!state.coupon.length||(!!state.user&&!state.profileReady);place.textContent=state.couponRequestKey?"Ponów zatwierdzenie":!state.user?"Zaloguj się i zagraj":!state.profileReady?"Ładowanie konta…":"Zagraj kupon"}
}
const USER_API="https://predyktor-user-api.psz3ola4.workers.dev";
function couponMessage(text,isError=false){const node=$("#coupon-message");if(node){node.textContent=text;node.classList.toggle("is-error",isError)}}
async function userApi(path,options={}){
 const session=await window.PredyktorAuth?.getSession?.();
 if(!session?.access_token)throw new Error("Zaloguj się, aby korzystać z kuponów.");
 const response=await fetch(USER_API+path,{...options,headers:{accept:"application/json","content-type":"application/json",...(options.headers||{}),authorization:"Bearer "+session.access_token},cache:"no-store"});
 const payload=await response.json().catch(()=>({}));
 if(!response.ok){const error=new Error(payload.message||"Nie udało się wykonać operacji.");error.status=response.status;throw error;}
 return payload;
}
async function loadUserCouponData(){
 const statsBox=$("#user-coupon-stats"),historyBox=$("#user-coupon-history"),historyList=$("#user-coupon-history-list");
 if(!state.user){state.profileReady=false;state.userCoupons=[];state.userStats=null;if(statsBox)statsBox.hidden=true;if(historyBox)historyBox.hidden=true;coupon();return}
 try{
  await userApi("/me");state.profileReady=true;coupon();
  const [stats,coupons]=await Promise.all([userApi("/stats"),userApi("/coupons?limit=30")]);
  state.profileReady=true;state.userStats=stats.stats||{};state.userCoupons=Array.isArray(coupons.coupons)?coupons.coupons:[];
  if(statsBox){const x=state.userStats;statsBox.hidden=false;statsBox.innerHTML='<div class="coupon-user-stats"><b>Twoje statystyki</b><span>ROI <strong>'+Number(x.roi||0).toFixed(1)+'%</strong></span><span>Bilans <strong>'+Number(x.net_profit||0).toFixed(2)+' J</strong></span><span>Trafione typy <strong>'+Number(x.hit_legs||0)+'/'+Number(x.settled_legs||0)+'</strong></span><span>Kupony <strong>'+Number(x.won_coupons||0)+'W / '+Number(x.lost_coupons||0)+'L</strong></span></div>'}
  if(historyBox&&historyList){historyBox.hidden=false;historyList.innerHTML=state.userCoupons.length?state.userCoupons.map(c=>'<article class="coupon-history-item"><header><b>'+(c.coupon_type==='single'?'SINGLE':'AKO')+' · '+Number(c.stake).toLocaleString('pl-PL')+' J</b><span class="coupon-status '+esc(c.status)+'">'+({pending:'Oczekuje',won:'Wygrany',lost:'Przegrany',void:'Zwrot',unresolved:'Weryfikacja'}[c.status]||c.status)+'</span></header><small>'+new Date(c.placed_at).toLocaleString('pl-PL')+' · kurs '+Number(c.total_odds).toFixed(2)+'</small><div>'+((c.legs||[]).map(l=>'<p>'+esc(l.player_a)+' – '+esc(l.player_b)+'<br><small>'+esc(l.selection)+' @ '+Number(l.odds).toFixed(2)+' · '+esc(books.find(b=>b[0]===l.bookmaker)?.[1]||l.bookmaker)+' · '+esc(l.result_status)+'</small></p>').join(''))+'</div>'+(c.profit!=null?'<strong>Wynik: '+Number(c.profit).toFixed(2)+' J</strong>':'')+'</article>').join(''):'<p class="note">Nie masz jeszcze zagranych kuponów.</p>'}
 }catch(error){couponMessage(error.message,true)}
 coupon();
}
async function placeCoupon(){
 if(!state.coupon.length)return;
 if(!state.user){couponMessage("Zaloguj się, aby nieodwracalnie zatwierdzić kupon.");$("#auth-open-button")?.click();return}
 const button=$("#place-coupon");if(button)button.disabled=true;
 try{
  const requestKey=state.couponRequestKey||(state.couponRequestKey=crypto.randomUUID());localStorage.setItem("predyktor-coupon-request-key",requestKey);coupon();
  const result=await userApi("/coupons",{method:"POST",body:JSON.stringify({
   request_key:requestKey,coupon_type:state.coupon.length===1?"single":"ako",stake:state.couponStake||1,
   legs:state.coupon.map(x=>({event_id:x.event,selection_side:String(x.side).toUpperCase(),odds:Number(x.price),bookmaker:x.provider}))
  })});
  state.coupon=[];state.couponRequestKey=null;localStorage.setItem("predyktor-coupon","[]");localStorage.removeItem("predyktor-coupon-request-key");coupon();
  couponMessage("Kupon został nieodwracalnie zagrany. Identyfikator: "+result.coupon.coupon_id);
  await loadUserCouponData();
 }catch(error){if([400,401,403,409].includes(error.status)){state.couponRequestKey=null;localStorage.removeItem("predyktor-coupon-request-key")}couponMessage(error.message,true);if(button)button.disabled=false;coupon()}
}
async function loadLeaderboard(){
 const panel=$("#leaderboard-panel"),list=$("#leaderboard-list");if(!panel||!list)return;
 panel.hidden=false;list.innerHTML='<p class="note">Ładowanie rankingu…</p>';
 try{
  const response=await fetch(USER_API+"/leaderboard?limit=50",{cache:"no-store"});
  const data=await response.json();if(!response.ok)throw new Error(data.message||"Ranking niedostępny");
  list.innerHTML=(data.leaderboard||[]).length?data.leaderboard.map(row=>'<article class="leaderboard-row"><b>#'+row.rank+' '+esc(row.display_name)+'</b><strong>'+Number(row.roi).toFixed(1)+'% ROI</strong><small>'+Number(row.hit_legs)+'/'+Number(row.settled_legs)+' trafionych typów · '+Number(row.settled_coupons)+' rozliczonych kuponów</small><small>Bilans '+Number(row.net_profit).toFixed(2)+' J</small></article>').join(''):'<p class="note">Ranking pojawi się po rozliczeniu pierwszych kuponów.</p>';
 }catch(error){list.textContent=error.message}
}
async function load(){
  const setError = message => {
    $("#load-state").className = "status error";
    $("#load-state").textContent = message;
  };
  $("#load-state").className = "status";
  $("#load-state").textContent = "Ładowanie katalogu spotkań…";

  // The catalogue is the source of truth. Render it immediately, independent
  // of optional live-odds and static prediction requests.
  const cataloguePromise = fetch("https://predyktor-public-api.psz3ola4.workers.dev/snapshot/odds/catalogue", {
    cache: "default", headers: { accept: "application/json" }
  }).then(async response => {
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  });

  const quotesPromise = fetch("https://predyktor-public-api.psz3ola4.workers.dev/snapshot/odds", {
    cache: "default", headers: { accept: "application/json" }
  }).then(async response => {
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  }).catch(error => {
    console.warn("[PREDYKTOR] Optional odds enrichment unavailable:", error);
    return null;
  });

  const settledPromise = fetch("data/settled.json?v="+Date.now(), { cache: "no-store" })
    .then(response => response.ok ? response.json() : { matches: [] })
    .catch(error => {
      console.warn("[PREDYKTOR] Optional settled archive unavailable:", error);
      return { matches: [] };
    });
  const predictionsPromise = fetch("data/predictions.json?v="+Date.now(), { cache: "no-store" })
    .then(response => response.ok ? response.json() : { predictions: [] })
    .catch(error => {
      console.warn("[PREDYKTOR] Optional predictions unavailable:", error);
      return { predictions: [] };
    });
  const rankingsPromise = Promise.all(["atp","wta"].map(tour => fetch("data/rankings/"+tour+"/latest.json?v="+Date.now(), { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null).catch(() => null)));
  const playerCountriesPromise = fetch("data/player-nationalities.json?v="+Date.now(), { cache: "no-store" })
    .then(response => response.ok ? response.json() : { players: {} })
    .catch(error => {
      console.warn("[PREDYKTOR] Optional player nationality index unavailable:", error);
      return { players: {} };
    });
  const statsPromise = fetch("data/stats.json?v="+Date.now(), { cache: "no-store" })
    .then(response => response.ok ? response.json() : null)
    .catch(error => {
      console.warn("[PREDYKTOR] Optional stats unavailable:", error);
      return null;
    });

  try {
    const catalogue = await cataloguePromise;
    if (catalogue.error) throw new Error(catalogue.error);
    if (!Array.isArray(catalogue.events)) throw new Error("Nieprawidłowy format katalogu wydarzeń.");

    state.events = catalogue.events.map(event => ({
      ...event,
      participants: Array.isArray(event.participants) && event.participants.length
        ? event.participants
        : [event.home_player, event.away_player].filter(Boolean),
      bookmakers: { ...(event.bookmakers || {}) }
    }));
    state.matchIntelligence = Object.fromEntries(state.events
      .filter(event => event.match_intelligence)
      .map(event => [String(event.event_id ?? event.id), event.match_intelligence]));
    render();

    const [quotes, predictions, settledArchive, stats, rankingSnapshots, playerCountryIndex] = await Promise.all([
      quotesPromise, predictionsPromise, settledPromise, statsPromise, rankingsPromise, playerCountriesPromise
    ]);
    state.playerCountries = new Map(Object.entries(playerCountryIndex?.players || {}).map(([name, code]) => [norm(name), String(code || "").toUpperCase()]));
    state.predictions = Array.isArray(predictions.predictions) ? predictions.predictions : [];
    state.settledByEventId = new Map((settledArchive.matches || [])
      .filter(match => match.provider_match_id)
      .map(match => [String(match.provider_match_id), match]));
    // Finished fixtures disappear from the live catalogue. Rehydrate recent
    // prediction events so yesterday's types remain visible and link to their
    // canonical prediction rows for settlement status and results.
    const knownEventIds = new Set(state.events.map(event => String(event.event_id ?? event.id ?? "")));
    const historyEvents = state.predictions
      .filter(prediction => prediction.provider_match_id && prediction.kickoff_utc)
      .filter(prediction => !knownEventIds.has(String(prediction.provider_match_id)))
      .map(prediction => ({
        event_id: String(prediction.provider_match_id),
        event_start: prediction.kickoff_utc,
        kickoff_utc: prediction.kickoff_utc,
        participants: [prediction.player_a, prediction.player_b].filter(Boolean),
        tour: prediction.tour,
        calendar_tour: prediction.tour,
        competition_label: prediction.competition_level || prediction.tour,
        tournament_name: prediction.tourney_name || prediction.league || "Turniej",
        status: prediction.status,
        metadata: {
          result: (() => {
            const settled = state.settledByEventId.get(String(prediction.provider_match_id));
            if (!settled) return null;
            return {
              winner_name: settled.winner_name || null,
              winner_side: settled.winner_side || null,
              score_raw: settled.score_raw || null,
              result_type: settled.result_type || "regular"
            };
          })()
        },
        bookmakers: {}
      }));
    const historyEventIds = new Set(historyEvents.map(event => String(event.event_id)));
    const archiveHistoryEvents = (settledArchive.matches || [])
      .filter(match => match.provider_match_id && match.kickoff_utc)
      .filter(match => !knownEventIds.has(String(match.provider_match_id)))
      .filter(match => !historyEventIds.has(String(match.provider_match_id)))
      .map(match => ({
        event_id: String(match.provider_match_id),
        event_start: match.kickoff_utc,
        kickoff_utc: match.kickoff_utc,
        participants: [match.player_a, match.player_b].filter(Boolean),
        tour: match.tour,
        calendar_tour: match.tour,
        competition_label: match.competition_level || match.tour,
        tournament_name: match.tourney_name || "Turniej",
        status: match.status || "settled",
        metadata: {
          result: {
            winner_name: match.winner_name || null,
            winner_side: match.winner_side || null,
            score_raw: match.score_raw || null,
            result_type: match.result_type || "regular"
          }
        },
        bookmakers: {}
      }));
    state.events = state.events.concat(historyEvents, archiveHistoryEvents);
    state.stats = stats;
    // Match intelligence is exported inside stats.json; merge it with any fixture-level payloads.
    state.matchIntelligence = {
      ...(stats?.match_intelligence?.events || {}),
      ...state.matchIntelligence
    };
    state.rankings = new Map();
    state.rankingCountries = new Map();
    const rankingTokenCandidates = new Map();
    const rankingInitialCandidates = new Map();
    for (const snapshot of rankingSnapshots) {
      const rankingTour = String(snapshot?.tour||"").toUpperCase()==="WTA"?"WTA":"ATP";
      for (const row of snapshot?.players || []) {
        const key = norm(row.name);
        const rank = Number(row.rank);
        if (key && Number.isInteger(rank) && rank>0) {
          state.rankings.set(rankingTour+":"+key, rank);
          const countryCode = String(row.country_code || row.countryCode || "").trim().toUpperCase();
          if (countryCode) state.rankingCountries.set(rankingTour+":"+key, countryCode);
          const tokenKey = rankingTokenKey(row.name);
          if (tokenKey) {
            const fullKey=rankingTour+":"+tokenKey;
            if (!rankingTokenCandidates.has(fullKey)) rankingTokenCandidates.set(fullKey, []);
            rankingTokenCandidates.get(fullKey).push({ name: row.name, rank, countryCode });
          }
          const fullTokens=rankingNameFold(row.name).split(" ").filter(Boolean);
          if(fullTokens.length>=2){
            const surname=fullTokens[fullTokens.length-1];
            const initials=fullTokens.slice(0,-1).map(token=>token[0]).join("");
            const initialKey=rankingTour+":"+surname;
            if(!rankingInitialCandidates.has(initialKey))rankingInitialCandidates.set(initialKey,[]);
            rankingInitialCandidates.get(initialKey).push({name:row.name,initials,rank,countryCode});
          }
        }
      }
    }
    // Name-order fallback remains tour-specific and is used only when unique.
    state.rankingTokenFallback = new Map(
      [...rankingTokenCandidates.entries()].filter(([, candidates]) => candidates.length === 1)
        .map(([key, candidates]) => [key, candidates[0]])
    );
    // Initial-only provider names (e.g. "Uchiyama Y.") are resolved only when
    // surname + compatible given-name initials identify exactly one ranked player.
    state.rankingInitialFallback = new Map(rankingInitialCandidates);

    if (quotes && Array.isArray(quotes.events)) {
      const byId = new Map(quotes.events.map(event => [String(event.event_id), event]));
      state.events = state.events.map(event => {
        const live = byId.get(String(event.event_id));
        if (!live) return event;
        const bookmakers = { ...(event.bookmakers || {}) };
        for (const [provider, offer] of Object.entries(live.bookmakers || {})) {
          bookmakers[provider] = { ...(bookmakers[provider] || {}), ...offer };
        }
        return { ...event, bookmakers };
      });
    }
    render();
  } catch (error) {
    console.error("[PREDYKTOR] Required catalogue request failed:", error);
    setError("Nie udało się pobrać katalogu wydarzeń: " + error.message);
    $("#match-list").innerHTML = '<div class="empty">Nie udało się pobrać listy meczów. Spróbuj ponownie później.</div>';
    return;
  }
}
$("#today-label").textContent=new Intl.DateTimeFormat("pl-PL",{weekday:"long",day:"numeric",month:"long"}).format(new Date());const themeButton=$("#theme-toggle");function applyTheme(theme){const dark=theme==="dark";document.documentElement.dataset.theme=dark?"dark":"light";localStorage.setItem("predyktor-theme",dark?"dark":"light");themeButton.textContent=dark?"☼ Jasny":"☾ Ciemny";themeButton.setAttribute("aria-label",dark?"Włącz jasny motyw":"Włącz ciemny motyw");const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=dark?"#17171c":"#f5f5f7"}applyTheme(localStorage.getItem("predyktor-theme")==="dark"?"dark":"light");themeButton.onclick=()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");
const daySelect=$("#day-select");if(daySelect){daySelect.value=String(state.day);daySelect.onchange=()=>{state.day=Number(daySelect.value);render()}}const tourSelect=$("#tour-select");if(tourSelect){tourSelect.value=state.tour;tourSelect.onchange=()=>{state.tour=tourSelect.value;render()}}
$("#search").oninput=e=>{state.query=e.target.value;render()};
const flagPicker=$("#flag-picker"),flagButton=$("#flag-picker-button"),flagMenu=$("#flag-picker-menu");if(flagButton&&flagMenu){flagButton.onclick=()=>{const open=flagMenu.hidden;flagMenu.hidden=!open;flagButton.setAttribute("aria-expanded",String(open))};flagMenu.onclick=e=>{const choice=e.target.closest("[data-flag-filter]");if(!choice)return;state.countryFilter=choice.dataset.flagFilter;flagMenu.hidden=true;flagButton.setAttribute("aria-expanded","false");render()};document.addEventListener("click",e=>{if(!flagPicker.contains(e.target)){flagMenu.hidden=true;flagButton.setAttribute("aria-expanded","false")}})}
Array.from(document.querySelectorAll("[data-tour]")).forEach(b=>b.onclick=()=>{Array.from(document.querySelectorAll("[data-tour]")).forEach(x=>x.classList.toggle("active",x===b));state.tour=b.dataset.tour;render()});Array.from(document.querySelectorAll("[data-segment]")).forEach(b=>b.onclick=()=>{Array.from(document.querySelectorAll("[data-segment]")).forEach(x=>x.classList.toggle("active",x===b));state.segment=b.dataset.segment;render()});
Array.from(document.querySelectorAll("[data-sport]")).forEach(b=>b.onclick=()=>{Array.from(document.querySelectorAll("[data-sport]")).forEach(x=>x.classList.toggle("active",x===b));if(b.dataset.sport==="TENNIS"){render()}else{$("#load-state").className="status";$("#load-state").textContent="Źródło danych tej dyscypliny nie jest jeszcze podłączone.";$("#match-list").innerHTML='<div class="empty">Aktywny katalog: tenis.</div>'}});

$("#load-more").onclick=()=>{state.limit+=30;render()};$("#match-list").onclick=e=>{const lineButton=e.target.closest("[data-market-line-choice]");if(lineButton){const group=lineButton.closest("[data-market-line-buttons]"),panel=lineButton.closest("[data-market-panel]");if(group&&panel){const line=lineButton.dataset.marketLineChoice;group.querySelectorAll("[data-market-line-choice]").forEach(item=>{const active=item===lineButton;item.classList.toggle("active",active);item.setAttribute("aria-pressed",active?"true":"false")});panel.querySelectorAll("[data-market-line-row]").forEach(row=>{row.hidden=row.dataset.marketLineRow!==line})}return}let tab=e.target.closest("[data-detail-tab],[data-market-tab]");if(tab){const group=tab.hasAttribute("data-detail-tab")?"detail":"market",key=tab.dataset.detailTab||tab.dataset.marketTab,scope=tab.closest(".details-column"),article=tab.closest(".match-card"),expand=article?.querySelector("[data-expand]"),eventKey=expand?.dataset.expand;if(eventKey)(group==="detail"?state.detailTabs:state.marketTabs).set(eventKey,key);scope.querySelectorAll(group==="detail"?"[data-detail-tab]":"[data-market-tab]").forEach(node=>node.classList.toggle("active",node===tab));scope.querySelectorAll(group==="detail"?"[data-detail-panel]":"[data-market-panel]").forEach(node=>node.classList.toggle("active",node.dataset[group==="detail"?"detailPanel":"marketPanel"]===key));return}let b=e.target.closest("[data-expand]");if(b){let k=b.dataset.expand;state.expanded.has(k)?state.expanded.delete(k):state.expanded.add(k);render();return}b=e.target.closest("[data-fav-match]");if(b){let [a,bName]=b.dataset.favMatch.split("|"),ka=norm(a),kb=norm(bName),remove=state.favorites.has(ka)&&state.favorites.has(kb);if(remove){state.favorites.delete(ka);state.favorites.delete(kb)}else{state.favorites.add(ka);state.favorites.add(kb)}localStorage.setItem("predyktor-favs",JSON.stringify([...state.favorites]));render();return}b=e.target.closest("[data-pick]");if(b){if(state.couponRequestKey){couponMessage("Kupon ma nierozstrzygnięte potwierdzenie. Ponów zatwierdzenie przed zmianą typów.",true);return}let x={key:b.dataset.pick+"|"+b.dataset.side+"|"+b.dataset.provider,event:b.dataset.pick,player:b.dataset.player,price:+b.dataset.price,provider:b.dataset.provider,book:books.find(x=>x[0]===b.dataset.provider)?.[1]||b.dataset.provider,side:b.dataset.side};let i=state.coupon.findIndex(x=>x.event===b.dataset.pick);if(i>=0&&state.coupon[i].key===x.key)state.coupon.splice(i,1);else if(i>=0)state.coupon[i]=x;else state.coupon.push(x);localStorage.setItem("predyktor-coupon",JSON.stringify(state.coupon));coupon();render()}};
$("#coupon-items").onclick=e=>{let b=e.target.closest("[data-remove]");if(b){state.coupon=state.coupon.filter(x=>x.key!==b.dataset.remove);localStorage.setItem("predyktor-coupon",JSON.stringify(state.coupon));coupon()}};$("#clear-coupon").onclick=()=>{state.coupon=[];state.couponRequestKey=null;localStorage.setItem("predyktor-coupon","[]");localStorage.removeItem("predyktor-coupon-request-key");coupon()};$("#coupon-stake").onchange=e=>{state.couponStake=Number(e.target.value)||1;coupon()};$("#place-coupon").onclick=placeCoupon;$("#show-leaderboard").onclick=loadLeaderboard;$("#close-leaderboard").onclick=()=>{$("#leaderboard-panel").hidden=true};window.addEventListener("predyktor:auth",event=>{state.user=event.detail?.user||null;state.profileReady=false;coupon();loadUserCouponData()});coupon();load();setInterval(()=>{if(state.day===0)render()},30000);
})();