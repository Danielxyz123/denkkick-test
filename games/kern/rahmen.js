/* =====================================================================
   DENKKICK GAMES – Rahmen für alle Spiele
   - Spiele melden sich mit DK.spiel({ id, titel, ... }) an
   - Altersgruppe (Entdecker 6–8, Knobler 9–11, Strategen 12–16) bestimmt Start- und Höchststufe
   - Adaptive Stufe je Spiel: 2× in Folge gut gelöst → +1, 2× abgebrochen → −1
   - Speicher: DK.anbinden({ holen, sichern }) – im Spiel ist das der Spielstand des Kindes
     (games/kern/spiel.js: Profil-Feld p.dk, Abgleich übers Elternkonto). Ohne Anbindung (Tests):
     ein Objekt im Arbeitsspeicher.
   Aufbau von DK.daten(): { gruppe?, spiele: { id: { stufe, serie, abbrueche, geloest, tages } }, faehigkeiten: {…} }
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || {};

  DK.GRUPPEN = {
    entdecker: { name: 'Entdecker', alter: '6–8', start: 1, max: 4, tages: 2 },
    knobler: { name: 'Knobler', alter: '9–11', start: 3, max: 7, tages: 5 },
    strategen: { name: 'Strategen', alter: '12–16', start: 5, max: 10, tages: 8 }
  };
  /* Altersgruppe aus der Klasse, solange die Eltern keine feste gewählt haben */
  DK.gruppeAusKlasse = k => k <= 2 ? 'entdecker' : k <= 5 ? 'knobler' : 'strategen';

  const spiele = [];
  DK.spiel = def => { spiele.push(def); return def; };
  DK.spiele = () => spiele.slice();

  /* ---------- Speicher ---------- */
  let fluechtig = {};
  let quelle = { holen: () => fluechtig, sichern: () => {}, klasse: () => 3 };
  DK.anbinden = q => { quelle = q; };
  DK.daten = () => {
    const d = quelle.holen();
    if (!d.spiele || typeof d.spiele !== 'object') d.spiele = {};
    return d;
  };
  DK.speichern = () => quelle.sichern();

  DK.gruppe = () => { const g = DK.daten().gruppe; return DK.GRUPPEN[g] ? g : DK.gruppeAusKlasse(quelle.klasse ? quelle.klasse() : 3); };
  DK.gruppeSetzen = g => { if (DK.GRUPPEN[g]) { DK.daten().gruppe = g; DK.speichern(); } };

  /* Stand eines Spiels; Stufe immer innerhalb der Grenzen der Altersgruppe */
  DK.stand = id => {
    const gr = DK.GRUPPEN[DK.gruppe()], sp = DK.daten().spiele;
    const s = sp[id] = Object.assign({ stufe: gr.start, serie: 0, abbrueche: 0, geloest: 0, tages: '' }, sp[id]);
    if (!s.geloest) s.stufe = gr.start;                 // noch nichts gelöst: Start der gewählten Altersgruppe
    s.stufe = Math.max(1, Math.min(gr.max, s.stufe));
    return s;
  };

  /* Ergebnis einer freien Runde melden → Stufenwechsel (+1, −1 oder 0).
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
    DK.speichern();
    return wechsel;
  };

  DK.tagesGeloest = id => DK.stand(id).tages === DK.heute();
  DK.tagesMerken = id => { DK.stand(id).tages = DK.heute(); DK.speichern(); };

  /* Nur für Tests: frischer Speicher im Arbeitsspeicher */
  DK._zuruecksetzen = () => { fluechtig = {}; quelle = { holen: () => fluechtig, sichern: () => {}, klasse: () => 3 }; };
})();
