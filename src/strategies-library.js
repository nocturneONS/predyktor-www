/* Owltips — biblioteka poradników edukacyjnych. Treść opracowana na podstawie dokumentu Owltips. */
window.OWLTIPS_STRATEGIES = {
  disclaimer: "Materiał ma charakter wyłącznie edukacyjny. Przykłady liczbowe nie są prognozą wyników ani obietnicą zysku. Żaden system progresji, kalkulator ani model nie usuwa losowości wydarzeń sportowych. Zakłady są przeznaczone wyłącznie dla osób pełnoletnich. Nie finansuj ich kredytem, pożyczką ani pieniędzmi potrzebnymi na bieżące wydatki. W praktyce uwzględniaj zasady rynku, podatek, prowizję, limity, anulowania oraz reguły dotyczące kreczów i przerw w grze.",
  items: [
    {
      id:"arbitrage-betting", number:"01", title:"Arbitraż bukmacherski",
      summary:"Jak obliczyć podział stawek, gdy różni bukmacherzy oferują odmienne kursy na ten sam rynek.",
      sources:"[1], [2]",
      intro:"Arbitraż (surebet) występuje, gdy różne kursy pozwalają pokryć wszystkie możliwe wyniki za łączną stawkę niższą od jednakowej wypłaty. Wynik opiera się na zestawieniu cen, a nie na wskazaniu zwycięzcy.",
      sections:[
        {title:"Warunek matematyczny",paragraphs:["Dla rynku z kompletnym zestawem rozłącznych wyników zsumuj odwrotności kursów. Wynik poniżej 1 wskazuje potencjalny arbitraż."],formula:"Q = 1/O₁ + 1/O₂ + … + 1/Oₙ",note:"Warunek: Q < 1. O oznacza kurs dziesiętny dla danego wyniku."},
        {title:"Podział stawek",paragraphs:["Aby wyrównać wypłatę, podziel łączną stawkę S proporcjonalnie do odwrotności kursów."],formula:"Stawkaᵢ = S × (1/Oᵢ) ÷ Q",note:"Każdy poprawnie rozliczony wynik daje w przybliżeniu tę samą wypłatę S ÷ Q."},
        {title:"Przykład: mecz tenisowy",paragraphs:["Jeden operator oferuje 2.10 na zawodnika A, drugi 2.10 na zawodnika B. Suma odwrotności kursów to 95,24%. Przy puli 1000 zł stawiasz po 500 zł na każdą stronę.","Wypłata 1050 zł oznacza 50 zł nadwyżki ponad łączną stawkę, czyli 5% przed kosztami i korektami rozliczenia."],table:{headers:["Wynik","Kurs","Stawka","Wypłata brutto"],rows:[["Zawodnik A","2.10","500 zł","1050 zł"],["Zawodnik B","2.10","500 zł","1050 zł"]]}},
        {title:"Co może zepsuć pozornie pewny układ?",bullets:["Kurs może zmienić się przed przyjęciem drugiego zakładu, przez co pierwotny bilans przestaje obowiązywać.","Wszystkie zakłady muszą mieć zgodne zasady rozliczenia. Różnice przy kreczu, walkowerze, dogrywce lub anulowaniu mogą pozostawić wynik bez pełnego pokrycia.","Operator może ograniczyć lub odrzucić stawkę. Podatek, prowizja, przewalutowanie i limity wypłat mogą pochłonąć marżę. Dlatego Q poniżej 1 to sygnał do kontroli, a nie automatyczna gwarancja zysku: sprawdź pełne pokrycie rynku, regulaminy i akceptację wszystkich stawek."]}
      ],
      steps:["Znajdź ten sam rynek u kilku bukmacherów i wypisz najwyższy kurs na każdy możliwy wynik.","Policz sumę odwrotności kursów i sprawdź, czy wychodzi mniej niż 1.","Porównaj regulaminy: zasady kreczu, dogrywki i anulowania muszą być takie same.","Podziel stawkę, sprawdź kursy jeszcze raz i dopiero wtedy postaw wszystkie zakłady."],
      pros:["Wynik nie zależy od tego, kto wygra, jeśli pokryte są wszystkie rozstrzygnięcia.","Nie trzeba oceniać szans, wystarczy porównać kursy."],
      cons:["Okazje są rzadkie, małe i szybko znikają.","Bukmacher może ograniczyć stawki, a podatek często pochłania cały zysk."],
      takeaway:"Arbitraż wymaga pełnego pokrycia wszystkich możliwych rozstrzygnięć. Sam matematyczny warunek Q < 1 nie eliminuje ryzyka zmiany kursu, różnic regulaminowych, limitów ani kosztów."
    },
    {
      id:"martingale", number:"02", title:"Martingale",
      summary:"System progresji polegający na zwiększaniu stawki po przegranej, najczęściej przez jej podwojenie.",
      sources:"[3], [4]",
      intro:"Martingale to jeden z najbardziej rozpoznawalnych schematów stawkowania. Jego logika jest intuicyjna: po przegranym zakładzie kolejna stawka ma być na tyle duża, aby ewentualna wygrana pokryła wcześniejsze straty i pozostawiła niewielki zysk. Po wygranej cykl zaczyna się od nowa.",
      sections:[
        {title:"Jak wygląda klasyczna progresja?",paragraphs:["Przy stawce początkowej 10 zł i kursie 2.00 każda kolejna porażka podwaja następną stawkę. Wygrana na piątym zakładzie przykładowej serii odzyskuje wcześniejsze straty i zostawia 10 zł zysku w całym cyklu."],table:{headers:["Kolejny zakład","Stawka","Wynik przykładowy","Łączny wynik po zakładzie"],rows:[["1","10 zł","Przegrana","-10 zł"],["2","20 zł","Przegrana","-30 zł"],["3","40 zł","Przegrana","-70 zł"],["4","80 zł","Przegrana","-150 zł"],["5","160 zł","Wygrana @ 2.00","+10 zł"]]},note:"Przy kursie 2.00 wygrana na piątym zakładzie daje 160 zł zysku netto z tego zakładu. Po odjęciu 150 zł wcześniejszych strat zostaje 10 zł zysku w całym cyklu."},
        {title:"Dlaczego podwojenie nie zawsze wystarcza?",paragraphs:["Klasyczny wariant działa najprościej przy kursie 2.00. Przy innych kursach stawkę trzeba obliczyć, a nie mechanicznie podwajać. Jeżeli łączna dotychczasowa strata wynosi L, docelowy zysk cyklu to G, a kurs dziesiętny kolejnego zakładu to O, minimalna stawka wynosi:"],formula:"Nowa stawka = (L + G) ÷ (O − 1)",note:"Wzór zakłada pojedynczy zakład i brak dodatkowych kosztów. Przykładowo, po stracie 70 zł, przy kursie 1.80 i celu 10 zł, potrzebna stawka wynosi 100 zł. Samo podwojenie ostatniej stawki nie musi więc odrobić strat."},
        {title:"Największe ograniczenie: skala ryzyka",paragraphs:["Stawka rośnie wykładniczo. Przy podstawie 10 zł kolejne poziomy to 10, 20, 40, 80, 160, 320 i 640 zł. Kilka nieudanych zakładów z rzędu może pochłonąć wielokrotność pierwotnej stawki. Do tego dochodzą limity bukmacherskie i fakt, że kolejny mecz nie ma obowiązku zakończyć się po myśli gracza."]}
      ],
      steps:["Ustal budżet całego cyklu i najwyższą stawkę, po której kończysz.","Wybierz małą stawkę początkową i policz, ile porażek z rzędu wytrzyma budżet.","Po przegranej oblicz nową stawkę ze wzoru, po wygranej wróć do początkowej."],
      pros:["Prosta zasada, którą łatwo zrozumieć.","Krótkie serie porażek kończą się małym zyskiem, jeśli starczy budżetu i limitu."],
      cons:["Jedna dłuższa seria porażek może zabrać cały budżet.","Nie poprawia szans ani kursu, więc marża bukmachera działa tak samo."],
      takeaway:"Martingale nie zwiększa prawdopodobieństwa trafienia ani wartości oczekiwanej zakładu. Zamienia częste, niewielkie dodatnie wyniki sesji na rzadsze, ale potencjalnie bardzo duże straty. Wysoka skuteczność krótkich serii nie jest dowodem przewagi."
    },
    {
      id:"masaniello", number:"03", title:"System Masaniello",
      summary:"Planowanie serii zakładów na podstawie budżetu, liczby typów i założonej liczby trafień.",
      sources:"[5]",
      intro:"Masaniello to metoda planowania stawek w zamkniętej serii zakładów. Przed rozpoczęciem cyklu określa się budżet, liczbę typów, oczekiwaną liczbę wygranych oraz orientacyjny poziom kursów. Na tej podstawie wyliczany jest plan kolejnych stawek, który ma doprowadzić do założonego wyniku przy spełnieniu przyjętych warunków.",
      sections:[
        {title:"Jakie parametry trzeba ustalić?",bullets:["Budżet cyklu – kwota przeznaczona wyłącznie na tę serię, której nie należy uzupełniać w trakcie.","Liczba zakładów – ile pojedynczych, niezależnych typów ma wejść do cyklu.","Zakładana liczba trafień – ile wygranych jest potrzebnych do osiągnięcia celu.","Średni kurs – przybliżona cena zakładów, które będą rozliczane w cyklu.","Cel finansowy – wynik, do którego plan ma dążyć przy przyjętej skuteczności."]},
        {title:"Przykład planowania serii",paragraphs:["Rozważmy budżet 600 zł, serię 8 pojedynczych zakładów, założenie 5 trafień i średni kurs 1.85. Te dane są wejściem do konkretnej wersji kalkulatora Masaniello. Narzędzie wyznacza stawki, a po każdym rozliczeniu przelicza pozostałą część cyklu na podstawie aktualnego salda i liczby wymaganych jeszcze trafień."],note:"Ważne: Masaniello ma różne implementacje. Nie istnieje jeden powszechny standard wszystkich kalkulatorów Masaniello. Poszczególne wersje mogą inaczej definiować cel, rezerwę kapitału i sposób przeliczania pozostałych stawek. Nie należy mieszać reguł z różnych kalkulatorów ani zmieniać parametrów w połowie cyklu."},
        {title:"Dyscyplina wykonania",paragraphs:["W klasycznym podejściu zakłady powinny być pojedyncze i rozliczane kolejno. Następny typ stawia się po poznaniu wyniku poprzedniego, ponieważ aktualny plan zależy od stanu serii. Łączenie kilku typów w kupon akumulowany zmienia strukturę prawdopodobieństwa i może nie pasować do obliczeń.","Warto testować wybraną wersję najpierw na danych historycznych lub w arkuszu symulacyjnym. Należy sprawdzić, jak zachowuje się po różnych sekwencjach trafień i porażek, a nie tylko po scenariuszu zgodnym z założeniami."]}
      ],
      steps:["Wybierz jeden kalkulator Masaniello i nie zmieniaj go w trakcie serii.","Wpisz budżet, liczbę zakładów, oczekiwane trafienia i średni kurs.","Stawiaj zakłady po kolei i po każdym wyniku przelicz następną stawkę.","Zakończ, gdy osiągniesz założoną liczbę trafień albo nie da się jej już osiągnąć."],
      pros:["Od początku wiadomo, ile najwyżej można stracić w serii.","Dopuszcza kilka przegranych, jeśli zgadza się łączna liczba trafień."],
      cons:["Zawyżona liczba trafień kończy się utratą całego budżetu serii.","Bez kalkulatora trudno to policzyć, a wersje różnią się zasadami."],
      takeaway:"Masaniello porządkuje rozkład stawek w serii, ale nie sprawia, że typy stają się bardziej prawdopodobne. Wynik zależy od jakości selekcji i od tego, czy założona skuteczność oraz średnie kursy są realistyczne."
    },
    {
      id:"kelly-criterion", number:"04", title:"Kryterium Kelly’ego",
      summary:"Model matematyczny, który wyznacza część kapitału przeznaczaną na zakład przy oszacowanej przewadze.",
      sources:"[6], [7]",
      intro:"Kryterium Kelly’ego odpowiada na pytanie nie tylko „czy zakład ma dodatnią wartość oczekiwaną?”, ale także „jaką część dostępnego kapitału przeznaczyć na taki zakład?”. Jego celem jest maksymalizowanie długoterminowego tempa wzrostu kapitału przy założeniu, że prawdopodobieństwo i kurs są poprawnie oszacowane.",
      sections:[
        {title:"Wzór dla zakładu dwuwynikowego",paragraphs:["Dla uproszczonego zakładu dwuwynikowego udział kapitału wskazany przez pełny Kelly można obliczyć następująco:"],formula:"f = (p × O − 1) ÷ (O − 1)",note:"f – część bankrolla; p – własne prawdopodobieństwo wygranej; O – kurs dziesiętny. Jeżeli wynik f jest równy zero lub ujemny, model nie wskazuje dodatniej przewagi i zgodnie z tą metodą stawka wynosi zero. Wzór jest uproszczoną wersją dla pojedynczego zakładu, bez równoczesnych pozycji i dodatkowych kosztów."},
        {title:"Przykład liczbowy",paragraphs:["Załóżmy, że kurs wynosi 2.10, a własny model ocenia szansę wygranej na 55%. Przy tych założeniach pełny Kelly wskazuje około 14,1% bieżącego kapitału. Dla bankrolla 1000 zł byłoby to około 141 zł. Połowa Kelly’ego oznaczałaby około 70 zł, a ćwierć Kelly’ego około 35 zł."],table:{headers:["Wariant","Udział kapitału","Przykład dla 1000 zł"],rows:[["Pełny Kelly","14,1%","141 zł"],["Half Kelly","7,05%","70 zł"],["Quarter Kelly","3,53%","35 zł"]]}},
        {title:"Dlaczego stosuje się ułamkowy Kelly?",paragraphs:["Pełny Kelly jest wrażliwy na błąd w prawdopodobieństwie. Jeśli model zawyża szansę wygranej, obliczona stawka może być zdecydowanie zbyt wysoka. Ułamkowe warianty ograniczają zmienność i wielkość obsunięć kosztem wolniejszego wzrostu w przypadku, gdy przewaga rzeczywiście istnieje."]}
      ],
      steps:["Oszacuj własną szansę wygranej, zanim spojrzysz na kurs.","Podstaw szansę i kurs do wzoru albo wpisz je w kalkulator.","Jeśli wynik jest ujemny lub równy zero, nie stawiaj.","Postaw połowę albo ćwierć wyliczonej kwoty, bo ocena szansy bywa błędna."],
      pros:["Stawka rośnie z przewagą i maleje razem z budżetem.","Jasno mówi, kiedy nie stawiać."],
      cons:["Zawyżona ocena szansy daje zbyt wysoką stawkę.","Pełna stawka powoduje duże wahania budżetu."],
      takeaway:"Kelly nie tworzy przewagi – wykorzystuje przewagę, którą trzeba wcześniej wiarygodnie oszacować. Najtrudniejszą częścią nie jest obliczenie wzoru, lecz sprawdzenie, czy prawdopodobieństwo wejściowe jest dobrze skalibrowane."
    },
    {
      id:"value-betting", number:"05", title:"Value Betting",
      summary:"Poszukiwanie zakładów, w których własna ocena prawdopodobieństwa jest wyższa niż prawdopodobieństwo wynikające z kursu.",
      sources:"[8], [9]",
      intro:"Value Betting nie oznacza wybierania najbardziej prawdopodobnego wyniku ani szukania wysokich kursów. Chodzi o znalezienie ceny, która jest korzystniejsza niż wynikałoby to z realnej szansy zdarzenia. Zakład może przegrać i nadal być dobrą decyzją w momencie zawierania, jeśli jego wartość oczekiwana była dodatnia.",
      sections:[
        {title:"Jak obliczyć próg opłacalności?",paragraphs:["Dla kursu dziesiętnego O próg prawdopodobieństwa potrzebny do wyjścia na zero w prostym zakładzie wynosi 1/O. Własne oszacowanie p powinno być wyższe od tego progu, aby zakład miał dodatnią wartość oczekiwaną przed uwzględnieniem innych kosztów."],formula:"EV na 1 jednostkę = p × O − 1",note:"EV dodatnie oznacza dodatnią wartość oczekiwaną przy poprawnym oszacowaniu p."},
        {title:"Przykład: kurs 1.90",paragraphs:["Kurs 1.90 odpowiada surowemu progowi około 52,63%. Jeżeli własna, rzetelnie skalibrowana ocena wynosi 56%, wartość oczekiwana jednostkowej stawki to 0,56 × 1,90 − 1 = 0,064, czyli 6,4% stawki. To średnia matematyczna w długiej serii podobnych zakładów, a nie przewidywany zysk z pojedynczego meczu."]},
        {title:"Marża rynku i porównanie kursów",paragraphs:["W rynkach z kilkoma wynikami suma odwrotności kursów zwykle przekracza 100%. To marża bukmachera. Dlatego nie należy bezrefleksyjnie porównywać własnego prawdopodobieństwa z surową wartością 1/O i zapominać o pozostałych wynikach. Pomocne jest oszacowanie prawdopodobieństw po odjęciu marży, a także porównywanie cen u różnych operatorów.","Dobry proces value betting wymaga rejestrowania prognoz przed meczem, oceny kalibracji modelu, sprawdzania kursu zamknięcia oraz analizy wyników na dużej próbie. Pojedynczy trafiony zakład nie potwierdza przewagi, a seria porażek sama w sobie nie obala dobrze zbudowanego modelu."]}
      ],
      steps:["Oceń szansę wyniku na podstawie danych, a nie sympatii.","Pomnóż ją przez kurs i odejmij 1. Wynik powyżej zera oznacza wartość.","Porównaj kursy u kilku bukmacherów i wybierz najwyższy.","Zapisuj każdy zakład razem ze swoją oceną i sprawdzaj ją na wielu meczach."],
      pros:["Opiera się na cenie zakładu, a nie na przeczuciu.","Własne oceny można sprawdzić i poprawiać."],
      cons:["Jeśli ocena szansy jest zła, wartość jest tylko pozorna.","Długie serie porażek zdarzają się nawet przy dobrych ocenach."],
      takeaway:"Value to relacja między prawdopodobieństwem a ceną, nie etykieta przypisana do konkretnego typu. Bez wiarygodnego modelu prawdopodobieństwa „value” pozostaje jedynie przypuszczeniem."
    },
    {
      id:"bankroll-management", number:"06", title:"Zarządzanie bankrollem",
      summary:"Zasady oddzielania budżetu gry, kontrolowania stawek i ograniczania ryzyka serii strat.",
      sources:"[10], [11]",
      intro:"Bankroll to z góry wydzielona kwota przeznaczona na zakłady. Zarządzanie nim polega na takim planowaniu stawek, aby pojedynczy nietrafiony typ lub krótka seria porażek nie kończyły całej aktywności. Nie jest to sposób na uzyskanie przewagi nad kursem, lecz system kontroli ekspozycji.",
      sections:[
        {title:"Podstawowe zasady",bullets:["Oddziel bankroll od pieniędzy na rachunki, czynsz, oszczędności i inne zobowiązania. Nie uzupełniaj go po przegranej.","Ustal maksymalny budżet i limit straty na sesję lub dzień jeszcze przed rozpoczęciem gry.","Zdefiniuj jednostkę (unit), np. 1% przykładowego bankrolla. Dzięki temu łatwiej porównywać stawki i wyniki między okresami.","Nie zwiększaj stawki po to, aby „odrobić” wcześniejszą stratę. Wynik poprzedniego zakładu nie poprawia szans kolejnego.","Prowadź rejestr: data, rynek, kurs, stawka, wynik, źródło prognozy i ewentualna zmiana kursu.","Obserwuj nie tylko zysk, ale też obrót, yield, ROI, maksymalne obsunięcie kapitału i jakość prognoz."]},
        {title:"Przykład jednostki",paragraphs:["Jeżeli przykładowy bankroll wynosi 1000 zł, a przyjęta jednostka to 1%, jedna jednostka ma wartość 10 zł. Zakład o wielkości 2 units oznacza 20 zł. Przy modelu procentowym stawka jest przeliczana po zmianie salda; przy stawce stałej pozostaje taka sama, dopóki gracz nie zmieni planu."],table:{headers:["Miara","Co pokazuje?"],rows:[["Unit","Standardową jednostkę stawki, ułatwiającą porównania."],["ROI / yield","Relację wyniku netto do całkowitej postawionej kwoty."],["Drawdown","Spadek kapitału od wcześniejszego szczytu do późniejszego minimum."],["CLV","Czy kurs uzyskany przy zawarciu zakładu był lepszy od kursu zamknięcia."]]}}
      ],
      pros:["Jedna przegrana nie kończy gry.","Łatwiej ocenić wyniki, bo stawki są porównywalne."],
      cons:["Nie zamienia słabych typów w dobre.","Wymaga trzymania się planu także po przegranej."],
      takeaway:"Dobry bankroll management nie gwarantuje zysku, ale pomaga przetrwać zmienność bez chaotycznego zwiększania ryzyka. Jeżeli utrata wydzielonej kwoty byłaby problemem, nie powinna ona być przeznaczana na zakłady."
    },
    {
      id:"dutching", number:"07", title:"Dutching",
      summary:"Rozłożenie jednej puli na kilka wybranych wyników tak, aby każdy z nich dawał podobną wypłatę.",
      sources:"[12]",
      intro:"Dutching polega na postawieniu kilku zakładów na różne selekcje w ramach tego samego rynku. Zamiast obstawiać każdą selekcję tą samą kwotą, stawki są dobierane proporcjonalnie do kursów. Celem jest wyrównanie wypłaty brutto, jeśli wygra dowolna z wybranych opcji.",
      sections:[
        {title:"Wzór na podział stawki",paragraphs:["Stawkę całkowitą rozdziela się między wybrane selekcje odwrotnie proporcjonalnie do ich kursów."],formula:"Stawkaᵢ = S × (1/Oᵢ) ÷ Σ(1/O)",note:"S – całkowity budżet; Oᵢ – kurs wybranej selekcji."},
        {title:"Przykład: trzy wybrane wyniki",paragraphs:["Na rynku zwycięzcy turnieju wybierasz trzy osoby z kursami 2.50, 3.50 i 4.50. Cała pula wynosi 120 zł. Kalkulator Dutching rozdzieli ją mniej więcej tak:"],table:{headers:["Selekcja","Kurs","Stawka","Wypłata brutto"],rows:[["A","2.50","52,87 zł","132,18 zł"],["B","3.50","37,76 zł","132,16 zł"],["C","4.50","29,37 zł","132,17 zł"],["Razem","—","120,00 zł","około 132,17 zł"]]},note:"Jeżeli wygra jedna z trzech wskazanych osób, wypłata będzie zbliżona niezależnie od tego, która z nich okaże się najlepsza. Jeśli wygra ktoś spoza listy, wszystkie trzy zakłady mogą przegrać."},
        {title:"Dutching a arbitraż",paragraphs:["Dutching nie jest automatycznie surebetem. Wyrównanie wypłat między wybranymi selekcjami nie pokrywa wyników, których nie obstawiono. Dopiero gdy zestaw obejmuje wszystkie możliwe rozstrzygnięcia, a suma odwrotności kursów jest mniejsza od 1, układ może spełniać warunek arbitrażu."]}
      ],
      steps:["Wybierz rynek i wyniki, które chcesz objąć.","Zsumuj odwrotności ich kursów. Wynik poniżej 1 daje zysk, gdy trafisz jeden z nich.","Podziel pulę według wzoru i postaw wszystkie zakłady jednocześnie."],
      pros:["Wystarczy, że trafi jeden z wybranych wyników.","Wypłata jest podobna bez względu na to, który z nich trafi."],
      cons:["Wynik spoza wybranej listy oznacza utratę całej puli.","Każdy dodany wynik zmniejsza zysk."],
      takeaway:"Dutching pomaga rozłożyć budżet na kilka scenariuszy, ale nie zwiększa prawdopodobieństwa, że któryś z nich nastąpi. Najpierw sprawdź, czy pokrywasz cały rynek, czy tylko wybrane wyniki."
    },
    {
      id:"dalembert-system", number:"08", title:"System D’Alemberta",
      summary:"Łagodniejsza progresja: po przegranej stawka rośnie o jedną jednostkę, a po wygranej maleje o jedną.",
      sources:"[13]",
      intro:"D’Alembert to progresywny system stawkowania, który w odróżnieniu od Martingale nie podwaja kwoty po każdej porażce. Zmiany są liniowe: przegrana przesuwa stawkę o jedną jednostkę w górę, a wygrana o jedną jednostkę w dół. Zwykle opisuje się go dla rynków o kursach zbliżonych do 2.00.",
      sections:[
        {title:"Reguła działania",bullets:["Ustal wartość jednej jednostki i rozpocznij od jednej jednostki stawki.","Po przegranej zwiększ następną stawkę o jedną jednostkę.","Po wygranej zmniejsz następną stawkę o jedną jednostkę, ale nie schodź poniżej minimum przyjętego w planie.","Przed startem określ limit maksymalnej stawki oraz maksymalną stratę całej sesji."]},
        {title:"Przykład przy jednostce 5 zł",table:{headers:["Zdarzenie","Postawiona stawka","Następna stawka"],rows:[["Start","5 zł","—"],["Przegrana","5 zł","10 zł"],["Przegrana","10 zł","15 zł"],["Wygrana","15 zł","10 zł"],["Wygrana","10 zł","5 zł"]]},note:"To tylko przykładowy wariant reguły. Różne opisy systemu inaczej traktują remis, osiągnięcie celu sesji i minimalną stawkę. Warto przyjąć jedną wersję i nie zmieniać jej w trakcie."}
      ],
      pros:["Stawki rosną wolniej niż w Martingale.","Łatwo policzyć następną stawkę w pamięci."],
      cons:["Po serii porażek stawiasz coraz więcej, choć szansa się nie zmieniła.","Nie usuwa marży bukmachera, więc nie zmienia wyniku w długim okresie."],
      takeaway:"D’Alembert porządkuje zmianę stawek, ale nie poprawia jakości selekcji. Ostateczny wynik nadal zależy od prawdopodobieństw, kursów i kosztów."
    },
    {
      id:"fibonacci-system", number:"09", title:"System Fibonacciego",
      summary:"Progresja oparta na ciągu, w którym każda kolejna liczba jest sumą dwóch poprzednich.",
      sources:"[14], [15]",
      intro:"System Fibonacciego wykorzystuje sekwencję 1, 1, 2, 3, 5, 8, 13, 21 i kolejnych wartości. Stawka jest mnożona przez ustaloną jednostkę, a po rozstrzygnięciu zakładu przesuwa się po ciągu. W popularnym wariancie po przegranej przechodzi się o jedno miejsce do przodu, a po wygranej cofa o dwa miejsca.",
      sections:[
        {title:"Przykładowa sekwencja stawek",table:{headers:["Pozycja ciągu","Wartość","Stawka przy jednostce 5 zł"],rows:[["1","1","5 zł"],["2","1","5 zł"],["3","2","10 zł"],["4","3","15 zł"],["5","5","25 zł"],["6","8","40 zł"],["7","13","65 zł"]]}},
        {title:"Jak przesuwać się po ciągu?",bullets:["Po przegranej przejdź o jedną pozycję w prawo, co zwiększa następną stawkę.","Po wygranej cofnij się o dwie pozycje, co zwykle obniża kolejną stawkę.","Jeżeli jesteś na początku ciągu, przyjmij z góry regułę, która zapobiega zejściu poniżej pierwszej pozycji.","Istnieją odmiany różniące się pozycją startową, liczbą kroków cofania po wygranej i warunkiem zakończenia sesji. Przy porównywaniu wyników trzeba sprawdzić, jaką dokładnie wersję opisuje kalkulator lub autor systemu."]},
        {title:"Co daje, a czego nie daje Fibonacci?",paragraphs:["Wzrost stawek jest wolniejszy niż w klasycznym Martingale, ale przy długiej serii porażek kwoty również stają się wysokie. Sekwencja nie przewiduje wyniku następnego meczu i nie zmienia przewagi bukmachera. Nawet kilka wygranych nie musi natychmiast odrobić wcześniejszych strat."]}
      ],
      pros:["Kolejne stawki wynikają wprost z ciągu, bez dodatkowych obliczeń.","Wzrost stawek jest wolniejszy niż przy podwajaniu."],
      cons:["Przy dłuższej serii porażek stawki i tak stają się wysokie.","Jedna wygrana zwykle nie odrabia wcześniejszych strat."],
      takeaway:"Ciąg Fibonacciego jest regułą zmiany stawki, a nie modelem prawdopodobieństwa. Nie należy mylić matematycznej regularności sekwencji z przewidywalnością wyników sportowych."
    },
    {
      id:"hedging", number:"10", title:"Hedging",
      summary:"Zabezpieczenie istniejącego zakładu przez postawienie kolejnej stawki na przeciwny wynik.",
      sources:"[2], [16]",
      intro:"Hedging oznacza otwarcie dodatkowej pozycji, która ogranicza wpływ niekorzystnego rozstrzygnięcia pierwotnego zakładu. Może służyć do zablokowania zysku, zmniejszenia potencjalnej straty albo ograniczenia zmienności. W sporcie najczęściej oznacza postawienie przeciwnego wyniku po zmianie kursów lub sytuacji na boisku.",
      sections:[
        {title:"Przykład zabezpieczenia dwóch wyników",paragraphs:["Załóżmy, że pierwotnie postawiono 100 zł na zwycięstwo zawodnika A po kursie 2.50. Później można postawić na zawodnika B po kursie 1.80. Aby wyrównać wynik netto w obu scenariuszach, stawka zabezpieczająca wynosi:"],formula:"H = S × O₁ ÷ O₂",note:"S – pierwotna stawka; O₁ – kurs pierwszego zakładu; O₂ – kurs na przeciwny wynik. W tym przykładzie H = 100 × 2.50 ÷ 1.80, czyli około 138,89 zł. Przy założeniu dwóch wyników, identycznych zasad rozliczenia i braku dodatkowych opłat, wynik netto wyniesie około 11,11 zł niezależnie od zwycięzcy."}, 
        {title:"Wynik w obu scenariuszach",table:{headers:["Scenariusz","Pierwszy zakład","Hedge","Wynik łączny"],rows:[["Wygrywa A","+150 zł","−138,89 zł","+11,11 zł"],["Wygrywa B","−100 zł","+111,11 zł","+11,11 zł"]]}},
        {title:"Kiedy hedge ma sens?",paragraphs:["Zabezpieczenie może być racjonalne, gdy zmieniła się ocena ryzyka, pierwotny zakład stał się zbyt dużą częścią kapitału albo pojawiła się możliwość ograniczenia straty na akceptowalnym poziomie. Nie musi oznaczać całkowitego wyrównania wyników: częściowy hedge może jedynie zmniejszyć skrajne scenariusze.","Trzeba uwzględnić prowizję giełdy, podatek, różnice kursowe, limity, możliwość nieprzyjęcia zakładu oraz specyficzne zasady rozliczania. Cash-out oferowany przez bukmachera nie musi być równoważny samodzielnemu zabezpieczeniu po kursie rynkowym."]}
      ],
      steps:["Sprawdź, ile możesz zyskać i stracić na pierwszym zakładzie.","Znajdź aktualny kurs na przeciwny wynik i policz stawkę ze wzoru.","Porównaj wynik z ofertą cash-out i zdecyduj, czy zabezpieczasz całość, czy część."],
      pros:["Pozwala zamknąć zysk albo zmniejszyć stratę przed końcem meczu.","Sam decydujesz, jaką część zabezpieczasz."],
      cons:["Płacisz marżę drugi raz, więc oddajesz część możliwej wygranej.","Kurs na przeciwny wynik może zniknąć lub spaść, zanim zdążysz postawić."],
      takeaway:"Hedging jest narzędziem zarządzania otwartą pozycją. Nie zawsze zwiększa oczekiwany zysk — często wymienia część potencjalnej wygranej na mniejszą zmienność lub ograniczenie straty."
    },
    {
      id:"oscars-grind", number:"11", title:"Oscar’s Grind",
      summary:"Progresja, która zwiększa stawkę po wygranej, a po przegranej zwykle utrzymuje ją na tym samym poziomie.",
      sources:"[17]",
      intro:"Oscar’s Grind to system stawkowania kojarzony z zakładami o wypłacie zbliżonej do 1:1. W odróżnieniu od Martingale nie podnosi stawki po każdej porażce. Zwiększenie następuje po wygranej, a podstawowym założeniem jest osiągnięcie niewielkiego, wcześniej określonego celu sesji.",
      sections:[
        {title:"Podstawowe reguły",bullets:["Ustal budżet sesji, wielkość jednostki oraz docelowy zysk, np. jedną jednostkę.","Rozpocznij od stawki równej jednej jednostce.","Po przegranej lub remisie powtórz tę samą stawkę.","Po wygranej zwiększ następną stawkę o jedną jednostkę.","Zakończ sesję, gdy osiągniesz założony cel; jeżeli kolejna wygrana przekroczyłaby cel, w niektórych wersjach zmniejsza się stawkę do kwoty potrzebnej do jego osiągnięcia."]},
        {title:"Krótki przykład",paragraphs:["Przy jednostce 10 zł zaczynasz od 10 zł. Jeżeli pierwszy zakład przegrasz, następna stawka nadal wynosi 10 zł. Gdy kolejny zakład wygrasz po kursie 2.00, wynik całego cyklu wraca do zera. W wariancie z celem +10 zł kolejny zakład może zostać ograniczony do 10 zł, aby ewentualna wygrana zamknęła sesję na zakładanym poziomie."]},
        {title:"Kiedy system ma trudności?",paragraphs:["Przy długiej sekwencji porażek kapitał stopniowo maleje, mimo że stawka nie rośnie. Jeżeli pojawia się seria wygranych, progresja może przyspieszać, ale późniejsza przegrana na większej stawce może skasować znaczną część wcześniejszego postępu. Metoda jest również wrażliwa na kursy odbiegające od 2.00."]}
      ],
      pros:["Po przegranej stawka nie rośnie.","Sesja ma jasny, mały cel i koniec."],
      cons:["Przegrana na podwyższonej stawce kasuje kilka wcześniejszych wygranych.","Sesja może trwać bardzo długo i nie osiągnąć celu."],
      takeaway:"Oscar’s Grind ogranicza tempo wzrostu stawek po stratach w porównaniu z Martingale, lecz nie gwarantuje sesyjnego zysku. Wynik nadal zależy od prawdopodobieństwa i ceny zakładu."
    },
    {
      id:"late-goals", number:"12", title:"Gole w końcówkach",
      summary:"Analiza rynków na kolejną bramkę i sumę goli w ostatnich minutach meczu.",
      sources:"[18], [19]",
      intro:"Zakłady na gole w końcówce wykorzystują zmiany tempa i taktyki, które mogą pojawić się pod koniec spotkania. Drużyna przegrywająca często podejmuje większe ryzyko, a zespół prowadzący może cofnąć się do obrony lub szukać kontrataków. To nie oznacza jednak, że każdy mecz staje się automatycznie bardziej bramkowy wraz z upływem czasu.",
      sections:[
        {title:"Najpierw oceń sytuację, nie samą minutę",bullets:["Wynik i kontekst tabeli: czy remis jest korzystny, czy jedna z drużyn musi wygrać, czy wynik dwumeczu wymusza atak?","Jakość sytuacji: strzały celne, sytuacje wysokiej jakości, wejścia w pole karne i okazje po stałych fragmentach są bardziej użyteczne niż sama liczba ataków.","Zmiany taktyczne: ofensywne zmiany, ustawienie z większą liczbą napastników, pressing lub przeciwnie – głęboka obrona i gra na czas.","Zdarzenia meczowe: czerwona kartka, kontuzja kluczowego obrońcy, zmiana bramkarza, zmęczenie oraz długość doliczonego czasu.","Profil drużyn: tempo gry, jakość ławki, sposób bronienia prowadzenia i skłonność do tworzenia lub dopuszczania sytuacji w końcówkach."]},
        {title:"Praktyczny schemat obserwacji",steps:["Przed meczem określ bazowy profil obu zespołów: tempo, gole, jakość ataku i obrony, sposób reagowania na prowadzenie oraz sytuację kadrową.","W trakcie spotkania oceń, czy przebieg meczu potwierdza przedmeczowe założenia. Nie zakładaj, że sama przewaga w posiadaniu piłki oznacza realne zagrożenie.","Porównaj własną ocenę prawdopodobieństwa kolejnego gola z kursem dostępnym w danej chwili, uwzględniając czas pozostały do końca i marżę.","Pomiń zakład, jeżeli nie masz wystarczających danych lub kurs zdążył już uwzględnić obserwowaną przewagę."]},
        {title:"Dlaczego trzeba uważać?",paragraphs:["Badania statystyczne nad meczami piłkarskimi wskazują, że intensywność zdobywania bramek zmienia się w czasie i zależy również od aktualnego wyniku oraz siły zespołów. Drużyna przegrywająca może zwiększać presję w końcówce, ale prowadząca może też skutecznie zamknąć mecz. Kursy live są aktualizowane właśnie po to, aby odzwierciedlać zmieniający się stan gry."]}
      ],
      pros:["Decyzję opierasz na tym, co dzieje się na boisku.","Można poczekać i nie stawiać, jeśli mecz nie potwierdza założeń."],
      cons:["Kursy na żywo zmieniają się szybko i mają zwykle wyższą marżę.","Łatwo o pochopny zakład pod wpływem emocji i czasu."],
      takeaway:"Nie obstawiaj „gola, bo jest 80. minuta”. Szukaj konkretnego powodu, dla którego prawdopodobieństwo kolejnej bramki jest wyższe niż wynika z aktualnego kursu. Brak przewagi oznacza brak zakładu."
    },
    {
      id:"underdog-betting", number:"13", title:"Underdogi",
      summary:"Jak szukać wartości po stronie niedocenianego zawodnika lub zespołu, zamiast grać przeciwko faworytowi dla samej sensacji.",
      sources:"[9], [20]",
      intro:"Underdog to zawodnik lub drużyna uznawani przez rynek za mniej prawdopodobnych zwycięzców. Wyższy kurs oznacza niższą implikowaną szansę, ale sam w sobie nie czyni zakładu atrakcyjnym. Wartość pojawia się dopiero wtedy, gdy realna szansa outsidera jest wyższa niż sugeruje dostępna cena.",
      sections:[
        {title:"Przykład: outsider po kursie 3.40",paragraphs:["Kurs 3.40 odpowiada prostemu progowi rentowności około 29,41%. Jeżeli rzetelny model ocenia szansę zwycięstwa na 32%, uproszczona wartość oczekiwana wynosi 0,32 × 3.40 − 1 = 0,088, czyli 8,8% stawki. To nie oznacza, że outsider wygra konkretny mecz — jedynie że cena może być korzystna przy prawidłowym oszacowaniu prawdopodobieństwa."]},
        {title:"Co sprawdzić przed wyborem underdoga?",bullets:["Dopasowanie stylów: czy outsider ma narzędzia, by neutralizować najmocniejsze strony faworyta?","Sytuacja kadrowa i fizyczna: kontuzje, zawieszenia, zmęczenie, podróże i krótki odpoczynek.","Warunki rozgrywania: nawierzchnia, pogoda, hala lub stadion, wysokość nad poziomem morza oraz specyfika obiektu.","Forma mierzona jakością gry, a nie samym bilansem zwycięstw i porażek.","Kontekst motywacyjny i terminarz: priorytety drużyny, rotacje składu, znaczenie kolejnego spotkania.","Ruch kursu i różnice między operatorami: czy cena jest atrakcyjna na tle rynku, czy tylko wygląda wysoko."]},
        {title:"Pułapka wysokiego kursu",paragraphs:["Wysoki kurs jest kuszący, bo jedna wygrana może przynieść dużą wypłatę. Jednak część outsiderów jest wyceniona prawidłowo, a część może być wręcz zbyt nisko oceniana przez rynek z powodu popularności zakładów na faworytów. W literaturze opisuje się również zjawisko favourite–longshot bias: w niektórych rynkach bardzo długie kursy bywają relatywnie mniej korzystne dla gracza niż krótsze ceny. Nie oznacza to, że każdy underdog jest złą selekcją — wymaga to oceny ceny i prawdopodobieństwa."]}
      ],
      steps:["Oceń szansę słabszej strony, zanim sprawdzisz kurs.","Porównaj ją z progiem opłacalności, czyli 1 podzielone przez kurs.","Szukaj konkretnego powodu przewagi: styl gry, skład, zmęczenie albo nawierzchnia.","Postaw mniejszą stawkę niż na faworyta, bo przegrane będą częste."],
      pros:["Jedna wygrana może pokryć kilka przegranych.","Popularność faworyta czasem podnosi kurs na jego rywala."],
      cons:["Większość takich zakładów przegrywa, więc serie strat są długie.","Bardzo wysokie kursy są często mniej korzystne, niż się wydaje."],
      takeaway:"Nie szukaj niespodzianki. Szukaj sytuacji, w której kurs na outsidera jest wyższy, niż powinien być według niezależnej, dobrze skalibrowanej oceny. To podejście wymaga selektywności i gotowości do pomijania większości meczów."
    }
  ]
};