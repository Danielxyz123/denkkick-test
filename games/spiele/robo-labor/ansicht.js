/* =====================================================================
   ROBO-LABOR – Oberfläche: Labor zeichnen, Programm aus Blöcken bauen, Roboter animiert ausführen
   Logik: logik.js (DK.robo) · Rahmen: kern/rahmen.js
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK, R = DK.robo;
  const ID = 'robo-labor', TAKT = 380;
  const NAME = { v: 'Vor', l: 'Links', r: 'Rechts' };
  const ZEICHEN = { v: '▲', l: '↺', r: '↻' };

  const ROBOTER = '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<rect x="14" y="30" width="12" height="52" rx="5" fill="#1d2a55" stroke="#36e2ff" stroke-width="2"/>' +
    '<rect x="74" y="30" width="12" height="52" rx="5" fill="#1d2a55" stroke="#36e2ff" stroke-width="2"/>' +
    '<rect x="24" y="26" width="52" height="58" rx="14" fill="#2b6fff"/><rect x="24" y="26" width="52" height="58" rx="14" fill="url(#rg)"/>' +
    '<defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ff0ff"/><stop offset="1" stop-color="#2b6fff" stop-opacity="0"/></linearGradient></defs>' +
    '<rect x="31" y="34" width="38" height="16" rx="8" fill="#061033"/><circle cx="42" cy="42" r="4.5" fill="#3dffa2"/><circle cx="58" cy="42" r="4.5" fill="#3dffa2"/>' +
    '<rect x="38" y="60" width="24" height="14" rx="4" fill="#061033" opacity=".55"/><circle cx="50" cy="67" r="3" fill="#ff4fd8"/>' +
    '<path d="M50 4 L62 20 L38 20 Z" fill="#ffd23f"/></svg>';
  const KRISTALL = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 14 L74 40 L50 88 L26 40 Z" fill="#3dffa2"/>' +
    '<path d="M50 14 L60 40 L50 88 L40 40 Z" fill="#b8ffe0" opacity=".55"/><path d="M26 40 L74 40" stroke="#0a3b2a" stroke-width="2" opacity=".4"/></svg>';
  const KARTENBILD = '<svg viewBox="0 0 240 120" width="100%" height="100%" aria-hidden="true">' +
    [0, 1, 2, 3, 4, 5].map(i => [0, 1, 2].map(j => '<rect x="' + (42 + i * 26) + '" y="' + (22 + j * 26) + '" width="22" height="22" rx="5" fill="' + (i === 3 && j === 1 ? '#2b3563' : '#132050') + '"/>').join('')).join('') +
    '<g transform="translate(66 46) scale(.22)">' + ROBOTER.replace(/<\/?svg[^>]*>/g, '') + '</g>' +
    '<g transform="translate(170 72) scale(.22)">' + KRISTALL.replace(/<\/?svg[^>]*>/g, '') + '</g>' +
    '<g transform="translate(170 20) scale(.22)">' + KRISTALL.replace(/<\/?svg[^>]*>/g, '') + '</g></svg>';

  /* modus: 'frei' (adaptive Stufe), 'tages' (Rätsel des Tages), 'training' (opt.fokus = Fähigkeit) */
  function starte(el, modus, zurueck, opt) {
    const gr = DK.GRUPPEN[DK.gruppe()];
    const tages = modus === 'tages', fokus = modus === 'training' && opt && opt.fokus;
    let stufe, labor, programm = [], laeuft = false, tipp = false, gewertet = false, drehung = 0, uhr = null;
    let starts = 0, fehlStarts = 0;

    function neuesLabor() {
      stufe = tages ? gr.tages : DK.stand(ID).stufe;
      const rng = DK.zufall(tages ? ID + '|' + DK.heute() + '|' + stufe : Date.now() + '|' + Math.random());
      labor = R.erzeuge(stufe, rng, fokus);
      tipp = false; gewertet = false;
      vonVorn();
    }
    /* Programm leeren bzw. beim Training „Fehler finden“ das kaputte Programm laden */
    function vonVorn() {
      programm = labor.kaputt ? labor.kaputt.map(b => ({ c: b.c, n: b.n })) : [];
      starts = 0; fehlStarts = 0;
      aufbauen();
      if (labor.kaputt) melde('🔧 Dieses Programm hat genau einen Fehler. Starte es, beobachte den Roboter und repariere es.');
    }

    /* Runde beenden ohne Erfolg: zählt fürs Denkprofil (und im freien Spiel als Abbruch) */
    function abbrechen() {
      clearTimeout(uhr);
      if (starts && !gewertet) {
        DK.messen(ID, R.messung(labor, { starts, fehlStarts, geschafft: false }));
        if (modus === 'frei') DK.ergebnis(ID, 'abbruch');
      }
    }

    function aufbauen() {
      const g = labor.g;
      el.innerHTML =
        '<div class="spielkopf"><button class="klein-knopf" data-a="zurueck">← Menü</button><h2>Robo-Labor</h2>' +
        '<span class="chip">' + (tages ? 'Rätsel des Tages' : 'Stufe ' + stufe) + '</span>' + (fokus ? '<span class="chip gruen">Training: ' + DK.FAEHIGKEITEN[fokus].name + '</span>' : '') + (labor.mal ? '<span class="chip cyan">Schleifen</span>' : '') + '</div>' +
        '<div class="spielflaeche"><div>' +
        '<p class="auftrag">Programmiere den Roboter: Er soll alle Energiekristalle einsammeln. <span class="zaehler" id="rl-zaehler"></span></p>' +
        '<div class="labor" id="rl-labor"><div class="raster" id="rl-raster" style="grid-template-columns:repeat(' + g + ',1fr);grid-template-rows:repeat(' + g + ',1fr)"></div>' +
        '<div class="ebene" id="rl-ebene"></div></div></div>' +
        '<div class="panel"><div class="programm-kopf"><b>Programm</b><span class="leise" id="rl-grenze"></span></div>' +
        '<div class="programm" id="rl-programm" aria-live="polite"></div>' +
        '<div class="befehle">' + ['v', 'l', 'r'].map(c => '<button class="block ' + c + '" data-c="' + c + '">' + ZEICHEN[c] + '<small>' + NAME[c] + '</small></button>').join('') + '</div>' +
        (labor.mal ? '<div class="malreihe"><span>Letzten Block</span>' + [2, 3, 4].map(n => '<button data-n="' + n + '">×' + n + '</button>').join('') + '</div>' : '') +
        '<div class="steuer"><button class="knopf" data-a="start">▶ Start</button><button class="knopf zweit" data-a="weg">⌫</button>' +
        '<button class="knopf zweit" data-a="tipp">💡 Tipp</button><button class="knopf zweit" data-a="neu">' + (tages ? 'Neu starten' : 'Neues Labor') + '</button></div>' +
        '<div class="meldung" id="rl-meldung">Tippe Befehle an. Tippe einen Block im Programm an, um ihn zu löschen.</div></div></div>';
      const raster = el.querySelector('#rl-raster');
      for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
        const k = document.createElement('div');
        k.className = 'kachel' + (labor.mauer[y * g + x] ? ' mauer' : '');
        k.id = 'rl-k' + x + '-' + y;
        raster.appendChild(k);
      }
      const ebene = el.querySelector('#rl-ebene');
      const groesse = 'width:calc((100% - ' + (g - 1) * 4 + 'px) / ' + g + ');height:calc((100% - ' + (g - 1) * 4 + 'px) / ' + g + ')';
      labor.kristalle.forEach((k, i) => {
        const d = document.createElement('div');
        d.className = 'figur kristall'; d.id = 'rl-kr' + i; d.setAttribute('style', groesse); d.innerHTML = KRISTALL;
        d.style.transform = pos(k[0], k[1]) + ' scale(.7)';
        ebene.appendChild(d);
      });
      const rob = document.createElement('div');
      rob.className = 'figur roboter'; rob.id = 'rl-rob'; rob.setAttribute('style', groesse); rob.innerHTML = ROBOTER;
      ebene.appendChild(rob);
      el.onclick = klick;
      zuruecksetzen();
      zeigeProgramm();
    }

    const pos = (x, y) => 'translate(calc(' + x + ' * (100% + 4px)), calc(' + y + ' * (100% + 4px)))';
    function roboter(x, y, r) {
      // kürzeste Drehung (sonst dreht er sich von 270° auf 0° einmal rückwärts im Kreis)
      let ziel = r * 90; while (ziel - drehung > 180) ziel -= 360; while (drehung - ziel > 180) ziel += 360; drehung = ziel;
      el.querySelector('#rl-rob').style.transform = pos(x, y) + ' rotate(' + drehung + 'deg)';
    }

    function zuruecksetzen() {
      clearTimeout(uhr); laeuft = false;
      drehung = labor.start.r * 90;
      roboter(labor.start.x, labor.start.y, labor.start.r);
      el.querySelectorAll('.kristall').forEach(k => k.classList.remove('weg'));
      el.querySelectorAll('.kachel').forEach(k => k.classList.remove('spur', 'rums'));
      el.querySelector('#rl-k' + labor.start.x + '-' + labor.start.y).classList.add('spur');
      labor.kristalle.forEach((k, i) => { if (k[0] === labor.start.x && k[1] === labor.start.y) el.querySelector('#rl-kr' + i).classList.add('weg'); });
      zaehler(labor.kristalle.length);
    }
    const zaehler = rest => { el.querySelector('#rl-zaehler').textContent = '◆ ' + (labor.kristalle.length - rest) + ' / ' + labor.kristalle.length; };

    function zeigeProgramm(aktiv, fehler) {
      const box = el.querySelector('#rl-programm');
      box.innerHTML = programm.length ? programm.map((b, i) => '<button class="block ' + b.c + (i === aktiv ? ' aktiv' : '') + (i === fehler ? ' fehler' : '') + '" data-i="' + i + '" aria-label="' + NAME[b.c] + (b.n > 1 ? ' ' + b.n + ' mal' : '') + ' löschen">' +
        ZEICHEN[b.c] + ' ' + NAME[b.c] + (b.n > 1 ? ' <span class="mal">×' + b.n + '</span>' : '') + '</button>').join('') : '<span class="leer">Noch leer – baue dein Programm.</span>';
      el.querySelector('#rl-grenze').textContent = labor.grenze ? 'Blöcke ' + programm.length + ' / ' + labor.grenze : programm.length + ' Blöcke';
    }
    const melde = (text, art) => { const m = el.querySelector('#rl-meldung'); m.className = 'meldung' + (art ? ' ' + art : ''); m.innerHTML = text; };

    function klick(e) {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'zurueck') { abbrechen(); zurueck(); return; }
      if (a === 'neu') { abbrechen(); if (tages) { tipp = false; vonVorn(); } else neuesLabor(); return; }
      if (laeuft) return;
      if (b.dataset.c) {
        if (labor.grenze && programm.length >= labor.grenze) { melde('Dein Speicher ist voll (' + labor.grenze + ' Blöcke). Nutze ×-Blöcke, um Platz zu sparen.', 'schlecht'); return; }
        programm.push({ c: b.dataset.c, n: 1 }); zuruecksetzen(); zeigeProgramm(); melde('Weiter so – oder drücke ▶ Start.');
      } else if (b.dataset.n) {
        if (!programm.length) { melde('Baue zuerst einen Block, dann kannst du ihn wiederholen.'); return; }
        programm[programm.length - 1].n = Number(b.dataset.n); zuruecksetzen(); zeigeProgramm();
        melde('Schleife: Der letzte Block läuft jetzt ' + b.dataset.n + '-mal.');
      } else if (b.dataset.i !== undefined) {
        programm.splice(Number(b.dataset.i), 1); zuruecksetzen(); zeigeProgramm();
      } else if (a === 'weg') { programm.pop(); zuruecksetzen(); zeigeProgramm(); }
      else if (a === 'tipp') zeigeTipp();
      else if (a === 'start') ausfuehren();
    }

    /* Tipp: der nächste passende Block nach dem richtigen Anfang des Programms */
    function zeigeTipp() {
      tipp = true;
      const l = labor.loesung;
      let i = 0;
      while (i < programm.length && i < l.length && programm[i].c === l[i].c && programm[i].n === l[i].n) i++;
      if (i < programm.length) { melde('💡 Bis Block ' + i + ' ist alles auf dem kürzesten Weg. Danach würde ich anders weitermachen.'); zeigeProgramm(undefined, i); return; }
      const t = l[i];
      melde(t ? '💡 Als nächsten Block probiere: <b>' + ZEICHEN[t.c] + ' ' + NAME[t.c] + (t.n > 1 ? ' ×' + t.n : '') + '</b>' : '💡 Dein Programm ist schon fertig – drücke ▶ Start!');
    }

    function ausfuehren() {
      if (!programm.length) { melde('Dein Programm ist noch leer.'); return; }
      zuruecksetzen();
      starts++; laeuft = true;
      const lauf = R.fuehreAus(labor, programm);
      let i = 0;
      melde('Roboter läuft …');
      const schritt = () => {
        const s = lauf.schritte[i];
        if (!s) { laeuft = false; ende(lauf); return; }
        zeigeProgramm(s.block);
        if (s.crash) {
          const rob = el.querySelector('#rl-rob'); rob.classList.remove('wackeln'); void rob.offsetWidth; rob.classList.add('wackeln');
          const k = el.querySelector('#rl-k' + s.crash.x + '-' + s.crash.y); if (k) k.classList.add('rums');
          zeigeProgramm(undefined, s.block);
          laeuft = false; ende(lauf); return;
        }
        roboter(s.x, s.y, s.r);
        el.querySelector('#rl-k' + s.x + '-' + s.y).classList.add('spur');
        if (s.sammelt) labor.kristalle.forEach((k, j) => { if (k[0] === s.x && k[1] === s.y) el.querySelector('#rl-kr' + j).classList.add('weg'); });
        const rest = labor.kristalle.filter((k, j) => !el.querySelector('#rl-kr' + j).classList.contains('weg')).length;
        zaehler(rest);
        i++; uhr = setTimeout(schritt, TAKT);
      };
      uhr = setTimeout(schritt, 120);
    }

    function ende(lauf) {
      if (lauf.ergebnis !== 'geschafft') fehlStarts++;
      if (lauf.ergebnis === 'crash') { melde('💥 Rums! Der Roboter ist gegen eine Wand gefahren. Der rote Block ist schuld – ändere dein Programm.', 'schlecht'); return; }
      if (lauf.ergebnis === 'unfertig') { melde('Programm zu Ende, aber noch ' + lauf.rest + ' Kristall' + (lauf.rest > 1 ? 'e' : '') + ' übrig. Ergänze weitere Blöcke.', 'schlecht'); return; }
      const st = R.sterne(labor, lauf.bewegungen);
      let wechsel = 0;
      if (!gewertet) {
        DK.messen(ID, R.messung(labor, { starts, fehlStarts, bewegungen: lauf.bewegungen, bloecke: programm.length, geschafft: true }));
        if (tages) DK.tagesMerken(ID); else if (modus === 'frei') wechsel = DK.ergebnis(ID, !tipp && st >= 2 ? 'gut' : 'geloest');
      }
      gewertet = true;
      zeigeErfolg(st, lauf, wechsel);
    }

    function zeigeErfolg(st, lauf, wechsel) {
      const schleife = programm.filter(b => b.n > 1);
      const zeilen = ['Dein Roboter hat <b>' + lauf.bewegungen + '</b> Befehle gebraucht, der kürzeste Weg hat <b>' + labor.optimal + '</b>.',
        'Dein Programm: <b>' + programm.length + '</b> Blöcke' + (labor.mal ? ' – die beste Lösung hat ' + labor.loesung.length + '.' : '.')];
      if (schleife.length) zeilen.push('Stark: Mit ×-Blöcken arbeitest du wie ein echter Programmierer. „' + NAME[schleife[0].c] + ' ×' + schleife[0].n + '“ spart ' + (schleife[0].n - 1) + ' Blöcke.');
      else if (labor.mal) zeilen.push('Profi-Tipp: Wiederholst du einen Befehl, fasse ihn mit ×2, ×3 oder ×4 zusammen.');
      if (st < 3) zeilen.push('Für 3 Sterne: Gibt es einen kürzeren Weg? Plane erst, dann programmiere.');
      if (fokus) { const w = DK.profil(ID)[fokus].wert; zeilen.push('🎯 Training ' + DK.FAEHIGKEITEN[fokus].name + (w === null ? ': noch ein paar Runden, dann gibt es deinen Wert.' : ': dein Wert ist jetzt ' + w + ' von 100.')); }
      if (labor.kaputt) zeilen.push('🔧 Fehler gefunden und repariert – genau das machen Programmierer jeden Tag.');
      if (wechsel > 0) zeilen.push('🚀 Stufe aufgestiegen! Jetzt Stufe ' + DK.stand(ID).stufe + '.');
      const o = document.createElement('div');
      o.className = 'erfolg';
      o.innerHTML = '<div class="panel" role="dialog" aria-label="Geschafft"><h2>Alle Kristalle gesammelt!</h2>' +
        '<div class="sterne">' + [1, 2, 3].map(n => '<span class="' + (n <= st ? 'an' : 'aus') + '">★</span>').join('') + '</div>' +
        '<div class="tagebuch">' + zeilen.map(z => '<p>' + z + '</p>').join('') + '</div>' +
        '<div class="knoepfe" style="justify-content:center">' + (tages ? '' : '<button class="knopf" data-e="weiter">Nächstes Labor</button>') +
        '<button class="knopf zweit" data-e="nochmal">Nochmal versuchen</button><button class="knopf zweit" data-e="menue">Menü</button></div></div>';
      o.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        o.remove();
        if (b.dataset.e === 'weiter') neuesLabor();
        else if (b.dataset.e === 'nochmal') vonVorn();
        else zurueck();
      };
      document.body.appendChild(o);
      const erster = o.querySelector('button'); if (erster) erster.focus();
    }

    neuesLabor();
  }

  DK.spiel({ id: ID, titel: 'Robo-Labor', etikett: 'Technik · Programmieren', bild: KARTENBILD, faehigkeiten: R.FOKUS,
    text: 'Programmiere einen Roboter mit Befehlsblöcken und sammle alle Energiekristalle ein. Ab Stufe 5 mit Schleifen.', starte });
})();
