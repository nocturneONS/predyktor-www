// Admin console markup. Loaded only by src/admin-console.js after the signed-in
// profile has the admin role. Authorization is enforced by the User API on
// every /admin/* request; this file holds no data or secrets.
window.PredyktorAdminConsoleMarkup = String.raw`<div class="admin-shell">
  <aside class="sidebar">
    <a class="brand" href="./"><span class="brand-mark">P</span><span><b>PREDYKTOR</b><small>ADMIN CONSOLE</small></span></a>
    <div class="sidebar-caption">ZARZĄDZANIE</div>
    <nav id="admin-nav">
      <button class="nav-item active" data-view="overview"><span>◫</span> Przegląd</button>
      <button class="nav-item" data-view="players"><span>♙</span> Zawodnicy <i id="players-count">—</i></button>
      <button class="nav-item" data-view="events"><span>⇄</span> Dopasowanie meczów</button>
      <button class="nav-item" data-view="fixtures"><span>⌕</span> Nierozpoznane mecze <i id="fixture-review-count">—</i></button>
      <button class="nav-item" data-view="results"><span>✓</span> Dopasowanie wyników <i id="result-review-count">—</i></button>
      <button class="nav-item" data-view="csv"><span>⌕</span> Dopasowanie archiwum <i id="archive-review-count">—</i></button>
      <button class="nav-item" data-view="picks"><span>⌁</span> Historia typów</button>
      <button class="nav-item" data-view="pick-proposals"><span>★</span> Propozycje typów <i id="pick-proposals-count">—</i></button>
      <button class="nav-item" data-view="add-tip"><span>＋</span> Dodaj typ</button>
      <button class="nav-item" data-view="pick-engine"><span>⚙</span> Silnik typów</button>
      <button class="nav-item" data-view="published-tips"><span>✓</span> Publikacja typów</button>
      <button class="nav-item" data-view="news"><span>✎</span> Informacje prasowe <i id="news-review-count">—</i></button>
      <button class="nav-item" data-view="rankings"><span>№</span> Zatwierdzanie rankingu <i id="ranking-review-count">—</i></button>
      <button class="nav-item" data-view="models"><span>⌁</span> Monitoring modeli</button>
    </nav>
    <div class="sidebar-bottom">
      <span class="connection-dot"></span><span id="connection-label">Sprawdzanie połączenia</span>
      <a href="./">← Powrót do PREDYKTOR</a>
    </div>
  </aside>
  <main class="main">
    <header class="topbar">
      <div><div class="eyebrow">PREDYKTOR / CONTROL CENTER</div><h1 id="page-title">Przegląd</h1></div>
      <div class="top-actions"><span id="admin-email">Niezalogowano</span><button id="publish-snapshot-button" class="button primary" type="button" hidden>Odśwież dane na stronie</button><button id="refresh-button" class="button secondary" type="button">Odśwież panel</button><button id="logout-button" class="button ghost" type="button" hidden>Wyloguj</button></div>
    </header>
    <section id="login-panel" class="panel login-panel">
      <div class="panel-kicker">STREFA ADMINISTRATORA</div><h2>Zaloguj się do panelu</h2>
      <p>Panel jest dostępny wyłącznie dla kont z rolą administratora PREDYKTOR.</p>
      <form id="login-form"><label>E-mail<input id="login-email" type="email" autocomplete="username" required></label><label>Hasło<input id="login-password" type="password" autocomplete="current-password" required></label><button class="button primary" type="submit">Zaloguj się</button><p id="login-error" class="error" role="alert"></p></form>
    </section>
    <div id="admin-content" hidden>
      <section class="view active" id="view-overview">
        <div class="section-intro"><div><h2>Stan systemu</h2><p>Najważniejsze kolejki i jakość danych w bazie produkcyjnej.</p></div><span class="updated" id="last-updated">—</span></div>
        <div class="metric-grid" id="metrics"></div>
        <div class="panel"><div class="panel-head"><div><h3>Ostatnie decyzje</h3><p>Historia operacji administratorów</p></div></div><div id="audit-list" class="empty-state">Brak danych historii.</div></div>
      </section>
      <section class="view" id="view-players">
        <div class="section-intro"><div><h2>Weryfikacja tożsamości zawodników</h2><p>Zatwierdzenie zapisuje alias i — jeśli istnieje — identyfikator zawodnika u dostawcy.</p></div><div class="result-review-filters"><select id="identity-status" class="select"><option value="pending">Oczekujące</option><option value="resolved">Zatwierdzone</option><option value="rejected">Odrzucone</option></select><select id="identity-scope" class="select" aria-label="Zakres zgłoszeń"><option value="active">Bieżące</option><option value="history">Historyczne</option><option value="future">Przyszłe</option><option value="all">Wszystkie</option></select></div></div>
        <div id="identity-review-summary" class="review-meta"></div>
        <div id="identity-list" class="stack-list"></div>
      </section>
      <section class="view" id="view-events">
        <div class="section-intro"><div><h2>Niedopasowane i podejrzane mecze</h2><p>System pokazuje pary zawodników występujące w wielu rekordach. To propozycje do kontroli, nie automatyczne scalenia.</p></div><span class="pill warning">Scalanie ręczne — zabezpieczone</span></div>
        <div id="event-list" class="stack-list"></div>
      </section>
      <section class="view" id="view-fixtures">
        <div class="section-intro"><div><h2>Nierozpoznane mecze bukmacherów</h2><p>Każdy przypadek wymaga ręcznego wskazania obu kanonicznych zawodników. Zatwierdzenie zapisuje aliasy i mapowanie wydarzenia.</p></div><div class="result-review-filters"><select id="fixture-review-status" class="select"><option value="pending">Oczekujące</option><option value="deferred">Odłożone</option><option value="approved">Zatwierdzone</option><option value="rejected">Odrzucone</option></select><select id="fixture-review-scope" class="select" aria-label="Zakres zgłoszeń"><option value="active">Bieżące</option><option value="history">Historyczne</option><option value="future">Przyszłe</option><option value="all">Wszystkie</option></select></div></div>
        <div id="fixture-review-summary" class="review-meta"></div>
        <div id="fixture-review-list" class="stack-list"><div class="empty-state">Ładowanie kolejki…</div></div>
      </section>
      <section class="view" id="view-results">
        <div class="section-intro"><div><h2>Ręczne dopasowanie oficjalnych wyników</h2><p>Rekordy z katalogu PREDYKTORA bez przypisanego wyniku. Sprawdź zawodników, turniej, datę i źródłowy wynik przed zatwierdzeniem.</p></div>
          <div class="result-review-filters"><label>Data meczu<input id="result-review-date" type="date"></label><select id="result-review-status" class="select"><option value="pending">Do weryfikacji</option><option value="resolved">Zatwierdzone</option><option value="deferred">Odłożone</option><option value="rejected">Odrzucone</option><option value="all">Wszystkie bez wyniku</option></select></div>
        </div>
        <div id="result-review-summary" class="review-meta"></div>
        <div id="result-review-list" class="stack-list"><div class="empty-state">Wybierz datę i otwórz zakładkę, aby wczytać rekordy.</div></div>
      </section>
      <section class="view" id="view-csv">
        <div class="section-intro"><div><h2>Dopasowanie zawodników z archiwum</h2><p>Kolejka łączy profile zawodników z historycznymi identyfikatorami w archiwum tenisowym. Nie służy do przesyłania plików CSV.</p></div><div class="result-review-filters"><select id="archive-review-status" class="select"><option value="pending">Oczekujące</option><option value="approved">Zatwierdzone</option><option value="rejected">Odrzucone</option><option value="deferred">Odłożone</option></select><select id="archive-review-scope" class="select" aria-label="Zakres zgłoszeń"><option value="active">Bieżące</option><option value="history">Historyczne</option><option value="future">Przyszłe</option><option value="all">Wszystkie</option></select></div></div>
        <div id="archive-review-summary" class="review-meta"></div>
        <div id="archive-review-list" class="stack-list"><div class="empty-state">Ładowanie kolejki…</div></div>
      </section>
      <section class="view" id="view-rankings">
        <div class="section-intro"><div><h2>Zatwierdzanie rankingu ATP / WTA</h2><p>Przypadki, w których nazwa z oficjalnego PDF pasuje do więcej niż jednego profilu. Zatwierdzenie aktualizuje istniejącego zawodnika — nie tworzy nowego.</p></div><select id="ranking-review-status" class="select"><option value="pending">Oczekujące</option><option value="resolved">Zatwierdzone</option><option value="rejected">Odrzucone</option></select></div>
        <div id="ranking-review-list" class="stack-list"><div class="empty-state">Otwórz zakładkę, aby wczytać kolejkę.</div></div>
      </section>
      <section class="view" id="view-models">
        <div class="section-intro"><div><h2>Porównanie modeli ML v1 i ML v2</h2><p>Codzienna jakość na tych samych, prawidłowo rozliczonych meczach. Wyniki ATP, Challenger i WTA można filtrować osobno.</p></div><span class="updated" id="model-monitoring-updated">—</span></div>
        <div class="monitoring-controls">
          <label>Rozgrywki<select id="model-monitoring-segment" class="select"><option value="ALL">Wszystkie</option><option value="ATP">ATP</option><option value="CHALLENGER">Challenger</option><option value="WTA">WTA</option></select></label>
          <label>Metryka<select id="model-monitoring-metric" class="select"><option value="accuracy_50pct">Skuteczność (%)</option><option value="log_loss">Log Loss (niżej = lepiej)</option><option value="brier_score">Brier Score (niżej = lepiej)</option></select></label>
          <button id="model-monitoring-refresh" class="button secondary" type="button">Odśwież monitoring</button>
        </div>
        <div id="model-monitoring-status" class="panel monitoring-status">Ładowanie monitoringu…</div>
        <div id="model-monitoring-summary" class="metric-grid"></div>
        <div class="panel monitoring-chart-panel"><div class="panel-head"><div><h3>Wyniki dzień po dniu</h3><p>Obie linie liczone na wspólnej próbie meczów.</p></div></div><div class="monitoring-chart-wrap"><canvas id="model-monitoring-chart" aria-label="Wykres porównania jakości ML v1 i ML v2"></canvas></div></div>
        <div class="panel"><div class="panel-head"><div><h3>Dzienna tabela porównawcza</h3><p>Liczba meczów, skuteczność, Log Loss i Brier Score dla obu modeli.</p></div></div><div id="model-monitoring-table" class="table-wrap"><div class="empty-state">Brak danych.</div></div></div>
      </section>
      <section class="view" id="view-news">
        <div class="section-intro"><div><h2>Informacje prasowe</h2><p>Nagłówki z kanałów RSS (BBC, ESPN, Guardian, Tennis.com, Tennis Majors, Tennis365) dopasowane do meczów z oferty. Publikujesz tylko z własnym streszczeniem (10–400 znaków) i linkiem do źródła — bez kopiowania treści artykułu. Po publikacji idzie alert do Telegrama.</p></div><div class="news-admin-actions"><select id="news-status" class="select"><option value="pending">Do przeglądu</option><option value="published">Opublikowane</option><option value="rejected">Odrzucone</option></select><button id="news-collect" class="button secondary" type="button">Pobierz teraz</button></div></div>
        <p id="news-admin-message" class="review-meta" role="status"></p>
        <div id="news-admin-list" class="review-list"></div>
      </section>
      <section class="view" id="view-pick-proposals">
        <div class="section-intro"><div><h2>Propozycje typów — Market-First</h2><p>Silnik proponuje tylko VALUE CONFIRMED i PREMIUM: rynek bez marży jako punkt odniesienia, EV przy realnym kursie, kontrola jakości. Zatwierdzenie publikuje typ; odrzucenie wymaga powodu.</p></div>
          <label>Status<select id="pick-status" class="select"><option value="pending">Do decyzji</option><option value="approved">Zatwierdzone</option><option value="rejected">Odrzucone</option><option value="expired">Wygasłe</option><option value="all">Wszystkie</option></select></label></div>
        <p id="pick-message" class="review-meta" role="status"></p>
        <div id="pick-list" class="stack-list"><div class="empty-state">Otwórz zakładkę, aby wczytać propozycje.</div></div>
      </section>
      <section class="view" id="view-add-tip">
        <div class="section-intro"><div><h2>Dodaj typ ręcznie</h2><p>Wyszukaj mecz z terminarza, zaznacz jedną lub kilka pozycji z dostępnych rynków i dodaj je naraz. Kurs i bukmacher w publikacji to najlepszy aktualny kurs z katalogu.</p></div></div>
        <div class="panel">
          <div class="tip-admin-grid"><label>Wyszukaj mecz<input id="add-tip-search" autocomplete="off" placeholder="Zawodnik lub turniej (min. 2 znaki)"></label><label>Mecz<select id="add-tip-event" class="select"><option value="">Wpisz nazwisko lub turniej…</option></select></label></div>
          <div id="add-tip-engine" class="review-meta"></div>
          <div id="add-tip-markets" class="stack-list"></div>
          <div class="tip-admin-grid"><label>Poziom dostępu<select id="add-tip-tier" class="select"><option value="free">Free</option><option value="premium">PRO</option></select></label><label>Po dodaniu<select id="add-tip-mode" class="select"><option value="publish">Opublikuj od razu</option><option value="draft">Zapisz jako wersję roboczą</option></select></label></div>
          <label>Analiza (opcjonalnie, wspólna dla zaznaczonych typów)<textarea id="add-tip-analysis" rows="3" maxlength="4000"></textarea></label>
          <div class="review-actions"><button class="button primary" id="add-tip-submit" type="button" disabled>Dodaj zaznaczone typy</button></div>
          <p id="add-tip-message" class="review-meta" role="status"></p>
        </div>
      </section>
      <section class="view" id="view-pick-engine">
        <div class="section-intro"><div><h2>Silnik typów — progi, decyzje, walidacja</h2><p>Progi zmieniasz tutaj, bez zmian w kodzie. Silnik uruchamia się po każdej partii kursów; decyzje dla każdego meczu są zapisywane z powodem.</p></div><button class="button secondary" id="pick-run" type="button">Uruchom teraz</button></div>
        <p id="pick-engine-message" class="review-meta" role="status"></p>
        <div class="panel"><div class="panel-head"><div><h3>Progi i parametry</h3><p id="pick-config-meta">—</p></div></div><form id="pick-config-form" class="tip-admin-form"></form></div>
        <div class="panel"><div class="panel-head"><div><h3>Raport decyzji</h3><p>Ostatnia decyzja dla każdego nadchodzącego meczu i powód.</p></div></div><div id="pick-runs" class="review-meta"></div><div id="pick-decisions" class="table-wrap"></div></div>
        <div class="panel"><div class="panel-head"><div><h3>Walidacja trybu SHADOW (wewnętrzna)</h3><p>ROI, CLV, Brier i Log Loss tylko dla admina — nie są pokazywane użytkownikom.</p></div><label>Okres<select id="pick-report-days" class="select"><option value="30">30 dni</option><option value="90">90 dni</option><option value="365">365 dni</option></select></label></div><div id="pick-report"></div></div>
      </section>
      <section class="view" id="view-published-tips">
        <div class="section-intro"><div><h2>Publikacja i rozliczanie typów</h2><p>Wybierz istniejący mecz i predykcję ML, utwórz wersję roboczą, sprawdź snapshot, a następnie opublikuj. Rozliczenia są zapisywane jako kolejne rewizje.</p></div><button id="published-tips-refresh" class="button secondary" type="button">Odśwież listę</button></div>
        <div class="panel">
          <div class="panel-head"><div><h3>Nowy typ — wersja robocza</h3><p>Nie modyfikuje źródłowej predykcji ML. Publikacja jest osobną operacją.</p></div></div>
          <form id="published-tip-form" class="tip-admin-form">
            <div class="tip-admin-grid"><label>Wyszukaj mecz<input id="tip-event-search" autocomplete="off" placeholder="Zawodnik, turniej…"></label><label>Wybierz mecz<select id="tip-event-choice" class="select" required><option value="">Najpierw wyszukaj lub wybierz ostatni mecz…</option></select></label></div><input id="tip-event-id" type="hidden" required>
            <div class="tip-admin-grid">
              <label>Źródło predykcji<select id="tip-source-family" class="select"><option value="ml_v1">ML v1</option><option value="ml_v2">ML v2</option><option value="manual">Ręczna</option><option value="external">Zewnętrzna</option></select></label>
              <label>Predykcja źródłowa<select id="tip-prediction-choice" class="select"><option value="">Wybierz mecz, aby pobrać predykcje…</option></select></label><input id="tip-source-ref" type="hidden">
              <label>Kategoria<select id="tip-type" class="select"><option value="standard">Typy</option><option value="value">Value (wstrzymane do zatwierdzenia metodologii)</option><option value="dropping_odds">Dropping Odds</option></select></label>
              <label>Poziom dostępu<select id="tip-access-tier" class="select"><option value="free">Free</option><option value="premium">Premium</option></select></label>
              <label>Rynek<input id="tip-market" maxlength="100" placeholder="TENNIS_MATCH_WINNER / TENNIS_MATCH_TOTAL_GAMES…" required></label>
              <label>Selekcja<input id="tip-selection" maxlength="160" placeholder="player_a / player_b / over..." required></label>
              <label>Linia (opcjonalnie)<input id="tip-line" type="number" step="0.0001" placeholder="np. 22.5"></label>
            </div>
            <label>Snapshot publikacji — JSON (wymagane do publikacji: odds &gt; 1, odds_source, canonical_market_id, selection_label; kursu z publikacji nie da się później zmienić)<textarea id="tip-snapshot" rows="8" spellcheck="false">{"odds": null, "odds_source": "", "canonical_market_id": "TENNIS_MATCH_WINNER", "selection_label": ""}</textarea></label>
            <label>Analiza (opcjonalnie)<textarea id="tip-analysis" rows="4" maxlength="4000"></textarea></label>
            <div class="review-actions"><button class="button primary" id="tip-create-button" type="submit">Utwórz wersję roboczą</button></div>
            <p class="hint">Snapshot może zawierać m.in. etykietę selekcji, kursy, ruch kursu, H2H, statystyki, turniej i wynik. Wpisuj wyłącznie dane potwierdzone w źródłach.</p>
          </form>
        </div>
        <div class="panel"><div class="panel-head"><div><h3>Typy w systemie</h3><p>Wersje robocze, opublikowane i rozliczone. Każda korekta rozliczenia tworzy nową rewizję.</p></div><select id="published-tip-status" class="select"><option value="all">Wszystkie statusy</option><option value="draft">Wersje robocze</option><option value="published">Opublikowane</option><option value="settled">Rozliczone</option><option value="void">Unieważnione</option><option value="withdrawn">Wycofane</option></select></div><div id="published-tip-list" class="stack-list"><div class="empty-state">Otwórz zakładkę, aby wczytać typy.</div></div></div>
      </section>
      <section class="view" id="view-picks">
        <div class="section-intro"><div><h2>Historia typów Zeusa</h2><p>Pełna lista opublikowanych selekcji i kursów. Skuteczność oraz rozliczanie nie są jeszcze podłączone.</p></div></div>
        <div class="panel"><div class="panel-head"><div><h3>Opublikowane typy</h3><p>Każdy wiersz to osobny typ: zwycięzca lub dokładny wynik 2:0.</p></div></div><div id="zeus-history" class="table-wrap"><div class="empty-state">Historia zostanie wczytana po otwarciu zakładki.</div></div></div>
      </section>
    </div>
    <div id="global-message" class="toast" role="status" hidden></div>
  </main>
</div>`;
