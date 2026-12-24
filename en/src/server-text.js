// Angielskie nazwy typów i rynków, które serwer układa po polsku (sport-tips.ts, late-runner.ts, rule-runner.ts). Liczby i nazwy własne zostają.
// Nieznany tekst przechodzi bez zmian; pokrycie sprawdza tests/i18n.test.cjs.
(() => {
  const EXACT = { "Zwycięzca meczu": "Match winner", "Zwycięzca meczu (z dogrywką)": "Match winner (incl. overtime)", "Zwycięzca meczu (z dogrywką i karnymi)": "Match winner (incl. overtime and shootout)", "Wygrana w 60 minutach": "60-minute winner",
    "Liczba goli": "Total goals", "Liczba goli (z dogrywką)": "Total goals (incl. overtime)", "Liczba goli w 60 minutach": "Total goals in 60 minutes", "Obie drużyny strzelą": "Both teams to score", "Nie strzelą obie drużyny": "Both teams to score: no", "Nie obie drużyny strzelą": "Both teams to score: no",
    "Handicap (z dogrywką)": "Handicap (incl. overtime)", "Suma punktów (z dogrywką)": "Total points (incl. overtime)", "Zwycięzca meczu i suma punktów (z dogrywką)": "Match winner and total points (incl. overtime)", "Zwycięzca 1. kwarty (remis przegrywa)": "1st quarter winner (draw loses)", "Handicap w 1. kwarcie": "1st quarter handicap", "Suma punktów w 1. kwarcie": "1st quarter total points",
    "Liczba map": "Total maps", "Handicap map": "Map handicap", "Liczba gemów": "Total games", "Liczba setów": "Total sets", "Dokładny wynik w setach": "Exact set score", "Dokładny wynik": "Exact score", "Handicap setowy": "Set handicap",
    "Punkty zawodnika": "Player points", "Zbiórki zawodnika": "Player rebounds", "Asysty zawodnika": "Player assists", "Trójki zawodnika": "Player threes", "Przechwyty zawodnika": "Player steals", "Bloki zawodnika": "Player blocks", "Punkty i zbiórki zawodnika": "Player points + rebounds", "Punkty i asysty zawodnika": "Player points + assists",
    "Zbiórki i asysty zawodnika": "Player rebounds + assists", "Punkty, zbiórki i asysty zawodnika": "Player points + rebounds + assists", "Statystyki zawodnika": "Player stats",
    Kontuzja: "Injury", Wycofanie: "Withdrawal", Walkower: "Walkover", "Zmiana terminu lub miejsca": "Schedule or venue change", "Zmiana trenera": "Coaching change", "Komunikat organizatora": "Organiser statement", Zawieszenie: "Suspension", Inne: "Other", Tenis: "Tennis", "Konferencja Wschodnia": "Eastern Conference", "Konferencja Zachodnia": "Western Conference", "Super League (Grecja)": "Super League (Greece)" };
  const UNIT = { "pkt, zb. i as.": "pts + reb + ast", "pkt i zb.": "pts + reb", "pkt i as.": "pts + ast", "zb. i as.": "reb + ast", gola: "goals", punktu: "points", mapy: "maps", gema: "games", seta: "sets", "zbiórki": "rebounds", asysty: "assists", "trójki": "threes", przechwytu: "steals", bloku: "blocks" };
  const units = Object.keys(UNIT).map((u) => u.replace(/\./g, "\\.")).join("|"), dot = (n) => n.replace(",", ".");
  window.OwlServerText = (s) => EXACT[s] ?? s
    .replace(new RegExp("(^| i | )(Powyżej|powyżej|Poniżej|poniżej) (\\d+(?:,\\d+)?) (" + units + ")(?= |$)"), (_, a, w, n, u) => (a === " i " ? " and " : a) + (/^P/.test(w) ? (/ow/.test(w) ? "Over" : "Under") : /ow/.test(w) ? "over" : "under") + " " + dot(n) + " " + UNIT[u])
    .replace(new RegExp(" ([+−-]\\d+(?:,\\d+)?)(?: (" + units + "))?(?= |$)"), (_, n, u) => " " + dot(n) + (u ? " " + UNIT[u] : ""))
    .replace(/ wygra 1\. kwartę$/, " to win the 1st quarter").replace(/ wygra w 60 minutach$/, " to win in 60 minutes").replace(/ wygra(?= and |$)/, " to win")
    .replace(/ w 1\. kwarcie$/, " in the 1st quarter").replace(/ w 60 minutach$/, " in 60 minutes").replace(/^Dokładny wynik /, "Exact score ").replace(/: bez /, ": no ");
})();
