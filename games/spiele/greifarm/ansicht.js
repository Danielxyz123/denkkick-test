/* =====================================================================
   GREIFARM-WERKSTATT – Oberfläche: Werkbank und Roboterarm zeichnen (SVG) und Schritte animieren
   (Gelenkwinkel per inverser Kinematik, Greifer bleibt senkrecht).
   Programm, Tipp, Ablauf, Auswertung: kern/steuerpult.js · Logik: logik.js (DK.greifarm)
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK, A = DK.greifarm;
  const ID = 'greifarm';

  /* ---------- Bauteile ---------- */
  const DUNKEL = 'rgba(0,0,0,.55)';
  const TEIL = {
    a: { name: 'Zahnrad', farbe: '#ffd23f', bild: '<circle cx="23" cy="14" r="8" fill="none" stroke="' + DUNKEL + '" stroke-width="4" stroke-dasharray="3 2.2"/><circle cx="23" cy="14" r="2.6" fill="' + DUNKEL + '"/>' },
    b: { name: 'Akku', farbe: '#3dffa2', bild: '<rect x="13" y="8" width="19" height="12" rx="2" fill="none" stroke="' + DUNKEL + '" stroke-width="2.2"/><rect x="32" y="11.5" width="3" height="5" fill="' + DUNKEL + '"/><path d="M19 14h7M22.5 10.5v7" stroke="' + DUNKEL + '" stroke-width="2"/>' },
    c: { name: 'Chip', farbe: '#ff4fd8', bild: '<rect x="16" y="7" width="14" height="14" rx="2" fill="' + DUNKEL + '"/><path d="M12 10h4M12 14h4M12 18h4M30 10h4M30 14h4M30 18h4" stroke="' + DUNKEL + '" stroke-width="2"/>' },
    d: { name: 'Motor', farbe: '#36e2ff', bild: '<circle cx="23" cy="14" r="8.5" fill="' + DUNKEL + '"/><path d="M23 7.5v13M16.5 14h13" stroke="#36e2ff" stroke-width="2"/><circle cx="23" cy="14" r="2.5" fill="#36e2ff"/>' }
  };
  const BW = 46, BH = 30;
  const teil = (t, x, y) => '<g transform="translate(' + x + ' ' + y + ')"><rect width="' + BW + '" height="' + (BH - 2) + '" rx="6" fill="' + TEIL[t].farbe + '"/>' +
    '<rect x="3" y="2" width="' + (BW - 6) + '" height="5" rx="2.5" fill="#fff" opacity=".35"/>' + TEIL[t].bild + '</g>';

  /* ---------- Werkbank und Arm (Maße im SVG-Koordinatensystem 420 × 290) ---------- */
  /* Schulter, Armlängen und Lage der Plätze so gewählt, dass der Ellbogen bei jedem Ziel im Bild bleibt */
  const TISCH = 262, GRIFF = 16, S = { x: 50, y: 200 }, L1 = 190, L2 = 170, PLATZ0 = 150, PLATZBREITE = 250;
  const OFFEN = BW / 2 + 7, HAELT = BW / 2 + 1, ZU = 4;

  /* Gelenkpunkte für eine Handgelenk-Position (Ellbogen oben) */
  function gelenke(wx, wy) {
    const dx = wx - S.x, dy = wy - S.y, d = Math.min(Math.hypot(dx, dy), L1 + L2 - 1);
    const t = Math.atan2(dy, dx) - Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
    const E = { x: S.x + L1 * Math.cos(t), y: S.y + L1 * Math.sin(t) };
    const u = Math.atan2(wy - E.y, wx - E.x);
    return { E, W: { x: E.x + L2 * Math.cos(u), y: E.y + L2 * Math.sin(u) } };
  }

  const KARTENBILD = '<svg viewBox="0 0 240 120" width="100%" height="100%" aria-hidden="true">' +
    '<rect x="20" y="100" width="210" height="8" rx="3" fill="#2b3563"/><rect x="26" y="70" width="30" height="30" rx="6" fill="#1d2a55" stroke="#36e2ff" stroke-width="2"/>' +
    '<line x1="41" y1="72" x2="100" y2="22" stroke="#2b6fff" stroke-width="11" stroke-linecap="round"/><line x1="100" y1="22" x2="150" y2="42" stroke="#2b6fff" stroke-width="8" stroke-linecap="round"/>' +
    '<circle cx="41" cy="72" r="7" fill="#1d2a55" stroke="#36e2ff" stroke-width="2"/><circle cx="100" cy="22" r="6" fill="#1d2a55" stroke="#36e2ff" stroke-width="2"/>' +
    '<rect x="140" y="40" width="20" height="6" rx="2" fill="#93a0c8"/><rect x="138" y="44" width="3" height="16" fill="#93a0c8"/><rect x="159" y="44" width="3" height="16" fill="#93a0c8"/>' +
    '<g transform="translate(140 50) scale(.43)">' + teil('c', 0, 0) + '</g>' +
    '<g transform="translate(170 86) scale(.43)">' + teil('a', 0, 0) + '</g><g transform="translate(200 86) scale(.43)">' + teil('b', 0, 0) + '</g>' +
    '<g transform="translate(200 73) scale(.43)">' + teil('d', 0, 0) + '</g></svg>';

  /* Szene für das Steuerpult: zeichnet Werkbank und Arm, animiert Schritte */
  function szene(el) {
    let aufgabe, pult, arm = { x: 0, y: 0, spalt: OFFEN }, plan = [], aktiv = null, bild = 0;
    const stX = i => PLATZ0 + (i + .5) * PLATZBREITE / aufgabe.st;
    const oben = () => TISCH - (aufgabe.h + 2) * BH - 6;
    const $ = id => el.querySelector('#' + id);

    /* Mini-Bauplan: nur der Bereich der Ablageplätze */
    function bauplanSvg() {
      const y0 = TISCH - aufgabe.h * BH - 6, hoehe = aufgabe.h * BH + 14, x0 = PLATZ0 - 6, breite = PLATZBREITE + 12;
      return '<svg viewBox="' + x0 + ' ' + y0 + ' ' + breite + ' ' + hoehe + '" style="width:' + Math.round(84 * breite / hoehe) + 'px;height:84px" aria-label="Bauplan">' +
        '<rect x="' + x0 + '" y="' + TISCH + '" width="' + breite + '" height="6" rx="3" fill="#2b3563"/>' +
        aufgabe.ziel.map((t, i) => t.map((x, j) => teil(x, stX(i) - BW / 2, TISCH - (j + 1) * BH)).join('')).join('') + '</svg>';
    }

    function szeneSvg() {
      let s = '<svg class="szene" viewBox="0 0 420 290" aria-hidden="true">' +
        '<defs><linearGradient id="ga-metall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ff0ff"/><stop offset="1" stop-color="#2b6fff"/></linearGradient></defs>' +
        '<rect x="0" y="' + TISCH + '" width="420" height="22" rx="4" fill="#1a2350"/><rect x="0" y="' + TISCH + '" width="420" height="3" fill="#36e2ff" opacity=".35"/>';
      for (let i = 0; i < aufgabe.st; i++) {
        s += '<rect x="' + (stX(i) - BW / 2 - 4) + '" y="' + (TISCH - 3) + '" width="' + (BW + 8) + '" height="5" rx="2.5" fill="#2b3563" id="ga-platte' + i + '"/>' +
          '<text x="' + stX(i) + '" y="' + (TISCH + 17) + '" text-anchor="middle" font-size="12" font-weight="800" font-family="system-ui,sans-serif" fill="#93a0c8" id="ga-ok' + i + '">' + (i + 1) + '</text>';
      }
      s += '<g id="ga-tuerme"></g>' +
        '<rect x="22" y="' + (S.y + 6) + '" width="56" height="' + (TISCH - S.y - 6) + '" rx="10" fill="#1d2a55" stroke="#36e2ff" stroke-width="2"/>' +
        '<rect x="30" y="' + (S.y + 26) + '" width="40" height="6" rx="3" fill="#ffd23f" opacity=".8"/>' +
        '<line id="ga-oa" stroke="url(#ga-metall)" stroke-width="20" stroke-linecap="round"/>' +
        '<line id="ga-ua" stroke="url(#ga-metall)" stroke-width="15" stroke-linecap="round"/>' +
        '<circle cx="' + S.x + '" cy="' + S.y + '" r="15" fill="#1d2a55" stroke="#36e2ff" stroke-width="3"/><circle cx="' + S.x + '" cy="' + S.y + '" r="5" fill="#3dffa2"/>' +
        '<circle id="ga-ell" r="11" fill="#1d2a55" stroke="#36e2ff" stroke-width="3"/>' +
        '<g id="ga-hand"></g>' +
        '<rect id="ga-fl" width="5" height="' + (GRIFF + 18) + '" rx="2" fill="#c9d4ff"/><rect id="ga-fr" width="5" height="' + (GRIFF + 18) + '" rx="2" fill="#c9d4ff"/>' +
        '<rect id="ga-kopf" width="' + (2 * OFFEN + 6) + '" height="12" rx="4" fill="#93a0c8"/>' +
        '<circle id="ga-hg" r="8" fill="#1d2a55" stroke="#36e2ff" stroke-width="3"/><circle id="ga-led" r="3" fill="#3dffa2"/></svg>';
      return s;
    }

    /* ---------- Zeichnen ---------- */
    function setze(id, werte) { const e = $(id); Object.keys(werte).forEach(k => e.setAttribute(k, werte[k])); }
    function zeichneArm() {
      const g = gelenke(arm.x, arm.y), W = g.W;
      setze('ga-oa', { x1: S.x, y1: S.y, x2: g.E.x, y2: g.E.y });
      setze('ga-ua', { x1: g.E.x, y1: g.E.y, x2: W.x, y2: W.y });
      setze('ga-ell', { cx: g.E.x, cy: g.E.y });
      setze('ga-hg', { cx: W.x, cy: W.y });
      setze('ga-led', { cx: W.x, cy: W.y });
      setze('ga-kopf', { x: W.x - OFFEN - 3, y: W.y - 2 });
      setze('ga-fl', { x: W.x - arm.spalt - 5, y: W.y + 4 });
      setze('ga-fr', { x: W.x + arm.spalt, y: W.y + 4 });
      $('ga-hand').setAttribute('transform', 'translate(' + (W.x - BW / 2) + ' ' + (W.y + GRIFF) + ')');
    }
    function zeichneTuerme(s) {
      $('ga-tuerme').innerHTML = s.map((t, i) => t.map((x, j) => teil(x, stX(i) - BW / 2, TISCH - (j + 1) * BH)).join('')).join('');
      let richtig = 0;
      s.forEach((t, i) => {
        const ok = t.join('') === aufgabe.ziel[i].join(''), m = $('ga-ok' + i);
        if (ok) richtig++;
        m.textContent = ok ? '✓' : String(i + 1);
        m.setAttribute('fill', ok ? '#3dffa2' : '#93a0c8');
      });
      pult.zaehler('✓ ' + richtig + ' / ' + aufgabe.st + ' Plätze');
    }
    const hand = t => { $('ga-hand').innerHTML = t ? teil(t, 0, 0) : ''; };

    /* ---------- Animation: Schlüsselbilder nacheinander (requestAnimationFrame) ---------- */
    function animiere(k) { plan.push(k); if (!bild) bild = requestAnimationFrame(takt); }
    function takt(t) {
      bild = 0;
      if (!aktiv) { aktiv = plan.shift(); if (!aktiv) return; aktiv.t0 = t; aktiv.von = { x: arm.x, y: arm.y, spalt: arm.spalt }; }
      const k = aktiv, q = k.ms ? Math.min(1, (t - k.t0) / k.ms) : 1, e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      ['x', 'y', 'spalt'].forEach(n => { if (k[n] !== undefined) arm[n] = k.von[n] + (k[n] - k.von[n]) * e; });
      zeichneArm();
      if (q >= 1) { aktiv = null; if (k.dann) k.dann(); }
      if (aktiv || plan.length) bild = requestAnimationFrame(takt);
    }
    /* Alles Ausstehende sofort abschließen (vor jedem Schritt, beim Abbrechen; auch wenn kein Bild kam) */
    function sofort() {
      cancelAnimationFrame(bild); bild = 0;
      const rest = (aktiv ? [aktiv] : []).concat(plan); aktiv = null; plan = [];
      rest.forEach(k => { ['x', 'y', 'spalt'].forEach(n => { if (k[n] !== undefined) arm[n] = k[n]; }); if (k.dann) k.dann(); });
      if ($('ga-oa')) zeichneArm();
    }
    function rums(platz) {
      const w = $('ga-werkstatt'); w.classList.remove('rums'); void w.offsetWidth; w.classList.add('rums');
      $('ga-led').setAttribute('fill', '#ff5470');
      if (platz !== undefined && $('ga-platte' + platz)) $('ga-platte' + platz).setAttribute('fill', '#ff5470');
    }

    return {
      html(a) {
        aufgabe = a;
        return '<div class="werkstatt" id="ga-werkstatt"><div class="bauplan"><b>Bauplan</b>' + bauplanSvg() + '</div>' +
          '<div class="szene-box">' + szeneSvg() + '</div></div>';
      },
      bereit(a, p) { aufgabe = a; pult = p; },
      zuruecksetzen() {
        plan = []; aktiv = null; cancelAnimationFrame(bild); bild = 0;
        arm = { x: stX(aufgabe.start.p), y: oben(), spalt: OFFEN };
        for (let i = 0; i < aufgabe.st; i++) $('ga-platte' + i).setAttribute('fill', '#2b3563');
        $('ga-led').setAttribute('fill', '#3dffa2');
        hand(null);
        zeichneTuerme(aufgabe.start.s);
        zeichneArm();
      },
      sofort,
      ende() { cancelAnimationFrame(bild); bild = 0; plan = []; aktiv = null; },
      /* Animation eines Schritts; liefert die Dauer in ms */
      schritt(s, TAKT) {
        const v = s.vorher, x0 = stX(v.p), runter = TAKT * .42;
        if (s.c !== 'g') {
          if (s.fehler) { const r = s.c === 'l' ? -1 : 1; animiere({ x: x0 + r * 24, ms: TAKT * .4 }); animiere({ x: x0, ms: TAKT * .4, dann: () => rums() }); return TAKT; }
          animiere({ x: stX(s.z.p), ms: TAKT * .9 }); return TAKT;
        }
        const n = v.s[v.p].length;
        if (s.art === 'greif') {
          animiere({ y: TISCH - n * BH - GRIFF, ms: runter });
          animiere({ spalt: HAELT, ms: 110, dann: () => { zeichneTuerme(s.z.s); hand(s.z.h); } });
          animiere({ y: oben(), ms: runter });
        } else if (s.art === 'ab') {
          animiere({ y: TISCH - (n + 1) * BH - GRIFF, ms: runter });
          animiere({ spalt: OFFEN, ms: 110, dann: () => { hand(null); zeichneTuerme(s.z.s); } });
          animiere({ y: oben(), ms: runter });
        } else if (s.fehler === 'leer') {
          animiere({ y: TISCH - GRIFF - 6, ms: runter });
          animiere({ spalt: ZU, ms: 130, dann: () => rums(v.p) });
          animiere({ spalt: OFFEN, ms: 130 });
          animiere({ y: oben(), ms: runter });
          return TAKT * .84 + 260;
        } else {   // voll: das gehaltene Teil stößt oben auf den Turm
          animiere({ y: TISCH - (n + 1) * BH - GRIFF - 6, ms: runter, dann: () => rums(v.p) });
          animiere({ y: oben(), ms: runter });
        }
        return TAKT * .84 + 110;
      }
    };
  }

  /* modus: 'frei' (adaptive Stufe), 'tages' (Rätsel des Tages), 'training' (opt.fokus = Fähigkeit) */
  function starte(el, modus, zurueck, opt) {
    DK.steuerpult(el, modus, zurueck, opt, {
      id: ID, titel: 'Greifarm-Werkstatt', logik: A, szene: szene(el),
      auftrag: 'Programmiere den Greifarm: Die Werkbank soll genau wie der Bauplan aussehen.',
      hinweis: 'Der Greifer packt das oberste Teil und legt es oben wieder ab.',
      befehle: [{ c: 'l', name: 'Links', zeichen: '◀' }, { c: 'r', name: 'Rechts', zeichen: '▶' }, { c: 'g', name: 'Greifer', zeichen: '✊' }],
      einzeln: { g: 'Den Greifer kann man nicht wiederholen – zweimal greifen heißt: packen und gleich wieder loslassen.' },
      fehler: {
        rand: '💥 Rums! Der Arm ist ans Ende der Schiene gestoßen.',
        leer: '✊ Der Greifer hat ins Leere gegriffen – auf diesem Platz liegt nichts.',
        voll: a => '📦 Der Turm ist schon ' + a.h + ' Teile hoch – höher geht es nicht.'
      },
      erfolg: {
        titel: 'Bauplan erfüllt!',
        umweg: 'Knifflig: Hier musste ein Teil erst zwischengeparkt werden – so arbeiten echte Fabrikroboter.',
        sterne: 'Für 3 Sterne: Überlege zuerst, welches Teil wohin muss und was im Weg liegt – dann fährt der Arm weniger.'
      }
    });
  }

  DK.spiel({ id: ID, titel: 'Greifarm-Werkstatt', etikett: 'Technik · Roboterarm', bild: KARTENBILD, faehigkeiten: A.FOKUS,
    text: 'Steuere einen echten Roboterarm: Greife Zahnräder, Akkus und Chips und baue sie genau nach Bauplan auf. Was liegt im Weg?', starte });
})();
