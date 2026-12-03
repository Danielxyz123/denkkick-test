/* =====================================================================
   DENKKICK – Elternportal: Denkprofil aus den Denkspielen (Denkkick Games)
   Nur Anzeige. Die Rechnung steckt in kern/denkprofil.js (ZZ.denkprofil), dieselbe wie im Spiel.
   Daten: p.dk (Spielstand des Kindes, kommt über den Konto-Abgleich).
   KS.denkprofil.html(p) → HTML-Abschnitt ('' wenn das Kind noch keine Denkspiele gespielt hat)
   Sichtbar nur, wo die Denkspiele mit veröffentlicht sind (test: GAMES=1, www: GAMES=0) – gleiche Prüfung
   wie auf der Startseite. Bis zur Antwort bleibt der Abschnitt versteckt (kein Aufblitzen auf www).
   ===================================================================== */
(function () {
  'use strict';
  const esc = KS.esc;
  // ../games/ ist auf dem Server der Nachbarordner von /zahlenzauber/, lokal (Wurzel = Repo) ebenfalls /games/
  let labor = false;
  const laborZeigen = () => document.querySelectorAll('.denkprofil[hidden]').forEach(el => { el.hidden = false; });
  fetch('../games/index.html', { method: 'HEAD', cache: 'no-store' })
    .then(r => { if (r.ok) { labor = true; laborZeigen(); } })
    .catch(() => {});
  const farbe = w => w === null ? '#e4e0f2' : w >= 80 ? '#2fa36b' : w >= 60 ? '#7cc576' : w >= 40 ? '#8fb8ff' : '#ffb03c';
  const urteil = w => w === null ? 'noch zu wenig gespielt' : w >= 80 ? 'stark' : w >= 60 ? 'gut' : w >= 40 ? 'im Aufbau' : 'braucht Übung';

  function html(p) {
    const DP = ZZ.denkprofil;
    if (!DP || !DP.hatDaten(p.dk)) return '';
    const pr = DP.profil(p.dk), F = DP.FAEHIGKEITEN, schluessel = Object.keys(F).filter(k => pr[k].runden);
    const tipp = DP.empfehlung(p.dk, null, schluessel);
    const spiele = Object.keys(p.dk.spiele || {}).map(id => {
      const s = p.dk.spiele[id] || {};
      return esc(DP.SPIELE[id] || id) + ': Stufe ' + esc(s.stufe || 1) + ', ' + esc(s.geloest || 0) + ' gelöst';
    });
    return '<div class="training denkprofil"' + (labor ? '' : ' hidden') + '><div class="reihe"><b style="flex:1 1 auto">🧠 Denkprofil (Denkkick Games)</b>' +
      (spiele.length ? '<span class="leise">' + spiele.join(' · ') + '</span>' : '') + '</div>' +
      '<p class="leise">Wie gut Ihr Kind plant, Muster erkennt, räumlich denkt und Fehler findet – gemessen in den Denkspielen, Wert 0–100 aus den letzten ' + DP.FENSTER + ' Runden.</p>' +
      '<ul class="liste bereiche">' + schluessel.map(k => {
        const w = pr[k].wert;
        return '<li><span title="' + esc(F[k].text) + '">' + esc(F[k].name) + '</span><span class="minibalken"><i style="width:' + (w || 0) + '%;background:' + farbe(w) + '"></i></span>' +
          '<span>' + (w === null ? '–' : w) + ' · ' + urteil(w) + '</span></li>';
      }).join('') + '</ul>' +
      (tipp && pr[tipp].wert !== null ? '<p><b>Empfehlung:</b> Im Spiel unter „Denkprofil &amp; gezielt trainieren“ das Training <b>' + esc(F[tipp].name) + '</b> wählen.</p>' : '') + '</div>';
  }

  KS.denkprofil = { html };
})();
