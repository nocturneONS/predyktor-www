// Admin console markup. Loaded only by src/admin-console.js after the signed-in
// profile has the admin role. Authorization is enforced by the User API on
// every /admin/* request; this file holds no data or secrets.
window.PredyktorAdminConsoleMarkup = String.raw`<div class="admin-shell">
  <aside class="sidebar">
    <a class="brand" href="./"><span class="brand-mark">P</span><span><b>PREDYKTOR</b><small>ADMIN CONSOLE</small></span></a>
    <div class="sidebar-caption">ZARZĄDZANIE</div>
    <nav id="admin-nav">
      <button class="nav-item active" data-view="overview"><span>◫</span> Przegląd</button>
      <button class="nav-item" data-view="site-stats"><span>▥</span> Statystyki</button>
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
      <button class="nav-item" data-view="news"><span>✎</span> Newsy <i id="news-review-count">—</i></button>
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
        <div class="section-intro"><div><h2>Weryfikacja tożsamości zawodników</h2><p>Zatwierdzenie zapisuje alias i — jeśli istnieje — identyfikator zawodnika u dostawcy.</p></div><div class="result-review-filters"><select id="identity-status" class="select" aria-label="Stan zgłoszeń"><option value="pending">Oczekujące</option><option value="resolved">Zatwierdzone</option><option value="rejected">Odrzucone</option></select><select id="identity-scope" class="select" aria-label="Zakres zgłoszeń"><option value="active">Bieżące</option><option value="history">Historyczne</option><option value="future">Przyszłe</option><option value="all">Wszystkie</option></select></div></div>
        <div id="identity-review-summary" class="review-meta"></div>
        <div id="identity-list" class="stack-list"></div>
      </section>
      <section class="view" id="view-events">
        <div class="section-intro"><div><h2>Niedopasowane i podejrzane mecze</h2><p>System pokazuje pary zawodników występujące w wielu rekordach. To propozycje do kontroli, nie automatyczne scalenia.</p></div><span class="pill warning">Scalanie ręczne — zabezpieczone</span></div>
        <div id="event-list" class="stack-list"></div>
      </section>
      <section class="view" id="view-fixtures">
        <div class="section-intro"><div><h2>Nierozpoznane mecze bukmacherów</h2><p>Każdy przypadek wymaga ręcznego wskazania obu kanonicznych zawodników. Zatwierdzenie zapisuje aliasy i mapowanie wydarzenia.</p></div><div class="result-review-filters"><select id="fixture-review-status" class="select" aria-label="Stan zgłoszeń"><option value="pending">Oczekujące</option><option value="deferred">Odłożone</option><option value="approved">Zatwierdzone</option><option value="rejected">Odrzucone</option></select><select id="fixture-review-scope" class="select" aria-label="Zakres zgłoszeń"><option value="active">Bieżące</option><option value="history">Historyczne</option><option value="future">Przyszłe</option><option value="all">Wszystkie</option></select></div></div>
        <div id="fixture-review-summary" class="review-meta"></div>
        <div id="fixture-review-list" class="stack-list"><div class="empty-state">Ładowanie kolejki…</div></div>
      </section>
      <section class="view" id="view-results">
        <div class="section-intro"><div><h2>Ręczne dopasowanie oficjalnych wyników</h2><p>Rekordy z katalogu PREDYKTORA bez przypisanego wyniku. Sprawdź zawodników, turniej, datę i źródłowy wynik przed zatwierdzeniem.</p></div>
          <div class="result-review-filters"><label>Data meczu<input id="result-review-date" type="date"></label><select id="result-review-status" class="select" aria-label="Stan zgłoszeń"><option value="pending">Do weryfikacji</option><option value="resolved">Zatwierdzone</option><option value="deferred">Odłożone</option><option value="rejected">Odrzucone</option><option value="all">Wszystkie bez wyniku</option></select></div>
        </div>
        <div id="result-review-summary" class="review-meta"></div>
        <div id="result-review-list" class="stack-list"><div class="empty-state">Wybierz datę i otwórz zakładkę, aby wczytać rekordy.</div></div>
      </section>
      <section class="view" id="view-csv">
        <div class="section-intro"><div><h2>Dopasowanie zawodników z archiwum</h2><p>Kolejka łączy profile zawodników z historycznymi identyfikatorami w archiwum tenisowym. Nie służy do przesyłania plików CSV.</p></div><div class="result-review-filters"><select id="archive-review-status" class="select" aria-label="Stan zgłoszeń"><option value="pending">Oczekujące</option><option value="approved">Zatwierdzone</option><option value="rejected">Odrzucone</option><option value="deferred">Odłożone</option></select><select id="archive-review-scope" class="select" aria-label="Zakres zgłoszeń"><option value="active">Bieżące</option><option value="history">Historyczne</option><option value="future">Przyszłe</option><option value="all">Wszystkie</option></select></div></div>
        <div id="archive-review-summary" class="review-meta"></div>
        <div id="archive-review-list" class="stack-list"><div class="empty-state">Ładowanie kolejki…</div></div>
      </section>
      <section class="view" id="view-rankings">
        <div class="section-intro"><div><h2>Zatwierdzanie rankingu ATP / WTA</h2><p>Przypadki, w których nazwa z oficjalnego PDF pasuje do więcej niż jednego profilu. Zatwierdzenie aktualizuje istniejącego zawodnika — nie tworzy nowego.</p></div><select id="ranking-review-status" class="select" aria-label="Stan zgłoszeń"><option value="pending">Oczekujące</option><option value="resolved">Zatwierdzone</option><option value="rejected">Odrzucone</option></select></div>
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
        <div class="panel"><div class="panel-head"><div><h3>Drużyny bez koszulki</h3><p>Strona pokazuje im neutralną ikonę. Brak oznacza nową drużynę albo zapis nazwy, którego jeszcze nie znamy. W tenisie i CS2 brakuje kraju do flagi. Lista odświeża się razem z rankingami.</p></div></div><div id="sys-kits" role="status"></div></div>
        <p id="sys-message" class="review-meta"></p>
      </section>
      <section class="view" id="view-value-tracking">
        <div class="section-intro"><div><h2>Skuteczność Value Bets</h2><p>Wewnętrzna statystyka sygnałów rynkowych (nie pokazujemy jej użytkownikom). Kurs i EV z chwili wykrycia; „zamknięcie” to ostatnia obserwacja kursu przed startem meczu. Stawka płaska 1 j. na sygnał. Krecz, walkower i odwołanie liczymy jako zwrot. CLV = kurs wzięty × p rynku na zamknięciu − 1.</p></div><div class="news-admin-actions"><select id="vt-days" aria-label="Okres" class="select"><option value="7">7 dni</option><option value="30" selected>30 dni</option><option value="90">90 dni</option><option value="365">365 dni</option></select><button id="vt-refresh" class="button secondary" type="button">Odśwież</button></div></div>
        <p id="vt-message" class="review-meta" role="status"></p>
        <div id="vt-summary"></div>
        <div class="panel"><div id="vt-list" class="table-wrap"></div></div>
      </section>
      <section class="view" id="view-site-stats">
        <div class="ss-top"><nav class="admin-tabs ss-tabs" id="ss-tabs" aria-label="Rodzaj statystyk"><button type="button" data-ss-tab="traffic" aria-pressed="true">Ruch</button><button type="button" data-ss-tab="accounts" aria-pressed="false">Konta</button><button type="button" data-ss-tab="content" aria-pressed="false">Treści</button><button type="button" data-ss-tab="activity" aria-pressed="false">Aktywność</button><button type="button" data-ss-tab="waitlist" aria-pressed="false">Lista oczekujących</button></nav>
          <div class="ss-range" id="ss-range"><select id="ss-days" class="select" aria-label="Okres"><option value="1">Dziś</option><option value="7" selected>7 dni</option><option value="30">30 dni</option><option value="90">90 dni</option><option value="365">Rok</option><option value="custom">Własny zakres</option></select><span id="ss-custom" hidden><input id="ss-from" type="date" aria-label="Od"><span aria-hidden="true">–</span><input id="ss-to" type="date" aria-label="Do"></span><button id="ss-refresh" class="button secondary" type="button">Odśwież</button></div></div>
        <div id="ss-filters" class="ss-filters" hidden></div>
        <p id="ss-message" class="review-meta" role="status"></p>
        <div id="ss-body"></div>
        <p id="ss-note" class="ss-note"></p>
      </section>
      <section class="view" id="view-users">
        <div class="section-intro"><div><h2>Role i Premium</h2><p>Redaktor obsługuje panel Redakcja. Moderator pilnuje czatu. Jedna osoba może mieć obie role, a każda z nich daje też Premium.</p></div><div class="news-admin-actions"><input id="us-q" type="search" class="bl-q" placeholder="Pseudonim albo e-mail" aria-label="Szukaj użytkownika"><select id="us-only" class="select" aria-label="Pokaż"><option value="">Wszyscy</option><option value="premium">Premium</option><option value="free">Free</option><option value="staff">Zespół</option><option value="new">Nowi z 7 dni</option><option value="suspended">Zablokowani</option></select><select id="us-sort" class="select" aria-label="Kolejność"><option value="staff">Zespół na górze</option><option value="new">Od najnowszych</option><option value="old">Od najstarszych</option><option value="name">Według pseudonimu</option><option value="expires">Koniec Premium</option></select></div></div>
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
      <nav class="desk-switch ed-tabs" id="desk-switch" aria-label="Redakcja"><a href="/editorial/news" data-admin-view="news">Newsy <span></span></a><a href="/editorial/pick-proposals" data-admin-view="pick-proposals">Typy <span></span></a></nav>
      <section class="view ed" id="view-news">
        <p id="nr-message" class="ed-msg" role="status"></p>
        <div id="nr-home">
          <div class="desk-head"><h1>Newsy</h1><button type="button" class="button primary" id="nr-new">Dodaj news</button></div>
          <div class="ed-tabs" id="nr-tabs" role="group" aria-label="Newsy"><button type="button" data-tab="proposal" aria-pressed="true">Propozycje <span></span></button><button type="button" data-tab="all" aria-pressed="false">Wszystkie <span></span></button><button type="button" data-tab="draft" aria-pressed="false">Szkice <span></span></button><button type="button" data-tab="archive" aria-pressed="false">Archiwum <span></span></button></div>
          <div class="ed-filters"><input id="nr-q" type="search" placeholder="Szukaj po tytule, tagu lub źródle" aria-label="Szukaj newsów"><select id="nr-cat" class="select" aria-label="Kategoria"><option value="">Wszystkie kategorie</option><option value="injury">Zawodnicy</option><option value="transfer">Transfery</option><option value="coach">Trenerzy</option></select><select id="nr-disc" class="select" aria-label="Dyscyplina"><option value="">Wszystkie dyscypliny</option><option value="football">Piłka nożna</option><option value="tennis">Tenis</option><option value="basketball">Koszykówka</option><option value="hockey">Hokej</option><option value="f1">Formuła 1</option><option value="nfl">NFL</option><option value="esport">E-sport</option></select><select id="nr-sort" class="select" aria-label="Sortowanie"><option value="at">Ostatnio zmienione</option><option value="pub">Data publikacji</option></select><button id="nr-collect" class="button secondary" type="button">Pobierz nowe</button></div>
          <div class="ed-row ed-picked" id="nr-picked" hidden><span id="nr-picked-text"></span><button class="button primary" id="nr-picked-go" type="button">Napisz z nich jeden news</button><button class="button secondary" id="nr-picked-off" type="button">Odznacz</button></div>
          <div class="desk-list"><p class="ed-dim" id="nr-editor" hidden></p>
            <div id="nr-list"></div><button class="button secondary ed-more" id="nr-more" type="button" hidden></button>
            <p class="ed-dim ed-ai-use"></p></div>
        </div>
        <div id="post-editor" hidden>
          <div class="ed-bar"><button class="ed-link main" id="post-back" type="button">← Newsy</button><span class="post-badge" id="post-badge"></span><span class="ed-dim" id="post-state" role="status"></span>
            <div class="ed-bar-acts"><a class="button secondary" id="post-open" target="_blank" rel="noopener" hidden>Otwórz na stronie</a><button class="button secondary" id="post-off" type="button" hidden></button><button class="button secondary" id="post-show" type="button">Podgląd</button><button class="button secondary" id="post-plan" type="button" aria-controls="post-when-row">Zaplanuj</button><button class="button secondary" id="post-now" type="button" hidden>Opublikuj teraz</button><button class="button primary" id="post-publish" type="button">Dodaj news</button></div></div>
          <label class="ed-when" id="post-when-row" hidden>Termin publikacji<input id="post-when" type="datetime-local"></label>
          <div class="post-restore" id="post-restore" hidden><span></span><button class="button secondary" type="button" data-restore="1">Przywróć</button><button class="button secondary" type="button" data-restore="0">Odrzuć</button></div>
          <div class="ed-grid">
            <div class="ed-main">
              <label class="ed-field">Tytuł <small id="post-title-count"></small><input id="post-title" class="ed-title-in" maxlength="140" placeholder="O czym jest news"></label>
              <label class="ed-field">Wstęp, 1–2 zdania<textarea id="post-lead" rows="2" maxlength="400"></textarea></label>
              <div class="ed-write">
                <div class="ed-tools" id="post-tools" role="toolbar" aria-label="Formatowanie"><button type="button" data-fmt="h2" aria-pressed="false">Nagłówek</button><button type="button" data-fmt="bold" aria-pressed="false"><b>Pogrubienie</b></button><button type="button" data-fmt="list" aria-pressed="false">Lista</button><button type="button" data-fmt="link" aria-pressed="false">Link</button><button type="button" data-fmt="quote" aria-pressed="false">Cytat</button><button type="button" data-fmt="image">Zdjęcie</button><input id="post-image" type="file" accept="image/*" hidden></div>
                <div class="ed-inline" id="post-link" hidden><input id="post-link-url" type="url" aria-label="Adres linku" placeholder="https://… albo /news/…"><button class="button primary" id="post-link-ok" type="button">Dodaj link</button><button class="button secondary" id="post-link-off" type="button">Usuń link</button><button class="button secondary" id="post-link-no" type="button">Anuluj</button></div>
                <div id="post-body" class="ed-body post-body" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Treść newsa" data-placeholder="Pisz tutaj albo wklej tekst." spellcheck="true"></div>
                <div class="ed-inline" id="post-img-edit" hidden><label>Co widać na zdjęciu<input id="post-img-alt" maxlength="200"></label><button class="button secondary" id="post-img-off" type="button">Usuń zdjęcie</button></div>
                <div class="ed-assist"><div class="ed-row" id="post-ai-bar"><b>Zaznaczony tekst</b><button type="button" data-ai="fix">Popraw</button><button type="button" data-ai="shorten">Skróć</button><button type="button" data-ai="expand">Rozwiń</button><button type="button" data-ai="tone" aria-expanded="false" aria-controls="post-tones">Zmień ton</button><span id="post-tones" hidden><button type="button" data-ai="neutral">Rzeczowy</button><button type="button" data-ai="casual">Swobodny</button></span></div>
                  <div id="post-ai-result" hidden><div id="post-ai-text" class="post-body"></div><div class="ed-row"><button class="button primary" id="post-ai-use" type="button">Zastąp</button><button class="button secondary" id="post-ai-no" type="button">Odrzuć</button><span class="ed-note" id="post-ai-note" role="status"></span></div></div></div>
              </div>
              <div class="ed-row"><button class="button secondary" id="post-suggest" type="button">Zaproponuj tytuły, opisy i tagi</button><button class="button secondary" id="post-redraft" type="button" hidden>Napisz od nowa z AI</button><span class="ed-dim ed-ai-use"></span></div>
              <div class="ed-ideas" id="post-ideas" hidden></div>
              <section class="ed-box" id="post-x-box"><label class="ed-check"><input id="post-x" type="checkbox"><b>Dodaj też na X</b></label>
                <div id="post-x-form" class="ed-main" hidden><label class="ed-field">Post po angielsku <small id="post-x-count" role="status"></small><textarea id="post-x-text" rows="4" lang="en" spellcheck="true"></textarea></label><p class="ed-dim" id="post-x-link"></p><div class="ed-row"><button class="button secondary" id="post-x-ai" type="button">Napisz z AI</button><a class="button secondary" id="post-x-open" target="_blank" rel="noopener" hidden>Otwórz na X</a><span class="ed-note" id="post-x-note" role="status"></span></div></div></section>
              <details id="post-en" class="ed-box" hidden><summary>Tłumaczenia</summary><label>Język<select id="post-en-lang" class="select"><option value="us">United States</option><option value="de">Deutsch</option><option value="es">Español</option><option value="it">Italiano</option><option value="pt">Português</option></select></label><p class="ed-dim" id="post-en-state"></p><div id="post-en-fields"></div><button class="button secondary" id="post-en-save" type="button">Zapisz poprawkę</button></details>
            </div>
            <aside class="ed-side">
              <section class="ed-box"><h2>Opis</h2><label class="ed-field">Kategoria<select id="post-topic" class="select"><option value="">Wybierz</option><option value="injury">Zawodnicy</option><option value="transfer">Transfery</option><option value="coach">Trenerzy</option></select></label><label class="ed-check"><input id="post-unconfirmed" type="checkbox"><span>Niepotwierdzone. Przy newsie pojawi się to oznaczenie, odznacz je po potwierdzeniu.</span></label><label class="ed-field">Dyscyplina (nie widać jej na stronie, służy do dopasowania typu)<select id="post-cat" class="select"><option value="">Wybierz</option><option value="football">Piłka nożna</option><option value="tennis">Tenis</option><option value="basketball">Koszykówka</option><option value="hockey">Hokej</option><option value="f1">Formuła 1</option><option value="nfl">NFL</option><option value="esport">E-sport</option></select></label><label class="ed-field">Tagi, po przecinku<input id="post-tags" maxlength="300"></label><label class="ed-field">Mecz<select id="post-event" class="select"></select></label>
                <div class="ed-field">Źródło, widoczne przy newsie<ul id="post-sources" class="ed-sources"></ul><div id="post-src-form"><input id="post-src-name" maxlength="80" placeholder="Nazwa" aria-label="Nazwa źródła"><input id="post-src-url" type="url" maxlength="500" placeholder="https://…" aria-label="Link do źródła"><button class="button secondary" id="post-src-add" type="button">Dodaj źródło</button></div></div></section>
              <section class="ed-box"><h2>Zdjęcie główne</h2><img id="post-cover-preview" class="post-cover-preview" alt="" hidden><p class="ed-note" id="post-credit" hidden></p><label class="ed-field" id="post-focus-row" hidden>Kadr: wyżej lub niżej<input id="post-focus" type="range" min="0" max="100" step="5"></label><div class="ed-gen"><label class="ed-field">Rodzaj zdjęcia<select class="select" id="post-gen-mode"><option value="auto">Automatycznie</option><option value="photo">Zdjęcie osoby lub klubu</option><option value="ai">Obraz AI</option></select></label><button class="button primary" id="post-gen" type="button">Generuj z AI</button><label class="ed-field">Wskazówka, niewymagana<input id="post-gen-hint" maxlength="200" placeholder="np. nazwisko albo pusta szatnia"></label><label class="ed-check"><input id="post-gen-best" type="checkbox"><span>Wyższa jakość obrazu AI, najwyżej 3 dziennie</span></label><p class="ed-note" id="post-gen-note" role="status"></p><div class="ed-thumbs" id="post-gen-list" role="group" aria-label="Znalezione i wygenerowane zdjęcia" hidden></div></div><div class="ed-gen" id="post-card"><button class="button secondary" id="post-card-go" type="button">Zrób grafikę z szablonu</button><p class="ed-note" id="post-card-note" role="status"></p><div class="ed-card-form" id="post-card-form" hidden><label class="ed-field">Co zmienić? Napisz zwykłym zdaniem<input id="post-card-cmd" maxlength="300" placeholder="np. usuń zdjęcie zawodnika"></label><div class="ed-card-two"><button class="button primary" id="post-card-do" type="button">Zmień z AI</button><button class="button secondary" id="post-card-undo" type="button" disabled>Cofnij</button></div><label class="ed-field" id="post-card-big-row"><span id="post-card-big-l">Duży napis</span><input id="post-card-big" maxlength="80" placeholder="po angielsku, puste = bez napisu"></label><label class="ed-field" id="post-card-foot-row"><span id="post-card-foot-l">Dolny wiersz</span><input id="post-card-foot" maxlength="80" placeholder="po angielsku, puste = bez napisu"></label><label class="ed-field" id="post-card-person-row"><span id="post-card-person-l">Osoba</span><input id="post-card-person" maxlength="80"></label><label class="ed-field" id="post-card-club-row"><span id="post-card-club-l">Klub</span><input id="post-card-club" maxlength="80"></label><label class="ed-field" id="post-card-other-row"><span id="post-card-other-l">Drugi klub</span><input id="post-card-other" maxlength="80"></label><button class="button secondary" id="post-card-find" type="button">Szukaj ponownie dla tych nazw</button><fieldset class="ed-card-show"><legend>Pokaż</legend><label class="ed-check" id="post-card-text-row"><input id="post-card-text" type="checkbox" checked><span>Napisy (wyłącz, żeby zostało samo zdjęcie)</span></label><label class="ed-check" id="post-card-photo-row"><input id="post-card-photo" type="checkbox" checked><span>Zdjęcie osoby</span></label><label class="ed-check" id="post-card-clublogo-row"><input id="post-card-clublogo" type="checkbox" checked><span>Logo klubu</span></label><label class="ed-check" id="post-card-otherlogo-row"><input id="post-card-otherlogo" type="checkbox" checked><span>Logo drugiego klubu</span></label><label class="ed-check" id="post-card-blur-row"><input id="post-card-blur" type="checkbox"><span>Rozmyte tło</span></label></fieldset><button class="button secondary" id="post-card-next" type="button" hidden>Inne zdjęcie tej osoby</button><div class="ed-card-form" id="post-card-crop" hidden><label class="ed-field">Kadr: lewo lub prawo<input id="post-card-x" type="range" min="0" max="100" step="5" value="50"></label><label class="ed-field">Kadr: wyżej lub niżej<input id="post-card-y" type="range" min="0" max="100" step="5" value="15"></label></div><label class="ed-field" id="post-card-kind-row">Rodzaj<select class="select" id="post-card-kind"><option value="return">Powrót do gry</option><option value="injury">Kontuzja</option><option value="transfer">Transfer</option><option value="preview">Zapowiedź meczu</option><option value="free">Dowolny</option></select></label><label class="ed-field" id="post-card-back-row">Tło<select class="select" id="post-card-back"><option value="auto">Według dyscypliny</option><option value="football">Piłka nożna</option><option value="basketball">Koszykówka</option><option value="hockey">Hokej</option><option value="tennis">Tenis</option><option value="nfl">NFL</option><option value="f1">Formuła 1</option><option value="esport">E-sport</option><option value="none">Bez zdjęcia w tle</option></select></label><label class="ed-field" id="post-card-side-row">Zdjęcie osoby<select class="select" id="post-card-side"><option value="right">Po prawej</option><option value="left">Po lewej</option></select></label><label class="ed-field" id="post-card-align-row">Położenie napisów<select class="select" id="post-card-align"><option value="left">Od lewej</option><option value="center">Na środku</option></select></label><label class="ed-field" id="post-card-size-row">Wielkość napisu<select class="select" id="post-card-size"><option value="s">Mniejszy</option><option value="m">Zwykły</option><option value="l">Większy</option></select></label><label class="ed-field" id="post-card-color-row">Kolor napisu<select class="select" id="post-card-color"><option value="auto">Według rodzaju</option><option value="lime">Limonkowy</option><option value="white">Biały</option><option value="red">Czerwony</option></select></label></div></div><label class="ed-field">Albo własne zdjęcie, kadr 1200 × 630<input id="post-cover" type="file" accept="image/*"></label><label class="ed-field">Co widać na zdjęciu<input id="post-alt" maxlength="200" placeholder="Opis dla niewidomych i wyszukiwarek"></label></section>
              <section class="ed-box"><h2>Google</h2><div class="post-serp" id="post-serp" aria-label="Podgląd w Google"></div><label class="ed-field">Tytuł <small id="post-seo-count"></small><input id="post-seo" maxlength="70" placeholder="Puste = tytuł newsa"></label><label class="ed-field">Opis <small id="post-meta-count"></small><textarea id="post-meta" rows="3" maxlength="170"></textarea></label><label class="ed-field">Adres: owltips.app/news/<input id="post-slug" maxlength="80"></label></section>
            </aside>
          </div>
          <dialog id="post-preview" class="ed-preview" aria-label="Podgląd newsa"><div class="ed-row"><b>Podgląd</b><button class="button secondary" type="button" data-size-set="desk" aria-pressed="true">Komputer</button><button class="button secondary" type="button" data-size-set="phone" aria-pressed="false">Telefon</button><button class="button secondary" type="button" data-close="1">Zamknij</button></div><iframe title="Podgląd newsa" sandbox="allow-same-origin"></iframe></dialog>
        </div>
      </section>
      <div class="ed" id="desk-tips"><div class="desk-head"><h1>Typy</h1><a class="button primary" href="/editorial/add-tip" data-admin-view="add-tip">Dodaj typ</a></div>
        <nav class="ed-tabs" aria-label="Typy"><a href="/editorial/pick-proposals" data-admin-view="pick-proposals">Propozycje <span></span></a><a href="/editorial/published-tips" data-admin-view="published-tips">Lista typów</a></nav></div>
      <section class="view ed" id="view-pick-proposals" aria-label="Propozycje typów">
        <div class="ed-filters"><select id="pick-status" class="select" aria-label="Stan propozycji"><option value="pending">Do decyzji</option><option value="approved">Zatwierdzone</option><option value="rejected">Odrzucone</option><option value="expired">Wygasłe</option><option value="all">Wszystkie</option></select><select id="rule-sport" class="select" aria-label="Dyscyplina"><option value="">Wszystkie dyscypliny</option><option value="football">Piłka nożna</option><option value="tennis">Tenis</option><option value="nba">Koszykówka</option><option value="euroleague">Euroliga</option><option value="nhl">Hokej</option><option value="f1">Formuła 1</option><option value="nfl">NFL</option><option value="cs2">E-sport</option></select><select id="rule-verdict" class="select" aria-label="Opinia GPT"><option value="">Wszystkie opinie</option><option value="publish">Poleca</option><option value="check">Do sprawdzenia</option><option value="reject">Odradza</option><option value="none">Bez opinii</option></select><button class="button secondary" id="rule-run" type="button">Policz teraz</button></div>
        <p id="rule-message" class="review-meta ed-msg" role="status"></p>
        <div class="desk-list">
          <div id="pick-box" hidden><h2>Silnik tenisowy</h2><p id="pick-message" class="review-meta" role="status"></p><div id="pick-list" class="stack-list"></div></div>
          <h2>Reguły spadków i modele <span id="rule-count"></span></h2>
          <p id="rule-editor" class="review-meta" hidden></p>
          <div id="rule-list" class="rule-list"><div class="empty-state">Ładowanie…</div></div><button class="button secondary ed-more" id="rule-more" type="button" hidden></button>
          <details class="ed-box"><summary>Silniki predykcji i zasady propozycji</summary>
            <p class="review-meta">Nic nie publikuje się samo. Z reguł spadków (spadek potwierdzony u co najmniej 3 bukmacherów) i z włączonych silników. Propozycja wygasa, gdy warunki przestają być spełnione albo mecz się zaczyna. Zatwierdzony typ z reguły spadków też znika wtedy z listy, typ z modelu zostaje. Po meczu oba trafiają rozliczone do Historii.</p><p class="review-meta">Propozycja z modelu powstaje, gdy model daje co najmniej 5 pp więcej niż kursy bez marży, zakład ma minimum 3 bukmacherów, a kurs jest od 1,50 do 3,50. Najwyżej jedna na mecz. Próba na żywo zapisuje takie zakłady także przy wyłączonych propozycjach.</p>
            <p id="model-message" class="review-meta" role="status"></p><div id="model-list" class="rule-list"><div class="empty-state">Ładowanie…</div></div></details>
        </div>
      </section>
      <section class="view ed" id="view-add-tip">
        <div class="ed-bar"><a class="ed-link main" href="/editorial/pick-proposals" data-admin-view="pick-proposals">← Redakcja</a><h1>Dodaj typ</h1></div>
        <p id="at-message" class="ed-msg" role="status"></p>
        <div class="ed-grid">
          <div class="ed-main">
            <section class="ed-box"><h2>Mecz</h2><div class="at-sports" id="at-sports" role="group" aria-label="Dyscyplina"></div>
              <div id="at-chosen" class="at-chosen" hidden></div>
              <div id="at-find"><label class="ed-field">Szukaj meczu<input id="at-q" type="search" autocomplete="off" placeholder="Zawodnik, drużyna lub turniej"></label><div id="at-matches" class="at-matches" aria-live="polite"></div></div></section>
            <section class="ed-box" id="at-bets-box" hidden><h2>Zakład</h2><p id="at-engine" class="ed-dim"></p><div class="ed-filters" id="at-bf" hidden><input id="at-bq" type="search" autocomplete="off" placeholder="Szukaj zakładu lub zawodnika" aria-label="Szukaj zakładu lub zawodnika"><select id="at-bm" class="select" aria-label="Rodzaj zakładu"></select></div><div id="at-bets"></div></section>
            <section class="ed-box" id="at-text-box" hidden><div class="ed-row"><h2>Analiza</h2><button class="button secondary" id="at-ai" type="button">Napisz szkic z AI</button><span class="ed-dim ed-ai-use"></span></div><p id="at-ai-note" class="ed-note" role="status"></p><textarea id="at-text" rows="8" maxlength="4000" aria-label="Treść analizy" placeholder="Co przemawia za typem i jakie jest ryzyko"></textarea></section>
          </div>
          <aside class="ed-side" id="at-side" hidden><h2>Tak zobaczy to użytkownik</h2><div id="at-cards"></div><section class="ed-box"><h2>Przed publikacją</h2><ul id="at-checks" class="at-checks"></ul></section><button class="button primary" id="at-publish" type="button">Opublikuj typ</button><button class="button secondary" id="at-draft" type="button">Zapisz jako szkic</button><p class="ed-dim">Typ zobaczą użytkownicy Premium. Kurs zapisze się w tej chwili i już się nie zmieni.</p></aside>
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
      <section class="view ed" id="view-published-tips" aria-label="Lista typów">
        <p id="tl-message" class="ed-msg" role="status"></p>
        <div class="ed-tabs" id="tl-tabs" role="group" aria-label="Stan typów"><button type="button" data-tab="all" aria-pressed="true">Wszystkie <span></span></button><button type="button" data-tab="draft">Szkice <span></span></button><button type="button" data-tab="published">Opublikowane <span></span></button><button type="button" data-tab="settled">Rozliczone <span></span></button><button type="button" data-tab="withdrawn">Wycofane <span></span></button></div>
        <div class="ed-filters"><input id="tl-q" type="search" placeholder="Szukaj po meczu, zakładzie lub lidze" aria-label="Szukaj typów"><select id="tl-sport" class="select" aria-label="Dyscyplina"><option value="">Wszystkie dyscypliny</option><option value="football">Piłka nożna</option><option value="tennis">Tenis</option><option value="nba">Koszykówka</option><option value="euroleague">Euroliga</option><option value="nhl">Hokej</option><option value="f1">Formuła 1</option><option value="nfl">NFL</option><option value="cs2">E-sport</option></select><button id="tl-refresh" class="button secondary" type="button">Odśwież</button></div>
        <div class="desk-list">
        <form class="ed-box tl-comm" id="tl-comm"><b>Kiedy zakład trafia do typów społeczności</b><label class="ed-field">Minimum głosów<input id="tl-min" type="number" min="1" max="1000" step="1" inputmode="numeric" required></label><label class="ed-field">Udział na TAK albo na NIE (%)<input id="tl-share" type="number" min="51" max="100" step="1" inputmode="numeric" required></label><button class="button secondary" type="submit">Zapisz progi</button><span id="tl-cs" class="ed-dim"></span></form>
        <div id="tl-list" aria-live="polite"></div></div>
      </section>
    </div>
    <div id="global-message" class="toast" role="status" hidden></div>
  </main>
</div>`;
