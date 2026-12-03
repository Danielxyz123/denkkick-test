/* =====================================================================
   CODEKNACKER – Klasse 5: Geo-Radar (Grundbegriffe: Strecke, Strahl, Gerade, parallel, senkrecht,
   Abstand; Vierecke und ihre Eigenschaften) – immer mit Bild (grafik/plot.js)
   Lösungswege: daten/loesungswege-k5.js · Startquartal: daten/lehrplan.js
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot;
  const RICHTUNGEN = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, -1], [2, -1], [1, -2]];
  /* Gerade durch Mitte m mit Richtung d, halbe Länge 2,2 Kästchen */
  function durch(m, d, name) {
    const l = Math.sqrt(d[0] * d[0] + d[1] * d[1]), f = 2.2 / l;
    return { a: [m[0] - d[0] * f, m[1] - d[1] * f], b: [m[0] + d[0] * f, m[1] + d[1] * f], art: 'gerade', name };
  }
  const LAGE = ['parallel', 'senkrecht', 'weder noch'];

  ZZ.modul({
    id: 'ck-grundbegriffe', titel: 'Strecke, Gerade, parallel, senkrecht', klassen: [5], bereich: 'raum', thema: 'Grundbegriffe', stufen: 3,
    beschreibung: '1: Strecke, Strahl oder Gerade? · 2: parallel oder senkrecht? · 3: Abstand eines Punktes von einer Geraden',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const art = h.wahl(['Strecke', 'Strahl', 'Gerade']), a = [h.zufall(2, 3), h.zufall(1, 3)], b = [a[0] + h.zufall(3, 5), a[1] + h.zufall(-1, 1)];
        if (b[1] < 1) b[1] = 1;
        return { frage: 'Ist das eine Strecke, ein Strahl oder eine Gerade?', typ: 'auswahl', optionen: ['Strecke', 'Strahl', 'Gerade'], antwort: art,
          bild: P.linien({ breite: 11, hoehe: 5, linien: [{ a, b, art: art.toLowerCase() }] }), erklaerung: 'Strecke: zwei Endpunkte. Strahl: ein Anfangspunkt. Gerade: kein Ende.', weg: { art: 'linienart', l: art } };
      }
      if (stufe === 2) {
        const lage = h.wahl(LAGE), d = h.wahl(RICHTUNGEN), m = [6, 4.5];
        let g, k;
        if (lage === 'parallel') {
          const l = Math.sqrt(d[0] * d[0] + d[1] * d[1]), n = [-d[1] / l * 1.6, d[0] / l * 1.6];
          g = durch([m[0] - n[0], m[1] - n[1]], d, 'g'); k = durch([m[0] + n[0], m[1] + n[1]], d, 'h');
        } else {
          const d2 = lage === 'senkrecht' ? [-d[1], d[0]] : h.wahl(RICHTUNGEN.filter(r => r[0] * d[1] !== r[1] * d[0] && r[0] * d[0] + r[1] * d[1] !== 0));
          g = durch(m, d, 'g'); k = durch(m, d2, 'h');
        }
        return { frage: 'Wie liegen die Geraden g und h zueinander?', typ: 'auswahl', optionen: LAGE, antwort: lage,
          bild: P.linien({ breite: 12, hoehe: 9, linien: [g, k] }), erklaerung: lage === 'parallel' ? 'Sie haben überall denselben Abstand und schneiden sich nie.' : lage === 'senkrecht' ? 'Sie schneiden sich im rechten Winkel (90°).' : 'Sie schneiden sich, aber nicht im rechten Winkel.',
          weg: { art: 'lage', l: lage } };
      }
      const waag = h.zufall(0, 1), gl = h.zufall(2, 6), q = h.zufall(1, 9);
      let p = h.zufall(1, 7); if (p === gl) p = gl + h.wahl([-1, 2]);
      const linie = waag ? { a: [1, gl], b: [10, gl], art: 'gerade', name: 'g' } : { a: [gl + 2, 1], b: [gl + 2, 7], art: 'gerade', name: 'g' };
      const pt = waag ? { x: q, y: p, name: 'P' } : { x: p + 2, y: Math.min(7, q), name: 'P' };
      const d = Math.abs(p - gl);
      return { frage: 'Wie weit ist P von der Geraden g entfernt?', einheit: 'cm', antwort: d, bild: P.linien({ breite: 11, hoehe: 8, linien: [linie], punkte: [pt], legende: '1 Kästchen = 1 cm' }),
        erklaerung: 'Den Abstand misst du senkrecht zu g: ' + d + ' Kästchen = ' + d + ' cm.', weg: { art: 'abstand', p, g: gl } };
    }
  });

  /* Vierecke auf Kästchenpapier (Ecken ganzzahlig, y nach unten) */
  const VIERECKE = ['Quadrat', 'Rechteck', 'Raute', 'Parallelogramm', 'Trapez'];
  const ACHSEN = { Quadrat: 4, Rechteck: 2, Raute: 2, Parallelogramm: 0, Trapez: 1 };
  function viereck(name, h, gedreht) {
    const x0 = h.zufall(1, 2), y0 = 1;
    if (name === 'Quadrat' && gedreht) return [[4, 1], [7, 4], [4, 7], [1, 4]];
    if (name === 'Quadrat') { const s = h.zufall(3, 5); return [[x0, y0], [x0 + s, y0], [x0 + s, y0 + s], [x0, y0 + s]]; }
    if (name === 'Rechteck') { const w = h.zufall(4, 7); let t = h.zufall(2, 5); if (t === w) t--; return [[x0, y0], [x0 + w, y0], [x0 + w, y0 + t], [x0, y0 + t]]; }
    if (name === 'Raute') { const a = h.zufall(2, 4); let b = h.zufall(2, 3); if (a === b) b = a === 2 ? 3 : 2; const cx = a + 1, cy = b + 1; return [[cx - a, cy], [cx, cy - b], [cx + a, cy], [cx, cy + b]]; }
    if (name === 'Parallelogramm') { const w = h.zufall(4, 6), t = h.zufall(3, 4), v = h.zufall(1, 2); return [[x0 + v, y0], [x0 + v + w, y0], [x0 + w, y0 + t], [x0, y0 + t]]; }
    // Trapez: gleichschenklig (für Symmetrie) oder schief
    const w = h.zufall(6, 8), t = h.zufall(2, 3), gleich = gedreht || (w - t) % 2 === 0 && h.zufall(0, 1), o = gleich ? (w - t) / 2 : 1;
    if (gleich && (w - t) % 2) return viereck(name, h, gedreht);
    return [[x0 + o, y0], [x0 + o + t, y0], [x0 + w, y0 + 3], [x0, y0 + 3]];
  }
  const bild = pts => P.kaestchen({ breite: 10, hoehe: 8, umriss: pts });
  const EIGENSCHAFT = [
    ['Welches Viereck hat vier gleich lange Seiten und vier rechte Winkel?', 'Quadrat'],
    ['Welches Viereck hat vier rechte Winkel, aber nicht vier gleich lange Seiten?', 'Rechteck'],
    ['Welches Viereck hat vier gleich lange Seiten, aber keine rechten Winkel?', 'Raute'],
    ['Welches Viereck hat zwei Paare paralleler Seiten, aber keine rechten Winkel und nicht vier gleich lange Seiten?', 'Parallelogramm'],
    ['Welches Viereck hat genau ein Paar paralleler Seiten?', 'Trapez']
  ];

  ZZ.modul({
    id: 'ck-vierecke', titel: 'Vierecke', klassen: [5], bereich: 'raum', thema: 'Vierecke', stufen: 3,
    beschreibung: '1: Viereck erkennen · 2: Eigenschaften (Seiten, Winkel, parallel) · 3: Symmetrieachsen zählen, gedrehtes Quadrat',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const n = h.wahl(VIERECKE);
        return { frage: 'Welches Viereck ist das?', hinweis: 'Wähle den genauesten Namen.', typ: 'auswahl', optionen: VIERECKE, antwort: n, bild: bild(viereck(n, h)),
          erklaerung: 'Das ist ein ' + n + '.', weg: { art: 'viereck', n } };
      }
      if (stufe === 2) {
        const [frage, n] = h.wahl(EIGENSCHAFT);
        return { frage, typ: 'auswahl', optionen: VIERECKE, antwort: n, erklaerung: 'Das ist das ' + n + '.', weg: { art: 'viereck', n } };
      }
      if (h.zufall(0, 3) === 0) return { frage: 'Welches Viereck ist das?', hinweis: 'Achtung, es steht auf der Spitze. Prüfe Seiten und Winkel.', typ: 'auswahl', optionen: VIERECKE, antwort: 'Quadrat',
        bild: bild(viereck('Quadrat', h, true)), erklaerung: 'Vier gleich lange Seiten und vier rechte Winkel – ein gedrehtes Quadrat.', weg: { art: 'viereck', n: 'Quadrat' } };
      const n = h.wahl(VIERECKE);
      return { frage: 'Wie viele Symmetrieachsen hat diese Figur?', antwort: ACHSEN[n], bild: bild(viereck(n, h, true)),
        erklaerung: (n === 'Trapez' ? 'Das gleichschenklige Trapez' : 'Ein ' + n) + ' hat ' + ACHSEN[n] + ' Symmetrieachse' + (ACHSEN[n] === 1 ? '' : 'n') + '.', weg: { art: 'achsen', n, z: ACHSEN[n] } };
    }
  });
})();
