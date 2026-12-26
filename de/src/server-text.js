// Nazwy typów i rynków, które serwer układa po polsku (sport-tips.ts, late-runner.ts, rule-runner.ts), w języku strony. Liczby i nazwy własne zostają.
// Dane języka (sekcja "server" w i18n/<język>.json) wstawia tools/build-i18n.mjs. Nieznany tekst przechodzi bez zmian; pokrycie sprawdza tests/i18n.test.cjs.
(() => {
  const D = {"point":false,"exact":{"Zwycięzca meczu":"Sieger des Spiels","Zwycięzca meczu (z dogrywką)":"Sieger des Spiels (inkl. Verlängerung)","Zwycięzca meczu (z dogrywką i karnymi)":"Sieger des Spiels (inkl. Verlängerung und Penaltyschießen)","Wygrana w 60 minutach":"Sieger nach 60 Minuten","Liczba goli":"Anzahl Tore","Liczba goli (z dogrywką)":"Anzahl Tore (inkl. Verlängerung)","Liczba goli w 60 minutach":"Anzahl Tore in 60 Minuten","Obie drużyny strzelą":"Beide Teams treffen","Nie strzelą obie drużyny":"Beide Teams treffen: Nein","Nie obie drużyny strzelą":"Beide Teams treffen: Nein","Handicap (z dogrywką)":"Handicap (inkl. Verlängerung)","Suma punktów (z dogrywką)":"Gesamtpunkte (inkl. Verlängerung)","Zwycięzca meczu i suma punktów (z dogrywką)":"Sieger und Gesamtpunkte (inkl. Verlängerung)","Zwycięzca 1. kwarty (remis przegrywa)":"Sieger 1. Viertel (Unentschieden verliert)","Handicap w 1. kwarcie":"Handicap im 1. Viertel","Suma punktów w 1. kwarcie":"Gesamtpunkte im 1. Viertel","Liczba map":"Anzahl Maps","Handicap map":"Map-Handicap","Liczba gemów":"Anzahl Games","Liczba setów":"Anzahl Sätze","Dokładny wynik w setach":"Genaues Satzergebnis","Dokładny wynik":"Genaues Ergebnis","Handicap setowy":"Satz-Handicap","Punkty zawodnika":"Punkte des Spielers","Zbiórki zawodnika":"Rebounds des Spielers","Asysty zawodnika":"Assists des Spielers","Trójki zawodnika":"Dreier des Spielers","Przechwyty zawodnika":"Steals des Spielers","Bloki zawodnika":"Blocks des Spielers","Punkty i zbiórki zawodnika":"Punkte und Rebounds des Spielers","Punkty i asysty zawodnika":"Punkte und Assists des Spielers","Zbiórki i asysty zawodnika":"Rebounds und Assists des Spielers","Punkty, zbiórki i asysty zawodnika":"Punkte, Rebounds und Assists des Spielers","Statystyki zawodnika":"Spielerstatistiken","Kontuzja":"Verletzung","Wycofanie":"Rückzug","Walkower":"Walkover","Zmiana terminu lub miejsca":"Termin- oder Ortsänderung","Zmiana trenera":"Trainerwechsel","Komunikat organizatora":"Mitteilung des Veranstalters","Zawieszenie":"Sperre","Inne":"Sonstiges","Tenis":"Tennis","Konferencja Wschodnia":"Eastern Conference","Konferencja Zachodnia":"Western Conference","Super League (Grecja)":"Super League (Griechenland)"},"units":{"pkt, zb. i as.":"Pkt + Reb + Ast","pkt i zb.":"Pkt + Reb","pkt i as.":"Pkt + Ast","zb. i as.":"Reb + Ast","gola":"Tore","punktu":"Punkte","mapy":"Maps","gema":"Games","seta":"Sätze","zbiórki":"Rebounds","asysty":"Assists","trójki":"Dreier","przechwytu":"Steals","bloku":"Blocks"},"forms":{"over":"Über {n} {u}","under":"Unter {n} {u}","win":"{t} gewinnt","winq1":"{t} gewinnt das 1. Viertel","win60":"{t} gewinnt in 60 Minuten","winover":"{t} gewinnt und über {n} {u}","winunder":"{t} gewinnt und unter {n} {u}","pover":"{t} über {n} {u}","punder":"{t} unter {n} {u}","q1":"{x} im 1. Viertel","in60":"{x} in 60 Minuten","exact":"Genaues Ergebnis {x}","no":"{t}: kein {x}"}}, F = D.forms, num = (n) => D.point ? n.replace(",", ".") : n, fill = (f, v) => f.replace(/\{(\w)\}/g, (_, k) => v[k] ?? "");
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
