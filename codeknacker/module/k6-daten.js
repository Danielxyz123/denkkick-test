/* =====================================================================
   CODEKNACKER – Klasse 6: Daten-Archiv (Kreisdiagramm, relative Häufigkeit, Wahrscheinlichkeit)
   Gemeinsame Hilfen: module/_hilfen.js · Grafik: grafik/plot.js · Lösungswege: daten/loesungswege-k6.js
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot, { kurz } = ZZ.ckHilfen;

  /* ---------------- Daten-Archiv ---------------- */
  const VERTEILUNGEN = [[50, 25, 25], [40, 30, 20, 10], [50, 30, 20], [60, 20, 20], [25, 25, 25, 25], [70, 20, 10], [40, 40, 20], [30, 30, 30, 10]];
  ZZ.modul({
    id: 'ck-zufall', titel: 'Kreisdiagramm und Wahrscheinlichkeit', klassen: [6], bereich: 'daten', thema: 'Zufall', stufen: 3,
    beschreibung: '1: Kreisdiagramm ablesen · 2: relative Häufigkeit · 3: Wahrscheinlichkeit am Glücksrad',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const v = h.mische(h.wahl(VERTEILUNGEN)), namen = ['A', 'B', 'C', 'D'], i = h.zufall(0, v.length - 1);
        const opt = h.mische(Array.from(new Set([v[i], 10, 20, 25, 30, 40, 50, 60, 70].filter(x => x !== v[i]))).slice(0, 3).concat([v[i]])).map(x => x + ' %');
        return { frage: 'Wie viel Prozent der Signale kamen aus Sektor <b>' + namen[i] + '</b>?', typ: 'auswahl', optionen: opt, antwort: v[i] + ' %',
          bild: P.kreis(v.map((w, j) => ({ wert: w, name: namen[j] }))), erklaerung: 'Der ganze Kreis sind 100 %. Sektor ' + namen[i] + ' ist ' + v[i] + ' %.', weg: { art: 'kreisAnteil', p: v[i] } };
      }
      if (stufe === 2) {
        const n = h.wahl([10, 20, 25, 50]), k = h.zufall(1, n - 1);
        return { frage: 'Von ' + n + ' Würfen zeigten ' + k + ' eine Sechs. Wie groß ist die relative Häufigkeit in Prozent?', einheit: '%', antwort: k * 100 / n,
          erklaerung: k + '/' + n + ' = ' + k * 100 / n + '/100 = ' + k * 100 / n + ' %', weg: { art: 'relativ', k, n } };
      }
      const n = h.wahl([4, 5, 6, 8, 10, 12]), k = h.zufall(1, n - 1), felder = h.mische(Array.from({ length: n }, (x, i) => i < k));
      const richtig = kurz(k, n), opt = new Set([richtig]);
      while (opt.size < 4) { const n2 = h.wahl([n, 4, 5, 6, 8, 10, 12]); opt.add(kurz(h.zufall(1, n2 - 1), n2)); }   // nur echte Wahrscheinlichkeiten < 1
      return { frage: 'Das Glücksrad hat ' + n + ' gleich große Felder. Wie groß ist die Wahrscheinlichkeit für <b class="pink">Pink</b>?', typ: 'auswahl', optionen: h.mische(Array.from(opt)), antwort: richtig,
        bild: P.kreis(felder.map((p, i) => ({ wert: 1, farbe: p ? 1 : (i % 2 ? 0 : 3) })), { zeiger: true }),
        erklaerung: k + ' von ' + n + ' Feldern sind pink: ' + k + '/' + n + (richtig !== k + '/' + n ? ' = ' + richtig : ''), weg: { art: 'wahrscheinlichkeit', k, n } };
    }
  });
})();
