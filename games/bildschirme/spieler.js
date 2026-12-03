/* =====================================================================
   DENKKICK GAMES – Bildschirme: Spielerwahl (s-profile) und neuer Spieler (s-erstellen)
   Alle Kinder des Spielstands können Denkspiele spielen (gleiche Profile wie Zahlenzauber/Codeknacker).
   Die Kennung s-profile erwartet der gemeinsame Konto-Abgleich (kern/konto.js).
   ===================================================================== */
(function () {
  'use strict';
  const G = ZZ.spiel, Z = G.zustand, DK = window.DK, { $, el, esc } = G;

  function profilWahl() {
    Z.P = null;
    G.zeige('s-profile');
    const liste = $('#spieler'); liste.innerHTML = '';
    Z.D.profile.forEach(p => {
      G.migriere(p);
      const gr = DK.GRUPPEN[p.dk.gruppe] ? p.dk.gruppe : DK.gruppeAusKlasse(p.klasse);
      const b = el('button', 'spielerkarte', G.emblem(p) + '<span class="s-name">' + esc(p.name) + '</span><span class="s-info">' + DK.GRUPPEN[gr].name + ' · Klasse ' + p.klasse + '</span>');
      b.onclick = () => waehlen(p);
      liste.appendChild(b);
    });
    const neu = el('button', 'spielerkarte neu', '<span class="plus">+</span><span class="s-name">Neuer Spieler</span><span class="s-info">Profil anlegen</span>');
    neu.onclick = erstellen;
    liste.appendChild(neu);
    $('#konto-zeile').innerHTML = G.konto && G.konto.aktiv() ? G.konto.statusHtml() : '';
  }
  function waehlen(p) { Z.P = p; Z.D.aktiv = p.id; G.speichern(); G.karte(); }

  function erstellen() {
    G.zeige('s-erstellen');
    let klasse = 3, farbe = 'cyan';
    const name = $('#e-name'); name.value = '';
    const vorschau = () => { $('#e-emblem').innerHTML = G.emblem({ name: name.value || '?', dk: { farbe } }, true); };
    name.oninput = vorschau;
    const kl = $('#e-klasse'); kl.innerHTML = '';
    G.KLASSEN.forEach(k => {
      const b = el('button', 'wahl' + (k === klasse ? ' an' : ''), String(k));
      b.setAttribute('aria-label', 'Klasse ' + k);
      b.onclick = () => { klasse = k; kl.querySelectorAll('.wahl').forEach(x => x.classList.toggle('an', x === b)); };
      kl.appendChild(b);
    });
    const fa = $('#e-farbe'); fa.innerHTML = '';
    Object.keys(G.FARBEN).forEach(f => {
      const b = el('button', 'farbwahl' + (f === farbe ? ' an' : ''), ''); b.style.setProperty('--f', G.FARBEN[f]); b.setAttribute('aria-label', 'Farbe ' + f);
      b.onclick = () => { farbe = f; fa.querySelectorAll('.farbwahl').forEach(x => x.classList.toggle('an', x === b)); vorschau(); };
      fa.appendChild(b);
    });
    vorschau();
    $('#e-ok').onclick = () => {
      const n = name.value.trim().slice(0, 16);
      if (!n) { name.classList.add('fehlt'); name.focus(); return; }
      const p = G.neuesProfil(n, klasse, farbe);
      Z.D.profile.push(p);
      waehlen(p);
    };
    $('#e-zurueck').onclick = profilWahl;
    name.focus();
  }

  Object.assign(G, { profilWahl, erstellen, waehlen });
})();
