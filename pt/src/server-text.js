// Nazwy typów i rynków, które serwer układa po polsku (sport-tips.ts, late-runner.ts, rule-runner.ts), w języku strony. Liczby i nazwy własne zostają.
// Dane języka (sekcja "server" w i18n/<język>.json) wstawia tools/build-i18n.mjs. Nieznany tekst przechodzi bez zmian; pokrycie sprawdza tests/i18n.test.cjs.
(() => {
  const D = {"point":false,"exact":{"Zwycięzca meczu":"Vencedor do jogo","Wygrana w 60 minutach":"Vencedor em 60 minutos","Liczba goli":"Total de golos","Liczba goli (z dogrywką)":"Total de golos (com prolongamento)","Liczba goli w 60 minutach":"Total de golos em 60 minutos","Obie drużyny strzelą":"Ambas as equipas marcam","Nie strzelą obie drużyny":"Ambas as equipas marcam: não","Nie obie drużyny strzelą":"Ambas as equipas marcam: não","Zwycięzca 1. kwarty (remis przegrywa)":"Vencedor do 1.º período (o empate perde)","Handicap w 1. kwarcie":"Handicap no 1.º período","Suma punktów w 1. kwarcie":"Total de pontos no 1.º período","Liczba map":"Total de mapas","Handicap map":"Handicap de mapas","Liczba gemów":"Total de jogos (games)","Liczba setów":"Total de sets","Dokładny wynik w setach":"Resultado exato em sets","Dokładny wynik":"Resultado exato","Handicap setowy":"Handicap de sets","Punkty":"Pontos","Zbiórki":"Ressaltos","Asysty":"Assistências","Trójki":"Triplos","Bloki":"Desarmes de lançamento","Przechwyty":"Roubos de bola","Punkty i zbiórki":"Pontos e ressaltos","Punkty i asysty":"Pontos e assistências","Zbiórki i asysty":"Ressaltos e assistências","Punkty, zbiórki i asysty":"Pontos, ressaltos, assist.","Statystyki":"Estatísticas","Suma punktów":"Total de pontos","Zwycięzca i suma punktów":"Vencedor e total de pontos","Zwycięzca (z dogrywką)":"Vencedor (c/ prolongamento)","Kontuzja":"Lesão","Wycofanie":"Desistência","Walkower":"Walkover","Zmiana terminu lub miejsca":"Alteração de data ou local","Zmiana trenera":"Mudança de treinador","Komunikat organizatora":"Comunicado do organizador","Zawieszenie":"Suspensão","Inne":"Outros","Tenis":"Ténis","Kierowcy":"Pilotos","Konstruktorzy":"Construtores","Konferencja Wschodnia":"Conferência Este","Konferencja Zachodnia":"Conferência Oeste","Super League (Grecja)":"Super League (Grécia)","Handicap":"Handicap"},"units":{"pkt, zb. i as.":"pts + res + ast","pkt i zb.":"pts + res","pkt i as.":"pts + ast","zb. i as.":"res + ast","gola":"golos","punktu":"pontos","mapy":"mapas","gema":"jogos","seta":"sets","zbiórki":"ressaltos","asysty":"assistências","trójki":"triplos","przechwytu":"roubos de bola","bloku":"desarmes"},"forms":{"over":"Mais de {n} {u}","under":"Menos de {n} {u}","win":"{t} vence","winq1":"{t} vence o 1.º período","win60":"{t} vence em 60 minutos","winover":"{t} vence e mais de {n} {u}","winunder":"{t} vence e menos de {n} {u}","pover":"{t}: mais de {n} {u}","punder":"{t}: menos de {n} {u}","q1":"{x} no 1.º período","in60":"{x} em 60 minutos","exact":"Resultado exato {x}","no":"{t}: sem {x}"}}, F = D.forms, num = (n) => D.point ? n.replace(",", ".") : n, fill = (f, v) => f.replace(/\{(\w)\}/g, (_, k) => v[k] ?? "");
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
