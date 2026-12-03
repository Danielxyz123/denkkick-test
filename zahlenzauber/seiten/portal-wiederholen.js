/* =====================================================================
   ZAHLENZAUBER – Elternportal: Wiederholungsplan (Plus, verteiltes Wiederholen)
   Nur Anzeige und Schalter. Die Rechnung steckt in kern/wiederholen.js (ZZ.wiederholen).
   Gespeichert wird über das Portal (eltern_einstellungen.kinder[id].wiederholen = false zum Abschalten).
   KS.wiederholen.html(p, regel)                     → HTML-Abschnitt
   KS.wiederholen.verdrahten(karte, regel, speichern) speichern() = Einstellungen sichern
   ===================================================================== */
(function () {
  'use strict';
  const esc = KS.esc;
  const datum = tag => { const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tag || ''); return t ? t[3] + '.' + t[2] + '.' : '–'; };

  function wann(x, heute) {
    if (x.istFaellig) return '<span class="marke">heute dran</span>';
    return x.faellig === ZZ.wiederholen.tagPlus(heute, 1) ? 'morgen' : 'am ' + datum(x.faellig);
  }

  function html(p, regel) {
    const W = ZZ.wiederholen; if (!W) return '';
    const an = W.aktiv(regel), heute = W.heute(), U = W.uebersicht(p, heute), K = W.KONFIG;
    let h = '<div class="training wiederholen"><div class="reihe"><b style="flex:1 1 auto">🔁 Wiederholungsplan</b>' +
      (U.gesamt ? '<span class="leise">' + U.gesichert + ' von ' + U.gesamt + ' Themen langfristig gesichert</span>' : '') + '</div>' +
      '<p class="leise">Geübte Themen kommen in wachsenden Abständen wieder (' + K.abstaende.join(', ') + ' Tage). ' +
      'Weiß Ihr Kind es noch, wird der Abstand größer, sonst kommt das Thema bald wieder. So bleibt Gelerntes dauerhaft im Gedächtnis – ' +
      'verteiltes Wiederholen gehört zu den am besten belegten Lernmethoden.</p>';
    if (!an) h += '<p>Ausgeschaltet.</p>';
    else if (!U.gesamt) h += '<p>Noch keine Themen im Plan. Ein Thema kommt hinein, sobald Ihr Kind ' + K.aufnahmeAb + ' Aufgaben darin gelöst hat.</p>';
    else {
      h += '<p>' + (U.faellig ? '<b>' + U.faellig + ' ' + (U.faellig === 1 ? 'Thema' : 'Themen') + '</b> heute zur Wiederholung dran.' : 'Heute ist nichts fällig.') + '</p>' +
        '<ul class="liste">' + U.liste.slice(0, 8).map(x =>
          '<li><span>' + esc(x.titel) + (x.gesichert ? ' <span class="leise">· gesichert ✓</span>' : '') + '</span>' +
          '<span class="leise">Fach ' + (x.fach + 1) + ' / ' + K.abstaende.length + '</span><span>' + wann(x, heute) + '</span></li>').join('') + '</ul>' +
        (U.liste.length > 8 ? '<p class="leise">… und ' + (U.liste.length - 8) + ' weitere.</p>' : '');
    }
    return h + '<label class="haken" style="margin-top:12px"><input type="checkbox" class="w-an"' + (an ? ' checked' : '') + '> Geübte Themen automatisch wiederholen</label></div>';
  }

  function verdrahten(karte, regel, speichern) {
    const c = karte.querySelector('.w-an');
    if (c) c.onchange = () => { regel.wiederholen = c.checked; speichern(); };
  }

  KS.wiederholen = { html, verdrahten };
})();
