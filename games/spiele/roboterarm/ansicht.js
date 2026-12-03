/* =====================================================================
   ROBOTERARM 3D – Oberfläche: Szene in 3D (eigene WebGL-Grundlage kern/drei.js), Bauplan-Fenster mit
   gleicher Kamera, Schritte als Animation. Ohne WebGL: einfache Ersatzansicht, Spiel bleibt spielbar.
   Programm, Tipp, Ablauf, Auswertung: kern/steuerpult.js · Logik: logik.js · Modelle: modelle.js
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK, A = DK.roboterarm, R = DK.roboterarmModelle;
  const ID = 'roboterarm';
  const PFEIL = ['↑', '→', '↓', '←'];   // Richtung eines Teils aus Sicht des Roboters (Ersatzansicht)

  const KARTENBILD = '<svg viewBox="0 0 240 120" width="100%" height="100%" aria-hidden="true">' +
    '<ellipse cx="120" cy="98" rx="104" ry="18" fill="#141c40" stroke="#36e2ff" stroke-opacity=".5" stroke-width="2"/>' +
    '<ellipse cx="60" cy="96" rx="16" ry="5" fill="#2b3563"/><ellipse cx="120" cy="104" rx="16" ry="5" fill="#2b3563"/><ellipse cx="182" cy="96" rx="16" ry="5" fill="#2b3563"/>' +
    '<rect x="170" y="80" width="24" height="16" rx="3" fill="#ff9f1c"/><circle cx="194" cy="88" r="5" fill="#0b1022"/><circle cx="194" cy="88" r="2.5" fill="#36e2ff"/>' +
    '<rect x="108" y="88" width="24" height="16" rx="3" fill="#3dffa2"/>' +
    '<ellipse cx="120" cy="70" rx="14" ry="5" fill="#1d2a55"/><rect x="108" y="52" width="24" height="18" rx="4" fill="#24346e"/>' +
    '<line x1="120" y1="54" x2="84" y2="20" stroke="#2b6fff" stroke-width="10" stroke-linecap="round"/><line x1="84" y1="20" x2="60" y2="52" stroke="#2fc6ff" stroke-width="8" stroke-linecap="round"/>' +
    '<circle cx="120" cy="54" r="7" fill="#1d2a55" stroke="#36e2ff" stroke-width="2"/><circle cx="84" cy="20" r="6" fill="#1d2a55" stroke="#36e2ff" stroke-width="2"/>' +
    '<rect x="48" y="52" width="24" height="5" rx="2" fill="#93a0c8"/><rect x="48" y="56" width="3" height="14" fill="#c9d4ff"/><rect x="69" y="56" width="3" height="14" fill="#c9d4ff"/>' +
    '<rect x="52" y="60" width="16" height="12" rx="2" fill="#ffd23f"/>' +
    '<text x="214" y="24" text-anchor="end" font-size="16" font-weight="900" font-family="system-ui,sans-serif" fill="#36e2ff">3D</text></svg>';

  const gerichtetDa = a => a.start.s.some(t => t.some(A.gerichtet));

  /* Szene für das Steuerpult */
  function szene(el) {
    let aufgabe, pult, haupt = null, plan = null, ersatz = false;
    let arm = {}, zeige = { s: [], h: null, rot: -1, led: null }, schritte = [], aktiv = null, bild = 0;
    const $ = id => el.querySelector('#' + id);
    const oben = () => aufgabe.h * R.PH + R.HALTEN + .55;
    const nachGroesse = () => { if (haupt) haupt.anfordern(); if (plan) plan.anfordern(); };

    /* ---------- Zeichnen ---------- */
    function plattenFarben() {
      return zeige.s.map((t, i) => i === zeige.rot ? ['#ff5470', .5] : t.join('') === aufgabe.ziel[i].join('') && t.length ? ['#3dffa2', .3] : null);
    }
    function neu() {
      const richtig = zeige.s.filter((t, i) => t.join('') === aufgabe.ziel[i].join('')).length;
      pult.zaehler('✓ ' + richtig + ' / ' + zeige.s.length + ' Plätze');
      if (haupt) haupt.anfordern();
      if (ersatz) zeigeErsatz();
    }
    const teilText = t => R.TEILE[t[0]].name + (A.gerichtet(t) ? ' ' + PFEIL[Number(t[1])] : '');
    function reihe(s, mitArm) {
      return '<div class="reihe">' + s.map((t, i) => '<div class="platz' + (mitArm && i === A.platz(aufgabe, mitArm) ? ' hier' : '') + '">' +
        '<small>' + (Math.floor(i / aufgabe.n) ? 'fern ' : aufgabe.rg > 1 ? 'nah ' : 'Platz ') + (i % aufgabe.n + 1) + '</small><br>' + (t.length ? t.slice().reverse().map(teilText).join('<br>') : '–') + '</div>').join('') + '</div>';
    }
    function zeigeErsatz() {
      $('ra-raum').innerHTML = '<div class="raum-ersatz"><p class="leise">Dein Gerät kann kein 3D – hier die Werkstatt als Liste (oben liegt das oberste Teil).</p>' +
        '<b>Werkstatt</b>' + reihe(zeige.s, arm.stand) + (zeige.h ? '<span>Der Arm hält: <b>' + teilText(zeige.h) + '</b></span>' : '') +
        '<b>Bauplan</b>' + reihe(aufgabe.ziel) + '</div>';
    }

    /* ---------- Animation: Schlüsselbilder nacheinander ---------- */
    const WERTE = ['phi', 'rho', 'y', 'roll', 'spalt'];
    function animiere(k) { schritte.push(k); if (!bild) bild = requestAnimationFrame(takt); }
    function takt(t) {
      bild = 0;
      if (!aktiv) { aktiv = schritte.shift(); if (!aktiv) return; aktiv.t0 = t; aktiv.von = Object.assign({}, arm); }
      const k = aktiv, q = k.ms ? Math.min(1, (t - k.t0) / k.ms) : 1, e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      WERTE.forEach(n => { if (k[n] !== undefined) arm[n] = k.von[n] + (k[n] - k.von[n]) * e; });
      if (haupt) haupt.anfordern();
      if (q >= 1) { aktiv = null; if (k.dann) k.dann(); }
      if (aktiv || schritte.length) bild = requestAnimationFrame(takt);
    }
    function sofort() {
      cancelAnimationFrame(bild); bild = 0;
      const rest = (aktiv ? [aktiv] : []).concat(schritte); aktiv = null; schritte = [];
      rest.forEach(k => { WERTE.forEach(n => { if (k[n] !== undefined) arm[n] = k[n]; }); if (k.dann) k.dann(); });
      if (haupt) haupt.sofort();
    }
    function rums(platz) {
      const w = $('ra-werkstatt'); w.classList.remove('rums'); void w.offsetWidth; w.classList.add('rums');
      zeige.led = '#ff5470';
      if (platz !== undefined) zeige.rot = platz;
      neu();
    }
    /* nächster gleichwertiger Drehwert (Handgelenk dreht nie unnötig weit) */
    const naechste = (von, o) => von + ((((o - von) % 4) + 6) % 4 - 2);

    return {
      html(a) {
        aufgabe = a;
        return '<div class="werkstatt" id="ra-werkstatt"><div class="raum" id="ra-raum"><canvas id="ra-haupt"></canvas>' +
          '<div class="raum-plan"><b>Bauplan</b><canvas id="ra-plan"></canvas></div>' +
          '<span class="raum-hilfe">Ziehen: Kamera drehen · Mausrad / zwei Finger: zoomen</span></div></div>';
      },
      bereit(a, p) {
        aufgabe = a; pult = p;
        haupt = DK.drei.erstelle($('ra-haupt'));
        plan = haupt && DK.drei.erstelle($('ra-plan'));
        ersatz = !haupt || !plan;
        if (ersatz) { if (haupt) haupt.entsorge(); haupt = plan = null; return; }
        const kamera = (abstand, ziel) => ({ dreh: Math.PI - .38, neig: .78, abstand, ziel });   // schräg hinter dem Roboter
        haupt.kamera = kamera(14, [0, 1.6, 2.4]); plan.kamera = kamera(10, [0, .3, 2.8]);   // Bauplan: nah an den Plätzen
        DK.drei.steuerung($('ra-raum'), [haupt, plan], nachGroesse);
        window.addEventListener('resize', nachGroesse);
        haupt.zeichne(z => {
          R.tisch(z, aufgabe, zeige.s, plattenFarben());
          R.roboter(z, { phi: arm.phi, rho: arm.rho, y: arm.y, roll: arm.roll, spalt: arm.spalt, led: zeige.led, teil: zeige.h });
        });
        plan.zeichne(z => {
          R.tisch(z, aufgabe, aufgabe.ziel);
          R.sockel(z);
        });
      },
      zuruecksetzen(a) {
        aufgabe = a;
        cancelAnimationFrame(bild); bild = 0; schritte = []; aktiv = null;
        const st = a.start;
        arm = { phi: R.winkel(a, st.w), rho: R.radius(a, st.r), y: oben(), roll: 0, spalt: R.OFFEN, stand: st };
        zeige = { s: st.s, h: null, rot: -1, led: null };
        neu();
      },
      sofort,
      ende() {
        cancelAnimationFrame(bild); bild = 0; schritte = []; aktiv = null;
        window.removeEventListener('resize', nachGroesse);
        if (haupt) haupt.entsorge();
        if (plan) plan.entsorge();
        haupt = plan = null;
      },
      /* Animation eines Schritts; liefert die Dauer in ms */
      schritt(s, TAKT) {
        const v = s.vorher, runter = TAKT * .42;
        const fertig = () => { arm.stand = s.z || v; if (ersatz) zeigeErsatz(); };
        if (s.c === 'l' || s.c === 'r') {
          if (s.fehler) {
            const phi = R.winkel(aufgabe, v.w), r = (s.c === 'l' ? 1 : -1) * .2;
            animiere({ phi: phi + r, ms: TAKT * .4 }); animiere({ phi, ms: TAKT * .4, dann: () => rums() }); return TAKT;
          }
          animiere({ phi: R.winkel(aufgabe, s.z.w), ms: TAKT * .9, dann: fertig }); return TAKT;
        }
        if (s.c === 'a' || s.c === 'e') {
          if (s.fehler) {
            const rho = R.radius(aufgabe, v.r), r = s.c === 'a' ? .45 : -.45;
            animiere({ rho: rho + r, ms: TAKT * .4 }); animiere({ rho, ms: TAKT * .4, dann: () => rums() }); return TAKT;
          }
          animiere({ rho: R.radius(aufgabe, s.z.r), ms: TAKT * .9, dann: fertig }); return TAKT;
        }
        if (s.c === 'd') {
          animiere({ roll: arm.roll + 1, ms: TAKT * .8, dann: () => { zeige.h = s.z.h; fertig(); neu(); } });
          return TAKT;
        }
        const i = A.platz(aufgabe, v), n = v.s[i].length;
        if (s.art === 'greif') {
          const t = v.s[i][n - 1];
          animiere({ y: (n - 1) * R.PH + .05 + R.HALTEN, roll: A.gerichtet(t) ? naechste(arm.roll, Number(t[1])) : arm.roll, ms: runter });
          animiere({ spalt: R.HAELT, ms: 110, dann: () => { zeige.s = s.z.s; zeige.h = s.z.h; fertig(); neu(); } });
          animiere({ y: oben(), ms: runter });
        } else if (s.art === 'ab') {
          animiere({ y: n * R.PH + .05 + R.HALTEN, ms: runter });
          animiere({ spalt: R.OFFEN, ms: 110, dann: () => { zeige.s = s.z.s; zeige.h = null; fertig(); neu(); } });
          animiere({ y: oben(), ms: runter });
        } else if (s.fehler === 'leer') {
          animiere({ y: .05 + R.HALTEN - .2, ms: runter });
          animiere({ spalt: R.ZU, ms: 130, dann: () => rums(i) });
          animiere({ spalt: R.OFFEN, ms: 130 });
          animiere({ y: oben(), ms: runter });
          return TAKT * .84 + 260;
        } else {   // voll: das gehaltene Teil stößt oben auf den Turm
          animiere({ y: (n + .1) * R.PH + .05 + R.HALTEN, ms: runter, dann: () => rums(i) });
          animiere({ y: oben(), ms: runter });
        }
        return TAKT * .84 + 110;
      }
    };
  }

  const BEFEHLE = { l: { c: 'l', name: 'Links', zeichen: '◀' }, r: { c: 'r', name: 'Rechts', zeichen: '▶' }, a: { c: 'a', name: 'Aus', zeichen: '↑' },
    e: { c: 'e', name: 'Ein', zeichen: '↓' }, d: { c: 'd', name: 'Drehen', zeichen: '↻' }, g: { c: 'g', name: 'Greifer', zeichen: '✊' } };

  /* modus: 'frei' (adaptive Stufe), 'tages' (Rätsel des Tages), 'training' (opt.fokus = Fähigkeit) */
  function starte(el, modus, zurueck, opt) {
    DK.steuerpult(el, modus, zurueck, opt, {
      id: ID, titel: 'Roboterarm 3D', logik: A, szene: szene(el),
      auftrag: 'Programmiere den Industrieroboter: Alles soll genau wie im Bauplan liegen – auch die Richtung von Kamera und Laser.',
      hinweis: 'Links/Rechts drehen den Roboter (du stehst hinter ihm). Aus/Ein fahren den Arm zum fernen oder nahen Ring. Drehen dreht das Handgelenk mit dem Teil um 90°.',
      befehle: a => ['l', 'r'].concat(a.rg > 1 ? ['a', 'e'] : [], gerichtetDa(a) ? ['d'] : [], ['g']).map(c => BEFEHLE[c]),
      einzeln: { g: 'Den Greifer kann man nicht wiederholen – zweimal greifen heißt: packen und gleich wieder loslassen.' },
      fehler: {
        anschlag: '💥 Rums! Der Roboter ist am Anschlag – weiter drehen geht nicht.',
        reichweite: a => '📏 So weit geht der Arm nicht – es gibt ' + (a.rg > 1 ? 'nur den nahen und den fernen Ring.' : 'nur einen Ring.'),
        leer: '✊ Der Greifer hat ins Leere gegriffen – auf diesem Platz liegt nichts.',
        voll: a => '📦 Der Turm ist schon ' + a.h + ' Teile hoch – höher geht es nicht.'
      },
      erfolg: {
        titel: 'Bauplan erfüllt!',
        umweg: 'Knifflig: Hier musste ein Teil erst zwischengeparkt werden – so arbeiten echte Fabrikroboter.',
        drehen: 'Räumlich gedacht: Du hast Teile im Greifer in die richtige Richtung gedreht.',
        sterne: 'Für 3 Sterne: Überlege zuerst, welches Teil wohin muss und in welche Richtung es zeigen soll.'
      }
    });
  }

  DK.spiel({ id: ID, titel: 'Roboterarm 3D', etikett: 'Technik · 3D', bild: KARTENBILD, faehigkeiten: A.FOKUS,
    text: 'Ein echter Industrieroboter in 3D: Drehen, ausfahren, greifen – und Kamera und Laser in die richtige Richtung bringen.', starte });
})();
