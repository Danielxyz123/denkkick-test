/* =====================================================================
   DENKKICK GAMES – Anbindung an den gemeinsamen Kern (wie codeknacker/kern/spiel.js)
   Games nutzt denselben Spielstand (ZZ.KEY), dieselben Kinderprofile und dasselbe Elternkonto
   wie Zahlenzauber und Codeknacker. Eigene Daten des Kindes liegen im Profil unter p.dk.

   ZZ.spiel (G) ist der Vertrag mit den Kern-Dateien (sicherung.js, konto.js). Sie erwarten:
     zustand { D, P, kampf }, esc, overlay, schliesseOverlay, sprechToast, speichern, migriere,
     karte (= Spielauswahl), profilWahl, eltern, spielzeiten
   Bildschirme mit festen Kennungen: s-profile, s-karte, s-eltern (Konto-Abgleich).
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK;
  const Z = { D: ZZ.laden(), P: null, kampf: null };
  const G = ZZ.spiel = { zustand: Z, get profil() { return Z.P; } };

  ZZ.schema.feld('dk', { typ: 'objekt', ergaenzen: true, standard: () => ({ spiele: {}, faehigkeiten: {}, farbe: 'cyan' }),
    text: 'Denkkick Games: Altersgruppe (gruppe), Stufen je Spiel, Denkprofil (kern/denkprofil.js), Farbe' });

  const FARBEN = { cyan: '#36e2ff', pink: '#ff4fd8', gruen: '#3dffa2', gelb: '#ffd23f', lila: '#9d7bff' };
  const KLASSEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  /* ---------- Oberfläche (klein, ohne Abhängigkeiten) ---------- */
  const $ = s => document.querySelector(s);
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function zeige(id) { document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; }); window.scrollTo(0, 0); }
  function overlay(html, cls) {
    schliesseOverlay();
    const o = el('div', 'overlay ' + (cls || '')), k = el('div', 'overlay-karte panel', html);
    o.appendChild(k);
    o.addEventListener('click', e => { if (e.target === o && !o.classList.contains('fest')) schliesseOverlay(); });
    document.body.appendChild(o);
    return k;
  }
  function schliesseOverlay() { document.querySelectorAll('.overlay').forEach(o => o.remove()); }
  function sprechToast(t) { const x = el('div', 'toast', esc(t)); document.body.appendChild(x); setTimeout(() => x.remove(), 2200); }

  /* Spieler-Emblem: Kreis mit Initiale in der Lieblingsfarbe */
  function emblem(p, gross) {
    const f = FARBEN[(p.dk && p.dk.farbe) || 'cyan'] || FARBEN.cyan, b = gross ? 64 : 44;
    return '<svg class="emblem" viewBox="0 0 40 40" width="' + b + '" height="' + b + '" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="' + f + '" stroke-width="2.5"/>' +
      '<circle cx="20" cy="20" r="12" fill="' + f + '" opacity=".15"/><text x="20" y="26" text-anchor="middle" fill="' + f + '" font-size="16" font-weight="800" font-family="system-ui,sans-serif">' +
      esc((p.name || '?').charAt(0).toUpperCase()) + '</text></svg>';
  }

  function neuesProfil(name, klasse, farbe) {
    const p = ZZ.schema.aktualisieren({ id: 'p' + Date.now().toString(36), name, klasse, avatar: {} });
    p.dk.farbe = farbe; return p;
  }

  /* ---------- Speichern (sicherung.js und konto.js hängen sich hier ein) ---------- */
  let gewarnt = false;
  G.speichern = function () {
    const ok = ZZ.speichern();
    if (!ok && !gewarnt) { gewarnt = true; sprechToast('Achtung: Der Spielstand konnte nicht gespeichert werden.'); }
    return ok;
  };

  /* Rahmen der Spiele an das Profil des gewählten Kindes binden */
  DK.anbinden({
    holen: () => Z.P ? Z.P.dk : {},
    sichern: () => { if (Z.P) G.speichern(); },
    klasse: () => Z.P ? Z.P.klasse : 3
  });

  /* Plus-Regeln (Spielzeiten) folgen; der Kern fragt sie über diese Schnittstelle ab */
  const spielzeiten = { regelFuer: () => null, holen: () => {} };

  Object.assign(G, {
    FARBEN, KLASSEN, $, el, esc, zeige, overlay, schliesseOverlay, sprechToast, emblem, neuesProfil,
    migriere: p => ZZ.schema.aktualisieren(p), spielzeiten
  });
})();
