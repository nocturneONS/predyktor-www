/* Owltips — biblioteka poradników edukacyjnych. Treść opracowana na podstawie dokumentu Owltips. */
window.OWLTIPS_STRATEGIES = {
  disclaimer: "Questo materiale ha esclusivamente scopo educativo. Gli esempi numerici non sono una previsione dei risultati né una promessa di guadagno. Nessun sistema di progressione, calcolatore o modello elimina la casualità degli eventi sportivi. Le scommesse sono riservate ai maggiorenni. Non finanziarle con crediti, prestiti o denaro necessario alle spese quotidiane. In pratica tieni conto delle regole del mercato, delle tasse, delle commissioni, dei limiti, degli annullamenti e delle regole su ritiri e interruzioni.",
  items: [
    {
      id:"arbitrage-betting", number:"01", title:"Arbitraggio sportivo",
      summary:"Come calcolare la ripartizione delle puntate quando bookmaker diversi offrono quote differenti sullo stesso mercato.",
      sources:"[1], [2]",
      intro:"L'arbitraggio (surebet) si verifica quando quote diverse permettono di coprire tutti gli esiti possibili con una puntata totale inferiore alla vincita pareggiata. Il risultato si basa sul confronto dei prezzi, non sulla scelta del vincitore.",
      sections:[
        {title:"Condizione matematica",paragraphs:["In un mercato con un insieme completo di esiti che si escludono, somma gli inversi delle quote. Un risultato inferiore a 1 indica un potenziale arbitraggio."],formula:"Q = 1/O₁ + 1/O₂ + … + 1/Oₙ",note:"Condizione: Q < 1. O indica la quota decimale di un dato esito."},
        {title:"Ripartizione delle puntate",paragraphs:["Per pareggiare la vincita, dividi la puntata totale S in proporzione agli inversi delle quote."],formula:"Puntataᵢ = S × (1/Oᵢ) ÷ Q",note:"Ogni esito regolato correttamente dà circa la stessa vincita, S ÷ Q."},
        {title:"Esempio: una partita di tennis",paragraphs:["Un operatore offre 2.10 sul giocatore A, un altro 2.10 sul giocatore B. La somma degli inversi è 95,24%. Con un fondo di 1000 € punti 500 € per lato.","Una vincita di 1050 € significa 50 € in più della puntata totale, cioè il 5% prima dei costi e delle correzioni di regolamento."],table:{headers:["Esito","Quota","Puntata","Vincita lorda"],rows:[["Giocatore A","2.10","500 €","1050 €"],["Giocatore B","2.10","500 €","1050 €"]]}},
        {title:"Cosa può rovinare un sistema in apparenza sicuro?",bullets:["La quota può cambiare prima che la seconda scommessa sia accettata, e il calcolo iniziale non vale più.","Tutte le scommesse devono avere regole di regolamento compatibili. Differenze in caso di ritiro, walkover, supplementari o annullamento possono lasciare un esito senza copertura completa.","L'operatore può limitare o rifiutare la puntata. Tasse, commissioni, cambio valuta e limiti di pagamento possono assorbire il margine. Per questo Q inferiore a 1 è un segnale da verificare, non una garanzia automatica di guadagno: controlla la copertura completa del mercato, i regolamenti e l'accettazione di tutte le puntate."]}
      ],
      steps:["Trova lo stesso mercato presso più bookmaker e annota la quota più alta per ogni esito possibile.","Somma gli inversi delle quote e controlla che il totale sia inferiore a 1.","Confronta i regolamenti: ritiro, supplementari e annullamento devono essere trattati allo stesso modo.","Dividi la puntata, ricontrolla le quote e solo allora piazza tutte le scommesse."],
      pros:["Il risultato non dipende da chi vince, se tutti gli esiti sono coperti.","Non serve stimare le probabilità, basta confrontare le quote."],
      cons:["Le occasioni sono rare, piccole e spariscono in fretta.","Il bookmaker può limitare le puntate e le tasse spesso si portano via tutto il profitto."],
      takeaway:"L'arbitraggio richiede la copertura completa di tutti gli esiti possibili. La sola condizione matematica Q < 1 non elimina il rischio di cambio quota, le differenze di regolamento, i limiti e i costi."
    },
    {
      id:"martingale", number:"02", title:"Martingale",
      summary:"Un sistema di progressione che consiste nell'aumentare la puntata dopo una perdita, di solito raddoppiandola.",
      sources:"[3], [4]",
      intro:"La Martingala è uno degli schemi di puntata più noti. La logica è intuitiva: dopo una scommessa persa, la puntata successiva deve essere abbastanza alta perché una vincita copra le perdite precedenti e lasci un piccolo guadagno. Dopo una vincita il ciclo ricomincia.",
      sections:[
        {title:"Com'è la progressione classica?",paragraphs:["Con una puntata iniziale di 10 € e quota 2.00, ogni sconfitta raddoppia la puntata successiva. Vincere la quinta scommessa della serie di esempio recupera le perdite precedenti e lascia 10 € di guadagno sull'intero ciclo."],table:{headers:["Numero scommessa","Puntata","Risultato di esempio","Risultato totale dopo la scommessa"],rows:[["1","10 €","Persa","-10 €"],["2","20 €","Persa","-30 €"],["3","40 €","Persa","-70 €"],["4","80 €","Persa","-150 €"],["5","160 €","Vinta @ 2.00","+10 €"]]},note:"Con quota 2.00, vincere la quinta scommessa dà 160 € di guadagno netto su quella scommessa. Tolti 150 € di perdite precedenti, restano 10 € di guadagno sull'intero ciclo."},
        {title:"Perché raddoppiare non basta sempre?",paragraphs:["La variante classica funziona nel modo più semplice con quota 2.00. Con altre quote la puntata va calcolata, non raddoppiata meccanicamente. Se la perdita totale finora è L, il guadagno obiettivo del ciclo è G e la quota decimale della prossima scommessa è O, la puntata minima è:"],formula:"Nuova puntata = (L + G) ÷ (O − 1)",note:"La formula presuppone una scommessa singola senza costi aggiuntivi. Per esempio, dopo una perdita di 70 €, con quota 1.80 e obiettivo 10 €, la puntata necessaria è 100 €. Il semplice raddoppio dell'ultima puntata può quindi non recuperare le perdite."},
        {title:"Il limite maggiore: la dimensione del rischio",paragraphs:["La puntata cresce in modo esponenziale. Con una base di 10 €, i livelli successivi sono 10, 20, 40, 80, 160, 320 e 640 €. Alcune scommesse perse di fila possono assorbire molte volte la puntata iniziale. A questo si aggiungono i limiti dei bookmaker e il fatto che la partita successiva non è tenuta a finire come vuole il giocatore."]}
      ],
      steps:["Stabilisci il budget dell'intero ciclo e la puntata massima alla quale ti fermi.","Scegli una puntata iniziale piccola e calcola quante perdite di fila regge il budget.","Dopo una perdita calcola la nuova puntata con la formula, dopo una vincita torna a quella iniziale."],
      pros:["Una regola semplice, facile da capire.","Le brevi serie negative si chiudono con un piccolo profitto, se bastano budget e limite."],
      cons:["Una serie negativa più lunga può portarsi via tutto il budget.","Non migliora né le probabilità né la quota, quindi il margine del bookmaker agisce allo stesso modo."],
      takeaway:"La Martingala non aumenta la probabilità di vincere né il valore atteso della scommessa. Scambia piccoli risultati positivi frequenti con perdite più rare ma potenzialmente molto grandi. Un'alta riuscita su serie brevi non dimostra un vantaggio."
    },
    {
      id:"masaniello", number:"03", title:"Sistema Masaniello",
      summary:"Pianificazione di una serie di scommesse in base al budget, al numero di pronostici e alle vincite previste.",
      sources:"[5]",
      intro:"Masaniello è un metodo per pianificare le puntate in una serie chiusa di scommesse. Prima del ciclo si fissano budget, numero di pronostici, numero di vincite attese e un livello indicativo di quote. Su questa base si calcola un piano di puntate successive che dovrebbe portare al risultato previsto se le condizioni vengono rispettate.",
      sections:[
        {title:"Quali parametri bisogna fissare?",bullets:["Budget del ciclo – importo destinato solo a questa serie, da non integrare durante il percorso.","Numero di scommesse – quanti pronostici singoli e indipendenti compongono il ciclo.","Vincite previste – quante vincite servono per raggiungere l'obiettivo.","Quota media – prezzo approssimativo delle scommesse che verranno regolate nel ciclo.","Obiettivo economico – il risultato a cui il piano punta con la riuscita prevista."]},
        {title:"Esempio di pianificazione di una serie",paragraphs:["Consideriamo un budget di 600 €, una serie di 8 scommesse singole, 5 vincite previste e una quota media di 1.85. Questi dati sono l'input di una versione specifica del calcolatore Masaniello. Lo strumento stabilisce le puntate e, dopo ogni esito, ricalcola il resto del ciclo in base al saldo attuale e alle vincite ancora necessarie."],note:"Importante: Masaniello ha diverse implementazioni. Non esiste uno standard comune a tutti i calcolatori Masaniello. Le singole versioni possono definire in modo diverso l'obiettivo, la riserva di capitale e il ricalcolo delle puntate restanti. Non mescolare le regole di calcolatori diversi e non cambiare i parametri a metà ciclo."},
        {title:"Disciplina nell'esecuzione",paragraphs:["Nell'approccio classico le scommesse dovrebbero essere singole e regolate una dopo l'altra. Il pronostico successivo si gioca quando si conosce l'esito del precedente, perché il piano dipende dallo stato della serie. Unire più pronostici in una multipla cambia la struttura delle probabilità e può non adattarsi ai calcoli.","Conviene provare prima la versione scelta su dati storici o in un foglio di simulazione. Verifica come si comporta con sequenze diverse di vincite e perdite, non solo nello scenario previsto."]}
      ],
      steps:["Scegli un solo calcolatore Masaniello e non cambiarlo durante la serie.","Inserisci il budget, il numero di scommesse, le vincite attese e la quota media.","Piazza le scommesse una alla volta e ricalcola la puntata successiva dopo ogni risultato.","Fermati quando raggiungi le vincite previste o quando non sono più raggiungibili."],
      pros:["Fin dall'inizio si sa quanto si può perdere al massimo nella serie.","Ammette alcune perdite, se il numero totale di vincite torna."],
      cons:["Prevedere troppe vincite porta a perdere tutto il budget della serie.","Senza calcolatore è difficile da calcolare e le versioni seguono regole diverse."],
      takeaway:"Masaniello organizza la distribuzione delle puntate in una serie, ma non rende i pronostici più probabili. Il risultato dipende dalla qualità della selezione e dal realismo della riuscita e delle quote medie previste."
    },
    {
      id:"kelly-criterion", number:"04", title:"Criterio di Kelly",
      summary:"Un modello matematico che stabilisce la quota di capitale da destinare a una scommessa in base al vantaggio stimato.",
      sources:"[6], [7]",
      intro:"Il criterio di Kelly risponde non solo alla domanda «la scommessa ha valore atteso positivo?», ma anche a «quale parte del capitale disponibile destinarle?». L'obiettivo è massimizzare la crescita del capitale nel lungo periodo, supponendo che probabilità e quota siano stimate correttamente.",
      sections:[
        {title:"Formula per una scommessa a due esiti",paragraphs:["Per una scommessa semplificata a due esiti, la parte di capitale indicata dal Kelly pieno si calcola così:"],formula:"f = (p × O − 1) ÷ (O − 1)",note:"f – parte del bankroll; p – la tua probabilità di vincita; O – quota decimale. Se f è zero o negativo, il modello non indica un vantaggio positivo e, secondo questo metodo, la puntata è zero. La formula è una versione semplificata per una singola scommessa, senza posizioni simultanee e costi aggiuntivi."},
        {title:"Esempio numerico",paragraphs:["Supponiamo che la quota sia 2.10 e che il tuo modello stimi la probabilità di vincita al 55%. Con queste ipotesi il Kelly pieno indica circa il 14,1% del capitale attuale. Con un bankroll di 1000 € sarebbero circa 141 €. Mezzo Kelly significherebbe circa 70 €, un quarto di Kelly circa 35 €."],table:{headers:["Variante","Parte del capitale","Esempio per 1000 €"],rows:[["Kelly pieno","14,1%","141 €"],["Mezzo Kelly","7,05%","70 €"],["Un quarto di Kelly","3,53%","35 €"]]}},
        {title:"Perché si usa il Kelly frazionario?",paragraphs:["Il Kelly pieno è sensibile agli errori di probabilità. Se il modello sovrastima la probabilità di vincita, la puntata calcolata può essere decisamente troppo alta. Le varianti frazionarie limitano la volatilità e l'ampiezza dei cali, al costo di una crescita più lenta quando il vantaggio esiste davvero."]}
      ],
      steps:["Stima la tua probabilità di vincita prima di guardare la quota.","Inserisci probabilità e quota nella formula o nel calcolatore.","Se il risultato è negativo o pari a zero, non scommettere.","Punta la metà o un quarto dell'importo, perché la stima della probabilità può essere sbagliata."],
      pros:["La puntata cresce con il vantaggio e cala con il budget.","Dice chiaramente quando non scommettere."],
      cons:["Una stima troppo alta porta a una puntata eccessiva.","La puntata intera provoca forti oscillazioni del budget."],
      takeaway:"Kelly non crea un vantaggio: sfrutta un vantaggio che va prima stimato in modo affidabile. La parte più difficile non è calcolare la formula, ma verificare che la probabilità di partenza sia ben calibrata."
    },
    {
      id:"value-betting", number:"05", title:"Value Betting",
      summary:"Ricerca di scommesse in cui la tua stima della probabilità è superiore a quella implicita nella quota.",
      sources:"[8], [9]",
      intro:"Value betting non significa scegliere l'esito più probabile né cercare quote alte. Si tratta di trovare un prezzo migliore di quello che la probabilità reale giustificherebbe. Una scommessa può perdere ed essere stata comunque una buona decisione al momento della giocata, se il suo valore atteso era positivo.",
      sections:[
        {title:"Come si calcola la soglia di pareggio?",paragraphs:["Per una quota decimale O, la probabilità necessaria per andare in pari in una scommessa semplice è 1/O. La tua stima p deve superare questa soglia perché la scommessa abbia valore atteso positivo prima di altri costi."],formula:"EV per 1 unità = p × O − 1",note:"Un EV positivo significa valore atteso positivo se p è stimato correttamente."},
        {title:"Esempio: quota 1.90",paragraphs:["La quota 1.90 corrisponde a una soglia grezza di circa 52,63%. Se la tua stima, ben calibrata, è del 56%, il valore atteso di una puntata di una unità è 0,56 × 1,90 − 1 = 0,064, cioè il 6,4% della puntata. È una media matematica su una lunga serie di scommesse simili, non il guadagno previsto da una singola partita."]},
        {title:"Margine del mercato e confronto quote",paragraphs:["Nei mercati con più esiti la somma degli inversi delle quote supera di solito il 100%. È il margine del bookmaker. Per questo non bisogna confrontare senza riflettere la propria probabilità con il valore grezzo 1/O e dimenticare gli altri esiti. È utile stimare le probabilità senza margine e confrontare i prezzi di operatori diversi.","Un buon processo di value betting richiede di registrare le previsioni prima della partita, valutare la calibrazione del modello, controllare la quota di chiusura e analizzare i risultati su un campione ampio. Una singola scommessa vinta non conferma un vantaggio, e una serie negativa da sola non smentisce un modello ben costruito."]}
      ],
      steps:["Valuta la probabilità dell'esito in base ai dati, non alla simpatia.","Moltiplicala per la quota e sottrai 1. Un risultato sopra lo zero indica valore.","Confronta le quote di più bookmaker e scegli la più alta.","Annota ogni scommessa con la tua stima e verificala su molte partite."],
      pros:["Si basa sul prezzo della scommessa, non sull'intuito.","Le proprie stime si possono verificare e migliorare."],
      cons:["Se la stima è sbagliata, il valore è solo apparente.","Le lunghe serie negative capitano anche con buone stime."],
      takeaway:"Il value è il rapporto tra probabilità e prezzo, non un'etichetta per un pronostico specifico. Senza un modello di probabilità affidabile il «value» resta solo una supposizione."
    },
    {
      id:"bankroll-management", number:"06", title:"Gestione del bankroll",
      summary:"Regole per separare il budget di gioco, controllare le puntate e limitare il rischio delle serie negative.",
      sources:"[10], [11]",
      intro:"Il bankroll è una somma destinata in anticipo alle scommesse. Gestirlo significa pianificare le puntate in modo che un singolo pronostico sbagliato o una breve serie negativa non mettano fine a tutta l'attività. Non è un modo per ottenere un vantaggio sulla quota, ma un sistema di controllo dell'esposizione.",
      sections:[
        {title:"Regole di base",bullets:["Separa il bankroll dal denaro per bollette, affitto, risparmi e altri impegni. Non integrarlo dopo una perdita.","Fissa il budget massimo e il limite di perdita per sessione o giorno prima di iniziare.","Definisci un'unità (unit), ad esempio l'1% di un bankroll di esempio. Così è più facile confrontare puntate e risultati tra periodi diversi.","Non aumentare la puntata per «recuperare» una perdita precedente. L'esito della scommessa precedente non migliora le possibilità della successiva.","Tieni un registro: data, mercato, quota, puntata, esito, fonte della previsione ed eventuale variazione della quota.","Osserva non solo il guadagno, ma anche il volume, lo yield, il ROI, il calo massimo del capitale e la qualità delle previsioni."]},
        {title:"Esempio di unità",paragraphs:["Se il bankroll di esempio è 1000 € e l'unità è l'1%, un'unità vale 10 €. Una scommessa da 2 units significa 20 €. Nel modello percentuale la puntata si ricalcola quando cambia il saldo; con puntata fissa resta uguale finché il giocatore non cambia piano."],table:{headers:["Misura","Cosa mostra?"],rows:[["Unit","L'unità standard di puntata, che facilita i confronti."],["ROI / yield","Il rapporto tra risultato netto e totale puntato."],["Drawdown","Il calo del capitale da un massimo precedente a un minimo successivo."],["CLV","Se la quota ottenuta al momento della scommessa era migliore di quella di chiusura."]]}}
      ],
      pros:["Una sconfitta non mette fine a tutto.","È più facile valutare i risultati perché le puntate sono confrontabili."],
      cons:["Non trasforma i pronostici deboli in buoni.","Richiede di seguire il piano anche dopo una perdita."],
      takeaway:"Una buona gestione del bankroll non garantisce un guadagno, ma aiuta a superare la volatilità senza aumentare il rischio in modo caotico. Se perdere la somma stabilita fosse un problema, non dovrebbe essere destinata alle scommesse."
    },
    {
      id:"dutching", number:"07", title:"Dutching",
      summary:"Distribuire un fondo su più esiti scelti in modo che ognuno dia una vincita simile.",
      sources:"[12]",
      intro:"Il dutching consiste nel piazzare più scommesse su selezioni diverse dello stesso mercato. Invece di puntare lo stesso importo su ognuna, le puntate si adattano alle quote. L'obiettivo è pareggiare la vincita lorda se vince una qualsiasi delle opzioni scelte.",
      sections:[
        {title:"Formula per dividere la puntata",paragraphs:["La puntata totale si divide tra le selezioni scelte in proporzione inversa alle loro quote."],formula:"Puntataᵢ = S × (1/Oᵢ) ÷ Σ(1/O)",note:"S – budget totale; Oᵢ – quota della selezione scelta."},
        {title:"Esempio: tre esiti scelti",paragraphs:["Nel mercato del vincitore del torneo scegli tre persone con quote 2.50, 3.50 e 4.50. Il fondo totale è 120 €. Il calcolatore di dutching lo dividerà all'incirca così:"],table:{headers:["Selezione","Quota","Puntata","Vincita lorda"],rows:[["A","2.50","52,87 €","132,18 €"],["B","3.50","37,76 €","132,16 €"],["C","4.50","29,37 €","132,17 €"],["Totale","—","120,00 €","circa 132,17 €"]]},note:"Se vince una delle tre persone scelte, la vincita sarà simile a prescindere da quale. Se vince qualcuno fuori dalla lista, tutte e tre le scommesse possono perdere."},
        {title:"Dutching e arbitraggio",paragraphs:["Il dutching non è automaticamente una surebet. Pareggiare le vincite tra le selezioni scelte non copre gli esiti non giocati. Solo quando l'insieme comprende tutti gli esiti possibili e la somma degli inversi delle quote è inferiore a 1 può essere soddisfatta la condizione di arbitraggio."]}
      ],
      steps:["Scegli il mercato e gli esiti che vuoi coprire.","Somma gli inversi delle loro quote. Un totale sotto 1 dà profitto se uno di essi si verifica.","Dividi la somma secondo la formula e piazza tutte le scommesse insieme."],
      pros:["Basta che si verifichi uno degli esiti scelti.","L'incasso è simile qualunque sia quello che si verifica."],
      cons:["Un esito fuori dalla tua lista fa perdere tutta la somma.","Ogni esito aggiunto riduce il profitto."],
      takeaway:"Il dutching aiuta a distribuire il budget su più scenari, ma non aumenta la probabilità che uno di essi si verifichi. Controlla prima se copri tutto il mercato o solo gli esiti scelti."
    },
    {
      id:"dalembert-system", number:"08", title:"Sistema D’Alembert",
      summary:"Una progressione più morbida: dopo una perdita la puntata sale di un'unità, dopo una vincita scende di una.",
      sources:"[13]",
      intro:"D’Alembert è un sistema progressivo che, a differenza della Martingala, non raddoppia l'importo dopo ogni sconfitta. I cambiamenti sono lineari: una perdita alza la puntata di un'unità e una vincita la abbassa di un'unità. Di solito si descrive per mercati con quote vicine a 2.00.",
      sections:[
        {title:"Come funziona la regola",bullets:["Fissa il valore di un'unità e inizia puntando un'unità.","Dopo una perdita aumenta la puntata successiva di un'unità.","Dopo una vincita riduci la puntata successiva di un'unità, ma non scendere sotto il minimo previsto dal piano.","Prima di iniziare, fissa il limite della puntata massima e la perdita massima dell'intera sessione."]},
        {title:"Esempio con un'unità di 5 €",table:{headers:["Evento","Puntata giocata","Puntata successiva"],rows:[["Start","5 €","—"],["Persa","5 €","10 €"],["Persa","10 €","15 €"],["Vittoria","15 €","10 €"],["Vittoria","10 €","5 €"]]},note:"È solo una variante di esempio. Le descrizioni del sistema trattano in modo diverso il pareggio, il raggiungimento dell'obiettivo e la puntata minima. Conviene adottare una versione e non cambiarla lungo il percorso."}
      ],
      pros:["Le puntate crescono più lentamente che nella Martingala.","La puntata successiva si calcola facilmente a mente."],
      cons:["Dopo una serie negativa punti sempre di più, anche se la probabilità non è cambiata.","Non elimina il margine del bookmaker, quindi non cambia il risultato nel lungo periodo."],
      takeaway:"D’Alembert mette ordine nei cambi di puntata, ma non migliora la qualità della selezione. Il risultato finale dipende sempre da probabilità, quote e costi."
    },
    {
      id:"fibonacci-system", number:"09", title:"Sistema Fibonacci",
      summary:"Una progressione basata su una successione in cui ogni numero è la somma dei due precedenti.",
      sources:"[14], [15]",
      intro:"Il sistema Fibonacci usa la successione 1, 1, 2, 3, 5, 8, 13, 21 e così via. La puntata si moltiplica per un'unità fissa e, dopo l'esito della scommessa, ci si sposta lungo la successione. Nella variante più diffusa si avanza di un posto dopo una perdita e si torna indietro di due dopo una vincita.",
      sections:[
        {title:"Esempio di sequenza di puntate",table:{headers:["Posizione nella successione","Valore","Puntata con un'unità di 5 €"],rows:[["1","1","5 €"],["2","1","5 €"],["3","2","10 €"],["4","3","15 €"],["5","5","25 €"],["6","8","40 €"],["7","13","65 €"]]}},
        {title:"Come spostarsi lungo la successione?",bullets:["Dopo una perdita avanza di una posizione a destra: la puntata successiva aumenta.","Dopo una vincita torna indietro di due posizioni: di solito la puntata successiva diminuisce.","Se sei all'inizio della successione, stabilisci in anticipo una regola che impedisca di scendere sotto la prima posizione.","Esistono varianti con posizione iniziale, passi indietro dopo la vincita e condizione di fine sessione diversi. Quando confronti i risultati, controlla quale versione esatta descrive il calcolatore o l'autore."]},
        {title:"Cosa offre Fibonacci e cosa no?",paragraphs:["Le puntate crescono più lentamente che nella Martingala classica, ma in una lunga serie negativa gli importi diventano comunque alti. La successione non prevede l'esito della prossima partita e non cambia il vantaggio del bookmaker. Anche diverse vincite possono non recuperare subito le perdite precedenti."]}
      ],
      pros:["Le puntate derivano direttamente dalla sequenza, senza altri calcoli.","Le puntate crescono più lentamente che raddoppiando."],
      cons:["In una serie negativa più lunga le puntate diventano comunque alte.","Una vincita di solito non recupera le perdite precedenti."],
      takeaway:"La successione di Fibonacci è una regola per cambiare la puntata, non un modello di probabilità. Non confondere la regolarità matematica della successione con la prevedibilità dei risultati sportivi."
    },
    {
      id:"hedging", number:"10", title:"Hedging",
      summary:"Protezione di una scommessa esistente con un'altra puntata sull'esito opposto.",
      sources:"[2], [16]",
      intro:"L'hedging consiste nell'aprire una posizione aggiuntiva che limita l'effetto di un esito sfavorevole della scommessa originale. Può servire a bloccare un guadagno, ridurre una possibile perdita o limitare la volatilità. Nello sport significa di solito puntare sull'esito opposto dopo un cambio delle quote o della situazione in campo.",
      sections:[
        {title:"Esempio di copertura di due esiti",paragraphs:["Supponiamo di aver puntato inizialmente 100 € sulla vittoria del giocatore A a quota 2.50. Più tardi si può puntare sul giocatore B a quota 1.80. Per pareggiare il risultato netto nei due scenari, la puntata di copertura è:"],formula:"H = S × O₁ ÷ O₂",note:"S – puntata originale; O₁ – quota della prima scommessa; O₂ – quota dell'esito opposto. In questo esempio H = 100 × 2.50 ÷ 1.80, cioè circa 138,89 €. Con due esiti, regole di regolamento identiche e senza costi aggiuntivi, il risultato netto sarà di circa 11,11 € chiunque vinca."}, 
        {title:"Risultato nei due scenari",table:{headers:["Scenario","Prima scommessa","Hedge","Risultato totale"],rows:[["Vince A","+150 €","−138,89 €","+11,11 €"],["Vince B","−100 €","+111,11 €","+11,11 €"]]}},
        {title:"Quando ha senso un hedge?",paragraphs:["La copertura può essere razionale quando è cambiata la valutazione del rischio, la scommessa originale è diventata una parte troppo grande del capitale o è possibile limitare la perdita a un livello accettabile. Non deve per forza pareggiare del tutto i risultati: un hedge parziale può solo attenuare gli scenari estremi.","Bisogna considerare la commissione dell'exchange, le tasse, le differenze di cambio, i limiti, la possibile mancata accettazione della scommessa e le regole specifiche di regolamento. Il cash-out offerto dal bookmaker non equivale necessariamente a una copertura fatta da soli alla quota di mercato."]}
      ],
      steps:["Controlla quanto puoi vincere e perdere con la prima scommessa.","Trova la quota attuale dell'esito opposto e calcola la puntata con la formula.","Confronta il risultato con l'offerta di cash-out e decidi se coprire tutto o solo una parte."],
      pros:["Permette di bloccare un profitto o ridurre una perdita prima della fine della partita.","Decidi tu quale parte coprire."],
      cons:["Paghi il margine una seconda volta, quindi rinunci a una parte della possibile vincita.","La quota dell'esito opposto può sparire o scendere prima che tu riesca a puntare."],
      takeaway:"L'hedging è uno strumento per gestire una posizione aperta. Non sempre aumenta il guadagno atteso: spesso scambia parte della possibile vincita con una volatilità minore o una perdita limitata."
    },
    {
      id:"oscars-grind", number:"11", title:"Oscar’s Grind",
      summary:"Una progressione che aumenta la puntata dopo una vincita e di solito la mantiene uguale dopo una perdita.",
      sources:"[17]",
      intro:"Oscar’s Grind è un sistema associato a scommesse con vincita vicina a 1:1. A differenza della Martingala non alza la puntata dopo ogni sconfitta. L'aumento arriva dopo una vincita, e l'idea di base è raggiungere un piccolo obiettivo di sessione fissato in anticipo.",
      sections:[
        {title:"Regole di base",bullets:["Fissa il budget della sessione, la dimensione dell'unità e il guadagno obiettivo, ad esempio un'unità.","Inizia con una puntata di un'unità.","Dopo una perdita o un pareggio ripeti la stessa puntata.","Dopo una vincita aumenta la puntata successiva di un'unità.","Termina la sessione quando raggiungi l'obiettivo; se la vincita successiva lo superasse, in alcune versioni la puntata si riduce all'importo necessario."]},
        {title:"Breve esempio",paragraphs:["Con un'unità di 10 € inizi da 10 €. Se perdi la prima scommessa, la puntata successiva resta di 10 €. Quando vinci la scommessa seguente a quota 2.00, il risultato del ciclo torna a zero. Nella variante con obiettivo +10 € la scommessa successiva può essere limitata a 10 €, così una vincita chiude la sessione al livello previsto."]},
        {title:"Quando il sistema è in difficoltà?",paragraphs:["In una lunga sequenza di sconfitte il capitale cala poco a poco, anche se la puntata non sale. Se arriva una serie di vincite la progressione può accelerare, ma una sconfitta successiva con una puntata più alta può cancellare gran parte dei progressi. Il metodo è anche sensibile a quote lontane da 2.00."]}
      ],
      pros:["Dopo una perdita la puntata non aumenta.","La sessione ha un obiettivo chiaro e piccolo, e una fine."],
      cons:["Una perdita con la puntata aumentata cancella diverse vincite precedenti.","La sessione può durare molto a lungo senza raggiungere l'obiettivo."],
      takeaway:"Oscar’s Grind limita la crescita delle puntate dopo le perdite rispetto alla Martingala, ma non garantisce un guadagno di sessione. Il risultato dipende sempre dalla probabilità e dal prezzo della scommessa."
    },
    {
      id:"late-goals", number:"12", title:"Gol nel finale",
      summary:"Analisi dei mercati sul prossimo gol e sul totale dei gol negli ultimi minuti.",
      sources:"[18], [19]",
      intro:"Le scommesse sui gol nel finale sfruttano i cambi di ritmo e tattica che possono comparire verso la fine della partita. La squadra in svantaggio rischia spesso di più, mentre quella in vantaggio può chiudersi in difesa o cercare il contropiede. Questo non significa però che ogni partita diventi automaticamente più ricca di gol col passare del tempo.",
      sections:[
        {title:"Valuta prima la situazione, non solo il minuto",bullets:["Risultato e contesto di classifica: il pareggio conviene, una delle squadre deve vincere, il punteggio complessivo obbliga ad attaccare?","Qualità delle occasioni: tiri in porta, occasioni nitide, ingressi in area e palle inattive sono più utili del semplice numero di attacchi.","Cambi tattici: sostituzioni offensive, schieramento con più attaccanti, pressing o, al contrario, difesa bassa e perdita di tempo.","Eventi della partita: cartellino rosso, infortunio di un difensore chiave, cambio del portiere, stanchezza e durata del recupero.","Profilo delle squadre: ritmo di gioco, qualità della panchina, modo di difendere il vantaggio e tendenza a creare o concedere occasioni nel finale."]},
        {title:"Schema pratico di osservazione",steps:["Prima della partita definisci il profilo di base delle due squadre: ritmo, gol, qualità di attacco e difesa, reazione al vantaggio e situazione della rosa.","Durante la partita valuta se l'andamento conferma le ipotesi iniziali. Non dare per scontato che il solo possesso palla significhi un pericolo reale.","Confronta la tua stima della probabilità del prossimo gol con la quota disponibile in quel momento, considerando il tempo rimasto e il margine.","Lascia perdere la scommessa se non hai dati sufficienti o se la quota riflette già il vantaggio osservato."]},
        {title:"Perché serve prudenza?",paragraphs:["Gli studi statistici sulle partite di calcio indicano che l'intensità dei gol cambia nel tempo e dipende anche dal punteggio e dalla forza delle squadre. La squadra in svantaggio può aumentare la pressione nel finale, ma quella in vantaggio può anche chiudere bene la partita. Le quote live vengono aggiornate proprio per riflettere l'evolversi del gioco."]}
      ],
      pros:["Decidi in base a ciò che succede in campo.","Puoi aspettare e non scommettere se la partita non conferma le tue ipotesi."],
      cons:["Le quote live cambiano in fretta e di solito hanno un margine più alto.","È facile scommettere di fretta, spinti dall'emozione e dal tempo."],
      takeaway:"Non puntare su «un gol perché è l'80° minuto». Cerca un motivo concreto per cui il prossimo gol sia più probabile di quanto indichi la quota attuale. Nessun vantaggio, nessuna scommessa."
    },
    {
      id:"underdog-betting", number:"13", title:"Underdog",
      summary:"Come cercare valore dalla parte di un giocatore o di una squadra sottovalutati, invece di giocare contro il favorito solo per la sorpresa.",
      sources:"[9], [20]",
      intro:"Un underdog è un giocatore o una squadra che il mercato considera meno probabile vincitore. Una quota più alta indica una probabilità implicita più bassa, ma da sola non rende interessante la scommessa. Il valore compare solo quando la probabilità reale dell'outsider è più alta di quanto suggerisca il prezzo disponibile.",
      sections:[
        {title:"Esempio: un outsider a quota 3.40",paragraphs:["La quota 3.40 corrisponde a una soglia semplice di pareggio di circa 29,41%. Se un modello solido stima la probabilità di vittoria al 32%, il valore atteso semplificato è 0,32 × 3.40 − 1 = 0,088, cioè l'8,8% della puntata. Questo non significa che l'outsider vincerà una partita specifica, ma solo che il prezzo può essere conveniente se la probabilità è stimata correttamente."]},
        {title:"Cosa controllare prima di scegliere un underdog?",bullets:["Confronto di stili: l'outsider ha gli strumenti per neutralizzare i punti forti del favorito?","Situazione della rosa e fisica: infortuni, squalifiche, stanchezza, viaggi e poco riposo.","Condizioni di gioco: superficie, meteo, impianto coperto o stadio, altitudine e caratteristiche del luogo.","Forma misurata dalla qualità del gioco, non solo dal bilancio di vittorie e sconfitte.","Motivazione e calendario: priorità della squadra, turnover e importanza della partita successiva.","Movimento della quota e differenze tra operatori: il prezzo è interessante rispetto al mercato o sembra solo alto?"]},
        {title:"La trappola della quota alta",paragraphs:["Una quota alta è allettante perché una sola vincita può portare una grande somma. Tuttavia parte degli outsider è valutata correttamente, e alcuni possono persino essere sottovalutati dal mercato per la popolarità delle scommesse sui favoriti. In letteratura si descrive anche il favourite–longshot bias: in alcuni mercati le quote molto alte sono relativamente meno convenienti per il giocatore di quelle più basse. Questo non significa che ogni underdog sia una cattiva scelta: bisogna valutare prezzo e probabilità."]}
      ],
      steps:["Stima la probabilità della parte più debole prima di guardare la quota.","Confrontala con la soglia di convenienza, cioè 1 diviso la quota.","Cerca un motivo concreto del vantaggio: stile di gioco, formazione, stanchezza o superficie.","Punta meno che su un favorito, perché le perdite saranno frequenti."],
      pros:["Una vincita può coprire più perdite.","La popolarità del favorito a volte fa salire la quota dell'avversario."],
      cons:["La maggior parte di queste scommesse perde, quindi le serie negative sono lunghe.","Le quote molto alte sono spesso meno convenienti di quanto sembri."],
      takeaway:"Non cercare la sorpresa. Cerca una situazione in cui la quota dell'outsider sia più alta di quanto dovrebbe secondo una stima indipendente e ben calibrata. Questo approccio richiede selettività e disponibilità a saltare la maggior parte delle partite."
    }
  ]
};