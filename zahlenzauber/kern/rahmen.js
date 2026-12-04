// @ts-check
/// <reference path="typen.d.ts" />
/* =====================================================================
   DENKKICK – Design-Rahmen, Hilfen zur Oberfläche (gemeinsamer Kern) – DK.rahmen 1.0.0
   Gehört zu kern/rahmen.css. Nur, was CSS allein nicht kann:
     welt(name, ziel?)        data-welt setzen (nur bekannte Welten)          → true/false
     alter(wert, ziel?)       data-alter="jung" setzen oder entfernen (null)  → true/false
     alterFuerKlasse(k)       Kl. 1–4 → 'jung', sonst null (Labor für Jüngere, Entscheidung F3 04.12.2026)
     dialogNativ()            kann der Browser <dialog>.showModal()?
     oeffnen(dialog, opt?)    modal öffnen; nativ oder Ersatz (Safari 15.0–15.3). opt.ersatz = true erzwingt den Ersatz.
     schliessen(dialog)       schließen; Fokus zurück auf den Auslöser; Ereignis „close“ wie beim nativen Dialog
   Ersatz-Dialoge bilden einen Stapel: EIN Tasten-Lauscher wirkt nur auf den obersten (Esc schließt nur ihn, Tab
   bleibt in ihm), z-index je Ebene. Der Dialog wird an <body> gehängt (Welt/Alter/Lesefreundlich werden
   mitgenommen; nur class="dk-seite" ohne Welt → data-welt="plattform"), alles andere in <body> ist solange inert +
   aria-hidden (gezählt je Element: frei erst, wenn kein Dialog darüber mehr offen ist), die Seite scrollt nicht.
   Am alten Platz steht ein Platzhalter (Kommentar); verschwindet er oder der Dialog (Ansicht neu gebaut), baut ein Beobachter ihn
   sofort ab und entfernt ihn (keine Tastenfalle, keine doppelten ids). Produkte hängen Stile und Ereignisse daher
   an den Dialog selbst, nicht per Nachfahren-Selektor/Delegation an ihren Behälter.
   Kein Speicher, kein Netz. Safari 15: ES2021, kein .at(), kein Lookbehind.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || /** @type {DKNamensraum} */ ({});

  /** @type {ReadonlyArray<RahmenWelt>} */
  const WELTEN = Object.freeze(['plattform', 'zauber', 'agenten', 'labor']);
  const FOKUSSIERBAR = 'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
  const MITNEHMEN = ['data-welt', 'data-alter', 'data-lesefreundlich', 'data-bewegung', 'dir'];
  const Z_BASIS = 1000;

  /** @param {Element | undefined} ziel @returns {Element} */
  const element = ziel => ziel || document.documentElement;

  /**
   * Welt setzen (Tokens aus kern/rahmen.css).
   * @param {string} name plattform | zauber | agenten | labor
   * @param {Element} [ziel] Standard: <html>
   * @returns {boolean} false = unbekannte Welt, nichts geändert
   */
  function welt(name, ziel) {
    if (WELTEN.indexOf(/** @type {RahmenWelt} */ (name)) < 0) return false;
    element(ziel).setAttribute('data-welt', name);
    return true;
  }

  /**
   * Altersmodifikator setzen („jung“: große Treffer, weiche Radien, Rundschrift) oder entfernen (null).
   * @param {'jung' | null} wert
   * @param {Element} [ziel] Standard: <html>
   * @returns {boolean} false = unbekannter Wert, nichts geändert
   */
  function alter(wert, ziel) {
    if (wert === null) { element(ziel).removeAttribute('data-alter'); return true; }
    if (wert !== 'jung') return false;
    element(ziel).setAttribute('data-alter', 'jung');
    return true;
  }

  /**
   * Altersmodifikator zur Klasse: Kl. 1–4 → 'jung', Kl. 5–10 und Ungültiges → null.
   * @param {unknown} klasse
   * @returns {'jung' | null}
   */
  function alterFuerKlasse(klasse) {
    return typeof klasse === 'number' && Number.isInteger(klasse) && klasse >= 1 && klasse <= 4 ? 'jung' : null;
  }

  /** @returns {boolean} */
  function dialogNativ() {
    return typeof window.HTMLDialogElement === 'function' && typeof window.HTMLDialogElement.prototype.showModal === 'function';
  }

  /** @param {HTMLElement} d @returns {HTMLElement[]} */
  const fokusZiele = d => Array.prototype.slice.call(d.querySelectorAll(FOKUSSIERBAR)).filter((/** @type {any} */ el) =>
    !el.disabled && !el.closest('fieldset[disabled], [inert], [hidden]') && el.getAttribute('aria-disabled') !== 'true' && el.getClientRects().length > 0);

  /** @param {Element | null} el @returns {boolean} */
  const fokusZurueck = el => {
    if (!el || !el.isConnected || typeof (/** @type {HTMLElement} */ (el)).focus !== 'function') return false;
    (/** @type {HTMLElement} */ (el)).focus();
    return document.activeElement === el;
  };

  /* ---------- Ersatz-Stapel ----------
     Ebene: { d, hinter, ausloeser, platz (Eltern + Nachbar zum Zurückhängen), alt (Attribute vorher), versteckt (von
     dieser Ebene inert/aria-hidden gesetzte Elemente), tabindex (selbst gesetzt) } */
  /** @typedef {{ d: HTMLElement, hinter: HTMLElement, ausloeser: Element | null, eltern: Node | null, platz: Comment | null,
   *    alt: Record<string, string | null>, versteckt: Element[], tabindex: boolean }} Ebene */
  /** @type {Ebene[]} */
  const stapel = [];
  let lauscherAn = false;
  /** @type {string | null} */
  let ueberlaufVorher = null;
  /** native Dialoge: Auslöser für die Rückgabe des Fokus @type {WeakMap<HTMLElement, Element | null>} */
  const nativAusloeser = new WeakMap();
  /** Sperre je Element gezählt (mehrere Ebenen): n, und was vorher war
   *  @type {Map<Element, { n: number, inert: boolean, aria: string | null }>} */
  const gesperrt = new Map();
  /** @type {MutationObserver | null} */
  let beobachter = null;

  /** @param {Element} el */
  function sperren(el) {
    const g = gesperrt.get(el);
    if (g) { g.n++; return; }
    gesperrt.set(el, { n: 1, inert: el.hasAttribute('inert'), aria: el.getAttribute('aria-hidden') });
    el.setAttribute('inert', '');
    el.setAttribute('aria-hidden', 'true');
  }
  /** @param {Element} el */
  function freigeben(el) {
    const g = gesperrt.get(el);
    if (!g || --g.n > 0) return;
    gesperrt.delete(el);
    if (!g.inert) el.removeAttribute('inert');
    if (g.aria === null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', g.aria);
  }

  /** Ebenen abräumen, deren Dialog oder alter Platz nicht mehr im DOM ist (Ansicht neu gebaut, keine Tastenfalle) */
  function aufraeumen() {
    for (let i = stapel.length - 1; i >= 0; i--) {
      const e = stapel[i];
      if (!e.d.isConnected || (e.platz !== null && !e.platz.isConnected)) abbauen(e, false);   // Platzhalter weg = Ansicht neu gebaut
    }
  }

  /** @param {KeyboardEvent} e */
  function taste(e) {
    aufraeumen();
    const oben = stapel[stapel.length - 1];
    if (!oben) return;
    const d = oben.d;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopPropagation(); schliessen(d); return; }
    if (e.key !== 'Tab') return;
    const z = fokusZiele(d);
    if (!z.length) { e.preventDefault(); return; }
    const erstes = z[0], letztes = z[z.length - 1], jetzt = document.activeElement;
    const drin = !!jetzt && d.contains(jetzt);
    if (e.shiftKey && (jetzt === erstes || !drin)) { e.preventDefault(); letztes.focus(); }
    else if (!e.shiftKey && (jetzt === letztes || !drin)) { e.preventDefault(); erstes.focus(); }
  }
  function lauscher() {
    const an = stapel.length > 0;
    if (an === lauscherAn) return;
    if (an) document.addEventListener('keydown', taste, true); else document.removeEventListener('keydown', taste, true);
    lauscherAn = an;
    if (an && typeof MutationObserver === 'function') { beobachter = new MutationObserver(aufraeumen); beobachter.observe(document.body, { childList: true, subtree: true }); }
    else if (!an && beobachter) { beobachter.disconnect(); beobachter = null; }
    const html = document.documentElement;
    if (an) { ueberlaufVorher = html.style.overflow; html.style.overflow = 'hidden'; }          // Seite scrollt nicht
    else { html.style.overflow = ueberlaufVorher || ''; ueberlaufVorher = null; }
  }

  /** Ersatz öffnen @param {HTMLElement} d */
  function ersatzOeffnen(d) {
    aufraeumen();
    const ausloeser = document.activeElement;
    /** @type {Record<string, string | null>} */
    const alt = {};
    ['role', 'aria-modal'].concat(MITNEHMEN).forEach(a => { alt[a] = d.getAttribute(a); });
    const eltern = d.parentNode;
    // Platzhalter am alten Platz: verschwindet er (z. B. behaelter.innerHTML = …), gehört der Dialog zur alten Ansicht
    const platz = eltern ? document.createComment('dk-dialog') : null;
    if (platz && eltern) eltern.insertBefore(platz, d);
    // Welt, Alter, Lesefreundlich, Richtung vom bisherigen Platz mitnehmen (am <body> fehlen sie sonst)
    MITNEHMEN.forEach(a => {
      if (d.hasAttribute(a)) return;
      const quelle = eltern && eltern.nodeType === 1 ? (/** @type {Element} */ (eltern)).closest('[' + a + ']') : null;
      if (quelle) d.setAttribute(a, /** @type {string} */ (quelle.getAttribute(a)));
    });
    // Rahmen nur über class="dk-seite" (ohne Welt): am <body> fehlten sonst Tokens und Fokusregel → Plattform
    if (!d.hasAttribute('data-welt') && eltern && eltern.nodeType === 1 && (/** @type {Element} */ (eltern)).closest('.dk-seite') && !document.body.closest('.dk-seite, [data-welt]')) d.setAttribute('data-welt', 'plattform');
    const hinter = document.createElement('div');
    hinter.className = 'dk-dialog-hinter';
    hinter.setAttribute('aria-hidden', 'true');
    if (d.hasAttribute('data-welt')) hinter.setAttribute('data-welt', /** @type {string} */ (d.getAttribute('data-welt')));
    const ebene = stapel.length;
    hinter.style.zIndex = String(Z_BASIS + 2 * ebene);
    d.style.zIndex = String(Z_BASIS + 2 * ebene + 1);
    document.body.appendChild(hinter);
    document.body.appendChild(d);                                   // fixed nie unter transform eines Vorfahren
    /** @type {Element[]} */
    const versteckt = Array.prototype.filter.call(document.body.children, (/** @type {Element} */ el) => el !== d && el !== hinter);
    versteckt.forEach(sperren);
    d.setAttribute('open', '');
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.classList.add('dk-dialog--ersatz');
    const z = fokusZiele(d);
    const tabindex = !z.length && !d.hasAttribute('tabindex');
    if (tabindex) d.setAttribute('tabindex', '-1');
    stapel.push({ d, hinter, ausloeser, eltern, platz, alt, versteckt, tabindex });
    lauscher();
    if (z.length) z[0].focus(); else d.focus();
  }

  /** Ebene abbauen (Reihenfolge egal); Fokus nur, wenn sie oben lag @param {Ebene} e @param {boolean} fokus */
  function abbauen(e, fokus) {
    const i = stapel.indexOf(e);
    if (i < 0) return;
    const warOben = i === stapel.length - 1;
    stapel.splice(i, 1);
    if (e.hinter.parentNode) e.hinter.parentNode.removeChild(e.hinter);
    e.versteckt.forEach(freigeben);
    const d = e.d;
    d.removeAttribute('open');
    d.classList.remove('dk-dialog--ersatz');
    d.style.zIndex = '';
    if (e.tabindex) d.removeAttribute('tabindex');
    Object.keys(e.alt).forEach(a => { const v = e.alt[a]; if (v === null) d.removeAttribute(a); else d.setAttribute(a, v); });
    const platz = e.platz, daheim = !!platz && platz.isConnected && !!platz.parentNode;
    if (d.isConnected && daheim) (/** @type {Node} */ (/** @type {Comment} */ (platz).parentNode)).insertBefore(d, platz);
    if (platz && platz.parentNode) platz.parentNode.removeChild(platz);
    lauscher();
    if (d.isConnected) d.dispatchEvent(new Event('close'));
    if (!daheim && d.parentNode) d.parentNode.removeChild(d);         // alter Platz weg (oder nie da): Dialog nicht stehen lassen
    if (!fokus || !warOben) return;
    if (fokusZurueck(e.ausloeser)) return;
    const darunter = stapel[stapel.length - 1];                      // Auslöser weg: in den Dialog darunter
    if (darunter) { const z = fokusZiele(darunter.d); if (z.length) z[0].focus(); else darunter.d.focus(); }
  }

  /**
   * Dialog modal öffnen (natives <dialog> oder Ersatz).
   * @param {HTMLElement} d
   * @param {{ ersatz?: boolean }} [opt]
   * @returns {void}
   */
  function oeffnen(d, opt) {
    if (!d || d.hasAttribute('open')) return;
    if (dialogNativ() && !(opt && opt.ersatz) && typeof (/** @type {any} */ (d)).showModal === 'function') {
      const ausloeser = document.activeElement;
      const zu = () => { fokusZurueck(nativAusloeser.get(d) || null); nativAusloeser.delete(d); };
      nativAusloeser.set(d, ausloeser);
      d.addEventListener('close', zu, { once: true });
      try { (/** @type {HTMLDialogElement} */ (d)).showModal(); return; }
      catch (e) { d.removeEventListener('close', zu); nativAusloeser.delete(d); }   // z. B. nicht im DOM: Ersatz versuchen
    }
    ersatzOeffnen(d);
  }

  /**
   * Dialog schließen; Fokus zurück auf den Auslöser.
   * @param {HTMLElement} d
   * @returns {void}
   */
  function schliessen(d) {
    if (!d) return;
    let e = null;
    for (let i = 0; i < stapel.length; i++) if (stapel[i].d === d) e = stapel[i];
    if (e) { abbauen(e, true); return; }
    if (typeof (/** @type {any} */ (d)).close === 'function' && d.hasAttribute('open')) (/** @type {HTMLDialogElement} */ (d)).close();
  }

  DK.rahmen = { WELTEN, welt, alter, alterFuerKlasse, dialogNativ, oeffnen, schliessen };
})();
