/* =====================================================================
   DENKKICK GAMES – Fähigkeiten beurteilen (Denkprofil) und gezielt trainieren
   - Jedes Spiel meldet nach einer Runde Messwerte 0…1 je Fähigkeit: DK.messen(spiel, { planen: .8, … })
   - Denkprofil: Mittelwert der letzten 20 Messungen je Fähigkeit, als 0–100 (erst ab 3 Messungen bewertet)
   - Training: das Spiel nennt seine trainierbaren Fähigkeiten; empfohlen wird die schwächste
   Gleiche Idee wie Lernstand/Wiederholen bei Zahlenzauber; Anbindung an Elternkonto/-portal folgt.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK;
  const FENSTER = 20, MIN_RUNDEN = 3;

  /* Alle Denkfähigkeiten (spielübergreifend). Spiele benutzen diese Schlüssel. */
  DK.FAEHIGKEITEN = {
    planen: { name: 'Vorausplanen', text: 'Den Weg erst im Kopf durchgehen und dann den kürzesten finden.' },
    schleifen: { name: 'Muster & Schleifen', text: 'Wiederholungen erkennen und zusammenfassen.' },
    orientierung: { name: 'Räumliches Denken', text: 'Links und rechts aus Sicht des Roboters, auch wenn er auf dich zuschaut.' },
    fehlersuche: { name: 'Fehler finden', text: 'Ein Programm prüfen, den Fehler entdecken und reparieren.' }
  };

  const speicher = () => DK.bereich('faehigkeiten');

  DK.messen = (spiel, werte) => {
    const s = speicher(), sp = s[spiel] = s[spiel] || {};
    Object.keys(werte).forEach(k => {
      const w = werte[k];
      if (!DK.FAEHIGKEITEN[k] || typeof w !== 'number' || !isFinite(w)) return;
      const l = sp[k] = sp[k] || [];
      l.push(Math.round(Math.max(0, Math.min(1, w)) * 100));
      if (l.length > FENSTER) l.splice(0, l.length - FENSTER);
    });
    DK.speichern();
  };

  /* Denkprofil eines Spiels (oder aller Spiele, wenn spiel fehlt): { schluessel: { wert|null, runden } } */
  DK.profil = spiel => {
    const s = speicher(), erg = {};
    Object.keys(DK.FAEHIGKEITEN).forEach(k => {
      let l = [];
      Object.keys(s).forEach(id => { if ((!spiel || id === spiel) && s[id][k]) l = l.concat(s[id][k]); });
      erg[k] = { wert: l.length >= MIN_RUNDEN ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null, runden: l.length };
    });
    return erg;
  };

  /* Empfehlung: schwächste bewertete Fähigkeit, sonst die mit den wenigsten Messungen */
  DK.empfehlung = (spiel, schluessel) => {
    const p = DK.profil(spiel);
    return schluessel.slice().sort((a, b) => {
      const wa = p[a].wert, wb = p[b].wert;
      if (wa === null || wb === null) return wa === null && wb === null ? p[a].runden - p[b].runden : wa === null ? -1 : 1;
      return wa - wb;
    })[0];
  };

  /* Balken für die Anzeige (HTML), z. B. im Menü */
  DK.profilHtml = (spiel, schluessel) => {
    const p = DK.profil(spiel);
    return '<div class="profil">' + schluessel.map(k => {
      const w = p[k].wert, f = DK.FAEHIGKEITEN[k];
      return '<div class="profil-zeile" title="' + f.text + '"><span>' + f.name + '</span><div class="balken"><i style="width:' + (w || 0) + '%"></i></div>' +
        '<b>' + (w === null ? '–' : w) + '</b></div>';
    }).join('') + '</div>';
  };
})();
