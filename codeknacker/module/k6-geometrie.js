/* =====================================================================
   CODEKNACKER – Klasse 6: Geo-Radar (Spiegeln, Symmetrie, Quader, Würfelnetze)
   Gemeinsame Hilfen: module/_hilfen.js · Grafik: grafik/plot.js · Lösungswege: daten/loesungswege-k6.js
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot;

  /* ---------------- Geo-Radar ---------------- */
  ZZ.modul({
    id: 'ck-symmetrie', titel: 'Spiegeln und Symmetrie', klassen: [5, 6], stufenFuer: { 5: 2 }, bereich: 'raum', thema: 'Symmetrie', stufen: 3,
    beschreibung: '1: an senkrechter Achse spiegeln · 2: an waagerechter Achse · 3: Punktspiegelung (ab Klasse 6)',
    erzeuge(stufe, { h }) {
      if (stufe < 3) {
        const senk = stufe === 1, a = h.zufall(3, 7), d = h.zufall(1, Math.min(a, 10 - a)), seite = h.wahl([-1, 1]), q = h.zufall(1, 9);
        const pt = senk ? { x: a + seite * d, y: q, name: 'P' } : { x: q, y: a + seite * d, name: 'P' }, e = 2 * a - (senk ? pt.x : pt.y);
        return { frage: 'Spiegle P an der pinken Achse. Welche <b>' + (senk ? 'x' : 'y') + '-Koordinate</b> hat der Spiegelpunkt P′?', antwort: e,
          bild: P.koordinaten({ max: 10, punkte: [pt], achse: senk ? { x: a } : { y: a } }),
          erklaerung: 'P ist ' + d + ' von der Achse entfernt, P′ auf der anderen Seite auch: ' + e, weg: { art: 'achsenSpiegel', p: senk ? pt.x : pt.y, a } };
      }
      const z = { x: h.zufall(3, 7), y: h.zufall(3, 7), name: 'Z' }, dx = h.zufall(-3, 3) || 1, dy = h.zufall(-3, 3) || 2, pt = { x: z.x + dx, y: z.y + dy, name: 'P' }, ach = h.wahl(['x', 'y']);
      const e = 2 * z[ach] - pt[ach];
      return { frage: 'Spiegle P am Punkt Z. Welche <b>' + ach + '-Koordinate</b> hat P′?', antwort: e, bild: P.koordinaten({ max: 10, punkte: [pt, z], strecken: [[[pt.x, pt.y], [z.x, z.y]]] }),
        erklaerung: 'Von P nach Z und genauso weit weiter: P′(' + (2 * z.x - pt.x) + '|' + (2 * z.y - pt.y) + ')', weg: { art: 'punktSpiegel', p: pt[ach], z: z[ach] } };
    }
  });

  /* Würfelnetze: 1-4-1 (oben/unten beliebig) ergibt immer einen Würfel; dazu 3-3 und 2-2-2.
     Keine Würfel: 2 Felder auf derselben Seite, 2×2-Block, 5 in einer Reihe. */
  function netzAufgabe(h) {
    const gut = () => {
      const t = h.zufall(0, 5);
      if (t === 4) return [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]];
      if (t === 5) return [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]];
      const reihe = [[0, 1], [1, 1], [2, 1], [3, 1]]; return reihe.concat([[h.zufall(0, 3), 0], [h.zufall(0, 3), 2]]);
    };
    const schlecht = () => {
      const t = h.zufall(0, 2), reihe = [[0, 1], [1, 1], [2, 1], [3, 1]];
      if (t === 0) { const i = h.zufall(0, 2); return reihe.concat([[i, 0], [i + 1, 0]]); }
      if (t === 1) return [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];
      return [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [h.zufall(0, 4), 1]];
    };
    const ja = h.zufall(0, 1) === 1;
    return { frage: 'Kann man aus diesem Netz einen <b>Würfel</b> falten?', typ: 'auswahl', optionen: ['ja', 'nein'], antwort: ja ? 'ja' : 'nein', bild: P.netz(ja ? gut() : schlecht()),
      erklaerung: ja ? 'Ja – beim Falten liegt keine Fläche doppelt.' : 'Nein – beim Falten würden zwei Flächen übereinander liegen (oder eine Seite fehlt).', weg: { art: 'wuerfelnetz', ja: ja ? 1 : 0 } };
  }

  ZZ.modul({
    id: 'ck-koerper', titel: 'Quader und Würfel', klassen: [5, 6], bereich: 'raum', thema: 'Körper', stufen: 3,
    beschreibung: '1: Würfel im Quader zählen (Volumen) · 2: Volumen und Oberfläche · 3: Würfelnetze',
    erzeuge(stufe, { h }) {
      if (stufe === 3) return netzAufgabe(h);
      const a = h.zufall(2, 5), b = h.zufall(2, 4), c = h.zufall(2, 4);
      if (stufe === 1) return { frage: 'Aus wie vielen kleinen Würfeln besteht der Quader?', antwort: a * b * c, bild: P.quader(a, b, c),
        erklaerung: a + ' · ' + b + ' Würfel pro Schicht, ' + c + ' Schichten: ' + a * b * c, weg: { art: 'volumen', a, b, c, e: 'Würfel' } };
      const ober = h.zufall(0, 1), m = [a + ' cm', b + ' cm', c + ' cm'];
      if (ober) return { frage: 'Wie groß ist die <b>Oberfläche</b> des Quaders?', einheit: 'cm²', antwort: 2 * (a * b + a * c + b * c), bild: P.quader(a, b, c, m),
        erklaerung: '2 · (' + a * b + ' + ' + a * c + ' + ' + b * c + ') = ' + 2 * (a * b + a * c + b * c) + ' cm²', weg: { art: 'oberflaeche', a, b, c } };
      return { frage: 'Wie groß ist das <b>Volumen</b> des Quaders?', einheit: 'cm³', antwort: a * b * c, bild: P.quader(a, b, c, m), erklaerung: a + ' · ' + b + ' · ' + c + ' = ' + a * b * c + ' cm³', weg: { art: 'volumen', a, b, c, e: 'cm³' } };
    }
  });
  /* ---------------- Kreis und Winkel messen ---------------- */
  ZZ.modul({
    id: 'ck-kreis', titel: 'Kreis und Winkel messen', klassen: [6], bereich: 'raum', thema: 'Kreis', stufen: 3,
    beschreibung: '1: Radius und Durchmesser · 2: Winkel am Winkelmesser ablesen · 3: Kreis in gleiche Teile teilen',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const r = h.zufall(2, 9), zuD = h.zufall(0, 1);
        return { frage: zuD ? 'Der Radius ist ' + r + ' cm. Wie groß ist der <b>Durchmesser</b>?' : 'Der Durchmesser ist ' + 2 * r + ' cm. Wie groß ist der <b>Radius</b>?', einheit: 'cm', antwort: zuD ? 2 * r : r,
          bild: P.kreisMass({ linie: zuD ? 'radius' : 'durchmesser', wert: zuD ? 'r = ' + r + ' cm' : 'd = ' + 2 * r + ' cm' }), erklaerung: 'Der Durchmesser ist doppelt so lang wie der Radius.', weg: { art: 'kreisRD', r, zuD: zuD ? 1 : 0 } };
      }
      if (stufe === 2) {
        const g = h.zufall(2, 34) * 5;
        return { frage: 'Wie groß ist der Winkel?', einheit: '°', antwort: g, bild: P.winkelmesser(g), hinweis: 'Lies auf der Skala ab, die beim unteren Schenkel mit 0 beginnt.',
          erklaerung: 'Der zweite Schenkel zeigt auf ' + g + '°.', weg: { art: 'messen', g } };
      }
      const n = h.wahl([3, 4, 5, 6, 8, 9, 10, 12]);
      return { frage: 'Der Kreis ist in ' + n + ' gleich große Teile geteilt. Wie groß ist der Winkel eines Teils?', einheit: '°', antwort: 360 / n, bild: P.kreisMass({ teile: n }),
        erklaerung: '360° : ' + n + ' = ' + 360 / n + '°', weg: { art: 'kreisTeile', n } };
    }
  });
})();
