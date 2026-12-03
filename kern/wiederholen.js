/* =====================================================================
   ZAHLENZAUBER – Plus: Verteiltes Wiederholen (Spaced Repetition, Lernkartei nach Leitner)
   Wissenschaftlicher Hintergrund: Verteiltes Üben und Abrufen gehören zu den am besten belegten
   Lernmethoden (Ebbinghaus; Cepeda u. a. 2006; Dunlosky u. a. 2013).

   Ablauf je Thema (Modul):
     1. Aufnahme   Hat das Kind ein Thema geübt (KONFIG.aufnahmeAb richtige Antworten), kommt es
                   in die Kartei, Fach 0. Erste Wiederholung nach KONFIG.abstaende[0] Tagen.
     2. Fällig     Ab dem Fälligkeitstag mischt das Spiel Aufgaben aus dem Thema bei
                   (KONFIG.anteil der Aufgaben, nie in Boss- oder Missionskämpfen).
     3. Abfrage    Die ersten KONFIG.abfrage[1] Antworten im fälligen Thema zählen:
                   mindestens KONFIG.abfrage[0] richtig → ein Fach weiter (längerer Abstand),
                   sonst zurück auf Fach 0 (morgen wieder).
     Das letzte Fach wiederholt sich im längsten Abstand (Auffrischung, „gesichert“).

   Spielstand (Kind, P.wiederholen – wird mit dem Konto abgeglichen):
     { [modulId]: { fach: 0..n, faellig: 'YYYY-MM-DD', seit: 'YYYY-MM-DD', runde: { r, n }, zuletzt: 'YYYY-MM-DD' } }
   Einstellung (Eltern, eltern_einstellungen.kinder[id].wiederholen): true (Standard) | false

   Teil 1 (rein, auch im Elternportal und in den Tests): ZZ.wiederholen
     aufnehmen(P, id, tag) · werten(P, id, richtig, tag) → 'weiter' | 'zurueck' | null
     faellige(P, tag) → [modulId] · uebersicht(P, tag) · aktiv(regel) · tagPlus(tag, n) · heute()
   Teil 2 (nur im Spiel): Andockpunkte 'modulVorrang' und 'antwort'.
   ===================================================================== */
(function () {
  'use strict';
  const KONFIG = {
    abstaende: [1, 3, 7, 21, 60],   // Tage bis zur nächsten Wiederholung je Fach
    aufnahmeAb: 6,                  // so viele richtige Antworten, dann kommt ein Thema in die Kartei
    abfrage: [2, 3],                // von den ersten 3 Antworten im fälligen Thema 2 richtig = bestanden
    anteil: 0.3,                    // so oft kommt eine fällige Wiederholung statt einer normalen Aufgabe
    gesichertAb: 3                  // ab diesem Fach gilt ein Thema als langfristig gesichert (≥ 21 Tage)
  };

  const zwei = n => String(n).padStart(2, '0');
  const tagText = d => d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate());
  const heute = () => tagText(new Date());
  /* Datum (YYYY-MM-DD, Ortszeit) plus n Tage – über 12 Uhr gerechnet, damit Zeitumstellungen nicht stören */
  function tagPlus(tag, n) {
    const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tag || '');
    const d = t ? new Date(Number(t[1]), Number(t[2]) - 1, Number(t[3]), 12) : new Date();
    d.setDate(d.getDate() + n);
    return tagText(d);
  }
  const abstand = fach => KONFIG.abstaende[Math.min(fach, KONFIG.abstaende.length - 1)];
  const modulVon = id => (ZZ.module || []).filter(m => m.id === id)[0] || null;
  const istObjekt = x => !!x && typeof x === 'object' && !Array.isArray(x);

  function kartei(P) {
    if (!istObjekt(P.wiederholen)) P.wiederholen = {};
    return P.wiederholen;
  }

  /* Eltern-Schalter: fehlt die Einstellung, ist das Wiederholen an */
  const aktiv = regel => !!regel && regel.wiederholen !== false;

  /* Thema in die Kartei aufnehmen, sobald es genug geübt ist. Gibt true zurück, wenn neu aufgenommen. */
  function aufnehmen(P, id, tag) {
    const K = kartei(P), s = (P.stand || {})[id];
    if (K[id] || !s || (s.richtig || 0) < KONFIG.aufnahmeAb) return false;
    const t = tag || heute();
    K[id] = { fach: 0, faellig: tagPlus(t, abstand(0)), seit: t, runde: { r: 0, n: 0 }, zuletzt: null };
    return true;
  }

  /* Antwort in einem Thema werten. Nur fällige Themen zählen für die Kartei. */
  function werten(P, id, richtig, tag) {
    const e = kartei(P)[id], t = tag || heute();
    if (!e || e.faellig > t) return null;
    const R = e.runde = istObjekt(e.runde) ? e.runde : { r: 0, n: 0 };
    R.n++; if (richtig) R.r++;
    const bestanden = R.r >= KONFIG.abfrage[0];
    const durchgefallen = R.n - R.r > KONFIG.abfrage[1] - KONFIG.abfrage[0];
    if (!bestanden && !durchgefallen) return null;                                   // Abfrage läuft noch
    e.fach = bestanden ? Math.min(e.fach + 1, KONFIG.abstaende.length - 1) : 0;
    e.faellig = tagPlus(t, abstand(e.fach));
    e.zuletzt = t; e.runde = { r: 0, n: 0 };
    return bestanden ? 'weiter' : 'zurueck';
  }

  /* Heute fällige Themen, am längsten überfällige zuerst. Nur Module, die es gibt und die aktiv sind. */
  function faellige(P, tag) {
    const K = kartei(P), t = tag || heute();
    return Object.keys(K)
      .filter(id => K[id].faellig <= t && modulVon(id) && (!ZZ.modulAktiv || ZZ.modulAktiv(P, modulVon(id))))
      .sort((a, b) => K[a].faellig < K[b].faellig ? -1 : K[a].faellig > K[b].faellig ? 1 : 0);
  }

  /* Für das Elternportal: Zahlen und Liste je Thema */
  function uebersicht(P, tag) {
    const K = kartei(P), t = tag || heute();
    const liste = Object.keys(K).filter(modulVon).map(id => {
      const e = K[id], m = modulVon(id);
      return { id, titel: m.titel, fach: e.fach, faellig: e.faellig, istFaellig: e.faellig <= t, gesichert: e.fach >= KONFIG.gesichertAb, zuletzt: e.zuletzt };
    }).sort((a, b) => a.faellig < b.faellig ? -1 : a.faellig > b.faellig ? 1 : a.titel.localeCompare(b.titel));
    return {
      gesamt: liste.length,
      faellig: liste.filter(x => x.istFaellig).length,
      gesichert: liste.filter(x => x.gesichert).length,
      liste
    };
  }

  window.ZZ = window.ZZ || {};
  ZZ.wiederholen = { KONFIG, aktiv, aufnehmen, werten, faellige, uebersicht, tagPlus, heute };

  /* ===================== Teil 2: im Spiel ===================== */
  if (!ZZ.spiel || !ZZ.bei) return;
  const G = ZZ.spiel, Z = G.zustand;
  const regel = P => G.spielzeiten && P ? G.spielzeiten.regelFuer(P) : null;      // null = kein Plus

  /* Fällige Wiederholungen beimischen. Mission und eigene Trainingsvorgaben haben Vorrang. */
  ZZ.bei('modulVorrang', ctx => {
    const K = Z.kampf, P = ctx.profil;
    if (!K || K.boss || K.mission || !P || !aktiv(regel(P))) return;
    if (ctx.anteil >= 1 || Math.random() >= KONFIG.anteil) return;
    const ids = faellige(P); if (!ids.length) return;
    ctx.ids = ids.slice(0, 3); ctx.anteil = 1; ctx.hinweis = '🔁 Wiederholung – weißt du es noch?';
  });

  ZZ.bei('antwort', ctx => {
    const P = ctx.P, a = ctx.aufgabe;
    if (!P || !a || !a.modul || a.art === 'sicher' || !aktiv(regel(P))) return;
    const ergebnis = werten(P, a.modul.id, ctx.richtig);
    aufnehmen(P, a.modul.id);
    if (ergebnis === 'weiter' && G.sprechToast) G.sprechToast('🔁 Gut erinnert: ' + a.modul.titel + '!');
  });
})();
