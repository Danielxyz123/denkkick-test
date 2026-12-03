/* =====================================================================
   DENKKICK – Plus: Lösungswege Schritt für Schritt (vorgerechnete Beispiele), fachneutral
   Wissenschaftlicher Hintergrund: Vorgerechnete Lösungswege entlasten Anfänger beim Lernen
   (Worked-Example-Effekt, Sweller / Cognitive Load Theory).

   Der Kern kennt kein Fach. Aufgaben beschreiben ihren Lösungsweg als Daten:
     weg: { art: 'plus', a: 27, b: 15 }
   und jedes Fach meldet seine Arten an:
     ZZ.loesungsweg.art('plus', weg => ['Schritt 1', 'Schritt 2', …])
   Mathe: daten/loesungswege-mathe.js. Weitere Fächer (Deutsch, Codeknacker) bekommen eine eigene Datei.

   Teil 1 (rein, testbar): ZZ.loesungsweg.schritte(aufgabe) → [Text] | null · art(name, fn) · ARTEN
   Teil 2 (nur im Spiel, nur mit Plus): Andockpunkt 'loesung' (bildschirme/kampf.js) – Knopf
   „Lösungsweg zeigen“, danach Schritt für Schritt mit „Nächster Schritt“ (Klasse 1: vorgelesen).
   ===================================================================== */
(function () {
  'use strict';
  const ARTEN = {};
  const gueltig = x => x === undefined || typeof x === 'string' || (typeof x === 'number' && isFinite(x));

  function art(name, fn) { ARTEN[name] = fn; }

  /* Schritte für eine Aufgabe oder null (kein Lösungsweg hinterlegt / ungültige Zahlen) */
  function schritte(aufgabe) {
    const w = aufgabe && aufgabe.weg, fn = w && ARTEN[w.art];
    if (!fn || !Object.keys(w).every(k => gueltig(w[k]))) return null;
    try { const s = fn(w); return Array.isArray(s) && s.length ? s : null; } catch (e) { return null; }
  }

  window.ZZ = window.ZZ || {};
  ZZ.loesungsweg = { schritte, art, ARTEN };

  /* ===================== Teil 2: im Spiel ===================== */
  if (!ZZ.spiel || !ZZ.bei) return;
  const G = ZZ.spiel;
  const plusAktiv = P => !!(G.spielzeiten && P && G.spielzeiten.regelFuer(P));

  /* ctx = { P, aufgabe, el } – el = Lösungskasten unter der Aufgabe */
  ZZ.bei('loesung', ctx => {
    const liste = plusAktiv(ctx.P) && schritte(ctx.aufgabe);
    if (!liste || !ctx.el) return;
    const weiter = ctx.el.querySelector('#weiter');
    const knopf = G.el('button', 'knopf hell klein weg-knopf', '🪄 Lösungsweg zeigen');
    const kasten = G.el('ol', 'loesungsweg');
    ctx.el.insertBefore(knopf, weiter); ctx.el.insertBefore(kasten, weiter);
    let n = 0;
    const zeigen = () => {
      const li = G.el('li', '', G.esc(liste[n])); kasten.appendChild(li);
      if (G.vorlesen && ctx.P.klasse === 1) G.vorlesen(liste[n]);
      n++;
      if (n >= liste.length) knopf.remove(); else knopf.textContent = 'Nächster Schritt';
      li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    knopf.onclick = zeigen;
  });
})();
