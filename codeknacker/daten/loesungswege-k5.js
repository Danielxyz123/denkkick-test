/* =====================================================================
   CODEKNACKER – Lösungswege Klasse 5 (Plus), angemeldet beim fachneutralen Kern kern/loesungswege.js
   Jede Art bekommt die Daten aus aufgabe.weg und liefert die Schritte als Texte.
   Rechenschritte stehen immer als „x op y = z“ da (tests/codeknacker.test.js rechnet sie nach).
   ===================================================================== */
(function () {
  'use strict';
  const L = ZZ.loesungsweg, fmt = ZZ.plot.fmt;
  const ST = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen', 'Zehnmillionen', 'Hundertmillionen', 'Milliarden'];
  const quer = z => String(z).split('').reduce((s, c) => s + Number(c), 0);

  const ARTEN = {
    zahlSchreiben: w => ['Teile die Zahl in Dreierpäckchen von rechts: Einer, Tausender, Millionen, Milliarden.',
      'Jedes Päckchen hat drei Stellen – fehlende Stellen füllst du mit Nullen.', 'Ergebnis: ' + fmt(w.z)],
    strahl: w => ['Zwei Striche liegen ' + fmt(w.schritt) + ' auseinander.', 'Der Pfeil steht ' + w.n + ' Striche nach ' + fmt(w.von) + '.',
      w.n + ' · ' + w.schritt + ' = ' + w.n * w.schritt, w.von + ' + ' + w.n * w.schritt + ' = ' + (w.von + w.n * w.schritt)],
    runden: w => {
      const stelle = String(w.auf).length - 1, ziffer = Math.floor(w.z / (w.auf / 10)) % 10, unten = Math.floor(w.z / w.auf) * w.auf;
      return ['Gerundet wird auf ' + ST[stelle] + '. Schau auf die Ziffer rechts daneben (' + ST[stelle - 1] + '): ' + ziffer + '.',
        ziffer >= 5 ? 'Bei 5, 6, 7, 8, 9 wird aufgerundet.' : 'Bei 0, 1, 2, 3, 4 wird abgerundet.',
        'Ergebnis: ' + fmt(ziffer >= 5 ? unten + w.auf : unten)];
    },
    nullen: w => {
      const op = w.op, n = s => (String(s).match(/0+$/) || [''])[0].length;
      if (op === '+' || op === '-') {
        const k = Math.pow(10, Math.min(n(w.a), n(w.b))), a = w.a / k, b = w.b / k, e = op === '+' ? a + b : a - b;
        return ['Rechne erst ohne die ' + Math.log10(k) + ' Nullen am Ende.', a + ' ' + op + ' ' + b + ' = ' + e, 'Hänge die Nullen wieder an: ' + fmt(e * k)];
      }
      if (op === '·') {
        const ka = Math.pow(10, n(w.a)), kb = Math.pow(10, n(w.b)), a = w.a / ka, b = w.b / kb;
        return ['Rechne erst ohne die Nullen.', a + ' · ' + b + ' = ' + a * b, 'Hänge alle ' + (n(w.a) + n(w.b)) + ' Nullen an: ' + fmt(w.a * w.b)];
      }
      return ['Überlege: Welche Zahl mal ' + fmt(w.b) + ' ergibt ' + fmt(w.a) + '?', fmt(w.a / w.b) + ' · ' + fmt(w.b) + ' = ' + fmt(w.a), 'Also ' + fmt(w.a) + ' : ' + fmt(w.b) + ' = ' + fmt(w.a / w.b)];
    },
    punktStrich: w => ['Punktrechnung (· und :) kommt vor Strichrechnung (+ und −).', w.b + ' · ' + w.c + ' = ' + w.b * w.c,
      w.a + ' ' + w.op + ' ' + w.b * w.c + ' = ' + (w.op === '+' ? w.a + w.b * w.c : w.a - w.b * w.c)],
    klammer: w => ['Was in Klammern steht, wird zuerst gerechnet.', w.a + ' + ' + w.b + ' = ' + (w.a + w.b), (w.a + w.b) + ' · ' + w.c + ' = ' + (w.a + w.b) * w.c],
    geschicktMal: w => ['Beim Malnehmen darfst du die Reihenfolge tauschen (Vertauschungsgesetz).', w.a + ' · ' + w.b + ' = ' + w.a * w.b, w.a * w.b + ' · ' + w.x + ' = ' + w.a * w.b * w.x],
    geschicktPlus: w => ['Tausche so, dass glatte Zahlen entstehen.', w.a + ' + ' + w.b + ' = ' + (w.a + w.b), (w.a + w.b) + ' + ' + w.x + ' = ' + (w.a + w.b + w.x)],
    verteilen: w => {
      const r = Math.round(w.a / 50) * 50, d = w.a - r, plus = d > 0;
      return ['Zerlege ' + w.a + ' = ' + r + (plus ? ' + ' : ' − ') + Math.abs(d) + ' (Verteilungsgesetz).', w.f + ' · ' + r + ' = ' + w.f * r, w.f + ' · ' + Math.abs(d) + ' = ' + w.f * Math.abs(d),
        w.f * r + (plus ? ' + ' : ' − ') + w.f * Math.abs(d) + ' = ' + w.f * w.a];
    },
    schriftMal: w => {
      const b = String(w.b).split('').map(Number), s = [];
      s.push('Schreibe ' + w.a + ' · ' + w.b + ' und nimm ' + w.a + ' mit jeder Ziffer von ' + w.b + ' mal.');
      b.forEach((z, i) => { const stellen = b.length - 1 - i; s.push(w.a + ' · ' + z + ' = ' + w.a * z + (stellen ? ' (um ' + stellen + ' Stelle nach links gerückt)' : '')); });
      if (b.length > 1) s.push(w.a * b[0] * 10 + ' + ' + w.a * b[1] + ' = ' + w.a * w.b);
      return s;
    },
    schriftGeteilt: w => {
      const z = String(w.a), s = ['Teile Stelle für Stelle von links: Wie oft passt ' + w.b + ' hinein?'];
      let rest = 0;
      for (let i = 0; i < z.length; i++) {
        const t = rest * 10 + Number(z[i]);
        if (t < w.b && s.length === 1) { rest = t; continue; }
        const q = Math.floor(t / w.b); rest = t - q * w.b;
        s.push(w.b + ' passt ' + q + '-mal in ' + t + ' (' + q + ' · ' + w.b + ' = ' + q * w.b + ')' + (rest ? ', Rest ' + rest : '') + '.');
      }
      s.push('Probe: ' + w.a / w.b + ' · ' + w.b + ' = ' + w.a);
      return s;
    },
    teilbar: w => w.d === 3 || w.d === 9
      ? ['Teilbar durch ' + w.d + ', wenn die Quersumme durch ' + w.d + ' teilbar ist.', String(w.z).split('').join(' + ') + ' = ' + quer(w.z),
        quer(w.z) + (quer(w.z) % w.d ? ' ist nicht' : ' ist') + ' durch ' + w.d + ' teilbar.']
      : [{ 2: 'Durch 2 teilbar: letzte Ziffer 0, 2, 4, 6 oder 8.', 5: 'Durch 5 teilbar: letzte Ziffer 0 oder 5.', 10: 'Durch 10 teilbar: letzte Ziffer 0.' }[w.d],
        'Letzte Ziffer von ' + fmt(w.z) + ': ' + w.z % 10 + ' → ' + (w.z % w.d ? 'nicht teilbar.' : 'teilbar.')],
    teiler: w => {
      const paare = []; for (let i = 1; i * i <= w.z; i++) if (w.z % i === 0) paare.push(i + ' · ' + w.z / i + ' = ' + w.z);
      const n = paare.length * 2 - (Math.sqrt(w.z) % 1 === 0 ? 1 : 0);
      return ['Suche Teilerpaare: Zahl mal Zahl ergibt ' + w.z + '.'].concat(paare, ['Zähle alle verschiedenen Zahlen in den Paaren: ' + n + ' Teiler.']);
    },
    anteil: w => ['Erst ein ' + w.n + '-tel ausrechnen: ' + w.g + ' : ' + w.n + ' = ' + w.g / w.n, 'Dann mal den Zähler: ' + w.g / w.n + ' · ' + w.z + ' = ' + w.g / w.n * w.z],
    koordinate: w => ['Starte im Ursprung (0|0).', 'Erste Zahl (x): ' + w.x + ' nach rechts.', 'Zweite Zahl (y): ' + w.y + ' nach oben.', 'Merksatz: Erst laufen, dann springen.'],
    winkelart: w => ['Vergleiche mit dem rechten Winkel (90°, wie eine Heftecke).',
      w.g < 90 ? 'Kleiner als 90° → spitz.' : w.g === 90 ? 'Genau 90° → recht.' : w.g < 180 ? 'Größer als 90°, kleiner als 180° → stumpf.' : w.g === 180 ? 'Genau 180° → gestreckt.' : 'Größer als 180° → überstumpf.'],
    winkelRest: w => [(w.ganz === 180 ? 'Ein gestreckter Winkel hat 180°.' : 'Ein Vollwinkel hat 360°.'), w.ganz + ' − ' + w.a + ' = ' + (w.ganz - w.a)],
    flaeche: w => ['Flächeninhalt Rechteck = Länge · Breite.', w.a + ' · ' + w.b + ' = ' + w.a * w.b, 'Ergebnis: ' + w.a * w.b + ' ' + w.e],
    umfang: w => ['Umfang = alle Seiten zusammen: 2 · Länge + 2 · Breite.', '2 · ' + w.a + ' = ' + 2 * w.a, '2 · ' + w.b + ' = ' + 2 * w.b, 2 * w.a + ' + ' + 2 * w.b + ' = ' + 2 * (w.a + w.b)],
    lform: w => ['Denke dir das ganze Rechteck und ziehe die fehlende Ecke ab.', w.B + ' · ' + w.L + ' = ' + w.B * w.L, w.c + ' · ' + w.d + ' = ' + w.c * w.d, w.B * w.L + ' − ' + w.c * w.d + ' = ' + (w.B * w.L - w.c * w.d)],
    umrechnen: w => ['1 ' + w.gross + ' = ' + w.f + ' ' + w.klein + ' (Umrechnungszahl ' + w.f + ').', w.a + ' · ' + w.f + ' = ' + w.a * w.f],
    gemischt: w => ['Erst den großen Teil umrechnen: 1 ' + w.gross + ' = ' + w.f + ' ' + w.klein + '.', w.a + ' · ' + w.f + ' = ' + w.a * w.f, w.a * w.f + ' + ' + w.b + ' = ' + (w.a * w.f + w.b)],
    umrechnenZurueck: w => ['Von der kleinen zur großen Einheit wird geteilt: 1 ' + w.gross + ' = ' + w.f + ' ' + w.klein + '.', w.a * w.f + ' : ' + w.f + ' = ' + w.a],
    kommaUmrechnen: w => ['1 ' + w.gross + ' = ' + w.f + ' ' + w.klein + ': mal ' + w.f + ' heißt Komma um ' + (String(w.f).length - 1) + ' Stelle' + (w.f > 10 ? 'n' : '') + ' nach rechts.', w.wert + ' ' + w.gross + ' = ' + fmt(w.e) + ' ' + w.klein],
    zeitspanne: w => {
      const volle = Math.ceil(w.s / 60) * 60, z = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
      if (volle >= w.e || volle === w.s) return ['Rechne von ' + z(w.s) + ' bis ' + z(w.e) + ' in Minuten.', w.e + ' − ' + w.s + ' = ' + (w.e - w.s)];
      return ['Erst bis zur vollen Stunde: ' + z(w.s) + ' → ' + z(volle) + ' sind ' + (volle - w.s) + ' min.', 'Dann bis zum Ende: ' + z(volle) + ' → ' + z(w.e) + ' sind ' + (w.e - volle) + ' min.',
        (volle - w.s) + ' + ' + (w.e - volle) + ' = ' + (w.e - w.s)];
    },
    preis: w => ['Rechne in Cent, dann gibt es kein Komma.', w.n + ' · ' + w.ct + ' = ' + w.n * w.ct, w.n * w.ct + ' ct = ' + (w.n * w.ct / 100).toFixed(2).replace('.', ',') + ' €'],
    massstab: w => ['1 : ' + fmt(w.m) + ' heißt: 1 cm auf der Karte sind ' + fmt(w.m) + ' cm in Wirklichkeit.', w.cm + ' · ' + w.m + ' = ' + w.cm * w.m,
      fmt(w.cm * w.m) + ' cm = ' + fmt(w.cm * w.m / 100) + ' m'],
    spannweite: w => ['Suche die höchste und die niedrigste Säule.', w.max + ' − ' + w.min + ' = ' + (w.max - w.min)],
    summe: w => ['Lies jede Säule ab und addiere.', w.werte + ' = ' + w.e],
    mittelwert: w => ['Mittelwert = Summe aller Werte : Anzahl der Werte.', w.werte + ' = ' + w.sum, w.sum + ' : ' + w.n + ' = ' + w.sum / w.n]
  };
  Object.keys(ARTEN).forEach(k => L.art(k, ARTEN[k]));
  /* ---------- Ergänzung Lehrplan: Potenzen, Terme, Zahlensysteme, Grundbegriffe, Vierecke ---------- */
  const kette = (b, e) => Array(e).fill(b).join(' · ');
  const UM = { '+': '−', '−': '+', '·': ':', ':': '·' }, OPNAME = { '+': 'plus', '−': 'minus', '·': 'mal', ':': 'geteilt' };
  const VIERECK = {
    Quadrat: 'Quadrat: vier gleich lange Seiten und vier rechte Winkel.', Rechteck: 'Rechteck: vier rechte Winkel, gegenüberliegende Seiten gleich lang.',
    Raute: 'Raute: vier gleich lange Seiten, gegenüberliegende Seiten parallel, meist keine rechten Winkel.',
    Parallelogramm: 'Parallelogramm: zwei Paare paralleler Seiten, gegenüberliegende Seiten gleich lang.', Trapez: 'Trapez: (mindestens) ein Paar paralleler Seiten.'
  };
  const ACHSE = { Quadrat: 'Quadrat: zwei Achsen durch die Seitenmitten und zwei durch die Ecken.', Rechteck: 'Rechteck: zwei Achsen durch die Seitenmitten (nicht durch die Ecken).',
    Raute: 'Raute: zwei Achsen durch die Ecken (die Diagonalen).', Parallelogramm: 'Parallelogramm: keine Achse – es ist nur punktsymmetrisch.', Trapez: 'Gleichschenkliges Trapez: eine Achse durch die Mitten der parallelen Seiten.' };
  const NEU = {
    potenz: w => [w.b + ' hoch ' + w.e + ' heißt: ' + w.e + '-mal die ' + w.b + ' malnehmen.', kette(w.b, w.e) + ' = ' + fmt(Math.pow(w.b, w.e))],
    basis: w => ['Gesucht ist die Zahl, die mal sich selbst ' + w.n * w.n + ' ergibt.', w.n + ' · ' + w.n + ' = ' + w.n * w.n, 'Also ist die Zahl ' + w.n + '.'],
    exponent: w => ['Nimm ' + w.b + ' so oft mal, bis ' + fmt(Math.pow(w.b, w.e)) + ' herauskommt.', kette(w.b, w.e) + ' = ' + fmt(Math.pow(w.b, w.e)), 'Das sind ' + w.e + ' Faktoren, also ist der Exponent ' + w.e + '.'],
    potenzTerm: w => ['Reihenfolge: erst die Potenz, dann Punkt-, dann Strichrechnung.', w.b + ' · ' + w.b + ' = ' + w.b * w.b, w.b * w.b + ' · ' + w.c + ' = ' + w.b * w.b * w.c, w.a + ' + ' + w.b * w.b * w.c + ' = ' + (w.a + w.b * w.b * w.c)],
    termText: w => ['Summe heißt plus, Differenz minus, Produkt mal, Quotient geteilt.', 'Was zuerst gerechnet werden soll, steht in Klammern – außer Punkt vor Strich regelt es schon.', 'Passender Term: ' + w.t],
    gleichung: w => ['Rechne rückwärts: Die Umkehrung von ' + OPNAME[w.op] + ' ist ' + OPNAME[UM[w.op]] + '.', w.c + ' ' + UM[w.op] + ' ' + w.a + ' = ' + w.x, 'Probe: ' + w.x + ' ' + w.op + ' ' + w.a + ' = ' + w.c],
    gleichung2: w => ['Rückwärts rechnen: erst „+ ' + w.b + '“ rückgängig machen, dann „· ' + w.a + '“.', w.c + ' − ' + w.b + ' = ' + (w.c - w.b), (w.c - w.b) + ' : ' + w.a + ' = ' + w.x, 'Probe: ' + w.a + ' · ' + w.x + ' + ' + w.b + ' = ' + w.c],
    roemisch: w => {
      const bs = ZZ.ckRoemisch.bausteine(w.n), r = ZZ.ckRoemisch.roemisch(w.n);
      return ['Steht ein kleineres Zeichen vor einem größeren (IV, IX, XL, XC, CD, CM), wird es abgezogen.', 'Bausteine von links: ' + bs.map(b => b[1] + ' = ' + b[0]).join(', ') + '.',
        bs.length > 1 ? bs.map(b => b[0]).join(' + ') + ' = ' + w.n : 'Nur ein Baustein: ' + w.n, 'Also: ' + r + ' bedeutet ' + w.n + '.'];
    },
    zweier: w => {
      const bits = w.n.toString(2).split(''), werte = bits.map((b, i) => b === '1' ? Math.pow(2, bits.length - 1 - i) : 0).filter(Boolean);
      return ['Stellenwerte im Zweiersystem von rechts: 1, 2, 4, 8, 16.', 'Wo eine 1 steht, zählt der Stellenwert: ' + werte.join(', ') + '.', werte.length > 1 ? werte.join(' + ') + ' = ' + w.n : 'Ergebnis: ' + w.n];
    },
    linienart: w => ['Eine Strecke hat zwei Endpunkte.', 'Ein Strahl hat einen Anfangspunkt und geht in eine Richtung unendlich weiter.', 'Eine Gerade hat weder Anfang noch Ende.', 'Hier: ' + w.l + '.'],
    lage: w => ['Parallel: überall gleicher Abstand, sie schneiden sich nie.', 'Senkrecht: Sie schneiden sich im rechten Winkel – prüfe mit dem Geodreieck.', 'Hier: ' + w.l + '.'],
    abstand: w => ['Der Abstand ist der kürzeste Weg von P zur Geraden – er steht senkrecht auf g.', 'Zähle die Kästchen: ' + Math.max(w.p, w.g) + ' − ' + Math.min(w.p, w.g) + ' = ' + Math.abs(w.p - w.g), 'Also ' + Math.abs(w.p - w.g) + ' cm.'],
    viereck: w => ['Prüfe: Sind alle Seiten gleich lang? Gibt es rechte Winkel? Wie viele Paare paralleler Seiten?', VIERECK[w.n]],
    achsen: w => ['Eine Symmetrieachse teilt die Figur in zwei Hälften, die beim Falten genau aufeinanderpassen.', ACHSE[w.n], 'Also ' + w.z + ' Symmetrieachse' + (w.z === 1 ? '' : 'n') + '.'],
    /* ältere Aufgabenarten, die bisher keinen Lösungsweg hatten */
    stelle: w => {
      const ziffer = Math.floor(w.z / Math.pow(10, w.pos)) % 10;
      return ['Trage die Zahl von rechts in die Stellenwerttafel ein: Einer, Zehner, Hunderter, Tausender, …', 'Die ' + ST[w.pos] + ' sind die ' + (w.pos + 1) + '. Stelle von rechts.', 'Dort steht die ' + ziffer + '.'];
    },
    primzahl: w => {
      const zerlegt = w.andere.split(' ').map(Number).map(n => { let d = 2; while (n % d) d++; return d + ' · ' + n / d + ' = ' + n + ' – also keine Primzahl.'; });
      return ['Eine Primzahl hat genau zwei Teiler: 1 und sich selbst. Suche bei jeder Zahl einen kleineren Teiler.'].concat(zerlegt, [w.p + ' lässt sich nicht so zerlegen: Primzahl.']);
    },
    bruchAblesen: w => ['Zähle alle gleich großen Teile: ' + w.n + '. Das ist der Nenner (unten).', 'Zähle die gefärbten Teile: ' + w.z + '. Das ist der Zähler (oben).', 'Bruch: ' + w.z + '/' + w.n],
    kuerzen: w => ['Kürzen heißt: Zähler und Nenner durch dieselbe Zahl teilen. Hier passt ' + w.k + '.', w.z * w.k + ' : ' + w.k + ' = ' + w.z, w.n * w.k + ' : ' + w.k + ' = ' + w.n, 'Gekürzt: ' + w.z + '/' + w.n],
    ablesen: w => ['Suche die Säule ' + w.name + '. Ein Kästchen an der Achse sind ' + w.schritt + '.', 'Gehe von der oberen Kante waagerecht nach links zur Achse und lies ab: ' + w.w + '.'],
    strichZaehlen: w => {
      const f = Math.floor(w.n / 5), r = w.n % 5;
      return ['Ein Bündel (4 Striche und ein Querstrich) sind 5.', f + ' · 5 = ' + 5 * f].concat(r ? [5 * f + ' + ' + r + ' = ' + w.n] : ['Keine einzelnen Striche übrig: ' + w.n]);
    },
    haeufigkeit: w => ['Gehe den Code Zeichen für Zeichen durch und mache für jedes ' + w.z + ' einen Strich.', 'Gezählte Zeichen abhaken – so zählst du nichts doppelt.', 'Ergebnis: ' + w.anz + '-mal ' + w.z + '.'],
    rechteckEcke: w => ['Die Seiten des Rechtecks liegen parallel zu den Achsen.', 'Die fehlende Ecke hat dieselbe x-Koordinate wie die Ecke darüber oder darunter und dieselbe y-Koordinate wie die Ecke daneben.',
      w.name + '(' + w.x + '|' + w.y + '): Die ' + w.achse + '-Koordinate ist ' + w[w.achse] + '.']
  };
  Object.keys(NEU).forEach(k => L.art(k, NEU[k]));
})();
