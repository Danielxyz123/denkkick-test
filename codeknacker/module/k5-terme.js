/* =====================================================================
   CODEKNACKER – Klasse 5: Zahlen-Tresor (Potenzen, Terme und Gleichungen, Zahlensysteme)
   Gemeinsame Hilfen: module/_hilfen.js · Lösungswege: daten/loesungswege-k5.js · Startquartal: daten/lehrplan.js
   ===================================================================== */
(function () {
  'use strict';
  const fmt = ZZ.plot.fmt;
  const hoch = (b, e) => b + '<sup>' + e + '</sup>';

  ZZ.modul({
    id: 'ck-potenzen', titel: 'Potenzen und Quadratzahlen', klassen: [5], bereich: 'zahlen', thema: 'Potenzen', stufen: 3,
    beschreibung: '1: Quadratzahlen · 2: Zweier-, Dreier- und Zehnerpotenzen · 3: Basis oder Exponent finden, Potenz vor Punkt vor Strich',
    erzeuge(stufe, { h }) {
      if (stufe === 1) { const n = h.zufall(2, 15); return { frage: hoch(n, 2) + ' = ☐', antwort: n * n, erklaerung: n + ' · ' + n + ' = ' + n * n, weg: { art: 'potenz', b: n, e: 2 } }; }
      if (stufe === 2) {
        const [b, e] = h.wahl([[2, h.zufall(3, 8)], [3, h.zufall(2, 4)], [5, h.zufall(2, 3)], [10, h.zufall(2, 6)], [h.zufall(4, 9), 3]]), w = Math.pow(b, e);
        return { frage: hoch(b, e) + ' = ☐', antwort: w, erklaerung: e + '-mal die ' + b + ' malnehmen: ' + fmt(w), weg: { art: 'potenz', b, e } };
      }
      const t = h.zufall(0, 2);
      if (t === 0) { const n = h.zufall(4, 20); return { frage: '☐<sup>2</sup> = ' + n * n, antwort: n, hinweis: 'Welche Zahl mal sich selbst ergibt ' + n * n + '?', erklaerung: n + ' · ' + n + ' = ' + n * n, weg: { art: 'basis', n } }; }
      if (t === 1) { const b = h.wahl([2, 3, 10]), e = b === 2 ? h.zufall(3, 9) : b === 3 ? h.zufall(2, 5) : h.zufall(3, 7); return { frage: b + '<sup>☐</sup> = ' + fmt(Math.pow(b, e)), antwort: e, hinweis: 'Wie oft musst du ' + b + ' malnehmen?', erklaerung: hoch(b, e) + ' = ' + fmt(Math.pow(b, e)), weg: { art: 'exponent', b, e } }; }
      const a = h.zufall(2, 20), b = h.zufall(2, 6), c = h.zufall(2, 5), w = a + b * b * c;
      return { frage: a + ' + ' + hoch(b, 2) + ' · ' + c + ' = ☐', antwort: w, hinweis: 'Potenz vor Punkt vor Strich.', erklaerung: 'Erst ' + b + '² = ' + b * b + ', dann · ' + c + ', dann + ' + a + ' = ' + w, weg: { art: 'potenzTerm', a, b, c } };
    }
  });

  /* Terme aus Worten: Vorlage → richtiger Term und zwei typische Verwechslungen */
  const WORTE = [
    (a, b, c) => ['Addiere zum Produkt aus ' + a + ' und ' + b + ' die Zahl ' + c + '.', a + ' · ' + b + ' + ' + c, [a + ' · (' + b + ' + ' + c + ')', '(' + a + ' + ' + c + ') · ' + b]],
    (a, b, c) => ['Multipliziere die Summe aus ' + a + ' und ' + b + ' mit ' + c + '.', '(' + a + ' + ' + b + ') · ' + c, [a + ' + ' + b + ' · ' + c, a + ' · ' + c + ' + ' + b]],
    (a, b, c) => ['Subtrahiere von ' + a + ' das Produkt aus ' + b + ' und ' + c + '.', a + ' − ' + b + ' · ' + c, ['(' + a + ' − ' + b + ') · ' + c, b + ' · ' + c + ' − ' + a]],
    (a, b, c) => ['Dividiere die Differenz aus ' + a + ' und ' + b + ' durch ' + c + '.', '(' + a + ' − ' + b + ') : ' + c, [a + ' − ' + b + ' : ' + c, c + ' : (' + a + ' − ' + b + ')']],
    (a, b, c) => ['Multipliziere ' + a + ' mit der Differenz aus ' + b + ' und ' + c + '.', a + ' · (' + b + ' − ' + c + ')', [a + ' · ' + b + ' − ' + c, '(' + a + ' − ' + c + ') · ' + b]]
  ];
  const UMKEHR = { '+': '−', '−': '+', '·': ':', ':': '·' };
  const rechne = (a, op, b) => op === '+' ? a + b : op === '−' ? a - b : op === '·' ? a * b : a / b;

  ZZ.modul({
    id: 'ck-terme', titel: 'Terme und Gleichungen', klassen: [5], bereich: 'zahlen', thema: 'Terme', stufen: 3,
    beschreibung: '1: Term zu einem Text finden · 2: Gleichung mit einem Rechenschritt (x + 17 = 45) · 3: Gleichung mit zwei Schritten, Zahlenrätsel',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const a = h.zufall(12, 40), b = h.zufall(2, 9), c = (b + h.zufall(1, 7)) % 8 + 2, [text, richtig, falsch] = h.wahl(WORTE)(a, b, c);   // c ≠ b
        return { frage: text, hinweis: 'Welcher Term passt?', typ: 'auswahl', optionen: h.mische([richtig].concat(falsch)), antwort: richtig,
          erklaerung: 'Richtig ist ' + richtig + '. Was zuerst gerechnet wird, steht in Klammern.', weg: { art: 'termText', t: richtig } };
      }
      if (stufe === 2) {
        const op = h.wahl(['+', '−', '·', ':']), x = op === '·' || op === ':' ? h.zufall(2, 12) : h.zufall(10, 90), a = op === '·' || op === ':' ? h.zufall(2, 9) : h.zufall(5, 60);
        const links = op === ':' ? x * a : x, c = rechne(links, op, a);
        if (op === '−' && c <= 0) return this.erzeuge(stufe, { h });
        const loesung = op === ':' ? x * a : x;
        return { frage: 'x ' + op + ' ' + a + ' = ' + c, hinweis: 'Welche Zahl ist x?', antwort: loesung, erklaerung: 'Umkehraufgabe: ' + c + ' ' + UMKEHR[op] + ' ' + a + ' = ' + loesung,
          weg: { art: 'gleichung', op, a, c, x: loesung } };
      }
      const a = h.zufall(2, 9), x = h.zufall(2, 15), b = h.zufall(1, 30), c = a * x + b;
      const raetsel = h.zufall(0, 1);
      return { frage: raetsel ? 'Ich denke mir eine Zahl, nehme sie mal ' + a + ' und addiere ' + b + '. Ich erhalte ' + c + '.' : a + ' · x + ' + b + ' = ' + c,
        hinweis: raetsel ? 'Welche Zahl habe ich mir gedacht?' : 'Welche Zahl ist x?', antwort: x, erklaerung: c + ' − ' + b + ' = ' + (c - b) + ', ' + (c - b) + ' : ' + a + ' = ' + x,
        weg: { art: 'gleichung2', a, b, c, x } };
    }
  });

  /* Römische Zahlen: Zerlegung in Bausteine (auch Subtraktionspaare wie IV, XC) */
  const ROEM = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  function bausteine(n) { const l = []; ROEM.forEach(([w, z]) => { while (n >= w) { l.push([w, z]); n -= w; } }); return l; }
  const roemisch = n => bausteine(n).map(b => b[1]).join('');

  ZZ.modul({
    id: 'ck-zahlensysteme', titel: 'Römische Zahlen und Zweiersystem', klassen: [5], bereich: 'zahlen', thema: 'Zahlensysteme', stufen: 3,
    beschreibung: '1: römische Zahlen bis 50 lesen · 2: römische Zahlen bis 2000, auch schreiben · 3: Zahlen im Zweiersystem',
    erzeuge(stufe, { h }) {
      if (stufe < 3) {
        const n = stufe === 1 ? h.zufall(4, 50) : h.zufall(40, 2000);
        if (stufe === 2 && h.zufall(0, 2) === 0) {
          // Zahl → römisch: Ablenker mit typischen Fehlern (IIII statt IV, Reihenfolge vertauscht)
          const r = roemisch(n), falsch = [r.replace('IV', 'IIII').replace('IX', 'VIIII').replace('XL', 'XXXX').replace('XC', 'LXXXX').replace('CD', 'CCCC').replace('CM', 'DCCCC'), roemisch(n + 10), roemisch(Math.max(1, n - 1))];
          const opt = [r]; falsch.forEach(f => { if (opt.indexOf(f) < 0 && opt.length < 3) opt.push(f); });
          return { frage: 'Wie schreibt man ' + n + ' mit römischen Zahlen?', typ: 'auswahl', optionen: h.mische(opt), antwort: r, erklaerung: n + ' = ' + r, weg: { art: 'roemisch', n } };
        }
        return { frage: roemisch(n) + ' = ☐', hinweis: 'I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000', antwort: n, erklaerung: roemisch(n) + ' = ' + n, weg: { art: 'roemisch', n } };
      }
      const n = h.zufall(5, 31), bin = n.toString(2);
      return { frage: 'Zweiersystem: <b>' + bin + '</b> = ☐', hinweis: 'Stellenwerte von rechts: 1, 2, 4, 8, 16', antwort: n, erklaerung: bin + ' im Zweiersystem ist ' + n + '.', weg: { art: 'zweier', n } };
    }
  });

  ZZ.ckRoemisch = { roemisch, bausteine };
})();
