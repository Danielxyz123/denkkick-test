/* =====================================================================
   CODEKNACKER – Lehrplan Klasse 5 und 6: Ab welchem Quartal kommt ein Thema dran?
   Gleiches Format wie daten/lehrplan.js (Zahlenzauber), ausgewertet von kern/engine.js:
     'modul-id': { klasse: abQuartal }   – fehlt ein Eintrag, ist das Thema ab dem 1. Quartal dabei.
   Quartale: 1. Aug–Okt, 2. Nov–Jan, 3. Feb–Apr, 4. Mai–Jul (oder fest im Elternbereich eingestellt).
   Neue Themen der eigenen Klasse starten leicht; die höchste Stufe wächst mit der Zeit seit dem Start.
   Reihenfolge grob nach den gängigen Schulbüchern; sie variiert je Bundesland – Eltern können
   jedes Thema im Elternbereich trotzdem an- oder abschalten.
   ===================================================================== */
(function () {
  'use strict';
  window.ZZ = window.ZZ || {};
  ZZ.lehrplan = Object.assign(ZZ.lehrplan || {}, {
    // Klasse 5 – 1. Quartal: große Zahlen, Runden, Zahlensysteme, Daten, Geometrie-Grundbegriffe, Koordinaten (alles ohne Eintrag)
    // 2. Quartal: Rechnen mit natürlichen Zahlen, Größen, Achsensymmetrie
    'ck-kopfrechnen': { 5: 2 }, 'ck-rechengesetze': { 5: 2 }, 'ck-potenzen': { 5: 2 }, 'ck-schriftlich': { 5: 2 },
    'ck-einheiten': { 5: 2 }, 'ck-symmetrie': { 5: 2 },
    // 3. Quartal: Terme und Gleichungen, Vierecke, Sachrechnen, Flächen, Teilbarkeit
    'ck-terme': { 5: 3 }, 'ck-vierecke': { 5: 3 }, 'ck-sachrechnen': { 5: 3, 6: 3 }, 'ck-flaechen': { 5: 3 }, 'ck-teilbarkeit': { 5: 3 },
    // 4. Quartal: Winkel, Körper
    'ck-winkel': { 5: 4 }, 'ck-koerper': { 5: 4, 6: 3 },

    // Klasse 6 – 1. Quartal: Teilbarkeit (ggT/kgV), Brüche erkennen und vergleichen, Wiederholung Größen und Diagramme
    // 2. Quartal: Bruchrechnen, Dezimalzahlen, Kreis und Winkel messen, Symmetrie
    'ck-bruch-rechnen': { 6: 2 }, 'ck-dezimal': { 6: 2 }, 'ck-kreis': { 6: 2 },
    // 3. Quartal: Rechnen mit Dezimalzahlen, Zuordnungen, negative Zahlen, Körper, Sachrechnen (oben)
    'ck-dezimal-rechnen': { 6: 3 }, 'ck-zuordnung': { 6: 3 }, 'ck-negative': { 6: 3 },
    // 4. Quartal: Prozent, Graphen, Mittelwert und Median, Wahrscheinlichkeit
    'ck-prozent': { 6: 4 }, 'ck-graphen': { 6: 4 }, 'ck-mittelwert': { 6: 4 }, 'ck-zufall': { 6: 4 }
  });
})();
