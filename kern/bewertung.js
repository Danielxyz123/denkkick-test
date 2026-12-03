// @ts-check
/// <reference path="typen.d.ts" />
/* =====================================================================
   DENKKICK – Bewertung in zwei Säulen (gemeinsamer Kern, ohne Oberfläche, deterministisch)
     Säule Schulstoff      aus ZZ.lernstand (Quote, Stufe, Status, Trend) + Lehrplan der Fächer (DK.fach):
                           „fällig laut Lehrplan“ für Klasse, Schulform und Quartal des Kindes
     Säule Denkfähigkeiten aus ZZ.denkprofil (Wert 0–100, Sicherheit 0–1, Trend)
   → eine gemeinsame Empfehlung „Heute dran“ (höchstens GRENZEN.heuteDran Einträge, beide Säulen gemischt).
   Braucht: kern/klasse.js, kern/fach.js; optional kern/lernstand.js (+ engine), kern/denkprofil.js.

   DK.bewertung.auswerten(profil, { jetzt, faecher?, lernstand?, auftraege?, anzahl? })
     jetzt      Pflicht (ms) – keine versteckte Uhr, gleiche Eingabe = gleiches Ergebnis
     faecher    Standard: DK.fach.fuer(profil)
     lernstand  fertige Auswertung von ZZ.lernstand.analysieren (sonst wird sie hier gerechnet)
     auftraege  Ziele der Eltern [{ art: 'modul' | 'faehigkeit', id }] – stehen in „Heute dran“ immer vorn
                (auch nicht fällige/ungemessene); unbekannte oder abgeschaltete → auftraegeNichtErfuellbar
   Alle Schwellen stehen in GRENZEN.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || /** @type {DKNamensraum} */ ({});
  /* Typen (Bewertung, BewertungOptionen, SchulstoffModul, Denkfaehigkeit, HeuteDran, Trend …): kern/typen.d.ts */

  const GRENZEN = Object.freeze({
    heuteDran: 3,          // so viele Einträge in „Heute dran“
    sicherVoll: 10,        // so viele Messungen, dann ist ein Denkfähigkeits-Wert ganz sicher (1)
    denkenSchwach: 60,     // Wert darunter: Denkfähigkeit lohnt Training
    trendPunkte: 8,        // so viele Punkte Unterschied (0–100), damit ein Denk-Trend zählt
    trendRunden: 6,        // Messungen je Spiel, damit ein Denk-Trend gerechnet wird
    vergessenTage: 21      // so lange nicht geübt → auffrischen
  });

  const runde = (/** @type {number} */ x) => Math.round(x * 1000) / 1000;
  const istObjekt = (/** @type {unknown} */ x) => !!x && typeof x === 'object' && !Array.isArray(x);
  /** @param {{ delta: number } | null | undefined} t @returns {Trend} */
  const richtung = t => !t || typeof t.delta !== 'number' ? null : t.delta > 0 ? 'besser' : t.delta < 0 ? 'schlechter' : 'gleich';
  const mittel = (/** @type {number[]} */ l) => l.reduce((a, b) => a + b, 0) / l.length;

  /* ---------- Säule Schulstoff ---------- */
  /**
   * @param {KindProfil} profil
   * @param {Fach[]} faecher  nur Säule Schulstoff
   * @param {LernstandErgebnis | null} ls  Ergebnis von ZZ.lernstand.analysieren oder null
   * @param {ModulFilter} kind
   * @returns {Bewertung['schulstoff']}
   */
  function schulstoff(profil, faecher, ls, kind) {
    /** @type {Object<string, string>} */
    const fachVon = {};
    /** @type {Object<string, boolean>} */
    const faellig = {};
    faecher.forEach(f => {
      f.module.forEach(m => { if (!fachVon[m.id]) fachVon[m.id] = f.id; });
      DK.fach.faellige(f, kind).forEach(m => { faellig[m.id] = true; });
    });
    /** @type {SchulstoffModul[]} */
    const module = [];
    const gesehen = /** @type {Object<string, boolean>} */ ({});
    /** @type {LernstandModul[]} */
    const gelernt = (ls && ls.module) || [];
    gelernt.forEach(x => {
      const fach = fachVon[x.id] || null;
      gesehen[x.id] = true;
      module.push({ id: x.id, titel: x.titel, fach, bereich: x.bereich || '', n: x.n || 0,
        quote: typeof x.quote === 'number' ? runde(x.quote) : null, stufe: x.stufe || 0, maxStufe: x.maxStufe || null,
        status: x.status || 'offen', trend: richtung(x.trend),
        faellig: fach ? !!faellig[x.id] : !!x.faellig, abgeschaltet: !!x.abgeschaltet,
        zuletztTage: typeof x.zuletztTage === 'number' ? x.zuletztTage : null });
    });
    // fällige Module angemeldeter Fächer, die die Auswertung (noch) nicht kennt
    /** @type {Record<string, boolean>} */
    const wahl = profil.modulWahl && istObjekt(profil.modulWahl) ? profil.modulWahl : {};
    faecher.forEach(f => f.module.forEach(m => {
      if (gesehen[m.id] || !faellig[m.id]) return;
      gesehen[m.id] = true;
      module.push({ id: m.id, titel: m.titel, fach: f.id, bereich: m.bereich, n: 0, quote: null, stufe: 0, maxStufe: null,
        status: 'offen', trend: null, faellig: true, abgeschaltet: wahl[m.id] === false, zuletztTage: null });
    }));
    const zusammen = faecher.map(f => {
      const ms = module.filter(m => m.fach === f.id && m.faellig);
      const zaehle = (/** @type {string[]} */ st) => ms.filter(m => st.indexOf(m.status) >= 0).length;
      return { id: f.id, name: f.name, faellig: ms.length, sicher: zaehle(['sicher', 'gut']), ueben: zaehle(['ueben', 'schwer']), offen: zaehle(['offen', 'wenig']) };
    });
    return { hatDaten: module.some(m => m.n > 0), faecher: zusammen, module };
  }

  /* ---------- Säule Denkfähigkeiten ---------- */
  /**
   * Trend einer Fähigkeit: je Spiel die letzten 3 Messungen gegen die davor, gemittelt über die Spiele.
   * @param {DenkDaten | null | undefined} dk @param {string} id @returns {Trend}
   */
  function denkTrend(dk, id) {
    /** @type {Record<string, Record<string, number[]>>} */
    const s = dk && istObjekt(dk.faehigkeiten) ? dk.faehigkeiten : {};
    /** @type {number[]} */
    const deltas = [];
    Object.keys(s).sort().forEach(sp => {
      /** @type {number[]} */
      const l = istObjekt(s[sp]) && Array.isArray(s[sp][id]) ? s[sp][id].filter(v => typeof v === 'number') : [];
      if (l.length < GRENZEN.trendRunden) return;
      deltas.push(mittel(l.slice(-3)) - mittel(l.slice(0, -3)));
    });
    if (!deltas.length) return null;
    const d = mittel(deltas);
    return d >= GRENZEN.trendPunkte ? 'besser' : d <= -GRENZEN.trendPunkte ? 'schlechter' : 'gleich';
  }

  /** @param {KindProfil} profil @param {Fach[]} faecher nur Säule Denken @returns {Bewertung['denken']} */
  function denken(profil, faecher) {
    const DP = window.ZZ && window.ZZ.denkprofil;
    if (!DP) return { hatDaten: false, faehigkeiten: [] };
    const p = DP.profil(profil.dk);
    /** @type {Object<string, string>} */
    const fachVon = {};
    faecher.forEach(f => f.messen.faehigkeiten.forEach(x => { if (!fachVon[x]) fachVon[x] = f.id; }));
    /** @type {Denkfaehigkeit[]} */
    const faehigkeiten = Object.keys(DP.FAEHIGKEITEN).filter(id => p[id].runden > 0 || fachVon[id]).map(id => ({
      id, name: DP.FAEHIGKEITEN[id].name, wert: p[id].wert, runden: p[id].runden,
      sicherheit: p[id].wert === null ? 0 : runde(Math.min(1, p[id].runden / GRENZEN.sicherVoll)),
      trend: denkTrend(profil.dk, id), fach: fachVon[id] || null
    }));
    return { hatDaten: faehigkeiten.some(f => f.wert !== null), faehigkeiten };
  }

  /* ---------- Heute dran ---------- */
  /**
   * @param {Bewertung['schulstoff']} S
   * @param {Bewertung['denken']} D
   * @param {Auftrag[]} auftraege
   * @param {number} anzahl
   * @param {Fach[]} faecher  alle Fächer des Kindes (für Titel von Aufträgen)
   * @returns {{ liste: HeuteDran[], nichtErfuellbar: NichtErfuellbar[] }}
   */
  function heuteDran(S, D, auftraege, anzahl, faecher) {
    /** @type {HeuteDran[]} */
    const k = [];
    /** @type {NichtErfuellbar[]} */
    const nicht = [];
    /** @type {Object<string, boolean>} */
    const erledigt = {};
    const schluessel = (/** @type {string} */ art, /** @type {string} */ id) => art + ':' + id;
    const auftrag = (/** @type {string} */ art, /** @type {string} */ id) => {
      for (let i = 0; i < auftraege.length; i++) if (auftraege[i].art === art && auftraege[i].id === id) return i;
      return -1;
    };
    S.module.forEach(m => {
      const a = auftrag('modul', m.id);
      if (a >= 0) erledigt[schluessel('modul', m.id)] = true;
      if (m.abgeschaltet) { if (a >= 0) nicht.push({ art: 'modul', id: m.id, grund: 'abgeschaltet' }); return; }
      /** @type {[HeuteDran['grund'], string, number] | null} */
      let w = null;
      if (a >= 0) w = ['auftrag', 'Ziel der Eltern', 10 - a * 0.01];
      else if (m.status === 'schwer' || m.status === 'ueben') {
        let g = m.status === 'schwer' ? 1.5 : 1.2;
        if (m.faellig) g += 0.3;
        if (m.trend === 'schlechter') g += 0.2;
        if (m.trend === 'besser') g *= 0.6;
        w = ['schwaeche', 'braucht noch Übung', g];
      } else if (m.faellig && (m.status === 'offen' || m.status === 'wenig')) w = ['neu', 'jetzt im Unterricht dran', 0.8];
      else if (m.faellig && m.zuletztTage !== null && m.zuletztTage >= GRENZEN.vergessenTage && m.status !== 'sicher' && m.trend !== 'besser') w = ['auffrischen', 'länger nicht geübt', 0.6];
      if (w) k.push({ saeule: 'schulstoff', art: 'modul', id: m.id, titel: m.titel, fach: m.fach, grund: w[0], text: w[1], gewicht: runde(w[2]) });
    });
    D.faehigkeiten.forEach(f => {
      const a = auftrag('faehigkeit', f.id);
      if (a >= 0) erledigt[schluessel('faehigkeit', f.id)] = true;
      /** @type {[HeuteDran['grund'], string, number] | null} */
      let w = null;
      if (a >= 0) w = ['auftrag', 'Ziel der Eltern', 10 - a * 0.01];
      else if (f.wert !== null && f.wert < GRENZEN.denkenSchwach) {
        w = ['schwaeche', 'kann noch wachsen', 0.8 + 0.7 * (GRENZEN.denkenSchwach - f.wert) / GRENZEN.denkenSchwach + (f.trend === 'schlechter' ? 0.2 : 0)];
      } else if (f.wert === null && f.fach) w = ['ausprobieren', 'noch nicht gemessen', 0.4];
      if (w) k.push({ saeule: 'denken', art: 'faehigkeit', id: f.id, titel: f.name, fach: f.fach, grund: w[0], text: w[1], gewicht: runde(w[2]) });
    });
    // Aufträge ohne Eintrag (noch nicht fällig, nie geübt, ungemessen): trotzdem aufnehmen oder als nicht erfüllbar melden
    auftraege.forEach((x, i) => {
      if (erledigt[schluessel(x.art, x.id)]) return;
      erledigt[schluessel(x.art, x.id)] = true;
      const gewicht = runde(10 - i * 0.01);
      if (x.art === 'modul') {
        const fach = faecher.filter(f => f.module.some(m => m.id === x.id))[0];
        /** @type {ReadonlyArray<{ id: string, titel: string }>} */
        const kandidaten = fach ? fach.module : (window.ZZ && Array.isArray(window.ZZ.module) ? window.ZZ.module : []);
        const m = kandidaten.filter(y => y.id === x.id)[0];
        if (!m) { nicht.push({ art: 'modul', id: x.id, grund: 'unbekannt' }); return; }
        k.push({ saeule: fach ? fach.saeule : 'schulstoff', art: 'modul', id: x.id, titel: m.titel, fach: fach ? fach.id : null, grund: 'auftrag', text: 'Ziel der Eltern', gewicht });
      } else {
        const DP = window.ZZ && window.ZZ.denkprofil;
        const def = DP && Object.prototype.hasOwnProperty.call(DP.FAEHIGKEITEN, x.id) ? DP.FAEHIGKEITEN[x.id] : null;
        if (!def) { nicht.push({ art: 'faehigkeit', id: x.id, grund: 'unbekannt' }); return; }
        const fach = faecher.filter(f => f.saeule === 'denken' && f.messen.faehigkeiten.indexOf(x.id) >= 0)[0];
        k.push({ saeule: 'denken', art: 'faehigkeit', id: x.id, titel: def.name, fach: fach ? fach.id : null, grund: 'auftrag', text: 'Ziel der Eltern', gewicht });
      }
    });
    k.sort((a, b) => b.gewicht - a.gewicht || (a.saeule < b.saeule ? -1 : a.saeule > b.saeule ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const wahl = k.slice(0, Math.max(anzahl, k.filter(x => x.grund === 'auftrag').length));   // Aufträge fallen nie heraus
    // beide Säulen zeigen: fehlt eine, ersetzt ihr bester Eintrag den letzten, der kein Auftrag ist
    if (anzahl >= 2) ['schulstoff', 'denken'].forEach(s => {
      if (wahl.some(x => x.saeule === s)) return;
      const beste = k.filter(x => x.saeule === s)[0];
      if (!beste) return;
      for (let i = wahl.length - 1; i >= 0; i--) {
        const andere = wahl[i].saeule;
        if (wahl[i].grund !== 'auftrag' && wahl.filter(x => x.saeule === andere).length > 1) { wahl[i] = beste; break; }
      }
    });
    nicht.sort((a, b) => auftrag(a.art, a.id) - auftrag(b.art, b.id));          // Reihenfolge der Aufträge
    return { liste: wahl, nichtErfuellbar: nicht };
  }

  /**
   * Gesamtauswertung eines Kindes in zwei Säulen mit „Heute dran“.
   * @param {KindProfil} profil Kinderprofil (klasse, schulform, quartal?, stand, modulWahl, dk …)
   * @param {BewertungOptionen} opt
   * @returns {Bewertung}
   */
  function auswerten(profil, opt) {
    if (!opt || typeof opt.jetzt !== 'number' || !isFinite(opt.jetzt)) throw new TypeError('DK.bewertung.auswerten: jetzt (ms) fehlt');
    if (!istObjekt(profil)) throw new TypeError('DK.bewertung.auswerten: profil fehlt');
    const jetzt = opt.jetzt, KL = DK.klasse;
    const klasse = KL.gueltigeKlasse(profil.klasse) ? profil.klasse : 1;
    const schulform = KL.schulformNoetig(klasse) && KL.gueltigeSchulform(profil.schulform) ? profil.schulform : null;
    const quartal = KL.quartalVon(profil, jetzt);
    /** @type {ModulFilter} */
    const kind = { klasse, schulform, quartal };
    const faecher = Array.isArray(opt.faecher) ? opt.faecher : DK.fach.fuer(kind);
    let ls = opt.lernstand || null;
    if (!ls && window.ZZ && window.ZZ.lernstand && window.ZZ.module) {
      // Quartal fest mitgeben, damit die Auswertung nicht von der Uhr des Geräts abhängt
      ls = window.ZZ.lernstand.analysieren(Object.assign({}, profil, { klasse, quartal }), { jetzt });
    }
    const S = schulstoff(profil, faecher.filter(f => f.saeule === 'schulstoff'), ls, kind);
    const D = denken(profil, faecher.filter(f => f.saeule === 'denken'));
    const auftraege = Array.isArray(opt.auftraege) ? opt.auftraege.filter(a => a && (a.art === 'modul' || a.art === 'faehigkeit') && typeof a.id === 'string') : [];
    const anzahl = typeof opt.anzahl === 'number' && opt.anzahl >= 0 ? Math.floor(opt.anzahl) : GRENZEN.heuteDran;
    const h = heuteDran(S, D, auftraege, anzahl, faecher);
    return { jetzt, klasse, schulform, quartal, schulstoff: S, denken: D, heuteDran: h.liste, auftraegeNichtErfuellbar: h.nichtErfuellbar };
  }

  DK.bewertung = { GRENZEN, auswerten, denkTrend };
})();
