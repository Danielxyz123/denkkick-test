/* =====================================================================
   CODEKNACKER – Aufgabenmodule Klasse 5: Zahlen und Rechnen (Sektor „Zahlen-Tresor“)
   Bundesweiter Kern (KMK-Bildungsstandards Sek I, Leitidee Zahl und Operation).
   Kennungen mit Vorsilbe ck-, damit sie nie mit Zahlenzauber-Modulen kollidieren.
   Aufbau einer Aufgabe: modules/_vorlage.js. Lösungswege: codeknacker/daten/loesungswege-k5.js
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot, fmt = P.fmt;
  const ST = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen'];
  const BEI = ['Einern', 'Zehnern', 'Hundertern', 'Tausendern', 'Zehntausendern', 'Hunderttausendern', 'Millionen'];

  ZZ.modul({
    id: 'ck-grosse-zahlen', titel: 'Große Zahlen lesen', klassen: [5, 6], bereich: 'zahlen', thema: 'Stellenwerte', stufen: 3,
    beschreibung: '1: bis 1 Million · 2: Millionen · 3: Milliarden und Stellenwerte',
    erzeuge(stufe, { h }) {
      const stellen = [6, 7, 10][stufe - 1];
      let z = String(h.zufall(1, 9));
      for (let i = 1; i < stellen; i++) z += h.wahl(['0', '0', String(h.zufall(1, 9))]);
      const zahl = Number(z);
      if (h.zufall(0, 1)) {
        const pos = h.zufall(0, Math.min(stellen, 7) - 1), ziffer = Math.floor(zahl / Math.pow(10, pos)) % 10;
        return {
          frage: 'Welche Ziffer steht bei den <b>' + BEI[pos] + '</b>?',
          hinweis: 'Zahl: ' + fmt(zahl), bild: P.stellentafel(zahl, { stellen }), antwort: ziffer,
          erklaerung: 'In der Stellenwerttafel steht unter „' + ST[pos] + '“ die ' + ziffer + '.', weg: { art: 'stelle', z: zahl, pos }
        };
      }
      const teile = [], namen = [[1e9, 'Milliarde', 'Milliarden'], [1e6, 'Million', 'Millionen'], [1e3, 'Tausend', 'Tausend'], [1, '', '']];
      let rest = zahl;
      namen.forEach(([w, eins, viele]) => { const t = Math.floor(rest / w); rest -= t * w; if (t) teile.push(t + (eins ? ' ' + (t === 1 ? eins : viele) : '')); });
      return {
        frage: 'Schreibe als Zahl:<br><b>' + teile.join(' ') + '</b>', antwort: zahl,
        erklaerung: teile.join(' ') + ' = ' + fmt(zahl), weg: { art: 'zahlSchreiben', z: zahl }
      };
    }
  });

  ZZ.modul({
    id: 'ck-runden', titel: 'Runden und Zahlenstrahl', klassen: [5], bereich: 'zahlen', thema: 'Runden', stufen: 3,
    beschreibung: '1: Zahlenstrahl ablesen · 2: auf Hunderter/Tausender runden · 3: große Zahlen runden',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const schritt = h.wahl([10, 50, 100, 1000]), von = h.zufall(0, 20) * schritt * 10, wert = von + h.zufall(1, 9) * schritt;
        return {
          frage: 'Welche Zahl zeigt der Pfeil?', bild: P.zahlenstrahl(von, von + 10 * schritt, schritt, { beschrift: 5 * schritt, marke: wert }),
          antwort: wert, erklaerung: 'Ein Strich = ' + fmt(schritt) + '. Der Pfeil steht bei ' + fmt(wert) + '.', weg: { art: 'strahl', von, schritt, n: (wert - von) / schritt }
        };
      }
      const auf = stufe === 2 ? h.wahl([100, 1000]) : h.wahl([1000, 10000, 100000, 1000000]);
      const z = h.zufall(auf * 2, auf * (stufe === 2 ? 90 : 900)) + h.zufall(1, auf - 1);
      const erg = Math.round(z / auf) * auf, name = { 100: 'Hunderter', 1000: 'Tausender', 10000: 'Zehntausender', 100000: 'Hunderttausender', 1000000: 'Millionen' }[auf];
      return {
        frage: 'Runde <b>' + fmt(z) + '</b> auf ' + name + '.', antwort: erg,
        bild: stufe === 2 ? P.zahlenstrahl(Math.floor(z / auf) * auf, Math.floor(z / auf) * auf + auf, auf / 10, { beschrift: auf / 2, marke: z, name: fmt(z) }) : '',
        erklaerung: fmt(z) + ' ≈ ' + fmt(erg), weg: { art: 'runden', z, auf }
      };
    }
  });

  ZZ.modul({
    id: 'ck-kopfrechnen', titel: 'Kopfrechnen mit großen Zahlen', klassen: [5], bereich: 'zahlen', thema: 'Rechnen', stufen: 3,
    beschreibung: '1: Plus/Minus mit Hundertern und Tausendern · 2: mal/geteilt mit Nullen · 3: gemischt, größer',
    erzeuge(stufe, { h }) {
      const art = stufe === 1 ? h.wahl(['+', '-']) : stufe === 2 ? h.wahl(['·', ':']) : h.wahl(['+', '-', '·', ':']);
      const nullen = stufe === 3 ? h.wahl([100, 1000, 10000]) : h.wahl([10, 100, 1000]);
      let a, b, e;
      if (art === '+') { a = h.zufall(11, 99) * nullen; b = h.zufall(11, 99) * nullen; e = a + b; }
      else if (art === '-') { a = h.zufall(40, 99) * nullen; b = h.zufall(11, 39) * nullen; e = a - b; }
      else if (art === '·') { a = h.zufall(2, 9) * h.wahl([10, 100, 1000]) * (stufe === 3 ? h.zufall(1, 3) : 1); b = h.zufall(2, 9) * h.wahl([1, 10, 100]); e = a * b; }
      else { b = h.zufall(2, 9) * h.wahl([1, 10, 100]); e = h.zufall(2, 9) * h.wahl([10, 100, 1000]); a = b * e; }
      return { frage: fmt(a) + ' ' + art + ' ' + fmt(b) + ' = ☐', antwort: e, erklaerung: fmt(a) + ' ' + art + ' ' + fmt(b) + ' = ' + fmt(e), weg: { art: 'nullen', a, b, op: art } };
    }
  });

  ZZ.modul({
    id: 'ck-rechengesetze', titel: 'Rechengesetze und Klammern', klassen: [5], bereich: 'zahlen', thema: 'Rechengesetze', stufen: 3,
    beschreibung: '1: Punkt vor Strich · 2: Klammern · 3: geschickt rechnen (Vertauschen, Verbinden, Verteilen)',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const a = h.zufall(2, 30), b = h.zufall(2, 9), c = h.zufall(2, 9), minus = h.zufall(0, 1) && a > b * c;
        const e = minus ? a - b * c : a + b * c;
        return { frage: a + (minus ? ' − ' : ' + ') + b + ' · ' + c + ' = ☐', antwort: e, hinweis: 'Punkt vor Strich!', erklaerung: 'Erst ' + b + ' · ' + c + ' = ' + b * c + ', dann ' + a + (minus ? ' − ' : ' + ') + b * c + ' = ' + e, weg: { art: 'punktStrich', a, b, c, op: minus ? '-' : '+' } };
      }
      if (stufe === 2) {
        const a = h.zufall(2, 15), b = h.zufall(2, 15), c = h.zufall(2, 9);
        return { frage: '(' + a + ' + ' + b + ') · ' + c + ' = ☐', antwort: (a + b) * c, hinweis: 'Klammern zuerst!', erklaerung: 'Erst ' + a + ' + ' + b + ' = ' + (a + b) + ', dann · ' + c + ' = ' + (a + b) * c, weg: { art: 'klammer', a, b, c } };
      }
      const t = h.zufall(0, 2);
      if (t === 0) {
        const p = h.wahl([[25, 4], [50, 2], [20, 5], [125, 8]]), x = h.zufall(3, 47);
        return { frage: p[0] + ' · ' + x + ' · ' + p[1] + ' = ☐', antwort: p[0] * x * p[1], hinweis: 'Geschickt: Welche Zahlen passen gut zusammen?', erklaerung: p[0] + ' · ' + p[1] + ' = ' + p[0] * p[1] + ', dann · ' + x, weg: { art: 'geschicktMal', a: p[0], b: p[1], x } };
      }
      if (t === 1) {
        const a = h.zufall(12, 88), b = 100 - a, x = h.zufall(13, 97);
        return { frage: a + ' + ' + x + ' + ' + b + ' = ☐', antwort: a + b + x, hinweis: 'Geschickt: Vertausche!', erklaerung: a + ' + ' + b + ' = 100, dann + ' + x, weg: { art: 'geschicktPlus', a, b, x } };
      }
      const f = h.zufall(3, 9), a = h.wahl([99, 101, 98, 102, 49, 51]);
      return { frage: f + ' · ' + a + ' = ☐', antwort: f * a, hinweis: 'Geschickt: Zerlege die Zahl!', erklaerung: f + ' · ' + a + ' = ' + f * a, weg: { art: 'verteilen', f, a } };
    }
  });

  ZZ.modul({
    id: 'ck-schriftlich', titel: 'Schriftlich multiplizieren und dividieren', klassen: [5], bereich: 'zahlen', thema: 'Schriftliches Rechnen', stufen: 3,
    beschreibung: '1: mal einstellig · 2: mal zweistellig · 3: geteilt durch ein- und zweistellige Zahlen',
    erzeuge(stufe, { h }) {
      if (stufe === 3) {
        const b = h.wahl([h.zufall(3, 9), h.zufall(11, 25)]), e = h.zufall(21, 499);
        return { frage: fmt(b * e) + ' : ' + b + ' = ☐', antwort: e, erklaerung: fmt(b * e) + ' : ' + b + ' = ' + e + ', Probe: ' + e + ' · ' + b + ' = ' + fmt(b * e), weg: { art: 'schriftGeteilt', a: b * e, b } };
      }
      const a = h.zufall(stufe === 1 ? 112 : 23, stufe === 1 ? 987 : 489), b = stufe === 1 ? h.zufall(3, 9) : h.zufall(12, 89);
      return { frage: fmt(a) + ' · ' + b + ' = ☐', antwort: a * b, erklaerung: fmt(a) + ' · ' + b + ' = ' + fmt(a * b), weg: { art: 'schriftMal', a, b } };
    }
  });

  ZZ.modul({
    id: 'ck-teilbarkeit', titel: 'Teiler und Teilbarkeit', klassen: [5], bereich: 'zahlen', thema: 'Teilbarkeit', stufen: 3,
    beschreibung: '1: durch 2, 5, 10 · 2: durch 3 und 9 (Quersumme) · 3: Teiler zählen, Primzahlen',
    erzeuge(stufe, { h }) {
      if (stufe < 3) {
        const d = stufe === 1 ? h.wahl([2, 5, 10]) : h.wahl([3, 9]);
        let z = h.zufall(100, 9999);
        if (h.zufall(0, 1)) z = z - z % d; if (z < 100) z += d;
        const ja = z % d === 0;
        return {
          frage: 'Ist <b>' + fmt(z) + '</b> durch <b>' + d + '</b> teilbar?', typ: 'auswahl', optionen: ['ja', 'nein'], antwort: ja ? 'ja' : 'nein',
          erklaerung: d >= 3 ? 'Quersumme ' + String(z).split('').join(' + ') + ' = ' + String(z).split('').reduce((s, c) => s + Number(c), 0) + (ja ? ' ist' : ' ist nicht') + ' durch ' + d + ' teilbar.' : (ja ? 'Ja' : 'Nein') + ' – schau auf die letzte Ziffer.',
          weg: { art: 'teilbar', z, d }
        };
      }
      if (h.zufall(0, 1)) {
        const z = h.wahl([12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 50, 60, 64, 72]);
        const t = []; for (let i = 1; i <= z; i++) if (z % i === 0) t.push(i);
        return { frage: 'Wie viele Teiler hat <b>' + z + '</b>?', antwort: t.length, erklaerung: 'T(' + z + ') = { ' + t.join(', ') + ' }', weg: { art: 'teiler', z } };
      }
      const prim = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97], nicht = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93];
      const p = h.wahl(prim), opt = h.mische([p].concat(h.mische(nicht).slice(0, 3)));
      return { frage: 'Welche Zahl ist eine <b>Primzahl</b>?', typ: 'auswahl', optionen: opt, antwort: p, erklaerung: p + ' hat nur die Teiler 1 und ' + p + '.', weg: { art: 'primzahl', p, andere: opt.filter(x => x !== p).join(' ') } };
    }
  });

  /* Optional: Brüche (in vielen Ländern erst Klasse 6). Für Klasse 5 schalten Eltern das Modul ein. */
  ZZ.modul({
    id: 'ck-brueche', titel: 'Brüche erkennen (optional)', klassen: [6], bereich: 'zahlen', thema: 'Brüche', stufen: 3, optional: true,
    beschreibung: '1: Bruchteil ablesen · 2: Anteile von Größen · 3: erweitern und kürzen',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const n = h.wahl([2, 3, 4, 5, 6, 8]), z = h.zufall(1, n - 1), opt = new Set([z + '/' + n]);
        while (opt.size < 4) opt.add(h.zufall(1, 7) + '/' + h.wahl([2, 3, 4, 5, 6, 8]));
        return { frage: 'Welcher Bruchteil ist gefärbt?', typ: 'auswahl', optionen: h.mische(Array.from(opt)), antwort: z + '/' + n, bild: P.bruch(n, z, h.wahl(['kreis', 'streifen'])), erklaerung: z + ' von ' + n + ' gleich großen Teilen = ' + z + '/' + n, weg: { art: 'bruchAblesen', z, n } };
      }
      if (stufe === 2) {
        const n = h.wahl([2, 3, 4, 5, 10]), z = h.zufall(1, n - 1), g = n * h.zufall(2, 12) * h.wahl([1, 10]);
        return { frage: z + '/' + n + ' von ' + g + ' m = ☐', einheit: 'm', antwort: g / n * z, erklaerung: g + ' : ' + n + ' = ' + g / n + ', mal ' + z + ' = ' + g / n * z, weg: { art: 'anteil', z, n, g } };
      }
      const n = h.wahl([2, 3, 4, 5]), z = h.zufall(1, n - 1), k = h.zufall(2, 6);
      return { frage: 'Kürze: ' + z * k + '/' + n * k + ' = ☐/' + n, antwort: z, erklaerung: 'Zähler und Nenner durch ' + k + ' teilen: ' + z + '/' + n, weg: { art: 'kuerzen', z, n, k } };
    }
  });
})();
