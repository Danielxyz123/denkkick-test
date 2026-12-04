// @ts-check
/// <reference path="typen.d.ts" />
/* =====================================================================
   DENKKICK – Bewertung in zwei Säulen (gemeinsamer Kern, ohne Oberfläche, deterministisch)
     Säule Schulstoff      aus ZZ.lernstand (Quote, Stufe, Status, Trend) + Lehrplan der Fächer (DK.fach):
                           „fällig laut Lehrplan“ für Klasse, Schulform und Quartal des Kindes
     Säule Denkfähigkeiten aus ZZ.denkprofil (Wert 0–100 erst mit Urteil, Sicherheit 0–1, Trend)
   → eine gemeinsame Empfehlung „Heute dran“ nach der Platzregel (fachlich mit lehrer-mathe abgestimmt):
       Aufträge der Eltern   höchstens 2 Plätze am Tag; bei 3 Aufträgen im Wechsel, mehr als 3 → „zuviele“
       Platz 1               Schwäche (Schulstoff)
       Platz 2               Wiederholung aus der Lernkartei, „weiter“ oder „auffrischen“
                             (eine fällige Wiederholung behält ihren Platz, auch neben 2 Aufträgen)
       Platz 3               neues Thema oder Denken
       höchstens 2 Schwächen; Denken vor „neu“, wenn die letzte Denk-Messung ≥ 7 Tage her ist; Denk-Wert unter 50:
       jeden Tag, Platz 3 im Wechsel mit „neu“. Wiederholungen nur mit opt.wiederholenAktiv (Lernkartei an).
   Dringlichkeit einer Schwäche kommt allein aus ZZ.lernstand.bedarf.
   Braucht: kern/klasse.js, kern/fach.js; optional kern/lernstand.js (+ engine), kern/denkprofil.js, kern/wiederholen.js.

   DK.bewertung.auswerten(profil, { jetzt, faecher?, lernstand?, auftraege?, anzahl? })
     jetzt      Pflicht (ms) – keine versteckte Uhr, gleiche Eingabe = gleiches Ergebnis
     faecher    Standard: DK.fach.fuer(profil)
     lernstand  fertige Auswertung von ZZ.lernstand.analysieren (sonst wird sie hier gerechnet)
     wiederholenAktiv  Lernkartei aktiv (ZZ.wiederholen.aktiv(regel)); fehlt → keine Wiederholungen, „sicher“ nach Ersatzregel
     auftraege  Ziele der Eltern [{ art: 'modul' | 'faehigkeit', id }] (auch nicht fällige/ungemessene);
                unbekannte, abgeschaltete oder zu viele → auftraegeNichtErfuellbar
   Ergebnis: schulstoff, denken, heuteDran (Platzregel), kandidaten (alle Vorschläge, sortiert), auftraegeNichtErfuellbar.
   Alle Schwellen und Gewichte stehen in GRENZEN.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || /** @type {DKNamensraum} */ ({});
  /* Typen (Bewertung, BewertungOptionen, SchulstoffModul, Denkfaehigkeit, HeuteDran, Trend …): kern/typen.d.ts */

  const GRENZEN = Object.freeze({
    heuteDran: 3,          // so viele Plätze in „Heute dran“ (kurze Einheit, ein Kind schafft 3 Themen)
    // Denk-Urteil: erst nach genug Messungen an mehreren Tagen (ein Tag kann Tagesform sein)
    denkUrteilRunden: 6,   // mindestens so viele Runden …
    denkUrteilTage: 2,     // … an so vielen verschiedenen Tagen, sonst kein Wert (null)
    sicherVoll: 10,        // so viele Messungen, dann ist ein Denkfähigkeits-Wert ganz sicher (1)
    denkSchwach: 50,       // Wert darunter: Schwäche (absolut)
    denkAbstand: 15,       // oder so viele Punkte unter dem eigenen Mittel aller beurteilten Fähigkeiten
    trendRunden: 10,       // Messungen je Spiel, damit ein Denk-Trend gerechnet wird …
    trendFenster: 5,       // … die letzten 5 gegen die 5 davor
    trendPunkte: 12,       // so viele Punkte Unterschied (0–100), damit ein Denk-Trend zählt (Messungen streuen stark)
    vergessenTage: 21,     // so lange nicht geübt → auffrischen
    // Gewichte (höher = dringender); Schwächen: ZZ.lernstand.bedarf, Aufträge: 10
    wiederholen: 1.0,      // fällige Wiederholung der Lernkartei: Vergessen vorbeugen geht vor Neuem
    weiter: 0.9,           // fälliges Thema im Aufbau / läuft gut: dranbleiben, bis es sitzt
    auffrischen: 0.9,      // fälliges Thema lange nicht geübt (gleicher Platz wie „weiter“)
    neu: 0.8,              // fällig laut Lehrplan, noch nicht geübt
    neuSchulstart: 0.5,    // dasselbe in den ersten Schulwochen: erst Wiederholen, Neues „kommt bald dran“
    ausprobieren: 0.4,     // Denkfähigkeit noch ohne Urteil
    schulstartBis: [9, 15],// Schulstart = 1.8. bis 15.9. (Monat, Tag)
    // Platzregel
    maxSchwaechen: 2,      // mehr Schwächen auf einmal entmutigen
    maxAuftraegeTag: 2,    // Aufträge belegen höchstens 2 der 3 Plätze, damit Eigenes bleibt
    maxAuftraege: 3,       // mehr Aufträge gleichzeitig nimmt die Bewertung nicht an
    denkTage: 7,           // Denken ist wieder dran, wenn die letzte Denk-Messung so viele Tage her ist
                           // (nie gemessen: an 1 von 7 Tagen, je Kind versetzt)
    denkSchwachTaeglich: 50 // Denk-Wert darunter: jeden Tag dran (Platz 3 im Wechsel mit „neu“)
  });

  const KIND_TEXT = Object.freeze({
    auftrag: 'Extra-Auftrag', schwaeche: 'Trainieren', wiederholen: 'Weißt du es noch?', weiter: 'Weiter so',
    auffrischen: 'Auffrischen', neu: 'Neues Thema', ausprobieren: 'Ausprobieren'
  });

  const runde = (/** @type {number} */ x) => Math.round(x * 1000) / 1000;
  const istObjekt = (/** @type {unknown} */ x) => !!x && typeof x === 'object' && !Array.isArray(x);
  /** @param {{ delta: number } | null | undefined} t @returns {Trend} */
  const richtung = t => !t || typeof t.delta !== 'number' ? null : t.delta > 0 ? 'besser' : t.delta < 0 ? 'schlechter' : 'gleich';
  const mittel = (/** @type {number[]} */ l) => l.reduce((a, b) => a + b, 0) / l.length;
  const zwei = (/** @type {number} */ n) => String(n).padStart(2, '0');
  /** Ortszeit-Tag von jetzt: Text YYYY-MM-DD, laufende Tagesnummer, Monat/Tag @param {number} jetzt */
  function kalender(jetzt) {
    const d = new Date(jetzt);
    return { tag: d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()),
      nummer: Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), monat: d.getMonth() + 1, tagImMonat: d.getDate() };
  }
  /** Versatz je Kind (0–6): verteilt nie gemessene Kinder über die Woche @param {unknown} id */
  function denkVersatz(id) {
    const s = typeof id === 'string' ? id : '';
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return h % GRENZEN.denkTage;
  }

  /** Tagesnummer der letzten Denk-Messung (alle Spiele und Fähigkeiten) oder null @param {DenkDaten | null | undefined} dk */
  function letzteDenkMessung(dk) {
    /** @type {Record<string, Record<string, string[]>>} */
    const m = dk && istObjekt(dk.messtage) ? dk.messtage : {};
    /** @type {number | null} */
    let letzte = null;
    Object.keys(m).forEach(sp => {
      if (!istObjekt(m[sp])) return;
      Object.keys(m[sp]).forEach(f => (Array.isArray(m[sp][f]) ? m[sp][f] : []).forEach(t => {
        const x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof t === 'string' ? t : '');
        if (!x) return;
        const n = Math.round(Date.UTC(Number(x[1]), Number(x[2]) - 1, Number(x[3])) / 864e5);
        if (letzte === null || n > letzte) letzte = n;
      }));
    });
    return letzte;
  }

  /* ---------- Säule Schulstoff ---------- */
  /**
   * @param {KindProfil} profil
   * @param {Fach[]} faecher  nur Säule Schulstoff
   * @param {LernstandErgebnis | null} ls  Ergebnis von ZZ.lernstand.analysieren oder null
   * @param {ModulFilter} kind
   * @returns {Bewertung['schulstoff']}
   */
  function schulstoff(profil, faecher, ls, kind) {
    /** @type {Object<string, Fach>} */
    const fachVon = {};
    /** @type {Object<string, boolean>} */
    const faellig = {};
    faecher.forEach(f => {
      f.module.forEach(m => { if (!fachVon[m.id]) fachVon[m.id] = f; });
      DK.fach.faellige(f, kind).forEach(m => { faellig[m.id] = true; });
    });
    /** Start-Quartal und Reihenfolge: aus dem Fach-Plan, sonst aus dem Lernstand @param {string} id @param {LernstandModul | null} x */
    const ordnung = (id, x) => {
      const f = fachVon[id];
      const ab = f ? DK.fach.abQuartal(f, id, kind) : null;
      const reihe = x && typeof x.reihe === 'number' && x.reihe >= 0 ? x.reihe : f ? f.module.findIndex(m => m.id === id) : null;
      return { abQuartal: ab !== null ? ab : x && typeof x.abQuartal === 'number' ? x.abQuartal : null, reihe };
    };
    /** @type {SchulstoffModul[]} */
    const module = [];
    const gesehen = /** @type {Object<string, boolean>} */ ({});
    /** @type {LernstandModul[]} */
    const gelernt = (ls && ls.module) || [];
    gelernt.forEach(x => {
      const f = fachVon[x.id] || null;
      gesehen[x.id] = true;
      const o = ordnung(x.id, x);
      module.push({ id: x.id, titel: x.titel, fach: f ? f.id : null, bereich: x.bereich || '', n: x.n || 0,
        quote: typeof x.quote === 'number' ? runde(x.quote) : null, stufe: x.stufe || 0, maxStufe: x.maxStufe || null,
        status: x.status || 'offen', trend: richtung(x.trend),
        faellig: f ? !!faellig[x.id] : !!x.faellig, abgeschaltet: !!x.abgeschaltet,
        zuletztTage: typeof x.zuletztTage === 'number' ? x.zuletztTage : null,
        abQuartal: o.abQuartal, reihe: o.reihe,
        ohneAufstieg: typeof x.ohneAufstieg === 'number' ? x.ohneAufstieg : null,
        tageOhneAufstieg: typeof x.tageOhneAufstieg === 'number' ? x.tageOhneAufstieg : null });
    });
    // fällige Module angemeldeter Fächer, die die Auswertung (noch) nicht kennt
    /** @type {Record<string, boolean>} */
    const wahl = profil.modulWahl && istObjekt(profil.modulWahl) ? profil.modulWahl : {};
    faecher.forEach(f => f.module.forEach(m => {
      if (gesehen[m.id] || !faellig[m.id]) return;
      gesehen[m.id] = true;
      const o = ordnung(m.id, null);
      module.push({ id: m.id, titel: m.titel, fach: f.id, bereich: m.bereich, n: 0, quote: null, stufe: 0, maxStufe: null,
        status: 'offen', trend: null, faellig: true, abgeschaltet: wahl[m.id] === false, zuletztTage: null,
        abQuartal: o.abQuartal, reihe: o.reihe, ohneAufstieg: null, tageOhneAufstieg: null });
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
   * Trend einer Fähigkeit: je Spiel (ab GRENZEN.trendRunden Messungen) die letzten 5 gegen die 5 davor,
   * gemittelt über die Spiele.
   * @param {DenkDaten | null | undefined} dk @param {string} id @returns {Trend}
   */
  function denkTrend(dk, id) {
    /** @type {Record<string, Record<string, number[]>>} */
    const s = dk && istObjekt(dk.faehigkeiten) ? dk.faehigkeiten : {};
    const F = GRENZEN.trendFenster;
    /** @type {number[]} */
    const deltas = [];
    Object.keys(s).sort().forEach(sp => {
      /** @type {number[]} */
      const l = istObjekt(s[sp]) && Array.isArray(s[sp][id]) ? s[sp][id].filter(v => typeof v === 'number') : [];
      if (l.length < GRENZEN.trendRunden) return;
      deltas.push(mittel(l.slice(-F)) - mittel(l.slice(-2 * F, -F)));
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
    const faehigkeiten = Object.keys(DP.FAEHIGKEITEN).filter(id => p[id].runden > 0 || fachVon[id]).map(id => {
      const tage = DP.tage ? DP.tage(profil.dk, id) : 0;
      const beurteilt = p[id].wert !== null && p[id].runden >= GRENZEN.denkUrteilRunden && tage >= GRENZEN.denkUrteilTage;
      return { id, name: DP.FAEHIGKEITEN[id].name, wert: beurteilt ? p[id].wert : null, runden: p[id].runden, tage, beurteilt,
        sicherheit: beurteilt ? runde(Math.min(1, p[id].runden / GRENZEN.sicherVoll)) : 0,
        trend: denkTrend(profil.dk, id), fach: fachVon[id] || null, schwach: false };
    });
    // schwach: absolut unter denkSchwach oder deutlich unter dem eigenen Mittel (nur beurteilte Fähigkeiten)
    const werte = /** @type {number[]} */ (faehigkeiten.filter(f => f.beurteilt).map(f => f.wert));
    const eigen = werte.length ? mittel(werte) : null;
    faehigkeiten.forEach(f => {
      if (f.wert === null || eigen === null) return;
      f.schwach = f.wert < GRENZEN.denkSchwach || f.wert <= eigen - GRENZEN.denkAbstand;
    });
    return { hatDaten: faehigkeiten.some(f => f.wert !== null), faehigkeiten };
  }

  /* ---------- Kandidaten (alle Vorschläge mit Grund und Gewicht) ---------- */
  /** @param {number | null} ab */
  const lehrplanText = ab => ab ? ' – laut Lehrplan seit dem ' + ab + '. Quartal dran' : '';
  /**
   * Beleg: „… ohne Aufstieg“ nur bei einer Schwäche mit Zähler, sonst Aufgaben und Stufe.
   * @param {SchulstoffModul} m @param {HeuteDranGrund} grund @returns {SchulstoffBeleg | null}
   */
  function belegModul(m, grund) {
    if (!m.n) return null;
    const t = m.tageOhneAufstieg;
    const text = grund === 'schwaeche' && m.ohneAufstieg !== null && t !== null
      ? m.ohneAufstieg + ' Aufgaben an ' + t + (t === 1 ? ' Tag' : ' Tagen') + ' ohne Aufstieg (' + m.n + ' insgesamt)'
      : m.n + (m.n === 1 ? ' Aufgabe' : ' Aufgaben') + (m.stufe ? ', Stufe ' + m.stufe + (m.maxStufe ? ' von ' + m.maxStufe : '') : '');
    return { aufgaben: m.n, ohneAufstieg: m.ohneAufstieg, tage: t, text };
  }
  /** @param {Denkfaehigkeit} f @returns {DenkBeleg | null} */
  const belegDenken = f => f.runden ? { runden: f.runden, tage: f.tage, text: f.runden + (f.runden === 1 ? ' Runde' : ' Runden') + ' an ' + f.tage + (f.tage === 1 ? ' Tag' : ' Tagen') } : null;

  /**
   * @param {Bewertung['schulstoff']} S
   * @param {Bewertung['denken']} D
   * @param {Auftrag[]} gueltig  gültige Aufträge (höchstens maxAuftraege), in Reihenfolge
   * @param {Fach[]} faecher
   * @param {string[]} wiederholen  fällige Module der Lernkartei
   * @param {boolean} schulstart
   * @returns {Kandidat[]}
   */
  function kandidaten(S, D, gueltig, faecher, wiederholen, schulstart) {
    /** @type {Kandidat[]} */
    const k = [];
    const auftragNr = (/** @type {string} */ art, /** @type {string} */ id) => gueltig.findIndex(a => a.art === art && a.id === id);
    /** @type {Object<string, SchulstoffModul>} */
    const modul = {};
    S.module.forEach(m => { modul[m.id] = m; });
    const ZZm = window.ZZ && Array.isArray(window.ZZ.module) ? window.ZZ.module : [];
    const bedarf = window.ZZ && window.ZZ.lernstand && window.ZZ.lernstand.bedarf;
    /** @param {Omit<Kandidat, 'kindText'>} x */
    const dazu = x => k.push(Object.assign(x, { kindText: KIND_TEXT[x.grund], gewicht: runde(x.gewicht) }));

    // Aufträge zuerst (auch nicht fällige/ungemessene)
    gueltig.forEach((a, i) => {
      const gewicht = 10 - i * 0.01;
      if (a.art === 'modul') {
        const m = modul[a.id];
        const f = faecher.filter(x => x.module.some(y => y.id === a.id))[0];
        const def = m || (f ? f.module : ZZm).filter(y => y.id === a.id)[0];
        dazu({ saeule: f ? f.saeule : 'schulstoff', art: 'modul', id: a.id, titel: def ? def.titel : a.id, fach: m ? m.fach : f ? f.id : null,
          grund: 'auftrag', text: 'Ziel der Eltern', gewicht, beleg: m ? belegModul(m, 'auftrag') : null, abQuartal: m ? m.abQuartal : null, reihe: m ? m.reihe : null });
      } else {
        const DP = window.ZZ && window.ZZ.denkprofil;
        const f = D.faehigkeiten.filter(x => x.id === a.id)[0];
        const fach = faecher.filter(x => x.saeule === 'denken' && x.messen.faehigkeiten.indexOf(a.id) >= 0)[0];
        dazu({ saeule: 'denken', art: 'faehigkeit', id: a.id, titel: DP ? DP.FAEHIGKEITEN[a.id].name : a.id, fach: fach ? fach.id : null,
          grund: 'auftrag', text: 'Ziel der Eltern', gewicht, beleg: f ? belegDenken(f) : null, abQuartal: null, reihe: null });
      }
    });

    // Schulstoff: Schwäche > Wiederholung > auffrischen > weiter > neu
    /** @type {Object<string, boolean>} */
    const faelligWdh = {};
    wiederholen.forEach(id => { faelligWdh[id] = true; });
    S.module.forEach(m => {
      if (m.abgeschaltet || auftragNr('modul', m.id) >= 0) return;
      const basis = { saeule: /** @type {Saeule} */ ('schulstoff'), art: /** @type {'modul'} */ ('modul'), id: m.id, titel: m.titel, fach: m.fach,
        beleg: /** @type {SchulstoffBeleg | null} */ (null), abQuartal: m.abQuartal, reihe: m.reihe };
      const plan = m.faellig ? lehrplanText(m.abQuartal) : '';
      const roh = /** @type {LernstandModul} */ ({ id: m.id, titel: m.titel, status: m.status, stufe: m.stufe, maxStufe: m.maxStufe || m.stufe || 1, faellig: m.faellig,
        trend: m.trend === 'besser' ? { delta: 1 } : m.trend === 'schlechter' ? { delta: -1 } : null });
      if ((m.status === 'schwer' || m.status === 'ueben') && bedarf) {
        dazu(Object.assign(basis, { grund: /** @type {HeuteDranGrund} */ ('schwaeche'), text: (m.status === 'schwer' ? 'fällt noch schwer' : 'braucht noch Übung') + plan, gewicht: bedarf(roh) }));
      } else if (faelligWdh[m.id]) {
        dazu(Object.assign(basis, { grund: /** @type {HeuteDranGrund} */ ('wiederholen'), text: 'Wiederholung fällig (Lernkartei)', gewicht: GRENZEN.wiederholen }));
      } else if (m.faellig && m.zuletztTage !== null && m.zuletztTage >= GRENZEN.vergessenTage && m.status !== 'sicher' && m.status !== 'offen' && m.trend !== 'besser') {
        dazu(Object.assign(basis, { grund: /** @type {HeuteDranGrund} */ ('auffrischen'), text: 'länger nicht geübt' + plan, gewicht: GRENZEN.auffrischen }));
      } else if (m.faellig && (m.status === 'aufbau' || m.status === 'gut')) {
        dazu(Object.assign(basis, { grund: /** @type {HeuteDranGrund} */ ('weiter'), text: (m.status === 'gut' ? 'läuft gut, noch nicht sicher' : 'im Aufbau') + plan, gewicht: GRENZEN.weiter }));
      } else if (m.faellig && (m.status === 'offen' || m.status === 'wenig')) {
        dazu(Object.assign(basis, schulstart
          ? { grund: /** @type {HeuteDranGrund} */ ('neu'), text: 'kommt bald dran', gewicht: GRENZEN.neuSchulstart }
          : { grund: /** @type {HeuteDranGrund} */ ('neu'), text: 'neues Thema' + plan, gewicht: GRENZEN.neu }));
      }
      const neu = k[k.length - 1];
      if (neu && neu.art === 'modul' && neu.id === m.id) neu.beleg = belegModul(m, neu.grund);
    });
    // Wiederholungen der Lernkartei, die die Säule nicht kennt (z. B. Modul ohne angemeldetes Fach)
    wiederholen.forEach(id => {
      if (modul[id] || auftragNr('modul', id) >= 0) return;
      const def = ZZm.filter(y => y.id === id)[0];
      if (!def) return;
      const f = faecher.filter(x => x.module.some(y => y.id === id))[0];
      dazu({ saeule: 'schulstoff', art: 'modul', id, titel: def.titel, fach: f ? f.id : null, grund: 'wiederholen', text: 'Wiederholung fällig (Lernkartei)',
        gewicht: GRENZEN.wiederholen, beleg: null, abQuartal: null, reihe: ZZm.indexOf(def) });
    });

    // Denken
    D.faehigkeiten.forEach(f => {
      if (auftragNr('faehigkeit', f.id) >= 0) return;
      const basis = { saeule: /** @type {Saeule} */ ('denken'), art: /** @type {'faehigkeit'} */ ('faehigkeit'), id: f.id, titel: f.name, fach: f.fach,
        beleg: belegDenken(f), abQuartal: null, reihe: null };
      if (f.schwach && f.wert !== null) {
        const g = 0.8 + 0.7 * Math.max(0, GRENZEN.denkSchwach - f.wert) / GRENZEN.denkSchwach + (f.trend === 'schlechter' ? 0.2 : 0);
        dazu(Object.assign(basis, { grund: /** @type {HeuteDranGrund} */ ('schwaeche'), text: 'kann noch wachsen', gewicht: g }));
      } else if (!f.beurteilt && f.fach) {
        dazu(Object.assign(basis, { grund: /** @type {HeuteDranGrund} */ ('ausprobieren'), text: 'noch nicht genug gemessen', gewicht: GRENZEN.ausprobieren }));
      }
    });

    const zahl = (/** @type {number | null} */ x) => x === null ? 1e9 : x;
    k.sort((a, b) => b.gewicht - a.gewicht || zahl(a.abQuartal) - zahl(b.abQuartal) || zahl(a.reihe) - zahl(b.reihe) ||
      (a.saeule < b.saeule ? -1 : a.saeule > b.saeule ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return k;
  }

  /* ---------- Heute dran (Platzregel) ---------- */
  /**
   * @param {Kandidat[]} k  sortierte Kandidaten
   * @param {number} anzahl
   * @param {number} tagNr  laufende Tagesnummer (Ortszeit)
   * @param {boolean} denkFaellig  Denken ist heute dran (letzte Messung ≥ denkTage her)
   * @param {Object<string, boolean>} taeglich  Denkfähigkeiten mit Wert unter denkSchwachTaeglich
   * @returns {HeuteDran[]}
   */
  function platzregel(k, anzahl, tagNr, denkFaellig, taeglich) {
    const auftraege = k.filter(x => x.grund === 'auftrag').sort((a, b) => b.gewicht - a.gewicht);
    /** @type {Kandidat[]} */
    let gezeigt = auftraege;
    if (auftraege.length > GRENZEN.maxAuftraegeTag) {
      // im Wechsel: an jedem Tag andere, über die Tage kommt jeder Auftrag gleich oft
      const start = ((tagNr % auftraege.length) + auftraege.length) % auftraege.length;
      /** @type {number[]} */
      const nr = [];
      for (let i = 0; i < GRENZEN.maxAuftraegeTag; i++) nr.push((start + i) % auftraege.length);
      gezeigt = auftraege.filter((_, i) => nr.indexOf(i) >= 0);
    }
    gezeigt = gezeigt.slice(0, anzahl);
    const rest = k.filter(x => x.grund !== 'auftrag');
    // Denk-Schwäche unter 50: jeden Tag; alles andere Denken (auch nur relative Schwäche) nur, wenn Denken fällig ist
    const denkTaeglich = (/** @type {Kandidat} */ x) => x.saeule === 'denken' && x.grund === 'schwaeche' && !!taeglich[x.id];
    /** @type {Kandidat[]} */
    const wahl = [];
    let schwaechen = 0, denkOhne = 0;
    /** @param {Kandidat} x */
    const erlaubt = x => {
      if (wahl.indexOf(x) >= 0) return false;
      if (x.grund === 'schwaeche' && schwaechen >= GRENZEN.maxSchwaechen) return false;
      if (x.saeule === 'denken' && !denkTaeglich(x) && (!denkFaellig || denkOhne >= 1)) return false;
      return true;
    };
    /** @param {Kandidat | undefined} x */
    const nimm = x => {
      if (!x) return;
      wahl.push(x);
      if (x.grund === 'schwaeche') schwaechen++;
      if (x.saeule === 'denken' && !denkTaeglich(x)) denkOhne++;
    };
    /** Plätze: [Kennung, Auswahl] */
    const P1 = () => rest.filter(x => erlaubt(x) && x.saeule === 'schulstoff' && x.grund === 'schwaeche')[0];
    const P2 = () => rest.filter(x => erlaubt(x) && (x.grund === 'wiederholen' || x.grund === 'weiter' || x.grund === 'auffrischen'))[0];
    // Platz 3: Denken vor „neu“; eine tägliche Denk-Schwäche wechselt sich mit „neu“ ab (gerade/ungerade Tagesnummer)
    const P3 = () => {
      const dT = rest.filter(x => erlaubt(x) && denkTaeglich(x))[0];
      const d = dT || rest.filter(x => erlaubt(x) && x.saeule === 'denken')[0];
      const neu = rest.filter(x => erlaubt(x) && x.grund === 'neu')[0];
      return !dT || tagNr % 2 === 0 ? d || neu : neu || d;
    };
    let frei = Math.max(0, anzahl - gezeigt.length);
    const wdh = rest.some(x => x.grund === 'wiederholen');
    /** @type {[number, () => Kandidat | undefined][]} */
    const plaetze = frei < 3 && wdh ? [[2, P2], [1, P1], [3, P3]] : [[1, P1], [2, P2], [3, P3]];
    /** @type {[number, Kandidat][]} */
    const belegt = [];
    plaetze.forEach(p => {
      if (frei <= 0) return;
      const x = p[1]();
      if (x) { nimm(x); belegt.push([p[0], x]); frei--; }
    });
    // übrige Plätze mit den nächstbesten Kandidaten (unter denselben Grenzen)
    rest.forEach(x => { if (frei > 0 && erlaubt(x)) { nimm(x); belegt.push([4, x]); frei--; } });
    belegt.sort((a, b) => a[0] - b[0]);
    return gezeigt.concat(belegt.map(b => b[1])).map(x => {
      /** @type {HeuteDran} */
      const h = { saeule: x.saeule, art: x.art, id: x.id, titel: x.titel, fach: x.fach, grund: x.grund, text: x.text, kindText: x.kindText, gewicht: x.gewicht, beleg: x.beleg };
      return h;
    });
  }

  /**
   * Aufträge prüfen: unbekannt, abgeschaltet oder mehr als maxAuftraege → nicht erfüllbar.
   * @param {Auftrag[]} auftraege @param {Bewertung['schulstoff']} S @param {Fach[]} faecher
   * @returns {{ gueltig: Auftrag[], nicht: NichtErfuellbar[] }}
   */
  function auftraegePruefen(auftraege, S, faecher) {
    /** @type {Auftrag[]} */
    const gueltig = [];
    /** @type {NichtErfuellbar[]} */
    const nicht = [];
    /** @type {Object<string, boolean>} */
    const doppelt = {};
    const DP = window.ZZ && window.ZZ.denkprofil;
    const ZZm = window.ZZ && Array.isArray(window.ZZ.module) ? window.ZZ.module : [];
    auftraege.forEach(a => {
      const s = a.art + ':' + a.id;
      if (doppelt[s]) return;
      doppelt[s] = true;
      if (a.art === 'modul') {
        const m = S.module.filter(x => x.id === a.id)[0];
        const bekannt = !!m || faecher.some(f => f.module.some(y => y.id === a.id)) || ZZm.some(y => y.id === a.id);
        if (!bekannt) return nicht.push({ art: a.art, id: a.id, grund: 'unbekannt' });
        if (m && m.abgeschaltet) return nicht.push({ art: a.art, id: a.id, grund: 'abgeschaltet' });
      } else if (!DP || !Object.prototype.hasOwnProperty.call(DP.FAEHIGKEITEN, a.id)) {
        return nicht.push({ art: a.art, id: a.id, grund: 'unbekannt' });
      }
      if (gueltig.length >= GRENZEN.maxAuftraege) return nicht.push({ art: a.art, id: a.id, grund: 'zuviele' });
      gueltig.push(a);
    });
    return { gueltig, nicht };
  }

  /**
   * Gesamtauswertung eines Kindes in zwei Säulen mit „Heute dran“.
   * @param {KindProfil} profil Kinderprofil (id, klasse, schulform, quartal?, stand, modulWahl, dk, wiederholen …)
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
    const kal = kalender(jetzt);
    /** @type {ModulFilter} */
    const kind = { klasse, schulform, quartal };
    // Quartal fest mitgeben, damit nichts von der Uhr des Geräts abhängt
    const fest = Object.assign({}, profil, { klasse, quartal });
    const faecher = Array.isArray(opt.faecher) ? opt.faecher : DK.fach.fuer(kind);
    let ls = opt.lernstand || null;
    const wiederholenAktiv = opt.wiederholenAktiv === true;
    if (!ls && window.ZZ && window.ZZ.lernstand && window.ZZ.module) ls = window.ZZ.lernstand.analysieren(fest, { jetzt, wiederholenAktiv });
    const S = schulstoff(profil, faecher.filter(f => f.saeule === 'schulstoff'), ls, kind);
    const D = denken(profil, faecher.filter(f => f.saeule === 'denken'));
    const roh = Array.isArray(opt.auftraege) ? opt.auftraege.filter(a => a && (a.art === 'modul' || a.art === 'faehigkeit') && typeof a.id === 'string') : [];
    const A = auftraegePruefen(roh, S, faecher);
    const W = window.ZZ && window.ZZ.wiederholen;
    const wiederholen = wiederholenAktiv && W && istObjekt(profil.wiederholen) ? W.faellige(fest, kal.tag) : [];
    const schulstart = kal.monat === 8 || (kal.monat === GRENZEN.schulstartBis[0] && kal.tagImMonat <= GRENZEN.schulstartBis[1]);
    const k = kandidaten(S, D, A.gueltig, faecher, wiederholen, schulstart);
    const anzahl = typeof opt.anzahl === 'number' && opt.anzahl >= 0 ? Math.floor(opt.anzahl) : GRENZEN.heuteDran;
    const zuletzt = letzteDenkMessung(profil.dk);
    const denkFaellig = zuletzt === null ? (kal.nummer + denkVersatz(profil.id)) % GRENZEN.denkTage === 0 : kal.nummer - zuletzt >= GRENZEN.denkTage;
    /** @type {Object<string, boolean>} */
    const taeglich = {};
    D.faehigkeiten.forEach(f => { if (f.wert !== null && f.wert < GRENZEN.denkSchwachTaeglich) taeglich[f.id] = true; });
    const heute = platzregel(k, anzahl, kal.nummer, denkFaellig, taeglich);
    return { jetzt, klasse, schulform, quartal, schulstoff: S, denken: D, heuteDran: heute, kandidaten: k, auftraegeNichtErfuellbar: A.nicht };
  }

  DK.bewertung = { GRENZEN, auswerten, denkTrend };
})();
