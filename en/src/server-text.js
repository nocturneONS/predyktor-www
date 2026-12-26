// Nazwy typów i rynków, które serwer układa po polsku (sport-tips.ts, late-runner.ts, rule-runner.ts), w języku strony. Liczby i nazwy własne zostają.
// Dane języka (sekcja "server" w i18n/<język>.json) wstawia tools/build-i18n.mjs. Nieznany tekst przechodzi bez zmian; pokrycie sprawdza tests/i18n.test.cjs.
(() => {
  const D = {"point":true,"exact":{"Zwycięzca meczu":"Match winner","Zwycięzca meczu (z dogrywką)":"Match winner (incl. overtime)","Zwycięzca meczu (z dogrywką i karnymi)":"Match winner (incl. overtime and shootout)","Wygrana w 60 minutach":"60-minute winner","Liczba goli":"Total goals","Liczba goli (z dogrywką)":"Total goals (incl. overtime)","Liczba goli w 60 minutach":"Total goals in 60 minutes","Obie drużyny strzelą":"Both teams to score","Nie strzelą obie drużyny":"Both teams to score: no","Nie obie drużyny strzelą":"Both teams to score: no","Handicap (z dogrywką)":"Handicap (incl. overtime)","Suma punktów (z dogrywką)":"Total points (incl. overtime)","Zwycięzca meczu i suma punktów (z dogrywką)":"Match winner and total points (incl. overtime)","Zwycięzca 1. kwarty (remis przegrywa)":"1st quarter winner (draw loses)","Handicap w 1. kwarcie":"1st quarter handicap","Suma punktów w 1. kwarcie":"1st quarter total points","Liczba map":"Total maps","Handicap map":"Map handicap","Liczba gemów":"Total games","Liczba setów":"Total sets","Dokładny wynik w setach":"Exact set score","Dokładny wynik":"Exact score","Handicap setowy":"Set handicap","Punkty zawodnika":"Player points","Zbiórki zawodnika":"Player rebounds","Asysty zawodnika":"Player assists","Trójki zawodnika":"Player threes","Przechwyty zawodnika":"Player steals","Bloki zawodnika":"Player blocks","Punkty i zbiórki zawodnika":"Player points + rebounds","Punkty i asysty zawodnika":"Player points + assists","Zbiórki i asysty zawodnika":"Player rebounds + assists","Punkty, zbiórki i asysty zawodnika":"Player points + rebounds + assists","Statystyki zawodnika":"Player stats","Kontuzja":"Injury","Wycofanie":"Withdrawal","Walkower":"Walkover","Zmiana terminu lub miejsca":"Schedule or venue change","Zmiana trenera":"Coaching change","Komunikat organizatora":"Organiser statement","Zawieszenie":"Suspension","Inne":"Other","Tenis":"Tennis","Konferencja Wschodnia":"Eastern Conference","Konferencja Zachodnia":"Western Conference","Super League (Grecja)":"Super League (Greece)","Handicap":"Handicap"},"units":{"pkt, zb. i as.":"pts + reb + ast","pkt i zb.":"pts + reb","pkt i as.":"pts + ast","zb. i as.":"reb + ast","gola":"goals","punktu":"points","mapy":"maps","gema":"games","seta":"sets","zbiórki":"rebounds","asysty":"assists","trójki":"threes","przechwytu":"steals","bloku":"blocks"},"forms":{"over":"Over {n} {u}","under":"Under {n} {u}","win":"{t} to win","winq1":"{t} to win the 1st quarter","win60":"{t} to win in 60 minutes","winover":"{t} to win and over {n} {u}","winunder":"{t} to win and under {n} {u}","pover":"{t} over {n} {u}","punder":"{t} under {n} {u}","q1":"{x} in the 1st quarter","in60":"{x} in 60 minutes","exact":"Exact score {x}","no":"{t}: no {x}"}}, F = D.forms, num = (n) => D.point ? n.replace(",", ".") : n, fill = (f, v) => f.replace(/\{(\w)\}/g, (_, k) => v[k] ?? "");
  const units = Object.keys(D.units).map((u) => u.replace(/\./g, "\\.")).join("|"), TOTAL = new RegExp("^(?:(.+?) )?(powyżej|poniżej) (\\d+(?:,\\d+)?)(?: (" + units + "))?$", "i"), HCP = new RegExp("^(.+) ([+−-]\\d+(?:,\\d+)?)(?: (" + units + "))?$");
  const text = (s) => {
    if (Object.hasOwn(D.exact, s)) return D.exact[s];
    let m;
    if ((m = / w 1\. kwarcie$/.exec(s))) return fill(F.q1, { x: text(s.slice(0, m.index)) });
    if ((m = /^(.*) wygra 1\. kwartę$/.exec(s))) return fill(F.winq1, { t: m[1] });
    if ((m = /^(.*) wygra w 60 minutach$/.exec(s))) return fill(F.win60, { t: m[1] });
    if ((m = / w 60 minutach$/.exec(s))) return fill(F.in60, { x: text(s.slice(0, m.index)) });
    if ((m = /^(.*) wygra$/.exec(s))) return fill(F.win, { t: m[1] });
    if ((m = TOTAL.exec(s))) {
      const over = /ow/i.test(m[2]), v = { n: num(m[3]), u: m[4] ? D.units[m[4]] : "" }, w = m[1] && / wygra i$/.test(m[1]);
      return fill(!m[1] ? (over ? F.over : F.under) : w ? (over ? F.winover : F.winunder) : over ? F.pover : F.punder, { ...v, t: w ? m[1].slice(0, -8) : m[1] }).trim();
    }
    if ((m = /^Dokładny wynik (.+)$/.exec(s))) return fill(F.exact, { x: m[1] });
    if ((m = /^(.+): bez (.+)$/.exec(s))) return fill(F.no, { t: m[1], x: m[2] });
    if ((m = HCP.exec(s))) return m[1] + " " + num(m[2]) + (m[3] ? " " + D.units[m[3]] : "");
    return s;
  };
  window.OwlServerText = (s) => text(String(s));
})();
