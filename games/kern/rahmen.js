/* =====================================================================
   DENKKICK GAMES – Rahmen für alle Spiele
   - Spiele melden sich mit DK.spiel({ id, titel, ... }) an
   - Altersgruppe (Entdecker 6–8, Knobler 9–11, Strategen 12–16) bestimmt Start- und Höchststufe
   - Adaptive Stufe je Spiel: 2× in Folge gut gelöst → +1, 2× abgebrochen → −1
   - Speicher nur lokal (localStorage); Anbindung ans Elternkonto folgt nach dem Prototyp
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || {};
  const SCHLUESSEL = 'denkkick-games-v1';

  DK.GRUPPEN = {
    entdecker: { name: 'Entdecker', alter: '6–8', start: 1, max: 4, tages: 2 },
    knobler: { name: 'Knobler', alter: '9–11', start: 3, max: 7, tages: 5 },
    strategen: { name: 'Strategen', alter: '12–16', start: 5, max: 10, tages: 8 }
  };

  const spiele = [];
  DK.spiel = def => { spiele.push(def); return def; };
  DK.spiele = () => spiele.slice();

  function laden() {
    try { const d = JSON.parse(localStorage.getItem(SCHLUESSEL)); if (d && typeof d === 'object') return d; } catch (e) { /* defekt → neu */ }
    return { gruppe: 'knobler', spiele: {} };
  }
  let daten = laden();
  const speichern = () => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(daten)); } catch (e) { /* voll/privat */ } };

  DK.gruppe = () => DK.GRUPPEN[daten.gruppe] ? daten.gruppe : 'knobler';
  DK.gruppeSetzen = g => { if (DK.GRUPPEN[g]) { daten.gruppe = g; speichern(); } };

  /* Stand eines Spiels; Stufe immer innerhalb der Grenzen der Altersgruppe */
  DK.stand = id => {
    const gr = DK.GRUPPEN[DK.gruppe()];
    const s = daten.spiele[id] = Object.assign({ stufe: gr.start, serie: 0, abbrueche: 0, geloest: 0, tages: '' }, daten.spiele[id]);
    if (!s.geloest) s.stufe = gr.start;                 // noch nichts gelöst: Start der gewählten Altersgruppe
    s.stufe = Math.max(1, Math.min(gr.max, s.stufe));
    return s;
  };

  /* Ergebnis einer freien Runde melden → neue Stufe.
     gut = gelöst ohne Tipp und mit mindestens 2 Sternen */
  DK.ergebnis = (id, art) => {
    const s = DK.stand(id), gr = DK.GRUPPEN[DK.gruppe()];
    let wechsel = 0;
    if (art === 'gut' || art === 'geloest') {
      s.geloest++; s.abbrueche = 0;
      s.serie = art === 'gut' ? s.serie + 1 : 0;
      if (s.serie >= 2 && s.stufe < gr.max) { s.stufe++; s.serie = 0; wechsel = 1; }
    } else if (art === 'abbruch') {
      s.serie = 0; s.abbrueche++;
      if (s.abbrueche >= 2 && s.stufe > 1) { s.stufe--; s.abbrueche = 0; wechsel = -1; }
    }
    speichern();
    return wechsel;
  };

  /* Eigener Speicherbereich für Kern-Erweiterungen (z. B. faehigkeiten.js); danach DK.speichern() */
  DK.bereich = name => { if (!daten[name] || typeof daten[name] !== 'object') daten[name] = {}; return daten[name]; };
  DK.speichern = speichern;

  DK.tagesGeloest = id => DK.stand(id).tages === DK.heute();
  DK.tagesMerken = id => { DK.stand(id).tages = DK.heute(); speichern(); };

  /* Nur für Tests */
  DK._zuruecksetzen = () => { daten = { gruppe: 'knobler', spiele: {} }; speichern(); };
})();
