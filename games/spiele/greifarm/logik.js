/* =====================================================================
   GREIFARM-WERKSTATT – Logik (ohne Oberfläche, voll testbar)
   Ein Roboterarm steht an einer Werkbank mit Ablageplätzen. Auf den Plätzen liegen Bauteile
   (Zahnrad, Akku, Chip, Motor) gestapelt. Das Kind programmiert den Arm mit Befehlsblöcken
   (Links, Rechts, Greifer; ab Stufe 5 mit ×2…×4), bis die Werkbank genau wie der Bauplan aussieht.
   Lernziel: vorausplanen, Reihenfolge erkennen (was liegt im Weg?), Teile geschickt zwischenparken.
   Suche, Ausführung, Blöcke, Tipp, „Fehler finden“: gemeinsamer Baustein kern/programm.js (DK.programm).
   Zustand: { p: Platz des Arms, h: gehaltenes Teil oder null, s: [[Teile von unten nach oben], …] }
   ===================================================================== */
(function () {
  'use strict';
  const P = window.DK.programm;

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
  const SPANNE = 14;
  const TEILE = ['a', 'b', 'c', 'd'];          // Zahnrad, Akku, Chip, Motor (Namen/Bilder: ansicht.js)

  const tuerme = s => s.map(t => t.join('')).join('|');

  /* Regeln einer Aufgabe für den Programmier-Baustein (werden einmal je Aufgabe gebaut) */
  function regeln(a) {
    if (a._regeln) return a._regeln;
    const R = {
      befehle: ['l', 'r', 'g'], einzeln: ['g'], gegenteil: { l: 'r', r: 'l' },
      schluessel: z => z.p + (z.h || '-') + tuerme(z.s),
      fertig: z => !z.h && tuerme(z.s) === a.zielSchluessel,
      schritt: (z, c) => schritt(a, z, c)
    };
    Object.defineProperty(a, '_regeln', { value: R, enumerable: false });   // nicht in JSON/Vergleichen
    return R;
  }

  /* Ein Befehl: { z: neuer Zustand, art } oder { fehler: 'rand' | 'leer' | 'voll' } */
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

  const loese = (a, von) => P.loese(von || a.start, regeln(a));
  const alsBloecke = (weg, mal) => P.alsBloecke(weg, mal, { einzeln: ['g'] });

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
    if (a.fokus === 'fehlersuche') a.kaputt = P.kaputtMachen(a.loesung, a.start, regeln(a), a.mal, rng);
    return a;
  }

  /* Wie viele Plätze sehen noch anders aus als im Bauplan? */
  const falschePlaetze = (a, z) => z.s.filter((t, i) => t.join('') !== a.ziel[i].join('')).length;

  function fuehreAus(a, programm) {
    const lauf = P.fuehreAus(a.start, programm, regeln(a));
    if (lauf.ergebnis === 'unfertig') lauf.rest = falschePlaetze(a, lauf.z);
    return lauf;
  }
  const tipp = (a, programm) => P.tipp(a.start, programm, regeln(a), a.optimal, a.mal);

  /* Messung für das Denkprofil (Werte 0…1). v = { starts, fehlStarts, bewegungen, bloecke, geschafft } */
  function messung(a, v) {
    const m = P.grundmessung(a, v);
    if (!m) return {};
    if (a.umweg) m.reihenfolge = v.geschafft ? P.abzug(v.fehlStarts, [1, .6, .4, .3]) : 0;
    return m;
  }

  const sterne = (a, bewegungen) => P.sterne(a.optimal, bewegungen);

  window.DK.greifarm = { STUFEN, MAX_MAL: P.MAX_MAL, FOKUS, TEILE, erzeuge, loese, schritt, fuehreAus, tipp, alsBloecke, falschePlaetze, sterne, messung };
})();
