/* =====================================================================
   ROBOTERARM 3D – Logik (ohne Oberfläche, voll testbar)
   Ein Industrieroboter steht in der Mitte eines runden Arbeitstischs. Die Ablageplätze liegen im
   Halbkreis vor ihm auf ein oder zwei Ringen (nah, fern). Befehle:
     Links / Rechts  Basis drehen (von hinten gesehen: wie der Roboter selbst)
     Aus / Ein       Arm ausfahren (äußerer Ring) bzw. einfahren (innerer Ring)
     Drehen          Handgelenk 90° im Uhrzeigersinn (von oben) – dreht ein gehaltenes Teil mit Richtung
     Greifer         oberstes Teil packen bzw. oben ablegen
   Ab Stufe 4 gibt es Teile mit Richtung (Kamera, Laser): Der Bauplan verlangt, wohin sie zeigen.
   Lernziel: räumliches Denken in 3D, vorausplanen, Reihenfolge erkennen.
   Richtung eines Teils: relativ zum Roboter (0 = zeigt vom Roboter weg, 1 = nach rechts, 2 = zum Roboter, 3 = nach links).
   Zustand: { w: Drehplatz 0…N−1, r: Ring 0…R−1, h: gehaltenes Teil oder null, s: Türme je Platz (Index r·N + w) }
   Teil: Text aus Art und Richtung, z. B. 'a0' (Zahnrad), 'x2' (Kamera, zeigt zum Roboter)
   ===================================================================== */
(function () {
  'use strict';
  const P = window.DK.programm;

  /* Stufe → Drehplätze (n), Ringe (rg), Teile (k), Arten (f), davon mit Richtung (o), Zufallszüge (z),
     Turmhöhe (h), Mindestlänge (min), Schleifen (mal), Blockgrenze (grenze) */
  const STUFEN = [null,
    { n: 3, rg: 1, k: 2, f: 2, o: 0, z: 1, h: 3, min: 4, mal: 0, grenze: 0 },
    { n: 3, rg: 1, k: 2, f: 2, o: 0, z: 2, h: 3, min: 6, mal: 0, grenze: 0 },
    { n: 3, rg: 2, k: 3, f: 3, o: 0, z: 2, h: 3, min: 8, mal: 0, grenze: 0 },
    { n: 3, rg: 2, k: 3, f: 3, o: 1, z: 2, h: 3, min: 9, mal: 0, grenze: 0 },
    { n: 4, rg: 2, k: 3, f: 3, o: 1, z: 3, h: 3, min: 10, mal: 1, grenze: 0 },
    { n: 4, rg: 2, k: 4, f: 3, o: 1, z: 3, h: 3, min: 12, mal: 1, grenze: 1 },
    { n: 4, rg: 2, k: 4, f: 4, o: 1, z: 4, h: 3, min: 14, mal: 1, grenze: 1 },
    { n: 5, rg: 2, k: 4, f: 4, o: 2, z: 4, h: 3, min: 16, mal: 1, grenze: 1 },
    { n: 5, rg: 2, k: 4, f: 4, o: 2, z: 5, h: 3, min: 17, mal: 1, grenze: 1 },
    { n: 5, rg: 2, k: 5, f: 4, o: 2, z: 5, h: 3, min: 18, mal: 1, grenze: 1 }
  ];
  const SPANNE = 14, SUCHGRENZE = 15000, VERSUCHE = 24;   // Suchaufwand fest begrenzt (gleiches Tagesrätsel auf jedem Gerät)
  const RUND = ['a', 'b', 'c', 'd'];      // ohne Richtung: Zahnrad, Akku, Chip, Motor
  const GERICHTET = ['x', 'y'];           // mit Richtung: Kamera, Laser
  const BEFEHLE = ['l', 'r', 'a', 'e', 'd', 'g'];
  const gerichtet = t => GERICHTET.indexOf(t[0]) >= 0;
  const gedreht = (t, um) => t[0] + ((Number(t[1]) + um) % 4);

  const tuerme = s => s.map(t => t.join('')).join('|');
  const platz = (a, z) => z.r * a.n + z.w;

  /* Ein Befehl: { z, art } oder { fehler: 'anschlag' | 'reichweite' | 'leer' | 'voll' } */
  function schritt(a, z, c) {
    if (c === 'l' || c === 'r') {
      const w = z.w + (c === 'l' ? 1 : -1);
      if (w < 0 || w >= a.n) return { fehler: 'anschlag' };
      return { z: { w, r: z.r, h: z.h, s: z.s }, art: 'dreh' };
    }
    if (c === 'a' || c === 'e') {
      const r = z.r + (c === 'a' ? 1 : -1);
      if (r < 0 || r >= a.rg) return { fehler: 'reichweite' };
      return { z: { w: z.w, r, h: z.h, s: z.s }, art: 'fahr' };
    }
    if (c === 'd') return { z: z.h && gerichtet(z.h) ? { w: z.w, r: z.r, h: gedreht(z.h, 1), s: z.s } : z, art: 'hand' };
    const i = platz(a, z), turm = z.s[i], s = z.s.slice();
    if (z.h) {
      if (turm.length >= a.h) return { fehler: 'voll' };
      s[i] = turm.concat(z.h);
      return { z: { w: z.w, r: z.r, h: null, s }, art: 'ab' };
    }
    if (!turm.length) return { fehler: 'leer' };
    s[i] = turm.slice(0, -1);
    return { z: { w: z.w, r: z.r, h: turm[turm.length - 1], s }, art: 'greif' };
  }

  function regeln(a) {
    if (a._regeln) return a._regeln;
    const R = {
      befehle: BEFEHLE, einzeln: ['g'], gegenteil: { l: 'r', r: 'l', a: 'e', e: 'a' },
      schluessel: z => z.w + ',' + z.r + (z.h || '--') + tuerme(z.s),
      fertig: z => !z.h && tuerme(z.s) === a.zielSchluessel,
      schritt: (z, c) => schritt(a, z, c),
      untergrenze: z => untergrenze(a, z)
    };
    Object.defineProperty(a, '_regeln', { value: R, enumerable: false });
    return R;
  }

  /* Untergrenze für die schnelle Suche: jedes falsch liegende Teil einmal packen, jede leere Bauplan-Stelle
     einmal füllen, dazu mindestens der Weg zum nächsten Platz, an dem noch etwas zu tun ist */
  function untergrenze(a, z) {
    let griffe = 0, weg = Infinity;
    z.s.forEach((t, i) => {
      const ziel = a.ziel[i]; let gleich = 0;
      while (gleich < t.length && gleich < ziel.length && t[gleich] === ziel[gleich]) gleich++;
      const n = t.length - gleich + ziel.length - gleich;
      if (!n) return;
      griffe += n;
      weg = Math.min(weg, Math.abs(i % a.n - z.w) + Math.abs(Math.floor(i / a.n) - z.r));
    });
    return griffe ? griffe + weg : 0;
  }

  const loese = (a, von) => P.loese(von || a.start, regeln(a));
  const alsBloecke = (weg, mal) => P.alsBloecke(weg, mal, { einzeln: ['g'] });

  /* Muss ein Teil zwischengeparkt werden? (mehr Umsetz-Züge als falsch liegende Teile) */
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

  const TRAINING = {
    planen: (a, weg, S) => weg.length >= S.min + 3,
    orientierung: a => a.drehen,
    reihenfolge: a => a.umweg,
    schleifen: a => a.loesung.some(b => b.c !== 'g' && b.n >= 3),
    fehlersuche: () => true
  };
  const FOKUS = Object.keys(TRAINING);

  /* Bauplan aus dem Start durch zufällige Umsetz-Züge; Teile mit Richtung werden dabei gedreht */
  function bauplan(rng, s, h, zuege, drehenPflicht) {
    const ziel = s.map(t => t.slice());
    for (let n = 0; n < zuege; n++) {
      const von = rng.wahl(ziel.map((t, i) => i).filter(i => ziel[i].length));
      const nach = rng.wahl(ziel.map((t, i) => i).filter(i => i !== von && ziel[i].length < h));
      let t = ziel[von].pop();
      if (gerichtet(t)) t = gedreht(t, drehenPflicht ? rng.zahl(1, 3) : rng.zahl(0, 3));
      ziel[nach].push(t);
    }
    return ziel;
  }

  function erzeuge(stufe, rng, fokus) {
    const S0 = STUFEN[Math.max(1, Math.min(10, stufe))], pruefe = TRAINING[fokus];
    const S = Object.assign({}, S0,
      fokus === 'planen' ? { z: Math.min(S0.z + 2, 6) } : {},
      fokus === 'reihenfolge' ? { z: Math.max(S0.z, 3), h: 2, n: Math.min(S0.n, 4) } : {},
      fokus === 'orientierung' ? { o: Math.max(S0.o, 1) } : {},
      fokus === 'schleifen' ? { n: 5 } : {});
    const mal = S.mal || fokus === 'schleifen' ? 1 : 0, mitte = S.min + 4, plaetze = S.n * S.rg;
    let bestes = null, bestesPasst = false;
    for (let versuch = 0; versuch < 80 && !(bestes && versuch >= VERSUCHE); versuch++) {
      const rund = rng.mische(RUND.slice()).slice(0, Math.max(1, S.f - Math.min(S.o, 1))), ger = rng.mische(GERICHTET.slice());
      const s = [];
      for (let i = 0; i < plaetze; i++) s.push([]);
      for (let i = 0; i < S.k; i++) {
        const t = i < S.o ? ger[i % ger.length] + rng.zahl(0, 3) : (i - S.o < rund.length ? rund[i - S.o] : rng.wahl(rund)) + '0';
        s[rng.wahl(s.map((x, j) => j).filter(j => s[j].length < S.h))].push(t);
      }
      const ziel = bauplan(rng, s, S.h, S.z, fokus === 'orientierung');
      if (tuerme(ziel) === tuerme(s)) continue;
      const a = { stufe, n: S.n, rg: S.rg, h: S.h, start: { w: rng.zahl(0, S.n - 1), r: rng.zahl(0, S.rg - 1), h: null, s }, ziel, zielSchluessel: tuerme(ziel) };
      const weg = P.loese(a.start, regeln(a), bestes || versuch < VERSUCHE ? SUCHGRENZE : 0);   // zu aufwendige Baupläne verwerfen
      if (!weg || !weg.length) continue;
      a.optimal = weg.length;
      a.loesung = alsBloecke(weg, mal);
      a.mal = mal;
      a.grenze = fokus === 'schleifen' ? a.loesung.length + 1 : S.grenze ? a.loesung.length + 2 : 0;
      a.umweg = brauchtUmweg(a, weg);
      a.drehen = weg.indexOf('d') >= 0;
      if (fokus) a.fokus = fokus;
      const passt = !pruefe || pruefe(a, weg, S);
      if (passt && weg.length >= S.min && weg.length <= S.min + SPANNE) return fertigMachen(a, rng);
      if (!bestes || passt && !bestesPasst || passt === bestesPasst && Math.abs(weg.length - mitte) < Math.abs(bestes.optimal - mitte)) { bestes = a; bestesPasst = passt; }
    }
    return fertigMachen(bestes, rng);
  }

  function fertigMachen(a, rng) {
    if (a.fokus === 'fehlersuche') a.kaputt = P.kaputtMachen(a.loesung, a.start, regeln(a), a.mal, rng);
    return a;
  }

  const falschePlaetze = (a, z) => z.s.filter((t, i) => t.join('') !== a.ziel[i].join('')).length;

  function fuehreAus(a, programm) {
    const lauf = P.fuehreAus(a.start, programm, regeln(a));
    if (lauf.ergebnis === 'unfertig') lauf.rest = falschePlaetze(a, lauf.z);
    return lauf;
  }
  const tipp = (a, programm) => P.tipp(a.start, programm, regeln(a), a.optimal, a.mal);

  function messung(a, v) {
    const m = P.grundmessung(a, v);
    if (!m) return {};
    if (a.umweg) m.reihenfolge = v.geschafft ? P.abzug(v.fehlStarts, [1, .6, .4, .3]) : 0;
    if (a.drehen) m.orientierung = v.geschafft ? P.abzug(v.fehlStarts, [1, .6, .4, .3]) : 0;
    return m;
  }

  const sterne = (a, bewegungen) => P.sterne(a.optimal, bewegungen);

  window.DK.roboterarm = { STUFEN, MAX_MAL: P.MAX_MAL, FOKUS, BEFEHLE, RUND, GERICHTET, gerichtet, platz,
    erzeuge, loese, schritt, fuehreAus, tipp, alsBloecke, falschePlaetze, sterne, messung };
})();
