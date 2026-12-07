"use strict";
(() => {
  const SUPABASE_URL = "https://aruivojpzsotaenoppti.supabase.co";
  const SUPABASE_KEY = "sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq";
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const supabase = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const $ = (id) => document.getElementById(id);
  const state = { session: null, overview: null, batches: [], currentBatch: null };
  const labels = {
    overview: "Przegląd", players: "Zawodnicy", events: "Dopasowanie meczów",
    csv: "Dopasowanie CSV", picks: "Statystyki typów"
  };
  function toast(message, error=false) {
    const node=$("global-message"); node.textContent=message; node.hidden=false;
    node.classList.toggle("error",error); window.setTimeout(()=>node.hidden=true,5000);
  }
  async function api(path, options={}) {
    if(!state.session?.access_token) throw new Error("Sesja wygasła. Zaloguj się ponownie.");
    const response=await fetch(API+path,{
      ...options,cache:"no-store",
      headers:{accept:"application/json",authorization:"Bearer "+state.session.access_token,
        ...(options.body?{"content-type":"application/json"}:{}),...(options.headers||{})}
    });
    const payload=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error((payload.message||payload.error||"Błąd API ("+response.status+")")+(payload.stage?" [etap: "+payload.stage+"]":"")+(payload.request_id?" [ID: "+payload.request_id+"]":""));
    return payload;
  }
  function showView(name) {
    document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));
    document.querySelectorAll(".nav-item").forEach(v=>v.classList.toggle("active",v.dataset.view===name));
    $("page-title").textContent=labels[name]||"Admin";
    if(name==="players") loadIdentity();
    if(name==="events") loadEvents();
    if(name==="csv") loadArchiveReviews();
    if(name==="picks") loadOverview().then(renderPicks);
  }
  function metric(label,value,detail) {
    return '<article class="metric"><span>'+label+'</span><strong>'+Number(value||0).toLocaleString("pl-PL")+'</strong><small>'+detail+'</small></article>';
  }
  async function loadOverview() {
    const data=await api("/admin/overview");
    state.overview=data.overview||{};
    $("metrics").innerHTML=[
      metric("Do weryfikacji zawodników",state.overview.pending_identity_reviews,"oczekujące tożsamości"),
      metric("Aliasów BETFAN",state.overview.pending_betfan_aliases,"oczekujące powiązania"),
      metric("Duplikaty tego samego dnia",state.overview.same_day_duplicate_groups,"grupy do kontroli"),
      metric("Kandydaci między dniami",state.overview.cross_day_candidate_pairs,"pary do weryfikacji"),
      metric("Rozliczone predykcje",state.overview.settled_predictions,"zakończone typy"),
      metric("Nierozliczone predykcje",state.overview.unsettled_predictions,"oczekujące wyniki"),
      metric("Poprawne predykcje",state.overview.model_correct,"model"),
      metric("Niedopasowani CSV",state.overview.pending_archive_identity_reviews,"oczekujące dopasowania")
    ].join("");
    $("players-count").textContent=String(state.overview.pending_identity_reviews||0);
    $("last-updated").textContent="Odczyt: "+new Date().toLocaleTimeString("pl-PL");
    renderPicks(data);
    $("audit-list").textContent="Dziennik operacji jest zapisywany po każdej decyzji. Widok historii zostanie rozszerzony w kolejnym etapie.";
  }
  function renderPicks(data=state.overview||{}) {
    const rows=data.pick_stats||[];
    $("pick-stats").innerHTML=rows.length?'<table><thead><tr><th>Typ wyniku</th><th>Rozliczone</th><th>Trafione</th><th>Nietrafione</th><th>Skuteczność</th></tr></thead><tbody>'+
      rows.map(r=>'<tr><td>'+escapeHtml(r.result_type)+'</td><td>'+r.total+'</td><td class="status valid">'+r.correct+'</td><td class="status invalid">'+r.incorrect+'</td><td>'+((r.total?100*r.correct/r.total:0).toFixed(1))+'%</td></tr>').join("")+
      '</tbody></table>':'<div class="empty-state">Brak rozliczonych typów.</div>';
  }
  function escapeHtml(value) { return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  async function loadIdentity() {
    $("identity-list").innerHTML='<div class="empty-state">Ładowanie kolejki…</div>';
    try {
      const status=$("identity-status").value;
      const data=await api("/admin/identity-review?status="+encodeURIComponent(status));
      const rows=data.reviews||[];
      $("identity-list").innerHTML=rows.length?rows.map(r=>{
        const context=r.source_context||{};
        const candidates=r.candidates||[];
        const options=candidates.map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.display_name)+(p.country_code?" · "+escapeHtml(p.country_code):"")+'</option>').join("");
        return '<article class="review-card" data-review-id="'+r.id+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(r.observed_name)+'</div><div class="review-meta">'+escapeHtml(r.provider)+' · ID: '+escapeHtml(r.provider_player_id||"brak")+' · '+new Date(r.created_at).toLocaleString("pl-PL")+'</div></div><span class="pill">'+escapeHtml(r.status)+'</span></div>'+
          '<div class="review-meta">Powód: '+escapeHtml(context.reason||context.resolution_note||"brak opisu")+'</div>'+
          '<div class="candidate-row">'+(candidates.length?'<select class="select player-choice">'+options+'</select>':'<input class="player-search" placeholder="Wyszukaj zawodnika (min. 2 znaki)" aria-label="Wyszukaj zawodnika"><select class="select player-choice" aria-label="Wybierz zawodnika" disabled><option value="">Najpierw wyszukaj…</option></select>')+'</div>'+
          (status==="pending"?'<div class="review-actions"><button class="button secondary reject-identity">Odrzuć</button><button class="button primary approve-identity" '+(candidates.length?"": "disabled")+'>Zatwierdź alias</button></div>':"")+
        '</article>';
      }).join(""):'<div class="empty-state">Brak rekordów w tej kolejce.</div>';
      bindIdentityCards();
    } catch(e) { $("identity-list").innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>'; }
  }
  function bindIdentityCards() {
    document.querySelectorAll(".review-card[data-review-id]").forEach(card=>{
      const search=card.querySelector(".player-search"), select=card.querySelector(".player-choice");
      if(search) {
        let debounce;
        search.addEventListener("input",()=>{
          clearTimeout(debounce);
          debounce=window.setTimeout(async()=>{
            if(search.value.trim().length<2)return;
            try {
              const data=await api("/admin/players/search?q="+encodeURIComponent(search.value.trim()));
              select.innerHTML='<option value="">Wybierz zawodnika…</option>'+(data.players||[]).map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.display_name)+(p.country_code?" · "+escapeHtml(p.country_code):"")+'</option>').join("");
              select.disabled=!(data.players||[]).length;
              card.querySelector(".approve-identity").disabled=select.disabled;
            } catch(e){toast(e.message,true);}
          },250);
        });
      }
      if(select)select.addEventListener("change",()=>{const btn=card.querySelector(".approve-identity");if(btn)btn.disabled=!select.value;});
      const approve=card.querySelector(".approve-identity");
      if(approve)approve.addEventListener("click",async()=>{
        if(!select.value)return;
        approve.disabled=true;
        try{await api("/admin/identity-review/"+card.dataset.reviewId+"/decision",{method:"POST",body:JSON.stringify({action:"approve",player_id:select.value})});toast("Alias zatwierdzony i zapisany w rejestrze zawodników.");await loadIdentity();await loadOverview();}
        catch(e){toast(e.message,true);approve.disabled=false;}
      });
      const reject=card.querySelector(".reject-identity");
      if(reject)reject.addEventListener("click",async()=>{
        reject.disabled=true;
        try{await api("/admin/identity-review/"+card.dataset.reviewId+"/decision",{method:"POST",body:JSON.stringify({action:"reject"})});toast("Rekord odrzucony.");await loadIdentity();await loadOverview();}
        catch(e){toast(e.message,true);reject.disabled=false;}
      });
    });
  }
  async function loadArchiveReviews() {
    const host=$("archive-review-list");
    host.innerHTML='<div class="empty-state">Ładowanie kolejki…</div>';
    try {
      const status=$("archive-review-status").value;
      const data=await api("/admin/archive-identity-review?status="+encodeURIComponent(status));
      const rows=data.reviews||[];
      $("archive-review-count").textContent=String(rows.filter(r=>r.status==="pending").length);
      host.innerHTML=rows.length?rows.map(r=>{
        const candidates=Array.isArray(r.candidate_archive_ids)?r.candidate_archive_ids:[];
        const options=candidates.map(c=>'<option value="'+escapeHtml(c.archive_player_id)+'">'+escapeHtml(c.archive_player_id)+' · '+escapeHtml((c.archive_names||[]).join(" / "))+'</option>').join("");
        const context=r.source_context||{};
        return '<article class="review-card" data-archive-review="'+r.id+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(r.observed_name)+' <span class="pill">'+escapeHtml(r.tour)+'</span></div>'+
          '<div class="review-meta">Profil: '+escapeHtml(r.canonical_player_name)+' · przeciwnik: '+escapeHtml(r.opponent_name||"—")+'</div>'+
          '<div class="review-meta">'+escapeHtml(r.tournament_name||context.tournament||"Turniej nieznany")+' · '+(r.scheduled_at?new Date(r.scheduled_at).toLocaleString("pl-PL"):"—")+'</div></div>'+
          '<span class="pill '+(r.status==="pending"?"warning":"")+'">'+escapeHtml(r.status)+'</span></div>'+
          '<div class="review-meta">Powód: '+(candidates.length>1?"kilku kandydatów":candidates.length===1?"wymaga ręcznego potwierdzenia":"brak kandydata w archiwum")+'</div>'+
          (candidates.length?'<label>Identyfikator z archiwum<select class="select archive-choice">'+options+'</select></label>':'<div class="empty-state">Nie znaleziono propozycji w archiwum. Ten przypadek wymaga rozszerzenia wyszukiwania lub odłożenia.</div>')+
          (status==="pending"?'<div class="review-actions"><button class="button secondary archive-defer">Odłóż</button><button class="button secondary archive-reject">Odrzuć</button><button class="button primary archive-approve" '+(candidates.length?"":"disabled")+'>Potwierdź dopasowanie</button></div>':"")+
        '</article>';
      }).join(""):'<div class="empty-state">Brak rekordów w tej kolejce. Nowe przypadki pojawią się po uruchomieniu workflow predykcyjnego.</div>';
      host.querySelectorAll("[data-archive-review]").forEach(card=>{
        for(const [selector,action] of [[".archive-approve","approve"],[".archive-reject","reject"],[".archive-defer","defer"]]){
          const button=card.querySelector(selector);if(!button)continue;
          button.addEventListener("click",async()=>{
            const choice=card.querySelector(".archive-choice");
            if(action==="approve"&&!choice?.value)return;
            button.disabled=true;
            try{
              await api("/admin/archive-identity-review/"+card.dataset.archiveReview+"/decision",{method:"POST",body:JSON.stringify({action,...(action==="approve"?{archive_player_id:choice.value}:{})})});
              toast(action==="approve"?"Powiązanie archiwum zapisane. Workflow wykorzysta je przy kolejnym przebiegu.":action==="reject"?"Rekord odrzucony.":"Rekord odłożony.");
              await loadArchiveReviews();await loadOverview();
            }catch(e){toast(e.message,true);button.disabled=false;}
          });
        }
      });
    }catch(e){host.innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>';}
  }
  async function loadEvents() {
    $("event-list").innerHTML='<div class="empty-state">Ładowanie kandydatów…</div>';
    try {
      const data=await api("/admin/events/review");
      const rows=data.events||[];
      $("event-list").innerHTML=rows.length?rows.map(e=>{
        const providers=(e.providers||[]).map(p=>'<span class="pill">'+escapeHtml(p.provider)+' · '+escapeHtml(p.mapping_method)+'</span>').join(" ");
        return '<article class="review-card"><div class="review-top"><div><div class="review-title">'+escapeHtml(e.player_a)+' — '+escapeHtml(e.player_b)+'</div><div class="review-meta">'+new Date(e.scheduled_at).toLocaleString("pl-PL")+' · '+escapeHtml(e.tournament_name||"Turniej nieznany")+'</div></div><span class="pill warning">'+(e.review_reason==="same_day_duplicate"?"Duplikat tego samego dnia":"Powtórzenie między dniami")+'</span></div><div class="candidate-row">'+providers+'</div><div class="review-meta">ID: '+escapeHtml(e.event_id)+'</div></article>';
      }).join(""):'<div class="empty-state">Nie znaleziono kandydatów w badanym oknie 14 dni.</div>';
    } catch(e) {$("event-list").innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>';}
  }
  async function loadBatches() {
    try {
      const data=await api("/admin/csv/batches");state.batches=data.batches||[];
      $("csv-batches").innerHTML=state.batches.length?'<table><thead><tr><th>Plik</th><th>Tour</th><th>Rekordy</th><th>Status</th><th></th></tr></thead><tbody>'+
        state.batches.map(b=>'<tr><td>'+escapeHtml(b.original_filename)+'<br><small>'+new Date(b.created_at).toLocaleString("pl-PL")+'</small></td><td>'+escapeHtml(b.source_tour)+'</td><td>'+b.total_rows+'</td><td class="status '+escapeHtml(b.status)+'">'+escapeHtml(b.status)+'</td><td><button class="button secondary open-batch" data-id="'+escapeHtml(b.id)+'">Rekordy</button></td></tr>').join("")+
        '</tbody></table>':'<div class="empty-state">Nie dodano jeszcze plików CSV.</div>';
      document.querySelectorAll(".open-batch").forEach(btn=>btn.addEventListener("click",()=>loadCsvRows(btn.dataset.id)));
    } catch(e){$("csv-batches").innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>';}
  }
  async function loadCsvRows(batchId) {
    try {
      const batch=state.batches.find(b=>b.id===batchId);state.currentBatch=batchId;
      const data=await api("/admin/csv/batches/"+batchId+"/rows");
      $("csv-review-panel").hidden=false;
      $("csv-review-subtitle").textContent=(batch?.original_filename||"CSV")+" · "+(data.rows||[]).length+" rekordów";
      const rows=data.rows||[];
      $("csv-rows").innerHTML=rows.length?'<table><thead><tr><th>#</th><th>Zawodnicy</th><th>Wynik</th><th>Walidacja</th><th>Decyzja</th><th></th></tr></thead><tbody>'+
        rows.map(r=>{
          const x=r.normalized_record||r.source_record||{};
          return '<tr><td>'+r.row_number+'</td><td>'+escapeHtml(x.winner_name||"—")+'<br>'+escapeHtml(x.loser_name||"—")+'</td><td>'+escapeHtml(x.score||"—")+'</td><td class="status '+escapeHtml(r.validation_status)+'">'+escapeHtml(r.validation_status)+'<br><small>'+escapeHtml((r.validation_errors||[]).join("; "))+'</small></td><td class="status '+escapeHtml(r.approval_status)+'">'+escapeHtml(r.approval_status)+'</td><td>'+(r.approval_status==="pending"?'<button class="button secondary row-reject" data-id="'+r.id+'">Odrzuć</button> <button class="button primary row-approve" data-id="'+r.id+'" '+(r.validation_status==="valid"?"":"disabled")+'>Zatwierdź</button>':"")+'</td></tr>';
        }).join("")+'</tbody></table>':'<div class="empty-state">Brak rekordów w paczce.</div>';
      const pendingRows=rows.filter(r=>r.approval_status==="pending").length;
      const batchDecisionReady=batch?.status==="review" && pendingRows===0 && rows.length>0;
      $("approve-csv-batch").hidden=!batchDecisionReady;
      $("reject-csv-batch").hidden=!batchDecisionReady;
      $("csv-rows").querySelectorAll(".row-approve,.row-reject").forEach(btn=>btn.addEventListener("click",async()=>{
        const action=btn.classList.contains("row-approve")?"approve":"reject";btn.disabled=true;
        try{await api("/admin/csv/batches/"+batchId+"/rows/"+btn.dataset.id,{method:"PATCH",body:JSON.stringify({action})});await loadCsvRows(batchId);await loadBatches();}
        catch(e){toast(e.message,true);btn.disabled=false;}
      }));
      for(const [buttonId,action] of [["approve-csv-batch","approve"],["reject-csv-batch","reject"]]){
        const button=$(buttonId);button.onclick=async()=>{button.disabled=true;try{
          await api("/admin/csv/batches/"+batchId+"/decision",{method:"POST",body:JSON.stringify({action})});
          toast(action==="approve"?"Paczka zatwierdzona do dalszego przetwarzania.":"Paczka odrzucona.");
          await loadBatches();await loadCsvRows(batchId);
        }catch(e){toast(e.message,true);button.disabled=false;}};
      }
    }catch(e){toast(e.message,true);}
  }
  function parseCsv(text) {
    const rows=[];let row=[],field="",quoted=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i],next=text[i+1];
      if(quoted){if(ch==='"'&&next==='"'){field+='"';i++;}else if(ch==='"'){quoted=false;}else field+=ch;}
      else if(ch==='"')quoted=true;
      else if(ch===","){row.push(field);field="";}
      else if(ch==="\n"){row.push(field);rows.push(row);row=[];field="";}
      else if(ch!=="\r")field+=ch;
    }
    if(field.length||row.length){row.push(field);rows.push(row);}
    return rows.filter(r=>r.some(v=>String(v).trim()!==""));
  }
  async function uploadCsv(event) {
    event.preventDefault();
    const file=$("csv-file").files[0];if(!file)return;
    const button=$("csv-upload");button.disabled=true;$("csv-message").textContent="Odczyt i walidacja pliku…";
    try{
      const text=await file.text();const parsed=parseCsv(text);
      if(parsed.length<2)throw new Error("Plik nie zawiera rekordów.");
      const headers=parsed[0].map((h,i)=>String(h).replace(/^\uFEFF/,"").trim());
      const required=["winner_name","loser_name","score","tourney_date"];
      const missing=required.filter(h=>!headers.includes(h));
      if(missing.length)throw new Error("Brak wymaganych kolumn: "+missing.join(", "));
      const sourceRows=parsed.slice(1).map((cells,index)=>{
        const source={};headers.forEach((h,i)=>source[h]=cells[i]??"");
        const errors=[];if(!source.winner_name.trim())errors.push("winner_name pusty");
        if(!source.loser_name.trim())errors.push("loser_name pusty");
        if(!source.score.trim())errors.push("score pusty");
        if(!/^\d{8}$/.test(source.tourney_date.trim()))errors.push("tourney_date powinien mieć format YYYYMMDD");
        return {row_number:index+2,source_record:source,normalized_record:source,validation_status:errors.length?"invalid":"valid",validation_errors:errors};
      });
      const digest=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());
      const hash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
      const batch=await api("/admin/csv/batches",{method:"POST",body:JSON.stringify({
        original_filename:file.name,source_tour:$("csv-tour").value,file_sha256:hash,schema_version:"tennis-csv-v1",total_rows:sourceRows.length,
        metadata:{file_size:file.size,header:headers,delimiter:",",source:"admin_upload"}
      })});
      for(let i=0;i<sourceRows.length;i+=3){
        await api("/admin/csv/batches/"+batch.batch.id+"/rows",{method:"POST",body:JSON.stringify({rows:sourceRows.slice(i,i+3)})});
        $("csv-message").textContent="Wysłano "+Math.min(i+3,sourceRows.length)+" / "+sourceRows.length+" rekordów…";
      }
      $("csv-message").textContent="Paczka dodana do kolejki. Rekordy są w stagingu — nie zostały dodane do zbioru treningowego.";
      $("csv-file").value="";await loadBatches();await loadOverview();
    }catch(e){$("csv-message").textContent=e.message;toast(e.message,true);}
    finally{button.disabled=false;}
  }
  async function authenticateSession(session) {
    state.session=session;
    if(!session){$("login-panel").hidden=false;$("admin-content").hidden=true;$("logout-button").hidden=true;$("admin-email").textContent="Niezalogowano";return;}
    $("login-error").textContent="";
    try{
      const me=await api("/me");
      if(me.profile?.role!=="admin")throw new Error("To konto nie ma uprawnień administratora.");
      $("login-panel").hidden=true;$("admin-content").hidden=false;$("logout-button").hidden=false;
      $("admin-email").textContent=me.profile.display_name||me.profile.email||"Administrator";
      $("connection-label").textContent="API połączone";
      await loadOverview();
    }catch(e){
      $("login-panel").hidden=false;$("admin-content").hidden=true;$("login-error").textContent=e.message;
      $("connection-label").textContent="Brak dostępu";
    }
  }
  if(!supabase){$("login-error").textContent="Nie udało się uruchomić modułu logowania.";return;}
  $("login-form").addEventListener("submit",async e=>{
    e.preventDefault();$("login-error").textContent="";
    const {data,error}=await supabase.auth.signInWithPassword({email:$("login-email").value.trim(),password:$("login-password").value});
    if(error){$("login-error").textContent=error.message;return;}
    await authenticateSession(data.session);
  });
  $("logout-button").addEventListener("click",async()=>{await supabase.auth.signOut();state.session=null;await authenticateSession(null);});
  $("refresh-button").addEventListener("click",async()=>{try{await loadOverview();const active=document.querySelector(".nav-item.active")?.dataset.view;if(active==="players")await loadIdentity();if(active==="events")await loadEvents();if(active==="csv")await loadArchiveReviews();toast("Dane odświeżone.");}catch(e){toast(e.message,true);}});
  document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.view)));
  $("identity-status").addEventListener("change",loadIdentity);
  if($("archive-review-status")) $("archive-review-status").addEventListener("change",loadArchiveReviews);

  supabase.auth.onAuthStateChange((_event,session)=>{state.session=session;});
  supabase.auth.getSession().then(({data})=>authenticateSession(data.session));
})();