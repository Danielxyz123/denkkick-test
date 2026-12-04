// @ts-check
/// <reference path="typen.d.ts" />
/* =====================================================================
   DENKKICK – Speicher (gemeinsamer Kern, ohne Oberfläche) – DK.speicher 1.0.0
   Einzige Speicherschnittstelle des Kerns (PLATTFORM 7.3). Asynchron, Werte als JSON (Kopie, keine Verweise).
     Ziel       IndexedDB (Datenbank „denkkick“, Objektspeicher „daten“, Schlüssel „bereich/schlüssel“)
     Ersatz     localStorage (Präfix „denkkick.speicher/“), sonst RAM (z. B. gesperrter Speicher). Fehler werden nie
                geworfen, sondern als { ok: false, grund } gemeldet – das Kind spielt immer weiter.
     Kein Wechsel ohne Zusammenführen: öffnet IndexedDB (beim Start oder zu spät nach dem Zeitlimit), werden Einträge
                aus dem Ersatz übernommen – der neuere gewinnt (Zeitstempel je Eintrag). Erst wenn ALLE übernommen und
                zurückgelesen sind, werden die Ersatz-Einträge entfernt, und nur, wenn ihr Text noch derselbe ist.
                Scheitert das Zusammenführen, bleibt die Sitzung beim Ersatz (nichts gelöscht).
                Ersatz-Tab läuft noch: ein anderer Tab, der beim Start auf localStorage ausgewichen ist, schreibt dort
                weiter. Seine neuen Einträge werden nicht gelöscht (Text ≠ übernommener Text) und beim nächsten Öffnen
                zusammengeführt (neuerer gewinnt); bis dahin sieht diese Sitzung sie nicht.
     Kontingent GRENZEN.maxBytes (10 MB, Budget Offline-Speicher); darüber oder bei QuotaExceededError → „voll“,
                der alte Wert bleibt. Größe unbekannt (Lesefehler) → vor dem Schreiben nachzählen; geht das nicht,
                wird nichts vergrößert ({ ok: false, grund: 'fehler' }).
     Reihenfolge Zugriffe einer Instanz laufen nacheinander; aendern() liest und schreibt in EINER Transaktion
                (atomar auch über mehrere Tabs), fn muss synchron sein.
     Lesefehler kaputter Eintrag ≠ „nicht vorhanden“: lesen() → { ok: false, grund: 'fehler' }; aendern() und der
                Umzug überschreiben ihn dann nicht.
     Verbindung Versionswechsel durch einen anderen Tab → Verbindung freigeben; verlorene Verbindung → einmal neu
                öffnen (mit demselben Zeitlimit), sonst Fehler melden – die Warteschlange hängt nie.
     Umzug      umziehen() kopiert alte localStorage-Stände (UMZUG) nach IndexedDB: lesen, prüfen, schreiben,
                zurücklesen; nie löschen. Der Merkzettel (_meta/kopie) wird VOR dem Ziel geschrieben; geht das nicht,
                bleibt das Ziel unverändert. Bis die Aufrufer umgestellt sind (aufruferUmgestellt(), Etappe 3), bleibt
                localStorage die Quelle: ein neuerer alter Stand wird beim nächsten umziehen() übernommen, solange das
                Ziel unverändert die letzte Kopie ist (vom Kern geänderte Ziele werden nie überschrieben).
                Live erst aufrufen, wenn kern/engine.js auf DK.speicher umgestellt ist.

   DK.speicher.bereich(name)      → { holen, lesen, setzen, loeschen, liste, aendern } (alle async)
   DK.speicher.bereit()           → Promise<'indexeddb' | 'localstorage' | 'ram'>  (öffnet beim ersten Zugriff)
   DK.speicher.umziehen()         → Promise<Umzugsergebnis>;  aufruferUmgestellt() schließt den Umzug ab
   DK.speicher.zustand()          → { art, bytes (null = unbekannt), voll, fehler }
   DK.speicher.dauerhaft()        → Promise<boolean>  navigator.storage.persist() (nur auf ausdrücklichen Aufruf)
   DK.speicher.neu({ name, idb, ls, alt, maxBytes, oeffnenMs, uhr })  eigene Instanz (Tests, nie der echte Spielstand)
   Bereichsnamen: a–z, 0–9, Bindestrich, optional „:unterbereich“ (z. B. „zahlenzauber“, „profil:k1“).
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || /** @type {DKNamensraum} */ ({});

  const GRENZEN = Object.freeze({
    maxBytes: 10 * 1024 * 1024,   // Budget Offline-Speicher (Welle 3): unter 10 MB, gezählt als UTF-16 (2 Byte je Zeichen)
    oeffnenMs: 3000               // so lange auf IndexedDB warten (Safari hängt manchmal), dann Ersatz (+ Wechsel, wenn spät)
  });
  const VERSION = 1;              // Schema des Speichers (Bereich „_meta“)
  const PRAEFIX = 'denkkick.speicher/';
  const BEREICH = /^[a-z0-9]+(-[a-z0-9]+)*(:[a-z0-9]+(-[a-z0-9]+)*)?$/;
  const META = '_meta';

  /** Alte localStorage-Stände → Bereich/Schlüssel. json: false = Text ohne JSON (Geräte-Kennung).
   *  Nicht übernommen: zahlenzauber.konto (Anmeldung) und zahlenzauber.abgleichBasis (Abgleich) – Konto bleibt unverändert.
   *  @type {ReadonlyArray<{ alt: string, bereich: string, schluessel: string, json: boolean }>} */
  const UMZUG = Object.freeze([
    { alt: 'zahlenzauber.v1', bereich: 'zahlenzauber', schluessel: 'spielstand', json: true },   // Zahlenzauber + Codeknacker
    { alt: 'zahlenzauber.spielzeit', bereich: 'spielzeiten', schluessel: 'zeit', json: true },
    { alt: 'zahlenzauber.regeln', bereich: 'spielzeiten', schluessel: 'regeln', json: true },
    { alt: 'zahlenzauber.geraet', bereich: 'geraet', schluessel: 'id', json: false }
  ]);

  const groesse = (/** @type {string} */ k, /** @type {string} */ v) => (k.length + v.length) * 2;
  const istVoll = (/** @type {any} */ e) => !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22);
  /** JSON-Text eines Werts oder null (nicht speicherbar) @param {unknown} w */
  function alsText(w) {
    if (w === undefined || typeof w === 'function' || typeof w === 'symbol') return null;
    try { const t = JSON.stringify(w); return typeof t === 'string' ? t : null; } catch (e) { return null; }
  }
  /* Gespeichert wird je Eintrag ein Umschlag { z: Zeitstempel ms, w: JSON-Text des Werts } (für das Zusammenführen). */
  const huelle = (/** @type {string} */ text, /** @type {number} */ z) => JSON.stringify({ z, w: text });
  /** @param {string | null} roh @returns {{ ok: true, leer: true } | { ok: true, leer: false, z: number, wert: any } | { ok: false }} */
  function auspacken(roh) {
    if (roh === null || roh === undefined) return { ok: true, leer: true };
    try {
      const u = JSON.parse(roh);
      if (!u || typeof u !== 'object' || typeof u.w !== 'string' || typeof u.z !== 'number') return { ok: false };
      return { ok: true, leer: false, z: u.z, wert: JSON.parse(u.w) };
    } catch (e) { return { ok: false }; }
  }
  /** kurzer Fingerabdruck eines Texts (FNV-1a + Länge) – merkt sich, was zuletzt umgezogen wurde @param {string} t */
  function abdruck(t) {
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return t.length + ':' + h.toString(36);
  }

  /* ---------- Speicherarten (gleiche Form) ----------
     aendern(k, rechne): liest den Rohtext, rechne(roh) → { neu?: string | null (null = entfernen), ergebnis }, schreibt
     im selben Schritt (IndexedDB: eine readwrite-Transaktion) und liefert ergebnis. */
  /** @returns {SpeicherArt} */
  function ram() {
    /** @type {Map<string, string>} */
    const m = new Map();
    return {
      art: 'ram', alle: () => Promise.resolve(Array.from(m.entries())), lesen: k => Promise.resolve(m.has(k) ? /** @type {string} */ (m.get(k)) : null),
      aendern: (k, rechne) => {
        const r = rechne(m.has(k) ? /** @type {string} */ (m.get(k)) : null);
        if (r.neu === null) m.delete(k); else if (r.neu !== undefined) m.set(k, r.neu);
        return Promise.resolve(r.ergebnis);
      },
      schliessen: () => {}
    };
  }
  /** @param {Storage} ls @returns {SpeicherArt | null} */
  function lokal(ls) {
    try { const p = PRAEFIX + '_probe'; ls.setItem(p, '1'); ls.removeItem(p); } catch (e) { return null; }
    return {
      art: 'localstorage',
      alle: () => new Promise(ok => {
        /** @type {[string, string][]} */
        const l = [];
        for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.indexOf(PRAEFIX) === 0) l.push([k.slice(PRAEFIX.length), ls.getItem(k) || '']); }
        ok(l);
      }),
      lesen: k => new Promise(ok => ok(ls.getItem(PRAEFIX + k))),
      aendern: (k, rechne) => new Promise(ok => {
        const r = rechne(ls.getItem(PRAEFIX + k));
        if (r.neu === null) ls.removeItem(PRAEFIX + k); else if (r.neu !== undefined) ls.setItem(PRAEFIX + k, r.neu);
        ok(r.ergebnis);
      }),
      schliessen: () => {}
    };
  }

  /**
   * IndexedDB öffnen (Objektspeicher anlegen, falls nötig). „blocked“ ist kein Fehler: es wird weiter gewartet.
   * @param {any} idb @param {string} name @param {number | undefined} version
   * @param {(r: any) => void} [anfang]  bekommt die Anfrage (für Zeitlimit-Abbruch)
   * @returns {Promise<IDBDatabase>}
   */
  function roheVerbindung(idb, name, version, anfang) {
    return new Promise((ok, nein) => {
      /** @type {any} */
      let r;
      try { r = version === undefined ? idb.open(name) : idb.open(name, version); } catch (e) { nein(e); return; }
      if (!r) { nein(new Error('keine Anfrage')); return; }
      if (anfang) anfang(r);
      r.onupgradeneeded = () => { try { const db = r.result; if (!db.objectStoreNames.contains('daten')) db.createObjectStore('daten'); } catch (e) { /* schon da */ } };
      r.onerror = () => nein(r.error || new Error('IndexedDB'));
      r.onblocked = () => { /* anderer Tab hält eine alte Version offen – weiter warten (Zeitlimit greift) */ };
      r.onsuccess = () => ok(r.result);
    });
  }

  /** roheVerbindung mit Zeitlimit; eine zu spät geöffnete Verbindung wird gleich wieder geschlossen
   *  @param {any} idb @param {string} name @param {number} ms @returns {Promise<IDBDatabase>} */
  function verbindungMitZeit(idb, name, ms) {
    return new Promise((ok, nein) => {
      let aus = false;
      const zeit = setTimeout(() => { aus = true; nein(new Error('Zeitlimit')); }, ms);
      roheVerbindung(idb, name, undefined).then(d => {
        if (aus) { try { d.close(); } catch (e) { /* egal */ } } else { clearTimeout(zeit); ok(d); }
      }, e => { if (!aus) { clearTimeout(zeit); nein(e); } });
    });
  }

  /** @param {any} idb @param {string} name @param {IDBDatabase} erste @param {number} wartenMs @returns {SpeicherArt} */
  function idbArt(idb, name, erste, wartenMs) {
    /** @type {IDBDatabase} */
    let db = erste;
    let verloren = false, zu = false;
    const binden = (/** @type {IDBDatabase} */ d) => {
      d.onversionchange = () => { try { d.close(); } catch (e) { /* egal */ } verloren = true; };    // anderen Tab nicht blockieren
      /** @type {any} */ (d).onclose = () => { verloren = true; };                                     // Verbindung vom Browser getrennt
    };
    binden(db);
    async function verbindung() {
      if (zu) throw new Error('geschlossen');
      if (!verloren) return db;
      db = await verbindungMitZeit(idb, name, wartenMs);
      binden(db); verloren = false;
      return db;
    }
    /** @template T @param {(d: IDBDatabase) => Promise<T>} fn @returns {Promise<T>} */
    async function mit(fn) {
      try { return await fn(await verbindung()); }
      catch (e) {
        if (istVoll(e) || zu) throw e;
        const weg = verloren || (e && (/** @type {any} */ (e).name === 'InvalidStateError' || /connection/i.test(String(/** @type {any} */ (e).message))));
        if (!weg) throw e;
        verloren = true;                                   // einmal neu öffnen, dann Fehler melden
        return fn(await verbindung());
      }
    }
    /** @param {IDBDatabase} d @param {IDBTransactionMode} modus @param {(s: IDBObjectStore, setze: (v: any) => void) => void} arbeit */
    const tx = (d, modus, arbeit) => new Promise((ok, nein) => {
      /** @type {IDBTransaction} */
      let t;
      try { t = d.transaction('daten', modus); } catch (e) { nein(e); return; }
      let wert;
      try { arbeit(t.objectStore('daten'), v => { wert = v; }); } catch (e) { try { t.abort(); } catch (x) { /* egal */ } nein(e); return; }
      t.oncomplete = () => ok(wert);
      t.onerror = () => nein(t.error);
      t.onabort = () => nein(t.error || new Error('abgebrochen'));
    });
    return {
      art: 'indexeddb',
      alle: () => mit(d => tx(d, 'readonly', (s, setze) => {
        const k = s.getAllKeys(), v = s.getAll();
        v.onsuccess = () => setze(/** @type {any[]} */ (k.result).map((x, i) => [String(x), String(v.result[i])]));
      })),
      lesen: k => mit(d => tx(d, 'readonly', (s, setze) => { const g = s.get(k); g.onsuccess = () => setze(typeof g.result === 'string' ? g.result : g.result === undefined ? null : String(g.result)); })),
      aendern: (k, rechne) => mit(d => tx(d, 'readwrite', (s, setze) => {
        const g = s.get(k);
        g.onsuccess = () => {
          const r = rechne(typeof g.result === 'string' ? g.result : g.result === undefined ? null : String(g.result));
          setze(r.ergebnis);
          if (r.neu === null) s.delete(k); else if (r.neu !== undefined) s.put(r.neu, k);
        };
      })),
      schliessen: () => { zu = true; try { db.close(); } catch (e) { /* egal */ } }
    };
  }

  /**
   * Eigene Speicher-Instanz. Ohne Angaben: Datenbank „denkkick“, window.indexedDB, window.localStorage.
   * @param {SpeicherOptionen} [opt]
   * @returns {SpeicherInstanz}
   */
  function neu(opt) {
    const o = opt || {};
    const name = o.name || 'denkkick';
    const maxBytes = typeof o.maxBytes === 'number' ? o.maxBytes : GRENZEN.maxBytes;
    const wartenMs = typeof o.oeffnenMs === 'number' ? o.oeffnenMs : GRENZEN.oeffnenMs;
    const uhr = typeof o.uhr === 'function' ? o.uhr : () => Date.now();
    /** @param {'idb' | 'ls' | 'alt'} k @returns {any} */
    const umgebung = k => {
      if (Object.prototype.hasOwnProperty.call(o, k)) return o[k];
      try { return k === 'idb' ? window.indexedDB : window.localStorage; } catch (e) { return null; }
    };
    /** @type {Promise<SpeicherArt> | null} */
    let offen = null;
    /** @type {SpeicherArt | null} */
    let art = null;
    /** @type {number | null} */
    let bytes = 0;
    let voll = false, geschlossen = false;
    /** @type {string | null} */
    let fehler = null;
    /** @type {Promise<unknown>} */
    let schlange = Promise.resolve();

    /** belegte Bytes aus dem echten Speicher (bei Lesefehler: unbekannt) */
    async function zaehlen() {
      try { bytes = (await /** @type {SpeicherArt} */ (art).alle()).reduce((s, e) => s + groesse(e[0], e[1]), 0); }
      catch (e) { bytes = null; fehler = 'lesen'; }
    }
    /** Einträge aus dem Ersatz verlustfrei nach IndexedDB: neuerer gewinnt. Quelle erst entfernen, wenn alle übernommen
     *  sind, und nur Einträge, deren Text seitdem unverändert ist (anderer Ersatz-Tab). Wirft bei Fehlern.
     *  @param {SpeicherArt} quelle @param {SpeicherArt} ziel */
    async function zusammenfuehren(quelle, ziel) {
      /** @type {[string, string][]} */
      const erledigt = [];
      for (const e of await quelle.alle()) {
        const k = e[0], roh = e[1], q = auspacken(roh);
        if (!q.ok || q.leer) { fehler = 'zusammenfuehren'; continue; }                 // kaputt: in der Quelle lassen
        const z = /** @type {{ z: number }} */ (q).z;
        const r = await ziel.aendern(k, alt => {
          const a = auspacken(alt);
          if (a.ok && !a.leer && /** @type {{ z: number }} */ (a).z >= z) return { ergebnis: 'behalten' };   // Ziel ist neuer
          return { neu: roh, ergebnis: 'geschrieben' };
        });
        if (r === 'geschrieben' && (await ziel.lesen(k)) !== roh) { fehler = 'zusammenfuehren'; continue; }
        erledigt.push([k, roh]);
      }
      for (const e of erledigt) {
        const roh = e[1];
        await quelle.aendern(e[0], alt => (alt === roh ? { neu: null, ergebnis: true } : { ergebnis: false }));
      }
    }
    /** IndexedDB kam erst nach dem Zeitlimit: in der Reihe zusammenführen und wechseln @param {SpeicherArt} idbA */
    function spaetDa(idbA) {
      if (geschlossen) { idbA.schliessen(); return; }
      reihe(async alt => {
        if (alt.art === 'indexeddb') { idbA.schliessen(); return; }
        try { await zusammenfuehren(alt, idbA); } catch (e) { fehler = 'wechsel'; idbA.schliessen(); return; }
        art = idbA; await zaehlen();
      }).catch(() => undefined);
    }
    function oeffnen() {
      if (offen) return offen;
      offen = (async () => {
        const idb = umgebung('idb'), ls = umgebung('ls');
        const ersatz = ls ? lokal(ls) : null;
        /** @type {SpeicherArt | null} */
        let a = null;
        if (idb) {
          a = await new Promise(fertig => {
            let zuSpaet = false;
            const zeit = setTimeout(() => { zuSpaet = true; fertig(null); }, wartenMs);
            roheVerbindung(idb, name, 1).then(db => {
              const x = idbArt(idb, name, db, wartenMs);
              if (zuSpaet) spaetDa(x); else { clearTimeout(zeit); fertig(x); }
            }, () => { if (!zuSpaet) { clearTimeout(zeit); fertig(null); } });
          });
        }
        if (a && ersatz) {
          try { await zusammenfuehren(ersatz, a); }
          catch (e) { fehler = 'zusammenfuehren'; a.schliessen(); a = null; }      // beim Ersatz bleiben, nichts verloren
        }
        art = a || ersatz || ram();
        await zaehlen();
        return art;
      })();
      return offen;
    }
    /** nacheinander ausführen (Warteschlange) mit der aktuellen Speicherart @template T @param {(a: SpeicherArt) => Promise<T>} fn @returns {Promise<T>} */
    function reihe(fn) {
      const p = schlange.then(() => oeffnen()).then(() => fn(/** @type {SpeicherArt} */ (art)));
      schlange = p.catch(() => undefined);
      return p;
    }
    /** Schreiben über aendern der Speicherart: Kontingent prüfen, Fehler übersetzen
     *  @param {SpeicherArt} a @param {string} k @param {(alt: string | null) => ({ neu?: string | null, ergebnis: SpeicherErgebnis })} rechne
     *  @returns {Promise<SpeicherErgebnis>} */
    async function schreibe(a, k, rechne) {
      let delta = 0;
      if (bytes === null) await zaehlen();                 // Größe unbekannt: erst nachzählen
      try {
        const r = await a.aendern(k, alt => {
          const x = rechne(alt);
          if (x.neu === undefined) return x;
          const vorher = alt === null ? 0 : groesse(k, alt), nachher = x.neu === null ? 0 : groesse(k, x.neu);
          if (nachher > vorher && bytes === null) return { ergebnis: { ok: false, grund: 'fehler' } };   // Grenze nicht prüfbar
          if (nachher > vorher && /** @type {number} */ (bytes) - vorher + nachher > maxBytes) return { ergebnis: { ok: false, grund: 'voll' } };
          delta = nachher - vorher;
          return x;
        });
        if (r.ok) { if (bytes !== null) bytes += delta; voll = false; } else if (r.grund === 'voll') voll = true;
        return r;
      } catch (e) {
        if (istVoll(e)) { voll = true; return { ok: false, grund: 'voll' }; }
        fehler = 'schreiben'; return { ok: false, grund: 'fehler' };
      }
    }
    const gueltigerSchluessel = (/** @type {unknown} */ k) => typeof k === 'string' && k.length > 0 && k.length <= 200;

    /** @param {string} ns @param {boolean} [intern] @returns {SpeicherBereich} */
    function bereich(ns, intern) {
      if (typeof ns !== 'string' || (!intern && !BEREICH.test(ns))) throw new TypeError('DK.speicher.bereich: ungültiger Name „' + ns + '“');
      const voll_ = (/** @type {string} */ k) => ns + '/' + k;
      /** @param {string} k @returns {Promise<SpeicherLesen>} */
      const lesen = k => !gueltigerSchluessel(k) ? Promise.resolve({ ok: false, grund: 'ungueltig' }) : reihe(async a => {
        let roh;
        try { roh = await a.lesen(voll_(k)); } catch (e) { fehler = 'lesen'; return { ok: false, grund: 'fehler' }; }
        const u = auspacken(roh);
        if (!u.ok) return { ok: false, grund: 'fehler' };
        return { ok: true, wert: u.leer ? undefined : /** @type {{ wert: any }} */ (u).wert };
      });
      return {
        lesen,
        holen: k => lesen(k).then(r => (r.ok ? r.wert : undefined)),
        setzen: (k, wert) => {
          const text = alsText(wert);
          if (!gueltigerSchluessel(k) || text === null) return Promise.resolve({ ok: false, grund: 'ungueltig' });
          return reihe(a => schreibe(a, voll_(k), () => ({ neu: huelle(text, uhr()), ergebnis: { ok: true } })));
        },
        loeschen: k => !gueltigerSchluessel(k) ? Promise.resolve({ ok: false, grund: 'ungueltig' })
          : reihe(a => schreibe(a, voll_(k), () => ({ neu: null, ergebnis: { ok: true } }))),
        liste: () => reihe(async a => {
          try { return (await a.alle()).map(e => e[0]).filter(k => k.indexOf(ns + '/') === 0).map(k => k.slice(ns.length + 1)).sort(); }
          catch (e) { fehler = 'lesen'; return []; }
        }),
        aendern: (k, fn) => !gueltigerSchluessel(k) ? Promise.resolve({ ok: false, grund: 'ungueltig' }) : reihe(a => schreibe(a, voll_(k), alt => {
          const u = auspacken(alt);
          if (!u.ok) return { ergebnis: { ok: false, grund: 'fehler' } };                  // kaputt ≠ leer: nicht überschreiben
          let wert;
          try { wert = fn(u.leer ? undefined : /** @type {{ wert: any }} */ (u).wert); } catch (e) { return { ergebnis: { ok: false, grund: 'fehler' } }; }
          const text = alsText(wert);
          if (text === null) return { ergebnis: { ok: false, grund: 'ungueltig' } };
          return { neu: huelle(text, uhr()), ergebnis: { ok: true, wert: JSON.parse(text) } };
        }))
      };
    }

    /** @returns {Promise<Umzugsergebnis>} */
    async function umziehen() {
      const a = await oeffnen();
      /** @type {Umzugsergebnis} */
      const erg = { art: a.art, schon: false, uebernommen: [], fehlerhaft: [], voll: [], behalten: [] };
      if (a.art !== 'indexeddb') return erg;            // im Ersatz nichts verdoppeln (localStorage ist knapp)
      const meta = bereich(META, true);
      const fertig = await meta.lesen('aufrufer');
      if (fertig.ok && fertig.wert === true) { erg.schon = true; return erg; }
      const k = await meta.lesen('kopie');
      if (!k.ok) { erg.fehlerhaft.push(META); return erg; }
      /** @type {Record<string, { alt: string, ziel: string, vorher?: string }>} */
      const kopie = k.wert && typeof k.wert === 'object' ? k.wert : {};
      const alt = umgebung('alt');
      for (const u of UMZUG) {
        /** @type {string | null} */
        let roh = null;
        try { roh = alt ? alt.getItem(u.alt) : null; } catch (e) { roh = null; }
        if (roh === null) continue;
        const vorher = kopie[u.alt];
        const ziel = bereich(u.bereich);
        const z = await ziel.lesen(u.schluessel);
        if (!z.ok) { erg.fehlerhaft.push(u.alt); continue; }                         // kaputtes Ziel nie überschreiben
        const jetzt = z.wert === undefined ? '' : abdruck(/** @type {string} */ (alsText(z.wert)));
        // vorher.vorher: Ziel vor der letzten Kopie – steht es noch so da, kam die Kopie nie an (Merkzettel zuerst geschrieben)
        const nieAngekommen = !!vorher && typeof vorher.vorher === 'string' && vorher.vorher !== vorher.ziel && jetzt === vorher.vorher;
        if (vorher && vorher.alt === abdruck(roh) && !nieAngekommen) continue;        // seit der letzten Kopie unverändert
        let wert;
        if (u.json) { try { wert = JSON.parse(roh); } catch (e) { erg.fehlerhaft.push(u.alt); continue; } } else wert = roh;
        if (jetzt !== '' && !(vorher && (jetzt === vorher.ziel || nieAngekommen))) { erg.behalten.push(u.alt); continue; }
        const text = /** @type {string} */ (alsText(wert));
        kopie[u.alt] = { alt: abdruck(roh), ziel: abdruck(text), vorher: jetzt };
        const m = await meta.setzen('kopie', kopie);                                 // Merkzettel VOR dem Ziel
        if (!m.ok) { if (vorher) kopie[u.alt] = vorher; else delete kopie[u.alt]; (m.grund === 'voll' ? erg.voll : erg.fehlerhaft).push(u.alt); continue; }
        const r = await ziel.setzen(u.schluessel, wert);
        if (!r.ok) { (r.grund === 'voll' ? erg.voll : erg.fehlerhaft).push(u.alt); continue; }
        if (alsText(await ziel.holen(u.schluessel)) !== text) { erg.fehlerhaft.push(u.alt); continue; }   // zurücklesen
        erg.uebernommen.push(u.alt);
      }
      if (!erg.fehlerhaft.length && !erg.voll.length) await meta.setzen('version', VERSION);
      return erg;
    }

    return {
      bereit: () => oeffnen().then(() => /** @type {SpeicherArt} */ (art).art),
      bereich: ns => bereich(ns),
      umziehen,
      aufruferUmgestellt: () => bereich(META, true).setzen('aufrufer', true),
      zustand: () => ({ art: art ? art.art : null, bytes, voll, fehler }),
      schliessen: () => { geschlossen = true; if (art) art.schliessen(); }
    };
  }

  /** navigator.storage.persist() anfragen (Browser darf den Speicher dann nicht von sich aus leeren) @returns {Promise<boolean>} */
  function dauerhaft() {
    try {
      const s = navigator.storage;
      return s && typeof s.persist === 'function' ? s.persist().catch(() => false) : Promise.resolve(false);
    } catch (e) { return Promise.resolve(false); }
  }

  /** @type {SpeicherInstanz | null} */
  let standard = null;
  const haupt = () => (standard = standard || neu());

  DK.speicher = {
    VERSION, GRENZEN, UMZUG, neu, dauerhaft,
    bereit: () => haupt().bereit(),
    bereich: ns => haupt().bereich(ns),
    umziehen: () => haupt().umziehen(),
    aufruferUmgestellt: () => haupt().aufruferUmgestellt(),
    zustand: () => (standard ? standard.zustand() : { art: null, bytes: 0, voll: false, fehler: null })
  };
})();
