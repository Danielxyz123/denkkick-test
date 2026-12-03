/* =====================================================================
   CODEKNACKER – Aufgabenmodule Klasse 5: Geometrie (Sektor „Geo-Radar“)
   Koordinatensystem, Winkel, Flächen und Umfang – immer mit Bild (codeknacker/grafik/plot.js).
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot;
  const NAMEN = ['A', 'B', 'C', 'D', 'E', 'F'];

  /* n verschiedene Gitterpunkte im Bereich 1..max */
  function punkte(h, n, max) {
    const l = [], belegt = {};
    while (l.length < n) {
      const x = h.zufall(1, max), y = h.zufall(1, max), k = x + '|' + y;
      if (!belegt[k] && x !== y) { belegt[k] = 1; l.push({ x, y, name: NAMEN[l.length] }); }
    }
    return l;
  }
  const koord = p => '(' + p.x + '|' + p.y + ')';

  ZZ.modul({
    id: 'ck-koordinaten', titel: 'Koordinatensystem', klassen: [5], bereich: 'raum', thema: 'Koordinaten', stufen: 3,
    beschreibung: '1: Punkt zu Koordinaten finden · 2: Koordinaten ablesen · 3: fehlende Ecke eines Rechtecks',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const pp = punkte(h, 4, 8), z = h.wahl(pp);
        return { frage: 'Welcher Punkt liegt bei <b>' + koord(z) + '</b>?', typ: 'auswahl', optionen: pp.map(p => p.name), antwort: z.name,
          bild: P.koordinaten({ max: 8, punkte: pp }), erklaerung: 'Erst ' + z.x + ' nach rechts (x), dann ' + z.y + ' nach oben (y): Punkt ' + z.name + '.', weg: { art: 'koordinate', x: z.x, y: z.y } };
      }
      if (stufe === 2) {
        const pp = punkte(h, 3, 10), z = h.wahl(pp), achse = h.wahl(['x', 'y']);
        return { frage: 'Welche <b>' + achse + '-Koordinate</b> hat Punkt ' + z.name + '?', antwort: z[achse],
          bild: P.koordinaten({ max: 10, punkte: pp }), erklaerung: z.name + koord(z) + ' – die ' + achse + '-Koordinate ist ' + z[achse] + '.', weg: { art: 'koordinate', x: z.x, y: z.y } };
      }
      const x1 = h.zufall(1, 4), y1 = h.zufall(1, 4), x2 = x1 + h.zufall(2, 5), y2 = y1 + h.zufall(2, 5);
      const ecken = [{ x: x1, y: y1, name: 'A' }, { x: x2, y: y1, name: 'B' }, { x: x2, y: y2, name: 'C' }, { x: x1, y: y2, name: 'D' }];
      const fehlt = h.zufall(0, 3), sichtbar = ecken.filter((e, i) => i !== fehlt), d = ecken[fehlt], achse = h.wahl(['x', 'y']);
      return { frage: 'ABCD soll ein <b>Rechteck</b> werden. Welche <b>' + achse + '-Koordinate</b> hat ' + d.name + '?', antwort: d[achse],
        bild: P.koordinaten({ max: 10, punkte: sichtbar }), erklaerung: d.name + koord(d) + ': Gegenüberliegende Seiten sind gleich lang und parallel.', weg: { art: 'rechteckEcke', name: d.name, x: d.x, y: d.y, achse } };
    }
  });

  const ARTEN = [[0, 89, 'spitz'], [90, 90, 'recht'], [91, 179, 'stumpf'], [180, 180, 'gestreckt'], [181, 359, 'überstumpf']];
  const artVon = g => ARTEN.filter(a => g >= a[0] && g <= a[1])[0][2];

  ZZ.modul({
    id: 'ck-winkel', titel: 'Winkel', klassen: [5], bereich: 'raum', thema: 'Winkel', stufen: 3,
    beschreibung: '1: Winkelarten erkennen · 2: Winkel schätzen · 3: Nebenwinkel und Vollwinkel berechnen',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const art = h.wahl(ARTEN), g = art[0] === art[1] ? art[0] : h.zufall(art[0] + 12, art[1] - 12);
        return { frage: 'Welche Winkelart ist das?', typ: 'auswahl', optionen: ARTEN.map(a => a[2]), antwort: art[2], bild: P.winkel(g),
          erklaerung: 'Der Winkel ist ' + art[2] + ' (' + (art[0] === art[1] ? art[0] + '°' : 'zwischen ' + art[0] + '° und ' + art[1] + '°') + ').', weg: { art: 'winkelart', g } };
      }
      if (stufe === 2) {
        const g = h.wahl([30, 45, 60, 120, 135, 150, 210, 270]);
        const opt = h.mische([g].concat(h.mische([30, 45, 60, 90, 120, 135, 150, 210, 270].filter(x => Math.abs(x - g) >= 30)).slice(0, 3)));
        return { frage: 'Wie groß ist der Winkel ungefähr?', typ: 'auswahl', optionen: opt.map(x => x + '°'), antwort: g + '°', bild: P.winkel(g, { wert: '?' }),
          erklaerung: 'Der Winkel ist ' + artVon(g) + ' und etwa ' + g + '° groß.', weg: { art: 'winkelart', g } };
      }
      if (h.zufall(0, 1)) {
        const a = h.zufall(25, 155);
        return { frage: 'Wie groß ist der Winkel <b>β</b>?', einheit: '°', antwort: 180 - a, bild: P.nebenwinkel(a, ['α = ' + a + '°', 'β = ?']),
          erklaerung: 'α und β ergeben zusammen einen gestreckten Winkel: 180° − ' + a + '° = ' + (180 - a) + '°', weg: { art: 'winkelRest', a, ganz: 180 } };
      }
      const a = h.zufall(20, 170);
      return { frage: 'Ein Winkel ist ' + a + '° groß. Wie groß ist der Rest bis zum <b>Vollwinkel</b>?', einheit: '°', antwort: 360 - a, bild: P.winkel(360 - a, { name: '?' }),
        erklaerung: '360° − ' + a + '° = ' + (360 - a) + '°', weg: { art: 'winkelRest', a, ganz: 360 } };
    }
  });

  ZZ.modul({
    id: 'ck-flaechen', titel: 'Fläche und Umfang', klassen: [5], bereich: 'raum', thema: 'Flächen', stufen: 3,
    beschreibung: '1: Kästchen zählen · 2: Rechteck: Fläche oder Umfang · 3: zusammengesetzte Flächen',
    erzeuge(stufe, { h }) {
      const b = h.zufall(2, 8), l = h.zufall(2, 6);
      if (stufe === 1) {
        return { frage: 'Wie viele Kästchen ist die Fläche groß?', antwort: b * l, bild: P.kaestchen({ breite: 10, hoehe: 7, rechtecke: [[1, 1, b, l]] }),
          erklaerung: l + ' Reihen mit je ' + b + ' Kästchen: ' + l + ' · ' + b + ' = ' + b * l, weg: { art: 'flaeche', a: b, b: l, e: 'Kästchen' } };
      }
      if (stufe === 2) {
        const umfang = h.zufall(0, 1), massb = b + ' cm', massl = l + ' cm';
        return {
          frage: 'Ein Rechteck ist ' + b + ' cm lang und ' + l + ' cm breit. Wie groß ist ' + (umfang ? 'der <b>Umfang</b>' : 'der <b>Flächeninhalt</b>') + '?',
          einheit: umfang ? 'cm' : 'cm²', antwort: umfang ? 2 * (b + l) : b * l,
          bild: P.kaestchen({ breite: 10, hoehe: 8, rechtecke: [[1, 1, b, l]], masse: [[1 + b / 2, 0.75, massb], [1.6 + b, 1 + l / 2 + 0.2, massl]], legende: '1 Kästchen = 1 cm' }),
          erklaerung: umfang ? '2 · ' + b + ' + 2 · ' + l + ' = ' + 2 * (b + l) + ' cm' : b + ' · ' + l + ' = ' + b * l + ' cm²',
          weg: umfang ? { art: 'umfang', a: b, b: l } : { art: 'flaeche', a: b, b: l, e: 'cm²' }
        };
      }
      // L-Form: großes Rechteck b2 × l2, aus einer Ecke ist ein Rechteck c × d ausgeschnitten
      const B2 = h.zufall(5, 9), L2 = h.zufall(4, 7), c = h.zufall(2, B2 - 2), d = h.zufall(2, L2 - 2);
      const umriss = [[1, 1], [1 + B2 - c, 1], [1 + B2 - c, 1 + d], [1 + B2, 1 + d], [1 + B2, 1 + L2], [1, 1 + L2]];
      return {
        frage: 'Wie groß ist die Fläche der Form?', einheit: 'cm²', antwort: B2 * L2 - c * d,
        bild: P.kaestchen({ breite: 11, hoehe: 9, rechtecke: [[1, 1, B2 - c, d], [1, 1 + d, B2, L2 - d]], umriss, legende: '1 Kästchen = 1 cm²' }),
        erklaerung: 'Ganzes Rechteck ' + B2 + ' · ' + L2 + ' = ' + B2 * L2 + ', minus Ecke ' + c + ' · ' + d + ' = ' + c * d + ': ' + (B2 * L2 - c * d) + ' cm²',
        weg: { art: 'lform', B: B2, L: L2, c, d }
      };
    }
  });
})();
