/* =====================================================================
   ZAHLENZAUBER – Lösungswege für Mathe (Arten für kern/loesungswege.js)
   Module geben in der Aufgabe nur die Zahlen an, z. B. weg: { art: 'plus', a: 27, b: 15 }:
     plus a + b = ☐ · minus a − b = ☐ · ergaenzen a + ☐ = c · wegnehmen a − ☐ = c
     mal a · b = ☐ · malLuecke a · ☐ = c · geteilt a : b = ☐
   Rechenstrategien wie im Grundschulunterricht: Weiterzählen, Zehnerübergang über den vollen Zehner,
   schrittweise nach Stellen, Einmaleins über Kernaufgaben (·1, ·2, ·5, ·10), Umkehraufgabe mit Probe.
   ===================================================================== */
(function () {
  'use strict';
  const ARTEN = {};
  /* Zahl in Stellen zerlegen: 345 → [300, 40, 5] (Nullen weglassen) */
  function stellen(n) {
    const teile = [];
    for (let s = 1000; s >= 1; s /= 10) { const t = Math.floor(n / s) % 10 * s; if (t) teile.push(t); }
    return teile.length ? teile : [0];
  }
  const NAMEN = { 1000: 'Tausender', 100: 'Hunderter', 10: 'Zehner', 1: 'Einer' };
  const stelleVon = t => t >= 1000 ? 1000 : t >= 100 ? 100 : t >= 10 ? 10 : 1;

  /* x + t (t einstellig): mit Zehnerübergang über den vollen Zehner */
  function plusEinstellig(x, t, s) {
    const bisZehner = 10 - x % 10;
    if (x % 10 !== 0 && t > bisZehner) {
      s.push('Zerlege ' + t + ' = ' + bisZehner + ' + ' + (t - bisZehner) + '. Rechne erst bis zum vollen Zehner: ' + x + ' + ' + bisZehner + ' = ' + (x + bisZehner) + '.');
      s.push('Dann den Rest dazu: ' + (x + bisZehner) + ' + ' + (t - bisZehner) + ' = ' + (x + t) + '.');
    } else s.push(x + ' + ' + t + ' = ' + (x + t) + '.');
    return x + t;
  }
  function minusEinstellig(x, t, s) {
    const bisZehner = x % 10;
    if (t > bisZehner && bisZehner !== 0) {
      s.push('Zerlege ' + t + ' = ' + bisZehner + ' + ' + (t - bisZehner) + '. Rechne erst zurück bis zum vollen Zehner: ' + x + ' − ' + bisZehner + ' = ' + (x - bisZehner) + '.');
      s.push('Dann den Rest weg: ' + (x - bisZehner) + ' − ' + (t - bisZehner) + ' = ' + (x - t) + '.');
    } else s.push(x + ' − ' + t + ' = ' + (x - t) + '.');
    return x - t;
  }

  function plus(a, b) {
    const s = [], c = a + b;
    if (a + b <= 10 && b <= 5 && b > 0) {
      const z = []; for (let i = 1; i <= b; i++) z.push(a + i);
      s.push('Starte bei ' + a + ' und zähle ' + b + ' weiter: ' + z.join(', ') + '.');
    } else if (b < 10) plusEinstellig(a, b, s);
    else {
      const teile = stellen(b);
      s.push('Zerlege ' + b + ' in ' + teile.map(t => NAMEN[stelleVon(t)]).join(' und ') + ': ' + b + ' = ' + teile.join(' + ') + '.');
      let x = a;
      teile.forEach((t, i) => {
        if (t < 10) x = plusEinstellig(x, t, s);
        else { s.push((i ? 'Dann' : 'Erst') + ' die ' + NAMEN[stelleVon(t)] + ' dazu: ' + x + ' + ' + t + ' = ' + (x + t) + '.'); x += t; }
      });
    }
    s.push('Also: ' + a + ' + ' + b + ' = ' + c);
    return s;
  }

  function minus(a, b) {
    const s = [], c = a - b;
    if (a <= 10 && b <= 5 && b > 0) {
      const z = []; for (let i = 1; i <= b; i++) z.push(a - i);
      s.push('Starte bei ' + a + ' und zähle ' + b + ' zurück: ' + z.join(', ') + '.');
    } else if (b < 10) minusEinstellig(a, b, s);
    else {
      const teile = stellen(b);
      s.push('Zerlege ' + b + ' in ' + teile.map(t => NAMEN[stelleVon(t)]).join(' und ') + ': ' + b + ' = ' + teile.join(' + ') + '.');
      let x = a;
      teile.forEach((t, i) => {
        if (t < 10) x = minusEinstellig(x, t, s);
        else { s.push((i ? 'Dann' : 'Erst') + ' die ' + NAMEN[stelleVon(t)] + ' weg: ' + x + ' − ' + t + ' = ' + (x - t) + '.'); x -= t; }
      });
    }
    s.push('Also: ' + a + ' − ' + b + ' = ' + c);
    return s;
  }

  /* Einmaleins über Kernaufgaben (·1, ·2, ·5, ·10) und Nachbaraufgaben */
  const KERN = [1, 2, 5, 10];
  function mal(a, b) {
    const s = [], c = a * b;
    if (KERN.indexOf(a) < 0 && KERN.indexOf(b) >= 0) {
      s.push('Tauschaufgabe: ' + a + ' · ' + b + ' ist dasselbe wie ' + b + ' · ' + a + '.');
      const t = a; a = b; b = t;
    }
    if (a === 0 || b === 0) s.push('Mal 0 ergibt immer 0.');
    else if (a === 1) s.push('1 mal ' + b + ' ist einfach ' + b + '.');
    else if (a === 2) s.push('2 mal heißt verdoppeln: ' + b + ' + ' + b + ' = ' + c + '.');
    else if (a === 10) s.push('10 mal: hänge eine Null an ' + b + ' an. Das ergibt ' + c + '.');
    else if (a === 5) s.push('5 mal ist die Hälfte von 10 mal: 10 · ' + b + ' = ' + 10 * b + ', die Hälfte ist ' + c + '.');
    else if (a === 3) s.push('Erst 2 · ' + b + ' = ' + 2 * b + ', dann noch einmal ' + b + ' dazu: ' + 2 * b + ' + ' + b + ' = ' + c + '.');
    else if (a === 4) s.push('4 mal ist doppelt 2 mal: 2 · ' + b + ' = ' + 2 * b + ', verdoppelt ' + 2 * b + ' + ' + 2 * b + ' = ' + c + '.');
    else if (a === 6 || a === 7) s.push('Erst 5 · ' + b + ' = ' + 5 * b + ', dann noch ' + (a - 5) + ' · ' + b + ' = ' + (a - 5) * b + ' dazu: ' + 5 * b + ' + ' + (a - 5) * b + ' = ' + c + '.');
    else if (a === 8 || a === 9) s.push('Erst 10 · ' + b + ' = ' + 10 * b + ', dann ' + (10 - a) + ' · ' + b + ' = ' + (10 - a) * b + ' weg: ' + 10 * b + ' − ' + (10 - a) * b + ' = ' + c + '.');
    else s.push(a + ' · ' + b + ' = ' + c + '.');
    s.push('Also: ' + a + ' · ' + b + ' = ' + c);
    return s;
  }

  /* Reihe aufsagen bis zum Ziel (höchstens 10 Glieder, sonst nur der Treffer) */
  function reihe(d, ziel) {
    const z = []; for (let i = 1; i * d <= ziel && i <= 10; i++) z.push(i * d);
    return z.length && z[z.length - 1] === ziel ? z.join(', ') : null;
  }

  ARTEN.plus = w => plus(w.a, w.b);
  ARTEN.minus = w => minus(w.a, w.b);
  ARTEN.ergaenzen = w => ['Wie viel fehlt von ' + w.a + ' bis ' + w.c + '? Das ist die Minusaufgabe ' + w.c + ' − ' + w.a + '.']
    .concat(minus(w.c, w.a), ['Probe: ' + w.a + ' + ' + (w.c - w.a) + ' = ' + w.c + ' ✓']);
  ARTEN.wegnehmen = w => ['Wie viel muss von ' + w.a + ' weg, damit ' + w.c + ' übrig bleibt? Rechne ' + w.a + ' − ' + w.c + '.']
    .concat(minus(w.a, w.c), ['Probe: ' + w.a + ' − ' + (w.a - w.c) + ' = ' + w.c + ' ✓']);
  ARTEN.mal = w => mal(w.a, w.b);
  ARTEN.malLuecke = w => {
    const b = w.a ? w.c / w.a : 0, r = reihe(w.a, w.c);
    return ['Welche Zahl mal ' + w.a + ' ergibt ' + w.c + '? Das ist die Geteiltaufgabe ' + w.c + ' : ' + w.a + '.']
      .concat(r ? ['Sag die ' + w.a + 'er-Reihe auf, bis ' + w.c + ' kommt: ' + r + '. Das war die ' + b + '. Zahl.'] : [],
        ['Also: ' + w.a + ' · ' + b + ' = ' + w.c]);
  };
  ARTEN.geteilt = w => {
    const q = w.b ? w.a / w.b : 0, r = reihe(w.b, w.a);
    return ['Umkehraufgabe: Wie oft passt ' + w.b + ' in ' + w.a + '? Also ☐ · ' + w.b + ' = ' + w.a + '.']
      .concat(r ? ['Sag die ' + w.b + 'er-Reihe auf: ' + r + '. Das waren ' + q + ' Schritte.'] : [],
        ['Probe: ' + q + ' · ' + w.b + ' = ' + w.a + ' ✓', 'Also: ' + w.a + ' : ' + w.b + ' = ' + q]);
  };

  const istZahl = x => typeof x === 'number' && isFinite(x) && x >= 0 && Math.floor(x) === x;
  /* Nur ganze, nicht negative Zahlen – sonst kein Lösungsweg */
  Object.keys(ARTEN).forEach(name => {
    const fn = ARTEN[name];
    ZZ.loesungsweg.art(name, w => ['a', 'b', 'c'].every(k => w[k] === undefined || istZahl(w[k])) ? fn(w) : null);
  });
})();
