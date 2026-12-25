// Admin console markup. Loaded only by src/admin-console.js after the signed-in
// profile has the admin role. Authorization is enforced by the User API on
// every /admin/* request; this file holds no data or secrets.
window.PredyktorAdminConsoleMarkup = String.raw`<div class="admin-shell">
  <aside class="sidebar">
    <a class="brand" href="./"><span class="brand-mark">P</span><span><b>PREDYKTOR</b><small>ADMIN CONSOLE</small></span></a>
    <div class="sidebar-caption">ZARZĄDZANIE</div>
    <nav id="admin-nav">
      <button class="nav-item active" data-view="overview"><span>◫</span> Przegląd</button>
      <button class="nav-item" data-view="site-stats"><span>▥</span> Statystyki strony</button>
      <button class="nav-item" data-view="users"><span>♟</span> Użytkownicy</button>
      <button class="nav-item" data-view="system"><span>◉</span> Stan systemu</button>
      <button class="nav-item" data-view="players"><span>♙</span> Zawodnicy <i id="players-count">—</i></button>
      <button class="nav-item" data-view="events"><span>⇄</span> Dopasowanie meczów</button>
      <button class="nav-item" data-view="fixtures"><span>⌕</span> Nierozpoznane mecze <i id="fixture-review-count">—</i></button>
      <button class="nav-item" data-view="results"><span>✓</span> Dopasowanie wyników <i id="result-review-count">—</i></button>
      <button class="nav-item" data-view="csv"><span>⌕</span> Dopasowanie archiwum <i id="archive-review-count">—</i></button>
      <button class="nav-item" data-view="pick-proposals"><span>★</span> Propozycje typów <i id="pick-proposals-count">—</i></button>
      <button class="nav-item" data-view="add-tip"><span>＋</span> Dodaj typ</button>
      <button class="nav-item" data-view="pick-engine"><span>⚙</span> Silnik typów</button>
      <button class="nav-item" data-view="published-tips"><span>✓</span> Publikacja typów</button>
      <button class="nav-item" data-view="news"><span>✎</span> Informacje prasowe <i id="news-review-count">—</i></button>
      <button class="nav-item" data-view="news-posts"><span>✎</span> Wpisy</button>
      <button class="nav-item" data-view="social"><span>𝕏</span> Social media <i id="social-count">—</i></button>
      <button class="nav-item" data-view="value-tracking"><span>%</span> Skuteczność Value</button>
      <button class="nav-item" data-view="tennis-model"><span>≈</span> Model tenisa</button>
      <button class="nav-item" data-view="billing"><span>$</span> Płatności <i id="billing-review-count">—</i></button>
      <button class="nav-item" data-view="rankings"><span>№</span> Zatwierdzanie rankingu <i id="ranking-review-count">—</i></button>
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
      <section class="view" id="view-system">
        <div class="section-intro"><div><h2>Przepływ danych</h2><p>Dane płyną z góry na dół. Kliknij element, aby zobaczyć szczegóły i połączenia. Pasek pod nazwą to ostatnie 7 dni.</p></div><div class="news-admin-actions"><button id="sys-refresh" class="button secondary" type="button">Sprawdź teraz</button></div></div>
        <div id="sys-summary" class="sys-summary s-unknown" role="status"></div>
        <div id="sys-alerts"></div>
        <div id="sys-map" class="sys-map"></div>
        <div id="sys-detail" class="panel sys-detail" hidden></div>
        <p class="sys-legend"><span class="s-ok"><i></i>działa</span><span class="s-warn"><i></i>uwaga</span><span class="s-error"><i></i>błąd</span><span class="s-unknown"><i></i>brak danych</span></p>
        <div id="sys-limits" class="sys-limits"></div>
        <p id="sys-message" class="review-meta"></p>
      </section>
      <section class="view" id="view-value-tracking">
        <div class="section-intro"><div><h2>Skuteczność Value Bets</h2><p>Wewnętrzna statystyka sygnałów rynkowych (nie pokazujemy jej użytkownikom). Kurs i EV z chwili wykrycia; „zamknięcie” to ostatnia obserwacja kursu przed startem meczu. Stawka płaska 1 j. na sygnał. Krecz, walkower i odwołanie liczymy jako zwrot. CLV = kurs wzięty × p rynku na zamknięciu − 1.</p></div><div class="news-admin-actions"><select id="vt-days" class="select"><option value="7">7 dni</option><option value="30" selected>30 dni</option><option value="90">90 dni</option><option value="365">365 dni</option></select><button id="vt-refresh" class="button secondary" type="button">Odśwież</button></div></div>
        <p id="vt-message" class="review-meta" role="status"></p>
        <div id="vt-summary"></div>
        <div class="panel"><div id="vt-list" class="table-wrap"></div></div>
      </section>
      <section class="view" id="view-site-stats">
        <div class="section-intro"><div><h2>Ruch na stronie</h2><p>Własny licznik bez cookies. Nie liczy admina, moderatorów, redaktorów ani botów. Odwiedzający to suma osób z każdego dnia, bo tej samej osoby nie łączymy między dniami. Kraj i miasto wynikają z adresu połączenia, więc miasto jest przybliżone.</p></div><div class="news-admin-actions"><select id="ss-days" class="select" aria-label="Okres"><option value="1">Dziś</option><option value="7" selected>7 dni</option><option value="30">30 dni</option><option value="90">90 dni</option><option value="365">Rok</option></select><button id="ss-refresh" class="button secondary" type="button">Odśwież</button></div></div>
        <p id="ss-message" class="review-meta" role="status"></p>
        <div id="ss-body"></div>
      </section>
      <section class="view" id="view-users">
        <div class="section-intro"><div><h2>Role i Premium</h2><p>Redaktor obsługuje panel Redakcja. Moderator pilnuje czatu. Jedna osoba może mieć obie role, a każda z nich daje też Premium.</p></div><div class="news-admin-actions"><input id="us-q" type="search" class="bl-q" placeholder="Pseudonim albo e-mail" aria-label="Szukaj użytkownika"></div></div>
        <p id="us-message" class="review-meta" role="status"></p>
        <div class="panel"><div id="us-list" class="table-wrap"></div></div>
      </section>
      <section class="view" id="view-billing">
        <div class="section-intro"><div><h2>Zamówienia Premium</h2><p>Wpłaty rozliczają się same. Tu trafiają te, które wymagają Twojej decyzji, na przykład wpłata w złej sieci albo za mała.</p></div><div class="news-admin-actions"><input id="bl-q" type="search" class="bl-q" placeholder="E-mail, pseudonim, numer, adres" aria-label="Szukaj zamówienia"><select id="bl-filter" class="select" aria-label="Które zamówienia"><option value="review" selected>Do sprawdzenia</option><option value="open">Otwarte</option><option value="paid">Opłacone</option><option value="expired">Wygasłe</option><option value="all">Wszystkie</option></select><button id="bl-refresh" class="button secondary" type="button">Odśwież</button></div></div>
        <p id="bl-message" class="review-meta" role="status"></p>
        <div id="bl-summary"></div>
        <div class="panel"><div id="bl-list" class="table-wrap"></div></div>
        <div class="panel" id="bl-wallet"></div>
      </section>
      <section class="view" id="view-tennis-model">
        <div class="section-intro"><div><h2>Model tenisa: próba</h2><p>Prosty model liczony obok obecnych, widoczny tylko tutaj. Ma być jak najbliżej kursów, żeby duża różnica oznaczała coś do sprawdzenia: kontuzję, zmianę albo spóźnionego bukmachera. Kursy to mediana bukmacherów bez marży. Gdy kursy na otwarciu były blisko modelu, a teraz nie są, rynek dowiedział się czegoś, czego model nie wie.</p></div><button id="tm-refresh" class="button secondary" type="button">Odśwież</button></div>
        <p id="tm-message" class="review-meta" role="status"></p>
        <div class="panel" id="tm-upcoming"></div>
        <div class="panel" id="tm-summary"></div>
        <div class="panel" id="tm-settled"></div>
      </section>
      <section class="view" id="view-news-posts">
        <div class="section-intro"><div><h2>Wpisy</h2><p>Newsy jako wpisy na stronie owltips.app/news/… — szkic pisze AI z newsów z kolejki, Ty poprawiasz i publikujesz. Zdjęcie wyróżniające tylko własne (bez zdjęć wydawców); pod wpisem zawsze jest źródło.</p></div><div class="news-admin-actions"><select id="post-status" class="select"><option value="all">Wszystkie</option><option value="draft">Szkice</option><option value="scheduled">Zaplanowane</option><option value="published">Opublikowane</option></select><button id="post-new" class="button secondary" type="button">Nowy wpis</button></div></div>
        <p id="post-message" class="review-meta" role="status"></p>
        <div class="panel post-editor" id="post-editor" hidden>
          <div class="post-bar"><span class="post-badge" id="post-badge"></span><span class="review-meta" id="post-state" role="status"></span></div>
          <div class="post-restore" id="post-restore" hidden><span></span><button class="button secondary" type="button" data-restore="1">Przywróć</button><button class="button secondary" type="button" data-restore="0">Odrzuć</button></div>
          <div class="post-grid">
            <div class="post-main">
              <label>Tytuł <small id="post-title-count" class="cnt"></small><input id="post-title" maxlength="140"></label>
              <div class="post-alts" id="post-alts" aria-label="Inne tytuły od AI"></div>
              <label>Adres wpisu<span class="post-slug-row">owltips.app/news/<input id="post-slug" maxlength="90" pattern="[a-z0-9-]+"></span></label>
              <label>Lead (1–2 zdania)<textarea id="post-lead" rows="2" maxlength="400"></textarea></label>
              <label>Treść (akapity; nagłówek: wiersz zaczynający się od „## ”; pogrubienie: **tekst**)<textarea id="post-body" rows="14" maxlength="20000"></textarea></label>
              <label>Tagi (po przecinku)<input id="post-tags" maxlength="300"></label>
              <label>Mecz<select id="post-event" class="select"></select></label>
              <div class="review-meta">Źródła (pod wpisem):<ul id="post-sources" class="post-sources"></ul></div>
              <details id="post-en" class="post-en" hidden><summary>Tłumaczenia</summary><label>Język<select id="post-en-lang" class="select"><option value="en">English</option><option value="de">Deutsch</option><option value="es">Español</option><option value="it">Italiano</option><option value="pt">Português</option><option value="uk">Українська</option></select></label><p class="review-meta" id="post-en-state"></p><div id="post-en-fields"></div>
                <div class="review-actions post-actions"><button class="button secondary" id="post-en-save" type="button">Zapisz poprawkę</button><button class="button secondary" id="post-en-reload" type="button">Odśwież</button></div></details>
            </div>
            <div class="post-side">
              <label>Zdjęcie wyróżniające (Twoje; kadr 1200×630, WebP)<input id="post-cover" type="file" accept="image/*"></label>
              <img id="post-cover-preview" class="post-cover-preview" alt="" hidden>
              <label>Tekst alternatywny zdjęcia<input id="post-alt" maxlength="200" placeholder="Co jest na zdjęciu"></label>
              <label>Tytuł SEO <small id="post-seo-count" class="cnt"></small><input id="post-seo" maxlength="70"></label>
              <label>Opis meta <small id="post-meta-count" class="cnt"></small><textarea id="post-meta" rows="3" maxlength="170"></textarea></label>
              <div class="post-serp" id="post-serp" aria-label="Podgląd w Google"></div>
              <label id="post-when-row"><span>Termin publikacji (puste = od razu)</span><input id="post-when" type="datetime-local"></label>
              <div class="review-actions post-actions">
                <button class="button secondary" id="post-ai" type="button">Generuj ponownie z AI</button>
                <button class="button secondary" id="post-save" type="button">Zapisz szkic</button>
                <button class="button primary" id="post-publish" type="button">Opublikuj teraz</button>
                <button class="button secondary" id="post-unpublish" type="button" hidden></button>
                <a class="button secondary" id="post-open" target="_blank" rel="noopener" hidden>Otwórz wpis</a>
              </div>
            </div>
          </div>
        </div>
        <div class="panel"><div id="post-list" class="table-wrap"></div></div>
      </section>
      <section class="view" id="view-social">
        <div class="section-intro"><div><h2>Posty na X</h2><p>Gotowe teksty po angielsku z typów, wyników i spadków kursów. Popraw, otwórz na X i opublikuj sam. Propozycja znika, gdy mecz się zacznie.</p></div><div class="news-admin-actions"><select id="social-kind" class="select" aria-label="Rodzaj posta"><option value="">Wszystkie</option><option value="tip">Nowe typy</option><option value="result">Wyniki</option><option value="drop">Spadki kursów</option></select><button id="social-refresh" class="button secondary" type="button">Odśwież</button></div></div>
        <p id="social-message" class="review-meta" role="status"></p>
        <div id="social-list" class="social-list"><div class="empty-state">Ładowanie propozycji…</div></div>
        <h3 class="vt-h">Ostatnie decyzje</h3>
        <div class="panel"><div id="social-history" class="table-wrap"></div></div>
      </section>
      <section class="view" id="view-news">
        <div class="section-intro"><div><h2>Informacje prasowe</h2><p>Nagłówki z BBC, ESPN, The Guardian, Tennis Majors i CBS Sports: tenis, piłka nożna, NBA i NHL. Sugestie znikają po 2 dniach, opublikowane newsy zostają na stałe. Publikujesz tylko z własnym streszczeniem (10–400 znaków) i linkiem do źródła — bez kopiowania treści artykułu. Po publikacji idzie alert do Telegrama.</p></div><div class="news-admin-actions"><select id="news-sport" class="select" aria-label="Dyscyplina"><option value="">Wszystkie dyscypliny</option><option value="tennis">Tenis</option><option value="football">Piłka nożna</option><option value="nba">NBA</option><option value="nhl">NHL</option></select><select id="news-status" class="select"><option value="pending">Do przeglądu</option><option value="published">Opublikowane</option><option value="rejected">Odrzucone</option></select><button id="news-collect" class="button secondary" type="button">Pobierz teraz</button><button id="news-ai-selected" class="button primary" type="button">Wpis z zaznaczonych (AI)</button></div></div>
        <p id="news-admin-message" class="review-meta" role="status"></p>
        <div id="news-admin-list" class="review-list"></div>
      </section>
      <section class="view" id="view-pick-proposals">
        <div class="section-intro"><div><h2>Propozycje typów</h2><p>Poczekalnia: nic nie publikuje się samo. Zatwierdzasz albo odrzucasz każdą propozycję.</p></div>
          <label>Status<select id="pick-status" class="select"><option value="pending">Do decyzji</option><option value="approved">Zatwierdzone</option><option value="rejected">Odrzucone</option><option value="expired">Wygasłe</option><option value="all">Wszystkie</option></select></label></div>
        <div class="rule-head"><h3>Reguły spadków <span id="rule-count"></span></h3><div class="rule-tools"><select id="rule-sport" class="select" aria-label="Dyscyplina"><option value="">Wszystkie dyscypliny</option><option value="tennis">Tenis</option><option value="football">Piłka nożna</option><option value="nba">NBA</option><option value="nhl">NHL</option><option value="cs2">CS2</option></select><button class="button secondary" id="rule-run" type="button">Policz teraz</button></div></div>
        <p class="review-meta">Spadek potwierdzony u co najmniej 3 bukmacherów. Propozycja wygasa, gdy warunki przestają być spełnione albo mecz się zaczyna. Zatwierdzony typ też znika wtedy z listy, a po meczu trafia rozliczony do Historii.</p>
        <p id="rule-message" class="review-meta" role="status"></p>
        <div id="rule-list" class="rule-list"><div class="empty-state">Ładowanie…</div></div>
        <div class="rule-head"><h3>Silnik tenisowy (Market-First)</h3></div>
        <p id="pick-message" class="review-meta" role="status"></p>
        <div id="pick-list" class="stack-list"><div class="empty-state">Otwórz zakładkę, aby wczytać propozycje.</div></div>
      </section>
      <section class="view" id="view-add-tip">
        <div class="section-intro"><div><h2>Dodaj typ ręcznie</h2><p>Wybierz dyscyplinę i mecz, zaznacz jedną lub kilka pozycji i dodaj je naraz. Kurs i bukmacher w publikacji to najlepszy aktualny kurs. W CS2, gdy żaden bukmacher nie ma kursu w naszej bazie, wpisujesz go ręcznie.</p></div></div>
        <div class="panel">
          <div class="tip-admin-grid"><label>Dyscyplina<select id="add-tip-sport" class="select"><option value="tennis">Tenis</option><option value="football">Piłka nożna</option><option value="nba">NBA</option><option value="nhl">NHL</option><option value="cs2">CS2</option></select></label><label>Wyszukaj mecz<input id="add-tip-search" autocomplete="off" placeholder="Zawodnik, drużyna lub turniej"></label><label>Mecz<select id="add-tip-event" class="select"><option value="">Wpisz nazwisko lub turniej…</option></select></label></div>
          <div id="add-tip-engine" class="review-meta"></div>
          <div id="add-tip-markets" class="stack-list"></div>
          <div class="tip-admin-grid"><label>Poziom dostępu<select id="add-tip-tier" class="select"><option value="free">Free</option><option value="premium">PRO</option></select></label><label>Po dodaniu<select id="add-tip-mode" class="select"><option value="publish">Opublikuj od razu</option><option value="draft">Zapisz jako wersję roboczą</option></select></label></div>
          <label>Analiza (wspólna dla zaznaczonych typów)<textarea id="add-tip-analysis" rows="5" maxlength="4000"></textarea></label>
          <div class="ai-row"><button class="button secondary ai-gen" id="add-tip-ai" type="button" disabled>Generuj z AI</button><span class="ai-status" id="add-tip-ai-status" role="status"></span></div>
          <div class="review-actions"><button class="button primary" id="add-tip-submit" type="button" disabled>Dodaj zaznaczone typy</button></div>
          <p id="add-tip-message" class="review-meta" role="status"></p>
        </div>
      </section>
      <section class="view" id="view-pick-engine">
        <div class="section-intro"><div><h2>Silnik typów — progi, decyzje, walidacja</h2><p>Progi zmieniasz tutaj, bez zmian w kodzie. Silnik uruchamia się po każdej partii kursów; decyzje dla każdego meczu są zapisywane z powodem.</p></div><button class="button secondary" id="pick-run" type="button">Uruchom teraz</button></div>
        <p id="pick-engine-message" class="review-meta" role="status"></p>
        <div class="panel"><div class="panel-head"><div><h3>Silnik AI — analizy i wpisy</h3><p id="ai-usage">—</p></div></div><div class="tip-admin-grid"><label>Model<select id="ai-model" class="select"></select></label></div><p id="ai-message" class="review-meta" role="status"></p></div>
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
    </div>
    <div id="global-message" class="toast" role="status" hidden></div>
  </main>
</div>`;
