/* =====================================================================
   DENKKICK GAMES – Zufall mit Startwert (Seed)
   Gleicher Startwert → gleiches Rätsel. So entsteht das „Rätsel des Tages“ aus dem Datum,
   für alle Geschwister gleich, ohne Server.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || {};

  /* Text → 32-Bit-Zahl (FNV-1a) */
  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* Zufallsquelle (mulberry32) mit Helfern */
  function zufall(seed) {
    let s = (typeof seed === 'string' ? hash(seed) : seed) >>> 0;
    const r = () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    r.zahl = (a, b) => a + Math.floor(r() * (b - a + 1));
    r.wahl = liste => liste[Math.floor(r() * liste.length)];
    r.mische = liste => { const l = liste.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const x = l[i]; l[i] = l[j]; l[j] = x; } return l; };
    return r;
  }

  /* Datum als JJJJ-MM-TT in Ortszeit (Tageswechsel um Mitternacht beim Kind) */
  function heute(d) {
    d = d || new Date();
    const zwei = n => (n < 10 ? '0' : '') + n;
    return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate());
  }

  DK.zufall = zufall;
  DK.hash = hash;
  DK.heute = heute;
})();
