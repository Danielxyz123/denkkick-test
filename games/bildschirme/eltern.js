/* =====================================================================
   DENKKICK GAMES – Elternbereich (s-eltern): Altersgruppe, Klasse, Denkprofil, Elternkonto
   Zugang über eine Rechenaufgabe (gegen versehentliches Öffnen durch das Kind).
   Ausführliche Auswertung: Elternportal (gleiche Anmeldung, Abschnitt „Denkprofil“).
   Kennungen el-konto-* erwartet kern/konto.js.
   ===================================================================== */
(function () {
  'use strict';
  const G = ZZ.spiel, Z = G.zustand, DK = window.DK, { $, el, esc } = G;

  /* Elternportal: online unter /zahlenzauber/eltern.html, lokal im Hauptordner */
  const portal = () => /(^|\.)denkkick\.de$/.test(location.hostname) ? '/zahlenzauber/eltern.html' : '../eltern.html';

  function elternTor() {
    const a = ZZ.h.zufall(13, 19), b = ZZ.h.zufall(6, 9);
    const k = G.overlay('<h2>Für Eltern</h2><p>Bitte lösen: <b>' + a + ' · ' + b + '</b></p><input id="tor" class="eingabefeld" inputmode="numeric" autocomplete="off" aria-label="Ergebnis">' +
      '<div class="knoepfe mitte"><button class="knopf" id="tor-ok">Öffnen</button><button class="knopf zweit" id="tor-zu">Abbrechen</button></div>');
    const f = k.querySelector('#tor'); f.focus();
    const pruefen = () => { if (Number(f.value) === a * b) { G.schliesseOverlay(); eltern(); } else { f.value = ''; f.classList.add('fehlt'); } };
    k.querySelector('#tor-ok').onclick = pruefen;
    f.onkeydown = e => { if (e.key === 'Enter') pruefen(); };
    k.querySelector('#tor-zu').onclick = G.schliesseOverlay;
  }

  function wahlreihe(box, werte, aktuell, text, wenn) {
    box.innerHTML = '';
    werte.forEach(w => {
      const b = el('button', 'wahl' + (w === aktuell ? ' an' : ''), text(w));
      b.onclick = () => wenn(w);
      box.appendChild(b);
    });
  }

  function eltern() {
    G.zeige('s-eltern');
    const P = Z.P;
    $('#el-kind').hidden = !P;
    $('#el-portal').href = portal();
    if (P) {
      $('#el-name').textContent = P.name;
      const fest = DK.GRUPPEN[P.dk.gruppe] ? P.dk.gruppe : null;
      wahlreihe($('#el-gruppe'), [null].concat(Object.keys(DK.GRUPPEN)), fest,
        g => g ? DK.GRUPPEN[g].name + ' (' + DK.GRUPPEN[g].alter + ')' : 'Automatisch (' + DK.GRUPPEN[DK.gruppeAusKlasse(P.klasse)].name + ')',
        g => { if (g) P.dk.gruppe = g; else delete P.dk.gruppe; G.speichern(); eltern(); });
      wahlreihe($('#el-klasse'), G.KLASSEN, P.klasse, k => String(k), k => { P.klasse = k; G.speichern(); eltern(); });
      const schluessel = Object.keys(DK.FAEHIGKEITEN);
      $('#el-profil').innerHTML = DK.profilHtml(null, schluessel) +
        '<p class="leise">Werte 0–100 aus den letzten 20 Runden je Fähigkeit, ab 3 Runden. ' +
        DK.spiele().map(s => esc(s.titel) + ': Stufe ' + DK.stand(s.id).stufe + ', ' + DK.stand(s.id).geloest + ' gelöst').join(' · ') + '</p>';
    }
    if (G.konto) G.konto.elternAbschnitt();
  }

  $('#el-zurueck').onclick = () => Z.P ? G.karte() : G.profilWahl();
  $('#el-spieler').onclick = () => G.profilWahl();
  $('#pw-eltern').onclick = elternTor;
  Object.assign(G, { elternTor, eltern, portalAdresse: portal });
})();
