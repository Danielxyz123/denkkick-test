/* =====================================================================
   ROBO-LABOR – Logik (ohne Oberfläche, voll testbar)
   Das Kind programmiert einen Roboter mit Befehlsblöcken (Vor, Links, Rechts, ab Stufe 5 mit ×2…×4),
   damit er alle Energiekristalle einsammelt. Lernziel: planen, in Schritte zerlegen, Schleifen erkennen.
   - erzeuge(stufe, rng): Labor mit Mauern und Kristallen; nur lösbare Labore (Breitensuche)
   - loese(labor): kürzester Weg als Befehlsfolge
   - fuehreAus(labor, programm): Schritt-für-Schritt-Ablauf für die Animation und die Auswertung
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

  function erzeuge(stufe, rng) {
    const S = STUFEN[Math.max(1, Math.min(10, stufe))];
    let bestes = null;
    for (let versuch = 0; versuch < 300; versuch++) {
      const g = S.g, mauer = new Array(g * g).fill(0), frei = [];
      for (let i = 0; i < g * g; i++) frei.push(i);
      const plaetze = rng.mische(frei);
      const s = plaetze.pop();
      const l = { stufe, g, mauer, start: { x: s % g, y: Math.floor(s / g), r: rng.zahl(0, 3) }, kristalle: [] };
      for (let i = 0; i < S.k; i++) { const p = plaetze.pop(); l.kristalle.push([p % g, Math.floor(p / g)]); }
      for (let i = 0; i < S.m; i++) mauer[plaetze.pop()] = 1;
      const weg = loese(l);
      if (!weg) continue;
      l.optimal = weg.length;
      l.loesung = alsBloecke(weg, S.mal);
      l.mal = S.mal;
      l.grenze = S.grenze ? l.loesung.length + 2 : 0;
      if (weg.length >= S.min) return l;
      if (!bestes || weg.length > bestes.optimal) bestes = l;
    }
    return bestes;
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

  /* Sterne: 3 = so kurz wie der beste Weg (Befehle), 2 = bis 3 mehr, sonst 1 */
  const sterne = (l, bewegungen) => bewegungen <= l.optimal ? 3 : bewegungen <= l.optimal + 3 ? 2 : 1;

  window.DK = window.DK || {};
  window.DK.robo = { STUFEN, MAX_MAL, erzeuge, loese, fuehreAus, alsBloecke, sterne };
})();
