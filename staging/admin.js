"use strict";
(() => {
  const SUPABASE_URL = "https://ywuhdfisrrhpepxweggt.supabase.co";
  const SUPABASE_KEY = "sb_publishable_VxEjohQTnw8cHcDZ8YS4HA_uPHAnp_k";
  const API = "https://predyktor-user-api-staging.psz3ola4.workers.dev";
  const supabase = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const $ = (id) => document.getElementById(id);
  const state = { session: null, overview: null, modelMonitoringChart: null };
  $("publish-snapshot-button").hidden = true;
  const labels = {
    overview: "Przegląd", players: "Zawodnicy", events: "Dopasowanie meczów",
    fixtures: "Nierozpoznane mecze", results: "Dopasowanie wyników", csv: "Dopasowanie archiwum", picks: "Historia typów", "published-tips": "Publikacja typów", rankings: "Zatwierdzanie rankingu", models: "Monitoring modeli"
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
    if(name==="results") loadEventResultsReview();
    if(name==="csv") loadArchiveReviews();
    if(name==="picks") loadZeusHistory();
    if(name==="rankings") loadRankingReviews();
    if(name==="models") loadModelMonitoring();
  }
  function metric(label,value,detail) {
    return '<article class="metric"><span>'+label+'</span><strong>'+Number(value||0).toLocaleString("pl-PL")+'</strong><small>'+detail+'</small></article>';
  }
  function reviewScopeMatches(scheduledAt,createdAt,scope) {
    if(scope==="all")return true;
    const timestamp=new Date(scheduledAt||createdAt||"").getTime();
    if(!Number.isFinite(timestamp))return false;
    const now=Date.now(),activeFrom=now-24*60*60*1000,activeUntil=now+3*24*60*60*1000;
    if(scope==="active")return timestamp>=activeFrom&&timestamp<activeUntil;
    if(scope==="history")return timestamp<activeFrom;
    if(scope==="future")return timestamp>=activeUntil;
    return true;
  }
  function reviewScopeName(scope) {
    return ({active:"bieżące",history:"historyczne",future:"przyszłe",all:"wszystkie"})[scope]||"bieżące";
  }
  async function loadOverview() {
    const data=await api("/admin/overview");
    state.overview=data.overview||{};
    $("metrics").innerHTML=[
      metric("Do weryfikacji zawodników",state.overview.pending_identity_reviews,"historyczne: "+Number(state.overview.historical_identity_reviews||0)),
      metric("Nierozpoznane mecze",state.overview.pending_event_match_reviews,"historyczne: "+Number(state.overview.historical_event_match_reviews||0)),
      metric("Aliasów BETFAN",state.overview.pending_betfan_aliases,"oczekujące powiązania"),
      metric("Duplikaty tego samego dnia",state.overview.same_day_duplicate_groups,"grupy do kontroli"),
      metric("Kandydaci między dniami",state.overview.cross_day_candidate_pairs,"pary do weryfikacji"),
      metric("Rozliczone predykcje",state.overview.settled_predictions,"zakończone typy"),
      metric("Nierozliczone predykcje",state.overview.unsettled_predictions,"oczekujące wyniki"),
      metric("Poprawne predykcje",state.overview.model_correct,"model"),
      metric("Niedopasowani CSV",state.overview.pending_archive_identity_reviews,"historyczne: "+Number(state.overview.historical_archive_identity_reviews||0))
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

  function formatMonitoringValue(value, metricName) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
    return metricName === "accuracy_50pct"
      ? (Number(value) * 100).toFixed(1) + "%"
      : Number(value).toFixed(4);
  }
  function aggregateMonitoringRows(rows) {
    const groups = new Map();
    rows.forEach(row => {
      const key = row.match_date + "|" + row.model_family;
      if (!groups.has(key)) groups.set(key, {
        match_date: row.match_date, model_family: row.model_family, match_count: 0,
        log_loss: 0, brier_score: 0, accuracy_50pct: 0
      });
      const target = groups.get(key);
      const n = Number(row.match_count || 0);
      target.match_count += n;
      ["log_loss", "brier_score", "accuracy_50pct"].forEach(metricName => {
        target[metricName] += Number(row[metricName] || 0) * n;
      });
    });
    return [...groups.values()].map(row => {
      ["log_loss", "brier_score", "accuracy_50pct"].forEach(metricName => {
        row[metricName] = row.match_count ? row[metricName] / row.match_count : null;
      });
      return row;
    }).sort((a,b) => a.match_date.localeCompare(b.match_date));
  }
  async function loadModelMonitoring() {
    const status = $("model-monitoring-status");
    const summaryHost = $("model-monitoring-summary");
    const tableHost = $("model-monitoring-table");
    status.textContent = "Ładowanie monitoringu modeli…";
    try {
      const segment = $("model-monitoring-segment").value;
      const data = await api("/admin/model-monitoring?segment=" + encodeURIComponent(segment));
      if (state.modelMonitoringChart) {
        state.modelMonitoringChart.destroy();
        state.modelMonitoringChart = null;
      }
      $("model-monitoring-updated").textContent = "Odczyt: " + new Date().toLocaleTimeString("pl-PL");
      if (!data.ready) {
        status.innerHTML = "<b>Monitoring nie został jeszcze uruchomiony.</b><p>" +
          escapeHtml(data.message || "Oczekuje na instalację schematu monitoringu.") +
          " Po aktywacji zbierania danych wykres będzie aktualizowany automatycznie.</p>";
        summaryHost.innerHTML = "";
        tableHost.innerHTML = '<div class="empty-state">Brak zapisanych obserwacji.</div>';
        return;
      }
      const rows = data.daily || [];
      if (!rows.length) {
        status.innerHTML = "<b>Monitoring jest gotowy i czeka na rozliczone mecze.</b><p>" +
          "Predykcje modeli są zapisywane osobno. Metryki pojawią się dopiero po potwierdzeniu regularnych wyników obu modeli dla tych samych spotkań.</p>";
        summaryHost.innerHTML = "";
        tableHost.innerHTML = '<div class="empty-state">Nie ma jeszcze wspólnych, rozliczonych spotkań.</div>';
        return;
      }
      status.innerHTML = '<span class="pill success">Dane dostępne</span> Ostatnie 90 dni. ' +
        escapeHtml(data.comparison_policy || "Porównanie na wspólnej próbie meczów.");
      const v1 = (data.summary || []).find(x => x.model_family === "ml_v1") || {};
      const v2 = (data.summary || []).find(x => x.model_family === "ml_v2") || {};
      const paired = Number(v1.paired_matches || v2.paired_matches || 0);
      const deltaLoss = Number.isFinite(Number(v1.log_loss)) && Number.isFinite(Number(v2.log_loss))
        ? Number(v2.log_loss) - Number(v1.log_loss) : null;
      summaryHost.innerHTML = [
        '<article class="metric"><span>Wspólne rozliczone mecze</span><strong>' + paired.toLocaleString("pl-PL") + '</strong><small>ta sama próba dla v1 i v2</small></article>',
        '<article class="metric"><span>Skuteczność ML v1</span><strong>' + formatMonitoringValue(v1.accuracy_50pct,"accuracy_50pct") + '</strong><small>obecny model</small></article>',
        '<article class="metric"><span>Skuteczność ML v2</span><strong>' + formatMonitoringValue(v2.accuracy_50pct,"accuracy_50pct") + '</strong><small>nowy model</small></article>',
        '<article class="metric"><span>Różnica Log Loss</span><strong>' + (deltaLoss === null ? "—" : (deltaLoss > 0 ? "+" : "") + deltaLoss.toFixed(4)) + '</strong><small>' + (deltaLoss === null ? "brak danych" : deltaLoss < 0 ? "v2 lepszy · niższy wynik" : deltaLoss > 0 ? "v1 lepszy · niższy wynik" : "remis") + '</small></article>'
      ].join("");
      const daily = aggregateMonitoringRows(rows);
      const dates = [...new Set(daily.map(x => x.match_date))];
      const metricName = $("model-monitoring-metric").value;
      const chartLabels = dates.map(d => new Date(d + "T12:00:00").toLocaleDateString("pl-PL",{day:"2-digit",month:"2-digit"}));
      const chartSeries = family => dates.map(date => {
        const row = daily.find(x => x.match_date === date && x.model_family === family);
        return row ? (metricName === "accuracy_50pct" ? Number(row[metricName]) * 100 : Number(row[metricName])) : null;
      });
      const canvas = $("model-monitoring-chart");
      if (window.Chart && canvas) {
        state.modelMonitoringChart = new window.Chart(canvas, {
          type: "line",
          data: { labels: chartLabels, datasets: [
            { label: "ML v1 — obecny", data: chartSeries("ml_v1"), borderColor: "#94a3b8", backgroundColor: "#94a3b8", borderWidth: 2, pointRadius: 3, tension: 0.25, spanGaps: true },
            { label: "ML v2 — nowy", data: chartSeries("ml_v2"), borderColor: "#38bdf8", backgroundColor: "#38bdf8", borderWidth: 2, pointRadius: 3, tension: 0.25, spanGaps: true }
          ]},
          options: {
            responsive: true, maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: { legend: { position: "bottom" } },
            scales: { y: { beginAtZero: metricName === "accuracy_50pct", max: metricName === "accuracy_50pct" ? 100 : undefined,
              title: { display: true, text: metricName === "accuracy_50pct" ? "Skuteczność (%)" : metricName === "log_loss" ? "Log Loss" : "Brier Score" } } }
          }
        });
      } else {
        status.innerHTML += " Wykres niedostępny — sprawdź połączenie z biblioteką wykresów.";
      }
      const byDay = new Map();
      rows.forEach(row => {
        const key = row.match_date + "|" + row.segment;
        if (!byDay.has(key)) byDay.set(key, {match_date:row.match_date,segment:row.segment});
        byDay.get(key)[row.model_family] = row;
      });
      const tableRows = [...byDay.values()].sort((a,b)=>b.match_date.localeCompare(a.match_date) || a.segment.localeCompare(b.segment));
      tableHost.innerHTML = '<table><thead><tr><th>Data</th><th>Segment</th><th>Mecze</th><th>Accuracy v1</th><th>Accuracy v2</th><th>Log Loss v1</th><th>Log Loss v2</th><th>Brier v1</th><th>Brier v2</th></tr></thead><tbody>' +
        tableRows.map(row => {
          const a=row.ml_v1||{}, b=row.ml_v2||{};
          return '<tr><td>'+escapeHtml(row.match_date)+'</td><td>'+escapeHtml(row.segment)+'</td><td>'+Number(a.match_count||b.match_count||0)+'</td>'+
            '<td>'+formatMonitoringValue(a.accuracy_50pct,"accuracy_50pct")+'</td><td>'+formatMonitoringValue(b.accuracy_50pct,"accuracy_50pct")+'</td>'+
            '<td>'+formatMonitoringValue(a.log_loss,"log_loss")+'</td><td>'+formatMonitoringValue(b.log_loss,"log_loss")+'</td>'+
            '<td>'+formatMonitoringValue(a.brier_score,"brier_score")+'</td><td>'+formatMonitoringValue(b.brier_score,"brier_score")+'</td></tr>';
        }).join("") + '</tbody></table>';
    } catch (e) {
      status.textContent = e.message;
      summaryHost.innerHTML = "";
      tableHost.innerHTML = '<div class="empty-state">Nie udało się pobrać danych monitoringu.</div>';
    }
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
      const scope=$("identity-scope")?.value||"active";
      const data=await api("/admin/identity-review?status="+encodeURIComponent(status));
      const allRows=data.reviews||[];
      const rows=allRows.filter(r=>reviewScopeMatches(r.source_context?.fixture?.scheduled_at,r.created_at,scope));
      $("identity-review-summary").textContent="Zakres: "+reviewScopeName(scope)+" · wyświetlono "+rows.length+" z "+allRows.length+" pobranych zgłoszeń.";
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
      .replace(/[^a-z0-9]+/g," ").trim().split(/\s+/).filter(Boolean);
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
      const scope=$("fixture-review-scope")?.value||"active";
      const data=await api("/admin/event-match-review?status="+encodeURIComponent(status));
      const allRows=data.reviews||[];
      const rows=allRows.filter(r=>reviewScopeMatches(r.observed_fixture?.scheduled_at,r.created_at,scope));
      $("fixture-review-summary").textContent="Zakres: "+reviewScopeName(scope)+" · wyświetlono "+rows.length+" z "+allRows.length+" pobranych zgłoszeń.";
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

  let archiveIndexPromise=null;
  async function getArchiveSearchIndex(){
    if(!archiveIndexPromise){
      archiveIndexPromise=fetch("./data/archive-player-index.json?v=20261208-01",{cache:"force-cache"})
        .then(async response=>{
          if(!response.ok)throw new Error("Nie udało się pobrać indeksu archiwum ("+response.status+").");
          const payload=await response.json();
          if(!payload.complete||!Array.isArray(payload.players))throw new Error("Indeks archiwum jest niekompletny.");
          return payload;
        }).catch(error=>{archiveIndexPromise=null;throw error;});
    }
    return archiveIndexPromise;
  }
  function archiveEditDistanceAtMostOne(left,right){
    if(left===right)return true;
    if(Math.abs(left.length-right.length)>1)return false;
    let i=0,j=0,edits=0;
    while(i<left.length&&j<right.length){
      if(left[i]===right[j]){i++;j++;continue;}
      if(++edits>1)return false;
      if(left.length>right.length)i++;
      else if(right.length>left.length)j++;
      else{i++;j++;}
    }
    if(i<left.length||j<right.length)edits++;
    return edits<=1;
  }
  function normalizeArchiveQuery(value){
    return String(value||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
  }
  async function runArchiveSearch(card,query){
    const host=card.querySelector(".archive-search-results");
    const q=normalizeArchiveQuery(query);
    if(q.length<2){host.innerHTML='<div class="review-meta">Wpisz co najmniej 2 znaki.</div>';return;}
    host.innerHTML='<div class="review-meta">Przeszukiwanie archiwum ATP / Challenger / WTA…</div>';
    try{
      const index=await getArchiveSearchIndex();
      const reviewTour=String(card.dataset.archiveTour||"ATP").toUpperCase();
      const targetTours=reviewTour==="WTA"?["WTA"]:reviewTour==="CHALLENGER"?["ATP","WTA"]:["ATP"];
      const tokens=q.split(" ");
      const results=index.players.filter(player=>{
        if(!targetTours.includes(player.tour))return false;
        return (player.normalized_names||[]).some(name=>{
          if(name.includes(q))return true;
          const nameTokens=name.split(" ");
          return tokens.every(token=>nameTokens.some(part=>part.startsWith(token)||(token.length>=5&&archiveEditDistanceAtMostOne(token,part))));
        });
      }).map(player=>{
        const names=player.normalized_names||[];
        const best=names.some(name=>name===q)?0:names.some(name=>name.includes(q))?1:
          names.some(name=>tokens.every(token=>name.split(" ").some(part=>part.startsWith(token))))?2:3;
        return {player,best};
      }).sort((a,b)=>a.best-b.best||a.player.names[0].localeCompare(b.player.names[0],"pl")||a.player.archive_player_id.localeCompare(b.player.archive_player_id)).slice(0,15).map(x=>x.player);
      if(!results.length){host.innerHTML='<div class="review-meta">Brak wyników w indeksie. Sprawdź pisownię lub wybierz właściwy tour.</div>';return;}
      host.innerHTML=results.map((player,i)=>{
        const example=player.examples?.[0]||{};
        const names=player.names.join(" · ");
        const sources=player.sources.join(" / ");
        const seasons=player.seasons.join(", ");
        const exampleLabel=[example.tourney_name,example.tourney_date,example.opponent?"vs "+example.opponent:""].filter(Boolean).join(" · ");
        return '<article class="archive-search-result"><div><b>'+escapeHtml(names)+'</b>'+
          '<div class="review-meta">ID: '+escapeHtml(player.archive_player_id)+' · '+escapeHtml(sources)+' · sezony: '+escapeHtml(seasons)+'</div>'+
          '<div class="review-meta">Wystąpienia: '+Number(player.occurrences||0).toLocaleString("pl-PL")+(exampleLabel?' · Przykład: '+escapeHtml(exampleLabel):"")+'</div></div>'+
          '<button class="button secondary archive-add-candidate" type="button" data-result-index="'+i+'">Dodaj kandydata</button></article>';
      }).join("");
      host.querySelectorAll(".archive-add-candidate").forEach(button=>{
        button.addEventListener("click",async()=>{
          const player=results[Number(button.dataset.resultIndex)];
          const example=player.examples?.[0]||{};
          if(!example.source||!example.season||!example.source_file){toast("Brak informacji o pochodzeniu rekordu.",true);return;}
          button.disabled=true;
          try{
            await api("/admin/archive-identity-review/"+card.dataset.archiveReview+"/candidate",{
              method:"POST",
              body:JSON.stringify({
                archive_player_id:player.archive_player_id,
                archive_name:player.names[0],
                source:example.source,
                season:example.season,
                source_file:example.source_file,
                occurrences:player.occurrences
              })
            });
            toast("Dodano kandydata z archiwum. Możesz teraz zatwierdzić przypisanie.");
            await loadArchiveReviews();
          }catch(error){toast(error.message,true);button.disabled=false;}
        });
      });
    }catch(error){host.innerHTML='<div class="review-meta">'+escapeHtml(error.message)+'</div>';}
  }

  function yesterdayWarsawISO() {
    const now=new Date();
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
    const values=Object.fromEntries(parts.map(p=>[p.type,p.value]));
    const local=new Date(Date.UTC(Number(values.year),Number(values.month)-1,Number(values.day)-1));
    return local.toISOString().slice(0,10);
  }
  async function loadEventResultsReview() {
    const host=$("result-review-list");
    if(!host)return;
    const dateInput=$("result-review-date");
    // Empty date means all dates; never silently narrow the queue to yesterday.
    host.innerHTML='<div class="empty-state">Ładowanie rekordów bez wyniku…</div>';
    try{
      const date=dateInput?.value||"";
      const status=$("result-review-status")?.value||"unresolved";
      const params=new URLSearchParams({status});
      if(date)params.set("date",date);
      const data=await api("/admin/event-results-review?"+params.toString());
      const rows=data.reviews||[];
      const summary=data.summary||{};
      const pending=Number(summary.pending??rows.filter(r=>(r.review?.status||"pending")==="pending").length);
      const withoutResult=Number(summary.without_result??rows.length);
      const deferred=Number(summary.deferred??0);
      const rejected=Number(summary.rejected??0);
      const resolved=Number(summary.resolved??0);
      const totalEvents=Number(summary.total_events??0);
      $("result-review-count").textContent=String(withoutResult);
      const scopeLabel=date?new Date(date+"T12:00:00").toLocaleDateString("pl-PL"):"wszystkie daty";
      $("result-review-summary").textContent="Zakres: "+scopeLabel+" · rekordy w filtrze: "+rows.length+
        " · globalnie bez wyniku: "+withoutResult+" (oczekujące: "+pending+" · odłożone: "+deferred+
        " · odrzucone: "+rejected+") · z wynikiem: "+resolved+" · wszystkich wydarzeń: "+totalEvents;
      host.innerHTML=rows.length?rows.map(r=>{
        const review=r.review||{};
        const candidates=Array.isArray(review.candidates)?review.candidates:[];
        const candidateCards=candidates.map((candidate,index)=>{
          const winner=candidate.winner_name||((candidate.winner_side==="A")?r.player_a:r.player_b);
          const sourceA=candidate.player_a||r.player_a;
          const sourceB=candidate.player_b||r.player_b;
          const optionsA='<option value="A">'+escapeHtml(r.player_a)+'</option><option value="B">'+escapeHtml(r.player_b)+'</option>';
          const optionsB='<option value="B">'+escapeHtml(r.player_b)+'</option><option value="A">'+escapeHtml(r.player_a)+'</option>';
          return '<div class="result-candidate" data-candidate-index="'+index+'">'+
            '<label class="result-candidate-pick"><input type="radio" name="result-candidate-'+escapeHtml(r.event_id)+'" value="'+index+'">'+
            '<span class="result-candidate-main"><b>'+escapeHtml(sourceA)+' — '+escapeHtml(sourceB)+'</b>'+
            '<small>'+escapeHtml(candidate.tournament||"Turniej nieznany")+' · '+escapeHtml(candidate.match_date||"data nieznana")+' · źródło: '+escapeHtml(candidate.source||"oficjalne")+'</small>'+
            '<strong>'+escapeHtml(candidate.score_raw||"wynik niepodany")+' · zwycięzca: '+escapeHtml(winner||"nieustalony")+'</strong>'+
            (candidate.source_url?'<a href="'+escapeHtml(candidate.source_url)+'" target="_blank" rel="noopener noreferrer">Otwórz oficjalny rekord</a>':'')+
            '</span></label>'+
            '<div class="provider-alias-mapping"><label>Źródłowy zawodnik 1 <select class="alias-source-a">'+optionsA+'</select></label>'+
            '<label>Źródłowy zawodnik 2 <select class="alias-source-b">'+optionsB+'</select></label></div></div>';
        }).join("");
        const reasonLabels={multiple_candidates:"Więcej niż jeden pasujący wynik",no_candidate:"Nie znaleziono propozycji — wymaga dalszego wyszukania",source_unavailable:"Źródło wyników było niedostępne"};
        const reviewStatus=review.status||(r.has_result?"resolved":"pending");
        const attachedResult=r.result||{};
        const resultDisplay=r.has_result
          ? '<div class="review-meta">Przypisany wynik: '+escapeHtml(attachedResult.score_raw||"wynik bez zapisu setów")+
            ' · zwycięzca: '+escapeHtml(attachedResult.winner_name||"nieustalony")+
            ' · źródło: '+escapeHtml(attachedResult.source||"nieznane")+
            (attachedResult.manual_review?" · zatwierdzony ręcznie":" · przypisany automatycznie")+'</div>'
          : "";
        const actionable=reviewStatus==="pending"||reviewStatus==="deferred";
        return '<article class="review-card result-review-card" data-result-event="'+escapeHtml(r.event_id)+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(r.player_a)+' — '+escapeHtml(r.player_b)+'</div>'+
          '<div class="review-meta">'+escapeHtml(r.tour)+' · '+escapeHtml(r.tournament_name||r.competition_label||"Turniej nieznany")+' · '+new Date(r.scheduled_at).toLocaleString("pl-PL")+'</div>'+
          '<div class="review-meta">ID wydarzenia: '+escapeHtml(r.event_id)+' · status meczu: '+escapeHtml(r.event_status||"scheduled")+'</div></div>'+
          '<span class="pill '+(actionable?'warning':'')+'">'+escapeHtml(reviewStatus)+'</span></div>'+
          '<div class="review-meta">Powód: '+escapeHtml(reasonLabels[review.reason]||review.reason||"Brak jednoznacznego dopasowania")+' · źródło: '+escapeHtml(review.source||r.tour)+'</div>'+
          resultDisplay+
          (candidateCards?'<div class="result-candidate-list">'+candidateCards+'</div>':'<div class="empty-state">Brak automatycznej propozycji. Możesz ręcznie wyszukać oficjalny rekord TDI poniżej.</div>')+
          (actionable?'<section class="manual-result-search"><div class="manual-result-search-head"><b>Ręczne wyszukiwanie w oficjalnym TDI</b><small>Wyszukiwanie po nazwisku i dokładnej dacie meczu. Otwórz rekord źródłowy, zweryfikuj przeciwników i wynik.</small></div><div class="manual-result-search-controls"><input class="manual-result-query" type="search" placeholder="Nazwisko zawodnika, np. Hoole"><button class="button secondary manual-result-search-button">Szukaj w TDI</button></div><div class="manual-result-search-results"></div><div class="manual-result-confirm" hidden><label>Zwycięzca<select class="manual-result-winner"><option value="">Wybierz zwycięzcę…</option><option value="A">'+escapeHtml(r.player_a)+'</option><option value="B">'+escapeHtml(r.player_b)+'</option></select></label><label>Wynik setów (A–B)<input class="manual-result-score" type="text" placeholder="np. 3-6 7-5 6-4"><small>Wpisz wynik w kolejności zawodników PREDYKTORA: '+escapeHtml(r.player_a)+' – '+escapeHtml(r.player_b)+'.</small></label><label>Typ wyniku<select class="manual-result-type"><option value="regular">Regularny</option><option value="walkover">Walkower</option><option value="retirement">Krecz</option></select></label><button class="button primary manual-result-approve" disabled>Zatwierdź ręcznie wybrany wynik</button></div></section><label class="remember-provider-aliases"><input type="checkbox" class="remember-provider-aliases-check" checked> Zapamiętaj aliasy zawodników i turnieju dla dostawcy wyników</label><div class="review-actions"><button class="button secondary result-defer">Odłóż</button><button class="button secondary result-reject">Odrzuć propozycje</button><button class="button primary result-approve" '+'disabled'+'>Zatwierdź wybrany wynik</button></div>':
            '<div class="review-meta">'+(review.decision_note?escapeHtml(review.decision_note):"Decyzja: "+escapeHtml(reviewStatus))+'</div>')+
          '</article>';
      }).join(""):'<div class="empty-state">Brak rekordów dla wybranej daty i statusu.</div>';
      host.querySelectorAll(".result-review-card").forEach(card=>{
        const radios=[...card.querySelectorAll('input[type="radio"]')];
        const approve=card.querySelector(".result-approve");
        radios.forEach(radio=>radio.addEventListener("change",()=>{if(approve)approve.disabled=false;}));
        approve?.addEventListener("click",async()=>{
          const selected=card.querySelector('input[type="radio"]:checked');
          if(!selected)return;
          const candidate=rows.find(item=>item.event_id===card.dataset.resultEvent)?.review?.candidates?.[Number(selected.value)];
          if(!candidate)return;
          if(!window.confirm("Zatwierdzić oficjalny wynik "+candidate.score_raw+"? Mecz otrzyma status finished i wynik pojawi się w katalogu WWW."))return;
          approve.disabled=true;
          try{
            const rememberAliases=card.querySelector(".remember-provider-aliases-check")?.checked;
            const candidateCard=card.querySelector('.result-candidate[data-candidate-index="'+selected.value+'"]');
            const aliases=[];
            if(rememberAliases&&candidate.source){
              const canonicalA=candidateCard?.querySelector(".alias-source-a")?.value==="B"?r.player_b:r.player_a;
              const canonicalB=candidateCard?.querySelector(".alias-source-b")?.value==="A"?r.player_a:r.player_b;
              if(candidate.player_a)aliases.push({alias_type:"player",alias_value:candidate.player_a,canonical_value:canonicalA});
              if(candidate.player_b)aliases.push({alias_type:"player",alias_value:candidate.player_b,canonical_value:canonicalB});
              const canonicalTournament=r.tournament_name||r.competition_label;
              if(candidate.tournament&&canonicalTournament)aliases.push({alias_type:"tournament",alias_value:candidate.tournament,canonical_value:canonicalTournament});
            }
            const approval=await api("/admin/event-results-review/"+encodeURIComponent(card.dataset.resultEvent)+"/decision",{
              method:"POST",body:JSON.stringify({action:"approve",source_match_id:candidate.source_match_id,aliases})
            });
            toast("Wynik zatwierdzony. Zapisano aliasy dostawcy: "+(approval.aliases_saved??0)+".");
            await loadEventResultsReview();await loadOverview();
          }catch(e){toast(e.message,true);approve.disabled=false;}
        });
        const manualQuery=card.querySelector(".manual-result-query");
        const manualSearchButton=card.querySelector(".manual-result-search-button");
        const manualResults=card.querySelector(".manual-result-search-results");
        const manualConfirm=card.querySelector(".manual-result-confirm");
        const manualWinner=card.querySelector(".manual-result-winner");
        const manualScore=card.querySelector(".manual-result-score");
        const manualType=card.querySelector(".manual-result-type");
        const manualApprove=card.querySelector(".manual-result-approve");
        let manualMatches=[];
        const refreshManualApproval=()=>{
          const selected=manualResults?.querySelector('input[name="manual-result-'+card.dataset.resultEvent+'"]:checked');
          if(manualApprove)manualApprove.disabled=!(selected&&manualWinner?.value&&(manualType?.value!=="regular"||/^\d{1,2}-\d{1,2}(?:\s+\d{1,2}-\d{1,2}){1,4}$/.test(manualScore?.value.trim()||"")));
        };
        manualSearchButton?.addEventListener("click",async()=>{
          const query=manualQuery?.value.trim()||"";
          if(query.length<2){toast("Wpisz co najmniej 2 znaki nazwiska.",true);return;}
          manualSearchButton.disabled=true;manualResults.innerHTML='<div class="empty-state">Przeszukiwanie oficjalnego indeksu TDI…</div>';
          try{
            const data=await api("/admin/event-results-review/"+encodeURIComponent(card.dataset.resultEvent)+"/search?q="+encodeURIComponent(query));
            manualMatches=data.results||[];
            manualResults.innerHTML=manualMatches.length?manualMatches.map((match,index)=>'<label class="manual-result-match"><input type="radio" name="manual-result-'+escapeHtml(card.dataset.resultEvent)+'" value="'+index+'"><span><b>'+escapeHtml(match.source_label)+'</b><small>'+escapeHtml(match.match_date)+' · TDI</small></span><a href="'+escapeHtml(match.source_url)+'" target="_blank" rel="noopener noreferrer">Otwórz rekord</a></label>').join(""):'<div class="empty-state">Brak rekordów TDI dla tego nazwiska i daty. Spróbuj drugiego nazwiska.</div>';
            manualConfirm.hidden=!manualMatches.length;
            manualResults.querySelectorAll('input[type="radio"]').forEach(radio=>radio.addEventListener("change",refreshManualApproval));
            refreshManualApproval();
          }catch(error){manualResults.innerHTML='<div class="empty-state">'+escapeHtml(error.message)+'</div>';manualConfirm.hidden=true;}
          finally{manualSearchButton.disabled=false;}
        });
        [manualWinner,manualScore,manualType].forEach(input=>{input?.addEventListener("input",refreshManualApproval);input?.addEventListener("change",refreshManualApproval)});
        manualApprove?.addEventListener("click",async()=>{
          const selected=manualResults?.querySelector('input[type="radio"]:checked');
          const match=selected?manualMatches[Number(selected.value)]:null;
          if(!match||!manualWinner.value)return;
          const score=manualScore.value.trim(),type=manualType.value;
          if(type==="regular"&&!/^\d{1,2}-\d{1,2}(?:\s+\d{1,2}-\d{1,2}){1,4}$/.test(score)){toast("Podaj wynik setów, np. 3-6 7-5 6-4.",true);return;}
          if(!window.confirm("Ręcznie zatwierdzić rekord TDI? Sprawdź wcześniej zawodników i wynik w oficjalnym źródle."))return;
          manualApprove.disabled=true;
          try{
            const approval=await api("/admin/event-results-review/"+encodeURIComponent(card.dataset.resultEvent)+"/decision",{
              method:"POST",body:JSON.stringify({action:"approve",manual_result:{...match,winner_side:manualWinner.value,score_raw:score,result_type:type}})
            });
            toast("Ręcznie zatwierdzono wynik z TDI. Zapisano wynik: "+(approval.result?.score_raw||type)+".");
            await loadEventResultsReview();await loadOverview();
          }catch(error){toast(error.message,true);manualApprove.disabled=false;}
        });
        for(const [selector,action,question] of [
          [".result-defer","defer","Odłożyć ten rekord do późniejszej weryfikacji?"],
          [".result-reject","reject","Odrzucić obecne propozycje? Rekord pozostanie bez wyniku."]
        ]){
          card.querySelector(selector)?.addEventListener("click",async event=>{
            if(!window.confirm(question))return;
            const button=event.currentTarget;button.disabled=true;
            try{
              await api("/admin/event-results-review/"+encodeURIComponent(card.dataset.resultEvent)+"/decision",{
                method:"POST",body:JSON.stringify({action})
              });
              toast(action==="defer"?"Rekord odłożony.":"Propozycje odrzucone.");
              await loadEventResultsReview();
            }catch(e){toast(e.message,true);button.disabled=false;}
          });
        }
      });
    }catch(e){host.innerHTML='<div class="empty-state">'+escapeHtml(e.message)+'</div>';}
  }

  async function loadArchiveReviews() {
    const host=$("archive-review-list");
    host.innerHTML='<div class="empty-state">Ładowanie kolejki…</div>';
    try {
      const status=$("archive-review-status").value;
      const scope=$("archive-review-scope")?.value||"active";
      const data=await api("/admin/archive-identity-review?status="+encodeURIComponent(status));
      const allRows=data.reviews||[];
      const rows=allRows.filter(r=>reviewScopeMatches(r.scheduled_at,r.created_at,scope));
      $("archive-review-summary").textContent="Zakres: "+reviewScopeName(scope)+" · wyświetlono "+rows.length+" z "+allRows.length+" pobranych zgłoszeń.";
      $("archive-review-count").textContent=String(rows.filter(r=>r.status==="pending").length);
      host.innerHTML=rows.length?rows.map(r=>{
        const candidates=Array.isArray(r.candidate_archive_ids)?r.candidate_archive_ids:[];
        const options=candidates.map(c=>'<option value="'+escapeHtml(c.archive_player_id)+'">'+escapeHtml(c.archive_player_id)+' · '+escapeHtml((c.archive_names||[]).join(" / "))+(c.manual_search?" · ręcznie znaleziony":"")+'</option>').join("");
        const context=r.source_context||{};
        const aliases=Array.isArray(r.canonical_aliases)?r.canonical_aliases:[];
        const providerIds=Array.isArray(r.existing_provider_ids)?r.existing_provider_ids:[];
        const sourceOpponent=r.observed_opponent_name||context.opponent_name||"";
        const archiveIds=providerIds.filter(x=>x.provider==="predyktor_archive");
        const aliasText=aliases.slice(0,5).map(x=>x.alias+" ["+(x.provider||"bez źródła")+"]").join(" · ");
        const reason=!candidates.length
          ?"Brak automatycznej propozycji — wyszukaj zawodnika ręcznie w archiwum poniżej."
          :candidates.length===1?"Jeden kandydat wymaga ręcznego potwierdzenia.":"Kilku kandydatów wymaga ręcznego rozstrzygnięcia.";
        return '<article class="review-card" data-archive-review="'+r.id+'" data-archive-tour="'+escapeHtml(r.tour)+'">'+
          '<div class="review-top"><div><div class="review-title">'+escapeHtml(r.observed_name)+' <span class="pill">'+escapeHtml(r.tour)+'</span></div>'+
          '<div class="review-meta">Profil kanoniczny: '+escapeHtml(r.canonical_player_name)+' · przeciwnik meczu: '+escapeHtml(r.opponent_name||"—")+'</div>'+
          '<div class="review-meta">Nazwa przeciwnika ze źródła: '+escapeHtml(sourceOpponent||"—")+'</div>'+
          '<div class="review-meta">'+escapeHtml(r.tournament_name||context.tournament||"Turniej nieznany")+' · '+(r.scheduled_at?new Date(r.scheduled_at).toLocaleString("pl-PL"):"—")+'</div></div>'+
          '<span class="pill '+(r.status==="pending"?"warning":"")+'">'+escapeHtml(r.status)+'</span></div>'+
          '<div class="review-meta">Powód: '+escapeHtml(reason)+'</div>'+
          '<div class="review-meta">Istniejące aliasy: '+escapeHtml(aliasText||"brak")+'</div>'+
          '<div class="review-meta">ID archiwum już przypisane: '+escapeHtml(archiveIds.map(x=>x.provider_player_id).join(", ")||"brak")+'</div>'+
          (candidates.length?'<label>Identyfikator z archiwum<select class="select archive-choice">'+options+'</select></label>':'')+
          (status==="pending"?'<div class="archive-manual-search"><label>Ręczne wyszukiwanie w archiwum (ATP + Challenger lub WTA)<input class="input archive-search-input" type="search" placeholder="Wpisz nazwisko, np. Moeller…" autocomplete="off"></label><div class="archive-search-results review-search-results"><div class="review-meta">Wpisz co najmniej 2 znaki. CSV nie są importowane do NeonDB.</div></div></div>':"")+
          (status==="pending"?'<div class="review-actions"><button class="button secondary archive-defer">Odłóż</button><button class="button secondary archive-reject">Odrzuć</button><button class="button secondary archive-merge" '+(candidates.length?"":"disabled")+'>Scal z profilem posiadającym ID</button><button class="button primary archive-approve" '+(candidates.length?"":"disabled")+'>Potwierdź dopasowanie</button></div>':"")+
        '</article>';
      }).join(""):'<div class="empty-state">Brak rekordów w tej kolejce.</div>';
      host.querySelectorAll("[data-archive-review]").forEach(card=>{
        const searchInput=card.querySelector(".archive-search-input");
        if(searchInput){
          let debounce=null;
          searchInput.addEventListener("input",()=>{
            window.clearTimeout(debounce);
            const value=searchInput.value;
            debounce=window.setTimeout(()=>runArchiveSearch(card,value),250);
          });
        }
        const mergeButton=card.querySelector(".archive-merge");
        if(mergeButton){
          mergeButton.addEventListener("click",async()=>{
            const choice=card.querySelector(".archive-choice");
            if(!choice?.value){toast("Najpierw wybierz ID archiwalne.",true);return;}
            if(!window.confirm("Scalić profil tego zgłoszenia z profilem, do którego przypisano wybrane ID archiwalne? Wszystkie mecze, aliasy i identyfikatory zostaną przeniesione."))return;
            mergeButton.disabled=true;
            try{
              const result=await api("/admin/archive-identity-review/"+card.dataset.archiveReview+"/merge-duplicate",{
                method:"POST",body:JSON.stringify({archive_player_id:choice.value})
              });
              toast("Profile scalone, a dopasowanie archiwum zatwierdzone. Profil główny: "+(result.survivor_player_id||"zachowany profil archiwalny")+".");
              await loadArchiveReviews();await loadOverview();
            }catch(error){toast(error.message,true);mergeButton.disabled=false;}
          });
        }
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
      $("login-panel").hidden=true;$("admin-content").hidden=false;$("logout-button").hidden=false;$("publish-snapshot-button").hidden=true;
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
  $("refresh-button").addEventListener("click",async()=>{try{await loadOverview();const active=document.querySelector(".nav-item.active")?.dataset.view;if(active==="players")await loadIdentity();if(active==="events")await loadEvents();if(active==="fixtures")await loadEventMatchReviews();if(active==="results")await loadEventResultsReview();if(active==="csv")await loadArchiveReviews();if(active==="picks")await loadZeusHistory();if(active==="rankings")await loadRankingReviews();if(active==="models")await loadModelMonitoring();toast("Dane odświeżone.");}catch(e){toast(e.message,true);}});
  document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.view)));
  $("identity-status").addEventListener("change",loadIdentity);
  $("identity-scope")?.addEventListener("change",loadIdentity);
  $("fixture-review-status").addEventListener("change",loadEventMatchReviews);
  $("fixture-review-scope")?.addEventListener("change",loadEventMatchReviews);
  $("result-review-status")?.addEventListener("change",loadEventResultsReview);
  $("result-review-date")?.addEventListener("change",loadEventResultsReview);
  $("result-review-all-dates")?.addEventListener("click",()=>{
    const dateInput=$("result-review-date");
    if(dateInput)dateInput.value="";
    loadEventResultsReview();
  });
  if($("archive-review-status")) $("archive-review-status").addEventListener("change",loadArchiveReviews);
  $("archive-review-scope")?.addEventListener("change",loadArchiveReviews);
  if($("ranking-review-status")) $("ranking-review-status").addEventListener("change",loadRankingReviews);
  $("model-monitoring-segment")?.addEventListener("change",loadModelMonitoring);
  $("model-monitoring-metric")?.addEventListener("change",loadModelMonitoring);
  $("model-monitoring-refresh")?.addEventListener("click",loadModelMonitoring);

  supabase.auth.onAuthStateChange((_event,session)=>{state.session=session;});
  supabase.auth.getSession().then(({data})=>authenticateSession(data.session));
})();