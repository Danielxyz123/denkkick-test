/* =====================================================================
   CODEKNACKER – Klasse 6: Signal-Labor (Bereich muster = funktionale Zusammenhänge: Zuordnungen, Graphen)
   Gemeinsame Hilfen: module/_hilfen.js · Grafik: grafik/plot.js · Lösungswege: daten/loesungswege-k6.js
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot, { tabelle } = ZZ.ckHilfen;

  /* ---------------- Signal-Labor: Zuordnungen und Graphen ---------------- */
  const DINGE = [['Chips', '€'], ['Pakete', 'MB'], ['Minuten', 'km'], ['Akkus', 'h']];
  ZZ.modul({
    id: 'ck-zuordnung', titel: 'Proportionale Zuordnungen', klassen: [6], bereich: 'muster', thema: 'Zuordnungen', stufen: 3,
    beschreibung: '1: Wertetabelle ergänzen · 2: Dreisatz · 3: Ist die Zuordnung proportional?',
    erzeuge(stufe, { h }) {
      const [ding, einheit] = h.wahl(DINGE), k = h.zufall(2, 9);
      if (stufe === 1) {
        const xs = [1, 2, 3, 5, 8], ys = xs.map(x => x * k), f = h.zufall(1, 4);
        return { frage: 'Ergänze die Tabelle (proportional):' + tabelle([ding, einheit], xs, ys, f), antwort: ys[f], einheit,
          erklaerung: '1 ' + ding + ' → ' + k + ' ' + einheit + ', also ' + xs[f] + ' · ' + k + ' = ' + ys[f], weg: { art: 'tabelle', x: xs[f], k, ein: ys[0] } };
      }
      if (stufe === 2) {
        const a = h.zufall(2, 6), c = h.zufall(3, 12), b = a * k;
        return { frage: a + ' ' + ding + ' entsprechen ' + b + ' ' + einheit + '. Wie viel sind es bei ' + c + ' ' + ding + '?', einheit, antwort: c * k,
          erklaerung: b + ' : ' + a + ' = ' + k + ' (für 1), dann ' + k + ' · ' + c + ' = ' + c * k, weg: { art: 'dreisatz', a, b, c } };
      }
      const xs = [1, 2, 4, 6], prop = h.zufall(0, 1), plus = prop ? 0 : h.zufall(1, 5), ys = xs.map(x => x * k + plus);
      return { frage: 'Ist diese Zuordnung proportional?' + tabelle([ding, einheit], xs, ys, -1), typ: 'auswahl', optionen: ['ja', 'nein'], antwort: prop ? 'ja' : 'nein',
        erklaerung: prop ? 'Ja: Verdoppelt sich x, verdoppelt sich auch y (Quotient immer ' + k + ').' : 'Nein: ' + ys[1] + ' ist nicht das Doppelte von ' + ys[0] + '.', weg: { art: 'proportional', x1: xs[0], y1: ys[0], x2: xs[1], y2: ys[1] } };
    }
  });

  ZZ.modul({
    id: 'ck-graphen', titel: 'Graphen lesen', klassen: [6], bereich: 'muster', thema: 'Graphen', stufen: 3,
    beschreibung: '1: Wert am Graphen ablesen · 2: Welcher Graph passt zur Tabelle? · 3: Weg-Zeit-Graph',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const k = h.wahl([2, 3, 5, 10]), x = h.zufall(2, 7);
        return { frage: 'Signalstärke nach Zeit: Welchen Wert zeigt der Graph bei <b>x = ' + x + '</b>?', antwort: k * x,
          bild: P.graph({ xmax: 8, ymax: 8 * k, xs: 1, ys: k, xname: 'Zeit (s)', yname: 'Signal', linien: [[[0, 0], [8, 8 * k]]], punkte: [{ x, y: k * x, name: '?' }] }),
          erklaerung: 'Bei x = ' + x + ' nach oben bis zum Graphen, dann nach links: ' + k * x, weg: { art: 'graphAblesen', x, k } };
      }
      if (stufe === 2) {
        const ks = h.mische([1, 2, 3, 4]).slice(0, 3), k = ks[0], namen = ['A', 'B', 'C', 'D'], xs = [1, 2, 3];
        const graphen = ks.map(m => [[0, 0], [6, 6 * m]]).concat([[[0, k], [6, 6 * k + k]]]);
        const reihen = h.mische(graphen.map((g, i) => ({ g, richtig: i === 0 })));
        const opt = reihen.map((x, i) => ({ wert: namen[i], anzeige: '<b>' + namen[i] + '</b>' + P.graph({ xmax: 6, ymax: 30, xs: 1, ys: 5, linien: [x.g], klein: true }) }));
        const richtig = namen[reihen.map(x => x.richtig).indexOf(true)];
        return { frage: 'Welcher Graph passt zur Tabelle? (x bis 6, y bis 30)' + tabelle(['x', 'y'], xs, xs.map(x => x * k), -1), typ: 'auswahl', optionen: opt, antwort: richtig,
          erklaerung: 'Graph ' + richtig + ': Er startet bei 0 und steigt pro Schritt um ' + k + '.', weg: { art: 'graphWahl', k } };
      }
      // Weg-Zeit: fahren, stehen, fahren
      const t1 = h.zufall(2, 3), v1 = h.zufall(1, 3), p = h.zufall(1, 3), t2 = h.zufall(2, 3), v2 = h.zufall(1, 2), d1 = t1 * v1 * 100, d2 = d1 + t2 * v2 * 100;
      const bild = P.graph({ xmax: t1 + p + t2 + 1, ymax: Math.ceil(d2 / 200) * 200 + 200, xs: 1, ys: 200, xname: 'Zeit (min)', yname: 'Weg (m)', linien: [[[0, 0], [t1, d1], [t1 + p, d1], [t1 + p + t2, d2]]] });
      if (h.zufall(0, 1)) return { frage: 'Agent Nova ist unterwegs. Wie viele Minuten stand sie still?', einheit: 'min', antwort: p, bild, erklaerung: 'Der Graph ist von Minute ' + t1 + ' bis ' + (t1 + p) + ' waagerecht: ' + p + ' min.', weg: { art: 'stillstand', von: t1, bis: t1 + p } };
      return { frage: 'Agent Nova ist unterwegs. Wie viele Meter ist sie insgesamt gelaufen?', einheit: 'm', antwort: d2, bild, erklaerung: 'Am Ende zeigt der Graph ' + d2 + ' m.', weg: { art: 'wegEnde', d1, d2 } };
    }
  });
})();
