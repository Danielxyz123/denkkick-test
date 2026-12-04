// @ts-check
/// <reference path="typen.d.ts" />
/* =====================================================================
   DENKKICK – Schnittstellen-Versionen (gemeinsamer Kern, ohne Oberfläche)
   Jede Kern-Schnittstelle trägt eine Version „Haupt.Neben.Korrektur“ (z. B. '1.0.0').
   Module (Fächer, Spiele, Erweiterungen) melden, welche Version sie brauchen; unverträgliche
   werden gemeldet (DK.version.probleme(), Konsole) statt still geladen.

   Regeln:
     - verträglich = gleiche Hauptversion UND vorhandene Version ≥ benötigte (Neben/Korrektur)
     - Bruch einer Schnittstelle = neue Hauptversion; betroffene Module an den Leitstand melden
     - neue Funktion ohne Bruch = Nebenversion +1; Fehlerbehebung = Korrektur +1
   Benötigt kann ein Text sein (bezogen auf KERN) oder ein Objekt je Schnittstelle:
     '1.0'  ·  { kern: '1.0', fach: '1.0', bewertung: '1.0' }

   DK.version = { KERN, SCHNITTSTELLEN, lesen, vertraeglich, pruefen, melden, probleme }
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || /** @type {DKNamensraum} */ ({});

  /** Version des gesamten Kerns (steigt mit jeder Schnittstelle mit). */
  const KERN = '1.3.0';

  /** Versionen der einzelnen Schnittstellen. Neue Schnittstelle: hier eintragen (und in kern/typen.d.ts).
   * @type {Readonly<Record<string, string>>} */
  const SCHNITTSTELLEN = Object.freeze({
    kern: KERN,
    fach: '1.1.0',        // DK.fach – Fächer-Vertrag (kern/fach.js)
    klasse: '1.1.0',      // DK.klasse – Klasse, Schulform, Schuljahr (kern/klasse.js)
    speicher: '1.0.0',    // DK.speicher – IndexedDB mit Ersatz, Umzug, Kontingent (kern/speicher.js)
    rahmen: '1.0.0',      // DK.rahmen + kern/rahmen.css – Design-Rahmen (Tokens, Welten, Bausteine, Dialog-Ersatz)
    bewertung: '2.0.0',   // DK.bewertung – zwei Säulen, „Heute dran“ (kern/bewertung.js)
    schema: '4.0.0'       // ZZ.schema – Aufbau des Kinderprofils (Hauptversion = Schema-VERSION)
  });

  /** @type {VersionsProblem[]} */
  const gemeldet = [];

  /**
   * Versionstext in Zahlen zerlegen. Fehlende Teile zählen als 0.
   * @param {unknown} text z. B. '1.2' oder '1.2.3'
   * @returns {[number, number, number] | null} null = kein gültiger Versionstext
   */
  function lesen(text) {
    if (typeof text !== 'string' || !/^\d{1,4}(\.\d{1,4}){0,2}$/.test(text)) return null;
    const t = text.split('.').map(Number);
    return [t[0], t[1] || 0, t[2] || 0];
  }

  /**
   * Ist die vorhandene Version für ein Modul verträglich, das `benoetigt` verlangt?
   * @param {string} benoetigt
   * @param {string} vorhanden
   * @returns {boolean}
   */
  function vertraeglich(benoetigt, vorhanden) {
    const b = lesen(benoetigt), v = lesen(vorhanden);
    if (!b || !v || b[0] !== v[0]) return false;
    return v[1] > b[1] || (v[1] === b[1] && v[2] >= b[2]);
  }

  /**
   * Anforderungen eines Moduls prüfen, ohne etwas zu melden.
   * @param {VersionsAnforderung} benoetigt Text (= Kern) oder { schnittstelle: version }
   * @param {Readonly<Record<string, string>>} [vorhanden] Standard: SCHNITTSTELLEN (für Tests austauschbar)
   * @returns {VersionsPruefung}
   */
  function pruefen(benoetigt, vorhanden) {
    const da = vorhanden || SCHNITTSTELLEN;
    /** @type {Readonly<Record<string, string>>} */
    let liste;
    if (typeof benoetigt === 'string') liste = { kern: benoetigt };
    else if (benoetigt && typeof benoetigt === 'object' && !Array.isArray(benoetigt)) liste = benoetigt;
    else return { ok: false, fehler: ['benötigte Kern-Version fehlt'] };
    const fehler = [];
    const namen = Object.keys(liste);
    if (!namen.length) fehler.push('benötigte Kern-Version fehlt');
    namen.forEach(n => {
      const b = liste[n];
      if (!lesen(b)) fehler.push(n + ': ungültige Version „' + b + '“');
      else if (!da[n]) fehler.push(n + ': Schnittstelle unbekannt');
      else if (!vertraeglich(b, da[n])) fehler.push(n + ': braucht ' + b + ', vorhanden ' + da[n]);
    });
    return { ok: !fehler.length, fehler };
  }

  /**
   * Anforderungen eines Moduls prüfen und Unverträgliches melden (Konsole + probleme()).
   * @param {string} modul Name des Moduls, z. B. 'fach:deutsch'
   * @param {VersionsAnforderung} benoetigt
   * @returns {VersionsPruefung}
   */
  function melden(modul, benoetigt) {
    const p = pruefen(benoetigt);
    if (!p.ok) {
      p.fehler.forEach(f => {
        const teil = f.split(':')[0];
        const b = typeof benoetigt === 'string' ? benoetigt : (benoetigt && benoetigt[teil]) || '';
        gemeldet.push({ modul: String(modul), schnittstelle: teil, benoetigt: String(b), vorhanden: SCHNITTSTELLEN[teil] || null, grund: f });
      });
      try { console.warn('[Denkkick] Modul nicht verträglich:', modul, p.fehler); } catch (e) { /* ohne Konsole */ }
    }
    return p;
  }

  /** Bisher gemeldete Unverträglichkeiten (Kopie). */
  const probleme = () => gemeldet.slice();

  DK.version = { KERN, SCHNITTSTELLEN, lesen, vertraeglich, pruefen, melden, probleme };
})();
