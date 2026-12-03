/* =====================================================================
   DENKKICK GAMES – Steuerpult: gemeinsame Oberfläche aller Spiele, in denen ein Roboter mit Befehlsblöcken
   programmiert wird (Greifarm-Werkstatt, Roboterarm 3D, …). Das Pult kümmert sich um Aufgabe, Programm,
   ×n-Schleifen, Blockgrenze, Tipp, Ausführung im Takt, Fehler- und Erfolgsmeldung, Denkprofil und Stufe.
   Das Spiel liefert nur seine Logik (DK.programm-Schnittstelle) und eine Szene, die zeichnet.

     DK.steuerpult(el, modus, zurueck, opt, {
       id, titel, logik,                         logik: erzeuge, fuehreAus, tipp, sterne, messung
       auftrag: 'Programmiere …',
       hinweis: 'Erste Meldung …',
       befehle: [{ c: 'l', name: 'Links', zeichen: '◀' }, …]   oder a => Liste (nur die Befehle, die die Aufgabe braucht)
       einzeln: { g: 'Den Greifer kann man nicht wiederholen …' },   Befehle ohne ×n (mit Begründung)
       fehler: { leer: '…', voll: a => '…' },     Text je Fehlerart der Logik
       erfolg: { titel, umweg: '…', sterne: '…' },
       szene: {
         html(a) → Text                          Spielfeld (links neben dem Pult)
         bereit(a, pult)                         nach dem Einfügen (z. B. 3D starten)
         zuruecksetzen(a)                        Startzustand zeigen
         schritt(s, takt) → ms                   einen Schritt animieren, Dauer zurückgeben
         sofort()                                laufende Animation sofort beenden
         ende()                                  Spiel wird verlassen (aufräumen)
       }
     })
   Kennungen im Pult: sp-programm, sp-meldung, sp-grenze, sp-zaehler (Zähler füllt die Szene über pult.zaehler)
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK;
  const GRUNDTAKT = 420;   // ms je Befehl; DK.tempo (z. B. 0.05 in Tests) beschleunigt

  DK.steuerpult = function (el, modus, zurueck, opt, S) {
    const A = S.logik, ID = S.id, Z = S.szene, gr = DK.GRUPPEN[DK.gruppe()];
    const tages = modus === 'tages', fokus = modus === 'training' && opt && opt.fokus;
    let B = {}, befehle = [];
    const einzeln = S.einzeln || {};
    let stufe, aufgabe, programm = [], laeuft = false, tipp = false, gewertet = false, uhr = null, starts = 0, fehlStarts = 0;
    const $ = id => el.querySelector('#' + id);
    const pult = {
      melde(text, art) { const m = $('sp-meldung'); if (m) { m.className = 'meldung' + (art ? ' ' + art : ''); m.innerHTML = text; } },
      zaehler(text) { const z = $('sp-zaehler'); if (z) z.textContent = text; },
      get aufgabe() { return aufgabe; }
    };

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
      if (aufgabe.kaputt) pult.melde('🔧 Dieses Programm hat genau einen Fehler. Starte es, beobachte den Roboter und repariere es.');
    }

    /* Runde beenden ohne Erfolg: zählt fürs Denkprofil (und im freien Spiel als Abbruch) */
    function abbrechen() {
      clearTimeout(uhr); laeuft = false; Z.sofort();
      if (starts && !gewertet) {
        DK.messen(ID, A.messung(aufgabe, { starts, fehlStarts, geschafft: false }));
        if (modus === 'frei') DK.ergebnis(ID, 'abbruch');
      }
    }

    function aufbauen() {
      if (Z.ende) Z.ende();
      befehle = typeof S.befehle === 'function' ? S.befehle(aufgabe) : S.befehle;
      B = {}; befehle.forEach(b => { B[b.c] = b; });
      el.innerHTML =
        '<div class="spielkopf"><button class="klein-knopf" data-a="zurueck">← Menü</button><h2>' + S.titel + '</h2>' +
        '<span class="chip">' + (tages ? 'Rätsel des Tages' : 'Stufe ' + stufe) + '</span>' + (fokus ? '<span class="chip gruen">Training: ' + DK.FAEHIGKEITEN[fokus].name + '</span>' : '') + (aufgabe.mal ? '<span class="chip cyan">Schleifen</span>' : '') + '</div>' +
        '<div class="spielflaeche"><div>' +
        '<p class="auftrag">' + S.auftrag + ' <span class="zaehler" id="sp-zaehler"></span></p>' + Z.html(aufgabe) + '</div>' +
        '<div class="panel"><div class="programm-kopf"><b>Programm</b><span class="leise" id="sp-grenze"></span></div>' +
        '<div class="programm" id="sp-programm" aria-live="polite"></div>' +
        '<div class="befehle">' + befehle.map(b => '<button class="block ' + b.c + '" data-c="' + b.c + '">' + b.zeichen + '<small>' + b.name + '</small></button>').join('') + '</div>' +
        (aufgabe.mal ? '<div class="malreihe"><span>Letzten Block</span>' + [2, 3, 4].map(n => '<button data-n="' + n + '">×' + n + '</button>').join('') + '</div>' : '') +
        '<div class="steuer"><button class="knopf" data-a="start">▶ Start</button><button class="knopf zweit" data-a="weg">⌫</button>' +
        '<button class="knopf zweit" data-a="tipp">💡 Tipp</button><button class="knopf zweit" data-a="neu">' + (tages ? 'Neu starten' : 'Neue Aufgabe') + '</button></div>' +
        '<div class="meldung" id="sp-meldung">' + S.hinweis + ' Tippe einen Block im Programm an, um ihn zu löschen.</div></div></div>';
      el.onclick = klick;
      if (Z.bereit) Z.bereit(aufgabe, pult);
      zuruecksetzen();
      zeigeProgramm();
    }

    function zuruecksetzen() { clearTimeout(uhr); laeuft = false; Z.zuruecksetzen(aufgabe); }

    const blockName = b => B[b.c].zeichen + ' ' + B[b.c].name;
    function zeigeProgramm(aktiv, fehler) {
      $('sp-programm').innerHTML = programm.length ? programm.map((b, i) => '<button class="block ' + b.c + (i === aktiv ? ' aktiv' : '') + (i === fehler ? ' fehler' : '') + '" data-i="' + i + '" aria-label="' + B[b.c].name + (b.n > 1 ? ' ' + b.n + ' mal' : '') + ' löschen">' +
        blockName(b) + (b.n > 1 ? ' <span class="mal">×' + b.n + '</span>' : '') + '</button>').join('') : '<span class="leer">Noch leer – baue dein Programm.</span>';
      $('sp-grenze').textContent = aufgabe.grenze ? 'Blöcke ' + programm.length + ' / ' + aufgabe.grenze : programm.length + ' Blöcke';
    }

    function klick(e) {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'zurueck') { abbrechen(); if (Z.ende) Z.ende(); zurueck(); return; }
      if (a === 'neu') { abbrechen(); if (tages) { tipp = false; vonVorn(); } else neueAufgabe(); return; }
      if (laeuft) return;
      if (b.dataset.c) {
        if (aufgabe.grenze && programm.length >= aufgabe.grenze) { pult.melde('Dein Speicher ist voll (' + aufgabe.grenze + ' Blöcke). Nutze ×-Blöcke, um Platz zu sparen.', 'schlecht'); return; }
        programm.push({ c: b.dataset.c, n: 1 }); zuruecksetzen(); zeigeProgramm(); pult.melde('Weiter so – oder drücke ▶ Start.');
      } else if (b.dataset.n) {
        const letzt = programm[programm.length - 1];
        if (!letzt) { pult.melde('Baue zuerst einen Block, dann kannst du ihn wiederholen.'); return; }
        if (einzeln[letzt.c]) { pult.melde(einzeln[letzt.c]); return; }
        letzt.n = Number(b.dataset.n); zuruecksetzen(); zeigeProgramm();
        pult.melde('Schleife: Der letzte Block läuft jetzt ' + b.dataset.n + '-mal.');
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
      if (t.fehlerBlock !== undefined) { pult.melde('💡 Block ' + (t.fehlerBlock + 1) + ' geht schief. Ändere oder lösche ihn.'); zeigeProgramm(undefined, t.fehlerBlock); return; }
      if (t.fertig) { pult.melde('💡 Dein Programm ist schon fertig – drücke ▶ Start!'); return; }
      if (t.sackgasse) { pult.melde('💡 Lösche ein paar Blöcke am Ende und versuche es anders.'); return; }
      pult.melde((t.umweg ? '💡 Es ginge kürzer, aber so kommst du weiter. ' : '💡 ') + 'Als nächsten Block probiere: <b>' + blockName(t.block) + (t.block.n > 1 ? ' ×' + t.block.n : '') + '</b>');
    }

    function ausfuehren() {
      if (!programm.length) { pult.melde('Dein Programm ist noch leer.'); return; }
      zuruecksetzen();
      starts++; laeuft = true;
      const lauf = A.fuehreAus(aufgabe, programm), takt = GRUNDTAKT * (DK.tempo || 1);
      let i = 0;
      pult.melde('Roboter arbeitet …');
      const weiter = () => {
        Z.sofort();
        const s = lauf.schritte[i];
        if (!s) { laeuft = false; ende(lauf); return; }
        zeigeProgramm(s.block, s.fehler ? s.block : undefined);
        const dauer = Z.schritt(s, takt);
        i++;
        if (s.fehler) { uhr = setTimeout(() => { Z.sofort(); laeuft = false; ende(lauf); }, dauer + 80); return; }
        uhr = setTimeout(weiter, dauer + 60);
      };
      uhr = setTimeout(weiter, 120);
    }

    function ende(lauf) {
      if (lauf.ergebnis !== 'geschafft') fehlStarts++;
      if (lauf.ergebnis === 'fehler') {
        const f = S.fehler[lauf.fehler];
        pult.melde((typeof f === 'function' ? f(aufgabe) : f) + ' Der rote Block ist schuld – ändere dein Programm.', 'schlecht');
        return;
      }
      if (lauf.ergebnis === 'unfertig') {
        pult.melde('Programm zu Ende, aber ' + (lauf.rest ? lauf.rest + (lauf.rest > 1 ? ' Plätze sehen' : ' Platz sieht') + ' noch anders aus als im Bauplan.' : 'der Roboter hält noch ein Teil – leg es ab.') + ' Ergänze weitere Blöcke.', 'schlecht');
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
      const E = S.erfolg, schleife = programm.filter(b => b.n > 1);
      const zeilen = ['Dein Roboter hat <b>' + lauf.bewegungen + '</b> Befehle gebraucht, der kürzeste Weg hat <b>' + aufgabe.optimal + '</b>.',
        'Dein Programm: <b>' + programm.length + '</b> Blöcke' + (aufgabe.mal ? ' – die beste Lösung hat ' + aufgabe.loesung.length + '.' : '.')];
      if (aufgabe.umweg && E.umweg) zeilen.push(E.umweg);
      if (aufgabe.drehen && E.drehen) zeilen.push(E.drehen);
      if (schleife.length) zeilen.push('Stark: „' + B[schleife[0].c].name + ' ×' + schleife[0].n + '“ spart ' + (schleife[0].n - 1) + ' Blöcke.');
      else if (aufgabe.mal) zeilen.push('Profi-Tipp: Kommt derselbe Befehl mehrmals hintereinander, fasse ihn mit ×2, ×3 oder ×4 zusammen.');
      if (st < 3 && E.sterne) zeilen.push(E.sterne);
      if (fokus) zeilen.push(DK.trainingZeile(ID, fokus));
      if (aufgabe.kaputt) zeilen.push('🔧 Fehler gefunden und repariert – genau das machen Roboter-Techniker jeden Tag.');
      if (wechsel > 0) zeilen.push('🚀 Stufe aufgestiegen! Jetzt Stufe ' + DK.stand(ID).stufe + '.');
      DK.erfolg({ titel: E.titel, sterne: st, zeilen, weiterText: 'Nächste Aufgabe', weiter: tages ? null : neueAufgabe, nochmal: vonVorn,
        menue: () => { if (Z.ende) Z.ende(); zurueck(); } });
    }

    neueAufgabe();
    return pult;
  };
})();
