/* =====================================================================
   CODEKNACKER – Spielrahmen: Zustand, Profile, Ränge, Sektoren und die Schnittstelle ZZ.spiel
   Codeknacker nutzt denselben Kern wie Zahlenzauber (../kern/: Engine, Schema, Sicherung,
   Elternkonto, Wiederholen, Lösungswege) und denselben Spielstand im Browser (ZZ.KEY).
   Ein Kind hat EIN Profil für beide Spiele; Codeknacker zeigt die Kinder ab Klasse 5.
   Eigene Daten des Spiels liegen im Profil unter P.ck (siehe Schema-Feld unten).

   ZZ.spiel (G) ist der Vertrag mit den gemeinsamen Kern-Dateien. Sie erwarten:
     zustand { D, P, kampf }, el, esc, overlay, schliesseOverlay, sprechToast, vorlesen, speichern,
     migriere, karte (= Zentrale), profilWahl, eltern, spielzeiten.regelFuer (Plus)
   ===================================================================== */
(function () {
  'use strict';
  const Z = { D: ZZ.laden(), P: null, kampf: null };
  const G = ZZ.spiel = { zustand: Z, get profil() { return Z.P; }, get aufgabe() { return Z.kampf && Z.kampf.aufgabe; } };
  const KLASSEN = [5, 6];

  ZZ.schema.feld('ck', { typ: 'objekt', ergaenzen: true, standard: () => ({ xp: 0, missionen: 0, sektoren: {}, farbe: 'cyan' }), text: 'Codeknacker: Erfahrung, Missionen je Sektor, Agentenfarbe' });

  /* ---------- Sektoren der Zentrale (Missionsgebiete) ----------
     Neuer Sektor: Eintrag hier (bereiche = Engine-Bereiche, farbe = CSS-Klasse). Die Zentrale zeigt nur
     Sektoren, in denen für das Kind Themen aktiv sind (z. B. Signal-Labor erst ab Klasse 6). */
  const SEKTOREN = [
    { id: 'zahlen', name: 'Zahlen-Tresor', text: 'Große Zahlen, Rechnen, Potenzen, Terme, Teilbarkeit', bereiche: ['zahlen'], farbe: 'cyan',
      icon: '<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="5"/><path d="M24 9v5M24 34v5M9 24h5M34 24h5"/>' },
    { id: 'groessen', name: 'Mess-Labor', text: 'Einheiten, Zeit, Geld, Maßstab', bereiche: ['groessen'], farbe: 'gelb',
      icon: '<path d="M8 34l26-26 6 6-26 26z"/><path d="M14 28l3 3M19 23l3 3M24 18l3 3M29 13l3 3"/>' },
    { id: 'raum', name: 'Geo-Radar', text: 'Linien, Vierecke, Winkel, Flächen, Körper', bereiche: ['raum'], farbe: 'gruen',
      icon: '<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9"/><path d="M24 24l11-11"/><circle cx="30" cy="30" r="2"/>' },
    { id: 'signal', name: 'Signal-Labor', text: 'Zuordnungen, Tabellen, Graphen', bereiche: ['muster'], farbe: 'lila',
      icon: '<path d="M6 40L18 26l8 6 16-22"/><path d="M6 8v32h36"/><circle cx="18" cy="26" r="2"/><circle cx="26" cy="32" r="2"/>' },
    { id: 'daten', name: 'Daten-Archiv', text: 'Diagramme, Mittelwert, Wahrscheinlichkeit', bereiche: ['daten'], farbe: 'pink',
      icon: '<path d="M10 38V22M19 38V12M28 38V26M37 38V17"/><path d="M6 38h36"/>' }
  ];
  const RAENGE = [
    { ab: 0, name: 'Rekrut' }, { ab: 120, name: 'Kadett' }, { ab: 350, name: 'Agent' }, { ab: 750, name: 'Spezialagent' },
    { ab: 1400, name: 'Code-Experte' }, { ab: 2400, name: 'Elite-Hacker' }, { ab: 4000, name: 'Meister-Hacker' }
  ];
  const FARBEN = { cyan: '#00e5ff', pink: '#ff3df2', gruen: '#3dff9a', gelb: '#ffd23f', lila: '#9d7bff' };
  const MISSION = { schloesser: 6, xpRichtig: 10, xpSerie: 5, xpGeknackt: 25, xpPerfekt: 15, stufeAlle: 3 };

  function rang(p) {
    const xp = (p.ck && p.ck.xp) || 0; let i = 0;
    RAENGE.forEach((r, j) => { if (xp >= r.ab) i = j; });
    const naechster = RAENGE[i + 1];
    return { i, name: RAENGE[i].name, xp, naechster: naechster || null, anteil: naechster ? (xp - RAENGE[i].ab) / (naechster.ab - RAENGE[i].ab) : 1 };
  }
  function sektorStand(p, id) { const s = p.ck.sektoren[id] = p.ck.sektoren[id] || { missionen: 0, best: 0 }; return s; }
  /* aktive Themen eines Sektors (ZZ.aktiveModule liefert ohne Treffer alle – hier nicht gewollt) */
  const sektorModule = (p, s) => ZZ.aktiveModule(p, s.bereiche).filter(m => s.bereiche.indexOf(m.bereich) >= 0);
  const sicherheitsstufe = s => 1 + Math.floor(s.missionen / MISSION.stufeAlle);

  function neuesProfil(name, klasse, farbe) {
    const p = ZZ.schema.aktualisieren({ id: 'p' + Date.now().toString(36), name, klasse, avatar: {} });
    p.ck.farbe = farbe; return p;
  }
  const istAgent = p => p && KLASSEN.indexOf(p.klasse) >= 0;

  /* ---------- Oberfläche ---------- */
  const $ = s => document.querySelector(s);
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function zeige(id) { document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; }); window.scrollTo(0, 0); }
  function overlay(html, cls) {
    schliesseOverlay();
    const o = el('div', 'overlay ' + (cls || '')), k = el('div', 'overlay-karte', html);
    o.appendChild(k);
    o.addEventListener('click', e => { if (e.target === o && !o.classList.contains('fest')) schliesseOverlay(); });
    document.body.appendChild(o);
    return k;
  }
  function schliesseOverlay() { document.querySelectorAll('.overlay').forEach(o => o.remove()); }
  function sprechToast(t) { const x = el('div', 'toast', esc(t)); document.body.appendChild(x); setTimeout(() => x.remove(), 2200); }
  function vorlesen(html) {
    try {
      const t = el('div', '', html).textContent.replace(/☐/g, ' wie viel ').replace(/·/g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/−/g, ' minus ');
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = 0.95; speechSynthesis.speak(u);
    } catch (e) { /* nicht verfügbar */ }
  }
  /* Agenten-Emblem: Sechseck mit Initiale in der Agentenfarbe */
  function emblem(p, gross) {
    const f = FARBEN[(p.ck && p.ck.farbe) || 'cyan'] || FARBEN.cyan, b = gross ? 64 : 40;
    return '<svg class="emblem" viewBox="0 0 40 40" width="' + b + '" height="' + b + '" aria-hidden="true"><polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="none" stroke="' + f + '" stroke-width="2.5"/>' +
      '<text x="20" y="26" text-anchor="middle" fill="' + f + '" font-size="16" font-weight="700" font-family="ui-monospace,Menlo,Consolas,monospace">' + esc((p.name || '?').charAt(0).toUpperCase()) + '</text></svg>';
  }

  /* Quartalswahl (Agent anlegen, Elternbereich): null = automatisch nach Datum */
  function quartalWahl(box, wert, wenn) {
    box.innerHTML = '';
    [null, 1, 2, 3, 4].forEach(q => {
      const b = el('button', 'wahl' + (q === wert ? ' an' : ''), q ? q + '. Quartal' : 'Automatisch (jetzt ' + ZZ.quartalNachDatum() + '.)');
      b.onclick = () => wenn(q);
      box.appendChild(b);
    });
  }
  const quartalText = p => ZZ.quartal(p) + '. Quartal';

  /* ---------- Speichern (sicherung.js und konto.js hängen sich hier ein) ---------- */
  let gewarnt = false;
  G.speichern = function () {
    const ok = ZZ.speichern();
    if (!ok && !gewarnt) { gewarnt = true; sprechToast('Achtung: Der Spielstand konnte nicht gespeichert werden.'); }
    return ok;
  };

  /* ---------- Plus: Regeln des Elternkontos (gemerkt von Zahlenzauber/Elternportal) ---------- */
  function regelFuer(p) {
    try {
      const c = JSON.parse(localStorage.getItem('zahlenzauber.regeln') || 'null');
      const s = G.konto && G.konto.sitzung();
      if (!c || !c.plus || !p || !s || !s.nutzer || c.nutzer !== s.nutzer.id) return null;
      if (c.plusBis && c.plusBis < new Date().toISOString().slice(0, 10)) return null;
      return ZZ.spielzeiten.vollstaendig((c.kinder || {})[p.id]);
    } catch (e) { return null; }
  }

  const heute = () => new Date().toISOString().slice(0, 10);
  Object.assign(G, {
    KLASSEN, SEKTOREN, RAENGE, FARBEN, MISSION, $, el, esc, zeige, overlay, schliesseOverlay, sprechToast, vorlesen, emblem,
    quartalWahl, quartalText, rang, sektorStand, sektorModule, sicherheitsstufe, neuesProfil, istAgent, heute,
    migriere: p => ZZ.schema.aktualisieren(p),
    spielzeiten: { regelFuer }
  });
})();
