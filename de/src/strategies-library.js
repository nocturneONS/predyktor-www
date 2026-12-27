/* Owltips — biblioteka poradników edukacyjnych. Treść opracowana na podstawie dokumentu Owltips. */
window.OWLTIPS_STRATEGIES = {
  disclaimer: "Dieses Material dient ausschließlich der Information. Zahlenbeispiele sind weder eine Ergebnisprognose noch ein Gewinnversprechen. Kein Progressionssystem, kein Rechner und kein Modell beseitigt die Zufälligkeit von Sportereignissen. Wetten sind ausschließlich für Volljährige bestimmt. Finanziere sie nicht mit Krediten, Darlehen oder Geld, das du für laufende Ausgaben brauchst. Berücksichtige in der Praxis Marktregeln, Steuern, Provisionen, Limits, Stornierungen sowie die Regeln bei Aufgabe und Spielunterbrechung.",
  items: [
    {
      id:"arbitrage-betting", number:"01", title:"Arbitrage-Wetten",
      summary:"Wie man die Einsätze aufteilt, wenn verschiedene Buchmacher unterschiedliche Quoten auf denselben Markt anbieten.",
      sources:"[1], [2]",
      intro:"Arbitrage (Surebet) entsteht, wenn unterschiedliche Quoten es erlauben, alle möglichen Ausgänge mit einem Gesamteinsatz abzudecken, der unter der gleichmäßigen Auszahlung liegt. Das Ergebnis beruht auf dem Vergleich der Preise, nicht auf der Wahl des Siegers.",
      sections:[
        {title:"Mathematische Bedingung",paragraphs:["Addiere für einen Markt mit einem vollständigen Satz sich ausschließender Ausgänge die Kehrwerte der Quoten. Ein Ergebnis unter 1 weist auf eine mögliche Arbitrage hin."],formula:"Q = 1/O₁ + 1/O₂ + … + 1/Oₙ",note:"Bedingung: Q < 1. O steht für die Dezimalquote des jeweiligen Ausgangs."},
        {title:"Aufteilung der Einsätze",paragraphs:["Um die Auszahlung anzugleichen, teile den Gesamteinsatz S proportional zu den Kehrwerten der Quoten auf."],formula:"Einsatzᵢ = S × (1/Oᵢ) ÷ Q",note:"Jeder korrekt abgerechnete Ausgang ergibt annähernd dieselbe Auszahlung S ÷ Q."},
        {title:"Beispiel: ein Tennisspiel",paragraphs:["Ein Anbieter bietet 2.10 auf Spieler A, ein anderer 2.10 auf Spieler B. Die Summe der Kehrwerte beträgt 95,24%. Bei einem Topf von 1000 € setzt du je 500 € auf jede Seite.","Eine Auszahlung von 1050 € bedeutet 50 € Überschuss über den Gesamteinsatz, also 5% vor Kosten und Abrechnungskorrekturen."],table:{headers:["Ausgang","Quote","Einsatz","Bruttoauszahlung"],rows:[["Spieler A","2.10","500 €","1050 €"],["Spieler B","2.10","500 €","1050 €"]]}},
        {title:"Was kann ein scheinbar sicheres System zunichtemachen?",bullets:["Die Quote kann sich ändern, bevor die zweite Wette angenommen wird, und die ursprüngliche Rechnung gilt nicht mehr.","Alle Wetten müssen übereinstimmende Abrechnungsregeln haben. Unterschiede bei Aufgabe, Walkover, Verlängerung oder Stornierung können einen Ausgang ohne volle Abdeckung lassen.","Der Anbieter kann den Einsatz begrenzen oder ablehnen. Steuern, Provisionen, Währungsumrechnung und Auszahlungslimits können die Marge aufzehren. Deshalb ist Q unter 1 ein Signal zur Prüfung und keine automatische Gewinngarantie: Prüfe die vollständige Marktabdeckung, die Regeln und die Annahme aller Einsätze."]}
      ],
      steps:["Suche denselben Markt bei mehreren Buchmachern und notiere die höchste Quote für jeden möglichen Ausgang.","Addiere die Kehrwerte der Quoten und prüfe, ob die Summe unter 1 liegt.","Vergleiche die Regeln: Aufgabe, Verlängerung und Annullierung müssen gleich gewertet werden.","Teile den Einsatz auf, prüfe die Quoten noch einmal und gib erst dann alle Wetten ab."],
      pros:["Das Ergebnis hängt nicht vom Sieger ab, wenn alle Ausgänge abgedeckt sind.","Du musst keine Chancen einschätzen, nur Quoten vergleichen."],
      cons:["Gelegenheiten sind selten, klein und schnell wieder weg.","Der Buchmacher kann Einsätze begrenzen, und die Steuer frisst oft den ganzen Gewinn."],
      takeaway:"Arbitrage erfordert die vollständige Abdeckung aller möglichen Ausgänge. Die mathematische Bedingung Q < 1 allein beseitigt weder das Risiko einer Quotenänderung noch Regelunterschiede, Limits oder Kosten."
    },
    {
      id:"martingale", number:"02", title:"Martingale",
      summary:"Ein Progressionssystem, bei dem der Einsatz nach einer Niederlage erhöht wird, meist durch Verdoppeln.",
      sources:"[3], [4]",
      intro:"Martingale ist eines der bekanntesten Einsatzschemata. Die Logik ist einfach: Nach einer verlorenen Wette soll der nächste Einsatz so hoch sein, dass ein Gewinn die bisherigen Verluste deckt und einen kleinen Gewinn übrig lässt. Nach einem Gewinn beginnt der Zyklus von vorn.",
      sections:[
        {title:"Wie sieht die klassische Progression aus?",paragraphs:["Bei einem Anfangseinsatz von 10 € und einer Quote von 2.00 verdoppelt jede weitere Niederlage den nächsten Einsatz. Ein Gewinn bei der fünften Wette der Beispielserie holt die früheren Verluste zurück und lässt im gesamten Zyklus 10 € Gewinn."],table:{headers:["Nächste Wette","Einsatz","Beispielergebnis","Gesamtergebnis nach der Wette"],rows:[["1","10 €","Verloren","-10 €"],["2","20 €","Verloren","-30 €"],["3","40 €","Verloren","-70 €"],["4","80 €","Verloren","-150 €"],["5","160 €","Gewonnen @ 2.00","+10 €"]]},note:"Bei einer Quote von 2.00 bringt ein Gewinn bei der fünften Wette 160 € Nettogewinn aus dieser Wette. Nach Abzug von 150 € früherer Verluste bleiben im gesamten Zyklus 10 € Gewinn."},
        {title:"Warum reicht Verdoppeln nicht immer?",paragraphs:["Die klassische Variante funktioniert am einfachsten bei einer Quote von 2.00. Bei anderen Quoten muss der Einsatz berechnet und nicht mechanisch verdoppelt werden. Beträgt der bisherige Gesamtverlust L, der Zielgewinn des Zyklus G und die Dezimalquote der nächsten Wette O, so ist der Mindesteinsatz:"],formula:"Neuer Einsatz = (L + G) ÷ (O − 1)",note:"Die Formel geht von einer Einzelwette ohne zusätzliche Kosten aus. Beispiel: Nach einem Verlust von 70 €, bei einer Quote von 1.80 und einem Ziel von 10 €, beträgt der nötige Einsatz 100 €. Bloßes Verdoppeln des letzten Einsatzes muss die Verluste also nicht ausgleichen."},
        {title:"Die größte Einschränkung: das Ausmaß des Risikos",paragraphs:["Der Einsatz wächst exponentiell. Bei einer Basis von 10 € sind die nächsten Stufen 10, 20, 40, 80, 160, 320 und 640 €. Einige erfolglose Wetten in Folge können ein Vielfaches des ursprünglichen Einsatzes verschlingen. Hinzu kommen Limits der Buchmacher und die Tatsache, dass das nächste Spiel nicht nach Wunsch des Spielers ausgehen muss."]}
      ],
      steps:["Lege das Budget für den ganzen Zyklus und den höchsten Einsatz fest, bei dem du aufhörst.","Wähle einen kleinen Starteinsatz und berechne, wie viele Niederlagen in Folge das Budget aushält.","Berechne nach einer Niederlage den neuen Einsatz mit der Formel, nach einem Gewinn beginne von vorn."],
      pros:["Eine einfache Regel, die leicht zu verstehen ist.","Kurze Pechsträhnen enden mit einem kleinen Gewinn, wenn Budget und Limit reichen."],
      cons:["Eine längere Pechsträhne kann das ganze Budget kosten.","Es verbessert weder Chancen noch Quoten, die Marge des Buchmachers wirkt also genauso."],
      takeaway:"Martingale erhöht weder die Trefferwahrscheinlichkeit noch den Erwartungswert einer Wette. Es tauscht häufige kleine Gewinne gegen seltenere, aber potenziell sehr große Verluste. Hoher Erfolg in kurzen Serien ist kein Beweis für einen Vorteil."
    },
    {
      id:"masaniello", number:"03", title:"Masaniello-System",
      summary:"Planung einer Wettserie auf Basis von Budget, Anzahl der Tipps und angenommener Trefferzahl.",
      sources:"[5]",
      intro:"Masaniello ist eine Methode zur Planung von Einsätzen in einer geschlossenen Wettserie. Vor Beginn des Zyklus legt man Budget, Anzahl der Tipps, erwartete Zahl der Gewinne und ein ungefähres Quotenniveau fest. Daraus wird ein Plan der folgenden Einsätze berechnet, der unter den angenommenen Bedingungen zum Zielergebnis führen soll.",
      sections:[
        {title:"Welche Parameter muss man festlegen?",bullets:["Budget des Zyklus – ein Betrag nur für diese Serie, der unterwegs nicht aufgestockt werden sollte.","Anzahl der Wetten – wie viele einzelne, unabhängige Tipps zum Zyklus gehören.","Angenommene Trefferzahl – wie viele Gewinne nötig sind, um das Ziel zu erreichen.","Durchschnittsquote – der ungefähre Preis der Wetten, die im Zyklus abgerechnet werden.","Finanzielles Ziel – das Ergebnis, das der Plan bei der angenommenen Trefferquote anstrebt."]},
        {title:"Beispiel für die Planung einer Serie",paragraphs:["Nehmen wir ein Budget von 600 €, eine Serie von 8 Einzelwetten, 5 angenommene Treffer und eine Durchschnittsquote von 1.85. Diese Daten sind die Eingabe für eine bestimmte Version des Masaniello-Rechners. Das Werkzeug legt die Einsätze fest und berechnet nach jeder Abrechnung den Rest des Zyklus anhand des aktuellen Saldos und der noch nötigen Treffer neu."],note:"Wichtig: Masaniello gibt es in verschiedenen Umsetzungen. Es existiert kein allgemeiner Standard für alle Masaniello-Rechner. Einzelne Versionen können Ziel, Kapitalreserve und Neuberechnung der übrigen Einsätze unterschiedlich definieren. Mische keine Regeln verschiedener Rechner und ändere die Parameter nicht mitten im Zyklus."},
        {title:"Disziplin bei der Umsetzung",paragraphs:["Im klassischen Ansatz sollten es Einzelwetten sein, die nacheinander abgerechnet werden. Der nächste Tipp wird erst nach dem Ergebnis des vorherigen platziert, weil der aktuelle Plan vom Stand der Serie abhängt. Mehrere Tipps in einer Kombiwette verändern die Wahrscheinlichkeitsstruktur und passen womöglich nicht zu den Berechnungen.","Es lohnt sich, die gewählte Version zuerst mit historischen Daten oder in einer Simulationstabelle zu testen. Prüfe, wie sie sich nach verschiedenen Folgen von Treffern und Niederlagen verhält, nicht nur im erwarteten Szenario."]}
      ],
      steps:["Wähle einen Masaniello-Rechner und wechsle ihn während der Serie nicht.","Gib Budget, Anzahl der Wetten, erwartete Treffer und Durchschnittsquote ein.","Gib die Wetten nacheinander ab und berechne nach jedem Ergebnis den nächsten Einsatz neu.","Höre auf, wenn die geplante Trefferzahl erreicht ist oder nicht mehr erreicht werden kann."],
      pros:["Von Anfang an ist klar, wie viel du in der Serie höchstens verlieren kannst.","Einige Niederlagen sind erlaubt, solange die Gesamtzahl der Treffer stimmt."],
      cons:["Wer zu viele Treffer ansetzt, verliert das ganze Budget der Serie.","Ohne Rechner ist es schwer zu berechnen, und die Versionen folgen verschiedenen Regeln."],
      takeaway:"Masaniello ordnet die Verteilung der Einsätze in einer Serie, macht die Tipps aber nicht wahrscheinlicher. Das Ergebnis hängt von der Qualität der Auswahl ab und davon, ob Trefferquote und Durchschnittsquoten realistisch angenommen sind."
    },
    {
      id:"kelly-criterion", number:"04", title:"Kelly-Kriterium",
      summary:"Ein mathematisches Modell, das den Kapitalanteil für eine Wette bei einem geschätzten Vorteil bestimmt.",
      sources:"[6], [7]",
      intro:"Das Kelly-Kriterium beantwortet nicht nur die Frage „Hat die Wette einen positiven Erwartungswert?“, sondern auch „Welchen Teil des verfügbaren Kapitals sollte man dafür einsetzen?“. Ziel ist es, das langfristige Kapitalwachstum zu maximieren, vorausgesetzt Wahrscheinlichkeit und Quote sind richtig geschätzt.",
      sections:[
        {title:"Formel für eine Wette mit zwei Ausgängen",paragraphs:["Für eine vereinfachte Wette mit zwei Ausgängen lässt sich der vom vollen Kelly angezeigte Kapitalanteil so berechnen:"],formula:"f = (p × O − 1) ÷ (O − 1)",note:"f – Anteil des Bankrolls; p – eigene Gewinnwahrscheinlichkeit; O – Dezimalquote. Ist f null oder negativ, zeigt das Modell keinen positiven Vorteil, und der Einsatz beträgt nach dieser Methode null. Die Formel ist eine vereinfachte Version für eine Einzelwette, ohne gleichzeitige Positionen und zusätzliche Kosten."},
        {title:"Zahlenbeispiel",paragraphs:["Angenommen, die Quote beträgt 2.10 und dein eigenes Modell schätzt die Gewinnchance auf 55%. Unter diesen Annahmen zeigt der volle Kelly etwa 14,1% des aktuellen Kapitals an. Bei einem Bankroll von 1000 € wären das etwa 141 €. Half Kelly bedeutet etwa 70 €, Quarter Kelly etwa 35 €."],table:{headers:["Variante","Kapitalanteil","Beispiel für 1000 €"],rows:[["Voller Kelly","14,1%","141 €"],["Half Kelly","7,05%","70 €"],["Quarter Kelly","3,53%","35 €"]]}},
        {title:"Warum verwendet man fraktionales Kelly?",paragraphs:["Voller Kelly reagiert empfindlich auf Fehler in der Wahrscheinlichkeit. Überschätzt das Modell die Gewinnchance, kann der berechnete Einsatz deutlich zu hoch sein. Fraktionale Varianten begrenzen Schwankungen und Drawdowns auf Kosten eines langsameren Wachstums, wenn der Vorteil wirklich besteht."]}
      ],
      steps:["Schätze deine Gewinnchance ein, bevor du auf die Quote schaust.","Setze Chance und Quote in die Formel ein oder gib sie in den Rechner ein.","Ist das Ergebnis negativ oder null, wette nicht.","Setze die Hälfte oder ein Viertel des Betrags, denn die Einschätzung der Chance ist oft falsch."],
      pros:["Der Einsatz wächst mit dem Vorteil und sinkt mit dem Budget.","Es sagt klar, wann du nicht wetten solltest."],
      cons:["Eine zu hohe Einschätzung führt zu einem zu hohen Einsatz.","Der volle Einsatz lässt das Budget stark schwanken."],
      takeaway:"Kelly schafft keinen Vorteil – es nutzt einen Vorteil, der zuvor verlässlich geschätzt werden muss. Der schwierigste Teil ist nicht die Berechnung, sondern die Prüfung, ob die eingegebene Wahrscheinlichkeit gut kalibriert ist."
    },
    {
      id:"value-betting", number:"05", title:"Value Betting",
      summary:"Die Suche nach Wetten, bei denen die eigene Einschätzung der Wahrscheinlichkeit höher ist als die aus der Quote abgeleitete.",
      sources:"[8], [9]",
      intro:"Value Betting bedeutet nicht, den wahrscheinlichsten Ausgang zu wählen oder hohe Quoten zu suchen. Es geht darum, einen Preis zu finden, der besser ist, als es die tatsächliche Chance rechtfertigt. Eine Wette kann verlieren und trotzdem zum Zeitpunkt des Abschlusses eine gute Entscheidung gewesen sein, wenn ihr Erwartungswert positiv war.",
      sections:[
        {title:"Wie berechnet man die Gewinnschwelle?",paragraphs:["Bei einer Dezimalquote O beträgt die Wahrscheinlichkeit, die für ein ausgeglichenes Ergebnis nötig ist, 1/O. Deine Schätzung p sollte über dieser Schwelle liegen, damit die Wette vor weiteren Kosten einen positiven Erwartungswert hat."],formula:"EV pro 1 Einheit = p × O − 1",note:"Ein positiver EV bedeutet einen positiven Erwartungswert, wenn p richtig geschätzt ist."},
        {title:"Beispiel: Quote 1.90",paragraphs:["Eine Quote von 1.90 entspricht einer rohen Schwelle von etwa 52,63%. Liegt deine eigene, sorgfältig kalibrierte Einschätzung bei 56%, beträgt der Erwartungswert eines Einsatzes von einer Einheit 0,56 × 1,90 − 1 = 0,064, also 6,4% des Einsatzes. Das ist ein mathematischer Durchschnitt über eine lange Serie ähnlicher Wetten, kein erwarteter Gewinn aus einem einzelnen Spiel."]},
        {title:"Marktmarge und Quotenvergleich",paragraphs:["In Märkten mit mehreren Ausgängen übersteigt die Summe der Kehrwerte der Quoten meist 100%. Das ist die Marge des Buchmachers. Vergleiche deine Wahrscheinlichkeit daher nicht unüberlegt mit dem Rohwert 1/O und vergiss die übrigen Ausgänge nicht. Hilfreich ist es, Wahrscheinlichkeiten nach Abzug der Marge zu schätzen und Preise verschiedener Anbieter zu vergleichen.","Ein guter Value-Betting-Prozess verlangt, Prognosen vor dem Spiel festzuhalten, die Kalibrierung des Modells zu bewerten, die Schlussquote zu prüfen und Ergebnisse an einer großen Stichprobe zu analysieren. Eine einzelne gewonnene Wette bestätigt keinen Vorteil, und eine Verlustserie allein widerlegt kein gut gebautes Modell."]}
      ],
      steps:["Beurteile die Chance des Ausgangs anhand von Daten, nicht nach Sympathie.","Multipliziere sie mit der Quote und ziehe 1 ab. Ein Ergebnis über null bedeutet Value.","Vergleiche die Quoten mehrerer Buchmacher und nimm die höchste.","Notiere jede Wette mit deiner Einschätzung und prüfe sie über viele Spiele."],
      pros:["Es stützt sich auf den Preis der Wette, nicht auf ein Bauchgefühl.","Eigene Einschätzungen lassen sich prüfen und verbessern."],
      cons:["Ist die Einschätzung falsch, ist der Value nur scheinbar.","Lange Pechsträhnen kommen auch bei guten Einschätzungen vor."],
      takeaway:"Value ist das Verhältnis zwischen Wahrscheinlichkeit und Preis, kein Etikett für einen bestimmten Tipp. Ohne verlässliches Wahrscheinlichkeitsmodell bleibt „Value“ nur eine Vermutung."
    },
    {
      id:"bankroll-management", number:"06", title:"Bankroll-Management",
      summary:"Regeln, um das Spielbudget zu trennen, Einsätze zu kontrollieren und das Risiko von Verlustserien zu begrenzen.",
      sources:"[10], [11]",
      intro:"Der Bankroll ist ein im Voraus für Wetten bestimmter Betrag. Ihn zu verwalten heißt, Einsätze so zu planen, dass ein einzelner Fehltipp oder eine kurze Verlustserie nicht alles beendet. Es ist kein Weg zu einem Vorteil gegenüber der Quote, sondern ein System zur Risikokontrolle.",
      sections:[
        {title:"Grundregeln",bullets:["Trenne den Bankroll von Geld für Rechnungen, Miete, Ersparnisse und andere Verpflichtungen. Stocke ihn nach einem Verlust nicht auf.","Lege das Höchstbudget und ein Verlustlimit pro Sitzung oder Tag fest, bevor du beginnst.","Definiere eine Einheit (Unit), z. B. 1% eines Beispiel-Bankrolls. So lassen sich Einsätze und Ergebnisse verschiedener Zeiträume leichter vergleichen.","Erhöhe den Einsatz nicht, um einen früheren Verlust „zurückzuholen“. Das Ergebnis der letzten Wette verbessert die Chancen der nächsten nicht.","Führe ein Protokoll: Datum, Markt, Quote, Einsatz, Ergebnis, Quelle der Prognose und eventuelle Quotenänderung.","Beobachte nicht nur den Gewinn, sondern auch Umsatz, Yield, ROI, maximalen Drawdown und die Qualität der Prognosen."]},
        {title:"Beispiel für eine Einheit",paragraphs:["Beträgt der Beispiel-Bankroll 1000 € und die Einheit 1%, ist eine Einheit 10 € wert. Eine Wette von 2 Units bedeutet 20 €. Im Prozentmodell wird der Einsatz nach jeder Saldoänderung neu berechnet; bei festem Einsatz bleibt er gleich, bis der Spieler den Plan ändert."],table:{headers:["Kennzahl","Was zeigt sie?"],rows:[["Unit","Standardeinheit des Einsatzes, die Vergleiche erleichtert."],["ROI / yield","Verhältnis des Nettoergebnisses zum gesamten Einsatz."],["Drawdown","Kapitalrückgang vom früheren Höchststand bis zum späteren Tiefststand."],["CLV","Ob die Quote beim Abschluss der Wette besser war als die Schlussquote."]]}}
      ],
      pros:["Eine Niederlage beendet nicht alles.","Ergebnisse lassen sich leichter beurteilen, weil die Einsätze vergleichbar sind."],
      cons:["Es macht aus schwachen Tipps keine guten.","Du musst dich auch nach einer Niederlage an den Plan halten."],
      takeaway:"Gutes Bankroll-Management garantiert keinen Gewinn, hilft aber, Schwankungen ohne chaotische Risikoerhöhung zu überstehen. Wäre der Verlust des Betrags ein Problem, sollte er nicht für Wetten verwendet werden."
    },
    {
      id:"dutching", number:"07", title:"Dutching",
      summary:"Aufteilung eines Topfs auf mehrere gewählte Ausgänge, sodass jeder eine ähnliche Auszahlung ergibt.",
      sources:"[12]",
      intro:"Beim Dutching platziert man mehrere Wetten auf verschiedene Auswahlen innerhalb desselben Marktes. Statt auf jede Auswahl denselben Betrag zu setzen, werden die Einsätze nach den Quoten bestimmt. Ziel ist eine gleiche Bruttoauszahlung, egal welche der gewählten Optionen gewinnt.",
      sections:[
        {title:"Formel für die Aufteilung des Einsatzes",paragraphs:["Der Gesamteinsatz wird umgekehrt proportional zu den Quoten auf die gewählten Auswahlen verteilt."],formula:"Einsatzᵢ = S × (1/Oᵢ) ÷ Σ(1/O)",note:"S – Gesamtbudget; Oᵢ – Quote der gewählten Auswahl."},
        {title:"Beispiel: drei gewählte Ausgänge",paragraphs:["Auf dem Markt für den Turniersieger wählst du drei Personen mit den Quoten 2.50, 3.50 und 4.50. Der gesamte Topf beträgt 120 €. Der Dutching-Rechner teilt ihn etwa so auf:"],table:{headers:["Auswahl","Quote","Einsatz","Bruttoauszahlung"],rows:[["A","2.50","52,87 €","132,18 €"],["B","3.50","37,76 €","132,16 €"],["C","4.50","29,37 €","132,17 €"],["Gesamt","—","120,00 €","etwa 132,17 €"]]},note:"Gewinnt eine der drei genannten Personen, ist die Auszahlung ähnlich, egal welche von ihnen die beste ist. Gewinnt jemand außerhalb der Liste, können alle drei Wetten verlieren."},
        {title:"Dutching und Arbitrage",paragraphs:["Dutching ist nicht automatisch eine Surebet. Gleiche Auszahlungen zwischen gewählten Auswahlen decken die nicht gespielten Ausgänge nicht ab. Erst wenn der Satz alle möglichen Ausgänge umfasst und die Summe der Kehrwerte kleiner als 1 ist, kann die Arbitrage-Bedingung erfüllt sein."]}
      ],
      steps:["Wähle den Markt und die Ausgänge, die du abdecken willst.","Addiere die Kehrwerte ihrer Quoten. Eine Summe unter 1 bringt Gewinn, wenn einer davon eintritt.","Teile den Betrag nach der Formel auf und gib alle Wetten gleichzeitig ab."],
      pros:["Es genügt, wenn einer der gewählten Ausgänge eintritt.","Die Auszahlung ist ähnlich, egal welcher eintritt."],
      cons:["Ein Ausgang außerhalb deiner Auswahl kostet den ganzen Betrag.","Jeder weitere Ausgang verringert den Gewinn."],
      takeaway:"Dutching hilft, das Budget auf mehrere Szenarien zu verteilen, erhöht aber nicht die Wahrscheinlichkeit, dass eines davon eintritt. Prüfe zuerst, ob du den ganzen Markt oder nur ausgewählte Ausgänge abdeckst."
    },
    {
      id:"dalembert-system", number:"08", title:"D’Alembert-System",
      summary:"Eine sanftere Progression: Nach einer Niederlage steigt der Einsatz um eine Einheit, nach einem Gewinn sinkt er um eine.",
      sources:"[13]",
      intro:"D’Alembert ist ein progressives Einsatzsystem, das den Betrag anders als Martingale nicht nach jeder Niederlage verdoppelt. Die Änderungen sind linear: Eine Niederlage erhöht den Einsatz um eine Einheit, ein Gewinn senkt ihn um eine Einheit. Meist wird es für Märkte mit Quoten um 2.00 beschrieben.",
      sections:[
        {title:"Funktionsweise",bullets:["Lege den Wert einer Einheit fest und beginne mit einem Einsatz von einer Einheit.","Erhöhe nach einer Niederlage den nächsten Einsatz um eine Einheit.","Senke nach einem Gewinn den nächsten Einsatz um eine Einheit, aber nicht unter das im Plan festgelegte Minimum.","Lege vor dem Start ein Limit für den Höchsteinsatz und den maximalen Verlust der gesamten Sitzung fest."]},
        {title:"Beispiel mit einer Einheit von 5 €",table:{headers:["Ereignis","Platzierter Einsatz","Nächster Einsatz"],rows:[["Start","5 €","—"],["Verloren","5 €","10 €"],["Verloren","10 €","15 €"],["Sieg","15 €","10 €"],["Sieg","10 €","5 €"]]},note:"Das ist nur eine Beispielvariante der Regel. Verschiedene Beschreibungen behandeln Unentschieden, das Erreichen des Sitzungsziels und den Mindesteinsatz unterschiedlich. Lege dich auf eine Version fest und ändere sie unterwegs nicht."}
      ],
      pros:["Die Einsätze steigen langsamer als bei Martingale.","Der nächste Einsatz lässt sich leicht im Kopf berechnen."],
      cons:["Nach einer Pechsträhne setzt du immer mehr, obwohl sich die Chance nicht geändert hat.","Es beseitigt die Marge des Buchmachers nicht und ändert daher das langfristige Ergebnis nicht."],
      takeaway:"D’Alembert ordnet die Änderung der Einsätze, verbessert aber nicht die Qualität der Auswahl. Das Endergebnis hängt weiterhin von Wahrscheinlichkeiten, Quoten und Kosten ab."
    },
    {
      id:"fibonacci-system", number:"09", title:"Fibonacci-System",
      summary:"Eine Progression auf Basis einer Folge, in der jede Zahl die Summe der beiden vorherigen ist.",
      sources:"[14], [15]",
      intro:"Das Fibonacci-System nutzt die Folge 1, 1, 2, 3, 5, 8, 13, 21 und so weiter. Der Einsatz wird mit einer festen Einheit multipliziert, und nach der Entscheidung der Wette bewegt man sich entlang der Folge. In der gängigen Variante geht man nach einer Niederlage einen Schritt vor und nach einem Gewinn zwei Schritte zurück.",
      sections:[
        {title:"Beispielhafte Einsatzfolge",table:{headers:["Position in der Folge","Wert","Einsatz mit einer Einheit von 5 €"],rows:[["1","1","5 €"],["2","1","5 €"],["3","2","10 €"],["4","3","15 €"],["5","5","25 €"],["6","8","40 €"],["7","13","65 €"]]}},
        {title:"Wie bewegt man sich entlang der Folge?",bullets:["Gehe nach einer Niederlage eine Position nach rechts, das erhöht den nächsten Einsatz.","Gehe nach einem Gewinn zwei Positionen zurück, das senkt meist den nächsten Einsatz.","Stehst du am Anfang der Folge, lege vorab eine Regel fest, die verhindert, dass du unter die erste Position gehst.","Es gibt Varianten mit anderer Startposition, anderer Schrittzahl nach einem Gewinn und anderer Bedingung für das Ende der Sitzung. Prüfe beim Vergleich von Ergebnissen genau, welche Version der Rechner oder Autor beschreibt."]},
        {title:"Was leistet Fibonacci und was nicht?",paragraphs:["Die Einsätze wachsen langsamer als beim klassischen Martingale, doch bei einer langen Verlustserie werden die Beträge ebenfalls hoch. Die Folge sagt das nächste Ergebnis nicht voraus und ändert den Vorteil des Buchmachers nicht. Selbst mehrere Gewinne müssen frühere Verluste nicht sofort ausgleichen."]}
      ],
      pros:["Die Einsätze ergeben sich direkt aus der Folge, ohne weitere Rechnung.","Die Einsätze steigen langsamer als beim Verdoppeln."],
      cons:["Bei einer längeren Pechsträhne werden die Einsätze trotzdem hoch.","Ein Gewinn gleicht frühere Verluste meist nicht aus."],
      takeaway:"Die Fibonacci-Folge ist eine Regel zur Änderung des Einsatzes, kein Wahrscheinlichkeitsmodell. Verwechsle die mathematische Regelmäßigkeit der Folge nicht mit der Vorhersehbarkeit von Sportergebnissen."
    },
    {
      id:"hedging", number:"10", title:"Hedging",
      summary:"Absicherung einer bestehenden Wette durch einen weiteren Einsatz auf den gegenteiligen Ausgang.",
      sources:"[2], [16]",
      intro:"Hedging bedeutet, eine zusätzliche Position zu eröffnen, die die Folgen eines ungünstigen Ausgangs der ursprünglichen Wette begrenzt. Es kann dazu dienen, einen Gewinn zu sichern, einen möglichen Verlust zu verringern oder Schwankungen zu begrenzen. Im Sport heißt das meist, nach einer Änderung der Quoten oder der Lage auf dem Platz auf den gegenteiligen Ausgang zu setzen.",
      sections:[
        {title:"Beispiel für die Absicherung zweier Ausgänge",paragraphs:["Angenommen, du hast ursprünglich 100 € auf den Sieg von Spieler A zur Quote 2.50 gesetzt. Später kannst du auf Spieler B zur Quote 1.80 setzen. Um das Nettoergebnis in beiden Szenarien anzugleichen, beträgt der Absicherungseinsatz:"],formula:"H = S × O₁ ÷ O₂",note:"S – ursprünglicher Einsatz; O₁ – Quote der ersten Wette; O₂ – Quote auf den gegenteiligen Ausgang. In diesem Beispiel ist H = 100 × 2.50 ÷ 1.80, also etwa 138,89 €. Bei zwei Ausgängen, identischen Abrechnungsregeln und ohne zusätzliche Gebühren beträgt das Nettoergebnis etwa 11,11 €, egal wer gewinnt."}, 
        {title:"Ergebnis in beiden Szenarien",table:{headers:["Szenario","Erste Wette","Hedge","Gesamtergebnis"],rows:[["A gewinnt","+150 €","−138,89 €","+11,11 €"],["B gewinnt","−100 €","+111,11 €","+11,11 €"]]}},
        {title:"Wann ist ein Hedge sinnvoll?",paragraphs:["Eine Absicherung kann vernünftig sein, wenn sich die Risikoeinschätzung geändert hat, die ursprüngliche Wette einen zu großen Teil des Kapitals ausmacht oder sich der Verlust auf ein akzeptables Maß begrenzen lässt. Sie muss die Ergebnisse nicht völlig angleichen: Ein teilweiser Hedge kann nur die extremen Szenarien abmildern.","Berücksichtige Börsenprovision, Steuern, Währungsunterschiede, Limits, die mögliche Ablehnung der Wette und besondere Abrechnungsregeln. Ein vom Buchmacher angebotener Cash-out muss nicht dem eigenen Absichern zur Marktquote entsprechen."]}
      ],
      steps:["Prüfe, wie viel du mit der ersten Wette gewinnen und verlieren kannst.","Suche die aktuelle Quote auf den gegenteiligen Ausgang und berechne den Einsatz mit der Formel.","Vergleiche das Ergebnis mit dem Cash-out-Angebot und entscheide, ob du alles oder nur einen Teil absicherst."],
      pros:["Du kannst vor Spielende einen Gewinn sichern oder einen Verlust verringern.","Du entscheidest selbst, welchen Teil du absicherst."],
      cons:["Du zahlst die Marge ein zweites Mal und gibst einen Teil des möglichen Gewinns ab.","Die Quote auf den gegenteiligen Ausgang kann verschwinden oder fallen, bevor du setzt."],
      takeaway:"Hedging ist ein Werkzeug zur Steuerung einer offenen Position. Es erhöht den erwarteten Gewinn nicht immer – oft tauscht es einen Teil des möglichen Gewinns gegen geringere Schwankungen oder einen begrenzten Verlust."
    },
    {
      id:"oscars-grind", number:"11", title:"Oscar’s Grind",
      summary:"Eine Progression, die den Einsatz nach einem Gewinn erhöht und ihn nach einer Niederlage meist gleich lässt.",
      sources:"[17]",
      intro:"Oscar’s Grind ist ein Einsatzsystem für Wetten mit einer Auszahlung nahe 1:1. Anders als Martingale erhöht es den Einsatz nicht nach jeder Niederlage. Die Erhöhung erfolgt nach einem Gewinn, und Grundidee ist ein kleines, vorab festgelegtes Sitzungsziel.",
      sections:[
        {title:"Grundregeln",bullets:["Lege das Sitzungsbudget, die Größe der Einheit und den Zielgewinn fest, z. B. eine Einheit.","Beginne mit einem Einsatz von einer Einheit.","Wiederhole nach einer Niederlage oder einem Unentschieden denselben Einsatz.","Erhöhe nach einem Gewinn den nächsten Einsatz um eine Einheit.","Beende die Sitzung, wenn du das Ziel erreichst; würde der nächste Gewinn das Ziel überschreiten, wird der Einsatz in manchen Versionen auf den nötigen Betrag gesenkt."]},
        {title:"Kurzes Beispiel",paragraphs:["Bei einer Einheit von 10 € beginnst du mit 10 €. Verlierst du die erste Wette, bleibt der nächste Einsatz bei 10 €. Gewinnst du die nächste Wette zur Quote 2.00, kehrt das Ergebnis des gesamten Zyklus auf null zurück. In der Variante mit dem Ziel +10 € kann die nächste Wette auf 10 € begrenzt werden, damit ein Gewinn die Sitzung auf dem geplanten Niveau beendet."]},
        {title:"Wann hat das System Schwierigkeiten?",paragraphs:["Bei einer langen Verlustfolge schrumpft das Kapital allmählich, obwohl der Einsatz nicht steigt. Kommt eine Gewinnserie, kann sich die Progression beschleunigen, aber eine spätere Niederlage mit höherem Einsatz kann einen Großteil des Fortschritts zunichtemachen. Die Methode reagiert auch empfindlich auf Quoten, die von 2.00 abweichen."]}
      ],
      pros:["Nach einer Niederlage steigt der Einsatz nicht.","Eine Sitzung hat ein klares, kleines Ziel und ein Ende."],
      cons:["Eine Niederlage mit erhöhtem Einsatz löscht mehrere frühere Gewinne aus.","Eine Sitzung kann sehr lange dauern, ohne das Ziel zu erreichen."],
      takeaway:"Oscar’s Grind begrenzt im Vergleich zu Martingale das Wachstum der Einsätze nach Verlusten, garantiert aber keinen Sitzungsgewinn. Das Ergebnis hängt weiterhin von Wahrscheinlichkeit und Preis der Wette ab."
    },
    {
      id:"late-goals", number:"12", title:"Späte Tore",
      summary:"Analyse der Märkte auf das nächste Tor und die Torsumme in den letzten Spielminuten.",
      sources:"[18], [19]",
      intro:"Wetten auf späte Tore nutzen Änderungen bei Tempo und Taktik, die gegen Ende eines Spiels auftreten können. Das zurückliegende Team geht oft mehr Risiko ein, das führende kann sich in die Abwehr zurückziehen oder auf Konter lauern. Das heißt aber nicht, dass jedes Spiel mit der Zeit automatisch torreicher wird.",
      sections:[
        {title:"Bewerte zuerst die Lage, nicht nur die Minute",bullets:["Spielstand und Tabellensituation: Nützt ein Unentschieden, muss eines der Teams gewinnen, zwingt das Gesamtergebnis zum Angriff?","Qualität der Chancen: Schüsse aufs Tor, hochwertige Chancen, Aktionen im Strafraum und Standards sind nützlicher als die bloße Zahl der Angriffe.","Taktische Änderungen: offensive Wechsel, eine Aufstellung mit mehr Stürmern, Pressing oder im Gegenteil tiefe Abwehr und Zeitspiel.","Spielereignisse: Rote Karte, Verletzung eines wichtigen Verteidigers, Torwartwechsel, Müdigkeit und die Länge der Nachspielzeit.","Teamprofil: Spieltempo, Qualität der Bank, Verteidigung einer Führung und die Neigung, spät Chancen zu erspielen oder zuzulassen."]},
        {title:"Praktisches Beobachtungsschema",steps:["Bestimme vor dem Spiel das Grundprofil beider Teams: Tempo, Tore, Qualität von Angriff und Abwehr, Reaktion auf eine Führung und die Personallage.","Beurteile während des Spiels, ob der Verlauf deine Annahmen bestätigt. Geh nicht davon aus, dass mehr Ballbesitz allein echte Gefahr bedeutet.","Vergleiche deine Einschätzung der Wahrscheinlichkeit des nächsten Tors mit der aktuell verfügbaren Quote und berücksichtige die verbleibende Zeit und die Marge.","Verzichte auf die Wette, wenn du nicht genug Daten hast oder die Quote den beobachteten Vorteil bereits berücksichtigt."]},
        {title:"Warum ist Vorsicht nötig?",paragraphs:["Statistische Untersuchungen von Fußballspielen zeigen, dass sich die Torintensität im Lauf der Zeit ändert und auch vom aktuellen Stand und der Stärke der Teams abhängt. Das zurückliegende Team kann den Druck am Ende erhöhen, das führende kann das Spiel aber auch erfolgreich zu Ende bringen. Live-Quoten werden genau dafür aktualisiert, den wechselnden Spielstand abzubilden."]}
      ],
      pros:["Du entscheidest nach dem, was auf dem Platz passiert.","Du kannst abwarten und nicht wetten, wenn das Spiel deine Annahmen nicht bestätigt."],
      cons:["Live-Quoten ändern sich schnell und haben meist eine höhere Marge.","Unter Emotionen und Zeitdruck wettet man leicht vorschnell."],
      takeaway:"Wette nicht auf „ein Tor, weil die 80. Minute läuft“. Suche einen konkreten Grund, warum das nächste Tor wahrscheinlicher ist, als die aktuelle Quote vermuten lässt. Kein Vorteil bedeutet keine Wette."
    },
    {
      id:"underdog-betting", number:"13", title:"Außenseiter",
      summary:"Wie man Value auf der Seite eines unterschätzten Spielers oder Teams sucht, statt nur für die Sensation gegen den Favoriten zu spielen.",
      sources:"[9], [20]",
      intro:"Ein Underdog ist ein Spieler oder Team, dessen Sieg der Markt für weniger wahrscheinlich hält. Eine höhere Quote bedeutet eine geringere implizite Chance, macht eine Wette aber allein nicht attraktiv. Value entsteht erst, wenn die tatsächliche Chance des Außenseiters höher ist, als der verfügbare Preis vermuten lässt.",
      sections:[
        {title:"Beispiel: ein Außenseiter zur Quote 3.40",paragraphs:["Eine Quote von 3.40 entspricht einer einfachen Gewinnschwelle von etwa 29,41%. Schätzt ein solides Modell die Siegchance auf 32%, beträgt der vereinfachte Erwartungswert 0,32 × 3.40 − 1 = 0,088, also 8,8% des Einsatzes. Das heißt nicht, dass der Außenseiter ein bestimmtes Spiel gewinnt – nur, dass der Preis bei richtig geschätzter Wahrscheinlichkeit günstig sein kann."]},
        {title:"Was solltest du vor der Wahl eines Underdogs prüfen?",bullets:["Zusammenspiel der Stile: Hat der Außenseiter Mittel, um die größten Stärken des Favoriten zu neutralisieren?","Personelle und körperliche Lage: Verletzungen, Sperren, Müdigkeit, Reisen und kurze Erholung.","Spielbedingungen: Belag, Wetter, Halle oder Stadion, Höhenlage und Besonderheiten der Anlage.","Form gemessen an der Spielqualität, nicht nur an der Bilanz von Siegen und Niederlagen.","Motivation und Terminplan: Prioritäten des Teams, Rotation, Bedeutung des nächsten Spiels.","Quotenbewegung und Unterschiede zwischen Anbietern: Ist der Preis im Marktvergleich attraktiv, oder wirkt er nur hoch?"]},
        {title:"Die Falle der hohen Quote",paragraphs:["Eine hohe Quote ist verlockend, weil ein Gewinn eine große Auszahlung bringen kann. Ein Teil der Außenseiter ist jedoch richtig bewertet, und manche können wegen der Beliebtheit von Favoritenwetten vom Markt sogar zu niedrig eingeschätzt werden. In der Literatur wird auch der Favourite–Longshot Bias beschrieben: In manchen Märkten sind sehr hohe Quoten für den Spieler relativ ungünstiger als niedrigere. Das heißt nicht, dass jeder Underdog eine schlechte Wahl ist – Preis und Wahrscheinlichkeit müssen bewertet werden."]}
      ],
      steps:["Schätze die Chance der schwächeren Seite ein, bevor du die Quote ansiehst.","Vergleiche sie mit der Rentabilitätsschwelle, also 1 geteilt durch die Quote.","Suche einen konkreten Grund für den Vorteil: Spielstil, Aufstellung, Müdigkeit oder Belag.","Setze weniger als auf einen Favoriten, denn Niederlagen sind häufig."],
      pros:["Ein Gewinn kann mehrere Niederlagen ausgleichen.","Ein beliebter Favorit treibt manchmal die Quote auf den Gegner nach oben."],
      cons:["Die meisten dieser Wetten verlieren, daher sind Pechsträhnen lang.","Sehr hohe Quoten sind oft ungünstiger, als sie aussehen."],
      takeaway:"Suche keine Überraschung. Suche eine Situation, in der die Quote auf den Außenseiter höher ist, als sie nach einer unabhängigen, gut kalibrierten Einschätzung sein sollte. Dieser Ansatz verlangt Auswahl und die Bereitschaft, die meisten Spiele auszulassen."
    }
  ]
};