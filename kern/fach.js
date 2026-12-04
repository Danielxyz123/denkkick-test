// @ts-check
/// <reference path="typen.d.ts" />
/* =====================================================================
   DENKKICK – Fächer-Vertrag DK.fach (gemeinsamer Kern, ohne Oberfläche)
   Jedes Fach (Zahlenzauber, Codeknacker, Deutsch …) und das Labor meldet sich hier an.
   Neues Fach = neuer Ordner + DK.fach({...}) – der Kern wird dafür nicht umgebaut.
   Braucht: kern/version.js (DK.version), kern/klasse.js (DK.klasse); optional kern/denkprofil.js.

   Anmeldung (Schnittstelle 'fach' 1.0):
     DK.fach({
       id: 'deutsch', name: 'Deutsch', saeule: 'schulstoff',           // 'schulstoff' | 'denken'
       klassen: [1, 2, 3, 4],                                           // 1–10
       schulformen: ['gymnasium', 'real-gesamt'],                       // optional, nur mit Klassen ≥ 5
       quartale: true,                                                  // nur Schulstoff: Lehrplan nach Quartalen
       adresse: 'deutsch/',                                             // optional, Einstieg relativ zur Startseite
       bereiche: [{ id: 'lesen', name: 'Lesen' }],
       module: [{ id: 'silben', titel: 'Silben', bereich: 'lesen',
                  plan: [{ klasse: 1, quartal: 2 }, { klasse: 2 }],      // optional; fehlt = alle Klassen ab Q1
                  faehigkeiten: [] }],                                  // nur Labor: gemessene Denkfähigkeiten
       messen: { faehigkeiten: ['planen'] },                            // Labor: welche Denkfähigkeiten es misst
       training: { auftraege: true },                                   // Eltern können Ziele setzen
       kern: '1.0'                                                      // benötigte Kern-Version (DK.version)
     })  →  { ok: true, fach } | { ok: false, fehler: [...] }
   Modul-Kennungen sind über alle Fächer eindeutig. Gehört eine Kennung einem Aufgabenmodul der Engine
   (ZZ.module, falls geladen), muss das Fach sie mit engine: true ausdrücklich übernehmen.
   adresse: nur relativer Ordnerpfad (z. B. 'deutsch/' oder 'games/robo-labor/').
   Ein Plan-Eintrag kann eine Schulform tragen ({ klasse: 7, quartal: 1, schulform: 'real-gesamt' }):
   so steuert die Schulform Klasse, Quartal und Zusatzthemen bei einem gemeinsamen Themenpool.
   Ist die Schulform des Kindes noch offen, gelten alle Einträge der Klasse.

   Abfragen:
     DK.fach.alle()                                  alle angemeldeten Fächer
     DK.fach.holen(id)                               ein Fach oder null
     DK.fach.fuer({ klasse, schulform })             Fächer für ein Kind (Reihenfolge der Anmeldung)
     DK.fach.module(id, { klasse, schulform, quartal })  fällige Module (ohne quartal: ganzes Schuljahr)
     DK.fach.zuModul(modulId)                        Fach, zu dem ein Modul gehört
     DK.fach.faellige(fach, { klasse, schulform, quartal })  wie module(), aber für ein Fach-Objekt
     DK.fach.abQuartal(fach, modulId, { klasse, schulform })  Start-Quartal laut Plan oder null
   Schulform offen (ab Kl. 5 noch nicht gewählt): nur Einträge, die für jede Schulform gelten, mit dem späteren Quartal.
     DK.fach.fehler()                                abgewiesene Anmeldungen (für Elternbereich/Tests)
     DK.fach.neu()                                   leeres, eigenes Verzeichnis (Tests, Vorschau)
   Angemeldete Fächer sind eingefroren; Abfragen liefern nur Daten, nie Oberfläche.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || /** @type {DKNamensraum} */ ({});
  /* Typen (FachDef, Fach, FachModul, PlanEintrag, FachFilter, ModulFilter, Anmeldung, FachVerzeichnis): kern/typen.d.ts */

  const SAEULEN = ['schulstoff', 'denken'];
  const FELDER = ['id', 'name', 'saeule', 'klassen', 'schulformen', 'quartale', 'adresse', 'bereiche', 'module', 'messen', 'training', 'kern'];
  const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  /** Adresse: nur relativer Ordnerpfad (Teile aus a–z, 0–9, Bindestrich; kein Schema, kein /, \, .., Leerzeichen) */
  const ADRESSE = /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*\/?$/i;
  const istObjekt = (/** @type {unknown} */ x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const text = (/** @type {unknown} */ x) => typeof x === 'string' && !!x.trim();
  const K = () => DK.klasse;

  /**
   * Anmeldung prüfen. Liefert alle Fehler auf einmal (leere Liste = gültig).
   * @param {any} d  ungeprüfte Eingabe (kann alles sein)
   * @param {(id: string) => boolean} vorhanden          Fach-Kennung schon angemeldet?
   * @param {(id: string) => string | null} modulFach   Fach, das diese Modul-Kennung schon hat (oder null)
   * @returns {string[]}
   */
  function pruefen(d, vorhanden, modulFach) {
    const f = [];
    if (!istObjekt(d)) return ['Anmeldung ist kein Objekt'];
    Object.keys(d).forEach(k => { if (FELDER.indexOf(k) < 0) f.push('unbekanntes Feld „' + k + '“'); });
    if (!text(d.id) || !ID.test(d.id)) f.push('id fehlt oder ist ungültig (a–z, 0–9, Bindestrich)');
    else if (vorhanden(d.id)) f.push('id „' + d.id + '“ ist schon angemeldet');
    if (!text(d.name)) f.push('name fehlt');
    if (SAEULEN.indexOf(d.saeule) < 0) f.push('saeule muss „schulstoff“ oder „denken“ sein');
    const klassenOk = Array.isArray(d.klassen) && d.klassen.length > 0 && d.klassen.every((/** @type {unknown} */ k) => K().gueltigeKlasse(k));
    if (!klassenOk) f.push('klassen muss eine Liste aus 1–10 sein');
    else if (new Set(d.klassen).size !== d.klassen.length) f.push('klassen doppelt');
    if (d.schulformen !== undefined) {
      if (!Array.isArray(d.schulformen) || !d.schulformen.length || !d.schulformen.every((/** @type {unknown} */ s) => K().gueltigeSchulform(s))) f.push('schulformen: nur „gymnasium“ oder „real-gesamt“');
      else if (klassenOk && !d.klassen.some((/** @type {number} */ k) => K().schulformNoetig(k))) f.push('schulformen nur mit Klassen ab ' + K().SCHULFORM_AB);
    }
    if (d.quartale !== undefined && typeof d.quartale !== 'boolean') f.push('quartale muss true/false sein');
    if (d.quartale === true && d.saeule === 'denken') f.push('quartale gibt es nur in der Säule Schulstoff');
    if (d.adresse !== undefined && (typeof d.adresse !== 'string' || !ADRESSE.test(d.adresse))) f.push('adresse muss ein relativer Ordnerpfad sein (z. B. „deutsch/“)');
    // Bereiche
    /** @type {string[]} */
    const bereiche = [];
    if (!Array.isArray(d.bereiche) || !d.bereiche.length) f.push('bereiche fehlt');
    else d.bereiche.forEach((b, i) => {
      if (!istObjekt(b) || !text(b.id) || !text(b.name)) f.push('bereiche[' + i + '] braucht id und name');
      else if (bereiche.indexOf(b.id) >= 0) f.push('bereich „' + b.id + '“ doppelt');
      else bereiche.push(b.id);
    });
    // Fähigkeiten (nur prüfbar, wenn das Denkprofil geladen ist)
    const DP = window.ZZ && window.ZZ.denkprofil;
    const faehigkeitOk = (/** @type {unknown} */ x) => text(x) && (!DP || Object.prototype.hasOwnProperty.call(DP.FAEHIGKEITEN, /** @type {string} */ (x)));
    const faehigkeitenPruefen = (/** @type {unknown} */ l, /** @type {string} */ wo) => {
      if (l === undefined) return;
      if (!Array.isArray(l) || !l.every(faehigkeitOk)) f.push(wo + ': unbekannte Denkfähigkeit');
      else if (d.saeule !== 'denken' && l.length) f.push(wo + ': Denkfähigkeiten gibt es nur in der Säule Denken');
    };
    // Module
    /** @type {string[]} */
    const ids = [];
    if (!Array.isArray(d.module) || !d.module.length) f.push('module fehlt');
    else d.module.forEach((m, i) => {
      const wo = 'module[' + i + ']' + (istObjekt(m) && text(m.id) ? ' „' + m.id + '“' : '');
      if (!istObjekt(m)) { f.push(wo + ' ist kein Objekt'); return; }
      if (!text(m.id) || !ID.test(m.id)) f.push(wo + ': id fehlt oder ist ungültig');
      else if (ids.indexOf(m.id) >= 0) f.push(wo + ': id doppelt');
      else {
        ids.push(m.id);
        const anderes = modulFach(m.id);
        const engineIds = window.ZZ && Array.isArray(window.ZZ.module) ? window.ZZ.module.map(x => x.id) : null;
        if (anderes) f.push(wo + ': id schon in Fach „' + anderes + '“');
        if (m.engine !== undefined && m.engine !== true) f.push(wo + ': engine nur als true');
        else if (m.engine === true) { if (engineIds && engineIds.indexOf(m.id) < 0) f.push(wo + ': engine: true, aber kein Aufgabenmodul der Engine mit dieser id'); }
        else if (engineIds && engineIds.indexOf(m.id) >= 0) f.push(wo + ': id gehört einem Aufgabenmodul der Engine (ZZ.module) – mit engine: true ausdrücklich übernehmen');
      }
      if (!text(m.titel)) f.push(wo + ': titel fehlt');
      if (bereiche.indexOf(m.bereich) < 0) f.push(wo + ': unbekannter bereich „' + m.bereich + '“');
      if (m.plan !== undefined) {
        if (!Array.isArray(m.plan) || !m.plan.length) f.push(wo + ': plan muss eine nicht leere Liste sein');
        else m.plan.forEach((e, j) => {
          const w = wo + ': plan[' + j + ']';
          if (!istObjekt(e)) { f.push(w + ' ist kein Objekt'); return; }
          if (!klassenOk || d.klassen.indexOf(e.klasse) < 0) f.push(w + ': klasse gehört nicht zum Fach');
          if (e.quartal !== undefined) {
            if (d.saeule === 'denken') f.push(w + ': quartal gibt es nur in der Säule Schulstoff');
            else if ([1, 2, 3, 4].indexOf(e.quartal) < 0) f.push(w + ': quartal muss 1–4 sein');
          }
          if (e.schulform !== undefined) {
            if (!K().gueltigeSchulform(e.schulform)) f.push(w + ': unbekannte schulform');
            else if (!K().schulformNoetig(e.klasse)) f.push(w + ': schulform erst ab Klasse ' + K().SCHULFORM_AB);
            else if (Array.isArray(d.schulformen) && d.schulformen.indexOf(e.schulform) < 0) f.push(w + ': schulform nicht beim Fach angemeldet');
          }
        });
      }
      faehigkeitenPruefen(m.faehigkeiten, wo);
    });
    if (d.messen !== undefined) {
      if (!istObjekt(d.messen)) f.push('messen muss ein Objekt sein');
      else faehigkeitenPruefen(d.messen.faehigkeiten, 'messen');
    }
    if (d.training !== undefined && (!istObjekt(d.training) || (d.training.auftraege !== undefined && typeof d.training.auftraege !== 'boolean'))) f.push('training muss { auftraege: true/false } sein');
    // Version zuletzt: nur melden, wenn die Anmeldung sonst stimmt
    if (d.kern === undefined) f.push('kern (benötigte Kern-Version) fehlt');
    else if (!f.length) {
      const v = DK.version.melden('fach:' + d.id, d.kern);
      if (!v.ok) v.fehler.forEach((/** @type {string} */ x) => f.push('Kern-Version: ' + x));
    }
    return f;
  }

  /** Objekt samt allen Unterobjekten einfrieren. @param {unknown} x */
  function einfrieren(x) {
    if (!x || typeof x !== 'object') return;
    const o = /** @type {Record<string, unknown>} */ (x);
    Object.keys(o).forEach(k => einfrieren(o[k]));
    Object.freeze(o);
  }

  /**
   * Geprüfte Anmeldung vervollständigen (Kopie, Standardwerte, eingefroren).
   * @param {FachDef} d
   * @returns {Fach}
   */
  function vervollstaendigen(d) {
    const kopie = /** @type {FachDef} */ (JSON.parse(JSON.stringify(d)));
    const module = kopie.module.map(m => ({
      id: m.id, titel: m.titel, bereich: m.bereich, engine: m.engine === true,
      plan: /** @type {PlanEintrag[]} */ (m.plan || kopie.klassen.map(k => ({ klasse: k }))).map(e => ({ klasse: e.klasse, quartal: e.quartal || 1, schulform: e.schulform || null })),
      faehigkeiten: m.faehigkeiten || []
    }));
    /** @type {string[]} */
    const gemessen = (kopie.messen && kopie.messen.faehigkeiten) || [];
    module.forEach(m => m.faehigkeiten.forEach(x => { if (gemessen.indexOf(x) < 0) gemessen.push(x); }));
    /** @type {Fach} */
    const fach = {
      id: kopie.id, name: kopie.name, saeule: kopie.saeule, klassen: kopie.klassen.slice().sort((a, b) => a - b),
      schulformen: kopie.schulformen || null, quartale: kopie.quartale === true, adresse: kopie.adresse || '',
      bereiche: kopie.bereiche.map(b => ({ id: b.id, name: b.name })), module,
      messen: { faehigkeiten: gemessen }, training: { auftraege: !kopie.training || kopie.training.auftraege !== false },
      kern: kopie.kern
    };
    einfrieren(fach);
    return fach;
  }

  /**
   * Passt ein Plan-Eintrag zu Klasse/Schulform?
   * @param {FachPlan} e
   * @param {number} klasse
   * @param {Schulform | null | undefined} schulform
   */
  const passt = (e, klasse, schulform) => e.klasse === klasse && (!e.schulform || !schulform || e.schulform === schulform);

  /**
   * Ab welchem Quartal ist ein Modul für Klasse/Schulform dran? null = in dieser Klasse gar nicht.
   * Schulform offen (ab Kl. 5 noch nicht gewählt): nur Einträge, die für jede Schulform des Fachs gelten,
   * und zwar mit dem späteren Quartal – so wird nichts zu früh als „dran“ gemeldet.
   * @param {FachModul} m
   * @param {Fach} fach
   * @param {number} kl
   * @param {Schulform | null} sf
   * @returns {number | null}
   */
  function startQuartal(m, fach, kl, sf) {
    /** @param {Schulform | null} s */
    const fruehestes = s => {
      const q = m.plan.filter(e => passt(e, kl, s)).map(e => e.quartal || 1);
      return q.length ? Math.min.apply(null, q) : null;
    };
    if (sf || !K().schulformNoetig(kl)) return fruehestes(sf);
    const formen = fach.schulformen && fach.schulformen.length ? fach.schulformen : /** @type {Schulform[]} */ (Object.keys(K().SCHULFORMEN));
    /** @type {number | null} */
    let spaet = null;
    for (let i = 0; i < formen.length; i++) {
      const q = fruehestes(formen[i]);
      if (q === null) return null;                      // gilt nicht für jede Schulform → nicht gemeinsam
      spaet = spaet === null ? q : Math.max(spaet, q);
    }
    return spaet;
  }

  /**
   * Fällige Module eines Fachs für Klasse/Schulform/Quartal (ohne quartal oder ohne Quartale im Fach:
   * ganzes Schuljahr). Reine Funktion, auch für Fächer aus einem anderen Verzeichnis.
   * Schulform offen ab Kl. 5: nur gemeinsame Einträge, jeweils mit dem späteren Quartal (startQuartal).
   * @param {Fach | null} fach
   * @param {ModulFilter} filter
   * @returns {FachModul[]}
   */
  function faellige(fach, filter) {
    const kl = filter && filter.klasse;
    if (!fach || !K().gueltigeKlasse(kl)) return [];
    const sf = K().schulformNoetig(kl) && K().gueltigeSchulform(filter.schulform) ? filter.schulform : null;
    const q = filter.quartal;
    const mitQuartal = fach.quartale && (q === 1 || q === 2 || q === 3 || q === 4);
    return fach.module.filter(m => {
      const ab = startQuartal(m, fach, kl, sf);
      return ab !== null && (!mitQuartal || ab <= /** @type {number} */ (q));
    });
  }

  /**
   * Start-Quartal eines Moduls laut Plan (für Reihenfolge und Elterntexte). null = nicht in dieser Klasse;
   * Fach ohne Quartale → 1.
   * @param {Fach | null} fach
   * @param {string} modulId
   * @param {ModulFilter} filter
   * @returns {number | null}
   */
  function abQuartal(fach, modulId, filter) {
    const kl = filter && filter.klasse;
    const m = fach && fach.module.filter(x => x.id === modulId)[0];
    if (!fach || !m || !K().gueltigeKlasse(kl)) return null;
    const sf = K().schulformNoetig(kl) && K().gueltigeSchulform(filter.schulform) ? filter.schulform : null;
    const ab = startQuartal(m, fach, kl, sf);
    return ab === null ? null : fach.quartale ? ab : 1;
  }

  /**
   * Neues, leeres Fächer-Verzeichnis anlegen. DK.fach ist das Verzeichnis der Seite.
   * @returns {FachVerzeichnis}
   */
  function verzeichnis() {
    /** @type {Fach[]} */
    const faecher = [];
    /** @type {{ id: string, fehler: string[] }[]} */
    const abgewiesen = [];
    const holen = (/** @type {string} */ id) => faecher.filter(x => x.id === id)[0] || null;

    /** @param {FachDef} def @returns {Anmeldung} */
    function anmelden(def) {
      const f = pruefen(def, id => !!holen(id), mid => { const x = zuModul(mid); return x ? x.id : null; });
      if (f.length) {
        abgewiesen.push({ id: def && typeof def === 'object' && typeof def.id === 'string' ? def.id : '?', fehler: f });
        try { console.warn('[Denkkick] Fach abgewiesen:', def && def.id, f); } catch (e) { /* ohne Konsole */ }
        return { ok: false, fehler: f };
      }
      const fach = vervollstaendigen(def);
      faecher.push(fach);
      return { ok: true, fach };
    }

    /** @param {FachFilter} filter @returns {Fach[]} */
    function fuer(filter) {
      const kl = filter && filter.klasse, sf = filter && K().gueltigeSchulform(filter.schulform) ? filter.schulform : null;
      if (!K().gueltigeKlasse(kl)) return [];
      return faecher.filter(x => x.klassen.indexOf(kl) >= 0 &&
        (!x.schulformen || !sf || !K().schulformNoetig(kl) || x.schulformen.indexOf(sf) >= 0));
    }

    /** @param {string} id @param {ModulFilter} filter */
    const module = (id, filter) => faellige(holen(id), filter);

    /** @param {string} modulId */
    const zuModul = modulId => faecher.filter(x => x.module.some(m => m.id === modulId))[0] || null;

    return Object.assign(anmelden, {
      alle: () => faecher.slice(),
      holen,
      fuer,
      module,
      zuModul,
      faellige,
      abQuartal,
      fehler: () => abgewiesen.map(a => ({ id: a.id, fehler: a.fehler.slice() })),
      neu: verzeichnis
    });
  }

  DK.fach = verzeichnis();
})();
