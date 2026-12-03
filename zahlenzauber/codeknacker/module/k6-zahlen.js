/* =====================================================================
   CODEKNACKER – Klasse 6: Zahlen-Tresor (Brüche rechnen und vergleichen, Dezimalzahlen, Prozent)
   Gemeinsame Hilfen: module/_hilfen.js · Grafik: grafik/plot.js · Lösungswege: daten/loesungswege-k6.js
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot, komma = P.komma, { bruchHtml, luecke, antwortKomma } = ZZ.ckHilfen;

  /* ---------------- Zahlen-Tresor ---------------- */
  ZZ.modul({
    id: 'ck-bruch-rechnen', titel: 'Mit Brüchen rechnen', klassen: [6], bereich: 'zahlen', thema: 'Brüche', stufen: 3,
    beschreibung: '1: gleichnamig plus/minus · 2: ungleichnamig plus/minus · 3: mal und geteilt',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const n = h.zufall(4, 12), a = h.zufall(1, n - 1), b = h.zufall(1, n - 1), minus = a > b && h.zufall(0, 1);
        const e = minus ? a - b : a + b, op = minus ? '−' : '+';
        return { frage: bruchHtml(a, n) + ' ' + op + ' ' + bruchHtml(b, n) + ' = ' + luecke(n), antwort: e, bild: P.bruch(n, a, 'streifen') + P.bruch(n, b, 'streifen'),
          erklaerung: 'Gleicher Nenner: nur die Zähler rechnen: ' + a + ' ' + op + ' ' + b + ' = ' + e + ', also ' + e + '/' + n, weg: { art: 'bruchGleich', a, b, n, op } };
      }
      if (stufe === 2) {
        const n1 = h.wahl([2, 3, 4, 5]), m = h.zufall(2, 3), n2 = n1 * m, a = h.zufall(1, n1 - 1), b = h.zufall(1, n2 - 1);
        const minus = a * m > b && h.zufall(0, 1), e = minus ? a * m - b : a * m + b, op = minus ? '−' : '+';
        return { frage: bruchHtml(a, n1) + ' ' + op + ' ' + bruchHtml(b, n2) + ' = ' + luecke(n2), antwort: e,
          erklaerung: a + '/' + n1 + ' = ' + a * m + '/' + n2 + ', dann ' + a * m + ' ' + op + ' ' + b + ' = ' + e, weg: { art: 'bruchUngleich', a, n1, b, n2, op } };
      }
      const a = h.zufall(1, 5), b = h.zufall(a + 1, 9), c = h.zufall(1, 5), d = h.zufall(c + 1, 9);
      if (h.zufall(0, 1)) return { frage: bruchHtml(a, b) + ' · ' + bruchHtml(c, d) + ' = ' + luecke(b * d), antwort: a * c, erklaerung: 'Zähler mal Zähler, Nenner mal Nenner: ' + a * c + '/' + b * d, weg: { art: 'bruchMal', a, b, c, d } };
      return { frage: bruchHtml(a, b) + ' : ' + bruchHtml(c, d) + ' = ' + luecke(b * c), antwort: a * d, erklaerung: 'Mit dem Kehrbruch malnehmen: ' + a + '/' + b + ' · ' + d + '/' + c + ' = ' + a * d + '/' + b * c, weg: { art: 'bruchGeteilt', a, b, c, d } };
    }
  });

  ZZ.modul({
    id: 'ck-bruch-vergleich', titel: 'Brüche vergleichen', klassen: [6], bereich: 'zahlen', thema: 'Brüche', stufen: 3,
    beschreibung: '1: gleicher Nenner oder Zähler · 2: mit Bild, auch gleich große Brüche · 3: ohne Bild',
    erzeuge(stufe, { h }) {
      let a, b, c, d;
      if (stufe === 1) {
        if (h.zufall(0, 1)) { b = d = h.zufall(5, 12); a = h.zufall(1, b - 1); do { c = h.zufall(1, d - 1); } while (c === a); }
        else { a = c = h.zufall(1, 4); b = h.zufall(a + 1, 10); do { d = h.zufall(c + 1, 10); } while (d === b); }
      } else {
        b = h.wahl([2, 3, 4, 5, 6]); d = h.wahl([3, 4, 6, 8, 10, 12].filter(x => x !== b)); a = h.zufall(1, b - 1);
        c = stufe === 2 && h.zufall(0, 3) === 0 && (a * d) % b === 0 ? a * d / b : h.zufall(1, d - 1);
      }
      const l = a * d, r = c * b, antwort = l === r ? 'gleich groß' : l > r ? a + '/' + b : c + '/' + d;
      return { frage: 'Welcher Bruch ist größer: ' + bruchHtml(a, b) + ' oder ' + bruchHtml(c, d) + '?', typ: 'auswahl', optionen: [a + '/' + b, c + '/' + d, 'gleich groß'], antwort,
        bild: stufe === 2 ? P.bruch(b, a, 'streifen') + P.bruch(d, c, 'streifen') : '',
        erklaerung: 'Auf gleichen Nenner ' + b * d + ': ' + l + '/' + b * d + ' und ' + r + '/' + b * d + '.', weg: { art: 'bruchVergleich', a, b, c, d } };
    }
  });

  const DEZ = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10], [1, 20], [3, 20], [7, 25], [1, 8], [3, 8], [1, 50], [13, 50]];
  ZZ.modul({
    id: 'ck-dezimal', titel: 'Dezimalzahlen', klassen: [6], bereich: 'zahlen', thema: 'Dezimalzahlen', stufen: 3,
    beschreibung: '1: am Zahlenstrahl ablesen · 2: Bruch → Dezimalzahl · 3: Dezimalzahlen rechnen',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const fein = h.zufall(0, 1), schritt = fein ? 0.01 : 0.1, von = fein ? h.zufall(0, 39) / 10 : h.zufall(0, 4), n = h.zufall(1, 9);
        const w = Math.round((von + n * schritt) * 100) / 100;
        return { frage: 'Welche Zahl zeigt der Pfeil?', komma: true, antwort: antwortKomma(w), bild: P.zahlenstrahl(von, von + 10 * schritt, schritt, { beschrift: 5 * schritt, marke: w }),
          erklaerung: 'Ein Strich = ' + komma(schritt) + '. Der Pfeil steht bei ' + komma(w) + '.', weg: { art: 'dezimalStrahl', von: komma(von), schritt: komma(schritt), n, e: komma(w) } };
      }
      if (stufe === 2) {
        const [z, n] = h.wahl(DEZ), f = [10, 100, 1000].filter(x => x % n === 0)[0];
        return { frage: bruchHtml(z, n) + ' = ☐', komma: true, antwort: antwortKomma(z / n), erklaerung: z + '/' + n + ' = ' + z * f / n + '/' + f + ' = ' + komma(z / n), weg: { art: 'bruchDezimal', z, n, f } };
      }
      const t = h.zufall(0, 2);
      if (t < 2) {
        const a = h.zufall(11, 999), b = h.zufall(11, 999), minus = t === 1 && a > b, e = minus ? a - b : a + b;
        return { frage: komma(a / 100) + (minus ? ' − ' : ' + ') + komma(b / 100) + ' = ☐', komma: true, antwort: antwortKomma(e / 100), erklaerung: 'Komma unter Komma: ' + komma(e / 100), weg: { art: 'kommaRechnen', a, b, op: minus ? '-' : '+' } };
      }
      // höchstens 3 Nachkommastellen im Ergebnis (Zifferntasten)
      const mal = h.zufall(0, 1), a = mal ? h.zufall(12, 9999) / 100 : h.zufall(12, 9999) / 10, f = mal ? h.wahl([10, 100, 1000]) : h.wahl([10, 100]), e = mal ? a * f : a / f;
      return { frage: komma(a) + (mal ? ' · ' : ' : ') + P.fmt(f) + ' = ☐', komma: true, antwort: antwortKomma(e), erklaerung: 'Komma um ' + (String(f).length - 1) + ' Stelle' + (f > 10 ? 'n' : '') + ' nach ' + (mal ? 'rechts' : 'links') + ': ' + komma(e), weg: { art: 'kommaVerschieben', a: komma(a), f, mal: mal ? 1 : 0, e: komma(e) } };
    }
  });

  const PROZ = [[1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 5, 20], [2, 5, 40], [3, 5, 60], [1, 10, 10], [3, 10, 30], [7, 10, 70], [1, 20, 5], [1, 100, 1], [1, 1, 100]];
  ZZ.modul({
    id: 'ck-prozent', titel: 'Prozent – erste Schritte', klassen: [6], bereich: 'zahlen', thema: 'Prozent', stufen: 3,
    beschreibung: '1: Hunderterfeld · 2: Bruch ↔ Prozent · 3: Prozent von einer Größe',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const n = h.zufall(3, 97);
        return { frage: 'Wie viel Prozent des Feldes sind gefärbt?', einheit: '%', antwort: n, bild: P.hundert(n), erklaerung: n + ' von 100 Feldern = ' + n + ' %', weg: { art: 'hundertstel', n } };
      }
      if (stufe === 2) {
        const [z, n, p] = h.wahl(PROZ.slice(0, 11));
        return { frage: bruchHtml(z, n) + ' = ☐ %', einheit: '%', antwort: p, erklaerung: z + '/' + n + ' = ' + p + '/100 = ' + p + ' %', weg: { art: 'bruchProzent', z, n } };
      }
      const p = h.wahl([10, 20, 25, 50, 75, 5]), g = h.zufall(2, 20) * (p === 75 || p === 25 ? 4 : p === 5 ? 20 : 10);
      return { frage: p + ' % von ' + g + ' € = ☐', einheit: '€', antwort: g * p / 100, erklaerung: g + ' : 100 · ' + p + ' = ' + g * p / 100, weg: { art: 'prozentVon', p, g } };
    }
  });
})();
