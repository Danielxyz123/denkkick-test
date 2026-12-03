/* =====================================================================
   DENKKICK GAMES – Spielauswahl (s-karte): Spielkarten mit Denkprofil, Spiel oder Training starten
   Kennung s-karte erwartet der Konto-Abgleich; G.karte() zeigt diesen Bildschirm.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK, G = ZZ.spiel, Z = G.zustand, { $, esc } = G;

  /* Geplante Spiele (Konzept), noch ohne Umsetzung */
  const BALD = [
    ['Robo-Fabrik', 'Technik', 'Stelle Förderbänder und Weichen so, dass jede Kiste am richtigen Ziel ankommt.'],
    ['Zahlenschloss', 'Logik', 'Knacke den Code aus kniffligen Hinweisen.'],
    ['Spiegelkammer', 'Technik', 'Lenke den Laserstrahl mit Spiegeln zu allen Kristallen.'],
    ['Schaltwerk', 'Technik', 'Baue Schaltungen aus UND, ODER und NICHT, bis die Lampe leuchtet.'],
    ['Inselbrücken-Duell', 'Strategie', 'Verbinde deine Inseln vor dem Gegner.']
  ];

  function kopf() {
    const gr = DK.GRUPPEN[DK.gruppe()];
    $('#spieler-kopf').innerHTML = G.emblem(Z.P) + '<div><b>' + esc(Z.P.name) + '</b><span class="leise"> · ' + gr.name + ' (' + gr.alter + ')</span></div>';
  }

  /* Denkprofil des Spiels + gezieltes Training je Fähigkeit (empfohlen: die schwächste) */
  function trainingHtml(s) {
    const tipp = DK.empfehlung(s.id, s.faehigkeiten);
    return '<details class="training"><summary>Denkprofil &amp; gezielt trainieren</summary>' + DK.profilHtml(s.id, s.faehigkeiten) +
      '<p class="leise">Training wählen:</p><div class="training-wahl">' + s.faehigkeiten.map(f =>
        '<button class="knopf zweit' + (f === tipp ? ' empfohlen' : '') + '" data-m="training" data-f="' + f + '">' + DK.FAEHIGKEITEN[f].name +
        (f === tipp ? ' <small>empfohlen</small>' : '') + '</button>').join('') + '</div></details>';
  }

  function karten() {
    const box = $('#karten');
    box.innerHTML = '';
    DK.spiele().forEach(s => {
      const st = DK.stand(s.id), k = document.createElement('article');
      k.className = 'karte panel';
      k.innerHTML = '<div class="bildchen">' + s.bild + '</div><span class="etikett">' + s.etikett + '</span><h2>' + s.titel + '</h2><p>' + s.text + '</p>' +
        '<p class="leise">Deine Stufe: <b>' + st.stufe + '</b> · gelöst: ' + st.geloest + '</p>' +
        '<div class="knoepfe"><button class="knopf" data-m="frei">Spielen</button><button class="knopf zweit" data-m="tages">Rätsel des Tages' +
        (DK.tagesGeloest(s.id) ? ' <span class="haken">✓</span>' : '') + '</button></div>' +
        (s.faehigkeiten ? trainingHtml(s) : '');
      k.querySelectorAll('button[data-m]').forEach(b => { b.onclick = () => starte(s, b.dataset.m, b.dataset.f ? { fokus: b.dataset.f } : undefined); });
      box.appendChild(k);
    });
    BALD.forEach(([t, e, x]) => {
      const k = document.createElement('article');
      k.className = 'karte panel bald';
      k.innerHTML = '<span class="etikett">' + e + '</span><h2>' + t + '</h2><p>' + x + '</p><p class="leise">Kommt bald</p>';
      box.appendChild(k);
    });
  }

  function karte() {
    if (!Z.P) { G.profilWahl(); return; }
    $('#s-spiel').innerHTML = '';
    G.zeige('s-karte');
    kopf(); karten();
  }

  function starte(spiel, modus, opt) {
    G.zeige('s-spiel');
    spiel.starte($('#s-spiel'), modus, karte, opt);
  }

  $('#nav-spieler').onclick = () => G.profilWahl();
  $('#nav-eltern').onclick = () => G.elternTor();
  G.karte = karte;
})();
