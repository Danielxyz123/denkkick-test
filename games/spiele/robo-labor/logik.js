/* =====================================================================
   ROBO-LABOR – Logik (ohne Oberfläche, voll testbar)
   Das Kind programmiert einen Roboter mit Befehlsblöcken (Vor, Links, Rechts, ab Stufe 5 mit ×2…×4),
   damit er alle Energiekristalle einsammelt. Lernziel: planen, in Schritte zerlegen, Schleifen erkennen.
   - erzeuge(stufe, rng): Labor mit Mauern und Kristallen; nur lösbare Labore (Breitensuche)
   - loese(labor): kürzester Weg als Befehlsfolge
   - fuehreAus(labor, programm): Schritt-für-Schritt-Ablauf für die Animation und die Auswertung
   - erzeuge(stufe, rng, fokus): Trainings-Labore je Fähigkeit; messung(labor, verlauf): Werte fürs Denkprofil
   Richtungen: 0 = oben, 1 = rechts, 2 = unten, 3 = links
   ===================================================================== */
(function () {
  'use strict';
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

  /* Stufe → Laborgröße, Kristalle, Mauern, Schleifen (×n) und Blockgrenze */
  const STUFEN = [null,
    { g: 4, k: 1, m: 0, mal: 0, grenze: 0, min: 3 },
    { g: 5, k: 1, m: 3, mal: 0, grenze: 0, min: 4 },
    { g: 5, k: 2, m: 4, mal: 0, grenze: 0, min: 6 },
    { g: 6, k: 2, m: 6, mal: 0, grenze: 0, min: 8 },
    { g: 6, k: 3, m: 6, mal: 1, grenze: 0, min: 9 },
    { g: 7, k: 3, m: 9, mal: 1, grenze: 1, min: 11 },
    { g: 7, k: 4, m: 10, mal: 1, grenze: 1, min: 13 },
    { g: 8, k: 4, m: 13, mal: 1, grenze: 1, min: 15 },
    { g: 8, k: 5, m: 15, mal: 1, grenze: 1, min: 17 },
    { g: 8, k: 6, m: 17, mal: 1, grenze: 1, min: 19 }
  ];
  const MAX_MAL = 4;

  const feld = (l, x, y) => x >= 0 && y >= 0 && x < l.g && y < l.g && !l.mauer[y * l.g + x];

  /* Kürzester Weg (Breitensuche über Ort, Blickrichtung und gesammelte Kristalle) */
  function loese(l) {
    const ziel = (1 << l.kristalle.length) - 1, idx = {};
    l.kristalle.forEach((k, i) => { idx[k[1] * l.g + k[0]] = i; });
    const maskeBei = (x, y, m) => { const i = idx[y * l.g + x]; return i === undefined ? m : m | 1 << i; };
    const startM = maskeBei(l.start.x, l.start.y, 0);
    const schluessel = (x, y, r, m) => ((m * l.g + y) * l.g + x) * 4 + r;
    const vorher = new Map();
    let schicht = [[l.start.x, l.start.y, l.start.r, startM]];
    vorher.set(schluessel(l.start.x, l.start.y, l.start.r, startM), null);
    if (startM === ziel) return [];
    while (schicht.length) {
      const neu = [];
      for (const [x, y, r, m] of schicht) {
        const k0 = schluessel(x, y, r, m);
        const nachbarn = [['l', x, y, (r + 3) % 4, m], ['r', x, y, (r + 1) % 4, m]];
        const nx = x + DX[r], ny = y + DY[r];
        if (feld(l, nx, ny)) nachbarn.push(['v', nx, ny, r, maskeBei(nx, ny, m)]);
        for (const [c, ax, ay, ar, am] of nachbarn) {
          const k = schluessel(ax, ay, ar, am);
          if (vorher.has(k)) continue;
          vorher.set(k, [k0, c]);
          if (am === ziel) {
            const weg = []; let z = k;
            while (vorher.get(z)) { weg.push(vorher.get(z)[1]); z = vorher.get(z)[0]; }
            return weg.reverse();
          }
          neu.push([ax, ay, ar, am]);
        }
      }
      schicht = neu;
    }
    return null;
  }

  /* Befehlsfolge → Blöcke; mit Schleifen werden gleiche Befehle hintereinander zusammengefasst */
  function alsBloecke(weg, mal) {
    const b = [];
    weg.forEach(c => {
      const letzt = b[b.length - 1];
      if (mal && letzt && letzt.c === c && letzt.n < MAX_MAL) letzt.n++; else b.push({ c, n: 1 });
    });
    return b;
  }

  /* Trainings-Schwerpunkt: Bedingung, die ein Labor erfüllen muss (siehe kern/faehigkeiten.js) */
  const TRAINING = {
    planen: (l, weg, S) => weg.length >= S.min + 3,
    schleifen: l => l.loesung.some(b => b.c === 'v' && b.n >= 3),
    orientierung: (l, weg) => weg.indexOf('l') >= 0 && weg.indexOf('r') >= 0,
    fehlersuche: () => true
  };
  const FOKUS = Object.keys(TRAINING);

  /* erzeuge(stufe, rng, fokus?) – fokus: eine Fähigkeit aus FOKUS für gezieltes Training */
  function erzeuge(stufe, rng, fokus) {
    const S = STUFEN[Math.max(1, Math.min(10, stufe))], pruefe = TRAINING[fokus];
    const mal = S.mal || fokus === 'schleifen' ? 1 : 0;
    let bestes = null, bestesPasst = false;
    for (let versuch = 0; versuch < 400; versuch++) {
      const g = S.g, mauer = new Array(g * g).fill(0), frei = [];
      for (let i = 0; i < g * g; i++) frei.push(i);
      const plaetze = rng.mische(frei);
      const s = plaetze.pop();
      const r = fokus === 'orientierung' ? rng.wahl([2, 2, 1, 3]) : rng.zahl(0, 3);   // Training: Roboter schaut meist zum Kind
      const l = { stufe, g, mauer, start: { x: s % g, y: Math.floor(s / g), r }, kristalle: [] };
      for (let i = 0; i < S.k; i++) { const p = plaetze.pop(); l.kristalle.push([p % g, Math.floor(p / g)]); }
      for (let i = 0; i < S.m; i++) mauer[plaetze.pop()] = 1;
      const weg = loese(l);
      if (!weg) continue;
      l.optimal = weg.length;
      l.loesung = alsBloecke(weg, mal);
      l.mal = mal;
      l.grenze = fokus === 'schleifen' ? l.loesung.length + 1 : S.grenze ? l.loesung.length + 2 : 0;
      if (fokus) l.fokus = fokus;
      const passt = !pruefe || pruefe(l, weg, S);
      if (passt && weg.length >= S.min) return fertig(l, rng);
      if (!bestes || passt && !bestesPasst || passt === bestesPasst && weg.length > bestes.optimal) { bestes = l; bestesPasst = passt; }
    }
    return fertig(bestes, rng);
  }

  /* Training „Fehler finden“: die beste Lösung mit genau einem typischen Fehler als Startprogramm */
  function fertig(l, rng) {
    if (l.fokus === 'fehlersuche') l.kaputt = kaputtMachen(l, rng);
    return l;
  }
  function kaputtMachen(l, rng) {
    const kopie = () => l.loesung.map(b => ({ c: b.c, n: b.n }));
    const arten = [
      p => { const i = p.findIndex(b => b.c !== 'v'); if (i < 0) return false; p[i].c = p[i].c === 'l' ? 'r' : 'l'; return true; },   // links/rechts vertauscht
      p => { const v = p.filter(b => b.c === 'v'); if (!v.length) return false; const b = rng.wahl(v); b.n = b.n > 1 && rng() < .5 ? b.n - 1 : b.n + 1; return true; },   // verzählt
      p => { if (p.length < 2) return false; p.splice(rng.zahl(0, p.length - 1), 1); return true; },   // Block vergessen
      p => { if (p.length < 2) return false; const i = rng.zahl(0, p.length - 2); const t = p[i]; p[i] = p[i + 1]; p[i + 1] = t; return true; }   // Reihenfolge vertauscht
    ];
    for (let v = 0; v < 40; v++) {
      const p = kopie();
      if (rng.wahl(arten)(p) && p.every(b => b.n <= (l.mal ? MAX_MAL : 1)) && fuehreAus(l, p).ergebnis !== 'geschafft') return p;
    }
    const p = kopie(); p.pop(); return p;
  }

  /* Programm ausführen: liefert jeden Schritt (für die Animation) und das Ergebnis */
  function fuehreAus(l, programm) {
    let x = l.start.x, y = l.start.y, r = l.start.r;
    const offen = l.kristalle.map(k => k[1] * l.g + k[0]);
    const nimm = () => { const i = offen.indexOf(y * l.g + x); if (i >= 0) { offen.splice(i, 1); return 1; } return 0; };
    nimm();
    const schritte = [];
    let bewegungen = 0;
    for (let b = 0; b < programm.length; b++) {
      const { c, n } = programm[b];
      for (let i = 0; i < n; i++) {
        if (c === 'l') r = (r + 3) % 4;
        else if (c === 'r') r = (r + 1) % 4;
        else {
          const nx = x + DX[r], ny = y + DY[r];
          if (!feld(l, nx, ny)) {
            schritte.push({ x, y, r, block: b, crash: { x: nx, y: ny } });
            return { schritte, ergebnis: 'crash', bewegungen: bewegungen + 1, rest: offen.length };
          }
          x = nx; y = ny;
        }
        bewegungen++;
        const sammelt = nimm();
        schritte.push({ x, y, r, block: b, sammelt });
        if (!offen.length) return { schritte, ergebnis: 'geschafft', bewegungen, rest: 0 };
      }
    }
    return { schritte, ergebnis: 'unfertig', bewegungen, rest: offen.length };
  }

  /* Messung für das Denkprofil (Werte 0…1). v = { starts, fehlStarts, bewegungen, bloecke, geschafft }
     Ohne einen einzigen Start wird nichts gemessen. */
  function messung(l, v) {
    if (!v.starts) return {};
    const m = {}, f = Math.min(v.fehlStarts, 3);
    m.planen = v.geschafft ? Math.min(1, l.optimal / v.bewegungen) * [1, .8, .6, .5][f] : 0;
    if (l.mal && v.geschafft) m.schleifen = Math.min(1, l.loesung.length / v.bloecke);
    if (l.start.r !== 0) m.orientierung = v.geschafft ? [1, .6, .4, .3][f] : 0;
    if (l.fokus === 'fehlersuche') m.fehlersuche = v.geschafft ? [1, .7, .4, .3][f] : 0;
    else if (v.fehlStarts) m.fehlersuche = v.geschafft ? [1, .8, .5, .3][f] : 0;
    return m;
  }

  /* Sterne: 3 = so kurz wie der beste Weg (Befehle), 2 = bis 3 mehr, sonst 1 */
  const sterne = (l, bewegungen) => bewegungen <= l.optimal ? 3 : bewegungen <= l.optimal + 3 ? 2 : 1;

  window.DK = window.DK || {};
  window.DK.robo = { STUFEN, MAX_MAL, FOKUS, erzeuge, loese, fuehreAus, alsBloecke, sterne, messung };
})();
