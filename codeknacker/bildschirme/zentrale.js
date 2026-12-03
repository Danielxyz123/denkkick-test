/* =====================================================================
   CODEKNACKER – Bildschirme: Agentenwahl (s-profile), neuer Agent (s-erstellen), Zentrale (s-karte)
   Die Kennungen s-profile/s-karte/s-eltern erwartet der gemeinsame Konto-Abgleich (kern/konto.js).
   ===================================================================== */
(function () {
  'use strict';
  const G = ZZ.spiel, Z = G.zustand, { $, el, esc } = G;

  /* ---------- Agentenwahl ---------- */
  function profilWahl() {
    Z.P = null; Z.kampf = null;
    G.zeige('s-profile');
    const liste = $('#agenten'); liste.innerHTML = '';
    const agenten = Z.D.profile.filter(G.istAgent), andere = Z.D.profile.filter(p => !G.istAgent(p));
    agenten.forEach(p => {
      const r = G.rang(p);
      const b = el('button', 'agentenkarte', G.emblem(p) + '<span class="a-name">' + esc(p.name) + '</span><span class="a-info">' + esc(r.name) + ' · Klasse ' + p.klasse + ' · ' + G.quartalText(p) + '</span>');
      b.onclick = () => waehlen(p);
      liste.appendChild(b);
    });
    const neu = el('button', 'agentenkarte neu', '<span class="plus">+</span><span class="a-name">Neuer Agent</span><span class="a-info">Profil anlegen</span>');
    neu.onclick = () => erstellen(null);
    liste.appendChild(neu);
    // Kinder aus Zahlenzauber (Klasse 1–4): Hinweis, dass sie im Elternbereich auf Klasse 5 umgestellt werden können
    $('#andere').hidden = !andere.length;
    $('#andere').textContent = andere.length ? 'Weitere Kinder (Zahlenzauber, Klasse 1–4): ' + andere.map(p => p.name).join(', ') + '. Wechsel in Klasse 5 im Elternbereich.' : '';
    $('#konto-zeile').innerHTML = G.konto && G.konto.aktiv() ? G.konto.statusHtml() : '';
  }
  function waehlen(p) { Z.P = p; Z.D.aktiv = p.id; G.speichern(); karte(); }

  /* ---------- Neuer Agent / Agent bearbeiten ---------- */
  function erstellen(profil) {
    G.zeige('s-erstellen');
    let klasse = profil ? profil.klasse : 5, farbe = profil ? profil.ck.farbe : 'cyan', quartal = profil ? (profil.quartal || null) : null;
    $('#e-titel').textContent = profil ? 'Agent bearbeiten' : 'Neuer Agent';
    const name = $('#e-name'); name.value = profil ? profil.name : '';
    const vorschau = () => { $('#e-emblem').innerHTML = G.emblem({ name: name.value || '?', ck: { farbe } }, true); };
    name.oninput = vorschau;
    const kl = $('#e-klasse'); kl.innerHTML = '';
    G.KLASSEN.forEach(k => {
      const b = el('button', 'wahl' + (k === klasse ? ' an' : ''), 'Klasse ' + k);
      b.onclick = () => { klasse = k; kl.querySelectorAll('.wahl').forEach(x => x.classList.toggle('an', x === b)); };
      kl.appendChild(b);
    });
    const quartale = () => G.quartalWahl($('#e-quartal'), quartal, q => { quartal = q; quartale(); });
    quartale();
    const fa = $('#e-farbe'); fa.innerHTML = '';
    Object.keys(G.FARBEN).forEach(f => {
      const b = el('button', 'farbwahl' + (f === farbe ? ' an' : ''), ''); b.style.setProperty('--f', G.FARBEN[f]); b.setAttribute('aria-label', 'Farbe ' + f);
      b.onclick = () => { farbe = f; fa.querySelectorAll('.farbwahl').forEach(x => x.classList.toggle('an', x === b)); vorschau(); };
      fa.appendChild(b);
    });
    vorschau();
    $('#e-ok').onclick = () => {
      const n = name.value.trim().slice(0, 16);
      if (!n) { name.focus(); name.classList.add('fehlt'); return; }
      if (profil) { profil.name = n; profil.klasse = klasse; profil.quartal = quartal; profil.ck.farbe = farbe; Z.P = profil; }
      else { Z.P = G.neuesProfil(n, klasse, farbe); Z.P.quartal = quartal; Z.D.profile.push(Z.P); }
      Z.D.aktiv = Z.P.id; G.speichern(); karte();
    };
    $('#e-zurueck').onclick = () => profil ? karte() : profilWahl();
  }

  /* ---------- Zentrale ---------- */
  function kopf() {
    const r = G.rang(Z.P);
    $('#kopf').innerHTML = '<button class="kopf-emblem" aria-label="Agent wechseln">' + G.emblem(Z.P) + '</button>' +
      '<div class="kopf-info"><div class="kopf-name">' + esc(Z.P.name) + ' <span class="rang">' + esc(r.name) + '</span></div>' +
      '<div class="xpbalken" title="' + r.xp + ' XP"><span style="width:' + Math.round(r.anteil * 100) + '%"></span></div>' +
      '<div class="kopf-klein">' + r.xp + ' XP' + (r.naechster ? ' · nächster Rang: ' + esc(r.naechster.name) + ' ab ' + r.naechster.ab : ' · höchster Rang!') + '</div></div>';
    $('#kopf .kopf-emblem').onclick = profilWahl;
  }
  function karte() {
    if (!Z.P) return profilWahl();
    Z.kampf = null;
    G.zeige('s-karte');
    kopf();
    const S = Z.P.statistik, tag = S.tage[G.heute()];
    $('#lagebericht').innerHTML = '<span>&gt; Agent ' + esc(Z.P.name) + ' eingeloggt.</span><span>&gt; Heute: ' + (tag ? tag.r + ' von ' + tag.a + ' Codes geknackt' : 'noch keine Mission') + '.</span><span class="blink">_</span>';
    const W = ZZ.wiederholen, plus = G.spielzeiten.regelFuer(Z.P), faellig = plus && W && W.aktiv(plus) ? W.faellige(Z.P).length : 0;
    if (faellig) $('#lagebericht').insertAdjacentHTML('beforeend', '<span class="w-hinweis">🔁 ' + faellig + ' Thema' + (faellig > 1 ? 'en' : '') + ' zur Wiederholung fällig – sie kommen in den Missionen dran.</span>');
    const box = $('#sektoren'); box.innerHTML = '';
    G.SEKTOREN.forEach(s => {
      const st = G.sektorStand(Z.P, s.id), module = G.sektorModule(Z.P, s);
      const k = el('button', 'sektor ' + s.farbe, '<svg class="s-icon" viewBox="0 0 48 48" aria-hidden="true">' + s.icon + '</svg>' +
        '<span class="s-name">' + esc(s.name) + '</span><span class="s-text">' + esc(s.text) + '</span>' +
        '<span class="s-stand">Sicherheitsstufe ' + G.sicherheitsstufe(st) + ' · ' + st.missionen + ' Tresor' + (st.missionen === 1 ? '' : 'e') + ' geknackt</span>');
      if (!module.length) return;                     // keine Themen für diese Klasse / ausgeschaltet
      k.onclick = () => G.missionStart(s);
      box.appendChild(k);
    });
    ZZ.ausloesen('karte', { P: Z.P, ui: null });
  }

  $('#nav-eltern').onclick = () => G.elternTor();
  $('#nav-agent').onclick = () => erstellen(Z.P);
  Object.assign(G, { profilWahl, karte, erstellen, kopf });
})();
