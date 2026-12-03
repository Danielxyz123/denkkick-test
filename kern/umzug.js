/* =====================================================================
   ZAHLENZAUBER – Umzug von der alten Adresse (danielxyz123.github.io) nach www.denkkick.de
   Der Spielstand hängt am Ursprung (localStorage). Die alte Seite (umzug/index.html im
   Repo Mathe-Zahlenzauber) schickt ihn auf zwei Wegen hierher:
     1. #umzug-warten  → diese Seite meldet „bereit“ an das öffnende Fenster und bekommt
                         den Spielstand per postMessage (keine Größengrenze).
     2. #umzug=<Base64> → Spielstand steckt im Adress-Anker (wird nie an einen Server geschickt).
   Immer mit Rückfrage. Vorhandene Profile bleiben; gleiche Kinder (gleiche Kennung):
   es gewinnt der Stand mit mehr gelösten Aufgaben.
   ZZ.umzug.zusammenfuehren(vorhanden, neu) → { profile, neu: [...], ersetzt: [...], behalten: [...] }
   ===================================================================== */
(function () {
  'use strict';
  const ALT = 'https://danielxyz123.github.io';
  const G = ZZ.spiel, Z = G.zustand;
  const esc = (...a) => G.esc(...a);
  const aufgaben = p => (p && p.statistik && Number(p.statistik.aufgaben)) || 0;

  function zusammenfuehren(vorhanden, neu) {
    const liste = (vorhanden || []).slice(), erg = { profile: liste, neu: [], ersetzt: [], behalten: [] };
    neu.forEach(p => {
      const i = liste.findIndex(x => x.id === p.id);
      if (i < 0) { liste.push(p); erg.neu.push(p.name); }
      else if (aufgaben(p) > aufgaben(liste[i])) { liste[i] = p; erg.ersetzt.push(p.name); }
      else erg.behalten.push(p.name);
    });
    return erg;
  }

  function base64Text(b64) {
    const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function ankerWeg() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } }

  function meldung(titel, text) {
    const k = G.overlay('<h2>' + esc(titel) + '</h2><p>' + esc(text) + '</p><div class="reihe"><button class="knopf" id="u-ok">OK</button></div>');
    k.querySelector('#u-ok').onclick = G.schliesseOverlay;
  }

  /* text = Spielstand als JSON-Text (wie in der Sicherungsdatei) */
  function anbieten(text, fertig) {
    const p = G.sicherungPruefen(text);
    if (!p.ok) { meldung('Umzug nicht möglich', p.fehler); if (fertig) fertig(false); return; }
    const namen = p.daten.profile.map(x => esc(x.name) + ' (Klasse ' + x.klasse + ')').join(', ');
    const k = G.overlay('<h2>Spielstand mitnehmen?</h2>' +
      '<p>Von der alten Zahlenzauber-Adresse: <b>' + namen + '</b></p>' +
      (Z.D.profile.length ? '<p>Die Kinder, die hier schon spielen, bleiben erhalten. Ist ein Kind doppelt, gilt der Stand mit mehr gelösten Aufgaben.</p>' : '') +
      '<div class="reihe"><button class="knopf gruen" id="u-ja">Ja, übernehmen</button><button class="knopf hell" id="u-nein">Nein</button></div>', 'fest');
    k.querySelector('#u-nein').onclick = () => { G.schliesseOverlay(); if (fertig) fertig(false); };
    k.querySelector('#u-ja').onclick = () => {
      const erg = zusammenfuehren(Z.D.profile, p.daten.profile);
      const daten = Object.assign({}, Z.D, { profile: erg.profile, aktiv: null, gespeichertAm: Date.now(), umzugAm: new Date().toISOString() });
      try { localStorage.setItem(ZZ.KEY, JSON.stringify(daten)); }
      catch (e) { meldung('Umzug nicht möglich', 'Der Spielstand konnte auf diesem Gerät nicht gespeichert werden (Speicher voll oder privates Fenster).'); if (fertig) fertig(false); return; }
      if (fertig) fertig(true);
      G.overlay('<h2>Geschafft!</h2><p>Der Spielstand ist umgezogen. Das Spiel startet neu …</p>', 'fest');
      setTimeout(() => location.reload(), 1200);
    };
  }

  function start() {
    const h = location.hash || '';
    if (h.indexOf('#umzug=') === 0) {
      let text = null;
      try { text = base64Text(decodeURIComponent(h.slice(7))); } catch (e) { text = null; }
      ankerWeg();
      if (text) anbieten(text); else meldung('Umzug nicht möglich', 'Der Spielstand ist bei der Übertragung beschädigt worden. Bitte auf der alten Seite „Als Datei sichern“ verwenden.');
    } else if (h === '#umzug-warten' && window.opener) {
      ankerWeg();
      const quelle = window.opener;
      window.addEventListener('message', function an(e) {
        if (e.origin !== ALT || !e.data || e.data.art !== 'zahlenzauber-umzug' || typeof e.data.text !== 'string') return;
        window.removeEventListener('message', an);
        anbieten(e.data.text, ok => { try { quelle.postMessage({ art: 'zahlenzauber-umzug-fertig', ok }, ALT); } catch (x) { /* Fenster zu */ } });
      });
      try { quelle.postMessage({ art: 'zahlenzauber-umzug-bereit' }, ALT); } catch (e) { /* Fenster zu */ }
    }
  }

  ZZ.umzug = { zusammenfuehren, start };
  start();
})();
