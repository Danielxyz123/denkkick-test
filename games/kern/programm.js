/* =====================================================================
   DENKKICK GAMES – Programmier-Baustein für alle Roboterspiele (ohne Oberfläche, voll testbar)
   Ein Spiel beschreibt nur seine Regeln; Suche, Ausführung, Blöcke, Tipp und „Fehler finden“ kommen von hier.
     regeln = {
       befehle: ['l', 'r', …],                 alle Befehle
       schritt(z, c) → { z, art } | { fehler }  ein Befehl auf einen Zustand (Zustände nie verändern!)
       schluessel(z) → Text                     eindeutige Kennung eines Zustands (für die Suche)
       fertig(z) → true | false                 Ziel erreicht?
       einzeln: ['g']                           Befehle, die nie zu ×n zusammengefasst werden
       gegenteil: { l: 'r', r: 'l' }            für typische Fehler („Richtung vertauscht“)
       untergrenze(z) → Zahl                    optional: so viele Befehle fehlen mindestens (nie zu viel schätzen!)
                                                → schnelle A*-Suche statt Breitensuche, Ergebnis gleich kurz
     }
   Programm = [{ c: Befehl, n: Wiederholungen 1…MAX_MAL }, …]
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || {};
  const MAX_MAL = 4, MAX_ZUSTAENDE = 400000;

  const wegBis = (vorher, k) => {
    const weg = [];
    while (vorher.get(k)) { weg.push(vorher.get(k)[1]); k = vorher.get(k)[0]; }
    return weg.reverse();
  };

  /* A*-Suche mit Eimern (Kosten ganzzahlig); bei zulässiger Untergrenze ebenfalls ein kürzester Weg */
  function loeseAStern(start, R, max) {
    const k0 = R.schluessel(start), vorher = new Map([[k0, null]]), kosten = new Map([[k0, 0]]), eimer = [];
    let f = 0;
    const lege = (z, g, k) => {
      const fz = g + R.untergrenze(z);
      (eimer[fz] = eimer[fz] || []).push([z, g, k]);
      if (fz < f) f = fz;
    };
    lege(start, 0, k0);
    while (f < eimer.length) {
      const e = eimer[f];
      if (!e || !e.length) { f++; continue; }
      const [z, g, k] = e.pop();
      if (kosten.get(k) < g) continue;
      if (R.fertig(z)) return wegBis(vorher, k);
      if (vorher.size >= max) return null;
      for (const c of R.befehle) {
        const n = R.schritt(z, c);
        if (n.fehler) continue;
        const kn = R.schluessel(n.z);
        if (kosten.has(kn) && kosten.get(kn) <= g + 1) continue;
        kosten.set(kn, g + 1); vorher.set(kn, [k, c]);
        lege(n.z, g + 1, kn);
      }
    }
    return null;
  }

  /* Kürzester Weg (Breitensuche bzw. A* mit regeln.untergrenze); null, wenn unlösbar oder mehr als max Zustände */
  function loese(start, R, max) {
    max = max || MAX_ZUSTAENDE;
    if (R.fertig(start)) return [];
    if (R.untergrenze) return loeseAStern(start, R, max);
    const vorher = new Map([[R.schluessel(start), null]]);
    let schicht = [start];
    while (schicht.length && vorher.size < max) {
      const neu = [];
      for (const z of schicht) {
        const k0 = R.schluessel(z);
        for (const c of R.befehle) {
          const e = R.schritt(z, c);
          if (e.fehler) continue;
          const k = R.schluessel(e.z);
          if (vorher.has(k)) continue;
          vorher.set(k, [k0, c]);
          if (R.fertig(e.z)) return wegBis(vorher, k);
          neu.push(e.z);
        }
      }
      schicht = neu;
    }
    return null;
  }

  /* Befehlsfolge → Blöcke; mit Schleifen werden gleiche Befehle zusammengefasst (außer R.einzeln) */
  function alsBloecke(weg, mal, R) {
    const einzeln = R && R.einzeln || [], b = [];
    weg.forEach(c => {
      const letzt = b[b.length - 1];
      if (mal && einzeln.indexOf(c) < 0 && letzt && letzt.c === c && letzt.n < MAX_MAL) letzt.n++; else b.push({ c, n: 1 });
    });
    return b;
  }

  /* Programm ausführen: jeder Schritt mit Zustand vorher/nachher (für Animationen) und das Ergebnis */
  function fuehreAus(start, programm, R) {
    let z = start, bewegungen = 0;
    const schritte = [];
    for (let b = 0; b < programm.length; b++) {
      const { c, n } = programm[b];
      for (let i = 0; i < n; i++) {
        const e = R.schritt(z, c);
        bewegungen++;
        if (e.fehler) {
          schritte.push({ vorher: z, z, c, block: b, fehler: e.fehler });
          return { schritte, ergebnis: 'fehler', fehler: e.fehler, bewegungen, z };
        }
        schritte.push({ vorher: z, z: e.z, c, block: b, art: e.art });
        z = e.z;
        if (R.fertig(z)) return { schritte, ergebnis: 'geschafft', bewegungen, z };
      }
    }
    return { schritte, ergebnis: 'unfertig', bewegungen, z };
  }

  /* Tipp: nächster Block ab dem Stand nach dem bisherigen Programm (auch nach Umwegen) */
  function tipp(start, programm, R, optimal, mal) {
    const lauf = fuehreAus(start, programm, R);
    if (lauf.ergebnis === 'fehler') return { fehlerBlock: lauf.schritte[lauf.schritte.length - 1].block, fehler: lauf.fehler };
    if (lauf.ergebnis === 'geschafft') return { fertig: true };
    const weg = loese(lauf.z, R);
    if (!weg) return { sackgasse: true };
    return { block: alsBloecke(weg, mal, R)[0], umweg: lauf.bewegungen + weg.length > optimal };
  }

  /* Training „Fehler finden“: Lösung mit genau einem typischen Fehler, der das Ziel verfehlt */
  function kaputtMachen(loesung, start, R, mal, rng) {
    const kopie = () => loesung.map(b => ({ c: b.c, n: b.n }));
    const drehbar = p => p.filter(b => R.gegenteil && R.gegenteil[b.c]);
    const mehrbar = p => p.filter(b => (R.einzeln || []).indexOf(b.c) < 0);
    const arten = [
      p => { const f = drehbar(p); if (!f.length) return false; const b = rng.wahl(f); b.c = R.gegenteil[b.c]; return true; },   // Richtung vertauscht
      p => { const f = mehrbar(p); if (!f.length) return false; const b = rng.wahl(f); b.n = b.n > 1 && rng() < .5 ? b.n - 1 : b.n + 1; return true; },   // verzählt
      p => { if (p.length < 2) return false; p.splice(rng.zahl(0, p.length - 1), 1); return true; },   // Block vergessen
      p => { if (p.length < 2) return false; const i = rng.zahl(0, p.length - 2); const t = p[i]; p[i] = p[i + 1]; p[i + 1] = t; return true; }   // Reihenfolge vertauscht
    ];
    for (let v = 0; v < 40; v++) {
      const p = kopie();
      if (rng.wahl(arten)(p) && p.every(b => b.n <= (mal ? MAX_MAL : 1)) && fuehreAus(start, p, R).ergebnis !== 'geschafft') return p;
    }
    const p = kopie(); p.pop(); return p;
  }

  /* Gemeinsame Wertung: Sterne und Abzug für Fehlstarts */
  const sterne = (optimal, bewegungen) => bewegungen <= optimal ? 3 : bewegungen <= optimal + 3 ? 2 : 1;
  const abzug = (fehlStarts, stufen) => stufen[Math.min(fehlStarts, 3)];

  /* Messung der Grundfähigkeiten aller Programmierspiele (Spiele ergänzen eigene) */
  function grundmessung(a, v) {
    if (!v.starts) return null;
    const m = {};
    m.planen = v.geschafft ? Math.min(1, a.optimal / v.bewegungen) * abzug(v.fehlStarts, [1, .8, .6, .5]) : 0;
    if (a.mal && v.geschafft) m.schleifen = Math.min(1, a.loesung.length / v.bloecke);
    if (a.fokus === 'fehlersuche') m.fehlersuche = v.geschafft ? abzug(v.fehlStarts, [1, .7, .4, .3]) : 0;
    else if (v.fehlStarts) m.fehlersuche = v.geschafft ? abzug(v.fehlStarts, [1, .8, .5, .3]) : 0;
    return m;
  }

  DK.programm = { MAX_MAL, loese, alsBloecke, fuehreAus, tipp, kaputtMachen, sterne, abzug, grundmessung };
})();
