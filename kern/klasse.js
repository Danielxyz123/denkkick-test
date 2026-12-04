// @ts-check
/// <reference path="typen.d.ts" />
/* =====================================================================
   DENKKICK – Klasse, Schulform und Schuljahr (gemeinsamer Kern, reine Rechnung)
   Kind-Profil: klasse 1–10, schulform ab Klasse 5 ('gymnasium' | 'real-gesamt' | null = noch offen),
   schuljahr = Startjahr des Schuljahrs, zu dem die Klasse gehört (2026 = Schuljahr 2026/27).

   Klassenwechsel automatisch zum 1. August (Ortszeit des Geräts): wechsel(profil, jetzt) rechnet,
   ohne das Profil zu ändern; der Aufrufer übernimmt das Ergebnis. Eltern korrigieren mit setzen().
   Bundesland (abweichender Schuljahresbeginn) kommt später.
   Quartale wie im Lehrplan: 1. Aug–Okt, 2. Nov–Jan, 3. Feb–Apr, 4. Mai–Jul.

   DK.klasse = { KLASSEN, SCHULFORMEN, SCHULFORM_AB, gueltigeKlasse, gueltigeSchulform, schulformNoetig,
                 schuljahr, quartal, quartalVon, wechsel, setzen }
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || /** @type {DKNamensraum} */ ({});
  /* Typen (Schulform, KindKlasse, Wechsel, KlasseGesetzt, Zeitpunkt): kern/typen.d.ts */


  const KLASSEN = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  /** Schulformen ab SCHULFORM_AB. Neue Schulform: hier eintragen (Schnittstelle klasse Nebenversion +1). */
  const SCHULFORMEN = Object.freeze({
    gymnasium: Object.freeze({ name: 'Gymnasium' }),
    'real-gesamt': Object.freeze({ name: 'Realschule / Gesamtschule' })
  });
  const SCHULFORM_AB = 5;

  /** @param {unknown} k @returns {k is number} */
  const gueltigeKlasse = k => typeof k === 'number' && KLASSEN.indexOf(k) >= 0;
  /** @param {unknown} s @returns {s is Schulform} */
  const gueltigeSchulform = s => typeof s === 'string' && Object.prototype.hasOwnProperty.call(SCHULFORMEN, s);
  /** Braucht diese Klasse eine Schulform? @param {number} klasse */
  const schulformNoetig = klasse => klasse >= SCHULFORM_AB;

  /**
   * Zeitpunkt prüfen und als Datum liefern. Ungültig (fehlend, NaN, Invalid Date) → TypeError,
   * damit nie NaN in ein Ergebnis gelangt (wie DK.bewertung.auswerten).
   * @param {unknown} jetzt
   * @returns {Date}
   */
  function datum(jetzt) {
    const ms = typeof jetzt === 'number' ? jetzt : jetzt instanceof Date ? jetzt.getTime() : NaN;
    if (!isFinite(ms)) throw new TypeError('DK.klasse: jetzt (ms oder Date) fehlt oder ist ungültig');
    return new Date(ms);
  }

  /**
   * Startjahr des Schuljahrs zum Zeitpunkt jetzt (ab 1. August das neue).
   * @param {Zeitpunkt} jetzt Zeitpunkt (ms oder Date); ungültig → TypeError
   * @returns {number}
   */
  function schuljahr(jetzt) {
    const d = datum(jetzt);
    return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  }

  /**
   * Quartal des Schuljahrs nach Datum (1 = Aug–Okt … 4 = Mai–Jul).
   * @param {Zeitpunkt} jetzt  ungültig → TypeError
   * @returns {Quartal}
   */
  function quartal(jetzt) {
    const mo = datum(jetzt).getMonth();
    return mo >= 7 && mo <= 9 ? 1 : mo >= 10 || mo === 0 ? 2 : mo <= 3 ? 3 : 4;
  }

  /**
   * Quartal für ein Kind: von Eltern fest eingestellt, sonst nach Datum.
   * @param {Partial<KindKlasse> | null | undefined} profil
   * @param {Zeitpunkt} jetzt  ungültig → TypeError
   * @returns {Quartal}
   */
  function quartalVon(profil, jetzt) {
    const nachDatum = quartal(jetzt);                 // prüft jetzt immer, auch bei fest eingestelltem Quartal
    const q = profil && profil.quartal;
    return q === 1 || q === 2 || q === 3 || q === 4 ? q : nachDatum;
  }

  /**
   * Klassenwechsel zum 1. August ausrechnen (reine Funktion, ändert das Profil nicht).
   * Ohne bekanntes schuljahr (alter Stand) gilt die Klasse für das aktuelle Schuljahr.
   * quartalZuruecksetzen: Klasse gewechselt und Quartal war fest eingestellt → Aufrufer setzt profil.quartal zurück.
   * Liegt das gespeicherte Schuljahr in der Zukunft (Gerätezeit verstellt), bleibt alles, wie es ist.
   * @param {KindKlasse} profil
   * @param {Zeitpunkt} jetzt  ungültig → TypeError
   * @returns {Wechsel}
   */
  function wechsel(profil, jetzt) {
    const sj = schuljahr(jetzt);
    const alt = gueltigeKlasse(profil.klasse) ? profil.klasse : 1;
    const schulform = gueltigeSchulform(profil.schulform) ? profil.schulform : null;
    const gespeichert = typeof profil.schuljahr === 'number' && isFinite(profil.schuljahr) ? profil.schuljahr : null;
    const jahre = gespeichert === null ? 0 : Math.max(0, sj - gespeichert);
    const roh = alt + jahre, klasse = Math.min(10, roh);
    return { klasse, schuljahr: gespeichert !== null && gespeichert > sj ? gespeichert : sj, schulform,
      gewechselt: klasse - alt, schulformFehlt: schulformNoetig(klasse) && !schulform, fertig: roh > 10,
      // fest eingestelltes Quartal gehört zur alten Klasse: nach dem Wechsel zurück auf „nach Datum“
      quartalZuruecksetzen: klasse - alt > 0 && [1, 2, 3, 4].indexOf(/** @type {number} */ (profil.quartal)) >= 0 };
  }

  /**
   * Ergebnis von wechsel() auf ein Profil anwenden (reine Funktion: liefert eine Kopie, das Profil bleibt unverändert).
   * Setzt klasse und schuljahr; bei quartalZuruecksetzen wird quartal = null (wieder nach Datum).
   * @template {KindKlasse} P
   * @param {P} profil
   * @param {Wechsel} w
   * @returns {P}
   */
  function anwenden(profil, w) {
    const neu = Object.assign({}, profil, { klasse: w.klasse, schuljahr: w.schuljahr });
    if (w.quartalZuruecksetzen) neu.quartal = null;
    return neu;
  }

  /**
   * Klasse/Schulform von Hand setzen (Eltern). Gilt ab dem aktuellen Schuljahr.
   * @param {number} klasse 1–10
   * @param {Schulform | null | undefined} schulform ab Klasse 5, sonst wird sie verworfen
   * @param {Zeitpunkt} jetzt  ungültig → TypeError
   * @returns {KlasseGesetzt}
   */
  function setzen(klasse, schulform, jetzt) {
    const sj = schuljahr(jetzt);
    if (!gueltigeKlasse(klasse)) return { ok: false, fehler: 'Klasse muss 1 bis 10 sein' };
    if (schulform !== null && schulform !== undefined && !gueltigeSchulform(schulform)) return { ok: false, fehler: 'unbekannte Schulform „' + schulform + '“' };
    return { ok: true, klasse, schulform: schulformNoetig(klasse) && schulform ? schulform : null, schuljahr: sj };
  }

  DK.klasse = { KLASSEN, SCHULFORMEN, SCHULFORM_AB, gueltigeKlasse, gueltigeSchulform, schulformNoetig,
    schuljahr, quartal, quartalVon, wechsel, anwenden, setzen };
})();
