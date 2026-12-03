/* =====================================================================
   DENKKICK GAMES – Erfolgs-Dialog für alle Spiele (Sterne, Tagebuch, Weiter/Nochmal/Menü)
   DK.erfolg({ titel, sterne, zeilen, weiterText?, weiter?, nochmal, menue })
   – ohne weiter (z. B. Rätsel des Tages) gibt es keinen Weiter-Knopf.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK;

  DK.erfolg = function (o) {
    const d = document.createElement('div');
    d.className = 'erfolg';
    d.innerHTML = '<div class="panel" role="dialog" aria-label="Geschafft"><h2>' + o.titel + '</h2>' +
      '<div class="sterne">' + [1, 2, 3].map(n => '<span class="' + (n <= o.sterne ? 'an' : 'aus') + '">★</span>').join('') + '</div>' +
      '<div class="tagebuch">' + o.zeilen.map(z => '<p>' + z + '</p>').join('') + '</div>' +
      '<div class="knoepfe" style="justify-content:center">' + (o.weiter ? '<button class="knopf" data-e="weiter">' + (o.weiterText || 'Weiter') + '</button>' : '') +
      '<button class="knopf zweit" data-e="nochmal">Nochmal versuchen</button><button class="knopf zweit" data-e="menue">Menü</button></div></div>';
    d.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      d.remove();
      ({ weiter: o.weiter, nochmal: o.nochmal, menue: o.menue })[b.dataset.e]();
    };
    document.body.appendChild(d);
    const erster = d.querySelector('button'); if (erster) erster.focus();
  };

  /* Zeile fürs Tagebuch nach einer Trainingsrunde */
  DK.trainingZeile = (spiel, fokus) => {
    const w = DK.profil(spiel)[fokus].wert;
    return '🎯 Training ' + DK.FAEHIGKEITEN[fokus].name + (w === null ? ': noch ein paar Runden, dann gibt es deinen Wert.' : ': dein Wert ist jetzt ' + w + ' von 100.');
  };
})();
