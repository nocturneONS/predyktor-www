"use strict";
(() => {
  const SUPABASE_URL = "https://aruivojpzsotaenoppti.supabase.co";
  const SUPABASE_KEY = "sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq";
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const supabase = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const $ = (id) => document.getElementById(id);
  const state = { session: null, overview: null, archiveSearchIndex: null, archiveSearchPromise: null };
  const labels = {
    overview: "Przegląd", players: "Zawodnicy", events: "Dopasowanie meczów",
    fixtures: "Nierozpoznane mecze", csv: "Dopasowanie archiwum", picks: "Historia typów", rankings: "Zatwierdzanie rankingu"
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
    if(!response.ok) throw new Error((payload.message||payload.error||"Błąd API ("+response.status+")")+(payload.stage?" [etap: "+payload.stage+"]":"")+(payload.error_code?" [kod: "+payload.error_code+"]":"")+(payload.request_id?" [ID: "+payload.request_id+"]":""));
    return payload;
  }
  function showView(name) {
    document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));
    document.querySelectorAll(".nav-item").forEach(v=>v.classList.toggle("active",v.dataset.view===name));
    $("page-title").textContent=labels[name]||"Admin";
    if(name==="players") loadIdentity();
    if(name==="events") loadEvents();
    if(name==="fixtures") loadEventMatchReviews();
    if(name==="csv") loadArchiveReviews();
    if(name==="picks") loadZeusHistory();
    if(name==="rankings") loadRankingReviews();
  }
  function metric(label,value,detail) {
    return '<article class="metric"><span>'+label+'</span><strong>'+Number(value||0).toLocaleString("pl-PL")+'</strong><small>'+detail+'</small></article>';
  }
  async function loadOverview() {
    const data=await api("/admin/overview");
    state.overview=data.overview||{};
    $("metrics").innerHTML=[
      metric("Do weryfikacji zawodników",state.overview.pending_identity_reviews,"oczekujące tożsamości"),
      metric("Nierozpoznane mecze",state.overview.pending_event_match_reviews,"oczekujące decyzji administratora"),
      metric("Aliasów BETFAN",state.overview.pending_betfan_aliases,"oczekujące powiązania"),
      metric("Duplikaty tego samego dnia",state.overview.same_day_duplicate_groups,"grupy do kontroli"),
      metric("Kandydaci między dniami",state.overview.cross_day_candidate_pairs,"pary do weryfikacji"),
      metric("Rozliczone predykcje",state.overview.settled_predictions,"zakończone typy"),
      metric("Nierozliczone predykcje",state.overview.unsettled_predictions,"oczekujące wyniki"),
      metric("Poprawne predykcje",state.overview.model_correct,"model"),
      metric("Niedopasowani CSV",state.overview.pending_archive_identity_reviews,"oczekujące dopasowania")
    ].join("");
    $("players-count").textContent=String(state.overview.pending_identity_reviews||0);
    $("fixture-review-count").textContent=String(state.overview.pending_event_match_reviews||0);
    $("last-updated").textContent="Odczyt: "+new Date().toLocaleTimeString("pl-PL");
    $("audit-list").textContent="Dziennik operacji jest zapisywany po każdej decyzji. Widok historii zostanie rozszerzony w kolejnym etapie.";
  }

  async function loadRankingReviews() {
    const host=$("ranking-review-list");
    host.innerHTML='<div class="empty-state">Ładowanie kolejki rankingowej…</div>';
    try {
      const status=$("ranking-review-status").value;
      const data=await api("/admin/ranking-review?status="+encodeURIComponent(status));
      const rows=data.reviews||[];
      $("ranking-review-count").textContent=String(rows.filter(r=>r.status==="pending").length);
      host.innerHTML=rows.length?rows.map(r=>{
        const candidates=r.candidates||[];
        const options=candidates.map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.display_name)+(p.country_code?' · '+escapeHtml(p.country_code):'')+'</option>').join("");
        const prior=r.raw_entry?.previous_ranking;
        return '<article class="review-card" data-ranking-review-id="'+r.id+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(r.observed_name)+'</div>'+
          '<div class="review-meta">'+escapeHtml(r.tour)+' · ranking z '+new Date(r.ranking_date).toLocaleDateString("pl-PL")+' · pozycja '+Number(r.ranking_position)+'</div></div>'+
          '<span class="pill">'+escapeHtml(r.status)+'</span></div>'+
          '<div class="review-meta">Kraj: '+escapeHtml(r.country_code||"brak w PDF")+' · Punkty: '+Number(r.points||0).toLocaleString("pl-PL")+(prior?' · Poprzednia pozycja: '+Number(prior):'')+'</div>'+
          '<div class="review-meta">Kandydaci: '+candidates.length+'</div>'+
          (status==="pending"?
            '<div class="candidate-row"><select class="select ranking-player-choice"><option value="">Wybierz właściwego zawodnika…</option>'+options+'</select></div>'+
            '<div class="review-actions"><button class="button secondary reject-ranking">Odrzuć</button><button class="button primary approve-ranking" disabled>Zatwierdź i przypisz ranking</button></div>'
            :'<div class="review-meta">'+(r.resolved_player_id?'Przypisano do profilu '+escapeHtml(r.resolved_player_id):'')+'</div>')+
          '</article>';
      }).join(""):'<div class="empty-state">Brak rekordów w tej kolejce.</div>';
      host.querySelectorAll("[data-ranking-review-id]").forEach(card=>{
        const select=card.querySelector(".ranking-player-choice");
        const approve=card.querySelector(".approve-ranking");
        if(select&&approve)select.addEventListener("change",()=>approve.disabled=!select.value);
        if(approve)approve.addEventListener("click",async()=>{
          if(!select.value)return;
          approve.disabled=true;
          try{
            await api("/admin/ranking-review/"+card.dataset.rankingReviewId+"/decision",{method:"POST",body:JSON.stringify({action:"approve",player_id:select.value})});
            toast("Ranking przypisany do istniejącego zawodnika.");await loadRankingReviews();
          }catch(e){toast(e.message,true);approve.disabled=false;}
        });
        const reject=card.querySelector(".reject-ranking");
        if(reject)reject.addEventListener("click",async()=>{
          reject.disabled=true;
          try{await api("/admin/ranking-review/"+card.dataset.rankingReviewId+"/decision",{method:"POST",body:JSON.stringify({action:"reject"})});toast("Przypadek odrzucony.");await loadRankingReviews();}
          catch(e){toast(e.message,true);reject.disabled=false;}
        });
      });
    } catch(e) { host.innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>'; }
  }

  async function loadZeusHistory() {
    const host=$("zeus-history");
    host.innerHTML='<div class="empty-state">Ładowanie historii Zeusa…</div>';
    try {
      const data=await api("/admin/strategy-picks");
      const rows=data.picks||[];
      host.innerHTML=rows.length
        ? '<table><thead><tr><th>Publikacja</th><th>Mecz</th><th>Rozgrywki</th><th>Typ</th><th>Selekcja</th><th>Bukmacher</th><th>Kurs</th><th>Decyzja</th></tr></thead><tbody>'+
          rows.map(r=>{
            const published=r.created_at?new Date(r.created_at).toLocaleString("pl-PL"):"—";
            const kickoff=r.kickoff_utc?new Date(r.kickoff_utc).toLocaleString("pl-PL"):"—";
            const bookmaker=({sts:"STS",efortuna:"eFortuna",betclic:"Betclic",lvbet:"LVBet",superbet:"Superbet",betfan:"BETFAN"})[String(r.bookmaker||"").toLowerCase()]||String(r.bookmaker||"—");
            const type=r.pick_type==="correct_score"?"Dokładny wynik":"Zwycięzca";
            const decision=r.decision_reason==="underdog_drop_3plus"
              ?"Underdog — spadek kursu u "+Number(r.underdog_drop_count||0)+" bukmacherów"
              :"Faworyt rynku — domyślny typ";
            return '<tr><td>'+escapeHtml(published)+'<div class="review-meta">'+escapeHtml(kickoff)+'</div></td>'+
              '<td><b>'+escapeHtml(r.player_a)+' – '+escapeHtml(r.player_b)+'</b><div class="review-meta">'+escapeHtml(r.tourney_name||"")+'</div></td>'+
              '<td>'+escapeHtml(r.tour||"—")+'</td><td>'+type+'</td><td>'+escapeHtml(r.selection||"—")+'</td>'+
              '<td>'+escapeHtml(bookmaker)+'</td><td><b>'+Number(r.odds).toFixed(2)+'</b></td><td>'+escapeHtml(decision)+'</td></tr>';
          }).join("")+'</tbody></table>'
        : '<div class="empty-state">Brak opublikowanych typów Zeusa.</div>';
    } catch(e) {
      host.innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>';
    }
  }
  function escapeHtml(value) { return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  async function loadIdentity() {
    $("identity-list").innerHTML='<div class="empty-state">Ładowanie kolejki…</div>';
    try {
      const status=$("identity-status").value;
      const data=await api("/admin/identity-review?status="+encodeURIComponent(status));
      const rows=data.reviews||[];
      const relatedIdentities=new Map();
      rows.forEach(r=>{
        const key=String(r.normalized_name||r.observed_name).split(/\s+/).filter(Boolean).sort().join(" ");
        if(!relatedIdentities.has(key))relatedIdentities.set(key,{count:0,providers:new Set()});
        const group=relatedIdentities.get(key);group.count+=1;group.providers.add(r.provider);
      });
      $("identity-list").innerHTML=rows.length?rows.map(r=>{
        const context=r.source_context||{};
        const relatedKey=String(r.normalized_name||r.observed_name).split(/\s+/).filter(Boolean).sort().join(" ");
        const related=relatedIdentities.get(relatedKey);
        const relatedInfo=related&&related.count>1
          ? '<div class="review-meta">Powiązane wpisy: '+related.count+' rekordów z '+escapeHtml([...related.providers].join(", "))+'. To może być ta sama osoba, a nie niezależne potwierdzenia.</div>'
          : "";
        const opponentInfo=context.known_opponent_name
          ? '<div class="review-meta">Kontekst przeciwnika: '+escapeHtml(context.known_opponent_name)+
            (context.candidate_canonical_opponent?' · kandydat kanoniczny: '+escapeHtml(context.candidate_canonical_opponent):"")+'</div>'
          : "";
        const fixtureContext=context.fixture&&typeof context.fixture==="object"?context.fixture:{};
        const fixtureInfo=fixtureContext.participant_a_name
          ? '<div class="review-meta">Mecz: '+escapeHtml(fixtureContext.participant_a_name)+' vs '+escapeHtml(fixtureContext.participant_b_name||"—")+
            ' · '+escapeHtml(fixtureContext.tournament_name||"turniej nieznany")+
            ' · '+(fixtureContext.scheduled_at?new Date(fixtureContext.scheduled_at).toLocaleString("pl-PL"):"data nieznana")+
            (fixtureContext.fixture_name?' · Nazwa wydarzenia: '+escapeHtml(fixtureContext.fixture_name):"")+
            (context.provider_event_id?' · ID wydarzenia: '+escapeHtml(context.provider_event_id):"")+'</div>'
          : "";
        const candidates=r.candidates||[];
        const options=candidates.map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.display_name)+(p.country_code?" · "+escapeHtml(p.country_code):"")+'</option>').join("");
        return '<article class="review-card" data-review-id="'+r.id+'" data-observed-name="'+escapeHtml(r.observed_name)+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(r.observed_name)+'</div><div class="review-meta">'+escapeHtml(r.provider)+' · ID: '+escapeHtml(r.provider_player_id||"brak")+' · '+new Date(r.created_at).toLocaleString("pl-PL")+'</div></div><span class="pill">'+escapeHtml(r.status)+'</span></div>'+
          '<div class="review-meta">Powód: '+escapeHtml(context.reason||context.resolution_note||"brak opisu")+'</div>'+relatedInfo+opponentInfo+fixtureInfo+
          '<div class="review-meta">Podpowiedzi systemowe nie są potwierdzeniem tożsamości. Aby zatwierdzić, wykonaj ręczne wyszukiwanie i wybierz istniejący profil z archiwum. Nie tworzymy profili na podstawie nazw bukmacherów.</div>'+
          '<div class="candidate-row identity-candidate-row">'+
            '<input class="player-search" placeholder="Wyszukaj zawodnika ręcznie (min. 2 znaki)" aria-label="Wyszukaj zawodnika">'+
            '<select class="select player-choice" aria-label="Wybierz sugerowanego zawodnika" '+(candidates.length?"":"disabled")+'>'+
              (candidates.length?'<option value="">Wybierz propozycję…</option>'+candidates.map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.display_name)+(p.country_code?" · "+escapeHtml(p.country_code):"")+(p.match_type==="provider-id"?" · ID źródła już przypisane":p.match_type==="stored"?" · zapisany kandydat":p.match_type==="exact"?" · dokładna nazwa":p.match_type==="confirmed-alias"?" · potwierdzony alias + imię":" · zgodność imienia i nazwiska")+'</option>').join(""):'<option value="">Brak propozycji — wyszukaj ręcznie</option>')+
            '</select></div>'+
          (status==="pending"?'<div class="review-actions"><button class="button secondary reject-identity">Odrzuć</button><button class="button primary approve-identity" '+"disabled"+'>Zatwierdź alias</button></div>':"")+
        '</article>';
      }).join(""):'<div class="empty-state">Brak rekordów w tej kolejce.</div>';
      bindIdentityCards();
    } catch(e) { $("identity-list").innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>'; }
  }
  function bindIdentityCards() {
    document.querySelectorAll(".review-card[data-review-id]").forEach(card=>{
      const search=card.querySelector(".player-search"), select=card.querySelector(".player-choice");
      if(select)select.dataset.manualSearch="false";
      if(search) {
        let debounce;
        search.addEventListener("input",()=>{
          if(select)select.dataset.manualSearch="false";
          const approveButton=card.querySelector(".approve-identity");
          if(approveButton)approveButton.disabled=true;
          clearTimeout(debounce);
          debounce=window.setTimeout(async()=>{
            if(search.value.trim().length<2)return;
            try {
              const data=await api("/admin/players/search?q="+encodeURIComponent(search.value.trim())+"&archive_only=1");
              select.innerHTML='<option value="">Wybierz zawodnika…</option>'+(data.players||[]).map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.display_name)+(p.country_code?" · "+escapeHtml(p.country_code):"")+'</option>').join("");
              select.disabled=!(data.players||[]).length;
              select.dataset.manualSearch="true";
              card.querySelector(".approve-identity").disabled=!select.value || select.disabled;
            } catch(e){toast(e.message,true);}
          },250);
        });
      }
      if(select)select.addEventListener("change",()=>{const btn=card.querySelector(".approve-identity");if(btn)btn.disabled=!select.value||select.dataset.manualSearch!=="true";});
      const approve=card.querySelector(".approve-identity");
      if(approve)approve.addEventListener("click",async()=>{
        if(!select.value)return;
        approve.disabled=true;
        try{await api("/admin/identity-review/"+card.dataset.reviewId+"/decision",{method:"POST",body:JSON.stringify({action:"approve",player_id:select.value,manual:select.dataset.manualSearch==="true"})});toast("Alias zatwierdzony i zapisany w rejestrze zawodników.");await loadIdentity();await loadOverview();}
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
  function foldedPlayerTokens(value) {
    return String(value||"").normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"")
      .toLowerCase().replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u")
      .replace(/[^a-z0-9]+/g," ").trim().split(/\\s+/).filter(Boolean);
  }
  function abbreviatedPlayerMatch(observed, canonical) {
    const o=foldedPlayerTokens(observed), c=foldedPlayerTokens(canonical);
    if(!o.length||!c.length)return false;
    if(o.join(" ")===c.join(" ")||o.join(" ")===c.slice().reverse().join(" "))return true;
    const initials=o.filter(t=>t.length===1), surname=o.filter(t=>t.length>1);
    if(!initials.length||!surname.length)return false;
    const surnameKey=surname.join(" "), observedInitials=initials.join("");
    for(let n=1;n<=c.length-surname.length;n++){
      for(let offset=0;offset<=c.length-surname.length;offset++){
        const part=c.slice(offset,offset+surname.length);
        if(part.join(" ")!==surnameKey)continue;
        if(offset!==0&&offset+surname.length!==c.length)continue;
        const given=offset===0?c.slice(surname.length):c.slice(0,offset);
        const canonicalInitials=given.map(t=>t[0]).join("");
        if(canonicalInitials&&(observedInitials.startsWith(canonicalInitials)||canonicalInitials.startsWith(observedInitials)))return true;
      }
    }
    return false;
  }
  async function loadEventMatchReviews() {
    const host=$("fixture-review-list");
    host.innerHTML='<div class="empty-state">Ładowanie nierozpoznanych meczów…</div>';
    try {
      const status=$("fixture-review-status").value;
      const data=await api("/admin/event-match-review?status="+encodeURIComponent(status));
      const rows=data.reviews||[];
      host.innerHTML=rows.length?rows.map(r=>{
        const fixture=r.observed_fixture||{};
        const nameA=fixture.participant_a_name||"Nieznany zawodnik A";
        const nameB=fixture.participant_b_name||"Nieznany zawodnik B";
        const fixtureName=fixture.fixture_name||nameA+" vs "+nameB;
        const scheduled=fixture.scheduled_at?new Date(fixture.scheduled_at).toLocaleString("pl-PL"):"Data nieznana";
        const candidateEvents=Array.isArray(r.candidate_events)?r.candidate_events:[];
        const playerMap=new Map();
        candidateEvents.forEach(e=>{
          if(e.player_a_id)playerMap.set(e.player_a_id,{id:e.player_a_id,name:e.player_a,archive:e.player_a_archive===true});
          if(e.player_b_id)playerMap.set(e.player_b_id,{id:e.player_b_id,name:e.player_b,archive:e.player_b_archive===true});
        });
        const playerList=[...playerMap.values()];
        const options=playerList.map(p=>'<option value="'+escapeHtml(p.id)+'" data-name="'+escapeHtml(p.name)+'" data-archive="'+String(p.archive)+'">'+escapeHtml(p.name)+(p.archive?' · archiwum OK':' · brak historii archiwalnej')+'</option>').join("");
        const candidateHtml=candidateEvents.length?candidateEvents.map(e=>
          '<div class="fixture-candidate"><div><b>'+escapeHtml(e.player_a)+' — '+escapeHtml(e.player_b)+'</b>'+
          '<div class="review-meta">'+escapeHtml(e.tournament_name||"Turniej nieznany")+' · '+(e.scheduled_at?new Date(e.scheduled_at).toLocaleString("pl-PL"):"data nieznana")+
          (Number.isFinite(Number(e.time_delta_minutes))?' · różnica czasu: '+Number(e.time_delta_minutes)+' min':'')+
          ' · archiwum: '+(e.player_a_archive&&e.player_b_archive?'obaj zawodnicy':'brak historii u co najmniej jednego zawodnika')+'</div></div>'+
          '<span class="pill">'+(e.player_a_archive&&e.player_b_archive?'gotowy do weryfikacji':'brak archiwum')+'</span></div>'
        ).join(""):'<div class="empty-state">Nie znaleziono meczu-kandydata. Użyj wyszukiwania kanonicznych zawodników po obu stronach.</div>';
        const actionable=status==="pending"||status==="deferred";
        const reasonLabels={
          no_corroborated_event_candidates:"Brak potwierdzonego wydarzenia w katalogu kanonicznym",
          no_two_sided_name_match:"Nie udało się niezależnie potwierdzić obu zawodników",
          multiple_same_day_pair_matches:"Kilka wydarzeń pasuje do tej samej pary i daty",
          tournament_context_mismatch:"Zawodnicy pasują, ale nazwa turnieju jest sprzeczna"
        };
        const reasonLabel=reasonLabels[fixture.reason]||fixture.reason||"Brak jednoznacznego dopasowania";
        return '<article class="review-card fixture-review-card" data-fixture-review="'+escapeHtml(r.id)+'" data-observed-a="'+escapeHtml(nameA)+'" data-observed-b="'+escapeHtml(nameB)+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(fixtureName)+'</div>'+
          '<div class="review-meta">'+escapeHtml(r.provider)+' · ID wydarzenia: '+escapeHtml(r.provider_event_id)+'</div>'+
          '<div class="review-meta">'+escapeHtml(fixture.tournament_name||"Turniej nieznany")+' · '+escapeHtml(fixture.competition_label||"Kategoria nieznana")+' · '+scheduled+'</div></div>'+
          '<span class="pill '+(status==="pending"?"warning":"")+'">'+escapeHtml(r.status)+'</span></div>'+
          '<div class="fixture-participants">'+
            '<div class="fixture-participant"><label>Strona A · '+escapeHtml(nameA)+'<input class="fixture-player-search" data-side="a" placeholder="Wyszukaj kanonicznego zawodnika"></label>'+
              '<select class="select fixture-player-choice" data-side="a"><option value="">Wybierz zawodnika A…</option>'+options+'</select></div>'+
            '<div class="fixture-participant"><label>Strona B · '+escapeHtml(nameB)+'<input class="fixture-player-search" data-side="b" placeholder="Wyszukaj kanonicznego zawodnika"></label>'+
              '<select class="select fixture-player-choice" data-side="b"><option value="">Wybierz zawodnika B…</option>'+options+'</select></div>'+
          '</div>'+
          '<div class="fixture-candidate-list"><div class="review-meta">Powód: '+escapeHtml(reasonLabel)+'</div>'+candidateHtml+'</div>'+
          '<div class="review-meta fixture-approval-hint"></div>'+
          (actionable?'<div class="review-actions"><button class="button secondary fixture-reject">Odrzuć</button><button class="button secondary fixture-no-candidate">Brak właściwego kandydata</button><button class="button primary fixture-approve" disabled>Zatwierdź dopasowanie</button></div>':"")+
        '</article>';
      }).join(""):'<div class="empty-state">Brak rekordów w tej kolejce.</div>';

      host.querySelectorAll(".fixture-review-card").forEach(card=>{
        const selects=[...card.querySelectorAll(".fixture-player-choice")];
        const approve=card.querySelector(".fixture-approve");
        const hint=card.querySelector(".fixture-approval-hint");
        const refreshApprove=()=>{
          const selected=selects.map(s=>s.selectedOptions[0]);
          const samePlayer=Boolean(selects[0]?.value&&selects[1]?.value&&selects[0].value===selects[1].value);
          const distinct=selects[0]?.value&&selects[1]?.value&&!samePlayer;
          const archiveReady=selected.every(o=>o&&o.dataset.archive==="true");
          if(approve)approve.disabled=!(distinct&&archiveReady);
          if(hint)hint.textContent=!distinct?"Wybierz dwóch różnych zawodników.":!archiveReady?"Nie można zatwierdzić: co najmniej jeden wybrany profil nie ma potwierdzonej historii archiwalnej.":"Oba profile mają historię archiwalną. Sprawdź jeszcze zgodność zawodników i godziny meczu.";
        };
        const playerList=[...new Map([...selects].flatMap(s=>[...s.options].filter(o=>o.value).map(o=>[o.value,{id:o.value,name:o.dataset.name||o.textContent,archive:o.dataset.archive==="true"}]))).values()];
        const autoSelect=(side,observed)=>{
          const matches=playerList.filter(p=>abbreviatedPlayerMatch(observed,p.name));
          if(matches.length===1){const select=card.querySelector('.fixture-player-choice[data-side="'+side+'"]');select.value=matches[0].id;}
        };
        autoSelect("a",card.dataset.observedA||"");
        autoSelect("b",card.dataset.observedB||"");
        selects.forEach(select=>select.addEventListener("change",refreshApprove));
        refreshApprove();
        card.querySelectorAll(".fixture-player-search").forEach(search=>{
          let debounce;
          search.addEventListener("input",()=>{
            clearTimeout(debounce);
            debounce=window.setTimeout(async()=>{
              if(search.value.trim().length<2)return;
              try{
                const result=await api("/admin/players/search?q="+encodeURIComponent(search.value.trim())+"&archive_only=0");
                const select=card.querySelector('.fixture-player-choice[data-side="'+search.dataset.side+'"]');
                const options=(result.players||[]).map(p=>'<option value="'+escapeHtml(p.id)+'" data-name="'+escapeHtml(p.display_name)+'" data-archive="'+String(p.has_archive_identity===true)+'">'+escapeHtml(p.display_name)+(p.country_code?" · "+escapeHtml(p.country_code):"")+(p.has_archive_identity?" · archiwum OK":" · brak historii archiwalnej")+'</option>').join("");
                select.innerHTML='<option value="">Wybierz kanonicznego zawodnika…</option>'+options;
                select.disabled=!(result.players||[]).length;
                refreshApprove();
              }catch(e){toast(e.message,true);}
            },250);
          });
        });
        approve?.addEventListener("click",async()=>{
          if(approve.disabled)return;
          if(!window.confirm("Zatwierdzić przypisanie obu zawodników? System zapisze aliasy bukmachera i mapowanie wydarzenia w bazie."))return;
          approve.disabled=true;
          try{
            await api("/admin/event-match-review/"+card.dataset.fixtureReview+"/decision",{method:"POST",body:JSON.stringify({action:"approve",player_a_id:selects[0].value,player_b_id:selects[1].value})});
            toast("Dopasowanie meczu zatwierdzone. Alias i mapowanie zostały zapisane.");
            await loadEventMatchReviews();await loadOverview();
          }catch(e){toast(e.message,true);refreshApprove();}
        });
        const noCandidate=card.querySelector(".fixture-no-candidate");
        noCandidate?.addEventListener("click",async()=>{
          if(!window.confirm("Nie ma właściwych kandydatów? Obaj zawodnicy zostaną przekazani do osobnej kolejki identyfikacji, a ten mecz pozostanie bez predykcji."))return;
          noCandidate.disabled=true;
          try{
            await api("/admin/event-match-review/"+card.dataset.fixtureReview+"/decision",{method:"POST",body:JSON.stringify({action:"no_candidate"})});
            toast("Obaj zawodnicy trafili do kolejki weryfikacji tożsamości.");
            await loadEventMatchReviews();await loadOverview();
          }catch(e){toast(e.message,true);noCandidate.disabled=false;}
        });
        const reject=card.querySelector(".fixture-reject");
        reject?.addEventListener("click",async()=>{
          if(!window.confirm("Odrzucić ten rekord dopasowania? Predykcja nadal nie zostanie uruchomiona."))return;
          reject.disabled=true;
          try{
            await api("/admin/event-match-review/"+card.dataset.fixtureReview+"/decision",{method:"POST",body:JSON.stringify({action:"reject"})});
            toast("Rekord odrzucony.");await loadEventMatchReviews();await loadOverview();
          }catch(e){toast(e.message,true);reject.disabled=false;}
        });
      });
    }catch(e){host.innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>';}
  }

  async function loadArchiveSearchIndex() {
    if (state.archiveSearchIndex) return state.archiveSearchIndex;
    if (!state.archiveSearchPromise) {
      state.archiveSearchPromise = fetch("./data/archive-search-index.json", { cache: "no-store" })
        .then(async response => {
          if (!response.ok) throw new Error("Nie udało się pobrać indeksu archiwum ("+response.status+").");
          const payload = await response.json();
          if (!Array.isArray(payload.entries)) throw new Error("Nieprawidłowy indeks archiwum.");
          state.archiveSearchIndex = payload;
          return payload;
        })
        .catch(error => { state.archiveSearchPromise = null; throw error; });
    }
    return state.archiveSearchPromise;
  }

  function normalizeArchiveSearch(value) {
    return String(value||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"")
      .toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\\s+/g," ");
  }

  function archiveTokenDistanceAtMostOne(a,b) {
    if (a===b) return true;
    if (Math.abs(a.length-b.length)>1 || Math.min(a.length,b.length)<5) return false;
    let i=0,j=0,differences=0;
    while(i<a.length&&j<b.length){
      if(a[i]===b[j]){i++;j++;continue;}
      if(++differences>1)return false;
      if(a.length>b.length)i++;
      else if(b.length>a.length)j++;
      else {i++;j++;}
    }
    return differences+(i<a.length||j<b.length?1:0)<=1;
  }

  function searchArchiveEntries(query, reviewTour) {
    const normalized = normalizeArchiveSearch(query);
    if (normalized.length < 2 || !state.archiveSearchIndex) return [];
    const tokens = normalized.split(" ").filter(Boolean);
    const allowedTour = reviewTour === "WTA" ? "WTA" : "ATP";
    const scored = [];
    for (const entry of state.archiveSearchIndex.entries) {
      if (entry.tour !== allowedTour) continue;
      if (reviewTour === "CHALLENGER" && entry.source !== "Challanger") continue;
      const name = entry.normalized_name || normalizeArchiveSearch(entry.name);
      const nameTokens = name.split(" ");
      const id = String(entry.archive_player_id||"").toLowerCase();
      let score = 0;
      if (name === normalized) score = 100;
      else if (name.startsWith(normalized)) score = 85;
      else if (name.includes(normalized)) score = 70;
      else if (tokens.every(token => nameTokens.includes(token))) score = 60;
      else if (tokens.every(token => nameTokens.some(part=>archiveTokenDistanceAtMostOne(token,part)))) score = 42;
      else if (id && id.includes(normalized.replace(/ /g,""))) score = 50;
      if (!score) continue;
      scored.push({ entry, score });
    }
    scored.sort((a,b) => b.score-a.score ||
      String(a.entry.name).localeCompare(String(b.entry.name)) ||
      String(a.entry.source).localeCompare(String(b.entry.source)));
    return scored.slice(0,12).map(item=>item.entry);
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
        const options=candidates.map(c=>'<option value="'+escapeHtml(c.archive_player_id)+'">'+escapeHtml(c.archive_player_id)+' · '+escapeHtml((c.archive_names||[]).join(" / "))+(c.source?' · '+escapeHtml(c.source):'')+'</option>').join("");
        const context=r.source_context||{};
        const aliases=Array.isArray(r.canonical_aliases)?r.canonical_aliases:[];
        const providerIds=Array.isArray(r.existing_provider_ids)?r.existing_provider_ids:[];
        const sourceOpponent=r.observed_opponent_name||context.opponent_name||"";
        const archiveIds=providerIds.filter(x=>x.provider==="predyktor_archive"||String(x.provider||"").startsWith("predyktor_archive:"));
        const aliasText=aliases.slice(0,5).map(x=>x.alias+" ["+(x.provider||"bez źródła")+"]").join(" · ");
        const reason=!candidates.length
          ?"Workflow nie znalazł kandydata — możesz wyszukać go ręcznie w CSV."
          :candidates.length===1?"Jeden kandydat wymaga ręcznego potwierdzenia.":"Kilku kandydatów wymaga ręcznego rozstrzygnięcia.";
        const searchPanel=status==="pending"
          ?'<div class="archive-manual-search"><label>Wyszukaj zawodnika bezpośrednio w archiwum CSV<input class="archive-search-input" type="search" autocomplete="off" placeholder="Wpisz nazwisko, np. Moeller…" /></label><div class="archive-search-hint">Wszystkie dostępne sezony · ATP / Challenger'+(r.tour==="WTA"?' / WTA':'')+' · wyniki z indeksu nazw i identyfikatorów, bez importowania meczów do NeonDB</div><div class="archive-search-results" aria-live="polite"></div></div>'
          :'';
        return '<article class="review-card" data-archive-review="'+r.id+'" data-archive-tour="'+escapeHtml(r.tour)+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(r.observed_name)+' <span class="pill">'+escapeHtml(r.tour)+'</span></div>'+
          '<div class="review-meta">Profil kanoniczny: '+escapeHtml(r.canonical_player_name)+' · przeciwnik meczu: '+escapeHtml(r.opponent_name||"—")+'</div>'+
          '<div class="review-meta">Nazwa przeciwnika ze źródła: '+escapeHtml(sourceOpponent||"—")+'</div>'+
          '<div class="review-meta">'+escapeHtml(r.tournament_name||context.tournament||"Turniej nieznany")+' · '+(r.scheduled_at?new Date(r.scheduled_at).toLocaleString("pl-PL"):"—")+'</div></div>'+
          '<span class="pill '+(r.status==="pending"?"warning":"")+'">'+escapeHtml(r.status)+'</span></div>'+
          '<div class="review-meta">Powód: '+escapeHtml(reason)+'</div>'+
          '<div class="review-meta">Istniejące aliasy: '+escapeHtml(aliasText||"brak")+'</div>'+
          '<div class="review-meta">ID archiwum już przypisane: '+escapeHtml(archiveIds.map(x=>x.provider_player_id).join(", ")||"brak")+'</div>'+
          searchPanel+
          (candidates.length?'<label>Identyfikator z archiwum<select class="select archive-choice">'+options+'</select></label>':'<div class="empty-state">Brak zapisanych kandydatów. Wyszukaj zawodnika powyżej, aby dodać potwierdzony rekord z CSV.</div>')+
          (status==="pending"?'<div class="review-actions"><button class="button secondary archive-defer">Odłóż</button><button class="button secondary archive-reject">Odrzuć</button><button class="button primary archive-approve" '+(candidates.length?"":"disabled")+'>Potwierdź dopasowanie</button></div>':"")+
        '</article>';
      }).join(""):'<div class="empty-state">Brak rekordów w tej kolejce.</div>';

      host.querySelectorAll("[data-archive-review]").forEach(card=>{
        const searchInput=card.querySelector(".archive-search-input");
        const searchResults=card.querySelector(".archive-search-results");
        let searchTimer=null;
        searchInput?.addEventListener("input",()=>{
          window.clearTimeout(searchTimer);
          const query=searchInput.value;
          if(normalizeArchiveSearch(query).length<2){
            searchResults.innerHTML='<div class="archive-search-empty">Wpisz co najmniej 2 znaki.</div>';
            return;
          }
          searchResults.innerHTML='<div class="archive-search-empty">Wyszukiwanie…</div>';
          searchTimer=window.setTimeout(async()=>{
            try{
              await loadArchiveSearchIndex();
              const results=searchArchiveEntries(query,card.dataset.archiveTour);
              if(!results.length){
                searchResults.innerHTML='<div class="archive-search-empty">Brak wyników. Spróbuj nazwiska, innej pisowni lub ID.</div>';
                return;
              }
              searchResults.innerHTML=results.map((entry,index)=>{
                const id=entry.archive_player_id;
                const seasons=(entry.seasons||[]).join(", ");
                const keys=entry.archive_identity_keys||[];
                const addButton=id
                  ?'<button class="button secondary archive-add-candidate" data-result-index="'+index+'">Dodaj do kandydatów</button>'
                  :'<span class="pill warning">Brak ID w CSV</span>';
                return '<div class="archive-search-result" data-result-index="'+index+'"><div class="archive-search-result-main"><strong>'+escapeHtml(entry.name)+'</strong><div class="review-meta">'+escapeHtml(entry.source)+' · '+escapeHtml(entry.tour)+' · sezony: '+escapeHtml(seasons||"—")+'</div><div class="review-meta">ID: '+escapeHtml(id||"brak")+' · wystąpienia: '+Number(entry.occurrences||0).toLocaleString("pl-PL")+'</div></div>'+addButton+'</div>';
              }).join("");
              searchResults.querySelectorAll(".archive-add-candidate").forEach(button=>{
                button.addEventListener("click",async()=>{
                  const entry=results[Number(button.dataset.resultIndex)];
                  if(!entry?.archive_player_id)return;
                  button.disabled=true;
                  try{
                    const seasons=entry.seasons||[];
                    const selectedSeason=seasons[0];
                    await api("/admin/archive-identity-review/"+card.dataset.archiveReview+"/candidate",{
                      method:"POST",
                      body:JSON.stringify({
                        source:entry.source,tour:card.dataset.archiveTour,
                        archive_player_id:entry.archive_player_id,archive_name:entry.name,
                        season:selectedSeason,seasons,
                        archive_identity_keys:entry.archive_identity_keys||[],
                        occurrences:entry.occurrences||1
                      })
                    });
                    toast("Dodano ręcznie znalezionego kandydata. Sprawdź go na liście przed zatwierdzeniem.");
                    await loadArchiveReviews();
                  }catch(error){toast(error.message,true);button.disabled=false;}
                });
              });
            }catch(error){
              searchResults.innerHTML='<div class="archive-search-empty">'+escapeHtml(error.message)+'</div>';
            }
          },220);
        });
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
    $("event-list").innerHTML='<div class="empty-state">Ładowanie par do kontroli…</div>';
    try {
      const data=await api("/admin/events/review");
      const rows=data.events||[];
      const renderProviders=(items)=>Array.isArray(items)&&items.length?items.map(p=>'<span class="pill">'+escapeHtml(p.provider)+' · '+escapeHtml(p.mapping_method||"mapping")+'</span>').join(" "):'<span class="review-meta">Brak mapowania dostawcy</span>';
      $("event-list").innerHTML=rows.length?rows.map(e=>{
        const aTime=new Date(e.scheduled_a).toLocaleString("pl-PL");
        const bTime=new Date(e.scheduled_b).toLocaleString("pl-PL");
        const defaultA=e.suggested_survivor_id===e.event_a_id;
        return '<article class="review-card event-merge-card" data-event-a="'+escapeHtml(e.event_a_id)+'" data-event-b="'+escapeHtml(e.event_b_id)+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(e.player_a)+' — '+escapeHtml(e.player_b)+'</div>'+
          '<div class="review-meta">'+escapeHtml(e.tournament_name)+' · różnica '+Math.round(Number(e.time_delta_seconds||0)/60)+' min</div></div><span class="pill warning">Kandydat do scalenia</span></div>'+
          '<div class="event-pair-grid">'+
            '<div class="event-pair-side"><b>Rekord A</b><div class="review-meta">'+aTime+'</div><div class="review-meta">ID: '+escapeHtml(e.event_a_id)+'</div><div class="candidate-row">'+renderProviders(e.providers_a)+'</div></div>'+
            '<div class="event-pair-side"><b>Rekord B</b><div class="review-meta">'+bTime+'</div><div class="review-meta">ID: '+escapeHtml(e.event_b_id)+'</div><div class="candidate-row">'+renderProviders(e.providers_b)+'</div></div>'+
          '</div>'+
          '<div class="review-actions event-merge-actions"><label class="survivor-label">Zachowaj rekord<select class="select event-survivor">'+
            '<option value="'+escapeHtml(e.event_a_id)+'" '+(defaultA?"selected":"")+'>'+escapeHtml(e.player_a)+' / A · '+aTime+'</option>'+
            '<option value="'+escapeHtml(e.event_b_id)+'" '+(!defaultA?"selected":"")+'>'+escapeHtml(e.player_a)+' / B · '+bTime+'</option>'+
          '</select></label><button class="button primary merge-event">Scal i zachowaj wybrany</button></div>'+
          '<div class="review-meta">Scalenie przenosi mapowania dostawców, zapisuje pełny snapshot w audycie i usuwa wyłącznie rekord-duplikat. Operacja jest ponownie sprawdzana w bazie.</div>'+
        '</article>';
      }).join(""):'<div class="empty-state">Nie znaleziono par spełniających bezpieczne kryteria scalenia (ten sam mecz, turniej, dzień i maks. 35 minut różnicy).</div>';
      document.querySelectorAll(".event-merge-card").forEach(card=>{
        const button=card.querySelector(".merge-event");
        button?.addEventListener("click",async()=>{
          const a=card.dataset.eventA,b=card.dataset.eventB,survivor=card.querySelector(".event-survivor")?.value;
          const duplicate=survivor===a?b:a;
          if(!survivor||!duplicate)return;
          if(!window.confirm("Scalić te dwa rekordy? Mapowania dostawców zostaną przeniesione do rekordu zachowywanego. Operacja zostanie zapisana w audycie."))return;
          button.disabled=true;
          try{
            await api("/admin/events/"+encodeURIComponent(survivor)+"/merge",{method:"POST",body:JSON.stringify({survivor_event_id:survivor,duplicate_event_id:duplicate})});
            toast("Mecz scalony. Snapshot i decyzja zapisane w audycie.");
            await loadEvents();await loadOverview();
          }catch(e){toast(e.message,true);button.disabled=false;}
        });
      });
    } catch(e) {$("event-list").innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>';}
  }
  async function authenticateSession(session) {
    state.session=session;
    if(!session){$("login-panel").hidden=false;$("admin-content").hidden=true;$("logout-button").hidden=true;$("publish-snapshot-button").hidden=true;$("admin-email").textContent="Niezalogowano";return;}
    $("login-error").textContent="";
    try{
      const me=await api("/me");
      if(me.profile?.role!=="admin")throw new Error("To konto nie ma uprawnień administratora.");
      $("login-panel").hidden=true;$("admin-content").hidden=false;$("logout-button").hidden=false;$("publish-snapshot-button").hidden=false;
      $("admin-email").textContent=me.profile.display_name||me.profile.email||"Administrator";
      $("connection-label").textContent="API połączone";
      await loadOverview();
    }catch(e){
      $("login-panel").hidden=false;$("admin-content").hidden=true;$("publish-snapshot-button").hidden=true;$("login-error").textContent=e.message;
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
  $("publish-snapshot-button").addEventListener("click",async()=>{
    const button=$("publish-snapshot-button");
    if(!window.confirm("Opublikować aktualne mecze i kursy z bazy na publicznej stronie PREDYKTOR? Ta operacja nie uruchamia ponownie bukmacherów; publikuje stan po ręcznych korektach w panelu."))return;
    button.disabled=true;
    const previousLabel=button.textContent;
    button.textContent="Publikowanie…";
    try{
      const data=await api("/admin/snapshot/publish",{method:"POST",body:JSON.stringify({})});
      const snapshot=data.snapshot||{};
      toast("Dane opublikowane. Mecze: "+Number(snapshot.event_count||0).toLocaleString("pl-PL")+", mecze z kursami: "+Number(snapshot.odds_event_count||0).toLocaleString("pl-PL")+". Odśwież stronę PREDYKTOR, aby wczytać nowy snapshot.");
    }catch(e){toast("Nie udało się opublikować danych: "+e.message,true);}
    finally{button.disabled=false;button.textContent=previousLabel;}
  });
  $("refresh-button").addEventListener("click",async()=>{try{await loadOverview();const active=document.querySelector(".nav-item.active")?.dataset.view;if(active==="players")await loadIdentity();if(active==="events")await loadEvents();if(active==="fixtures")await loadEventMatchReviews();if(active==="csv")await loadArchiveReviews();if(active==="picks")await loadZeusHistory();if(active==="rankings")await loadRankingReviews();toast("Dane odświeżone.");}catch(e){toast(e.message,true);}});
  document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.view)));
  $("identity-status").addEventListener("change",loadIdentity);
  $("fixture-review-status").addEventListener("change",loadEventMatchReviews);
  if($("archive-review-status")) $("archive-review-status").addEventListener("change",loadArchiveReviews);
  if($("ranking-review-status")) $("ranking-review-status").addEventListener("change",loadRankingReviews);

  supabase.auth.onAuthStateChange((_event,session)=>{state.session=session;});
  supabase.auth.getSession().then(({data})=>authenticateSession(data.session));
})();