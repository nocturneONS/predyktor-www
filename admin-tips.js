"use strict";
(()=>{
 const URL="https://aruivojpzsotaenoppti.supabase.co";
 const KEY="sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq";
 const API="https://predyktor-user-api.psz3ola4.workers.dev";
 const client=window.supabase?.createClient?.(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let session=null, loading=false;
 const message=(s,error=false)=>{const el=$("published-tip-list");if(el){el.dataset.message=s;el.dataset.error=error?"true":"false"}const toast=$("global-message");if(toast){toast.textContent=s;toast.hidden=false;toast.classList.toggle("error",error)}};
 async function request(path,options={}){
  if(!session?.access_token)throw Error("Zaloguj się ponownie.");
  const r=await fetch(API+path,{...options,cache:"no-store",headers:{accept:"application/json",authorization:"Bearer "+session.access_token,...(options.body?{"content-type":"application/json"}:{}),...(options.headers||{})}});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(d.message||d.error||"Błąd API ("+r.status+")");
  return d;
 }
 const statusLabel={draft:"WERSJA ROBOCZA",published:"OPUBLIKOWANY",settled:"ROZLICZONY",void:"UNIEWAŻNIONY",withdrawn:"WYCOFANY"};
 const categoryLabel={standard:"Typy",value:"Value",strategic_value:"Value strategiczne",dropping_odds:"Dropping Odds"};
 function card(t){
  const canPublish=t.status==="draft";
  const canSettle=t.status==="published"||t.status==="settled";
  const match=[t.player_a,t.player_b].filter(Boolean).join(" — ")||t.event_id;
  const when=t.scheduled_at?new Date(t.scheduled_at).toLocaleString("pl-PL",{timeZone:"Europe/Warsaw"}):"Termin nieznany";
  return '<article class="review-card published-tip-card" data-tip-id="'+esc(t.id)+'">'+
   '<div class="review-top"><div><div class="review-title">'+esc(match)+'</div><div class="review-meta">'+esc(t.tournament_name||t.competition_label||"Mecz")+' · '+esc(when)+' · '+esc(t.surface||"")+'</div></div><span class="pill">'+esc(statusLabel[t.status]||t.status)+'</span></div>'+
   '<div class="review-meta">'+esc(categoryLabel[t.tip_type]||t.tip_type)+' · '+esc(t.market_key)+' · selekcja: '+esc(t.selection_key)+' · dostęp: '+esc(t.access_tier)+'</div>'+
   '<div class="review-meta">Źródło: '+esc(t.source_model_family)+(t.source_prediction_ref?' / '+esc(t.source_prediction_ref):'')+' · mecz: '+esc(t.event_id||t.match_id)+'</div>'+
   (t.settlement_result?'<div class="review-meta">Ostatnie rozliczenie: <b>'+esc(t.settlement_result)+'</b> · rewizja '+Number(t.settlement_revision||0)+' · '+esc(t.settlement_source||"")+'</div>':'')+
   '<details><summary>Snapshot publikacji / dane audytowe</summary><pre class="tip-json">'+esc(JSON.stringify(t.publication_snapshot||{},null,2))+'</pre></details>'+
   (canPublish?'<div class="review-actions"><button type="button" class="button primary tip-publish">Opublikuj typ</button></div>':'')+
   ((t.status==="draft"||t.status==="published")?'<div class="review-actions"><button type="button" class="button secondary tip-withdraw">Wycofaj typ</button></div>':'')+
   (canSettle?'<form class="tip-settlement-form"><div class="tip-admin-grid"><label>Wynik<select class="select settlement-result"><option value="won">Wygrany</option><option value="lost">Przegrany</option><option value="void">Void</option><option value="unresolved">Nierozstrzygnięty</option></select></label><label>Powód zwrotu (dla Void)<select class="select settlement-void-reason"><option value="">—</option><option value="retirement">Krecz</option><option value="cancelled">Mecz odwołany</option><option value="walkover">Walkower</option><option value="other">Inny</option></select></label><label>Źródło wyniku<input class="settlement-source" maxlength="80" placeholder="np. official_atp / TDI" required></label></div><label>Powód / uwagi<input class="settlement-reason" maxlength="500"></label><label>Oficjalny wynik — JSON<input class="settlement-official" value="{}" spellcheck="false"></label><div class="review-actions"><button type="submit" class="button secondary">Dodaj rewizję rozliczenia</button></div></form>':'')+
  '</article>';
 }
 let sourcePredictions=[];
 async function loadPredictions(){
  const select=$("tip-prediction-choice");if(!select)return;
  const eventId=$("tip-event-id").value;
  const family=$("tip-source-family").value;
  $("tip-source-ref").value="";
  sourcePredictions=[];
  if(!["ml_v1","ml_v2"].includes(family)){select.innerHTML='<option value="">Źródło ręczne / zewnętrzne</option>';return}
  if(!eventId){select.innerHTML='<option value="">Najpierw wybierz mecz…</option>';return}
  select.innerHTML='<option value="">Pobieranie predykcji…</option>';
  try{
   const d=await request("/admin/tips/predictions?event_id="+encodeURIComponent(eventId)+"&family="+encodeURIComponent(family));
   sourcePredictions=Array.isArray(d.predictions)?d.predictions:[];
   select.innerHTML='<option value="">Wybierz predykcję źródłową…</option>'+sourcePredictions.map((p,i)=>{
    const probability=Number(p.model_probability_a);
    const label="ID "+p.source_prediction_ref+(p.model_version?" · "+p.model_version:"")+(Number.isFinite(probability)?" · P(A) "+(probability*100).toFixed(1)+"%":"");
    return '<option value="'+i+'">'+esc(label)+'</option>';
   }).join("");
   if(!sourcePredictions.length)select.innerHTML='<option value="">Brak predykcji dla tego meczu i modelu</option>';
  }catch(e){select.innerHTML='<option value="">Nie udało się pobrać predykcji</option>';message(e.message,true)}
 }
 function applySourcePrediction(index){
  const p=sourcePredictions[Number(index)];
  if(!p){$("tip-source-ref").value="";return}
  $("tip-source-ref").value=p.source_prediction_ref;
  const verifiedV2=p.source_model_family!=="ml_v2"||p.odds_are_verified_prematch===true;
  const snapshot={
   source_model_family:p.source_model_family,
   source_prediction_ref:p.source_prediction_ref,
   model_version:p.model_version||null,
   selection_label:p.model_favorite_side==="A"?(p.player_a||"Zawodnik A"):p.model_favorite_side==="B"?(p.player_b||"Zawodnik B"):null,
   odds:verifiedV2?{a:p.odds_a??null,b:p.odds_b??null}:{},
   model_probabilities:{a:p.model_probability_a??null,b:p.model_probability_b??null},
   market_probabilities:{a:p.market_probability_a??null,b:p.market_probability_b??null},
   edge:{a:p.edge_a??null,b:p.edge_b??null},
   market_analysis:p.market_analysis||null,
   odds_snapshot:verifiedV2?(p.odds_snapshot||null):null,
   odds_provider:p.odds_provider||null,
   odds_observed_at:p.odds_observed_at||null,
   odds_are_verified_prematch:p.odds_are_verified_prematch??null,
   statistics:p.features||p.feature_snapshot||null
  };
  $("tip-snapshot").value=JSON.stringify(snapshot,null,2);
  if(! $("tip-selection").value.trim()&&snapshot.selection_label)$("tip-selection").value=snapshot.selection_label;
 }
 async function loadEvents(query=""){
  const select=$("tip-event-choice");if(!select)return;
  select.innerHTML='<option value="">Ładowanie meczów…</option>';
  try{
   const d=await request("/admin/tips/events"+(query?"?q="+encodeURIComponent(query):""));
   const rows=Array.isArray(d.events)?d.events:[];
   select.innerHTML='<option value="">Wybierz mecz…</option>'+rows.map(e=>{
    const players=[e.player_a,e.player_b].filter(Boolean).join(" — ");
    const date=e.scheduled_at?new Date(e.scheduled_at).toLocaleString("pl-PL",{timeZone:"Europe/Warsaw"}):"termin nieznany";
    const title=players+" · "+(e.tournament_name||e.competition_label||"tenis")+" · "+date;
    return '<option value="'+esc(e.event_id)+'">'+esc(title)+'</option>';
   }).join("");
   if(!rows.length)select.innerHTML='<option value="">Brak meczów w tym zakresie</option>';
  }catch(e){select.innerHTML='<option value="">Nie udało się pobrać meczów</option>';message(e.message,true)}
 }
 async function load(){
  if(loading)return;loading=true;
  const host=$("published-tip-list");if(!host){loading=false;return}
  host.innerHTML='<div class="empty-state">Ładowanie typów…</div>';
  try{
   const status=$("published-tip-status").value;
   const d=await request("/admin/tips?status="+encodeURIComponent(status)+"&limit=200");
   const rows=Array.isArray(d.tips)?d.tips:[];
   host.innerHTML=rows.length?rows.map(card).join(""):'<div class="empty-state">Brak typów dla wybranego statusu.</div>';
   host.querySelectorAll(".published-tip-card").forEach(el=>{
    const id=el.dataset.tipId, publish=el.querySelector(".tip-publish");
    const withdraw=el.querySelector(".tip-withdraw");
    if(withdraw)withdraw.addEventListener("click",async()=>{
     const reason=(prompt("Powód wycofania (widoczny w historii typów):")||"").trim();
     if(!reason)return;
     withdraw.disabled=true;
     try{await request("/admin/tips/"+encodeURIComponent(id)+"/withdraw",{method:"POST",body:JSON.stringify({reason})});message("Typ wycofany.");await load()}
     catch(e){message("Nie udało się wycofać: "+e.message,true);withdraw.disabled=false}
    });
    if(publish)publish.addEventListener("click",async()=>{
     if(!confirm("Opublikować ten typ? Będzie widoczny zgodnie z regułami dostępu."))return;
     publish.disabled=true;
     try{await request("/admin/tips/"+encodeURIComponent(id)+"/publish",{method:"POST",body:JSON.stringify({})});message("Typ opublikowany.");await load()}
     catch(e){message("Nie udało się opublikować: "+e.message,true);publish.disabled=false}
    });
    const form=el.querySelector(".tip-settlement-form");
    if(form)form.addEventListener("submit",async e=>{
     e.preventDefault();const button=form.querySelector("button[type=submit]");button.disabled=true;
     try{
      let official;try{official=JSON.parse(form.querySelector(".settlement-official").value||"{}")}catch{throw Error("Niepoprawny JSON oficjalnego wyniku.")}
      if(!official||typeof official!=="object"||Array.isArray(official))throw Error("Oficjalny wynik musi być obiektem JSON.");
      const payload={result:form.querySelector(".settlement-result").value,source:form.querySelector(".settlement-source").value.trim(),reason:form.querySelector(".settlement-reason").value.trim()||null,official_result:official};
      const voidReason=form.querySelector(".settlement-void-reason").value;
      if(payload.result==="void"){if(!voidReason)throw Error("Dla Void wybierz powód zwrotu.");payload.void_reason=voidReason}
      if(!payload.source)throw Error("Podaj źródło wyniku.");
      if(!confirm("Dodać nową, nieusuwalną rewizję rozliczenia?")){button.disabled=false;return}
      await request("/admin/tips/"+encodeURIComponent(id)+"/settlement",{method:"POST",body:JSON.stringify(payload)});
      message("Dodano rewizję rozliczenia.");await load();
     }catch(err){message("Nie udało się rozliczyć: "+err.message,true);button.disabled=false}
    });
   });
  }catch(e){host.innerHTML='<div class="empty-state">'+esc(e.message)+'</div>'}
  finally{loading=false}
 }
 $("published-tip-form")?.addEventListener("submit",async e=>{
  e.preventDefault();const button=$("tip-create-button");button.disabled=true;
  try{
   const family=$("tip-source-family").value,sourceRef=$("tip-source-ref").value.trim();
   const eventId=$("tip-event-id").value.trim(),market=$("tip-market").value.trim(),selection=$("tip-selection").value.trim();
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(eventId))throw Error("Podaj prawidłowy UUID meczu.");
   if(["ml_v1","ml_v2"].includes(family)&&!sourceRef)throw Error("Dla ML v1/v2 wymagane jest ID predykcji.");
   let snapshot;try{snapshot=JSON.parse($("tip-snapshot").value||"{}")}catch{throw Error("Snapshot nie jest poprawnym JSON-em.")}
   if(!snapshot||typeof snapshot!=="object"||Array.isArray(snapshot))throw Error("Snapshot musi być obiektem JSON.");
   const line=$("tip-line").value.trim();
   const payload={event_id:eventId,source_model_family:family,source_prediction_ref:sourceRef||null,tip_type:$("tip-type").value,market_key:market,selection_key:selection,line_value:line?Number(line):null,access_tier:$("tip-access-tier").value,publication_snapshot:snapshot,analysis_text:$("tip-analysis").value.trim()||null,idempotency_key:crypto.randomUUID()};
   if(!market||!selection)throw Error("Uzupełnij rynek i selekcję.");
   await request("/admin/tips",{method:"POST",body:JSON.stringify(payload)});
   message("Utworzono wersję roboczą. Sprawdź ją na liście przed publikacją.");
   $("published-tip-form").reset();$("tip-snapshot").value='{"odds": null, "odds_source": "", "canonical_market_id": "TENNIS_MATCH_WINNER", "selection_label": ""}';await load();
  }catch(err){message("Nie udało się utworzyć typu: "+err.message,true)}
  finally{button.disabled=false}
 });
 $("published-tips-refresh")?.addEventListener("click",load);
 $("published-tip-status")?.addEventListener("change",load);
 $("tip-event-choice")?.addEventListener("change",e=>{ $("tip-event-id").value=e.target.value;loadPredictions(); });
 $("tip-source-family")?.addEventListener("change",loadPredictions);
 $("tip-prediction-choice")?.addEventListener("change",e=>applySourcePrediction(e.target.value));

 let eventSearchTimer=null;
 $("tip-event-search")?.addEventListener("input",e=>{
  clearTimeout(eventSearchTimer);
  const query=e.target.value.trim();$("tip-event-id").value="";$("tip-prediction-choice").innerHTML='<option value="">Najpierw wybierz mecz…</option>';
  eventSearchTimer=setTimeout(()=>loadEvents(query.length>=2?query:""),250);
 });

 document.querySelector('[data-view="published-tips"]')?.addEventListener("click",()=>{load();loadEvents($("tip-event-search")?.value.trim()||"")});
 $("refresh-button")?.addEventListener("click",()=>{if(document.querySelector('[data-view="published-tips"].active'))load()});
 if(client){client.auth.onAuthStateChange((_event,s)=>{session=s;if(s&&document.querySelector('[data-view="published-tips"].active'))load()});client.auth.getSession().then(({data})=>{session=data.session||null})}
})();