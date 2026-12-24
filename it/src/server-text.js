// Nazwy typów i rynków, które serwer układa po polsku (sport-tips.ts, late-runner.ts, rule-runner.ts), w języku strony. Liczby i nazwy własne zostają.
// Dane języka (sekcja "server" w i18n/<język>.json) wstawia tools/build-i18n.mjs. Nieznany tekst przechodzi bez zmian; pokrycie sprawdza tests/i18n.test.cjs.
(() => {
  const D = {"point":false,"exact":{"Zwycięzca meczu":"Vincente partita","Zwycięzca meczu (z dogrywką)":"Vincente partita (supplementari inclusi)","Zwycięzca meczu (z dogrywką i karnymi)":"Vincente partita (supplementari e rigori inclusi)","Wygrana w 60 minutach":"Vincente in 60 minuti","Liczba goli":"Numero di gol","Liczba goli (z dogrywką)":"Numero di gol (supplementari inclusi)","Liczba goli w 60 minutach":"Numero di gol in 60 minuti","Obie drużyny strzelą":"Entrambe le squadre segnano","Nie strzelą obie drużyny":"Entrambe le squadre segnano: no","Nie obie drużyny strzelą":"Entrambe le squadre segnano: no","Handicap (z dogrywką)":"Handicap (supplementari inclusi)","Suma punktów (z dogrywką)":"Totale punti (supplementari inclusi)","Zwycięzca meczu i suma punktów (z dogrywką)":"Vincente e totale punti (supplementari inclusi)","Zwycięzca 1. kwarty (remis przegrywa)":"Vincente 1º quarto (il pareggio perde)","Handicap w 1. kwarcie":"Handicap 1º quarto","Suma punktów w 1. kwarcie":"Totale punti 1º quarto","Liczba map":"Numero di mappe","Handicap map":"Handicap mappe","Liczba gemów":"Numero di game","Liczba setów":"Numero di set","Dokładny wynik w setach":"Risultato esatto in set","Dokładny wynik":"Risultato esatto","Handicap setowy":"Handicap set","Punkty zawodnika":"Punti del giocatore","Zbiórki zawodnika":"Rimbalzi del giocatore","Asysty zawodnika":"Assist del giocatore","Trójki zawodnika":"Triple del giocatore","Przechwyty zawodnika":"Palle rubate del giocatore","Bloki zawodnika":"Stoppate del giocatore","Punkty i zbiórki zawodnika":"Punti e rimbalzi del giocatore","Punkty i asysty zawodnika":"Punti e assist del giocatore","Zbiórki i asysty zawodnika":"Rimbalzi e assist del giocatore","Punkty, zbiórki i asysty zawodnika":"Punti, rimbalzi e assist del giocatore","Statystyki zawodnika":"Statistiche del giocatore","Kontuzja":"Infortunio","Wycofanie":"Ritiro","Walkower":"Walkover","Zmiana terminu lub miejsca":"Cambio di data o sede","Zmiana trenera":"Cambio di allenatore","Komunikat organizatora":"Comunicato dell'organizzatore","Zawieszenie":"Squalifica","Inne":"Altro","Tenis":"Tennis","Konferencja Wschodnia":"Eastern Conference","Konferencja Zachodnia":"Western Conference","Super League (Grecja)":"Super League (Grecia)"},"units":{"pkt, zb. i as.":"pt + rim + ast","pkt i zb.":"pt + rim","pkt i as.":"pt + ast","zb. i as.":"rim + ast","gola":"gol","punktu":"punti","mapy":"mappe","gema":"game","seta":"set","zbiórki":"rimbalzi","asysty":"assist","trójki":"triple","przechwytu":"palle rubate","bloku":"stoppate"},"forms":{"over":"Over {n} {u}","under":"Under {n} {u}","win":"{t} vince","winq1":"{t} vince il 1º quarto","win60":"{t} vince in 60 minuti","winover":"{t} vince e over {n} {u}","winunder":"{t} vince e under {n} {u}","pover":"{t} over {n} {u}","punder":"{t} under {n} {u}","q1":"{x} nel 1º quarto","in60":"{x} in 60 minuti","exact":"Risultato esatto {x}","no":"{t}: nessuna {x}"}}, F = D.forms, num = (n) => D.point ? n.replace(",", ".") : n, fill = (f, v) => f.replace(/\{(\w)\}/g, (_, k) => v[k] ?? "");
  const units = Object.keys(D.units).map((u) => u.replace(/\./g, "\\.")).join("|"), TOTAL = new RegExp("^(?:(.+?) )?(powyżej|poniżej) (\\d+(?:,\\d+)?) (" + units + ")$", "i"), HCP = new RegExp("^(.+) ([+−-]\\d+(?:,\\d+)?)(?: (" + units + "))?$");
  const text = (s) => {
    if (Object.hasOwn(D.exact, s)) return D.exact[s];
    let m;
    if ((m = / w 1\. kwarcie$/.exec(s))) return fill(F.q1, { x: text(s.slice(0, m.index)) });
    if ((m = /^(.*) wygra 1\. kwartę$/.exec(s))) return fill(F.winq1, { t: m[1] });
    if ((m = /^(.*) wygra w 60 minutach$/.exec(s))) return fill(F.win60, { t: m[1] });
    if ((m = / w 60 minutach$/.exec(s))) return fill(F.in60, { x: text(s.slice(0, m.index)) });
    if ((m = /^(.*) wygra$/.exec(s))) return fill(F.win, { t: m[1] });
    if ((m = TOTAL.exec(s))) {
      const over = /ow/i.test(m[2]), v = { n: num(m[3]), u: D.units[m[4]] }, w = m[1] && / wygra i$/.test(m[1]);
      return fill(!m[1] ? (over ? F.over : F.under) : w ? (over ? F.winover : F.winunder) : over ? F.pover : F.punder, { ...v, t: w ? m[1].slice(0, -8) : m[1] });
    }
    if ((m = /^Dokładny wynik (.+)$/.exec(s))) return fill(F.exact, { x: m[1] });
    if ((m = /^(.+): bez (.+)$/.exec(s))) return fill(F.no, { t: m[1], x: m[2] });
    if ((m = HCP.exec(s))) return m[1] + " " + num(m[2]) + (m[3] ? " " + D.units[m[3]] : "");
    return s;
  };
  window.OwlServerText = (s) => text(String(s));
})();
