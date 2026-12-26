// Nazwy typów i rynków, które serwer układa po polsku (sport-tips.ts, late-runner.ts, rule-runner.ts), w języku strony. Liczby i nazwy własne zostają.
// Dane języka (sekcja "server" w i18n/<język>.json) wstawia tools/build-i18n.mjs. Nieznany tekst przechodzi bez zmian; pokrycie sprawdza tests/i18n.test.cjs.
(() => {
  const D = {"point":false,"exact":{"Zwycięzca meczu":"Ganador del partido","Zwycięzca meczu (z dogrywką)":"Ganador del partido (con prórroga)","Zwycięzca meczu (z dogrywką i karnymi)":"Ganador del partido (con prórroga y penaltis)","Wygrana w 60 minutach":"Ganador en 60 minutos","Liczba goli":"Total de goles","Liczba goli (z dogrywką)":"Total de goles (con prórroga)","Liczba goli w 60 minutach":"Total de goles en 60 minutos","Obie drużyny strzelą":"Ambos equipos marcan","Nie strzelą obie drużyny":"Ambos equipos marcan: no","Nie obie drużyny strzelą":"Ambos equipos marcan: no","Handicap (z dogrywką)":"Hándicap (con prórroga)","Suma punktów (z dogrywką)":"Total de puntos (con prórroga)","Zwycięzca meczu i suma punktów (z dogrywką)":"Ganador y total de puntos (con prórroga)","Zwycięzca 1. kwarty (remis przegrywa)":"Ganador del 1.er cuarto (el empate pierde)","Handicap w 1. kwarcie":"Hándicap del 1.er cuarto","Suma punktów w 1. kwarcie":"Total de puntos del 1.er cuarto","Liczba map":"Total de mapas","Handicap map":"Hándicap de mapas","Liczba gemów":"Total de juegos","Liczba setów":"Total de sets","Dokładny wynik w setach":"Resultado exacto en sets","Dokładny wynik":"Resultado exacto","Handicap setowy":"Hándicap de sets","Punkty zawodnika":"Puntos del jugador","Zbiórki zawodnika":"Rebotes del jugador","Asysty zawodnika":"Asistencias del jugador","Trójki zawodnika":"Triples del jugador","Przechwyty zawodnika":"Robos del jugador","Bloki zawodnika":"Tapones del jugador","Punkty i zbiórki zawodnika":"Puntos y rebotes del jugador","Punkty i asysty zawodnika":"Puntos y asistencias del jugador","Zbiórki i asysty zawodnika":"Rebotes y asistencias del jugador","Punkty, zbiórki i asysty zawodnika":"Puntos, rebotes y asistencias del jugador","Statystyki zawodnika":"Estadísticas del jugador","Kontuzja":"Lesión","Wycofanie":"Retirada","Walkower":"Walkover","Zmiana terminu lub miejsca":"Cambio de fecha o sede","Zmiana trenera":"Cambio de entrenador","Komunikat organizatora":"Comunicado del organizador","Zawieszenie":"Sanción","Inne":"Otros","Tenis":"Tenis","Konferencja Wschodnia":"Conferencia Este","Konferencja Zachodnia":"Conferencia Oeste","Super League (Grecja)":"Super League (Grecia)"},"units":{"pkt, zb. i as.":"pts + reb + ast","pkt i zb.":"pts + reb","pkt i as.":"pts + ast","zb. i as.":"reb + ast","gola":"goles","punktu":"puntos","mapy":"mapas","gema":"juegos","seta":"sets","zbiórki":"rebotes","asysty":"asistencias","trójki":"triples","przechwytu":"robos","bloku":"tapones"},"forms":{"over":"Más de {n} {u}","under":"Menos de {n} {u}","win":"{t} gana","winq1":"{t} gana el 1.er cuarto","win60":"{t} gana en 60 minutos","winover":"{t} gana y más de {n} {u}","winunder":"{t} gana y menos de {n} {u}","pover":"{t}: más de {n} {u}","punder":"{t}: menos de {n} {u}","q1":"{x} en el 1.er cuarto","in60":"{x} en 60 minutos","exact":"Resultado exacto {x}","no":"{t}: sin {x}"}}, F = D.forms, num = (n) => D.point ? n.replace(",", ".") : n, fill = (f, v) => f.replace(/\{(\w)\}/g, (_, k) => v[k] ?? "");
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
