/* =====================================================================
   CODEKNACKER – Gemeinsame Hilfen für Aufgabenmodule (alle Klassen)
   Rein, ohne DOM. Neue Module holen sich, was sie brauchen:
     const { ggT, kurz, bruchHtml, luecke, tabelle, antwortKomma } = ZZ.ckHilfen;
   Anzeige von Zahlen: ZZ.plot.fmt (Tausender-Abstand), ZZ.plot.komma (mit Komma);
   Antworten (antwort:) immer mit antwortKomma bzw. als Zahl – ohne Abstände.
   ===================================================================== */
(function () {
  'use strict';
  const komma = x => ZZ.plot.komma(x);
  /* größter gemeinsamer Teiler, gekürzter Bruch als Text „z/n“ */
  const ggT = (a, b) => b ? ggT(b, a % b) : a;
  const kurz = (z, n) => { const g = ggT(z, n); return (z / g) + '/' + (n / g); };
  /* Bruch übereinander (Zähler/Nenner), Lücke im Zähler */
  const bruchHtml = (z, n) => '<span class="bruch"><span>' + z + '</span><span>' + n + '</span></span>';
  const luecke = n => '<span class="bruch"><span>☐</span><span>' + n + '</span></span>';
  /* Wertetabelle mit zwei Zeilen; fehlt = Index der Lücke in der zweiten Zeile (-1 = keine) */
  function tabelle(kopf, xs, ys, fehlt) {
    const zelle = (v, i) => '<td' + (i === fehlt ? ' class="luecke"' : '') + '>' + (i === fehlt ? '☐' : komma(v)) + '</td>';
    return '<table class="wertetabelle"><tr><th>' + kopf[0] + '</th>' + xs.map(x => '<td>' + komma(x) + '</td>').join('') + '</tr><tr><th>' + kopf[1] + '</th>' + ys.map(zelle).join('') + '</tr></table>';
  }
  /* Antwort als Text zum Vergleichen: Komma, ohne Tausender-Abstand, höchstens 6 Nachkommastellen */
  const antwortKomma = x => String(Math.round(x * 1e6) / 1e6).replace('.', ',');
  window.ZZ = window.ZZ || {};
  ZZ.ckHilfen = { ggT, kurz, bruchHtml, luecke, tabelle, antwortKomma };
})();
