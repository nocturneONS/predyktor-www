/* Owltips — biblioteka poradników edukacyjnych. Treść opracowana na podstawie dokumentu Owltips. */
window.OWLTIPS_STRATEGIES = {
  disclaimer: "Este material tem fins exclusivamente educativos. Os exemplos numéricos não são uma previsão de resultados nem uma promessa de lucro. Nenhum sistema de progressão, calculadora ou modelo elimina a aleatoriedade dos eventos desportivos. As apostas são só para maiores de idade. Não as financie com crédito, empréstimos ou dinheiro necessário para as despesas correntes. Na prática, tenha em conta as regras do mercado, os impostos, as comissões, os limites, as anulações e as regras sobre desistências e interrupções.",
  items: [
    {
      id:"arbitrage-betting", number:"01", title:"Arbitragem de apostas",
      summary:"Como calcular a divisão das apostas quando várias casas oferecem odds diferentes para o mesmo mercado.",
      sources:"[1], [2]",
      intro:"A arbitragem (surebet) ocorre quando odds diferentes permitem cobrir todos os resultados possíveis com uma aposta total inferior ao pagamento igualado. O resultado assenta na comparação de preços, não na escolha do vencedor.",
      sections:[
        {title:"Condição matemática",paragraphs:["Num mercado com um conjunto completo de resultados que se excluem, some os inversos das odds. Um resultado abaixo de 1 indica uma possível arbitragem."],formula:"Q = 1/O₁ + 1/O₂ + … + 1/Oₙ",note:"Condição: Q < 1. O representa a odd decimal de cada resultado."},
        {title:"Divisão das apostas",paragraphs:["Para igualar o pagamento, divida a aposta total S em proporção aos inversos das odds."],formula:"Apostaᵢ = S × (1/Oᵢ) ÷ Q",note:"Cada resultado bem liquidado dá aproximadamente o mesmo pagamento, S ÷ Q."},
        {title:"Exemplo: um jogo de ténis",paragraphs:["Um operador oferece 2.10 no jogador A, outro 2.10 no jogador B. A soma dos inversos é 95,24%. Com um fundo de 1000 € aposta 500 € em cada lado.","Um pagamento de 1050 € significa 50 € acima da aposta total, ou seja, 5% antes de custos e correções de liquidação."],table:{headers:["Resultado","Odd","Aposta","Pagamento bruto"],rows:[["Jogador A","2.10","500 €","1050 €"],["Jogador B","2.10","500 €","1050 €"]]}},
        {title:"O que pode estragar um sistema aparentemente seguro?",bullets:["A odd pode mudar antes de a segunda aposta ser aceite, e o cálculo inicial deixa de valer.","Todas as apostas devem ter regras de liquidação compatíveis. Diferenças em caso de desistência, walkover, prolongamento ou anulação podem deixar um resultado sem cobertura completa.","O operador pode limitar ou recusar a aposta. Impostos, comissões, câmbio e limites de pagamento podem absorver a margem. Por isso, Q abaixo de 1 é um sinal para verificar, não uma garantia automática de lucro: confirme a cobertura completa do mercado, os regulamentos e a aceitação de todas as apostas."]}
      ],
      steps:["Procura o mesmo mercado em várias casas e anota a odd mais alta para cada resultado possível.","Soma os inversos das odds e verifica se dá menos de 1.","Compara as regras: desistência, prolongamento e anulação têm de ser tratados da mesma forma.","Divide o valor, confirma as odds mais uma vez e só então faz todas as apostas."],
      pros:["O resultado não depende de quem ganha, se todos os desfechos estiverem cobertos.","Não é preciso estimar probabilidades, basta comparar odds."],
      cons:["As oportunidades são raras, pequenas e desaparecem depressa.","A casa pode limitar as tuas apostas e o imposto leva muitas vezes todo o lucro."],
      takeaway:"A arbitragem exige a cobertura completa de todos os resultados possíveis. A condição matemática Q < 1, por si só, não elimina o risco de alteração da odd, as diferenças de regulamento, os limites nem os custos."
    },
    {
      id:"martingale", number:"02", title:"Martingale",
      summary:"Sistema de progressão que consiste em aumentar a aposta após uma derrota, normalmente duplicando-a.",
      sources:"[3], [4]",
      intro:"A Martingale é um dos esquemas de apostas mais conhecidos. A lógica é intuitiva: após uma aposta perdida, a seguinte deve ser suficientemente alta para que uma vitória cubra as perdas anteriores e deixe um pequeno lucro. Após uma vitória, o ciclo recomeça.",
      sections:[
        {title:"Como é a progressão clássica?",paragraphs:["Com uma aposta inicial de 10 € e odd 2.00, cada derrota duplica a aposta seguinte. Ganhar a quinta aposta da série de exemplo recupera as perdas anteriores e deixa 10 € de lucro em todo o ciclo."],table:{headers:["Número da aposta","Aposta","Resultado de exemplo","Resultado total após a aposta"],rows:[["1","10 €","Perdida","-10 €"],["2","20 €","Perdida","-30 €"],["3","40 €","Perdida","-70 €"],["4","80 €","Perdida","-150 €"],["5","160 €","Ganha @ 2.00","+10 €"]]},note:"Com odd 2.00, ganhar a quinta aposta dá 160 € de lucro líquido nessa aposta. Subtraídos 150 € de perdas anteriores, restam 10 € de lucro em todo o ciclo."},
        {title:"Porque é que duplicar nem sempre chega?",paragraphs:["A variante clássica funciona da forma mais simples com odd 2.00. Com outras odds, a aposta tem de ser calculada, não duplicada mecanicamente. Se a perda total até agora for L, o lucro pretendido no ciclo G e a odd decimal da aposta seguinte O, a aposta mínima é:"],formula:"Nova aposta = (L + G) ÷ (O − 1)",note:"A fórmula pressupõe uma aposta simples sem custos adicionais. Por exemplo, após uma perda de 70 €, com odd 1.80 e objetivo de 10 €, a aposta necessária é de 100 €. Duplicar apenas a última aposta pode, assim, não recuperar as perdas."},
        {title:"A maior limitação: a escala do risco",paragraphs:["A aposta cresce exponencialmente. Com uma base de 10 €, os níveis seguintes são 10, 20, 40, 80, 160, 320 e 640 €. Algumas apostas falhadas seguidas podem consumir muitas vezes a aposta inicial. A isso juntam-se os limites das casas e o facto de o jogo seguinte não ter de correr como o jogador quer."]}
      ],
      steps:["Define o orçamento de todo o ciclo e a aposta máxima em que paras.","Escolhe uma aposta inicial pequena e calcula quantas derrotas seguidas o orçamento aguenta.","Depois de perder calcula a nova aposta com a fórmula; depois de ganhar volta à inicial."],
      pros:["Uma regra simples e fácil de entender.","As séries curtas de derrotas acabam com um pequeno lucro, se o orçamento e o limite chegarem."],
      cons:["Uma série mais longa de derrotas pode levar o orçamento todo.","Não melhora a probabilidade nem a odd, por isso a margem da casa atua da mesma forma."],
      takeaway:"A Martingale não aumenta a probabilidade de acertar nem o valor esperado da aposta. Troca pequenos resultados positivos frequentes por perdas mais raras, mas potencialmente muito grandes. Uma elevada taxa de sucesso em séries curtas não prova vantagem."
    },
    {
      id:"masaniello", number:"03", title:"Sistema Masaniello",
      summary:"Planeamento de uma série de apostas com base no orçamento, no número de prognósticos e nos acertos previstos.",
      sources:"[5]",
      intro:"O Masaniello é um método de planeamento das apostas numa série fechada. Antes do ciclo definem-se o orçamento, o número de prognósticos, o número esperado de vitórias e um nível aproximado de odds. Com base nisso calcula-se um plano de apostas sucessivas que deve levar ao resultado previsto se as condições se cumprirem.",
      sections:[
        {title:"Que parâmetros é preciso definir?",bullets:["Orçamento do ciclo – valor destinado apenas a esta série, que não deve ser reforçado pelo caminho.","Número de apostas – quantos prognósticos simples e independentes compõem o ciclo.","Acertos previstos – quantas vitórias são necessárias para atingir o objetivo.","Odd média – preço aproximado das apostas que serão liquidadas no ciclo.","Objetivo financeiro – resultado a que o plano aponta com a taxa de acerto assumida."]},
        {title:"Exemplo de planeamento de uma série",paragraphs:["Consideremos um orçamento de 600 €, uma série de 8 apostas simples, 5 acertos previstos e uma odd média de 1.85. Estes dados são a entrada de uma versão concreta da calculadora Masaniello. A ferramenta define as apostas e, após cada liquidação, recalcula o resto do ciclo com base no saldo atual e nos acertos ainda necessários."],note:"Importante: o Masaniello tem várias implementações. Não existe uma norma comum a todas as calculadoras Masaniello. Cada versão pode definir de outra forma o objetivo, a reserva de capital e o recálculo das apostas restantes. Não misture regras de calculadoras diferentes nem altere os parâmetros a meio do ciclo."},
        {title:"Disciplina na execução",paragraphs:["Na abordagem clássica, as apostas devem ser simples e liquidadas uma após outra. O prognóstico seguinte é jogado depois de conhecido o resultado do anterior, porque o plano depende do estado da série. Juntar vários prognósticos numa múltipla altera a estrutura de probabilidades e pode não encaixar nos cálculos.","Vale a pena testar primeiro a versão escolhida com dados históricos ou numa folha de simulação. Verifique como se comporta com diferentes sequências de acertos e falhas, não só no cenário previsto."]}
      ],
      steps:["Escolhe uma calculadora Masaniello e não a troques durante a série.","Introduz o orçamento, o número de apostas, os acertos esperados e a odd média.","Faz as apostas uma a uma e recalcula a seguinte depois de cada resultado.","Termina quando atingires os acertos previstos ou já não for possível atingi-los."],
      pros:["Desde o início sabe-se quanto se pode perder, no máximo, na série.","Permite algumas derrotas, se o número total de acertos se cumprir."],
      cons:["Prever acertos a mais acaba com a perda de todo o orçamento da série.","É difícil de calcular sem calculadora e as versões têm regras diferentes."],
      takeaway:"O Masaniello organiza a distribuição das apostas numa série, mas não torna os prognósticos mais prováveis. O resultado depende da qualidade da seleção e de a taxa de acerto e as odds médias assumidas serem realistas."
    },
    {
      id:"kelly-criterion", number:"04", title:"Critério de Kelly",
      summary:"Modelo matemático que define a parte do capital a destinar a uma aposta conforme a vantagem estimada.",
      sources:"[6], [7]",
      intro:"O critério de Kelly responde não só à pergunta «a aposta tem valor esperado positivo?», mas também a «que parte do capital disponível lhe destinar?». O objetivo é maximizar o crescimento do capital a longo prazo, supondo que a probabilidade e a odd estão bem estimadas.",
      sections:[
        {title:"Fórmula para uma aposta de dois resultados",paragraphs:["Numa aposta simplificada de dois resultados, a parte do capital indicada pelo Kelly completo calcula-se assim:"],formula:"f = (p × O − 1) ÷ (O − 1)",note:"f – parte da bankroll; p – a sua probabilidade de ganhar; O – odd decimal. Se f for zero ou negativo, o modelo não indica vantagem positiva e, segundo este método, a aposta é zero. A fórmula é uma versão simplificada para uma única aposta, sem posições simultâneas nem custos adicionais."},
        {title:"Exemplo numérico",paragraphs:["Suponhamos que a odd é 2.10 e que o seu modelo estima a probabilidade de ganhar em 55%. Com estes pressupostos, o Kelly completo indica cerca de 14,1% do capital atual. Com uma bankroll de 1000 € seriam cerca de 141 €. Meio Kelly significaria cerca de 70 € e um quarto de Kelly cerca de 35 €."],table:{headers:["Variante","Parte do capital","Exemplo para 1000 €"],rows:[["Kelly completo","14,1%","141 €"],["Meio Kelly","7,05%","70 €"],["Um quarto de Kelly","3,53%","35 €"]]}},
        {title:"Porque se usa o Kelly fracionado?",paragraphs:["O Kelly completo é sensível a erros na probabilidade. Se o modelo sobrestimar a probabilidade de ganhar, a aposta calculada pode ser claramente demasiado alta. As variantes fracionadas limitam a volatilidade e a dimensão das quedas, à custa de um crescimento mais lento quando a vantagem existe de facto."]}
      ],
      steps:["Estima a tua probabilidade de ganhar antes de olhares para a odd.","Põe a probabilidade e a odd na fórmula ou na calculadora.","Se o resultado for negativo ou zero, não apostes.","Aposta metade ou um quarto do valor, porque a estimativa da probabilidade falha muitas vezes."],
      pros:["A aposta cresce com a vantagem e diminui com o orçamento.","Diz claramente quando não apostar."],
      cons:["Uma estimativa demasiado alta dá uma aposta excessiva.","A aposta completa provoca grandes oscilações do orçamento."],
      takeaway:"O Kelly não cria vantagem: aproveita uma vantagem que tem de ser estimada antes de forma fiável. O mais difícil não é calcular a fórmula, mas verificar se a probabilidade de entrada está bem calibrada."
    },
    {
      id:"value-betting", number:"05", title:"Value Betting",
      summary:"Procura de apostas em que a sua estimativa da probabilidade é superior à que resulta da odd.",
      sources:"[8], [9]",
      intro:"Value betting não significa escolher o resultado mais provável nem procurar odds altas. Trata-se de encontrar um preço melhor do que a probabilidade real justificaria. Uma aposta pode perder e ter sido, ainda assim, uma boa decisão quando foi feita, se o seu valor esperado era positivo.",
      sections:[
        {title:"Como se calcula o limiar de rentabilidade?",paragraphs:["Para uma odd decimal O, a probabilidade necessária para ficar a zero numa aposta simples é 1/O. A sua estimativa p deve ser superior a esse limiar para que a aposta tenha valor esperado positivo antes de outros custos."],formula:"EV por 1 unidade = p × O − 1",note:"Um EV positivo significa valor esperado positivo se p estiver bem estimado."},
        {title:"Exemplo: odd 1.90",paragraphs:["A odd 1.90 corresponde a um limiar bruto de cerca de 52,63%. Se a sua estimativa, bem calibrada, for de 56%, o valor esperado de uma aposta de uma unidade é 0,56 × 1,90 − 1 = 0,064, ou seja, 6,4% da aposta. É uma média matemática numa longa série de apostas semelhantes, não o lucro previsto num único jogo."]},
        {title:"Margem do mercado e comparação de odds",paragraphs:["Em mercados com vários resultados, a soma dos inversos das odds costuma ultrapassar 100%. É a margem da casa de apostas. Por isso não deve comparar sem reflexão a sua probabilidade com o valor bruto 1/O e esquecer os restantes resultados. Ajuda estimar as probabilidades sem a margem e comparar preços de vários operadores.","Um bom processo de value betting exige registar as previsões antes do jogo, avaliar a calibração do modelo, verificar a odd de fecho e analisar os resultados numa amostra grande. Uma única aposta certa não confirma a vantagem, e uma série de derrotas por si só não invalida um modelo bem construído."]}
      ],
      steps:["Avalia a probabilidade do resultado com dados, não por simpatia.","Multiplica-a pela odd e subtrai 1. Um resultado acima de zero indica valor.","Compara as odds de várias casas e escolhe a mais alta.","Regista cada aposta com a tua estimativa e verifica-a ao longo de muitos jogos."],
      pros:["Baseia-se no preço da aposta, não num palpite.","As tuas estimativas podem ser verificadas e melhoradas."],
      cons:["Se a estimativa estiver errada, o valor é só aparente.","Há séries longas de derrotas mesmo com boas estimativas."],
      takeaway:"Value é a relação entre probabilidade e preço, não um rótulo de um prognóstico concreto. Sem um modelo de probabilidade fiável, o «value» não passa de uma suposição."
    },
    {
      id:"bankroll-management", number:"06", title:"Gestão da bankroll",
      summary:"Regras para separar o orçamento de jogo, controlar as apostas e limitar o risco de séries de derrotas.",
      sources:"[10], [11]",
      intro:"A bankroll é um valor reservado antecipadamente para apostas. Geri-la consiste em planear as apostas de modo que um prognóstico falhado ou uma curta série de derrotas não ponha fim a toda a atividade. Não é uma forma de obter vantagem sobre a odd, mas um sistema de controlo da exposição.",
      sections:[
        {title:"Regras básicas",bullets:["Separe a bankroll do dinheiro para contas, renda, poupanças e outros compromissos. Não a reforce depois de perder.","Defina o orçamento máximo e o limite de perda por sessão ou dia antes de começar.","Defina uma unidade (unit), por exemplo 1% de uma bankroll de exemplo. Assim é mais fácil comparar apostas e resultados entre períodos.","Não aumente a aposta para «recuperar» uma perda anterior. O resultado da aposta anterior não melhora as hipóteses da seguinte.","Mantenha um registo: data, mercado, odd, aposta, resultado, origem da previsão e eventual alteração da odd.","Observe não só o lucro, mas também o volume, o yield, o ROI, a queda máxima do capital e a qualidade das previsões."]},
        {title:"Exemplo de unidade",paragraphs:["Se a bankroll de exemplo for 1000 € e a unidade 1%, uma unidade vale 10 €. Uma aposta de 2 units são 20 €. No modelo percentual, a aposta é recalculada quando o saldo muda; com aposta fixa mantém-se até o jogador alterar o plano."],table:{headers:["Medida","O que mostra?"],rows:[["Unit","A unidade padrão de aposta, que facilita as comparações."],["ROI / yield","A relação entre o resultado líquido e o total apostado."],["Drawdown","A queda do capital de um máximo anterior até um mínimo posterior."],["CLV","Se a odd obtida ao apostar foi melhor do que a odd de fecho."]]}}
      ],
      pros:["Uma derrota não acaba com tudo.","É mais fácil avaliar os resultados porque as apostas são comparáveis."],
      cons:["Não transforma maus palpites em bons.","Exige cumprir o plano também depois de perder."],
      takeaway:"Uma boa gestão da bankroll não garante lucro, mas ajuda a atravessar a volatilidade sem aumentar o risco de forma caótica. Se perder o valor reservado fosse um problema, ele não deveria ser destinado a apostas."
    },
    {
      id:"dutching", number:"07", title:"Dutching",
      summary:"Distribuição de um fundo por vários resultados escolhidos, para que cada um dê um pagamento semelhante.",
      sources:"[12]",
      intro:"O dutching consiste em fazer várias apostas em seleções diferentes do mesmo mercado. Em vez de apostar o mesmo valor em cada uma, as apostas são ajustadas às odds. O objetivo é igualar o pagamento bruto se ganhar qualquer das opções escolhidas.",
      sections:[
        {title:"Fórmula para dividir a aposta",paragraphs:["A aposta total é dividida pelas seleções escolhidas em proporção inversa às suas odds."],formula:"Apostaᵢ = S × (1/Oᵢ) ÷ Σ(1/O)",note:"S – orçamento total; Oᵢ – odd da seleção escolhida."},
        {title:"Exemplo: três resultados escolhidos",paragraphs:["No mercado do vencedor do torneio escolhe três pessoas com odds 2.50, 3.50 e 4.50. O fundo total é de 120 €. A calculadora de dutching divide-o mais ou menos assim:"],table:{headers:["Seleção","Odd","Aposta","Pagamento bruto"],rows:[["A","2.50","52,87 €","132,18 €"],["B","3.50","37,76 €","132,16 €"],["C","4.50","29,37 €","132,17 €"],["Total","—","120,00 €","cerca de 132,17 €"]]},note:"Se ganhar uma das três pessoas escolhidas, o pagamento será semelhante, seja qual for. Se ganhar alguém fora da lista, as três apostas podem perder."},
        {title:"Dutching e arbitragem",paragraphs:["O dutching não é automaticamente uma surebet. Igualar os pagamentos entre as seleções escolhidas não cobre os resultados não jogados. Só quando o conjunto inclui todos os resultados possíveis e a soma dos inversos das odds é inferior a 1 pode cumprir-se a condição de arbitragem."]}
      ],
      steps:["Escolhe o mercado e os resultados que queres cobrir.","Soma os inversos das odds. Um total abaixo de 1 dá lucro se um deles acontecer.","Divide o valor segundo a fórmula e faz todas as apostas ao mesmo tempo."],
      pros:["Basta que acerte um dos resultados escolhidos.","O retorno é parecido seja qual for o que acerte."],
      cons:["Um resultado fora da tua lista faz perder o valor todo.","Cada resultado acrescentado reduz o lucro."],
      takeaway:"O dutching ajuda a distribuir o orçamento por vários cenários, mas não aumenta a probabilidade de algum deles acontecer. Verifique primeiro se cobre todo o mercado ou só os resultados escolhidos."
    },
    {
      id:"dalembert-system", number:"08", title:"Sistema D’Alembert",
      summary:"Uma progressão mais suave: após uma derrota a aposta sobe uma unidade, após uma vitória desce uma.",
      sources:"[13]",
      intro:"O D’Alembert é um sistema progressivo que, ao contrário da Martingale, não duplica o valor após cada derrota. As alterações são lineares: uma derrota sobe a aposta uma unidade e uma vitória desce-a uma unidade. Costuma ser descrito para mercados com odds próximas de 2.00.",
      sections:[
        {title:"Como funciona a regra",bullets:["Defina o valor de uma unidade e comece com uma aposta de uma unidade.","Após uma derrota, aumente a aposta seguinte em uma unidade.","Após uma vitória, reduza a aposta seguinte em uma unidade, mas não desça abaixo do mínimo previsto no plano.","Antes de começar, defina o limite da aposta máxima e a perda máxima de toda a sessão."]},
        {title:"Exemplo com uma unidade de 5 €",table:{headers:["Evento","Aposta feita","Aposta seguinte"],rows:[["Start","5 €","—"],["Perdida","5 €","10 €"],["Perdida","10 €","15 €"],["Vitória","15 €","10 €"],["Vitória","10 €","5 €"]]},note:"É apenas uma variante de exemplo. As descrições do sistema tratam de forma diferente o empate, o alcance do objetivo e a aposta mínima. Convém adotar uma versão e não a alterar pelo caminho."}
      ],
      pros:["As apostas sobem mais devagar do que na Martingale.","A aposta seguinte calcula-se facilmente de cabeça."],
      cons:["Depois de uma série de derrotas apostas cada vez mais, embora a probabilidade não tenha mudado.","Não elimina a margem da casa, por isso não muda o resultado a longo prazo."],
      takeaway:"O D’Alembert organiza as alterações da aposta, mas não melhora a qualidade da seleção. O resultado final continua a depender das probabilidades, das odds e dos custos."
    },
    {
      id:"fibonacci-system", number:"09", title:"Sistema Fibonacci",
      summary:"Uma progressão baseada numa sequência em que cada número é a soma dos dois anteriores.",
      sources:"[14], [15]",
      intro:"O sistema Fibonacci usa a sequência 1, 1, 2, 3, 5, 8, 13, 21 e assim por diante. A aposta é multiplicada por uma unidade fixa e, depois de resolvida, avança-se na sequência. Na variante mais popular avança-se uma posição após uma derrota e recua-se duas após uma vitória.",
      sections:[
        {title:"Exemplo de sequência de apostas",table:{headers:["Posição na sequência","Valor","Aposta com uma unidade de 5 €"],rows:[["1","1","5 €"],["2","1","5 €"],["3","2","10 €"],["4","3","15 €"],["5","5","25 €"],["6","8","40 €"],["7","13","65 €"]]}},
        {title:"Como avançar na sequência?",bullets:["Após uma derrota, avance uma posição para a direita, o que aumenta a aposta seguinte.","Após uma vitória, recue duas posições, o que normalmente reduz a aposta seguinte.","Se estiver no início da sequência, defina antecipadamente uma regra que impeça descer abaixo da primeira posição.","Há variantes que diferem na posição inicial, no número de passos de recuo após a vitória e na condição de fim da sessão. Ao comparar resultados, verifique que versão exata a calculadora ou o autor descreve."]},
        {title:"O que o Fibonacci dá e o que não dá?",paragraphs:["As apostas crescem mais devagar do que na Martingale clássica, mas numa longa série de derrotas os valores também se tornam altos. A sequência não prevê o resultado do jogo seguinte nem altera a vantagem da casa. Mesmo várias vitórias podem não recuperar logo as perdas anteriores."]}
      ],
      pros:["As apostas resultam diretamente da sequência, sem mais contas.","As apostas sobem mais devagar do que a dobrar."],
      cons:["Numa série mais longa de derrotas as apostas ficam altas na mesma.","Uma vitória normalmente não recupera as perdas anteriores."],
      takeaway:"A sequência de Fibonacci é uma regra para alterar a aposta, não um modelo de probabilidade. Não confunda a regularidade matemática da sequência com a previsibilidade dos resultados desportivos."
    },
    {
      id:"hedging", number:"10", title:"Hedging",
      summary:"Proteção de uma aposta existente com outra aposta no resultado contrário.",
      sources:"[2], [16]",
      intro:"Hedging significa abrir uma posição adicional que limita o efeito de um resultado desfavorável da aposta original. Pode servir para garantir um lucro, reduzir uma possível perda ou limitar a volatilidade. No desporto significa normalmente apostar no resultado contrário após uma alteração das odds ou da situação em campo.",
      sections:[
        {title:"Exemplo de cobertura de dois resultados",paragraphs:["Suponhamos que apostou inicialmente 100 € na vitória do jogador A com odd 2.50. Mais tarde pode apostar no jogador B com odd 1.80. Para igualar o resultado líquido nos dois cenários, a aposta de cobertura é:"],formula:"H = S × O₁ ÷ O₂",note:"S – aposta original; O₁ – odd da primeira aposta; O₂ – odd do resultado contrário. Neste exemplo H = 100 × 2.50 ÷ 1.80, ou seja, cerca de 138,89 €. Com dois resultados, regras de liquidação idênticas e sem custos adicionais, o resultado líquido será de cerca de 11,11 €, seja quem for o vencedor."}, 
        {title:"Resultado nos dois cenários",table:{headers:["Cenário","Primeira aposta","Hedge","Resultado total"],rows:[["Vence A","+150 €","−138,89 €","+11,11 €"],["Vence B","−100 €","+111,11 €","+11,11 €"]]}},
        {title:"Quando faz sentido um hedge?",paragraphs:["A cobertura pode ser racional quando a avaliação do risco mudou, a aposta original passou a ser uma parte demasiado grande do capital ou é possível limitar a perda a um nível aceitável. Não tem de igualar por completo os resultados: um hedge parcial pode apenas suavizar os cenários extremos.","É preciso ter em conta a comissão da bolsa de apostas, os impostos, as diferenças cambiais, os limites, a possível recusa da aposta e as regras específicas de liquidação. O cash-out oferecido pela casa não equivale necessariamente a uma cobertura feita por si à odd de mercado."]}
      ],
      steps:["Verifica quanto podes ganhar e perder com a primeira aposta.","Procura a odd atual do resultado contrário e calcula a aposta com a fórmula.","Compara o resultado com a oferta de cash-out e decide se cobres tudo ou só uma parte."],
      pros:["Permite garantir um lucro ou reduzir uma perda antes do fim do jogo.","És tu que decides que parte cobres."],
      cons:["Pagas a margem uma segunda vez, por isso abdicas de parte do possível ganho.","A odd do resultado contrário pode desaparecer ou descer antes de conseguires apostar."],
      takeaway:"O hedging é uma ferramenta de gestão de uma posição aberta. Nem sempre aumenta o lucro esperado: muitas vezes troca parte do ganho potencial por menor volatilidade ou uma perda limitada."
    },
    {
      id:"oscars-grind", number:"11", title:"Oscar’s Grind",
      summary:"Uma progressão que aumenta a aposta após uma vitória e normalmente a mantém igual após uma derrota.",
      sources:"[17]",
      intro:"Oscar’s Grind é um sistema associado a apostas com pagamento próximo de 1:1. Ao contrário da Martingale, não sobe a aposta após cada derrota. O aumento acontece após uma vitória, e a ideia básica é atingir um pequeno objetivo de sessão definido antecipadamente.",
      sections:[
        {title:"Regras básicas",bullets:["Defina o orçamento da sessão, o tamanho da unidade e o lucro pretendido, por exemplo uma unidade.","Comece com uma aposta de uma unidade.","Após uma derrota ou empate, repita a mesma aposta.","Após uma vitória, aumente a aposta seguinte em uma unidade.","Termine a sessão quando atingir o objetivo; se a vitória seguinte o ultrapassasse, em algumas versões a aposta é reduzida para o valor necessário."]},
        {title:"Exemplo breve",paragraphs:["Com uma unidade de 10 € começa com 10 €. Se perder a primeira aposta, a seguinte continua a ser de 10 €. Quando ganhar a aposta seguinte com odd 2.00, o resultado do ciclo volta a zero. Na variante com objetivo de +10 €, a aposta seguinte pode ser limitada a 10 € para que uma vitória feche a sessão no nível previsto."]},
        {title:"Quando é que o sistema tem dificuldades?",paragraphs:["Numa longa sequência de derrotas o capital diminui aos poucos, embora a aposta não suba. Se surgir uma série de vitórias, a progressão pode acelerar, mas uma derrota posterior com uma aposta maior pode apagar grande parte do progresso. O método também é sensível a odds afastadas de 2.00."]}
      ],
      pros:["A aposta não sobe depois de perder.","A sessão tem um objetivo claro e pequeno, e um fim."],
      cons:["Uma derrota com a aposta aumentada apaga várias vitórias anteriores.","A sessão pode durar muito tempo e não atingir o objetivo."],
      takeaway:"O Oscar’s Grind limita o ritmo de crescimento das apostas após perdas em comparação com a Martingale, mas não garante lucro na sessão. O resultado continua a depender da probabilidade e do preço da aposta."
    },
    {
      id:"late-goals", number:"12", title:"Golos nos minutos finais",
      summary:"Análise dos mercados do próximo golo e do total de golos nos últimos minutos.",
      sources:"[18], [19]",
      intro:"As apostas em golos no final aproveitam as mudanças de ritmo e de tática que podem surgir perto do fim do jogo. A equipa em desvantagem arrisca muitas vezes mais, enquanto a que está a ganhar pode recuar ou procurar contra-ataques. Isso não significa que cada jogo passe automaticamente a ter mais golos com o tempo.",
      sections:[
        {title:"Avalie primeiro a situação, não só o minuto",bullets:["Resultado e contexto da classificação: o empate interessa, alguma das equipas precisa de ganhar, o resultado da eliminatória obriga a atacar?","Qualidade das ocasiões: remates à baliza, ocasiões claras, entradas na área e bolas paradas são mais úteis do que o simples número de ataques.","Alterações táticas: substituições ofensivas, sistema com mais avançados, pressão ou, pelo contrário, defesa recuada e perda de tempo.","Acontecimentos do jogo: cartão vermelho, lesão de um defesa importante, troca de guarda-redes, cansaço e duração do tempo adicional.","Perfil das equipas: ritmo de jogo, qualidade do banco, forma de defender a vantagem e tendência para criar ou permitir ocasiões no final."]},
        {title:"Esquema prático de observação",steps:["Antes do jogo, defina o perfil básico das duas equipas: ritmo, golos, qualidade do ataque e da defesa, reação à vantagem e situação do plantel.","Durante o jogo, avalie se o decorrer confirma os pressupostos iniciais. Não assuma que ter mais posse de bola significa perigo real.","Compare a sua estimativa da probabilidade do próximo golo com a odd disponível nesse momento, tendo em conta o tempo restante e a margem.","Dispense a aposta se não tiver dados suficientes ou se a odd já refletir a vantagem observada."]},
        {title:"Porque é preciso cuidado?",paragraphs:["Os estudos estatísticos sobre jogos de futebol indicam que a intensidade dos golos muda ao longo do tempo e depende também do resultado e da força das equipas. A equipa em desvantagem pode aumentar a pressão no final, mas a que está a ganhar também pode fechar bem o jogo. As odds ao vivo são atualizadas precisamente para refletir a evolução da partida."]}
      ],
      pros:["Decides com base no que acontece em campo.","Podes esperar e não apostar se o jogo não confirmar as tuas previsões."],
      cons:["As odds ao vivo mudam depressa e costumam ter uma margem maior.","É fácil apostar à pressa, levado pela emoção e pelo tempo."],
      takeaway:"Não aposte «num golo porque é o minuto 80». Procure uma razão concreta para o próximo golo ser mais provável do que indica a odd atual. Sem vantagem não há aposta."
    },
    {
      id:"underdog-betting", number:"13", title:"Underdogs",
      summary:"Como procurar valor do lado de um jogador ou equipa subvalorizados, em vez de jogar contra o favorito só pela surpresa.",
      sources:"[9], [20]",
      intro:"Um underdog é um jogador ou equipa que o mercado considera menos provável vencedor. Uma odd mais alta significa menor probabilidade implícita, mas por si só não torna a aposta atrativa. O valor só aparece quando a probabilidade real do não favorito é maior do que sugere o preço disponível.",
      sections:[
        {title:"Exemplo: um não favorito com odd 3.40",paragraphs:["A odd 3.40 corresponde a um limiar simples de rentabilidade de cerca de 29,41%. Se um modelo sólido estimar a probabilidade de vitória em 32%, o valor esperado simplificado é 0,32 × 3.40 − 1 = 0,088, ou seja, 8,8% da aposta. Isso não significa que o não favorito vá ganhar um jogo concreto, apenas que o preço pode ser favorável se a probabilidade estiver bem estimada."]},
        {title:"O que verificar antes de escolher um underdog?",bullets:["Confronto de estilos: o não favorito tem armas para neutralizar os pontos fortes do favorito?","Situação do plantel e física: lesões, suspensões, cansaço, viagens e pouco descanso.","Condições de jogo: piso, clima, recinto coberto ou estádio, altitude e características do local.","Forma medida pela qualidade do jogo, não só pelo registo de vitórias e derrotas.","Motivação e calendário: prioridades da equipa, rotação e importância do jogo seguinte.","Movimento da odd e diferenças entre operadores: o preço é atrativo face ao mercado ou apenas parece alto?"]},
        {title:"A armadilha da odd alta",paragraphs:["Uma odd alta é tentadora porque uma só vitória pode dar um grande pagamento. No entanto, parte dos não favoritos está bem avaliada, e alguns podem até ser subestimados pelo mercado devido à popularidade das apostas nos favoritos. A literatura também descreve o favourite–longshot bias: em alguns mercados, as odds muito altas tendem a ser relativamente menos favoráveis para o jogador do que as mais baixas. Isso não significa que todo o underdog seja uma má escolha: é preciso avaliar o preço e a probabilidade."]}
      ],
      steps:["Estima a probabilidade do lado mais fraco antes de veres a odd.","Compara-a com o limiar de rentabilidade, ou seja, 1 a dividir pela odd.","Procura um motivo concreto para a vantagem: estilo de jogo, equipa, cansaço ou piso.","Aposta menos do que num favorito, porque as derrotas serão frequentes."],
      pros:["Uma vitória pode cobrir várias derrotas.","A popularidade do favorito às vezes faz subir a odd do adversário."],
      cons:["A maioria destas apostas perde, por isso as séries más são longas.","As odds muito altas são muitas vezes menos vantajosas do que parecem."],
      takeaway:"Não procure a surpresa. Procure uma situação em que a odd do não favorito seja mais alta do que deveria segundo uma estimativa independente e bem calibrada. Esta abordagem exige seletividade e disponibilidade para dispensar a maioria dos jogos."
    }
  ]
};