/* =====================================================================
   DENKKICK – Denkprofil (gemeinsamer Kern, ohne Oberfläche)
   Denkfähigkeiten aus den Denkspielen (games/) beurteilen. Genutzt von:
     - games/kern/faehigkeiten.js  (Messen im Spiel, Training)
     - seiten/portal-denkprofil.js (Anzeige im Elternportal)
   Daten liegen im Kinderprofil unter p.dk.faehigkeiten = { spielId: { faehigkeit: [Werte 0–100, …] } },
   Messtage unter p.dk.messtage = { spielId: { faehigkeit: ['YYYY-MM-DD', …] } } (für das Denk-Urteil in DK.bewertung).
   Wert einer Fähigkeit = Mittel der letzten FENSTER Messungen, erst ab MIN_RUNDEN Messungen.
   ===================================================================== */
(function () {
  'use strict';
  const ZZ = window.ZZ = window.ZZ || {};
  const FENSTER = 20, MIN_RUNDEN = 3;

  /* Alle Denkfähigkeiten (spielübergreifend). Neue Fähigkeit: hier eintragen. */
  const FAEHIGKEITEN = {
    planen: { name: 'Vorausplanen', text: 'Den Weg erst im Kopf durchgehen und dann den kürzesten finden.' },
    schleifen: { name: 'Muster & Schleifen', text: 'Wiederholungen erkennen und zusammenfassen.' },
    orientierung: { name: 'Räumliches Denken', text: 'Links und rechts aus Sicht des Roboters, auch wenn er auf dich zuschaut.' },
    fehlersuche: { name: 'Fehler finden', text: 'Ein Programm prüfen, den Fehler entdecken und reparieren.' },
    reihenfolge: { name: 'Reihenfolge & Zwischenschritte', text: 'Erkennen, was zuerst aus dem Weg muss, und Teile geschickt zwischenparken.' }
  };
  /* Spiele mit Namen (für Anzeigen außerhalb von games/, z. B. Elternportal) */
  const SPIELE = { 'robo-labor': 'Robo-Labor', greifarm: 'Greifarm-Werkstatt', roboterarm: 'Roboterarm 3D' };

  const istObjekt = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const speicher = dk => { if (!istObjekt(dk.faehigkeiten)) dk.faehigkeiten = {}; return dk.faehigkeiten; };

  const zwei = n => String(n).padStart(2, '0');
  const heute = () => { const d = new Date(Date.now()); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };

  /* Messwerte 0…1 einer Runde eintragen (unbekannte Fähigkeiten und ungültige Werte werden übergangen).
     tag (YYYY-MM-DD, Ortszeit; Standard heute) kommt in dk.messtage[spiel][faehigkeit] – verschiedene Tage, höchstens FENSTER. */
  function eintragen(dk, spiel, werte, tag) {
    const s = speicher(dk), sp = s[spiel] = istObjekt(s[spiel]) ? s[spiel] : {};
    const t = typeof tag === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(tag) ? tag : heute();
    if (!istObjekt(dk.messtage)) dk.messtage = {};
    const mt = dk.messtage[spiel] = istObjekt(dk.messtage[spiel]) ? dk.messtage[spiel] : {};
    Object.keys(werte || {}).forEach(k => {
      const w = werte[k];
      if (!FAEHIGKEITEN[k] || typeof w !== 'number' || !isFinite(w)) return;
      const l = sp[k] = Array.isArray(sp[k]) ? sp[k] : [];
      l.push(Math.round(Math.max(0, Math.min(1, w)) * 100));
      if (l.length > FENSTER) l.splice(0, l.length - FENSTER);
      const d = mt[k] = Array.isArray(mt[k]) ? mt[k] : [];
      if (d.indexOf(t) < 0) d.push(t);
      if (d.length > FENSTER) d.splice(0, d.length - FENSTER);
    });
  }

  /* Anzahl verschiedener Messtage einer Fähigkeit (ein Spiel oder alle). Alte Daten ohne Messtage: 0. */
  function tage(dk, faehigkeit, spiel) {
    const m = dk && istObjekt(dk.messtage) ? dk.messtage : {}, gesehen = {};
    Object.keys(m).forEach(id => {
      if ((spiel && id !== spiel) || !istObjekt(m[id]) || !Array.isArray(m[id][faehigkeit])) return;
      m[id][faehigkeit].forEach(t => { if (typeof t === 'string') gesehen[t] = true; });
    });
    return Object.keys(gesehen).length;
  }

  /* Profil eines Spiels oder (ohne spiel) aller Spiele: { faehigkeit: { wert: 0–100 | null, runden } } */
  function profil(dk, spiel) {
    const s = dk && istObjekt(dk.faehigkeiten) ? dk.faehigkeiten : {}, erg = {};
    Object.keys(FAEHIGKEITEN).forEach(k => {
      let l = [];
      Object.keys(s).forEach(id => { if ((!spiel || id === spiel) && istObjekt(s[id]) && Array.isArray(s[id][k])) l = l.concat(s[id][k]); });
      erg[k] = { wert: l.length >= MIN_RUNDEN ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null, runden: l.length };
    });
    return erg;
  }

  /* Empfehlung fürs Training: schwächste bewertete Fähigkeit, sonst die mit den wenigsten Messungen */
  function empfehlung(dk, spiel, schluessel) {
    const p = profil(dk, spiel);
    return schluessel.slice().sort((a, b) => {
      const wa = p[a].wert, wb = p[b].wert;
      if (wa === null || wb === null) return wa === null && wb === null ? p[a].runden - p[b].runden : wa === null ? -1 : 1;
      return wa - wb;
    })[0];
  }

  /* Hat das Kind schon Denkspiele gespielt? */
  const hatDaten = dk => !!dk && istObjekt(dk.faehigkeiten) && Object.keys(dk.faehigkeiten).length > 0;

  ZZ.denkprofil = { FAEHIGKEITEN, SPIELE, FENSTER, MIN_RUNDEN, eintragen, tage, profil, empfehlung, hatDaten };
})();
