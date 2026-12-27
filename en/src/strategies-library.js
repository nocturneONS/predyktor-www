/* Owltips — biblioteka poradników edukacyjnych. Treść opracowana na podstawie dokumentu Owltips. */
window.OWLTIPS_STRATEGIES = {
  disclaimer: "This material is for educational purposes only. The numerical examples are neither a forecast of results nor a promise of profit. No staking progression, calculator or model removes the randomness of sporting events. Betting is for adults only. Do not fund it with credit, loans or money you need for everyday expenses. In practice, take into account market rules, tax, commission, limits, voided bets and the rules on retirements and interrupted play.",
  items: [
    {
      id:"arbitrage-betting", number:"01", title:"Arbitrage betting",
      summary:"How to calculate the split of stakes when different bookmakers offer different odds on the same market.",
      sources:"[1], [2]",
      intro:"Arbitrage (a surebet) occurs when different odds let you cover every possible outcome for a total stake lower than the equal payout. The result comes from comparing prices, not from picking the winner.",
      sections:[
        {title:"The mathematical condition",paragraphs:["For a market with a complete set of mutually exclusive outcomes, add up the reciprocals of the odds. A result below 1 indicates potential arbitrage."],formula:"Q = 1/O₁ + 1/O₂ + … + 1/Oₙ",note:"Condition: Q < 1. O stands for the decimal odds on a given outcome."},
        {title:"Splitting the stakes",paragraphs:["To equalise the payout, split the total stake S in proportion to the reciprocals of the odds."],formula:"Stakeᵢ = S × (1/Oᵢ) ÷ Q",note:"Every correctly settled outcome gives approximately the same payout, S ÷ Q."},
        {title:"Example: a tennis match",paragraphs:["One operator offers 2.10 on player A, another offers 2.10 on player B. The sum of the reciprocals is 95.24%. With a pot of $1000, you stake $500 on each side.","A payout of $1050 means a surplus of $50 over the total stake, or 5% before costs and settlement adjustments."],table:{headers:["Outcome","Odds","Stake","Gross payout"],rows:[["Player A","2.10","$500","$1050"],["Player B","2.10","$500","$1050"]]}},
        {title:"What can break a seemingly certain setup?",bullets:["The odds may change before the second bet is accepted, and the original balance no longer holds.","All bets must have matching settlement rules. Differences in how retirements, walkovers, extra time or voided bets are handled can leave an outcome without full cover.","The operator may limit or reject a stake. Tax, commission, currency conversion and payout limits can eat up the margin. That is why Q below 1 is a signal to check, not an automatic guarantee of profit: verify that the market is fully covered, read the rules and make sure all stakes are accepted."]}
      ],
      steps:["Find the same market at several bookmakers and note the highest odds for every possible outcome.","Add up the inverse of the odds and check that the sum is below 1.","Compare the rules: retirement, overtime and void bets must be settled the same way.","Split the stake, check the odds once more and only then place all the bets."],
      pros:["The result does not depend on who wins, as long as every outcome is covered.","You do not need to estimate chances, only to compare odds."],
      cons:["Opportunities are rare, small and disappear quickly.","A bookmaker may limit your stakes, and tax often takes the whole profit."],
      takeaway:"Arbitrage requires full cover of every possible outcome. The mathematical condition Q < 1 alone does not remove the risk of odds changes, differences in rules, limits or costs."
    },
    {
      id:"martingale", number:"02", title:"Martingale",
      summary:"A progression system based on increasing the stake after a loss, most often by doubling it.",
      sources:"[3], [4]",
      intro:"Martingale is one of the best-known staking schemes. Its logic is intuitive: after a lost bet, the next stake should be large enough for a win to cover the earlier losses and leave a small profit. After a win, the cycle starts again.",
      sections:[
        {title:"What does the classic progression look like?",paragraphs:["With a starting stake of $10 and odds of 2.00, each loss doubles the next stake. A win on the fifth bet of the example series recovers the earlier losses and leaves a profit of $10 for the whole cycle."],table:{headers:["Bet number","Stake","Example result","Running total after the bet"],rows:[["1","$10","Loss","-$10"],["2","$20","Loss","-$30"],["3","$40","Loss","-$70"],["4","$80","Loss","-$150"],["5","$160","Win @ 2.00","+$10"]]},note:"At odds of 2.00, a win on the fifth bet gives a net profit of $160 from that bet. After subtracting $150 of earlier losses, $10 of profit remains for the whole cycle."},
        {title:"Why is doubling not always enough?",paragraphs:["The classic version works most simply at odds of 2.00. At other odds the stake has to be calculated rather than doubled mechanically. If the total loss so far is L, the target profit for the cycle is G, and the decimal odds of the next bet are O, the minimum stake is:"],formula:"New stake = (L + G) ÷ (O − 1)",note:"The formula assumes a single bet and no extra costs. For example, after a loss of $70, at odds of 1.80 and with a target of $10, the required stake is $100. So simply doubling the last stake may not recover the losses."},
        {title:"The biggest limitation: the scale of the risk",paragraphs:["The stake grows exponentially. With a base of $10, the next levels are 10, 20, 40, 80, 160, 320 and 640 dollars. A few failed bets in a row can consume many times the original stake. On top of that come bookmaker limits and the fact that the next match is under no obligation to go the player's way."]}
      ],
      steps:["Set the budget for the whole cycle and the highest stake at which you stop.","Choose a small starting stake and work out how many losses in a row the budget can take.","After a loss work out the new stake with the formula, after a win go back to the first one."],
      pros:["A simple rule that is easy to understand.","Short losing runs end in a small profit if the budget and the limit allow it."],
      cons:["One longer losing run can take the whole budget.","It improves neither the chances nor the odds, so the bookmaker's margin works just the same."],
      takeaway:"Martingale does not increase the probability of winning or the expected value of a bet. It swaps frequent small winning sessions for rarer but potentially very large losses. A high success rate over short series is not proof of an edge."
    },
    {
      id:"masaniello", number:"03", title:"Masaniello system",
      summary:"Planning a series of bets based on a budget, the number of tips and the assumed number of winners.",
      sources:"[5]",
      intro:"Masaniello is a method of planning stakes in a closed series of bets. Before the cycle starts, you set the budget, the number of tips, the expected number of wins and an approximate level of odds. From these, a plan of successive stakes is calculated that should lead to the target result if the assumptions are met.",
      sections:[
        {title:"Which parameters do you need to set?",bullets:["Cycle budget – the amount set aside only for this series, which should not be topped up along the way.","Number of bets – how many single, independent tips will make up the cycle.","Assumed number of winners – how many wins are needed to reach the goal.","Average odds – the approximate price of the bets that will be settled in the cycle.","Financial goal – the result the plan should aim for at the assumed success rate."]},
        {title:"Example of planning a series",paragraphs:["Take a budget of $600, a series of 8 single bets, an assumption of 5 winners and average odds of 1.85. These figures are the input for a specific version of the Masaniello calculator. The tool sets the stakes, and after each settlement it recalculates the rest of the cycle from the current balance and the number of winners still needed."],note:"Important: Masaniello has various implementations. There is no single common standard for all Masaniello calculators. Different versions may define the goal, the capital reserve and the way remaining stakes are recalculated differently. Do not mix rules from different calculators or change the parameters halfway through a cycle."},
        {title:"Discipline in execution",paragraphs:["In the classic approach, bets should be singles and settled one after another. The next tip is placed once the result of the previous one is known, because the current plan depends on the state of the series. Combining several tips into an accumulator changes the probability structure and may not fit the calculations.","It is worth testing your chosen version on historical data or in a simulation spreadsheet first. Check how it behaves after different sequences of wins and losses, not only in a scenario that matches the assumptions."]}
      ],
      steps:["Choose one Masaniello calculator and do not change it during the series.","Enter the budget, the number of bets, the expected wins and the average odds.","Place the bets one at a time and recalculate the next stake after every result.","Stop when you reach the planned number of wins or can no longer reach it."],
      pros:["You know from the start how much you can lose in the series at most.","It allows for some losses as long as the total number of wins is right."],
      cons:["Expecting too many wins ends in losing the whole budget of the series.","It is hard to work out without a calculator, and versions follow different rules."],
      takeaway:"Masaniello organises how stakes are spread over a series, but it does not make the tips any more likely to win. The result depends on the quality of selection and on whether the assumed success rate and average odds are realistic."
    },
    {
      id:"kelly-criterion", number:"04", title:"Kelly criterion",
      summary:"A mathematical model that sets the share of capital to stake on a bet given an estimated edge.",
      sources:"[6], [7]",
      intro:"The Kelly criterion answers not only the question “does the bet have positive expected value?” but also “what share of the available capital should go on it?”. Its aim is to maximise the long-term growth rate of capital, assuming the probability and the odds are estimated correctly.",
      sections:[
        {title:"Formula for a two-outcome bet",paragraphs:["For a simplified two-outcome bet, the share of capital indicated by full Kelly can be calculated as follows:"],formula:"f = (p × O − 1) ÷ (O − 1)",note:"f – share of the bankroll; p – your own probability of winning; O – decimal odds. If f is zero or negative, the model shows no positive edge, and under this method the stake is zero. The formula is a simplified version for a single bet, with no simultaneous positions or extra costs."},
        {title:"Numerical example",paragraphs:["Suppose the odds are 2.10 and your own model puts the chance of winning at 55%. With these assumptions, full Kelly indicates about 14.1% of current capital. For a bankroll of $1000 that would be about $141. Half Kelly would mean about $70, and quarter Kelly about $35."],table:{headers:["Variant","Share of capital","Example for $1000"],rows:[["Full Kelly","14,1%","$141"],["Half Kelly","7,05%","$70"],["Quarter Kelly","3,53%","$35"]]}},
        {title:"Why use fractional Kelly?",paragraphs:["Full Kelly is sensitive to errors in the probability. If the model overstates the chance of winning, the calculated stake can be far too high. Fractional variants limit volatility and the size of drawdowns at the cost of slower growth when the edge really exists."]}
      ],
      steps:["Estimate your own chance of winning before you look at the odds.","Put the chance and the odds into the formula or into the calculator.","If the result is negative or zero, do not bet.","Stake half or a quarter of the result, because estimates of the chance are often wrong."],
      pros:["The stake grows with your edge and shrinks with your bankroll.","It says clearly when not to bet."],
      cons:["An estimate that is too high gives a stake that is too large.","The full stake makes the bankroll swing widely."],
      takeaway:"Kelly does not create an edge – it uses an edge that has to be reliably estimated first. The hardest part is not calculating the formula but checking whether the input probability is well calibrated."
    },
    {
      id:"value-betting", number:"05", title:"Value Betting",
      summary:"Looking for bets where your own estimate of the probability is higher than the probability implied by the odds.",
      sources:"[8], [9]",
      intro:"Value betting does not mean choosing the most likely outcome or looking for high odds. It is about finding a price that is better than the real chance of the event would justify. A bet can lose and still have been a good decision when it was placed, if its expected value was positive.",
      sections:[
        {title:"How do you calculate the break-even point?",paragraphs:["For decimal odds O, the probability needed to break even on a simple bet is 1/O. Your own estimate p should be higher than this threshold for the bet to have positive expected value before other costs."],formula:"EV per 1 unit = p × O − 1",note:"A positive EV means positive expected value if p is estimated correctly."},
        {title:"Example: odds of 1.90",paragraphs:["Odds of 1.90 correspond to a raw threshold of about 52.63%. If your own well-calibrated estimate is 56%, the expected value of a one-unit stake is 0.56 × 1.90 − 1 = 0.064, or 6.4% of the stake. This is a mathematical average over a long series of similar bets, not the expected profit from a single match."]},
        {title:"Market margin and comparing odds",paragraphs:["In markets with several outcomes, the sum of the reciprocals of the odds usually exceeds 100%. This is the bookmaker's margin. So you should not simply compare your own probability with the raw value of 1/O and forget about the other outcomes. It helps to estimate the probabilities after removing the margin and to compare prices across operators.","A good value betting process requires recording forecasts before the match, assessing the model's calibration, checking the closing odds and analysing results over a large sample. A single winning bet does not confirm an edge, and a losing streak on its own does not disprove a well-built model."]}
      ],
      steps:["Judge the chance of the outcome from data, not from sympathy.","Multiply it by the odds and subtract 1. A result above zero means value.","Compare the odds at several bookmakers and take the highest.","Write down every bet with your estimate and check it over many matches."],
      pros:["It rests on the price of the bet, not on a hunch.","You can check and improve your own estimates."],
      cons:["If the estimate is wrong, the value is only apparent.","Long losing runs happen even with good estimates."],
      takeaway:"Value is a relationship between probability and price, not a label attached to a particular tip. Without a reliable probability model, “value” remains only a guess."
    },
    {
      id:"bankroll-management", number:"06", title:"Bankroll management",
      summary:"Principles for separating your betting budget, controlling stakes and limiting the risk of losing streaks.",
      sources:"[10], [11]",
      intro:"A bankroll is an amount set aside in advance for betting. Managing it means planning stakes so that a single losing tip or a short losing streak does not end the whole activity. It is not a way to gain an edge over the odds but a system for controlling exposure.",
      sections:[
        {title:"Basic principles",bullets:["Keep your bankroll separate from money for bills, rent, savings and other commitments. Do not top it up after a loss.","Set a maximum budget and a loss limit for the session or day before you start.","Define a unit, for example 1% of an example bankroll. This makes it easier to compare stakes and results between periods.","Do not raise your stake to “win back” an earlier loss. The result of the previous bet does not improve the chances of the next one.","Keep a record: date, market, odds, stake, result, source of the forecast and any change in the odds.","Watch not only profit but also turnover, yield, ROI, maximum drawdown and the quality of your forecasts."]},
        {title:"Unit example",paragraphs:["If the example bankroll is $1000 and the chosen unit is 1%, one unit is worth $10. A bet of 2 units means $20. In a percentage model the stake is recalculated when the balance changes; with a flat stake it stays the same until the player changes the plan."],table:{headers:["Measure","What does it show?"],rows:[["Unit","A standard unit of stake that makes comparisons easier."],["ROI / yield","The ratio of the net result to the total amount staked."],["Drawdown","The fall in capital from an earlier peak to a later low."],["CLV","Whether the odds you got when placing the bet were better than the closing odds."]]}}
      ],
      pros:["One loss does not end your game.","Results are easier to judge because the stakes are comparable."],
      cons:["It does not turn weak picks into good ones.","It means sticking to the plan after a loss too."],
      takeaway:"Good bankroll management does not guarantee a profit, but it helps you get through volatility without chaotically increasing the risk. If losing the amount set aside would be a problem, it should not be used for betting."
    },
    {
      id:"dutching", number:"07", title:"Dutching",
      summary:"Spreading one pot over several chosen outcomes so that each of them gives a similar payout.",
      sources:"[12]",
      intro:"Dutching means placing several bets on different selections within the same market. Instead of backing each selection with the same amount, the stakes are set according to the odds. The aim is to equalise the gross payout if any of the chosen options wins.",
      sections:[
        {title:"Formula for splitting the stake",paragraphs:["The total stake is split between the chosen selections in inverse proportion to their odds."],formula:"Stakeᵢ = S × (1/Oᵢ) ÷ Σ(1/O)",note:"S – total budget; Oᵢ – odds of the chosen selection."},
        {title:"Example: three chosen outcomes",paragraphs:["In a tournament winner market you choose three people at odds of 2.50, 3.50 and 4.50. The whole pot is $120. A Dutching calculator will split it roughly like this:"],table:{headers:["Selection","Odds","Stake","Gross payout"],rows:[["A","2.50","$52.87","$132.18"],["B","3.50","$37.76","$132.16"],["C","4.50","$29.37","$132.17"],["Total","—","$120.00","about $132.17"]]},note:"If one of the three chosen people wins, the payout will be similar no matter which of them turns out to be the best. If someone outside the list wins, all three bets can lose."},
        {title:"Dutching and arbitrage",paragraphs:["Dutching is not automatically a surebet. Equalising payouts between chosen selections does not cover the outcomes you have not backed. Only when the set includes every possible outcome and the sum of the reciprocals of the odds is less than 1 can the setup meet the arbitrage condition."]}
      ],
      steps:["Choose the market and the outcomes you want to cover.","Add up the inverse of their odds. A sum below 1 gives a profit if one of them comes in.","Split the pool with the formula and place all the bets at the same time."],
      pros:["It is enough for one of the chosen outcomes to come in.","The return is similar whichever one it is."],
      cons:["An outcome outside your list means losing the whole pool.","Every outcome you add reduces the profit."],
      takeaway:"Dutching helps you spread a budget over several scenarios, but it does not increase the probability that any of them will happen. First check whether you are covering the whole market or only selected outcomes."
    },
    {
      id:"dalembert-system", number:"08", title:"D’Alembert system",
      summary:"A gentler progression: after a loss the stake goes up by one unit, and after a win it goes down by one.",
      sources:"[13]",
      intro:"D’Alembert is a progressive staking system which, unlike Martingale, does not double the amount after every loss. The changes are linear: a loss moves the stake up by one unit and a win moves it down by one unit. It is usually described for markets with odds close to 2.00.",
      sections:[
        {title:"How the rule works",bullets:["Set the value of one unit and start with a stake of one unit.","After a loss, raise the next stake by one unit.","After a win, lower the next stake by one unit, but do not go below the minimum set in your plan.","Before you start, set a limit on the maximum stake and on the maximum loss for the whole session."]},
        {title:"Example with a $5 unit",table:{headers:["Event","Stake placed","Next stake"],rows:[["Start","$5","—"],["Loss","$5","$10"],["Loss","$10","$15"],["Win","$15","$10"],["Win","$10","$5"]]},note:"This is only one example of the rule. Descriptions of the system differ on how to treat a draw, reaching the session goal and the minimum stake. It is best to adopt one version and not change it along the way."}
      ],
      pros:["Stakes grow more slowly than in the Martingale.","The next stake is easy to work out in your head."],
      cons:["After a losing run you stake more and more although the chance has not changed.","It does not remove the bookmaker's margin, so it does not change the long-term result."],
      takeaway:"D’Alembert brings order to stake changes but does not improve the quality of selection. The final result still depends on probabilities, odds and costs."
    },
    {
      id:"fibonacci-system", number:"09", title:"Fibonacci system",
      summary:"A progression based on a sequence in which each number is the sum of the previous two.",
      sources:"[14], [15]",
      intro:"The Fibonacci system uses the sequence 1, 1, 2, 3, 5, 8, 13, 21 and so on. The stake is multiplied by a set unit, and after a bet is settled you move along the sequence. In the popular version you move one place forward after a loss and two places back after a win.",
      sections:[
        {title:"Example sequence of stakes",table:{headers:["Position in the sequence","Value","Stake with a $5 unit"],rows:[["1","1","$5"],["2","1","$5"],["3","2","$10"],["4","3","$15"],["5","5","$25"],["6","8","$40"],["7","13","$65"]]}},
        {title:"How do you move along the sequence?",bullets:["After a loss, move one position to the right, which raises the next stake.","After a win, go back two positions, which usually lowers the next stake.","If you are at the start of the sequence, decide in advance on a rule that stops you from going below the first position.","There are variants that differ in the starting position, the number of steps back after a win and the condition for ending the session. When comparing results, check exactly which version the calculator or author describes."]},
        {title:"What does Fibonacci give you, and what does it not?",paragraphs:["Stakes grow more slowly than in the classic Martingale, but over a long losing streak the amounts also become high. The sequence does not predict the result of the next match and does not change the bookmaker's advantage. Even several wins may not immediately recover earlier losses."]}
      ],
      pros:["The stakes follow directly from the sequence, with no extra maths.","Stakes grow more slowly than when doubling."],
      cons:["In a longer losing run the stakes still become high.","One win usually does not recover earlier losses."],
      takeaway:"The Fibonacci sequence is a rule for changing the stake, not a probability model. Do not confuse the mathematical regularity of the sequence with the predictability of sports results."
    },
    {
      id:"hedging", number:"10", title:"Hedging",
      summary:"Protecting an existing bet by placing another stake on the opposite outcome.",
      sources:"[2], [16]",
      intro:"Hedging means opening an additional position that limits the effect of an unfavourable result of the original bet. It can be used to lock in a profit, reduce a potential loss or limit volatility. In sport it most often means backing the opposite outcome after the odds or the situation on the pitch have changed.",
      sections:[
        {title:"Example of covering two outcomes",paragraphs:["Suppose you originally staked $100 on player A to win at odds of 2.50. Later you can back player B at odds of 1.80. To equalise the net result in both scenarios, the hedging stake is:"],formula:"H = S × O₁ ÷ O₂",note:"S – original stake; O₁ – odds of the first bet; O₂ – odds on the opposite outcome. In this example H = 100 × 2.50 ÷ 1.80, or about $138.89. Assuming two outcomes, identical settlement rules and no extra fees, the net result will be about $11.11 whoever wins."}, 
        {title:"Result in both scenarios",table:{headers:["Scenario","First bet","Hedge","Total result"],rows:[["A wins","+$150","−$138.89","+$11.11"],["B wins","−$100","+$111.11","+$11.11"]]}},
        {title:"When does a hedge make sense?",paragraphs:["Hedging can be rational when the assessment of the risk has changed, the original bet has become too large a share of your capital, or there is a chance to limit the loss to an acceptable level. It does not have to mean fully equalising the results: a partial hedge may only soften the extreme scenarios.","You need to take into account exchange commission, tax, currency differences, limits, the possibility that a bet will not be accepted and specific settlement rules. A cash-out offered by the bookmaker is not necessarily equivalent to hedging on your own at market odds."]}
      ],
      steps:["Check how much you can win and lose on the first bet.","Find the current odds for the opposite outcome and work out the stake with the formula.","Compare the result with the cash-out offer and decide whether to hedge all of it or part of it."],
      pros:["It lets you lock in a profit or cut a loss before the match ends.","You decide how much of it to hedge."],
      cons:["You pay the margin a second time, so you give up part of the possible win.","The odds for the opposite outcome may disappear or drop before you place the bet."],
      takeaway:"Hedging is a tool for managing an open position. It does not always increase the expected profit – it often swaps part of the potential winnings for lower volatility or a limited loss."
    },
    {
      id:"oscars-grind", number:"11", title:"Oscar’s Grind",
      summary:"A progression that raises the stake after a win and usually keeps it at the same level after a loss.",
      sources:"[17]",
      intro:"Oscar’s Grind is a staking system associated with bets that pay close to 1:1. Unlike Martingale, it does not raise the stake after every loss. The increase comes after a win, and the basic idea is to reach a small session goal set in advance.",
      sections:[
        {title:"Basic rules",bullets:["Set a session budget, the size of the unit and a target profit, for example one unit.","Start with a stake of one unit.","After a loss or a draw, repeat the same stake.","After a win, raise the next stake by one unit.","End the session when you reach the goal; if the next win would go past the goal, some versions reduce the stake to the amount needed to reach it."]},
        {title:"A short example",paragraphs:["With a $10 unit you start with $10. If you lose the first bet, the next stake is still $10. When you win the next bet at odds of 2.00, the result of the whole cycle returns to zero. In a version with a goal of +$10, the next bet may be limited to $10 so that a win closes the session at the planned level."]},
        {title:"When does the system struggle?",paragraphs:["Over a long losing sequence the capital gradually shrinks even though the stake does not grow. If a winning streak appears, the progression can speed up, but a later loss at a higher stake can wipe out much of the earlier progress. The method is also sensitive to odds that differ from 2.00."]}
      ],
      pros:["The stake does not grow after a loss.","A session has a clear, small target and an end."],
      cons:["A loss at a raised stake wipes out several earlier wins.","A session can last very long and never reach its target."],
      takeaway:"Oscar’s Grind limits how fast stakes grow after losses compared with Martingale, but it does not guarantee a session profit. The result still depends on the probability and the price of the bet."
    },
    {
      id:"late-goals", number:"12", title:"Late goals",
      summary:"Analysis of next-goal and total-goals markets in the final minutes of a match.",
      sources:"[18], [19]",
      intro:"Bets on late goals use the changes in tempo and tactics that can appear towards the end of a match. The losing team often takes more risks, while the leading team may drop back to defend or look for counter-attacks. This does not mean, however, that every match automatically becomes higher-scoring as time passes.",
      sections:[
        {title:"Assess the situation first, not just the minute",bullets:["Score and table context: does a draw suit either team, does one of them have to win, does the aggregate score force them to attack?","Quality of chances: shots on target, high-quality chances, entries into the penalty area and set-piece opportunities are more useful than the number of attacks alone.","Tactical changes: attacking substitutions, a formation with more forwards, pressing or, on the contrary, deep defending and time-wasting.","Match events: a red card, an injury to a key defender, a change of goalkeeper, fatigue and the length of added time.","Team profile: tempo of play, quality of the bench, how they defend a lead and their tendency to create or concede chances late on."]},
        {title:"A practical way to observe a match",steps:["Before the match, define the basic profile of both teams: tempo, goals, quality of attack and defence, how they react to taking the lead, and squad news.","During the match, judge whether the course of play confirms your pre-match assumptions. Do not assume that having more possession means a real threat.","Compare your own estimate of the probability of the next goal with the odds available at that moment, taking into account the time left and the margin.","Skip the bet if you do not have enough data or if the odds already reflect the advantage you see."]},
        {title:"Why do you need to be careful?",paragraphs:["Statistical research on football matches shows that scoring intensity changes over time and also depends on the current score and the strength of the teams. The losing team may increase the pressure late on, but the leading team may also close the match out successfully. Live odds are updated precisely to reflect the changing state of play."]}
      ],
      pros:["You base the decision on what is happening on the pitch.","You can wait and not bet if the match does not confirm your view."],
      cons:["Live odds change quickly and usually carry a higher margin.","It is easy to bet hastily under emotion and time pressure."],
      takeaway:"Do not back “a goal because it is the 80th minute”. Look for a specific reason why the next goal is more likely than the current odds suggest. No edge means no bet."
    },
    {
      id:"underdog-betting", number:"13", title:"Underdogs",
      summary:"How to look for value on the side of an underrated player or team instead of betting against the favourite just for the upset.",
      sources:"[9], [20]",
      intro:"An underdog is a player or team the market considers less likely to win. Higher odds mean a lower implied chance, but on their own they do not make a bet attractive. Value appears only when the outsider's real chance is higher than the available price suggests.",
      sections:[
        {title:"Example: an outsider at odds of 3.40",paragraphs:["Odds of 3.40 correspond to a simple break-even threshold of about 29.41%. If a sound model puts the chance of winning at 32%, the simplified expected value is 0.32 × 3.40 − 1 = 0.088, or 8.8% of the stake. This does not mean the outsider will win a particular match – only that the price may be favourable if the probability is estimated correctly."]},
        {title:"What should you check before choosing an underdog?",bullets:["Match-up of styles: does the outsider have the tools to neutralise the favourite's biggest strengths?","Squad and physical condition: injuries, suspensions, fatigue, travel and short rest.","Playing conditions: surface, weather, indoor or outdoor venue, altitude and the specifics of the ground.","Form measured by quality of play, not just the win–loss record.","Motivation and schedule: the team's priorities, squad rotation and the importance of the next match.","Odds movement and differences between operators: is the price attractive compared with the market, or does it only look high?"]},
        {title:"The high-odds trap",paragraphs:["High odds are tempting because one win can bring a large payout. However, some outsiders are priced correctly, and some may even be rated too low by the market because bets on favourites are popular. The literature also describes the favourite–longshot bias: in some markets, very long odds tend to be less favourable for the player than shorter prices. This does not mean that every underdog is a bad selection – it means you have to assess the price and the probability."]}
      ],
      steps:["Estimate the weaker side's chance before you check the odds.","Compare it with the break-even chance, which is 1 divided by the odds.","Look for a specific reason for the edge: playing style, line-up, fatigue or surface.","Stake less than on a favourite, because losses will be frequent."],
      pros:["One win can cover several losses.","A popular favourite sometimes pushes up the odds on the opponent."],
      cons:["Most of these bets lose, so losing runs are long.","Very high odds are often worse value than they look."],
      takeaway:"Do not look for an upset. Look for a situation where the odds on the outsider are higher than they should be according to an independent, well-calibrated estimate. This approach requires being selective and ready to skip most matches."
    }
  ]
};