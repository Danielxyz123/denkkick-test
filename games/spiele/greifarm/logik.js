/* =====================================================================
   GREIFARM-WERKSTATT – Logik (ohne Oberfläche, voll testbar)
   Ein Roboterarm steht an einer Werkbank mit Ablageplätzen. Auf den Plätzen liegen Bauteile
   (Zahnrad, Akku, Chip, Motor) gestapelt. Das Kind programmiert den Arm mit Befehlsblöcken
   (Links, Rechts, Greifer; ab Stufe 5 mit ×2…×4), bis die Werkbank genau wie der Bauplan aussieht.
   Lernziel: vorausplanen, Reihenfolge erkennen (was liegt im Weg?), Teile geschickt zwischenparken.
   - erzeuge(stufe, rng, fokus?): Aufgabe mit Start und Bauplan; nur lösbare Aufgaben (Breitensuche)
   - loese(aufgabe, von?): kürzeste Befehlsfolge (vom Start oder von einem beliebigen Zustand)
   - fuehreAus(aufgabe, programm): Schritt-für-Schritt-Ablauf für Animation und Auswertung
   - tipp(aufgabe, programm): nächster sinnvoller Block nach dem bisherigen Programm
   - messung(aufgabe, verlauf): Werte fürs Denkprofil (kern/denkprofil.js)
   Zustand: { p: Platz des Arms, h: gehaltenes Teil oder null, s: [[Teile von unten nach oben], …] }
   ===================================================================== */
(function () {
  'use strict';

  /* Stufe → Plätze (st), Teile (k), Teilearten (f), Zufallszüge für den Bauplan (z), Turmhöhe (h),
     Mindestlänge der Lösung (min), Schleifen (mal), Blockgrenze (grenze) */
  const STUFEN = [null,
    { st: 3, k: 2, f: 2, z: 1, h: 3, min: 4, mal: 0, grenze: 0 },
    { st: 3, k: 2, f: 2, z: 2, h: 3, min: 6, mal: 0, grenze: 0 },
    { st: 3, k: 3, f: 3, z: 2, h: 3, min: 7, mal: 0, grenze: 0 },
    { st: 4, k: 3, f: 3, z: 3, h: 3, min: 9, mal: 0, grenze: 0 },
    { st: 4, k: 3, f: 3, z: 3, h: 3, min: 10, mal: 1, grenze: 0 },
    { st: 4, k: 4, f: 3, z: 4, h: 4, min: 12, mal: 1, grenze: 1 },
    { st: 5, k: 4, f: 3, z: 4, h: 4, min: 14, mal: 1, grenze: 1 },
    { st: 5, k: 4, f: 4, z: 5, h: 4, min: 16, mal: 1, grenze: 1 },
    { st: 5, k: 5, f: 3, z: 5, h: 4, min: 18, mal: 1, grenze: 1 },
    { st: 5, k: 5, f: 4, z: 6, h: 4, min: 20, mal: 1, grenze: 1 }
  ];
  const MAX_MAL = 4, SPANNE = 14, MAX_ZUSTAENDE = 300000;
  const TEILE = ['a', 'b', 'c', 'd'];          // Zahnrad, Akku, Chip, Motor (Namen/Bilder: ansicht.js)
  const BEFEHLE = ['l', 'r', 'g'];

  const tuerme = s => s.map(t => t.join('')).join('|');
  const schluessel = z => z.p + (z.h || '-') + tuerme(z.s);
  const fertig = (a, z) => !z.h && tuerme(z.s) === a.zielSchluessel;

  /* Ein Befehl: { z: neuer Zustand, art } oder { fehler: 'rand' | 'leer' | 'voll' }.
     Zustände werden nie verändert, sondern neu angelegt (sicher für die Suche). */
  function schritt(a, z, c) {
    if (c === 'l' || c === 'r') {
      const p = z.p + (c === 'l' ? -1 : 1);
      if (p < 0 || p >= a.st) return { fehler: 'rand' };
      return { z: { p, h: z.h, s: z.s }, art: 'fahr' };
    }
    const turm = z.s[z.p], s = z.s.slice();
    if (z.h) {
      if (turm.length >= a.h) return { fehler: 'voll' };
      s[z.p] = turm.concat(z.h);
      return { z: { p: z.p, h: null, s }, art: 'ab' };
    }
    if (!turm.length) return { fehler: 'leer' };
    s[z.p] = turm.slice(0, -1);
    return { z: { p: z.p, h: turm[turm.length - 1], s }, art: 'greif' };
  }

  /* Kürzester Weg (Breitensuche über alle Zustände) */
  function loese(a, von) {
    const start = von || a.start;
    if (fertig(a, start)) return [];
    const vorher = new Map([[schluessel(start), null]]);
    let schicht = [start];
    while (schicht.length && vorher.size < MAX_ZUSTAENDE) {
      const neu = [];
      for (const z of schicht) {
        const k0 = schluessel(z);
        for (const c of BEFEHLE) {
          const e = schritt(a, z, c);
          if (e.fehler) continue;
          const k = schluessel(e.z);
          if (vorher.has(k)) continue;
          vorher.set(k, [k0, c]);
          if (fertig(a, e.z)) {
            const weg = []; let x = k;
            while (vorher.get(x)) { weg.push(vorher.get(x)[1]); x = vorher.get(x)[0]; }
            return weg.reverse();
          }
          neu.push(e.z);
        }
      }
      schicht = neu;
    }
    return null;
  }

  /* Befehlsfolge → Blöcke; mit Schleifen werden gleiche Fahrbefehle zusammengefasst (Greifer nie) */
  function alsBloecke(weg, mal) {
    const b = [];
    weg.forEach(c => {
      const letzt = b[b.length - 1];
      if (mal && c !== 'g' && letzt && letzt.c === c && letzt.n < MAX_MAL) letzt.n++; else b.push({ c, n: 1 });
    });
    return b;
  }

  /* Braucht die Lösung einen Zwischenschritt? (ein Teil wird mehr als einmal angefasst) */
  function brauchtUmweg(a, weg) {
    const zuege = weg.filter(c => c === 'g').length / 2;
    let falsch = 0;
    a.start.s.forEach((t, i) => {
      const ziel = a.ziel[i]; let gleich = 0;
      while (gleich < t.length && gleich < ziel.length && t[gleich] === ziel[gleich]) gleich++;
      falsch += t.length - gleich;
    });
    return zuege > falsch;
  }

  /* Trainings-Schwerpunkt: Bedingung, die eine Aufgabe erfüllen muss */
  const TRAINING = {
    planen: (a, weg, S) => weg.length >= S.min + 4,
    reihenfolge: a => a.umweg,
    schleifen: a => a.loesung.some(b => b.c !== 'g' && b.n >= 3),
    fehlersuche: () => true
  };
  const FOKUS = Object.keys(TRAINING);

  const kopie = s => s.map(t => t.slice());

  /* Bauplan aus dem Start durch zufällige Umsetz-Züge (so ist er sicher erreichbar) */
  function bauplan(rng, s, h, zuege) {
    const ziel = kopie(s);
    for (let n = 0; n < zuege; n++) {
      const von = rng.wahl(ziel.map((t, i) => i).filter(i => ziel[i].length));
      const nach = rng.wahl(ziel.map((t, i) => i).filter(i => i !== von && ziel[i].length < h));
      ziel[nach].push(ziel[von].pop());
    }
    return ziel;
  }

  /* erzeuge(stufe, rng, fokus?) – fokus: eine Fähigkeit aus FOKUS für gezieltes Training */
  function erzeuge(stufe, rng, fokus) {
    const S0 = STUFEN[Math.max(1, Math.min(10, stufe))], pruefe = TRAINING[fokus];
    const S = Object.assign({}, S0, fokus === 'schleifen' ? { st: 5, h: Math.max(S0.h, 3) } : {}, fokus === 'reihenfolge' ? { z: Math.max(S0.z, 3) } : {}, fokus === 'planen' ? { z: S0.z + 2 } : {});
    const mal = S.mal || fokus === 'schleifen' ? 1 : 0, mitte = S.min + 4;
    let bestes = null, bestesPasst = false;
    for (let versuch = 0; versuch < 80; versuch++) {
      const arten = rng.mische(TEILE.slice()).slice(0, S.f), s = [];
      for (let i = 0; i < S.st; i++) s.push([]);
      for (let i = 0; i < S.k; i++) {
        const frei = s.map((t, j) => j).filter(j => s[j].length < S.h);
        s[rng.wahl(frei)].push(i < S.f ? arten[i] : rng.wahl(arten));
      }
      const ziel = bauplan(rng, s, S.h, S.z);
      if (tuerme(ziel) === tuerme(s)) continue;
      const a = { stufe, st: S.st, h: S.h, start: { p: rng.zahl(0, S.st - 1), h: null, s }, ziel, zielSchluessel: tuerme(ziel) };
      const weg = loese(a);
      if (!weg || !weg.length) continue;
      a.optimal = weg.length;
      a.loesung = alsBloecke(weg, mal);
      a.mal = mal;
      a.grenze = fokus === 'schleifen' ? a.loesung.length + 1 : S.grenze ? a.loesung.length + 2 : 0;
      a.umweg = brauchtUmweg(a, weg);
      if (fokus) a.fokus = fokus;
      const passt = !pruefe || pruefe(a, weg, S);
      if (passt && weg.length >= S.min && weg.length <= S.min + SPANNE) return fertigMachen(a, rng);
      if (!bestes || passt && !bestesPasst || passt === bestesPasst && Math.abs(weg.length - mitte) < Math.abs(bestes.optimal - mitte)) { bestes = a; bestesPasst = passt; }
    }
    return fertigMachen(bestes, rng);
  }

  /* Training „Fehler finden“: die beste Lösung mit genau einem typischen Fehler als Startprogramm */
  function fertigMachen(a, rng) {
    if (a.fokus === 'fehlersuche') a.kaputt = kaputtMachen(a, rng);
    return a;
  }
  function kaputtMachen(a, rng) {
    const kopieP = () => a.loesung.map(b => ({ c: b.c, n: b.n }));
    const fahr = p => p.filter(b => b.c !== 'g');
    const arten = [
      p => { const f = fahr(p); if (!f.length) return false; const b = rng.wahl(f); b.c = b.c === 'l' ? 'r' : 'l'; return true; },   // Richtung vertauscht
      p => { const f = fahr(p); if (!f.length) return false; const b = rng.wahl(f); b.n = b.n > 1 && rng() < .5 ? b.n - 1 : b.n + 1; return true; },   // verzählt
      p => { if (p.length < 2) return false; p.splice(rng.zahl(0, p.length - 1), 1); return true; },   // Block vergessen
      p => { if (p.length < 2) return false; const i = rng.zahl(0, p.length - 2); const t = p[i]; p[i] = p[i + 1]; p[i + 1] = t; return true; }   // Reihenfolge vertauscht
    ];
    for (let v = 0; v < 40; v++) {
      const p = kopieP();
      if (rng.wahl(arten)(p) && p.every(b => b.n <= (a.mal ? MAX_MAL : 1)) && fuehreAus(a, p).ergebnis !== 'geschafft') return p;
    }
    const p = kopieP(); p.pop(); return p;
  }

  /* Programm ausführen: jeder Schritt mit Zustand vorher/nachher (für die Animation) und das Ergebnis */
  function fuehreAus(a, programm) {
    let z = a.start, bewegungen = 0;
    const schritte = [];
    for (let b = 0; b < programm.length; b++) {
      const { c, n } = programm[b];
      for (let i = 0; i < n; i++) {
        const e = schritt(a, z, c);
        bewegungen++;
        if (e.fehler) {
          schritte.push({ vorher: z, z, c, block: b, fehler: e.fehler });
          return { schritte, ergebnis: 'fehler', fehler: e.fehler, bewegungen, z };
        }
        schritte.push({ vorher: z, z: e.z, c, block: b, art: e.art });
        z = e.z;
        if (fertig(a, z)) return { schritte, ergebnis: 'geschafft', bewegungen, z };
      }
    }
    return { schritte, ergebnis: 'unfertig', bewegungen, z, rest: falschePlaetze(a, z) };
  }

  /* Wie viele Plätze sehen noch anders aus als im Bauplan? */
  const falschePlaetze = (a, z) => z.s.filter((t, i) => t.join('') !== a.ziel[i].join('')).length;

  /* Tipp: nächster Block ab dem Zustand nach dem bisherigen Programm (Programm darf vom Musterweg abweichen) */
  function tipp(a, programm) {
    const lauf = fuehreAus(a, programm);
    if (lauf.ergebnis === 'fehler') return { fehlerBlock: lauf.schritte[lauf.schritte.length - 1].block, fehler: lauf.fehler };
    if (lauf.ergebnis === 'geschafft') return { fertig: true };
    const weg = loese(a, lauf.z);
    if (!weg) return { sackgasse: true };
    return { block: alsBloecke(weg, a.mal)[0], umweg: lauf.bewegungen + weg.length > a.optimal };
  }

  /* Messung für das Denkprofil (Werte 0…1). v = { starts, fehlStarts, bewegungen, bloecke, geschafft } */
  function messung(a, v) {
    if (!v.starts) return {};
    const m = {}, f = Math.min(v.fehlStarts, 3);
    m.planen = v.geschafft ? Math.min(1, a.optimal / v.bewegungen) * [1, .8, .6, .5][f] : 0;
    if (a.mal && v.geschafft) m.schleifen = Math.min(1, a.loesung.length / v.bloecke);
    if (a.umweg) m.reihenfolge = v.geschafft ? [1, .6, .4, .3][f] : 0;
    if (a.fokus === 'fehlersuche') m.fehlersuche = v.geschafft ? [1, .7, .4, .3][f] : 0;
    else if (v.fehlStarts) m.fehlersuche = v.geschafft ? [1, .8, .5, .3][f] : 0;
    return m;
  }

  /* Sterne: 3 = so kurz wie der beste Weg (Befehle), 2 = bis 3 mehr, sonst 1 */
  const sterne = (a, bewegungen) => bewegungen <= a.optimal ? 3 : bewegungen <= a.optimal + 3 ? 2 : 1;

  window.DK = window.DK || {};
  window.DK.greifarm = { STUFEN, MAX_MAL, FOKUS, TEILE, erzeuge, loese, schritt, fuehreAus, tipp, alsBloecke, falschePlaetze, sterne, messung };
})();
