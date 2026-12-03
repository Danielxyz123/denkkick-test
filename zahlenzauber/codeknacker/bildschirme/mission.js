/* =====================================================================
   CODEKNACKER – Mission (s-mission): Einen Tresor knacken
   Jede richtige Antwort knackt ein Schloss (MISSION.schloesser). Falsche Antworten kosten nichts:
   Es gibt die Lösung, mit Plus den Lösungsweg, und die nächste Aufgabe kommt.
   Schwierigkeit, Themenwahl und Lernstand regelt die gemeinsame Engine (ZZ.neueAufgabe/bewerte).
   Z.kampf ist die laufende Mission (Name aus dem gemeinsamen Kern: Wiederholen mischt sich nur dort ein).
   Andockpunkte: antwort (Lernprotokoll, Wiederholen), loesung (Lösungsweg), richtig, sieg.
   ===================================================================== */
(function () {
  'use strict';
  const G = ZZ.spiel, Z = G.zustand, { $, el, esc } = G, M = G.MISSION;
  const ZEICHEN = '0123456789ABCDEF';
  const MAX_ZEICHEN = 12;

  function missionStart(sektor) {
    Z.kampf = { sektor, xp: 0, geknackt: 0, richtig: 0, falsch: 0, serie: 0, besteSerie: 0, zuSchwer: 0, letzte: null, aufgabe: null, eingabe: '', sperre: false,
      code: Array.from({ length: M.schloesser }, () => ZEICHEN[Math.floor(Math.random() * 16)]) };
    G.zeige('s-mission');
    $('#m-sektor').textContent = sektor.name;
    $('#s-mission').className = 'screen ' + sektor.farbe;
    schloesserZeichnen();
    naechsteAufgabe();
  }

  function schloesserZeichnen(neu) {
    const K = Z.kampf;
    $('#tresor').innerHTML = K.code.map((c, i) => '<span class="schloss' + (i < K.geknackt ? ' offen' : '') + (i === neu ? ' knack' : '') + '">' + (i < K.geknackt ? c : '•') + '</span>').join('');
    $('#m-serie').textContent = K.serie >= 3 ? K.serie + 'er Serie' : '';
  }

  function naechsteAufgabe() {
    const K = Z.kampf; if (!K) return;
    const a = ZZ.neueAufgabe(Z.P, K.sektor.bereiche, K.letzte, { nurBereich: true }), box = $('#aufgabe');
    if (!a) { box.innerHTML = '<p>Für dieses Gebiet sind keine Themen eingeschaltet. Bitte im Elternbereich Themen einschalten.</p>'; return; }
    K.aufgabe = a; K.letzte = a.modul.id; K.eingabe = ''; K.sperre = false;
    let html = '<div class="aufgabe-kopf"><span class="modulname">&gt; ' + esc(a.modul.titel) + ' <small>Stufe ' + a.stufe + '</small></span>' +
      '<span class="kopf-knoepfe"><button class="klein-knopf" id="zu-schwer">Zu schwer</button><button class="klein-knopf" id="vorlesen" aria-label="Vorlesen">🔊</button></span></div>';
    if (a.hinweis) html += '<div class="hinweis">' + a.hinweis + '</div>';
    html += '<div class="frage">' + a.frage + '</div>';
    if (a.bild) html += '<div class="bild">' + a.bild + '</div>';
    if (a.typ === 'auswahl') {
      html += '<div class="optionen">' + a.optionen.map(o => {
        const w = typeof o === 'object' ? o.wert : o, z = typeof o === 'object' ? o.anzeige : esc(o);
        return '<button class="option" data-wert="' + esc(w) + '">' + z + '</button>';
      }).join('') + '</div>';
    } else {
      html += '<div class="antwortfeld"><span id="eingabe" class="eingabe"></span>' + (a.einheit ? '<span class="einheit">' + esc(a.einheit) + '</span>' : '') + '</div>' +
        '<div class="ziffern">' + [7, 8, 9, 4, 5, 6, 1, 2, 3].map(z => '<button data-z="' + z + '">' + z + '</button>').join('') +
        '<button data-z="," class="komma"' + (a.komma ? '' : ' disabled') + ' aria-label="Komma">,</button><button data-z="0">0</button><button data-z="del" aria-label="Löschen">⌫</button>' +
        '<button data-z="ok" class="ok">KNACKEN ⏎</button></div>';
    }
    box.innerHTML = html;
    box.classList.remove('neu'); void box.offsetWidth; box.classList.add('neu');
    $('#vorlesen').onclick = () => G.vorlesen((a.hinweis ? a.hinweis + '. ' : '') + a.frage);
    $('#zu-schwer').onclick = zuSchwer;
    box.querySelectorAll('.option').forEach(b => { b.onclick = () => antworten(b.dataset.wert, b); });
    box.querySelectorAll('.ziffern button').forEach(b => { b.onclick = () => taste(b.dataset.z); });
    eingabeZeigen();
  }

  function eingabeZeigen() { const e = $('#eingabe'); if (e) e.textContent = Z.kampf.eingabe ? ZZ.plot.fmt(Z.kampf.eingabe.split(',')[0]) + (Z.kampf.eingabe.indexOf(',') >= 0 ? ',' + Z.kampf.eingabe.split(',')[1] : '') : ' '; }
  function taste(z) {
    const K = Z.kampf;
    if (!K || K.sperre || !K.aufgabe || K.aufgabe.typ === 'auswahl') return;
    if (z === 'del') K.eingabe = K.eingabe.slice(0, -1);
    else if (z === 'ok') { if (K.eingabe) antworten(K.eingabe); return; }
    else if (z === ',') { if (!K.aufgabe.komma || K.eingabe.indexOf(',') >= 0) return; K.eingabe = (K.eingabe || '0') + ','; }
    else if (K.eingabe.length < MAX_ZEICHEN && !/,\d\d\d$/.test(K.eingabe)) K.eingabe = K.eingabe === '0' ? z : K.eingabe + z;
    eingabeZeigen();
  }
  document.addEventListener('keydown', e => {
    if (!Z.kampf || $('#s-mission').hidden || document.querySelector('.overlay')) return;
    if (/^[0-9]$/.test(e.key)) taste(e.key);
    else if (e.key === ',' || e.key === '.') taste(',');
    else if (e.key === 'Backspace') taste('del');
    else if (e.key === 'Enter') { const w = $('#weiter'); if (w) w.click(); else taste('ok'); }
  });

  function statistik(ok) {
    const S = Z.P.statistik, t = S.tage[G.heute()] = S.tage[G.heute()] || { a: 0, r: 0 };
    S.aufgaben++; t.a++; if (ok) { S.richtig++; t.r++; }
    const tage = Object.keys(S.tage).sort(); while (tage.length > 90) delete S.tage[tage.shift()];
  }

  function antworten(wert, knopf) {
    const K = Z.kampf; if (K.sperre) return;
    K.sperre = true;
    const a = K.aufgabe, ok = ZZ.pruefe(a, wert), wechsel = ZZ.bewerte(Z.P, a, ok);
    ZZ.ausloesen('antwort', { P: Z.P, aufgabe: a, richtig: ok, wechsel });
    statistik(ok);
    if (knopf) knopf.classList.add(ok ? 'richtig' : 'falsch');
    if (ok) {
      K.richtig++; K.serie++; K.besteSerie = Math.max(K.besteSerie, K.serie); K.geknackt++;
      const plus = M.xpRichtig + (K.serie >= 3 ? M.xpSerie : 0); Z.P.ck.xp += plus; K.xp += plus;
      Z.P.statistik.besteSerie = Math.max(Z.P.statistik.besteSerie || 0, K.serie);
      ZZ.ausloesen('richtig', { P: Z.P, kampf: K, ui: null });
      schloesserZeichnen(K.geknackt - 1);
      $('#aufgabe').classList.add('treffer');
      if (wechsel === 'hoch') G.sprechToast('⬆ Neue Stufe: ' + a.modul.titel);
      G.speichern();
      setTimeout(() => { $('#aufgabe').classList.remove('treffer'); if (!Z.kampf) return; if (K.geknackt >= M.schloesser) geknackt(); else naechsteAufgabe(); }, 650);
      return;
    }
    K.falsch++; K.serie = 0;
    schloesserZeichnen();
    loesungZeigen('<b>Zugriff verweigert.</b><span>' + esc(a.erklaerung || ('Richtig ist ' + a.antwort)) + '</span>');
    G.speichern();
  }

  function loesungZeigen(html) {
    const a = Z.kampf.aufgabe;
    $('#aufgabe').querySelectorAll('.ziffern, .optionen button').forEach(x => { if (x.tagName === 'BUTTON') x.disabled = true; else x.remove(); });
    const ri = el('div', 'loesung', html + '<button class="knopf" id="weiter">Weiter ⏎</button>');
    $('#aufgabe').appendChild(ri);
    ZZ.ausloesen('loesung', { P: Z.P, aufgabe: a, el: ri });           // Plus: Lösungsweg
    $('#weiter').onclick = naechsteAufgabe;
    $('#weiter').focus();
  }

  function zuSchwer() {
    const K = Z.kampf; if (!K || K.sperre) return;
    K.sperre = true; K.zuSchwer++;
    ZZ.zuSchwer(Z.P, K.aufgabe);
    G.speichern();
    loesungZeigen('<b>Kein Problem.</b><span>So geht’s: ' + esc(K.aufgabe.erklaerung || ('Richtig ist ' + K.aufgabe.antwort)) + '</span><small>Gemerkt – jetzt kommt eine leichtere Aufgabe.</small>');
  }

  function geknackt() {
    const K = Z.kampf, perfekt = K.falsch === 0 && K.zuSchwer === 0, st = G.sektorStand(Z.P, K.sektor.id);
    const rangVorher = G.rang(Z.P).i, stufeVorher = G.sicherheitsstufe(st);
    const xp = M.xpGeknackt + (perfekt ? M.xpPerfekt : 0);
    Z.P.ck.xp += xp; Z.P.ck.missionen++; st.missionen++;
    st.best = Math.max(st.best || 0, Math.round(K.richtig / (K.richtig + K.falsch) * 100));
    Z.P.statistik.siege = (Z.P.statistik.siege || 0) + 1; if (perfekt) Z.P.statistik.perfekt = (Z.P.statistik.perfekt || 0) + 1;
    const ctx = ZZ.ausloesen('sieg', { P: Z.P, kampf: K, bonus: 0, html: [], ui: null });
    const r = G.rang(Z.P), aufstieg = r.i > rangVorher, stufeHoch = G.sicherheitsstufe(st) > stufeVorher;
    Z.kampf = null;
    G.speichern();
    const k = G.overlay('<div class="geknackt"><div class="code">' + K.code.join('') + '</div><h2>TRESOR GEKNACKT</h2>' +
      '<p>' + K.richtig + ' Codes richtig' + (K.falsch ? ', ' + K.falsch + ' Fehlversuch' + (K.falsch > 1 ? 'e' : '') : '') + (perfekt ? ' – <b>perfekt!</b>' : '') + '</p>' +
      '<p class="beute">+' + (xp + K.xp) + ' XP</p>' +
      (aufstieg ? '<p class="aufstieg">Beförderung! Neuer Rang: <b>' + esc(r.name) + '</b></p>' : '') +
      (stufeHoch ? '<p>' + esc(K.sektor.name) + ': Sicherheitsstufe ' + G.sicherheitsstufe(st) + ' freigeschaltet.</p>' : '') +
      ((ctx && ctx.html) || []).join('') +
      '<div class="reihe"><button class="knopf" id="g-weiter">Nächster Tresor</button><button class="knopf hell" id="g-zentrale">Zur Zentrale</button></div></div>', 'fest');
    k.querySelector('#g-weiter').onclick = () => { G.schliesseOverlay(); missionStart(K.sektor); };
    k.querySelector('#g-zentrale').onclick = () => { G.schliesseOverlay(); G.karte(); };
  }

  $('#m-abbrechen').onclick = () => {
    const K = Z.kampf;
    if (!K || !K.geknackt) { Z.kampf = null; return G.karte(); }
    const k = G.overlay('<h2>Mission abbrechen?</h2><p>Deine Erfahrung bleibt, aber der Tresor bleibt zu.</p><div class="reihe"><button class="knopf" id="ab-nein">Weiter knacken</button><button class="knopf hell" id="ab-ja">Abbrechen</button></div>');
    k.querySelector('#ab-nein').onclick = G.schliesseOverlay;
    k.querySelector('#ab-ja').onclick = () => { G.schliesseOverlay(); Z.kampf = null; G.karte(); };
  };

  Object.assign(G, { missionStart, naechsteAufgabe, taste, antworten });
})();
