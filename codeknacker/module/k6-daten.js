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
  /* ---------------- Mittelwert, Median, Spannweite ---------------- */
  const LISTEN = [['Sprungweiten (dm)', 'dm'], ['Tore pro Spiel', ''], ['Punkte im Test', ''], ['Minuten Lesezeit', 'min']];
  /* k Werte mit ganzzahligem Mittelwert m (Abweichungen gleichen sich aus) */
  function mitMittel(h, k, m) {
    const w = []; let rest = 0;
    for (let i = 0; i < k - 1; i++) { const d = h.zufall(-4, 4); w.push(m + d); rest -= d; }
    w.push(m + rest);
    return w.some(x => x < 1) ? mitMittel(h, k, m) : h.mische(w);
  }
  ZZ.modul({
    id: 'ck-mittelwert', titel: 'Mittelwert und Median', klassen: [6], bereich: 'daten', thema: 'Kennwerte', stufen: 3,
    beschreibung: '1: Mittelwert (Durchschnitt) · 2: Median (Zentralwert) · 3: Spannweite, Median bei gerader Anzahl, Mittelwert aus dem Diagramm',
    erzeuge(stufe, { h }) {
      const [was, e] = h.wahl(LISTEN), ein = e ? ' ' + e : '';
      if (stufe === 1) {
        const k = h.zufall(3, 5), w = mitMittel(h, k, h.zufall(5, 20)), m = w.reduce((a, b) => a + b, 0) / k;
        return { frage: was + ': ' + w.join(', ') + '. Wie groß ist der <b>Mittelwert</b>?', einheit: e || undefined, antwort: m, erklaerung: 'Alles addieren und durch ' + k + ' teilen: ' + m + ein, weg: { art: 'mittel', w: w.join(' ') } };
      }
      if (stufe === 2) {
        const k = h.wahl([5, 7]), w = []; while (w.length < k) w.push(h.zufall(2, 30));
        const s = w.slice().sort((a, b) => a - b), med = s[(k - 1) / 2];
        return { frage: was + ': ' + w.join(', ') + '. Wie groß ist der <b>Median</b>?', einheit: e || undefined, antwort: med, hinweis: 'Ordne die Werte der Größe nach.', erklaerung: 'Sortiert: ' + s.join(', ') + ' – in der Mitte steht ' + med + '.', weg: { art: 'median', w: w.join(' ') } };
      }
      const t = h.zufall(0, 2);
      if (t === 0) {
        const w = []; while (w.length < 6) w.push(h.zufall(3, 40));
        const sp = Math.max.apply(null, w) - Math.min.apply(null, w);
        return { frage: was + ': ' + w.join(', ') + '. Wie groß ist die <b>Spannweite</b>?', einheit: e || undefined, antwort: sp, erklaerung: 'Größter minus kleinster Wert: ' + sp + ein, weg: { art: 'spannweite', max: Math.max.apply(null, w), min: Math.min.apply(null, w) } };
      }
      if (t === 1) {
        const w = []; while (w.length < 6) w.push(h.zufall(2, 30));
        const s = w.slice().sort((a, b) => a - b);
        if ((s[2] + s[3]) % 2) return this.erzeuge(stufe, { h });
        return { frage: was + ': ' + w.join(', ') + '. Wie groß ist der <b>Median</b>?', einheit: e || undefined, antwort: (s[2] + s[3]) / 2, hinweis: 'Bei gerader Anzahl: Mitte zwischen den beiden mittleren Werten.',
          erklaerung: 'Sortiert: ' + s.join(', ') + '; (' + s[2] + ' + ' + s[3] + ') : 2 = ' + (s[2] + s[3]) / 2, weg: { art: 'median', w: w.join(' ') } };
      }
      const tage = ['Mo', 'Di', 'Mi', 'Do', 'Fr'], k = h.zufall(4, 5), w = mitMittel(h, k, h.zufall(5, 8)).map(v => 2 * v), m = w.reduce((a, b) => a + b, 0) / k;   // gerade Werte: genau ablesbar im 2er-Raster
      return { frage: 'Wie viele Minuten wurde im Durchschnitt pro Tag gelesen?', einheit: 'min', antwort: m, bild: P.saeulen(w.map((v, i) => ({ name: tage[i], wert: v })), { schritt: 2, einheit: 'min' }),
        erklaerung: 'Werte ablesen, addieren, durch ' + k + ' teilen: ' + m + ' min', weg: { art: 'mittel', w: w.join(' ') } };
    }
  });
})();
