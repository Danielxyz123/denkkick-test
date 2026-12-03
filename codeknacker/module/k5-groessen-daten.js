/* =====================================================================
   CODEKNACKER – Aufgabenmodule Klasse 5: Größen (Sektor „Mess-Labor“) und Daten (Sektor „Daten-Archiv“)
   ===================================================================== */
(function () {
  'use strict';
  const P = ZZ.plot, fmt = P.fmt;

  /* Umrechnungen: [groß, klein, Faktor] */
  const EINHEITEN = {
    laenge: [['km', 'm', 1000], ['m', 'cm', 100], ['cm', 'mm', 10], ['m', 'mm', 1000]],
    gewicht: [['t', 'kg', 1000], ['kg', 'g', 1000], ['g', 'mg', 1000]],
    zeit: [['h', 'min', 60], ['min', 's', 60], ['d', 'h', 24]],
    geld: [['€', 'ct', 100]]
  };
  const komma = x => String(x).replace('.', ',');

  ZZ.modul({
    id: 'ck-einheiten', titel: 'Größen umrechnen', klassen: [5, 6], bereich: 'groessen', thema: 'Einheiten', stufen: 3,
    beschreibung: '1: groß → klein · 2: gemischte Angaben (3 km 250 m) · 3: Kommazahlen und klein → groß',
    erzeuge(stufe, { h }) {
      const art = h.wahl(Object.keys(EINHEITEN)), e = h.wahl(EINHEITEN[art]), [gross, klein, f] = e;
      if (stufe === 1) {
        const a = h.zufall(2, 25);
        return { frage: a + ' ' + gross + ' = ☐', einheit: klein, antwort: a * f, erklaerung: '1 ' + gross + ' = ' + f + ' ' + klein + ', also ' + a + ' ' + gross + ' = ' + fmt(a * f) + ' ' + klein, weg: { art: 'umrechnen', a, f, gross, klein } };
      }
      if (stufe === 2) {
        const a = h.zufall(1, 9), b = h.zufall(1, f - 1);
        return { frage: a + ' ' + gross + ' ' + b + ' ' + klein + ' = ☐', einheit: klein, antwort: a * f + b, erklaerung: a + ' ' + gross + ' = ' + a * f + ' ' + klein + ', plus ' + b + ' ' + klein + ' = ' + (a * f + b) + ' ' + klein, weg: { art: 'gemischt', a, b, f, gross, klein } };
      }
      if (art === 'zeit' || h.zufall(0, 1)) {
        const a = h.zufall(2, 12);
        return { frage: fmt(a * f) + ' ' + klein + ' = ☐', einheit: gross, antwort: a, erklaerung: fmt(a * f) + ' : ' + f + ' = ' + a, weg: { art: 'umrechnenZurueck', a, f, gross, klein } };
      }
      const dez = f === 10 ? 1 : f === 100 ? 2 : 3, ganz = h.zufall(1, 9), teil = h.zufall(1, f - 1);
      const wert = komma((ganz + teil / f).toFixed(dez).replace(/0+$/, '').replace(/\.$/, ''));
      return { frage: wert + ' ' + gross + ' = ☐', einheit: klein, antwort: ganz * f + teil, erklaerung: wert + ' ' + gross + ' = ' + fmt(ganz * f + teil) + ' ' + klein + ' (Komma um ' + dez + ' Stelle' + (dez > 1 ? 'n' : '') + ' nach rechts)', weg: { art: 'kommaUmrechnen', wert, f, gross, klein, e: ganz * f + teil } };
    }
  });

  ZZ.modul({
    id: 'ck-sachrechnen', titel: 'Sachaufgaben mit Größen', klassen: [5, 6], bereich: 'groessen', thema: 'Sachaufgaben', stufen: 3,
    beschreibung: '1: Zeitspannen · 2: Preise und Mengen · 3: Maßstab',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const sh = h.zufall(7, 15), sm = h.wahl([0, 10, 15, 20, 30, 40, 45]), dauer = h.wahl([25, 35, 45, 50, 75, 90, 105, 130]);
        const ende = sh * 60 + sm + dauer, zwei = n => String(n).padStart(2, '0');
        return { frage: 'Agent Nova startet um ' + sh + ':' + zwei(sm) + ' Uhr und ist um ' + Math.floor(ende / 60) + ':' + zwei(ende % 60) + ' Uhr fertig. Wie lange hat der Einsatz gedauert?', einheit: 'min', antwort: dauer,
          erklaerung: 'Von ' + sh + ':' + zwei(sm) + ' bis ' + Math.floor(ende / 60) + ':' + zwei(ende % 60) + ' sind es ' + dauer + ' min.', weg: { art: 'zeitspanne', s: sh * 60 + sm, e: ende } };
      }
      if (stufe === 2) {
        const stueck = h.zufall(3, 12), preis = h.wahl([45, 80, 125, 150, 199, 240, 350]);
        const ges = stueck * preis, euro = Math.floor(ges / 100) + ',' + String(ges % 100).padStart(2, '0');
        return { frage: 'Ein Chip kostet ' + komma((preis / 100).toFixed(2)) + ' €. Wie viel kosten ' + stueck + ' Chips?', einheit: '€', komma: true, antwort: euro,
          erklaerung: stueck + ' · ' + preis + ' ct = ' + ges + ' ct = ' + euro + ' €', weg: { art: 'preis', n: stueck, ct: preis } };
      }
      const m = h.wahl([1000, 10000, 25000, 50000, 100000]), cm = h.zufall(2, 9), echt = cm * m / 100;
      const inKm = echt >= 1000;
      return { frage: 'Auf der Geheimkarte (Maßstab 1 : ' + fmt(m) + ') sind zwei Verstecke ' + cm + ' cm entfernt. Wie weit ist das in Wirklichkeit?', einheit: inKm ? 'km' : 'm',
        komma: inKm && echt % 1000 !== 0, antwort: inKm ? komma(echt / 1000) : echt,
        erklaerung: cm + ' cm · ' + fmt(m) + ' = ' + fmt(cm * m) + ' cm = ' + fmt(echt) + ' m' + (inKm ? ' = ' + komma(echt / 1000) + ' km' : ''), weg: { art: 'massstab', cm, m } };
    }
  });

  const KANAELE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  ZZ.modul({
    id: 'ck-diagramme', titel: 'Diagramme lesen', klassen: [5, 6], bereich: 'daten', thema: 'Diagramme', stufen: 3,
    beschreibung: '1: Wert ablesen · 2: Unterschiede und Summen · 3: Mittelwert und große Skalen',
    erzeuge(stufe, { h }) {
      const n = stufe === 1 ? 4 : 5, schritt = stufe === 3 ? h.wahl([50, 100, 500]) : h.wahl([2, 5, 10]);
      const tage = h.zufall(0, 2) ? KANAELE.slice(0, n) : ['A', 'B', 'C', 'D', 'E'].slice(0, n);
      const daten = tage.map(t => ({ name: t, wert: h.zufall(1, 8) * schritt }));
      const bild = P.saeulen(daten, { schritt, einheit: 'Signale' });
      const w = daten.map(d => d.wert);
      if (stufe === 1) {
        const d = h.wahl(daten);
        return { frage: 'Wie viele Signale wurden bei <b>' + d.name + '</b> abgefangen?', antwort: d.wert, bild, erklaerung: 'Die Säule ' + d.name + ' reicht bis ' + d.wert + '.', weg: { art: 'ablesen', name: d.name, w: d.wert, schritt } };
      }
      if (stufe === 2) {
        if (h.zufall(0, 1)) {
          const max = Math.max.apply(null, w), min = Math.min.apply(null, w);
          return { frage: 'Wie viele Signale liegen zwischen dem <b>höchsten</b> und dem <b>niedrigsten</b> Wert?', antwort: max - min, bild, erklaerung: max + ' − ' + min + ' = ' + (max - min), weg: { art: 'spannweite', max, min } };
        }
        const sum = w.reduce((a, b) => a + b, 0);
        return { frage: 'Wie viele Signale wurden <b>insgesamt</b> abgefangen?', antwort: sum, bild, erklaerung: w.join(' + ') + ' = ' + sum, weg: { art: 'summe', werte: w.join(' + '), e: sum } };
      }
      // Mittelwert: Werte so würfeln, dass er ganzzahlig ist
      let w2 = w;
      for (let v = 0; v < 200 && w2.reduce((a, b) => a + b, 0) % n; v++) w2 = tage.map(() => h.zufall(1, 8) * schritt);
      const sum2 = w2.reduce((a, b) => a + b, 0), bild2 = P.saeulen(tage.map((t, i) => ({ name: t, wert: w2[i] })), { schritt, einheit: 'Signale' });
      if (sum2 % n) return { frage: 'Wie viele Signale wurden <b>insgesamt</b> abgefangen?', antwort: sum2, bild: bild2, erklaerung: w2.join(' + ') + ' = ' + fmt(sum2), weg: { art: 'summe', werte: w2.join(' + '), e: sum2 } };
      return { frage: 'Wie viele Signale sind es im <b>Durchschnitt</b> (Mittelwert)?', antwort: sum2 / n, bild: bild2,
        erklaerung: '(' + w2.join(' + ') + ') : ' + n + ' = ' + fmt(sum2) + ' : ' + n + ' = ' + fmt(sum2 / n), weg: { art: 'mittelwert', werte: w2.join(' + '), sum: sum2, n } };
    }
  });

  ZZ.modul({
    id: 'ck-strichliste', titel: 'Häufigkeiten und Strichlisten', klassen: [5], bereich: 'daten', thema: 'Häufigkeiten', stufen: 2,
    beschreibung: '1: Strichliste auszählen · 2: Häufigkeit aus Rohdaten',
    erzeuge(stufe, { h }) {
      if (stufe === 1) {
        const n = h.zufall(7, 23), fuenfer = Math.floor(n / 5), rest = n % 5;
        const striche = Array(fuenfer).fill('<span class="fuenfer">||||</span>').join(' ') + ' ' + '|'.repeat(rest);
        return { frage: 'Wie viele Striche sind es?<div class="strichliste">' + striche + '</div>', antwort: n, erklaerung: fuenfer + ' Fünferbündel und ' + rest + ' Striche: ' + fuenfer + ' · 5 + ' + rest + ' = ' + n, weg: { art: 'strichZaehlen', n } };
      }
      const zeichen = ['▲', '●', '■'], z = h.wahl(zeichen), roh = [];
      for (let i = 0; i < h.zufall(14, 20); i++) roh.push(h.wahl(zeichen));
      const anz = roh.filter(x => x === z).length;
      return { frage: 'Wie oft kommt <b>' + z + '</b> im abgefangenen Code vor?<div class="rohdaten">' + roh.join(' ') + '</div>', antwort: anz, erklaerung: z + ' kommt ' + anz + '-mal vor. Tipp: Beim Zählen abhaken!', weg: { art: 'haeufigkeit', z, anz } };
    }
  });
})();
