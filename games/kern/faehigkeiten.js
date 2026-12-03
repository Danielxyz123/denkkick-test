/* =====================================================================
   DENKKICK GAMES – Fähigkeiten im Spiel: messen, Denkprofil anzeigen, Training empfehlen
   Die Rechnung steckt im gemeinsamen Kern (../kern/denkprofil.js, ZZ.denkprofil), damit das
   Elternportal dieselben Werte zeigt. Gespeichert wird im Spielstand des Kindes (DK.daten()).
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK, DP = window.ZZ.denkprofil;

  DK.FAEHIGKEITEN = DP.FAEHIGKEITEN;
  DK.messen = (spiel, werte) => { DP.eintragen(DK.daten(), spiel, werte); DK.speichern(); };
  DK.profil = spiel => DP.profil(DK.daten(), spiel);
  DK.empfehlung = (spiel, schluessel) => DP.empfehlung(DK.daten(), spiel, schluessel);

  /* Balken für die Anzeige (HTML), z. B. auf der Spielkarte */
  DK.profilHtml = (spiel, schluessel) => {
    const p = DK.profil(spiel);
    return '<div class="profil">' + schluessel.map(k => {
      const w = p[k].wert, f = DK.FAEHIGKEITEN[k];
      return '<div class="profil-zeile" title="' + f.text + '"><span>' + f.name + '</span><div class="balken"><i style="width:' + (w || 0) + '%"></i></div>' +
        '<b>' + (w === null ? '–' : w) + '</b></div>';
    }).join('') + '</div>';
  };
})();
