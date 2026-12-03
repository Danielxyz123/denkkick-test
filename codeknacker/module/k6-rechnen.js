/* =====================================================================
   CODEKNACKER – Klasse 6: Zahlen-Tresor (ggT, kgV, Primfaktoren; Rechnen mit Dezimalzahlen; negative Zahlen)
   Gemeinsame Hilfen: module/_hilfen.js · Lösungswege: daten/loesungswege-k6.js · Startquartal: daten/lehrplan.js
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot, { ggT, antwortKomma } = ZZ.ckHilfen;
  const kgV = (a, b) => a * b / ggT(a, b);
  const minus = n => n < 0 ? '−' + -n : String(n);          // Anzeige mit echtem Minuszeichen

  ZZ.modul({
    id: 'ck-ggt-kgv', titel: 'ggT, kgV und Primfaktoren', klassen: [6], bereich: 'zahlen', thema: 'Teilbarkeit', stufen: 3,
    beschreibung: '1: größter gemeinsamer Teiler · 2: kleinstes gemeinsames Vielfaches · 3: Primfaktorzerlegung',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const g = h.zufall(2, 12), p = h.zufall(2, 8); let q = h.zufall(2, 9);
        if (q === p || ggT(p, q) > 1) return this.erzeuge(stufe, { h });
        return { frage: 'ggT(' + g * p + ', ' + g * q + ') = ☐', hinweis: 'Größter gemeinsamer Teiler', antwort: g, erklaerung: g + ' ist die größte Zahl, die beide teilt.', weg: { art: 'ggt', a: g * p, b: g * q } };
      }
      if (stufe === 2) {
        const a = h.zufall(2, 15), b = h.zufall(2, 15), k = kgV(a, b);
        if (a === b || k > 120 || k === Math.max(a, b) && h.zufall(0, 2)) return this.erzeuge(stufe, { h });
        return { frage: 'kgV(' + a + ', ' + b + ') = ☐', hinweis: 'Kleinstes gemeinsames Vielfaches', antwort: k, erklaerung: k + ' ist die kleinste Zahl in beiden Einmaleins-Reihen.', weg: { art: 'kgv', a, b } };
      }
      const f = h.mische([2, 2, 2, 3, 3, 5, 7, 11]).slice(0, h.zufall(3, 4)).sort((x, y) => x - y), n = f.reduce((x, y) => x * y, 1);
      if (n > 250) return this.erzeuge(stufe, { h });
      const i = f.length - 1;
      return { frage: n + ' = ' + f.slice(0, i).join(' · ') + ' · ☐', hinweis: 'Ergänze den fehlenden Primfaktor.', antwort: f[i], erklaerung: n + ' = ' + f.join(' · '), weg: { art: 'primfaktoren', n } };
    }
  });

  ZZ.modul({
    id: 'ck-dezimal-rechnen', titel: 'Dezimalzahlen: runden, mal und geteilt', klassen: [6], bereich: 'zahlen', thema: 'Dezimalzahlen', stufen: 3,
    beschreibung: '1: auf Zehntel und Hundertstel runden · 2: Dezimalzahlen multiplizieren · 3: Dezimalzahlen dividieren',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const xi = h.zufall(1001, 19999), x = xi / 1000, auf = h.wahl([10, 100]), e = Math.round(xi / (1000 / auf)) / auf;   // ganzzahlig runden: keine Rundungsfehler
        if (xi % 10 === 0) return this.erzeuge(stufe, { h });
        return { frage: P.komma(x) + ' ≈ ☐', hinweis: 'Runde auf ' + (auf === 10 ? 'Zehntel' : 'Hundertstel') + '.', komma: true, antwort: antwortKomma(e), erklaerung: P.komma(x) + ' ≈ ' + P.komma(e), weg: { art: 'dezRunden', x, auf } };
      }
      if (stufe === 2) {
        const zwei = h.zufall(0, 1), a = h.zufall(11, 49), b = h.zufall(2, 9), sa = 1, sb = zwei ? 1 : 0;
        const x = a / 10, y = zwei ? b / 10 : b, e = a * b / Math.pow(10, sa + sb);
        return { frage: P.komma(x) + ' · ' + P.komma(y) + ' = ☐', komma: true, antwort: antwortKomma(e), erklaerung: a + ' · ' + b + ' = ' + a * b + ', dann ' + (sa + sb) + ' Stelle' + (sa + sb > 1 ? 'n' : '') + ' nach dem Komma: ' + P.komma(e),
          weg: { art: 'dezMal', a, b, stellen: sa + sb } };
      }
      if (h.zufall(0, 1)) {
        const b = h.zufall(2, 9), q = h.zufall(11, 49), a = q * b;     // a Zehntel : b = q Zehntel
        return { frage: P.komma(a / 10) + ' : ' + b + ' = ☐', komma: true, antwort: antwortKomma(q / 10), erklaerung: a + ' : ' + b + ' = ' + q + ' (Zehntel) → ' + P.komma(q / 10), weg: { art: 'dezGeteilt', a, b, q, z: 1 } };
      }
      const b = h.zufall(2, 9), q = h.zufall(2, 12), a = q * b;           // (a/10) : (b/10) = q
      return { frage: P.komma(a / 10) + ' : ' + P.komma(b / 10) + ' = ☐', antwort: q, hinweis: 'Verschiebe bei beiden Zahlen das Komma gleich weit.', erklaerung: a + ' : ' + b + ' = ' + q, weg: { art: 'dezGeteilt', a, b, q, z: 0 } };
    }
  });

  /* Negative Zahlen: Antworten mit Minus über Auswahlknöpfe (das Tastenfeld hat kein Minus) */
  function auswahlZahl(h, e, extra) {
    const opt = [e]; [-e, e + 1, e - 1, e + 2].concat(extra || []).forEach(v => { if (opt.length < 4 && opt.indexOf(v) < 0) opt.push(v); });
    return h.mische(opt).map(minus);
  }

  ZZ.modul({
    id: 'ck-negative', titel: 'Negative Zahlen', klassen: [6], bereich: 'zahlen', thema: 'Negative Zahlen', stufen: 3,
    beschreibung: '1: am Zahlenstrahl ablesen · 2: vergleichen · 3: Temperaturen: wärmer, kälter, Unterschied',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        let v = h.zufall(-10, 6); if (v === 0) v = -3;
        return { frage: 'Welche Zahl zeigt der Pfeil?', typ: 'auswahl', optionen: auswahlZahl(h, v), antwort: minus(v), bild: P.zahlenstrahl(-10, 10, 1, { beschrift: 5, marke: v }),
          erklaerung: v < 0 ? 'Links von 0: ' + -v + ' Schritte, also ' + minus(v) + '.' : 'Rechts von 0: ' + v + '.', weg: { art: 'negStrahl', v } };
      }
      if (stufe === 2) {
        const a = h.zufall(-20, 10); let b = h.zufall(-20, 10); if (a === b) b = a - h.zufall(1, 5);
        const z = a < b ? '<' : '>';
        return { frage: minus(a) + ' ◯ ' + minus(b), hinweis: 'Welches Zeichen passt?', typ: 'auswahl', optionen: ['<', '>'], antwort: z, erklaerung: 'Am Zahlenstrahl liegt ' + minus(a < b ? a : b) + ' weiter links, also ist es kleiner.',
          weg: { art: 'negVergleich', a, b } };
      }
      const t1 = h.zufall(-8, 6), d = h.zufall(3, 12);
      const art = h.zufall(0, 2);
      if (art === 2) {
        const t2 = t1 - d;
        return { frage: 'Morgens ' + minus(t1) + ' °C, abends ' + minus(t2) + ' °C. Um wie viel Grad ist es kälter geworden?', einheit: '°C', antwort: d, bild: P.zahlenstrahl(-15, 15, 1, { beschrift: 5, marke: t2 }),
          erklaerung: 'Von ' + minus(t1) + ' bis ' + minus(t2) + ' sind es ' + d + ' Grad.', weg: { art: 'temperatur', von: t1, bis: t2 } };
      }
      const waermer = art === 0, e = waermer ? t1 + d : t1 - d;
      return { frage: 'Es ist ' + minus(t1) + ' °C. Es wird ' + d + ' Grad ' + (waermer ? 'wärmer' : 'kälter') + '. Wie viel Grad sind es jetzt?', typ: 'auswahl', optionen: auswahlZahl(h, e, [t1]).map(x => x + ' °C'), antwort: minus(e) + ' °C',
        erklaerung: 'Am Thermometer ' + d + ' Schritte ' + (waermer ? 'nach oben' : 'nach unten') + ': ' + minus(e) + ' °C', weg: { art: 'temperatur', von: t1, bis: e } };
    }
  });
})();
