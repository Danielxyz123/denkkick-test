/* =====================================================================
   DENKKICK GAMES – Menü: Altersgruppe wählen, Spielkarten, Spiel starten
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK;
  const $ = id => document.getElementById(id);

  /* Geplante Spiele (Konzept), noch ohne Umsetzung */
  const BALD = [
    ['Zahlenschloss', 'Logik', 'Knacke den Code aus kniffligen Hinweisen.'],
    ['Spiegelkammer', 'Technik', 'Lenke den Laserstrahl mit Spiegeln zu allen Kristallen.'],
    ['Schaltwerk', 'Technik', 'Baue Schaltungen aus UND, ODER und NICHT, bis die Lampe leuchtet.'],
    ['Inselbrücken-Duell', 'Strategie', 'Verbinde deine Inseln vor dem Gegner.']
  ];

  function gruppen() {
    const box = $('gruppen'), akt = DK.gruppe();
    box.innerHTML = '';
    Object.keys(DK.GRUPPEN).forEach(k => {
      const g = DK.GRUPPEN[k], b = document.createElement('button');
      b.className = 'gruppe' + (k === akt ? ' an' : '');
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === akt));
      b.innerHTML = '<b>' + g.name + '</b><span>' + g.alter + ' Jahre</span>';
      b.onclick = () => { DK.gruppeSetzen(k); zeigeMenue(); };
      box.appendChild(b);
    });
  }

  function karten() {
    const box = $('karten');
    box.innerHTML = '';
    DK.spiele().forEach(s => {
      const st = DK.stand(s.id), k = document.createElement('article');
      k.className = 'karte panel';
      k.innerHTML = '<div class="bildchen">' + s.bild + '</div><span class="etikett">' + s.etikett + '</span><h2>' + s.titel + '</h2><p>' + s.text + '</p>' +
        '<p class="leise">Deine Stufe: <b>' + st.stufe + '</b> · gelöst: ' + st.geloest + '</p>' +
        '<div class="knoepfe"><button class="knopf" data-m="frei">Spielen</button><button class="knopf zweit" data-m="tages">Rätsel des Tages' +
        (DK.tagesGeloest(s.id) ? ' <span class="haken">✓</span>' : '') + '</button></div>';
      k.querySelectorAll('button').forEach(b => { b.onclick = () => starte(s, b.dataset.m); });
      box.appendChild(k);
    });
    BALD.forEach(([t, e, x]) => {
      const k = document.createElement('article');
      k.className = 'karte panel bald';
      k.innerHTML = '<span class="etikett">' + e + '</span><h2>' + t + '</h2><p>' + x + '</p><p class="leise">Kommt bald</p>';
      box.appendChild(k);
    });
  }

  function zeigeMenue() {
    $('s-spiel').hidden = true; $('s-spiel').innerHTML = '';
    $('s-menue').hidden = false;
    gruppen(); karten();
    window.scrollTo(0, 0);
  }

  function starte(spiel, modus) {
    $('s-menue').hidden = true;
    const el = $('s-spiel'); el.hidden = false;
    spiel.starte(el, modus, zeigeMenue);
    window.scrollTo(0, 0);
  }

  DK.zeigeMenue = zeigeMenue;
  zeigeMenue();
})();
