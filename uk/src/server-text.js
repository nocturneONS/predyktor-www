// Nazwy typów i rynków, które serwer układa po polsku (sport-tips.ts, late-runner.ts, rule-runner.ts), w języku strony. Liczby i nazwy własne zostają.
// Dane języka (sekcja "server" w i18n/<język>.json) wstawia tools/build-i18n.mjs. Nieznany tekst przechodzi bez zmian; pokrycie sprawdza tests/i18n.test.cjs.
(() => {
  const D = {"point":false,"exact":{"Zwycięzca meczu":"Переможець матчу","Zwycięzca meczu (z dogrywką)":"Переможець матчу (з овертаймом)","Zwycięzca meczu (z dogrywką i karnymi)":"Переможець матчу (з овертаймом і буллітами)","Wygrana w 60 minutach":"Перемога за 60 хвилин","Liczba goli":"Кількість голів","Liczba goli (z dogrywką)":"Кількість голів (з овертаймом)","Liczba goli w 60 minutach":"Кількість голів за 60 хвилин","Obie drużyny strzelą":"Обидві команди забʼють","Nie strzelą obie drużyny":"Обидві команди забʼють: ні","Nie obie drużyny strzelą":"Обидві команди забʼють: ні","Handicap (z dogrywką)":"Фора (з овертаймом)","Suma punktów (z dogrywką)":"Тотал очок (з овертаймом)","Zwycięzca meczu i suma punktów (z dogrywką)":"Переможець матчу й тотал очок (з овертаймом)","Zwycięzca 1. kwarty (remis przegrywa)":"Переможець 1-ї чверті (нічия програє)","Handicap w 1. kwarcie":"Фора в 1-й чверті","Suma punktów w 1. kwarcie":"Тотал очок у 1-й чверті","Liczba map":"Кількість карт","Handicap map":"Фора за картами","Liczba gemów":"Кількість геймів","Liczba setów":"Кількість сетів","Dokładny wynik w setach":"Точний рахунок за сетами","Dokładny wynik":"Точний рахунок","Handicap setowy":"Фора за сетами","Punkty zawodnika":"Очки гравця","Zbiórki zawodnika":"Підбирання гравця","Asysty zawodnika":"Передачі гравця","Trójki zawodnika":"Триочкові гравця","Przechwyty zawodnika":"Перехоплення гравця","Bloki zawodnika":"Блокшоти гравця","Punkty i zbiórki zawodnika":"Очки й підбирання гравця","Punkty i asysty zawodnika":"Очки й передачі гравця","Zbiórki i asysty zawodnika":"Підбирання й передачі гравця","Punkty, zbiórki i asysty zawodnika":"Очки, підбирання й передачі гравця","Statystyki zawodnika":"Статистика гравця","Kontuzja":"Травма","Wycofanie":"Зняття","Walkower":"Технічна поразка","Zmiana terminu lub miejsca":"Зміна часу або місця","Zmiana trenera":"Зміна тренера","Komunikat organizatora":"Повідомлення організатора","Zawieszenie":"Дискваліфікація","Inne":"Інше","Tenis":"Теніс","Konferencja Wschodnia":"Східна конференція","Konferencja Zachodnia":"Західна конференція","Super League (Grecja)":"Super League (Греція)","Handicap":"Фора"},"units":{"pkt, zb. i as.":"очк. + підб. + перед.","pkt i zb.":"очк. + підб.","pkt i as.":"очк. + перед.","zb. i as.":"підб. + перед.","gola":"гола","punktu":"очка","mapy":"карти","gema":"гейма","seta":"сету","zbiórki":"підбирання","asysty":"передачі","trójki":"триочкового","przechwytu":"перехоплення","bloku":"блокшота"},"forms":{"over":"Більше {n} {u}","under":"Менше {n} {u}","win":"{t} переможе","winq1":"{t} виграє 1-шу чверть","win60":"{t} переможе за 60 хвилин","winover":"{t} переможе й більше {n} {u}","winunder":"{t} переможе й менше {n} {u}","pover":"{t}: більше {n} {u}","punder":"{t}: менше {n} {u}","q1":"{x} у 1-й чверті","in60":"{x} за 60 хвилин","exact":"Точний рахунок {x}","no":"{t}: без {x}"}}, F = D.forms, num = (n) => D.point ? n.replace(",", ".") : n, fill = (f, v) => f.replace(/\{(\w)\}/g, (_, k) => v[k] ?? "");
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
