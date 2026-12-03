/* =====================================================================
   GREIFARM-WERKSTATT – Oberfläche: Werkbank und Roboterarm zeichnen (SVG), Programm aus Blöcken
   bauen, Arm animiert ausführen (Gelenkwinkel per inverser Kinematik, Greifer bleibt senkrecht).
   Logik: logik.js (DK.greifarm) · Rahmen: kern/rahmen.js · Erfolgs-Dialog: kern/erfolg.js
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK, A = DK.greifarm;
  const ID = 'greifarm', GRUNDTAKT = 420;   // ms je Befehl; DK.tempo (z. B. 0.1 in Tests) beschleunigt
  const NAME = { l: 'Links', r: 'Rechts', g: 'Greifer' };
  const ZEICHEN = { l: '◀', r: '▶', g: '✊' };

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

  /* modus: 'frei' (adaptive Stufe), 'tages' (Rätsel des Tages), 'training' (opt.fokus = Fähigkeit) */
  function starte(el, modus, zurueck, opt) {
    const gr = DK.GRUPPEN[DK.gruppe()];
    const tages = modus === 'tages', fokus = modus === 'training' && opt && opt.fokus;
    let stufe, aufgabe, programm = [], laeuft = false, tipp = false, gewertet = false, uhr = null;
    let starts = 0, fehlStarts = 0;
    let arm = { x: 0, y: 0, spalt: OFFEN }, plan = [], aktiv = null, bild = 0;
    const stX = i => PLATZ0 + (i + .5) * PLATZBREITE / aufgabe.st;
    const oben = () => TISCH - (aufgabe.h + 2) * BH - 6;
    const $ = id => el.querySelector('#' + id);

    function neueAufgabe() {
      stufe = tages ? gr.tages : DK.stand(ID).stufe;
      const rng = DK.zufall(tages ? ID + '|' + DK.heute() + '|' + stufe : Date.now() + '|' + Math.random());
      aufgabe = A.erzeuge(stufe, rng, fokus);
      tipp = false; gewertet = false;
      vonVorn();
    }
    /* Programm leeren bzw. beim Training „Fehler finden“ das kaputte Programm laden */
    function vonVorn() {
      programm = aufgabe.kaputt ? aufgabe.kaputt.map(b => ({ c: b.c, n: b.n })) : [];
      starts = 0; fehlStarts = 0;
      aufbauen();
      if (aufgabe.kaputt) melde('🔧 Dieses Programm hat genau einen Fehler. Starte es, beobachte den Arm und repariere es.');
    }

    /* Runde beenden ohne Erfolg: zählt fürs Denkprofil (und im freien Spiel als Abbruch) */
    function abbrechen() {
      clearTimeout(uhr); sofort();
      if (starts && !gewertet) {
        DK.messen(ID, A.messung(aufgabe, { starts, fehlStarts, geschafft: false }));
        if (modus === 'frei') DK.ergebnis(ID, 'abbruch');
      }
    }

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

    function aufbauen() {
      el.innerHTML =
        '<div class="spielkopf"><button class="klein-knopf" data-a="zurueck">← Menü</button><h2>Greifarm-Werkstatt</h2>' +
        '<span class="chip">' + (tages ? 'Rätsel des Tages' : 'Stufe ' + stufe) + '</span>' + (fokus ? '<span class="chip gruen">Training: ' + DK.FAEHIGKEITEN[fokus].name + '</span>' : '') + (aufgabe.mal ? '<span class="chip cyan">Schleifen</span>' : '') + '</div>' +
        '<div class="spielflaeche"><div>' +
        '<p class="auftrag">Programmiere den Greifarm: Die Werkbank soll genau wie der Bauplan aussehen. <span class="zaehler" id="ga-zaehler"></span></p>' +
        '<div class="werkstatt" id="ga-werkstatt"><div class="bauplan"><b>Bauplan</b>' + bauplanSvg() + '</div>' +
        '<div class="szene-box">' + szeneSvg() + '</div></div></div>' +
        '<div class="panel"><div class="programm-kopf"><b>Programm</b><span class="leise" id="ga-grenze"></span></div>' +
        '<div class="programm" id="ga-programm" aria-live="polite"></div>' +
        '<div class="befehle">' + ['l', 'r', 'g'].map(c => '<button class="block ' + c + '" data-c="' + c + '">' + ZEICHEN[c] + '<small>' + NAME[c] + '</small></button>').join('') + '</div>' +
        (aufgabe.mal ? '<div class="malreihe"><span>Letzten Block</span>' + [2, 3, 4].map(n => '<button data-n="' + n + '">×' + n + '</button>').join('') + '</div>' : '') +
        '<div class="steuer"><button class="knopf" data-a="start">▶ Start</button><button class="knopf zweit" data-a="weg">⌫</button>' +
        '<button class="knopf zweit" data-a="tipp">💡 Tipp</button><button class="knopf zweit" data-a="neu">' + (tages ? 'Neu starten' : 'Neue Aufgabe') + '</button></div>' +
        '<div class="meldung" id="ga-meldung">Der Greifer packt das oberste Teil und legt es oben wieder ab. Tippe einen Block im Programm an, um ihn zu löschen.</div></div></div>';
      el.onclick = klick;
      zuruecksetzen();
      zeigeProgramm();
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
      $('ga-zaehler').textContent = '✓ ' + richtig + ' / ' + aufgabe.st + ' Plätze';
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

    function zuruecksetzen() {
      clearTimeout(uhr); laeuft = false;
      plan = []; aktiv = null; cancelAnimationFrame(bild); bild = 0;
      arm = { x: stX(aufgabe.start.p), y: oben(), spalt: OFFEN };
      for (let i = 0; i < aufgabe.st; i++) $('ga-platte' + i).setAttribute('fill', '#2b3563');
      $('ga-led').setAttribute('fill', '#3dffa2');
      hand(null);
      zeichneTuerme(aufgabe.start.s);
      zeichneArm();
    }

    function zeigeProgramm(aktivBlock, fehler) {
      $('ga-programm').innerHTML = programm.length ? programm.map((b, i) => '<button class="block ' + b.c + (i === aktivBlock ? ' aktiv' : '') + (i === fehler ? ' fehler' : '') + '" data-i="' + i + '" aria-label="' + NAME[b.c] + (b.n > 1 ? ' ' + b.n + ' mal' : '') + ' löschen">' +
        ZEICHEN[b.c] + ' ' + NAME[b.c] + (b.n > 1 ? ' <span class="mal">×' + b.n + '</span>' : '') + '</button>').join('') : '<span class="leer">Noch leer – baue dein Programm.</span>';
      $('ga-grenze').textContent = aufgabe.grenze ? 'Blöcke ' + programm.length + ' / ' + aufgabe.grenze : programm.length + ' Blöcke';
    }
    const melde = (text, art) => { const m = $('ga-meldung'); m.className = 'meldung' + (art ? ' ' + art : ''); m.innerHTML = text; };

    function klick(e) {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'zurueck') { abbrechen(); zurueck(); return; }
      if (a === 'neu') { abbrechen(); if (tages) { tipp = false; vonVorn(); } else neueAufgabe(); return; }
      if (laeuft) return;
      if (b.dataset.c) {
        if (aufgabe.grenze && programm.length >= aufgabe.grenze) { melde('Dein Speicher ist voll (' + aufgabe.grenze + ' Blöcke). Nutze ×-Blöcke, um Platz zu sparen.', 'schlecht'); return; }
        programm.push({ c: b.dataset.c, n: 1 }); zuruecksetzen(); zeigeProgramm(); melde('Weiter so – oder drücke ▶ Start.');
      } else if (b.dataset.n) {
        const letzt = programm[programm.length - 1];
        if (!letzt) { melde('Baue zuerst einen Block, dann kannst du ihn wiederholen.'); return; }
        if (letzt.c === 'g') { melde('Den Greifer kann man nicht wiederholen – zweimal greifen heißt: packen und gleich wieder loslassen.'); return; }
        letzt.n = Number(b.dataset.n); zuruecksetzen(); zeigeProgramm();
        melde('Schleife: Der letzte Block läuft jetzt ' + b.dataset.n + '-mal.');
      } else if (b.dataset.i !== undefined) {
        programm.splice(Number(b.dataset.i), 1); zuruecksetzen(); zeigeProgramm();
      } else if (a === 'weg') { programm.pop(); zuruecksetzen(); zeigeProgramm(); }
      else if (a === 'tipp') zeigeTipp();
      else if (a === 'start') ausfuehren();
    }

    /* Tipp: nächster Block ab dem Stand nach dem bisherigen Programm */
    function zeigeTipp() {
      tipp = true;
      const t = A.tipp(aufgabe, programm);
      if (t.fehlerBlock !== undefined) { melde('💡 Block ' + (t.fehlerBlock + 1) + ' geht schief. Ändere oder lösche ihn.'); zeigeProgramm(undefined, t.fehlerBlock); return; }
      if (t.fertig) { melde('💡 Dein Programm ist schon fertig – drücke ▶ Start!'); return; }
      if (t.sackgasse) { melde('💡 Lösche ein paar Blöcke am Ende und versuche es anders.'); return; }
      const b = t.block;
      melde((t.umweg ? '💡 Es ginge kürzer, aber so kommst du weiter. ' : '💡 ') + 'Als nächsten Block probiere: <b>' + ZEICHEN[b.c] + ' ' + NAME[b.c] + (b.n > 1 ? ' ×' + b.n : '') + '</b>');
    }

    /* Animation eines Schritts; liefert die Dauer in ms */
    function zeigeSchritt(s) {
      const TAKT = GRUNDTAKT * (DK.tempo || 1), v = s.vorher, x0 = stX(v.p), runter = TAKT * .42;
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

    function ausfuehren() {
      if (!programm.length) { melde('Dein Programm ist noch leer.'); return; }
      zuruecksetzen();
      starts++; laeuft = true;
      const lauf = A.fuehreAus(aufgabe, programm);
      let i = 0;
      melde('Greifarm arbeitet …');
      const weiter = () => {
        sofort();
        const s = lauf.schritte[i];
        if (!s) { laeuft = false; ende(lauf); return; }
        zeigeProgramm(s.block, s.fehler ? s.block : undefined);
        const dauer = zeigeSchritt(s);
        i++;
        if (s.fehler) { uhr = setTimeout(() => { sofort(); laeuft = false; ende(lauf); }, dauer + 80); return; }
        uhr = setTimeout(weiter, dauer + 60);
      };
      uhr = setTimeout(weiter, 120);
    }

    function ende(lauf) {
      if (lauf.ergebnis !== 'geschafft') fehlStarts++;
      if (lauf.ergebnis === 'fehler') {
        const text = {
          rand: '💥 Rums! Der Arm ist ans Ende der Schiene gestoßen.',
          leer: '✊ Der Greifer hat ins Leere gegriffen – auf diesem Platz liegt nichts.',
          voll: '📦 Der Turm ist schon ' + aufgabe.h + ' Teile hoch – höher geht es nicht.'
        }[lauf.fehler];
        melde(text + ' Der rote Block ist schuld – ändere dein Programm.', 'schlecht');
        return;
      }
      if (lauf.ergebnis === 'unfertig') {
        melde('Programm zu Ende, aber ' + (lauf.rest ? lauf.rest + (lauf.rest > 1 ? ' Plätze sehen' : ' Platz sieht') + ' noch anders aus als im Bauplan.' : 'der Arm hält noch ein Teil – leg es ab.') + ' Ergänze weitere Blöcke.', 'schlecht');
        return;
      }
      const st = A.sterne(aufgabe, lauf.bewegungen);
      let wechsel = 0;
      if (!gewertet) {
        DK.messen(ID, A.messung(aufgabe, { starts, fehlStarts, bewegungen: lauf.bewegungen, bloecke: programm.length, geschafft: true }));
        if (tages) DK.tagesMerken(ID); else if (modus === 'frei') wechsel = DK.ergebnis(ID, !tipp && st >= 2 ? 'gut' : 'geloest');
      }
      gewertet = true;
      setTimeout(() => zeigeErfolg(st, lauf, wechsel), 250);
    }

    function zeigeErfolg(st, lauf, wechsel) {
      const schleife = programm.filter(b => b.n > 1);
      const zeilen = ['Dein Arm hat <b>' + lauf.bewegungen + '</b> Befehle gebraucht, der kürzeste Weg hat <b>' + aufgabe.optimal + '</b>.',
        'Dein Programm: <b>' + programm.length + '</b> Blöcke' + (aufgabe.mal ? ' – die beste Lösung hat ' + aufgabe.loesung.length + '.' : '.')];
      if (aufgabe.umweg) zeilen.push('Knifflig: Hier musste ein Teil erst zwischengeparkt werden – so arbeiten echte Fabrikroboter.');
      if (schleife.length) zeilen.push('Stark: „' + NAME[schleife[0].c] + ' ×' + schleife[0].n + '“ spart ' + (schleife[0].n - 1) + ' Blöcke.');
      else if (aufgabe.mal) zeilen.push('Profi-Tipp: Fährt der Arm mehrmals in dieselbe Richtung, fasse das mit ×2, ×3 oder ×4 zusammen.');
      if (st < 3) zeilen.push('Für 3 Sterne: Überlege zuerst, welches Teil wohin muss und was im Weg liegt – dann fährt der Arm weniger.');
      if (fokus) zeilen.push(DK.trainingZeile(ID, fokus));
      if (aufgabe.kaputt) zeilen.push('🔧 Fehler gefunden und repariert – genau das machen Roboter-Techniker jeden Tag.');
      if (wechsel > 0) zeilen.push('🚀 Stufe aufgestiegen! Jetzt Stufe ' + DK.stand(ID).stufe + '.');
      DK.erfolg({ titel: 'Bauplan erfüllt!', sterne: st, zeilen, weiterText: 'Nächste Aufgabe', weiter: tages ? null : neueAufgabe, nochmal: vonVorn, menue: zurueck });
    }

    neueAufgabe();
  }

  DK.spiel({ id: ID, titel: 'Greifarm-Werkstatt', etikett: 'Technik · Roboterarm', bild: KARTENBILD, faehigkeiten: A.FOKUS,
    text: 'Steuere einen echten Roboterarm: Greife Zahnräder, Akkus und Chips und baue sie genau nach Bauplan auf. Was liegt im Weg?', starte });
})();
