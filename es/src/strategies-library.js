/* Owltips — biblioteka poradników edukacyjnych. Treść opracowana na podstawie dokumentu Owltips. */
window.OWLTIPS_STRATEGIES = {
  disclaimer: "Este material es exclusivamente educativo. Los ejemplos numéricos no son una previsión de resultados ni una promesa de beneficio. Ningún sistema de progresión, calculadora ni modelo elimina la aleatoriedad de los eventos deportivos. Las apuestas son solo para mayores de edad. No las financies con créditos, préstamos ni dinero necesario para los gastos diarios. En la práctica, ten en cuenta las reglas del mercado, los impuestos, las comisiones, los límites, las anulaciones y las normas sobre retiradas e interrupciones.",
  items: [
    {
      id:"arbitrage-betting", number:"01", title:"Arbitraje de apuestas",
      summary:"Cómo calcular el reparto de las apuestas cuando distintas casas ofrecen cuotas diferentes para el mismo mercado.",
      sources:"[1], [2]",
      intro:"El arbitraje (surebet) se produce cuando cuotas distintas permiten cubrir todos los resultados posibles con una apuesta total inferior al pago igualado. El resultado se basa en comparar precios, no en acertar el ganador.",
      sections:[
        {title:"Condición matemática",paragraphs:["En un mercado con un conjunto completo de resultados excluyentes, suma los inversos de las cuotas. Un resultado inferior a 1 indica un posible arbitraje."],formula:"Q = 1/O₁ + 1/O₂ + … + 1/Oₙ",note:"Condición: Q < 1. O es la cuota decimal de cada resultado."},
        {title:"Reparto de las apuestas",paragraphs:["Para igualar el pago, reparte la apuesta total S en proporción a los inversos de las cuotas."],formula:"Apuestaᵢ = S × (1/Oᵢ) ÷ Q",note:"Cada resultado bien liquidado da aproximadamente el mismo pago, S ÷ Q."},
        {title:"Ejemplo: un partido de tenis",paragraphs:["Un operador ofrece 2.10 por el jugador A y otro 2.10 por el jugador B. La suma de los inversos es 95,24%. Con un fondo de 1000 € apuestas 500 € a cada lado.","Un pago de 1050 € supone 50 € por encima de la apuesta total, es decir, un 5% antes de costes y ajustes de liquidación."],table:{headers:["Resultado","Cuota","Apuesta","Pago bruto"],rows:[["Jugador A","2.10","500 €","1050 €"],["Jugador B","2.10","500 €","1050 €"]]}},
        {title:"¿Qué puede estropear un sistema aparentemente seguro?",bullets:["La cuota puede cambiar antes de que se acepte la segunda apuesta, y el cálculo inicial deja de valer.","Todas las apuestas deben tener reglas de liquidación compatibles. Las diferencias en caso de retirada, walkover, prórroga o anulación pueden dejar un resultado sin cobertura completa.","El operador puede limitar o rechazar la apuesta. Los impuestos, las comisiones, el cambio de divisa y los límites de pago pueden comerse el margen. Por eso, Q por debajo de 1 es una señal para comprobar, no una garantía automática de beneficio: verifica la cobertura completa del mercado, los reglamentos y la aceptación de todas las apuestas."]}
      ],
      steps:["Busca el mismo mercado en varias casas y anota la cuota más alta para cada resultado posible.","Suma los inversos de las cuotas y comprueba que dé menos de 1.","Compara las reglas: retirada, prórroga y anulación deben liquidarse igual.","Reparte el importe, revisa otra vez las cuotas y solo entonces haz todas las apuestas."],
      pros:["El resultado no depende de quién gane si todos los desenlaces están cubiertos.","No hace falta estimar probabilidades, basta con comparar cuotas."],
      cons:["Las ocasiones son raras, pequeñas y desaparecen rápido.","La casa puede limitar tus apuestas y los impuestos suelen llevarse todo el beneficio."],
      takeaway:"El arbitraje exige cubrir por completo todos los resultados posibles. La condición matemática Q < 1 por sí sola no elimina el riesgo de cambio de cuota, las diferencias de reglamento, los límites ni los costes."
    },
    {
      id:"martingale", number:"02", title:"Martingale",
      summary:"Sistema de progresión que consiste en aumentar la apuesta tras perder, normalmente duplicándola.",
      sources:"[3], [4]",
      intro:"Martingale es uno de los esquemas de apuestas más conocidos. Su lógica es intuitiva: tras una apuesta perdida, la siguiente debe ser lo bastante grande para que una victoria cubra las pérdidas anteriores y deje un pequeño beneficio. Tras ganar, el ciclo empieza de nuevo.",
      sections:[
        {title:"¿Cómo es la progresión clásica?",paragraphs:["Con una apuesta inicial de 10 € y una cuota de 2.00, cada derrota duplica la siguiente apuesta. Ganar la quinta apuesta de la serie de ejemplo recupera las pérdidas anteriores y deja 10 € de beneficio en todo el ciclo."],table:{headers:["Número de apuesta","Apuesta","Resultado de ejemplo","Resultado total tras la apuesta"],rows:[["1","10 €","Perdida","-10 €"],["2","20 €","Perdida","-30 €"],["3","40 €","Perdida","-70 €"],["4","80 €","Perdida","-150 €"],["5","160 €","Ganada @ 2.00","+10 €"]]},note:"Con una cuota de 2.00, ganar la quinta apuesta da 160 € de beneficio neto en esa apuesta. Tras restar 150 € de pérdidas anteriores, quedan 10 € de beneficio en todo el ciclo."},
        {title:"¿Por qué no siempre basta con duplicar?",paragraphs:["La variante clásica funciona de forma más sencilla con una cuota de 2.00. Con otras cuotas hay que calcular la apuesta, no duplicarla mecánicamente. Si la pérdida total acumulada es L, el beneficio objetivo del ciclo es G y la cuota decimal de la siguiente apuesta es O, la apuesta mínima es:"],formula:"Nueva apuesta = (L + G) ÷ (O − 1)",note:"La fórmula supone una apuesta simple sin costes adicionales. Por ejemplo, tras perder 70 €, con una cuota de 1.80 y un objetivo de 10 €, la apuesta necesaria es de 100 €. Así pues, duplicar la última apuesta puede no recuperar las pérdidas."},
        {title:"La mayor limitación: la escala del riesgo",paragraphs:["La apuesta crece de forma exponencial. Con una base de 10 €, los siguientes niveles son 10, 20, 40, 80, 160, 320 y 640 €. Varias apuestas falladas seguidas pueden consumir muchas veces la apuesta inicial. A eso se suman los límites de las casas y el hecho de que el siguiente partido no tiene por qué salir como quiere el jugador."]}
      ],
      steps:["Fija el presupuesto de todo el ciclo y la apuesta máxima en la que paras.","Elige una apuesta inicial pequeña y calcula cuántas pérdidas seguidas aguanta el presupuesto.","Tras perder calcula la nueva apuesta con la fórmula; tras ganar vuelve a la inicial."],
      pros:["Una regla sencilla y fácil de entender.","Las rachas cortas de pérdidas acaban con un pequeño beneficio si alcanzan el presupuesto y el límite."],
      cons:["Una racha larga de pérdidas puede llevarse todo el presupuesto.","No mejora ni la probabilidad ni la cuota, así que el margen de la casa actúa igual."],
      takeaway:"Martingale no aumenta la probabilidad de acertar ni el valor esperado de la apuesta. Cambia pequeños resultados positivos frecuentes por pérdidas más raras pero potencialmente muy grandes. Un alto acierto en series cortas no demuestra ventaja."
    },
    {
      id:"masaniello", number:"03", title:"Sistema Masaniello",
      summary:"Planificación de una serie de apuestas según el presupuesto, el número de pronósticos y los aciertos previstos.",
      sources:"[5]",
      intro:"Masaniello es un método para planificar las apuestas de una serie cerrada. Antes de empezar el ciclo se fijan el presupuesto, el número de pronósticos, los aciertos esperados y un nivel aproximado de cuotas. Con ello se calcula un plan de apuestas sucesivas que debe llevar al resultado previsto si se cumplen las condiciones.",
      sections:[
        {title:"¿Qué parámetros hay que fijar?",bullets:["Presupuesto del ciclo – cantidad destinada solo a esta serie, que no debe ampliarse durante el proceso.","Número de apuestas – cuántos pronósticos simples e independientes forman el ciclo.","Aciertos previstos – cuántas victorias hacen falta para alcanzar el objetivo.","Cuota media – precio aproximado de las apuestas que se liquidarán en el ciclo.","Objetivo económico – resultado al que apunta el plan con el acierto previsto."]},
        {title:"Ejemplo de planificación de una serie",paragraphs:["Tomemos un presupuesto de 600 €, una serie de 8 apuestas simples, 5 aciertos previstos y una cuota media de 1.85. Estos datos son la entrada de una versión concreta de la calculadora Masaniello. La herramienta fija las apuestas y, tras cada liquidación, recalcula el resto del ciclo según el saldo actual y los aciertos que aún faltan."],note:"Importante: Masaniello tiene distintas implementaciones. No existe un estándar único para todas las calculadoras Masaniello. Cada versión puede definir de otra forma el objetivo, la reserva de capital y el recálculo de las apuestas restantes. No mezcles reglas de calculadoras distintas ni cambies los parámetros a mitad del ciclo."},
        {title:"Disciplina en la ejecución",paragraphs:["En el enfoque clásico, las apuestas deben ser simples y liquidarse una tras otra. El siguiente pronóstico se juega cuando se conoce el resultado del anterior, porque el plan depende del estado de la serie. Combinar varios pronósticos en una apuesta acumulada cambia la estructura de probabilidad y puede no encajar con los cálculos.","Conviene probar primero la versión elegida con datos históricos o en una hoja de simulación. Comprueba cómo se comporta con distintas secuencias de aciertos y fallos, no solo en el escenario previsto."]}
      ],
      steps:["Elige una calculadora Masaniello y no la cambies durante la serie.","Introduce el presupuesto, el número de apuestas, los aciertos esperados y la cuota media.","Haz las apuestas de una en una y recalcula la siguiente tras cada resultado.","Termina cuando alcances los aciertos previstos o ya no sea posible alcanzarlos."],
      pros:["Desde el principio se sabe cuánto se puede perder como máximo en la serie.","Permite varias pérdidas si se cumple el número total de aciertos."],
      cons:["Prever demasiados aciertos acaba con la pérdida de todo el presupuesto de la serie.","Es difícil de calcular sin calculadora y cada versión tiene reglas distintas."],
      takeaway:"Masaniello ordena el reparto de las apuestas en una serie, pero no hace más probables los pronósticos. El resultado depende de la calidad de la selección y de que el acierto previsto y las cuotas medias sean realistas."
    },
    {
      id:"kelly-criterion", number:"04", title:"Criterio de Kelly",
      summary:"Modelo matemático que determina qué parte del capital destinar a una apuesta según la ventaja estimada.",
      sources:"[6], [7]",
      intro:"El criterio de Kelly no solo responde a «¿tiene la apuesta valor esperado positivo?», sino también a «¿qué parte del capital disponible destinar a ella?». Su objetivo es maximizar el crecimiento del capital a largo plazo, suponiendo que la probabilidad y la cuota estén bien estimadas.",
      sections:[
        {title:"Fórmula para una apuesta de dos resultados",paragraphs:["En una apuesta simplificada de dos resultados, la parte del capital que indica el Kelly completo se calcula así:"],formula:"f = (p × O − 1) ÷ (O − 1)",note:"f – parte del bankroll; p – tu probabilidad de ganar; O – cuota decimal. Si f es cero o negativo, el modelo no indica ventaja positiva y, según este método, la apuesta es cero. La fórmula es una versión simplificada para una sola apuesta, sin posiciones simultáneas ni costes adicionales."},
        {title:"Ejemplo numérico",paragraphs:["Supongamos que la cuota es 2.10 y tu modelo estima la probabilidad de ganar en un 55%. Con estos supuestos, el Kelly completo indica alrededor del 14,1% del capital actual. Con un bankroll de 1000 € serían unos 141 €. Medio Kelly serían unos 70 € y un cuarto de Kelly unos 35 €."],table:{headers:["Variante","Parte del capital","Ejemplo para 1000 €"],rows:[["Kelly completo","14,1%","141 €"],["Medio Kelly","7,05%","70 €"],["Cuarto de Kelly","3,53%","35 €"]]}},
        {title:"¿Por qué se usa el Kelly fraccionario?",paragraphs:["El Kelly completo es sensible a los errores en la probabilidad. Si el modelo sobrestima la probabilidad de ganar, la apuesta calculada puede ser demasiado alta. Las variantes fraccionarias limitan la volatilidad y las caídas a cambio de un crecimiento más lento cuando la ventaja existe de verdad."]}
      ],
      steps:["Estima tu propia probabilidad de ganar antes de mirar la cuota.","Pon la probabilidad y la cuota en la fórmula o en la calculadora.","Si el resultado es negativo o cero, no apuestes.","Apuesta la mitad o un cuarto de la cantidad, porque la estimación suele fallar."],
      pros:["La apuesta crece con la ventaja y baja con el presupuesto.","Dice claramente cuándo no apostar."],
      cons:["Una estimación demasiado alta da una apuesta excesiva.","La apuesta completa provoca grandes oscilaciones del presupuesto."],
      takeaway:"Kelly no crea ventaja: aprovecha una ventaja que antes hay que estimar de forma fiable. Lo más difícil no es calcular la fórmula, sino comprobar que la probabilidad de entrada esté bien calibrada."
    },
    {
      id:"value-betting", number:"05", title:"Value Betting",
      summary:"Búsqueda de apuestas en las que tu estimación de la probabilidad es mayor que la que implica la cuota.",
      sources:"[8], [9]",
      intro:"Value betting no significa elegir el resultado más probable ni buscar cuotas altas. Se trata de encontrar un precio mejor del que justificaría la probabilidad real. Una apuesta puede perder y aun así haber sido una buena decisión al hacerla, si su valor esperado era positivo.",
      sections:[
        {title:"¿Cómo se calcula el umbral de rentabilidad?",paragraphs:["Con una cuota decimal O, la probabilidad necesaria para quedar a cero en una apuesta simple es 1/O. Tu estimación p debe superar ese umbral para que la apuesta tenga valor esperado positivo antes de otros costes."],formula:"EV por 1 unidad = p × O − 1",note:"Un EV positivo significa valor esperado positivo si p está bien estimado."},
        {title:"Ejemplo: cuota 1.90",paragraphs:["La cuota 1.90 equivale a un umbral bruto de alrededor del 52,63%. Si tu estimación, bien calibrada, es del 56%, el valor esperado de una apuesta de una unidad es 0,56 × 1,90 − 1 = 0,064, es decir, el 6,4% de la apuesta. Es una media matemática en una larga serie de apuestas similares, no el beneficio previsto en un solo partido."]},
        {title:"Margen del mercado y comparación de cuotas",paragraphs:["En mercados con varios resultados, la suma de los inversos de las cuotas suele superar el 100%. Es el margen de la casa. Por eso no conviene comparar sin más tu probabilidad con el valor bruto 1/O y olvidar los demás resultados. Ayuda estimar las probabilidades una vez descontado el margen y comparar precios entre operadores.","Un buen proceso de value betting exige registrar las previsiones antes del partido, evaluar la calibración del modelo, revisar la cuota de cierre y analizar los resultados con una muestra grande. Una sola apuesta acertada no confirma la ventaja, y una mala racha por sí sola no invalida un modelo bien construido."]}
      ],
      steps:["Valora la probabilidad del resultado con datos, no por simpatía.","Multiplícala por la cuota y resta 1. Un resultado por encima de cero indica valor.","Compara las cuotas de varias casas y elige la más alta.","Anota cada apuesta con tu estimación y revísala a lo largo de muchos partidos."],
      pros:["Se basa en el precio de la apuesta, no en una corazonada.","Tus estimaciones se pueden comprobar y mejorar."],
      cons:["Si la estimación es mala, el valor es solo aparente.","Las rachas largas de pérdidas ocurren incluso con buenas estimaciones."],
      takeaway:"El value es la relación entre probabilidad y precio, no una etiqueta para un pronóstico concreto. Sin un modelo de probabilidad fiable, el «value» no pasa de ser una suposición."
    },
    {
      id:"bankroll-management", number:"06", title:"Gestión del bankroll",
      summary:"Reglas para separar el presupuesto de juego, controlar las apuestas y limitar el riesgo de las malas rachas.",
      sources:"[10], [11]",
      intro:"El bankroll es una cantidad reservada de antemano para apostar. Gestionarlo consiste en planificar las apuestas para que un pronóstico fallado o una mala racha corta no acaben con toda la actividad. No es una forma de obtener ventaja sobre la cuota, sino un sistema de control de la exposición.",
      sections:[
        {title:"Reglas básicas",bullets:["Separa el bankroll del dinero para facturas, alquiler, ahorros y otras obligaciones. No lo amplíes después de perder.","Fija el presupuesto máximo y el límite de pérdidas por sesión o día antes de empezar.","Define una unidad (unit), por ejemplo el 1% de un bankroll de ejemplo. Así es más fácil comparar apuestas y resultados entre periodos.","No subas la apuesta para «recuperar» una pérdida anterior. El resultado de la apuesta anterior no mejora las opciones de la siguiente.","Lleva un registro: fecha, mercado, cuota, apuesta, resultado, origen de la previsión y posible cambio de cuota.","Observa no solo el beneficio, sino también el volumen, el yield, el ROI, la caída máxima del capital y la calidad de las previsiones."]},
        {title:"Ejemplo de unidad",paragraphs:["Si el bankroll de ejemplo es de 1000 € y la unidad es el 1%, una unidad vale 10 €. Una apuesta de 2 units son 20 €. En el modelo porcentual, la apuesta se recalcula al cambiar el saldo; con apuesta fija sigue igual hasta que el jugador cambie el plan."],table:{headers:["Medida","¿Qué muestra?"],rows:[["Unit","La unidad estándar de apuesta, que facilita las comparaciones."],["ROI / yield","La relación entre el resultado neto y el total apostado."],["Drawdown","La caída del capital desde un máximo anterior hasta un mínimo posterior."],["CLV","Si la cuota obtenida al apostar fue mejor que la cuota de cierre."]]}}
      ],
      pros:["Una pérdida no acaba con todo.","Es más fácil valorar los resultados porque las apuestas son comparables."],
      cons:["No convierte los malos pronósticos en buenos.","Exige seguir el plan también después de perder."],
      takeaway:"Una buena gestión del bankroll no garantiza beneficios, pero ayuda a superar la volatilidad sin aumentar el riesgo de forma caótica. Si perder la cantidad reservada fuera un problema, no debería destinarse a apuestas."
    },
    {
      id:"dutching", number:"07", title:"Dutching",
      summary:"Reparto de un fondo entre varios resultados elegidos para que cada uno dé un pago similar.",
      sources:"[12]",
      intro:"El dutching consiste en hacer varias apuestas a selecciones distintas dentro del mismo mercado. En lugar de jugar la misma cantidad a cada una, las apuestas se ajustan según las cuotas. El objetivo es igualar el pago bruto si gana cualquiera de las opciones elegidas.",
      sections:[
        {title:"Fórmula para repartir la apuesta",paragraphs:["La apuesta total se reparte entre las selecciones elegidas en proporción inversa a sus cuotas."],formula:"Apuestaᵢ = S × (1/Oᵢ) ÷ Σ(1/O)",note:"S – presupuesto total; Oᵢ – cuota de la selección elegida."},
        {title:"Ejemplo: tres resultados elegidos",paragraphs:["En el mercado de ganador del torneo eliges a tres personas con cuotas 2.50, 3.50 y 4.50. El fondo total es de 120 €. La calculadora de dutching lo repartirá más o menos así:"],table:{headers:["Selección","Cuota","Apuesta","Pago bruto"],rows:[["A","2.50","52,87 €","132,18 €"],["B","3.50","37,76 €","132,16 €"],["C","4.50","29,37 €","132,17 €"],["Total","—","120,00 €","unos 132,17 €"]]},note:"Si gana una de las tres personas elegidas, el pago será similar sea cual sea. Si gana alguien fuera de la lista, se pueden perder las tres apuestas."},
        {title:"Dutching y arbitraje",paragraphs:["El dutching no es automáticamente una surebet. Igualar los pagos entre las selecciones elegidas no cubre los resultados no jugados. Solo cuando el conjunto incluye todos los resultados posibles y la suma de los inversos de las cuotas es menor que 1 puede cumplirse la condición de arbitraje."]}
      ],
      steps:["Elige el mercado y los resultados que quieres cubrir.","Suma los inversos de sus cuotas. Un total menor que 1 da beneficio si aciertas uno de ellos.","Reparte la cantidad según la fórmula y haz todas las apuestas a la vez."],
      pros:["Basta con que acierte uno de los resultados elegidos.","El pago es parecido sea cual sea el que acierte."],
      cons:["Un resultado fuera de tu lista supone perder toda la cantidad.","Cada resultado añadido reduce el beneficio."],
      takeaway:"El dutching ayuda a repartir el presupuesto entre varios escenarios, pero no aumenta la probabilidad de que ocurra ninguno. Comprueba primero si cubres todo el mercado o solo los resultados elegidos."
    },
    {
      id:"dalembert-system", number:"08", title:"Sistema D’Alembert",
      summary:"Progresión más suave: tras perder, la apuesta sube una unidad y, tras ganar, baja una.",
      sources:"[13]",
      intro:"D’Alembert es un sistema progresivo que, a diferencia de Martingale, no duplica la cantidad tras cada derrota. Los cambios son lineales: una derrota sube la apuesta una unidad y una victoria la baja una unidad. Suele describirse para mercados con cuotas cercanas a 2.00.",
      sections:[
        {title:"Cómo funciona la regla",bullets:["Fija el valor de una unidad y empieza apostando una unidad.","Tras perder, aumenta la siguiente apuesta en una unidad.","Tras ganar, reduce la siguiente apuesta en una unidad, pero no bajes del mínimo fijado en el plan.","Antes de empezar, fija el límite de apuesta máxima y la pérdida máxima de toda la sesión."]},
        {title:"Ejemplo con una unidad de 5 €",table:{headers:["Evento","Apuesta realizada","Siguiente apuesta"],rows:[["Start","5 €","—"],["Perdida","5 €","10 €"],["Perdida","10 €","15 €"],["Victoria","15 €","10 €"],["Victoria","10 €","5 €"]]},note:"Es solo una variante de ejemplo. Las descripciones del sistema tratan de forma distinta el empate, el objetivo de la sesión y la apuesta mínima. Conviene adoptar una versión y no cambiarla durante el proceso."}
      ],
      pros:["Las apuestas suben más despacio que en Martingala.","La siguiente apuesta se calcula fácilmente de cabeza."],
      cons:["Tras una racha de pérdidas apuestas cada vez más, aunque la probabilidad no ha cambiado.","No elimina el margen de la casa, así que no cambia el resultado a largo plazo."],
      takeaway:"D’Alembert ordena los cambios de apuesta, pero no mejora la calidad de la selección. El resultado final sigue dependiendo de las probabilidades, las cuotas y los costes."
    },
    {
      id:"fibonacci-system", number:"09", title:"Sistema Fibonacci",
      summary:"Progresión basada en una sucesión en la que cada número es la suma de los dos anteriores.",
      sources:"[14], [15]",
      intro:"El sistema Fibonacci usa la sucesión 1, 1, 2, 3, 5, 8, 13, 21 y siguientes. La apuesta se multiplica por una unidad fija y, tras resolverse la apuesta, se avanza por la sucesión. En la variante más popular se avanza un lugar tras perder y se retroceden dos tras ganar.",
      sections:[
        {title:"Ejemplo de secuencia de apuestas",table:{headers:["Posición en la sucesión","Valor","Apuesta con una unidad de 5 €"],rows:[["1","1","5 €"],["2","1","5 €"],["3","2","10 €"],["4","3","15 €"],["5","5","25 €"],["6","8","40 €"],["7","13","65 €"]]}},
        {title:"¿Cómo moverse por la sucesión?",bullets:["Tras perder, avanza una posición a la derecha, lo que aumenta la siguiente apuesta.","Tras ganar, retrocede dos posiciones, lo que suele reducir la siguiente apuesta.","Si estás al principio de la sucesión, fija de antemano una regla que impida bajar de la primera posición.","Hay variantes que difieren en la posición inicial, los pasos de retroceso tras ganar y la condición para terminar la sesión. Al comparar resultados, comprueba qué versión exacta describe la calculadora o el autor."]},
        {title:"¿Qué aporta Fibonacci y qué no?",paragraphs:["Las apuestas crecen más despacio que en el Martingale clásico, pero en una mala racha larga las cantidades también se vuelven altas. La sucesión no predice el siguiente partido ni cambia la ventaja de la casa. Incluso varias victorias pueden no recuperar enseguida las pérdidas anteriores."]}
      ],
      pros:["Las apuestas salen directamente de la secuencia, sin más cálculos.","Las apuestas suben más despacio que al doblar."],
      cons:["En una racha larga de pérdidas las apuestas acaban siendo altas igualmente.","Una victoria no suele recuperar las pérdidas anteriores."],
      takeaway:"La sucesión de Fibonacci es una regla para cambiar la apuesta, no un modelo de probabilidad. No confundas la regularidad matemática de la sucesión con la previsibilidad de los resultados deportivos."
    },
    {
      id:"hedging", number:"10", title:"Hedging",
      summary:"Protección de una apuesta existente mediante otra al resultado contrario.",
      sources:"[2], [16]",
      intro:"El hedging consiste en abrir una posición adicional que limita el efecto de un resultado desfavorable de la apuesta original. Puede servir para asegurar un beneficio, reducir una posible pérdida o limitar la volatilidad. En el deporte suele significar apostar al resultado contrario tras un cambio de las cuotas o de la situación en el campo.",
      sections:[
        {title:"Ejemplo de cobertura de dos resultados",paragraphs:["Supongamos que apostaste 100 € a la victoria del jugador A con cuota 2.50. Más tarde puedes apostar al jugador B con cuota 1.80. Para igualar el resultado neto en ambos escenarios, la apuesta de cobertura es:"],formula:"H = S × O₁ ÷ O₂",note:"S – apuesta original; O₁ – cuota de la primera apuesta; O₂ – cuota del resultado contrario. En este ejemplo H = 100 × 2.50 ÷ 1.80, es decir, unos 138,89 €. Con dos resultados, reglas de liquidación idénticas y sin costes adicionales, el resultado neto será de unos 11,11 € gane quien gane."}, 
        {title:"Resultado en ambos escenarios",table:{headers:["Escenario","Primera apuesta","Hedge","Resultado total"],rows:[["Gana A","+150 €","−138,89 €","+11,11 €"],["Gana B","−100 €","+111,11 €","+11,11 €"]]}},
        {title:"¿Cuándo tiene sentido un hedge?",paragraphs:["La cobertura puede ser razonable cuando ha cambiado la valoración del riesgo, la apuesta original pesa demasiado en el capital o es posible limitar la pérdida a un nivel aceptable. No tiene por qué igualar por completo los resultados: un hedge parcial puede solo suavizar los escenarios extremos.","Hay que tener en cuenta la comisión de la bolsa de apuestas, los impuestos, el cambio de divisa, los límites, la posible no aceptación de la apuesta y las reglas específicas de liquidación. El cash-out que ofrece la casa no tiene por qué equivaler a cubrirse por cuenta propia a la cuota de mercado."]}
      ],
      steps:["Comprueba cuánto puedes ganar y perder con la primera apuesta.","Busca la cuota actual del resultado contrario y calcula la apuesta con la fórmula.","Compara el resultado con la oferta de cash-out y decide si cubres todo o una parte."],
      pros:["Permite asegurar un beneficio o reducir una pérdida antes del final.","Tú decides qué parte cubres."],
      cons:["Pagas el margen por segunda vez, así que renuncias a parte de la posible ganancia.","La cuota del resultado contrario puede desaparecer o bajar antes de que apuestes."],
      takeaway:"El hedging es una herramienta para gestionar una posición abierta. No siempre aumenta el beneficio esperado: a menudo cambia parte de la ganancia potencial por menor volatilidad o una pérdida limitada."
    },
    {
      id:"oscars-grind", number:"11", title:"Oscar’s Grind",
      summary:"Progresión que aumenta la apuesta tras ganar y suele mantenerla igual tras perder.",
      sources:"[17]",
      intro:"Oscar’s Grind es un sistema asociado a apuestas con un pago cercano a 1:1. A diferencia de Martingale, no sube la apuesta tras cada derrota. El aumento llega tras ganar, y la idea básica es alcanzar un pequeño objetivo de sesión fijado de antemano.",
      sections:[
        {title:"Reglas básicas",bullets:["Fija el presupuesto de la sesión, el tamaño de la unidad y el beneficio objetivo, por ejemplo una unidad.","Empieza con una apuesta de una unidad.","Tras perder o empatar, repite la misma apuesta.","Tras ganar, aumenta la siguiente apuesta en una unidad.","Termina la sesión al alcanzar el objetivo; si la siguiente victoria lo superase, en algunas versiones se reduce la apuesta a la cantidad necesaria."]},
        {title:"Ejemplo breve",paragraphs:["Con una unidad de 10 € empiezas con 10 €. Si pierdes la primera apuesta, la siguiente sigue siendo de 10 €. Cuando ganas la siguiente con cuota 2.00, el resultado del ciclo vuelve a cero. En la variante con objetivo de +10 €, la siguiente apuesta puede limitarse a 10 € para que una victoria cierre la sesión en el nivel previsto."]},
        {title:"¿Cuándo tiene dificultades el sistema?",paragraphs:["En una larga secuencia de derrotas el capital baja poco a poco, aunque la apuesta no suba. Si llega una racha de victorias, la progresión puede acelerarse, pero una derrota posterior con una apuesta mayor puede borrar buena parte del avance. El método también es sensible a cuotas alejadas de 2.00."]}
      ],
      pros:["La apuesta no sube después de perder.","La sesión tiene un objetivo claro y pequeño, y un final."],
      cons:["Una pérdida con la apuesta aumentada borra varias victorias anteriores.","La sesión puede durar mucho y no alcanzar el objetivo."],
      takeaway:"Oscar’s Grind limita el ritmo de aumento de las apuestas tras las pérdidas en comparación con Martingale, pero no garantiza beneficio en la sesión. El resultado sigue dependiendo de la probabilidad y del precio de la apuesta."
    },
    {
      id:"late-goals", number:"12", title:"Goles en los minutos finales",
      summary:"Análisis de los mercados de próximo gol y total de goles en los últimos minutos del partido.",
      sources:"[18], [19]",
      intro:"Las apuestas a goles en el tramo final aprovechan los cambios de ritmo y táctica que pueden aparecer al final del encuentro. El equipo que pierde suele arriesgar más, y el que gana puede replegarse o buscar contraataques. Eso no significa que todo partido tenga automáticamente más goles con el paso del tiempo.",
      sections:[
        {title:"Valora primero la situación, no solo el minuto",bullets:["Marcador y contexto de la tabla: ¿conviene el empate?, ¿alguno de los equipos necesita ganar?, ¿el resultado de la eliminatoria obliga a atacar?","Calidad de las ocasiones: los tiros a puerta, las ocasiones claras, las entradas en el área y las jugadas a balón parado son más útiles que el simple número de ataques.","Cambios tácticos: cambios ofensivos, un dibujo con más delanteros, presión alta o, al contrario, defensa cerrada y pérdida de tiempo.","Hechos del partido: tarjeta roja, lesión de un defensa clave, cambio de portero, cansancio y duración del tiempo añadido.","Perfil de los equipos: ritmo de juego, calidad del banquillo, forma de defender la ventaja y tendencia a crear o conceder ocasiones al final."]},
        {title:"Esquema práctico de observación",steps:["Antes del partido, define el perfil básico de ambos equipos: ritmo, goles, calidad de ataque y defensa, reacción al ponerse por delante y situación de la plantilla.","Durante el partido, valora si el juego confirma tus supuestos previos. No des por hecho que tener más posesión implica peligro real.","Compara tu estimación de la probabilidad del próximo gol con la cuota disponible en ese momento, teniendo en cuenta el tiempo restante y el margen.","Descarta la apuesta si no tienes datos suficientes o si la cuota ya refleja la ventaja que observas."]},
        {title:"¿Por qué hay que tener cuidado?",paragraphs:["Los estudios estadísticos sobre partidos de fútbol indican que la intensidad goleadora cambia con el tiempo y depende también del marcador y de la fuerza de los equipos. El que pierde puede aumentar la presión al final, pero el que gana también puede cerrar bien el partido. Las cuotas en vivo se actualizan precisamente para reflejar el estado cambiante del juego."]}
      ],
      pros:["Decides según lo que ocurre en el campo.","Puedes esperar y no apostar si el partido no confirma tus previsiones."],
      cons:["Las cuotas en vivo cambian rápido y suelen tener más margen.","Es fácil apostar con prisas por la emoción y el tiempo."],
      takeaway:"No apuestes «a un gol porque es el minuto 80». Busca un motivo concreto por el que el próximo gol sea más probable de lo que indica la cuota actual. Sin ventaja no hay apuesta."
    },
    {
      id:"underdog-betting", number:"13", title:"Underdogs",
      summary:"Cómo buscar valor del lado de un jugador o equipo infravalorado, en lugar de jugar contra el favorito solo por la sorpresa.",
      sources:"[9], [20]",
      intro:"Un underdog es un jugador o equipo que el mercado considera menos probable ganador. Una cuota más alta implica menor probabilidad, pero por sí sola no hace atractiva la apuesta. El valor aparece solo cuando la probabilidad real del no favorito es mayor de lo que sugiere el precio disponible.",
      sections:[
        {title:"Ejemplo: un no favorito con cuota 3.40",paragraphs:["La cuota 3.40 equivale a un umbral simple de rentabilidad de alrededor del 29,41%. Si un modelo sólido estima la probabilidad de victoria en un 32%, el valor esperado simplificado es 0,32 × 3.40 − 1 = 0,088, es decir, el 8,8% de la apuesta. Eso no significa que vaya a ganar un partido concreto, solo que el precio puede ser favorable si la probabilidad está bien estimada."]},
        {title:"¿Qué comprobar antes de elegir un underdog?",bullets:["Choque de estilos: ¿tiene el no favorito armas para neutralizar los puntos fuertes del favorito?","Situación de la plantilla y física: lesiones, sanciones, cansancio, viajes y poco descanso.","Condiciones de juego: superficie, clima, pista cubierta o estadio, altitud y particularidades del recinto.","Forma medida por la calidad del juego, no solo por el balance de victorias y derrotas.","Motivación y calendario: prioridades del equipo, rotaciones e importancia del siguiente partido.","Movimiento de la cuota y diferencias entre operadores: ¿el precio es atractivo frente al mercado o solo parece alto?"]},
        {title:"La trampa de la cuota alta",paragraphs:["Una cuota alta tienta porque un solo acierto puede dar un gran pago. Sin embargo, parte de los no favoritos tiene un precio correcto, y otros pueden estar incluso infravalorados por el mercado debido a la popularidad de apostar a los favoritos. En la literatura también se describe el favourite–longshot bias: en algunos mercados, las cuotas muy altas suelen ser relativamente menos favorables para el jugador que las más bajas. Eso no significa que todo underdog sea una mala selección: hay que valorar el precio y la probabilidad."]}
      ],
      steps:["Estima la probabilidad del menos favorito antes de mirar la cuota.","Compárala con el umbral de rentabilidad, es decir, 1 dividido entre la cuota.","Busca un motivo concreto de la ventaja: estilo, alineación, cansancio o superficie.","Apuesta menos que a un favorito, porque las pérdidas serán frecuentes."],
      pros:["Una victoria puede cubrir varias pérdidas.","La popularidad del favorito a veces sube la cuota de su rival."],
      cons:["La mayoría de estas apuestas se pierde, así que las rachas malas son largas.","Las cuotas muy altas suelen ser menos ventajosas de lo que parecen."],
      takeaway:"No busques la sorpresa. Busca una situación en la que la cuota del no favorito sea más alta de lo que debería según una estimación independiente y bien calibrada. Este enfoque exige ser selectivo y estar dispuesto a descartar la mayoría de los partidos."
    }
  ]
};