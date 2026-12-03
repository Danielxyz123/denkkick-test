/* =====================================================================
   CODEKNACKER – Elternbereich (s-eltern): Klasse, Themen an/aus (z. B. Brüche), Elternkonto
   Zugang über eine Rechenaufgabe (gegen versehentliches Öffnen durch das Kind).
   Ausführliche Auswertung und Plus-Einstellungen: Elternportal (Zahlenzauber, gleiche Anmeldung).
   ===================================================================== */
(function () {
  'use strict';
  const G = ZZ.spiel, Z = G.zustand, { $, el, esc } = G;

  /* Elternportal: online unter /zahlenzauber/eltern.html, lokal im Hauptordner */
  const portal = () => /(^|\.)denkkick\.de$/.test(location.hostname) ? '/zahlenzauber/eltern.html' : '../eltern.html';

  function elternTor() {
    const a = ZZ.h.zufall(13, 19), b = ZZ.h.zufall(6, 9);
    const k = G.overlay('<h2>Für Eltern</h2><p>Bitte lösen: <b>' + a + ' · ' + b + '</b></p><input id="tor" class="eingabefeld" inputmode="numeric" autocomplete="off" aria-label="Ergebnis"><div class="reihe"><button class="knopf" id="tor-ok">Öffnen</button><button class="knopf hell" id="tor-zu">Abbrechen</button></div>');
    const f = k.querySelector('#tor'); f.focus();
    const pruefen = () => { if (Number(f.value) === a * b) { G.schliesseOverlay(); eltern(); } else { f.value = ''; f.classList.add('fehlt'); } };
    k.querySelector('#tor-ok').onclick = pruefen;
    f.onkeydown = e => { if (e.key === 'Enter') pruefen(); };
    k.querySelector('#tor-zu').onclick = G.schliesseOverlay;
  }

  function eltern() {
    G.zeige('s-eltern');
    const P = Z.P;
    $('#el-kind').hidden = !P;
    $('#el-portal').href = portal();
    if (P) {
      $('#el-name').textContent = P.name;
      const kl = $('#el-klasse'); kl.innerHTML = '';
      G.KLASSEN.forEach(k => {
        const b = el('button', 'wahl' + (P.klasse === k ? ' an' : ''), 'Klasse ' + k);
        b.onclick = () => { P.klasse = k; G.speichern(); eltern(); };
        kl.appendChild(b);
      });
      G.quartalWahl($('#el-quartal'), P.quartal || null, q => { P.quartal = q; G.speichern(); eltern(); });
      $('#el-quartal-info').textContent = 'Gerade aktiv: ' + G.quartalText(P) + (P.quartal ? ' (fest eingestellt)' : ' (nach Datum: Aug–Okt 1., Nov–Jan 2., Feb–Apr 3., Mai–Jul 4.)') + '.';
      const automatisch = m => ZZ.modulAktiv(Object.assign({}, P, { modulWahl: {} }), m);
      const tb = $('#el-themen'); tb.innerHTML = '';
      G.SEKTOREN.forEach(s => {
        const mods = ZZ.module.filter(m => s.bereiche.indexOf(m.bereich) >= 0);
        tb.insertAdjacentHTML('beforeend', '<tr class="gruppe"><th colspan="3">' + esc(s.name) + '</th></tr>');
        mods.forEach(m => {
          const an = ZZ.modulAktiv(P, m), st = P.stand[m.id], ab = ZZ.abQuartal(m, P.klasse);
          const zusatz = m.klassen.indexOf(P.klasse) < 0 ? (m.optional ? ' <small>(optional)</small>' : ' <small>(Klasse ' + m.klassen.join('/') + ')</small>') : ab > ZZ.quartal(P) ? ' <small>(ab ' + ab + '. Quartal)</small>' : '';
          const tr = el('tr', '', '<td>' + esc(m.titel) + zusatz + '<br><small>' + esc(m.beschreibung) + '</small></td>' +
            '<td class="zahl">' + (st ? 'Stufe ' + st.stufe + ' / ' + ZZ.maxStufe(m, P) + '<br><small>' + st.richtig + ' ✓ · ' + st.falsch + ' ✗</small>' : '–') + '</td>' +
            '<td><label class="schalter"><input type="checkbox"' + (an ? ' checked' : '') + '><span></span></label></td>');
          tr.querySelector('input').onchange = e => {
            const auto = automatisch(m);
            if (e.target.checked === auto) delete P.modulWahl[m.id]; else P.modulWahl[m.id] = e.target.checked;
            G.speichern();
          };
          tb.appendChild(tr);
        });
      });
    }
    if (G.konto) G.konto.elternAbschnitt();
  }

  $('#el-zurueck').onclick = () => Z.P ? G.karte() : G.profilWahl();
  $('#el-agenten').onclick = () => G.profilWahl();
  $('#pw-eltern').onclick = elternTor;
  Object.assign(G, { elternTor, eltern, portalAdresse: portal });
})();
