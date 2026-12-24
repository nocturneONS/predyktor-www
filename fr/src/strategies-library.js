/* Owltips — biblioteka poradników edukacyjnych. Treść opracowana na podstawie dokumentu Owltips. */
window.OWLTIPS_STRATEGIES = {
  disclaimer: "Ce contenu est exclusivement éducatif. Les exemples chiffrés ne sont ni une prévision de résultats ni une promesse de gain. Aucun système de progression, calculateur ou modèle ne supprime le caractère aléatoire des événements sportifs. Les paris sont réservés aux majeurs. Ne les financez pas par un crédit, un prêt ou de l'argent nécessaire aux dépenses courantes. En pratique, tenez compte des règles du marché, des taxes, des commissions, des limites, des annulations et des règles sur les abandons et les interruptions de jeu.",
  items: [
    {
      id:"arbitraz-bukmacherski", number:"01", title:"Arbitrage de paris",
      summary:"Comment répartir les mises quand plusieurs bookmakers proposent des cotes différentes sur le même marché.",
      sources:"[1], [2]",
      intro:"L'arbitrage (surebet) apparaît quand des cotes différentes permettent de couvrir tous les résultats possibles avec une mise totale inférieure au paiement égalisé. Le résultat repose sur la comparaison des prix, pas sur le choix du vainqueur.",
      sections:[
        {title:"Condition mathématique",paragraphs:["Pour un marché avec un ensemble complet de résultats qui s'excluent, additionnez les inverses des cotes. Un résultat inférieur à 1 indique un arbitrage potentiel."],formula:"Q = 1/O₁ + 1/O₂ + … + 1/Oₙ",note:"Condition : Q < 1. O désigne la cote décimale d'un résultat donné."},
        {title:"Répartition des mises",paragraphs:["Pour égaliser le paiement, répartissez la mise totale S proportionnellement aux inverses des cotes."],formula:"Miseᵢ = S × (1/Oᵢ) ÷ Q",note:"Chaque résultat correctement réglé donne à peu près le même paiement, S ÷ Q."},
        {title:"Exemple : un match de tennis",paragraphs:["Un opérateur propose 2.10 sur le joueur A, un autre 2.10 sur le joueur B. La somme des inverses est de 95,24%. Avec une cagnotte de 1000 €, vous misez 500 € de chaque côté.","Un paiement de 1050 € représente 50 € de plus que la mise totale, soit 5% avant les coûts et les corrections de règlement."],table:{headers:["Résultat","Cote","Mise","Paiement brut"],rows:[["Joueur A","2.10","500 €","1050 €"],["Joueur B","2.10","500 €","1050 €"]]}},
        {title:"Qu'est-ce qui peut gâcher un système en apparence sûr ?",bullets:["La cote peut changer avant l'acceptation du second pari, et le calcul initial ne tient plus.","Tous les paris doivent avoir des règles de règlement compatibles. Des différences en cas d'abandon, de walkover, de prolongation ou d'annulation peuvent laisser un résultat sans couverture complète.","L'opérateur peut limiter ou refuser la mise. Les taxes, commissions, frais de change et limites de paiement peuvent absorber la marge. Un Q inférieur à 1 est donc un signal à vérifier, pas une garantie automatique de gain : contrôlez la couverture complète du marché, les règlements et l'acceptation de toutes les mises."]}
      ],
      takeaway:"L'arbitrage exige la couverture complète de tous les résultats possibles. La condition mathématique Q < 1 n'élimine pas à elle seule le risque de changement de cote, les différences de règlement, les limites ni les coûts."
    },
    {
      id:"martingale", number:"02", title:"Martingale",
      summary:"Un système de progression qui consiste à augmenter la mise après une perte, le plus souvent en la doublant.",
      sources:"[3], [4]",
      intro:"La Martingale est l'un des systèmes de mise les plus connus. Sa logique est intuitive : après un pari perdu, la mise suivante doit être assez élevée pour qu'un gain couvre les pertes précédentes et laisse un petit bénéfice. Après un gain, le cycle recommence.",
      sections:[
        {title:"À quoi ressemble la progression classique ?",paragraphs:["Avec une mise de départ de 10 € et une cote de 2.00, chaque défaite double la mise suivante. Un gain au cinquième pari de la série d'exemple récupère les pertes précédentes et laisse 10 € de bénéfice sur tout le cycle."],table:{headers:["Numéro du pari","Mise","Résultat d'exemple","Résultat total après le pari"],rows:[["1","10 €","Perdu","-10 €"],["2","20 €","Perdu","-30 €"],["3","40 €","Perdu","-70 €"],["4","80 €","Perdu","-150 €"],["5","160 €","Gagné @ 2.00","+10 €"]]},note:"Avec une cote de 2.00, un gain au cinquième pari rapporte 160 € nets sur ce pari. Après déduction de 150 € de pertes antérieures, il reste 10 € de bénéfice sur tout le cycle."},
        {title:"Pourquoi doubler ne suffit-il pas toujours ?",paragraphs:["La version classique fonctionne le plus simplement avec une cote de 2.00. Avec d'autres cotes, il faut calculer la mise et non la doubler mécaniquement. Si la perte totale est L, le bénéfice visé du cycle G et la cote décimale du pari suivant O, la mise minimale est :"],formula:"Nouvelle mise = (L + G) ÷ (O − 1)",note:"La formule suppose un pari simple, sans coûts supplémentaires. Par exemple, après une perte de 70 €, avec une cote de 1.80 et un objectif de 10 €, la mise nécessaire est de 100 €. Doubler simplement la dernière mise peut donc ne pas récupérer les pertes."},
        {title:"La plus grande limite : l'ampleur du risque",paragraphs:["La mise croît de façon exponentielle. Avec une base de 10 €, les niveaux suivants sont 10, 20, 40, 80, 160, 320 et 640 €. Quelques paris perdus d'affilée peuvent absorber plusieurs fois la mise initiale. S'y ajoutent les limites des bookmakers et le fait que le match suivant n'a aucune obligation de tourner en faveur du joueur."]}
      ],
      takeaway:"La Martingale n'augmente ni la probabilité de réussite ni l'espérance d'un pari. Elle échange de petits résultats positifs fréquents contre des pertes plus rares mais potentiellement très lourdes. Une forte réussite sur de courtes séries ne prouve pas un avantage."
    },
    {
      id:"masaniello", number:"03", title:"Système Masaniello",
      summary:"Planifier une série de paris selon le budget, le nombre de pronostics et le nombre de réussites prévu.",
      sources:"[5]",
      intro:"Masaniello est une méthode de planification des mises dans une série fermée de paris. Avant le cycle, on fixe le budget, le nombre de pronostics, le nombre de gains attendus et un niveau approximatif de cotes. On en déduit un plan de mises successives censé mener au résultat visé si les conditions sont remplies.",
      sections:[
        {title:"Quels paramètres faut-il fixer ?",bullets:["Budget du cycle – montant réservé à cette seule série, à ne pas compléter en cours de route.","Nombre de paris – combien de pronostics simples et indépendants composent le cycle.","Nombre de réussites prévu – combien de gains sont nécessaires pour atteindre l'objectif.","Cote moyenne – prix approximatif des paris qui seront réglés dans le cycle.","Objectif financier – le résultat visé par le plan avec le taux de réussite retenu."]},
        {title:"Exemple de planification d'une série",paragraphs:["Prenons un budget de 600 €, une série de 8 paris simples, une hypothèse de 5 réussites et une cote moyenne de 1.85. Ces données alimentent une version précise du calculateur Masaniello. L'outil fixe les mises et, après chaque règlement, recalcule le reste du cycle d'après le solde actuel et le nombre de réussites encore nécessaires."],note:"Important : il existe plusieurs versions de Masaniello. Il n'y a pas de norme commune à tous les calculateurs Masaniello. Chacun peut définir autrement l'objectif, la réserve de capital et le recalcul des mises restantes. Ne mélangez pas les règles de calculateurs différents et ne changez pas les paramètres au milieu du cycle."},
        {title:"Discipline d'exécution",paragraphs:["Dans l'approche classique, les paris doivent être simples et réglés l'un après l'autre. On joue le pronostic suivant une fois le résultat du précédent connu, car le plan dépend de l'état de la série. Combiner plusieurs pronostics change la structure des probabilités et peut ne pas convenir aux calculs.","Mieux vaut d'abord tester la version choisie sur des données historiques ou dans une feuille de simulation. Vérifiez son comportement avec différentes suites de réussites et d'échecs, pas seulement dans le scénario prévu."]}
      ],
      takeaway:"Masaniello organise la répartition des mises dans une série, mais ne rend pas les pronostics plus probables. Le résultat dépend de la qualité de la sélection et du réalisme du taux de réussite et des cotes moyennes retenus."
    },
    {
      id:"kryterium-kellyego", number:"04", title:"Critère de Kelly",
      summary:"Un modèle mathématique qui détermine la part du capital à miser selon l'avantage estimé.",
      sources:"[6], [7]",
      intro:"Le critère de Kelly ne répond pas seulement à la question « le pari a-t-il une espérance positive ? », mais aussi à « quelle part du capital disponible y consacrer ? ». Son but est de maximiser la croissance du capital à long terme, en supposant que la probabilité et la cote sont bien estimées.",
      sections:[
        {title:"Formule pour un pari à deux issues",paragraphs:["Pour un pari simplifié à deux issues, la part du capital indiquée par le Kelly complet se calcule ainsi :"],formula:"f = (p × O − 1) ÷ (O − 1)",note:"f – part de la bankroll ; p – votre probabilité de gain ; O – cote décimale. Si f est nul ou négatif, le modèle n'indique aucun avantage positif et, selon cette méthode, la mise est nulle. La formule est une version simplifiée pour un seul pari, sans positions simultanées ni coûts supplémentaires."},
        {title:"Exemple chiffré",paragraphs:["Supposons une cote de 2.10 et un modèle qui estime vos chances de gain à 55%. Avec ces hypothèses, le Kelly complet indique environ 14,1% du capital actuel. Pour une bankroll de 1000 €, cela ferait environ 141 €. Un demi-Kelly donnerait environ 70 €, un quart de Kelly environ 35 €."],table:{headers:["Variante","Part du capital","Exemple pour 1000 €"],rows:[["Kelly complet","14,1%","141 €"],["Demi-Kelly","7,05%","70 €"],["Quart de Kelly","3,53%","35 €"]]}},
        {title:"Pourquoi utiliser un Kelly fractionné ?",paragraphs:["Le Kelly complet est sensible aux erreurs de probabilité. Si le modèle surestime les chances de gain, la mise calculée peut être nettement trop élevée. Les variantes fractionnées limitent la volatilité et l'ampleur des baisses, au prix d'une croissance plus lente quand l'avantage existe vraiment."]}
      ],
      takeaway:"Kelly ne crée pas d'avantage : il exploite un avantage qu'il faut d'abord estimer de façon fiable. Le plus difficile n'est pas de calculer la formule, mais de vérifier que la probabilité de départ est bien calibrée."
    },
    {
      id:"value-betting", number:"05", title:"Value Betting",
      summary:"Chercher des paris où votre estimation de la probabilité est supérieure à celle qu'implique la cote.",
      sources:"[8], [9]",
      intro:"Le value betting ne consiste pas à choisir le résultat le plus probable ni à chercher de grosses cotes. Il s'agit de trouver un prix plus avantageux que ne le justifie la probabilité réelle. Un pari peut perdre et rester une bonne décision au moment où il a été pris, si son espérance était positive.",
      sections:[
        {title:"Comment calculer le seuil de rentabilité ?",paragraphs:["Pour une cote décimale O, la probabilité nécessaire pour atteindre l'équilibre sur un pari simple est de 1/O. Votre estimation p doit dépasser ce seuil pour que l'espérance soit positive avant les autres coûts."],formula:"EV pour 1 unité = p × O − 1",note:"Une EV positive signifie une espérance positive si p est bien estimé."},
        {title:"Exemple : cote de 1.90",paragraphs:["Une cote de 1.90 correspond à un seuil brut d'environ 52,63%. Si votre estimation, bien calibrée, est de 56%, l'espérance d'une mise d'une unité est de 0,56 × 1,90 − 1 = 0,064, soit 6,4% de la mise. C'est une moyenne mathématique sur une longue série de paris semblables, pas le gain attendu sur un seul match."]},
        {title:"Marge du marché et comparaison des cotes",paragraphs:["Sur les marchés à plusieurs issues, la somme des inverses des cotes dépasse généralement 100%. C'est la marge du bookmaker. Ne comparez donc pas sans réfléchir votre probabilité à la valeur brute 1/O en oubliant les autres issues. Il est utile d'estimer les probabilités hors marge et de comparer les prix de plusieurs opérateurs.","Une bonne démarche de value betting demande d'enregistrer les prévisions avant le match, d'évaluer la calibration du modèle, de vérifier la cote de clôture et d'analyser les résultats sur un grand échantillon. Un seul pari gagné ne confirme pas un avantage, et une série de défaites n'invalide pas à elle seule un modèle bien construit."]}
      ],
      takeaway:"La value est un rapport entre probabilité et prix, pas une étiquette attachée à un pronostic. Sans modèle de probabilité fiable, la « value » reste une simple supposition."
    },
    {
      id:"zarzadzanie-bankrollem", number:"06", title:"Gestion de la bankroll",
      summary:"Règles pour isoler le budget de jeu, contrôler les mises et limiter le risque des séries de pertes.",
      sources:"[10], [11]",
      intro:"La bankroll est une somme réservée à l'avance aux paris. La gérer consiste à planifier les mises pour qu'un pronostic perdu ou une courte série de défaites ne mette pas fin à toute l'activité. Ce n'est pas un moyen d'obtenir un avantage sur la cote, mais un système de contrôle de l'exposition.",
      sections:[
        {title:"Règles de base",bullets:["Séparez la bankroll de l'argent des factures, du loyer, de l'épargne et des autres obligations. Ne la complétez pas après une perte.","Fixez le budget maximal et la limite de perte par session ou par jour avant de commencer.","Définissez une unité (unit), par exemple 1% d'une bankroll d'exemple. Il est ainsi plus facile de comparer mises et résultats d'une période à l'autre.","N'augmentez pas la mise pour « récupérer » une perte. Le résultat du pari précédent n'améliore pas les chances du suivant.","Tenez un registre : date, marché, cote, mise, résultat, source de la prévision et éventuel changement de cote.","Suivez non seulement le bénéfice, mais aussi le volume, le yield, le ROI, la baisse maximale du capital et la qualité des prévisions."]},
        {title:"Exemple d'unité",paragraphs:["Si la bankroll d'exemple est de 1000 € et l'unité de 1%, une unité vaut 10 €. Un pari de 2 units représente 20 €. Dans un modèle en pourcentage, la mise est recalculée quand le solde change ; avec une mise fixe, elle reste la même jusqu'à ce que le joueur modifie son plan."],table:{headers:["Mesure","Que montre-t-elle ?"],rows:[["Unit","L'unité standard de mise, qui facilite les comparaisons."],["ROI / yield","Le rapport entre le résultat net et le total misé."],["Drawdown","La baisse du capital entre un sommet antérieur et un creux ultérieur."],["CLV","Si la cote obtenue lors du pari était meilleure que la cote de clôture."]]}}
      ],
      takeaway:"Une bonne gestion de la bankroll ne garantit pas de gain, mais aide à traverser la volatilité sans augmenter le risque de façon chaotique. Si perdre cette somme posait problème, elle ne devrait pas servir à parier."
    },
    {
      id:"dutching", number:"07", title:"Dutching",
      summary:"Répartir une cagnotte entre plusieurs résultats choisis pour que chacun donne un paiement similaire.",
      sources:"[12]",
      intro:"Le dutching consiste à placer plusieurs paris sur différentes sélections d'un même marché. Au lieu de miser la même somme sur chacune, on ajuste les mises selon les cotes. Le but est d'égaliser le paiement brut quelle que soit l'option choisie qui gagne.",
      sections:[
        {title:"Formule de répartition de la mise",paragraphs:["La mise totale est répartie entre les sélections choisies en proportion inverse de leurs cotes."],formula:"Miseᵢ = S × (1/Oᵢ) ÷ Σ(1/O)",note:"S – budget total ; Oᵢ – cote de la sélection choisie."},
        {title:"Exemple : trois résultats choisis",paragraphs:["Sur le marché du vainqueur du tournoi, vous choisissez trois personnes aux cotes de 2.50, 3.50 et 4.50. La cagnotte totale est de 120 €. Le calculateur de dutching la répartira à peu près ainsi :"],table:{headers:["Sélection","Cote","Mise","Paiement brut"],rows:[["A","2.50","52,87 €","132,18 €"],["B","3.50","37,76 €","132,16 €"],["C","4.50","29,37 €","132,17 €"],["Total","—","120,00 €","environ 132,17 €"]]},note:"Si l'une des trois personnes choisies gagne, le paiement sera similaire quelle qu'elle soit. Si quelqu'un d'autre gagne, les trois paris peuvent être perdus."},
        {title:"Dutching et arbitrage",paragraphs:["Le dutching n'est pas automatiquement un surebet. Égaliser les paiements entre les sélections choisies ne couvre pas les résultats non joués. Ce n'est que si l'ensemble comprend toutes les issues possibles et que la somme des inverses des cotes est inférieure à 1 que la condition d'arbitrage peut être remplie."]}
      ],
      takeaway:"Le dutching aide à répartir le budget entre plusieurs scénarios, mais n'augmente pas la probabilité que l'un d'eux se réalise. Vérifiez d'abord si vous couvrez tout le marché ou seulement certains résultats."
    },
    {
      id:"system-dalemberta", number:"08", title:"Système D’Alembert",
      summary:"Une progression plus douce : après une perte, la mise augmente d'une unité ; après un gain, elle diminue d'une unité.",
      sources:"[13]",
      intro:"D’Alembert est un système progressif qui, contrairement à la Martingale, ne double pas la somme après chaque défaite. Les changements sont linéaires : une perte augmente la mise d'une unité, un gain la réduit d'une unité. On le décrit généralement pour des cotes proches de 2.00.",
      sections:[
        {title:"Principe de fonctionnement",bullets:["Fixez la valeur d'une unité et commencez par miser une unité.","Après une perte, augmentez la mise suivante d'une unité.","Après un gain, réduisez la mise suivante d'une unité, sans descendre sous le minimum prévu.","Avant de commencer, fixez une limite de mise maximale et la perte maximale de toute la session."]},
        {title:"Exemple avec une unité de 5 €",table:{headers:["Événement","Mise placée","Mise suivante"],rows:[["Start","5 €","—"],["Perdu","5 €","10 €"],["Perdu","10 €","15 €"],["Victoire","15 €","10 €"],["Victoire","10 €","5 €"]]},note:"Ce n'est qu'une variante d'exemple. Les descriptions du système traitent différemment le match nul, l'atteinte de l'objectif et la mise minimale. Mieux vaut adopter une version et ne pas la changer en cours de route."},
        {title:"Avantages et limites",paragraphs:["L'avantage est une hausse de la mise plus lente que dans la Martingale. L'inconvénient reste l'augmentation de l'exposition après une série de pertes. À long terme, le système n'élimine ni la marge du bookmaker ni l'espérance négative du pari. Moins d'agressivité ne veut pas dire que la progression est sûre."]}
      ],
      takeaway:"D’Alembert organise les changements de mise, mais n'améliore pas la qualité de la sélection. Le résultat final dépend toujours des probabilités, des cotes et des coûts."
    },
    {
      id:"system-fibonacciego", number:"09", title:"Système Fibonacci",
      summary:"Une progression fondée sur une suite où chaque nombre est la somme des deux précédents.",
      sources:"[14], [15]",
      intro:"Le système Fibonacci utilise la suite 1, 1, 2, 3, 5, 8, 13, 21 et ainsi de suite. La mise est multipliée par une unité fixe et, une fois le pari réglé, on se déplace dans la suite. Dans la version courante, on avance d'une place après une perte et on recule de deux après un gain.",
      sections:[
        {title:"Exemple de suite de mises",table:{headers:["Position dans la suite","Valeur","Mise avec une unité de 5 €"],rows:[["1","1","5 €"],["2","1","5 €"],["3","2","10 €"],["4","3","15 €"],["5","5","25 €"],["6","8","40 €"],["7","13","65 €"]]}},
        {title:"Comment se déplacer dans la suite ?",bullets:["Après une perte, avancez d'une position vers la droite, ce qui augmente la mise suivante.","Après un gain, reculez de deux positions, ce qui réduit généralement la mise suivante.","Si vous êtes au début de la suite, prévoyez d'avance une règle qui empêche de descendre sous la première position.","Il existe des variantes selon la position de départ, le nombre de pas en arrière après un gain et la condition de fin de session. En comparant des résultats, vérifiez quelle version exacte décrit le calculateur ou l'auteur."]},
        {title:"Ce que Fibonacci apporte, et ce qu'il n'apporte pas",paragraphs:["Les mises augmentent plus lentement que dans la Martingale classique, mais sur une longue série de défaites les montants deviennent aussi élevés. La suite ne prédit pas le match suivant et ne change pas l'avantage du bookmaker. Même plusieurs gains peuvent ne pas récupérer tout de suite les pertes antérieures."]}
      ],
      takeaway:"La suite de Fibonacci est une règle de modification de la mise, pas un modèle de probabilité. Ne confondez pas la régularité mathématique de la suite avec la prévisibilité des résultats sportifs."
    },
    {
      id:"hedging", number:"10", title:"Hedging",
      summary:"Protéger un pari existant en misant sur le résultat opposé.",
      sources:"[2], [16]",
      intro:"Le hedging consiste à ouvrir une position supplémentaire qui limite l'effet d'une issue défavorable du pari initial. Il peut servir à bloquer un gain, à réduire une perte potentielle ou à limiter la volatilité. Dans le sport, il s'agit le plus souvent de miser sur le résultat opposé après un changement des cotes ou de la situation sur le terrain.",
      sections:[
        {title:"Exemple de couverture de deux résultats",paragraphs:["Supposons que vous ayez d'abord misé 100 € sur la victoire du joueur A à la cote de 2.50. Plus tard, vous pouvez miser sur le joueur B à la cote de 1.80. Pour égaliser le résultat net dans les deux scénarios, la mise de couverture est :"],formula:"H = S × O₁ ÷ O₂",note:"S – mise initiale ; O₁ – cote du premier pari ; O₂ – cote du résultat opposé. Dans cet exemple, H = 100 × 2.50 ÷ 1.80, soit environ 138,89 €. Avec deux issues, des règles de règlement identiques et sans frais supplémentaires, le résultat net sera d'environ 11,11 € quel que soit le vainqueur."}, 
        {title:"Résultat dans les deux scénarios",table:{headers:["Scénario","Premier pari","Hedge","Résultat total"],rows:[["A gagne","+150 €","−138,89 €","+11,11 €"],["B gagne","−100 €","+111,11 €","+11,11 €"]]}},
        {title:"Quand un hedge a-t-il du sens ?",paragraphs:["La couverture peut être rationnelle quand l'évaluation du risque a changé, que le pari initial pèse trop dans le capital ou qu'il est possible de limiter la perte à un niveau acceptable. Elle ne doit pas forcément égaliser totalement les résultats : un hedge partiel peut seulement atténuer les scénarios extrêmes.","Il faut tenir compte de la commission de la bourse de paris, des taxes, des écarts de change, des limites, d'un éventuel refus du pari et des règles particulières de règlement. Le cash-out proposé par le bookmaker n'équivaut pas forcément à une couverture faite soi-même à la cote du marché."]}
      ],
      takeaway:"Le hedging est un outil de gestion d'une position ouverte. Il n'augmente pas toujours le gain attendu : souvent, il échange une partie du gain potentiel contre une volatilité plus faible ou une perte limitée."
    },
    {
      id:"oscars-grind", number:"11", title:"Oscar’s Grind",
      summary:"Une progression qui augmente la mise après un gain et la maintient généralement au même niveau après une perte.",
      sources:"[17]",
      intro:"Oscar’s Grind est un système associé aux paris dont le paiement est proche de 1:1. Contrairement à la Martingale, il n'augmente pas la mise après chaque défaite. La hausse vient après un gain, et le principe est d'atteindre un petit objectif de session fixé d'avance.",
      sections:[
        {title:"Règles de base",bullets:["Fixez le budget de session, la taille de l'unité et le bénéfice visé, par exemple une unité.","Commencez par une mise d'une unité.","Après une perte ou un nul, répétez la même mise.","Après un gain, augmentez la mise suivante d'une unité.","Terminez la session quand l'objectif est atteint ; si le gain suivant devait le dépasser, certaines versions réduisent la mise au montant nécessaire."]},
        {title:"Exemple rapide",paragraphs:["Avec une unité de 10 €, vous commencez à 10 €. Si vous perdez le premier pari, la mise suivante reste de 10 €. Quand vous gagnez le pari suivant à la cote de 2.00, le résultat du cycle revient à zéro. Dans la variante avec un objectif de +10 €, le pari suivant peut être limité à 10 € pour qu'un gain clôture la session au niveau prévu."]},
        {title:"Quand le système est-il en difficulté ?",paragraphs:["Lors d'une longue suite de défaites, le capital diminue peu à peu même si la mise n'augmente pas. Si une série de gains apparaît, la progression peut s'accélérer, mais une défaite ultérieure sur une mise plus élevée peut effacer une grande partie des progrès. La méthode est aussi sensible aux cotes éloignées de 2.00."]}
      ],
      takeaway:"Oscar’s Grind limite la hausse des mises après les pertes par rapport à la Martingale, mais ne garantit pas un bénéfice par session. Le résultat dépend toujours de la probabilité et du prix du pari."
    },
    {
      id:"gole-w-koncowce", number:"12", title:"Buts en fin de match",
      summary:"Analyse des marchés du prochain but et du total de buts dans les dernières minutes.",
      sources:"[18], [19]",
      intro:"Les paris sur les buts tardifs s'appuient sur les changements de rythme et de tactique qui peuvent survenir en fin de rencontre. L'équipe menée prend souvent plus de risques, tandis que celle qui mène peut se replier ou jouer les contres. Cela ne veut pas dire que chaque match devient automatiquement plus prolifique avec le temps.",
      sections:[
        {title:"Évaluez d'abord la situation, pas seulement la minute",bullets:["Score et contexte du classement : le nul arrange-t-il quelqu'un, l'une des équipes doit-elle gagner, le score cumulé impose-t-il d'attaquer ?","Qualité des occasions : tirs cadrés, grosses occasions, entrées dans la surface et coups de pied arrêtés sont plus utiles que le simple nombre d'attaques.","Changements tactiques : remplacements offensifs, schéma avec plus d'attaquants, pressing ou, au contraire, défense basse et gain de temps.","Faits de match : carton rouge, blessure d'un défenseur clé, changement de gardien, fatigue et durée du temps additionnel.","Profil des équipes : rythme de jeu, qualité du banc, façon de défendre une avance et tendance à créer ou concéder des occasions en fin de match."]},
        {title:"Schéma pratique d'observation",steps:["Avant le match, définissez le profil de base des deux équipes : rythme, buts, qualité de l'attaque et de la défense, réaction quand elles mènent et état de l'effectif.","Pendant le match, évaluez si le déroulement confirme vos hypothèses. Ne supposez pas que la possession à elle seule signifie un vrai danger.","Comparez votre estimation de la probabilité du prochain but à la cote disponible à cet instant, en tenant compte du temps restant et de la marge.","Renoncez au pari si vous n'avez pas assez de données ou si la cote reflète déjà l'avantage observé."]},
        {title:"Pourquoi faut-il être prudent ?",paragraphs:["Les études statistiques sur le football montrent que l'intensité des buts varie dans le temps et dépend aussi du score et de la force des équipes. L'équipe menée peut accentuer la pression en fin de match, mais celle qui mène peut aussi bien fermer le jeu. Les cotes en direct sont justement actualisées pour refléter l'évolution de la partie."]}
      ],
      takeaway:"Ne misez pas sur « un but parce que c'est la 80e minute ». Cherchez une raison précise pour laquelle le prochain but est plus probable que ne le suggère la cote actuelle. Pas d'avantage, pas de pari."
    },
    {
      id:"zaklady-na-underdogow", number:"13", title:"Underdogs",
      summary:"Comment chercher de la valeur du côté d'un joueur ou d'une équipe sous-estimés, au lieu de jouer contre le favori juste pour la surprise.",
      sources:"[9], [20]",
      intro:"Un underdog est un joueur ou une équipe que le marché juge moins susceptible de gagner. Une cote plus élevée signifie une probabilité implicite plus faible, mais ne rend pas à elle seule le pari intéressant. La valeur n'apparaît que lorsque les chances réelles de l'outsider dépassent ce que suggère le prix proposé.",
      sections:[
        {title:"Exemple : un outsider à 3.40",paragraphs:["Une cote de 3.40 correspond à un seuil de rentabilité simple d'environ 29,41%. Si un modèle solide estime les chances de victoire à 32%, l'espérance simplifiée est de 0,32 × 3.40 − 1 = 0,088, soit 8,8% de la mise. Cela ne veut pas dire que l'outsider gagnera un match précis, seulement que le prix peut être avantageux si la probabilité est bien estimée."]},
        {title:"Que vérifier avant de choisir un underdog ?",bullets:["Opposition de styles : l'outsider a-t-il les moyens de neutraliser les points forts du favori ?","Effectif et condition physique : blessures, suspensions, fatigue, voyages et repos court.","Conditions de jeu : surface, météo, salle ou stade, altitude et particularités du lieu.","Forme mesurée par la qualité du jeu, et pas seulement par le bilan de victoires et de défaites.","Motivation et calendrier : priorités de l'équipe, rotations et importance du match suivant.","Mouvement de la cote et différences entre opérateurs : le prix est-il attractif par rapport au marché, ou paraît-il seulement élevé ?"]},
        {title:"Le piège de la grosse cote",paragraphs:["Une grosse cote est tentante, car un seul gain peut rapporter beaucoup. Pourtant, une partie des outsiders est correctement évaluée, et certains peuvent même être sous-estimés par le marché en raison de la popularité des paris sur les favoris. La littérature décrit aussi le favourite–longshot bias : sur certains marchés, les très grosses cotes sont relativement moins avantageuses pour le joueur que les plus basses. Cela ne veut pas dire que tout underdog est un mauvais choix : il faut évaluer le prix et la probabilité."]}
      ],
      takeaway:"Ne cherchez pas la surprise. Cherchez une situation où la cote de l'outsider est plus élevée qu'elle ne devrait l'être selon une estimation indépendante et bien calibrée. Cette approche demande de la sélectivité et d'accepter d'ignorer la plupart des matchs."
    }
  ]
};