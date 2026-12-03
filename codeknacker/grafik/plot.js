/* =====================================================================
   CODEKNACKER – Visualisierung: Koordinaten, Winkel, Flächen, Diagramme, Zahlenstrahl, Brüche
   Jede Funktion liefert einen SVG-Text (inline, damit css/codeknacker.css die Farben setzt).
   Module rufen sie über ctx.plot auf (codeknacker/kern/spiel.js reicht ZZ.plot durch).
   Rein und ohne DOM: in Tests direkt aufrufbar.
   ===================================================================== */
(function () {
  'use strict';
  const r = x => Math.round(x * 10) / 10;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = (b, h, inhalt, titel) =>
    '<svg class="ck-svg" viewBox="0 0 ' + r(b) + ' ' + r(h) + '" width="' + r(b) + '" role="img"' + (titel ? ' aria-label="' + esc(titel) + '"' : '') + '>' + inhalt + '</svg>';
  const text = (x, y, t, cls, anker) => '<text x="' + r(x) + '" y="' + r(y) + '" class="' + (cls || 'ck-text') + '" text-anchor="' + (anker || 'middle') + '">' + esc(t) + '</text>';
  const linie = (x1, y1, x2, y2, cls) => '<line x1="' + r(x1) + '" y1="' + r(y1) + '" x2="' + r(x2) + '" y2="' + r(y2) + '" class="' + cls + '"/>';
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  /* Koordinatensystem (1. Quadrant)
     o = { max: 10, punkte: [{ x, y, name }], vieleck: [[x,y],…], strecken: [[[x,y],[x,y]],…], achse: { x } | { y } (Spiegelachse) } */
  function koordinaten(o) {
    const max = o.max || 10, k = max > 12 ? 20 : 26, rand = 28;
    const B = rand + max * k + 16, H = rand + max * k + 16;
    const px = x => rand + x * k, py = y => H - rand - y * k;
    let s = '';
    for (let i = 0; i <= max; i++) {
      s += linie(px(i), py(0), px(i), py(max), 'ck-gitter') + linie(px(0), py(i), px(max), py(i), 'ck-gitter');
      if (i > 0) s += text(px(i), py(0) + 16, i, 'ck-text klein') + text(px(0) - 9, py(i) + 4, i, 'ck-text klein', 'end');
    }
    s += linie(px(0), py(0), px(max) + 10, py(0), 'ck-achse') + linie(px(0), py(0), px(0), py(max) - 10, 'ck-achse');
    s += '<path class="ck-achse-pfeil" d="M' + (px(max) + 12) + ' ' + py(0) + 'l-8 -4v8z M' + px(0) + ' ' + (py(max) - 12) + 'l-4 8h8z"/>';
    s += text(px(max) + 6, py(0) - 8, 'x', 'ck-text klein') + text(px(0) + 10, py(max) - 6, 'y', 'ck-text klein');
    s += text(px(0) - 9, py(0) + 16, '0', 'ck-text klein', 'end');
    if (o.achse) s += o.achse.x !== undefined ? linie(px(o.achse.x), py(0) + 6, px(o.achse.x), py(max) - 6, 'ck-spiegel') : linie(px(0) - 6, py(o.achse.y), px(max) + 6, py(o.achse.y), 'ck-spiegel');
    if (o.vieleck) s += '<polygon class="ck-flaeche" points="' + o.vieleck.map(p => r(px(p[0])) + ',' + r(py(p[1]))).join(' ') + '"/>';
    (o.strecken || []).forEach(st => { s += linie(px(st[0][0]), py(st[0][1]), px(st[1][0]), py(st[1][1]), 'ck-linie'); });
    (o.punkte || []).forEach(p => {
      s += '<circle class="ck-punkt" cx="' + r(px(p.x)) + '" cy="' + r(py(p.y)) + '" r="5"/>';
      if (p.name) s += text(px(p.x) + 9, py(p.y) - 8, p.name, 'ck-text marke', 'start');
    });
    return svg(B, H, s, 'Koordinatensystem');
  }

  /* Winkel: Scheitel unten links, ein Schenkel waagerecht, der andere um grad gedreht.
     o = { bogen: true, wert: '?' | 50 (Beschriftung am Bogen), name: 'α' } */
  function winkel(grad, o) {
    o = o || {};
    const B = 260, H = grad > 180 ? 240 : grad > 90 ? 170 : 160, sx = grad > 90 ? 130 : 50, sy = grad > 180 ? 120 : H - 24, L = 105;
    const rad = grad * Math.PI / 180, ex = sx + L * Math.cos(rad), ey = sy - L * Math.sin(rad);
    let s = linie(sx, sy, sx + L, sy, 'ck-linie') + linie(sx, sy, ex, ey, 'ck-linie');
    const b = 34, bx = sx + b * Math.cos(rad), by = sy - b * Math.sin(rad);
    if (grad === 90) s += '<path class="ck-bogen" d="M' + (sx + 18) + ' ' + sy + 'v-18h-18"/><circle class="ck-punkt" cx="' + (sx + 9) + '" cy="' + (sy - 9) + '" r="2"/>';
    else if (o.bogen !== false) s += '<path class="ck-bogen" d="M' + (sx + b) + ' ' + sy + ' A' + b + ' ' + b + ' 0 ' + (grad > 180 ? 1 : 0) + ' 0 ' + r(bx) + ' ' + r(by) + '"/>';
    s += '<circle class="ck-punkt" cx="' + sx + '" cy="' + sy + '" r="4"/>';
    if (o.wert !== undefined || o.name) {
      const m = rad / 2, lx = sx + (b + 22) * Math.cos(m), ly = sy - (b + 22) * Math.sin(m) + 5;
      s += text(lx, ly, (o.name ? o.name + (o.wert !== undefined ? ' = ' : '') : '') + (o.wert !== undefined ? o.wert + (typeof o.wert === 'number' ? '°' : '') : ''), 'ck-text marke');
    }
    return svg(B, H, s, 'Winkel');
  }

  /* Gestreckter Winkel mit zwei Teilen: zeigt a° und ? (Nebenwinkel) */
  function nebenwinkel(a, beschriftung) {
    const B = 280, H = 150, sx = 140, sy = 120, L = 115, rad = a * Math.PI / 180;
    let s = linie(sx - L, sy, sx + L, sy, 'ck-linie') + linie(sx, sy, sx + L * Math.cos(rad), sy - L * Math.sin(rad), 'ck-linie');
    const b = 30;
    s += '<path class="ck-bogen" d="M' + (sx + b) + ' ' + sy + ' A' + b + ' ' + b + ' 0 0 0 ' + r(sx + b * Math.cos(rad)) + ' ' + r(sy - b * Math.sin(rad)) + '"/>';
    s += '<path class="ck-bogen zwei" d="M' + r(sx + (b + 8) * Math.cos(rad)) + ' ' + r(sy - (b + 8) * Math.sin(rad)) + ' A' + (b + 8) + ' ' + (b + 8) + ' 0 0 0 ' + (sx - b - 8) + ' ' + sy + '"/>';
    s += '<circle class="ck-punkt" cx="' + sx + '" cy="' + sy + '" r="4"/>';
    const m1 = rad / 2, m2 = (rad + Math.PI) / 2;
    s += text(sx + 62 * Math.cos(m1), sy - 62 * Math.sin(m1) + 5, beschriftung[0], 'ck-text marke');
    s += text(sx + 66 * Math.cos(m2), sy - 66 * Math.sin(m2) + 5, beschriftung[1], 'ck-text marke zwei');
    return svg(B, H, s, 'Nebenwinkel');
  }

  /* Formen auf Kästchenpapier. o = { breite, hoehe (Kästchen), rechtecke: [[x,y,b,h],…], masse: true, einheit: 'cm' }
     Rechtecke dürfen sich berühren (L-Formen). Maße nur für einzelne Rechtecke. */
  function kaestchen(o) {
    const k = o.k || 22, rand = 26, B = o.breite * k + 2 * rand, H = o.hoehe * k + 2 * rand;
    let s = '';
    for (let x = 0; x <= o.breite; x++) s += linie(rand + x * k, rand, rand + x * k, rand + o.hoehe * k, 'ck-gitter');
    for (let y = 0; y <= o.hoehe; y++) s += linie(rand, rand + y * k, rand + o.breite * k, rand + y * k, 'ck-gitter');
    (o.rechtecke || []).forEach(q => { s += '<rect class="ck-flaeche" x="' + (rand + q[0] * k) + '" y="' + (rand + q[1] * k) + '" width="' + q[2] * k + '" height="' + q[3] * k + '"/>'; });
    if (o.umriss) s += '<polygon class="ck-umriss" points="' + o.umriss.map(p => (rand + p[0] * k) + ',' + (rand + p[1] * k)).join(' ') + '"/>';
    (o.masse || []).forEach(m => { s += text(rand + m[0] * k, rand + m[1] * k, m[2], 'ck-text marke'); });
    if (o.legende) s += text(B - 6, H - 6, o.legende, 'ck-text klein', 'end');
    return svg(B, H, s, 'Form auf Kästchenpapier');
  }

  /* Säulendiagramm. daten = [{ name, wert }], o = { schritt, einheit, titel } */
  function saeulen(daten, o) {
    o = o || {};
    const groesst = Math.max.apply(null, daten.map(d => d.wert));
    const schritt = o.schritt || Math.max(1, Math.ceil(groesst / 5));
    const top = Math.ceil(groesst / schritt) * schritt, zeilen = top / schritt;
    const rand = 46, bb = 44, abst = 18, hoehe = 170, B = rand + daten.length * (bb + abst) + 10, H = hoehe + 60;
    const py = v => 20 + hoehe - v / top * hoehe;
    let s = '';
    for (let i = 0; i <= zeilen; i++) { const v = i * schritt; s += linie(rand, py(v), B - 6, py(v), 'ck-gitter') + text(rand - 6, py(v) + 4, fmt(v), 'ck-text klein', 'end'); }
    daten.forEach((d, i) => {
      const x = rand + abst / 2 + i * (bb + abst);
      s += '<rect class="ck-saeule' + (i % 2 ? ' zwei' : '') + '" x="' + x + '" y="' + r(py(d.wert)) + '" width="' + bb + '" height="' + r(hoehe + 20 - py(d.wert)) + '" rx="3"/>';
      s += text(x + bb / 2, H - 18, d.name, 'ck-text klein');
    });
    s += linie(rand, py(0), B - 6, py(0), 'ck-achse') + linie(rand, py(0), rand, 12, 'ck-achse');
    if (o.einheit) s += text(rand - 6, 10, o.einheit, 'ck-text klein', 'end');
    return svg(B, H, s, o.titel || 'Säulendiagramm');
  }

  /* Zahlenstrahl von..bis, Striche alle schritt, beschriftet alle beschrift, Pfeil auf marke */
  function zahlenstrahl(von, bis, schritt, o) {
    o = o || {};
    const n = Math.round((bis - von) / schritt), B = 520, rand = 34, w = (B - 2 * rand) / n, H = 92, y = 50;
    const px = v => rand + (v - von) / schritt * w;
    let s = linie(rand - 10, y, B - rand + 16, y, 'ck-achse') + '<path class="ck-achse-pfeil" d="M' + (B - rand + 20) + ' ' + y + 'l-8 -4v8z"/>';
    for (let i = 0; i <= n; i++) {
      const v = Math.round((von + i * schritt) * 1e6) / 1e6, gross = o.beschrift && Math.abs(Math.round((v - von) / o.beschrift) * o.beschrift - (v - von)) < 1e-9;
      s += linie(px(v), y - (gross ? 10 : 6), px(v), y + (gross ? 10 : 6), 'ck-achse');
      if (gross) s += text(px(v), y + 28, komma(v), 'ck-text klein');
    }
    if (o.marke !== undefined) s += '<path class="ck-marke" d="M' + r(px(o.marke)) + ' ' + (y - 8) + 'l-7 -16h14z"/>' + (o.name ? text(px(o.marke), y - 30, o.name, 'ck-text marke') : '');
    return svg(B, H, s, 'Zahlenstrahl');
  }

  /* Bruch als Kreis oder Streifen: teile, gefaerbt */
  function bruch(teile, gefaerbt, art) {
    let s = '';
    if (art === 'streifen') {
      const B = 300, H = 60, w = (B - 20) / teile;
      for (let i = 0; i < teile; i++) s += '<rect class="' + (i < gefaerbt ? 'ck-flaeche voll' : 'ck-leer') + '" x="' + r(10 + i * w) + '" y="12" width="' + r(w) + '" height="36"/>';
      return svg(B, H, s, 'Streifen');
    }
    const c = 80, R = 66;
    for (let i = 0; i < teile; i++) {
      const a1 = -Math.PI / 2 + i * 2 * Math.PI / teile, a2 = a1 + 2 * Math.PI / teile;
      s += '<path class="' + (i < gefaerbt ? 'ck-flaeche voll' : 'ck-leer') + '" d="M' + c + ' ' + c + ' L' + r(c + R * Math.cos(a1)) + ' ' + r(c + R * Math.sin(a1)) +
        ' A' + R + ' ' + R + ' 0 ' + (teile === 1 ? 1 : 0) + ' 1 ' + r(c + R * Math.cos(a2)) + ' ' + r(c + R * Math.sin(a2)) + 'Z"/>';
    }
    return svg(160, 160, s, 'Kreis');
  }

  /* Stellenwerttafel. zahl wird rechtsbündig eingetragen, leer = Lücken (z. B. für Fragen) */
  function stellentafel(zahl, o) {
    o = o || {};
    const kopf = ['Mrd', 'HM', 'ZM', 'M', 'HT', 'ZT', 'T', 'H', 'Z', 'E'];
    const z = String(zahl), n = Math.max(z.length, o.stellen || 0), sp = kopf.slice(kopf.length - n), w = 40, B = n * w + 4, H = 76;
    let s = '';
    sp.forEach((t, i) => {
      s += '<rect class="ck-zelle' + (o.markiere === i - (n - z.length) ? ' an' : '') + '" x="' + (2 + i * w) + '" y="2" width="' + w + '" height="72"/>';
      s += text(2 + i * w + w / 2, 22, t, 'ck-text klein');
      const ziffer = z[i - (n - z.length)];
      if (ziffer !== undefined) s += text(2 + i * w + w / 2, 58, ziffer, 'ck-text gross');
    });
    s += linie(2, 30, B - 2, 30, 'ck-gitter');
    return svg(B, H, s, 'Stellenwerttafel');
  }

  /* ---------- Klasse 6 ---------- */
  const komma = x => fmt(String(Math.round(x * 1000) / 1000)).replace('.', ',').replace('-', '−');

  /* Graph einer Zuordnung. o = { xmax, ymax, xs, ys (Schrittweite der Gitterlinien), xname, yname,
       linien: [[[x,y],…], …], punkte: [{ x, y, name }], klein: true (für Antwort-Knöpfe) } */
  function graph(o) {
    const nx = Math.round(o.xmax / o.xs), ny = Math.round(o.ymax / o.ys);
    const k = o.klein ? Math.min(16, 150 / Math.max(nx, ny)) : Math.min(30, 300 / Math.max(nx, ny)), rand = o.klein ? 18 : 44;
    const B = rand + nx * k + (o.klein ? 10 : 40), H = rand + ny * k + (o.klein ? 10 : 34);
    const px = x => rand + x / o.xs * k, py = y => H - rand - y / o.ys * k;
    let s = '';
    for (let i = 0; i <= nx; i++) { s += linie(px(i * o.xs), py(0), px(i * o.xs), py(o.ymax), 'ck-gitter'); if (!o.klein && i) s += text(px(i * o.xs), py(0) + 16, komma(i * o.xs), 'ck-text klein'); }
    for (let j = 0; j <= ny; j++) { s += linie(px(0), py(j * o.ys), px(o.xmax), py(j * o.ys), 'ck-gitter'); if (!o.klein && j) s += text(px(0) - 7, py(j * o.ys) + 4, komma(j * o.ys), 'ck-text klein', 'end'); }
    s += linie(px(0), py(0), px(o.xmax) + 8, py(0), 'ck-achse') + linie(px(0), py(0), px(0), py(o.ymax) - 8, 'ck-achse');
    if (o.klein) s += text(px(o.xmax), py(0) + 9, komma(o.xmax), 'ck-text mini') + text(px(0) - 2, py(o.ymax) + 3, komma(o.ymax), 'ck-text mini', 'end');
    else {
      s += text(px(0) - 7, py(0) + 16, '0', 'ck-text klein', 'end');
      if (o.xname) s += text(px(o.xmax) + 6, py(0) + 30, o.xname, 'ck-text klein', 'end');
      if (o.yname) s += text(px(0) - 4, py(o.ymax) - 14, o.yname, 'ck-text klein', 'start');
    }
    (o.linien || []).forEach(l => { s += '<polyline class="ck-graph" points="' + l.map(p => r(px(p[0])) + ',' + r(py(p[1]))).join(' ') + '"/>'; });
    (o.punkte || []).forEach(p => {
      s += '<circle class="ck-punkt" cx="' + r(px(p.x)) + '" cy="' + r(py(p.y)) + '" r="' + (o.klein ? 3 : 5) + '"/>';
      if (p.name) s += text(px(p.x) + 8, py(p.y) - 8, p.name, 'ck-text marke', 'start');
    });
    return svg(B, H, s, 'Graph');
  }

  /* Hunderterfeld: n von 100 Feldern gefärbt (Prozent) */
  function hundert(n) {
    const k = 17; let s = '';
    for (let i = 0; i < 100; i++) s += '<rect class="' + (i < n ? 'ck-flaeche voll' : 'ck-leer') + '" x="' + (2 + (i % 10) * k) + '" y="' + (2 + Math.floor(i / 10) * k) + '" width="' + k + '" height="' + k + '"/>';
    return svg(10 * k + 4, 10 * k + 4, s, 'Hunderterfeld');
  }

  /* Quader aus Einheitswürfeln (schräg von vorn): a breit, b tief, c hoch; masse = Beschriftung */
  function quader(a, b, c, masse) {
    const k = Math.min(26, 200 / Math.max(a + b * 0.6, c + b * 0.5)), dx = k * 0.6, dy = k * 0.5;
    const ox = 30, oy = 20 + b * dy, B = ox + a * k + b * dx + 50, H = oy + c * k + 34;
    const P = (x, y, z) => r(ox + x * k + z * dx) + ',' + r(oy + (c - y) * k - z * dy);    // x breit, y hoch, z tief
    let s = '';
    s += '<polygon class="ck-flaeche" points="' + [P(0, 0, 0), P(a, 0, 0), P(a, c, 0), P(0, c, 0)].join(' ') + '"/>';
    s += '<polygon class="ck-flaeche oben" points="' + [P(0, c, 0), P(a, c, 0), P(a, c, b), P(0, c, b)].join(' ') + '"/>';
    s += '<polygon class="ck-flaeche seite" points="' + [P(a, 0, 0), P(a, 0, b), P(a, c, b), P(a, c, 0)].join(' ') + '"/>';
    const l = (p, q) => '<polyline class="ck-gitter hell" points="' + p + ' ' + q + '"/>';
    for (let i = 1; i < a; i++) s += l(P(i, 0, 0), P(i, c, 0)) + l(P(i, c, 0), P(i, c, b));
    for (let j = 1; j < c; j++) s += l(P(0, j, 0), P(a, j, 0)) + l(P(a, j, 0), P(a, j, b));
    for (let z = 1; z < b; z++) s += l(P(0, c, z), P(a, c, z)) + l(P(a, c, z), P(a, 0, z));
    if (masse) {
      const m = masse;
      s += text(ox + a * k / 2, oy + c * k + 20, m[0], 'ck-text marke');
      s += text(ox + a * k + b * dx / 2 + 14, oy + c * k - b * dy / 2 + 12, m[1], 'ck-text marke', 'start');
      s += text(ox - 8, oy + c * k / 2 + 5, m[2], 'ck-text marke', 'end');
    }
    return svg(B, H, s, 'Quader');
  }

  /* Netz aus Quadraten: zellen = [[x,y],…] (Kästchen-Koordinaten) */
  function netz(zellen, klein) {
    const k = klein ? 18 : 30, mx = Math.max.apply(null, zellen.map(z => z[0])) + 1, my = Math.max.apply(null, zellen.map(z => z[1])) + 1;
    let s = '';
    zellen.forEach(z => { s += '<rect class="ck-flaeche" x="' + (3 + z[0] * k) + '" y="' + (3 + z[1] * k) + '" width="' + k + '" height="' + k + '"/>'; });
    return svg(mx * k + 6, my * k + 6, s, 'Netz');
  }

  /* Kreisdiagramm / Glücksrad: teile = [{ wert, name }] (Anteile beliebiger Größe) */
  function kreis(teile, o) {
    o = o || {};
    const sum = teile.reduce((a, t) => a + t.wert, 0), c = 90, R = 78;
    let s = '', w = -Math.PI / 2;
    teile.forEach((t, i) => {
      const d = t.wert / sum * 2 * Math.PI, w2 = w + d;
      s += '<path class="ck-stueck f' + (t.farbe === undefined ? i % 4 : t.farbe) + '" d="M' + c + ' ' + c + ' L' + r(c + R * Math.cos(w)) + ' ' + r(c + R * Math.sin(w)) +
        ' A' + R + ' ' + R + ' 0 ' + (d > Math.PI ? 1 : 0) + ' 1 ' + r(c + R * Math.cos(w2)) + ' ' + r(c + R * Math.sin(w2)) + 'Z"/>';
      if (t.name && !o.ohneNamen) s += text(c + R * 0.62 * Math.cos(w + d / 2), c + R * 0.62 * Math.sin(w + d / 2) + 5, t.name, 'ck-text dunkel');
      w = w2;
    });
    if (o.zeiger) s += '<path class="ck-marke" d="M' + c + ' 4 l-8 -2 l8 16 l8 -16z"/>';
    return svg(2 * c, 2 * c, s, 'Kreisdiagramm');
  }

  /* ---------- Geometrie-Grundbegriffe, Winkelmesser, Kreis ---------- */

  /* Linien auf Kästchenpapier (y nach unten). o = { breite, hoehe, linien: [{ a: [x,y], b: [x,y], art: 'strecke'|'strahl'|'gerade', name }],
       punkte: [{ x, y, name }] }. Strecke: zwei Endpunkte; Strahl: Anfangspunkt bei a, über b hinaus; Gerade: über beide Enden hinaus. */
  let clipNr = 0;
  function linien(o) {
    const k = o.k || 24, rand = 20, B = o.breite * k + 2 * rand, H = o.hoehe * k + 2 * rand, P = (x, y) => [rand + x * k, rand + y * k], clip = 'ck-clip' + (++clipNr);
    let s = '<clipPath id="' + clip + '"><rect x="' + rand + '" y="' + rand + '" width="' + o.breite * k + '" height="' + o.hoehe * k + '"/></clipPath>';
    for (let x = 0; x <= o.breite; x++) s += linie(rand + x * k, rand, rand + x * k, rand + o.hoehe * k, 'ck-gitter');
    for (let y = 0; y <= o.hoehe; y++) s += linie(rand, rand + y * k, rand + o.breite * k, rand + y * k, 'ck-gitter');
    (o.linien || []).forEach(l => {
      // Gerade und Strahl laufen bis zum Rand des Gitters (abgeschnitten), eine Strecke endet an ihren Punkten
      const dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1], len = Math.sqrt(dx * dx + dy * dy), ex = dx / len * 30, ey = dy / len * 30;
      const a = l.art === 'gerade' ? [l.a[0] - ex, l.a[1] - ey] : l.a, b = l.art === 'strecke' ? l.b : [l.b[0] + ex, l.b[1] + ey];
      s += '<g clip-path="url(#' + clip + ')">' + linie(P(a[0], a[1])[0], P(a[0], a[1])[1], P(b[0], b[1])[0], P(b[0], b[1])[1], 'ck-linie') + '</g>';
      if (l.art !== 'gerade') s += '<circle class="ck-punkt" cx="' + P(l.a[0], l.a[1])[0] + '" cy="' + P(l.a[0], l.a[1])[1] + '" r="4.5"/>';
      if (l.art === 'strecke') s += '<circle class="ck-punkt" cx="' + P(l.b[0], l.b[1])[0] + '" cy="' + P(l.b[0], l.b[1])[1] + '" r="4.5"/>';
      if (l.name) { const m = P(l.a[0] + dx * 0.85, l.a[1] + dy * 0.85); s += text(m[0] + 10, m[1] - 8, l.name, 'ck-text marke', 'start'); }
    });
    (o.punkte || []).forEach(p => {
      s += '<circle class="ck-punkt" cx="' + P(p.x, p.y)[0] + '" cy="' + P(p.x, p.y)[1] + '" r="5"/>';
      if (p.name) s += text(P(p.x, p.y)[0] + 9, P(p.x, p.y)[1] - 8, p.name, 'ck-text marke', 'start');
    });
    if (o.legende) s += text(B - 6, H - 5, o.legende, 'ck-text klein', 'end');
    return svg(B, H, s, 'Linien');
  }

  /* Winkelmesser (Halbkreis, 0° rechts) mit einem Winkel: Schenkel auf 0° und auf grad (0–180) */
  function winkelmesser(grad) {
    const c = 160, cy = 168, R = 140, B = 2 * c, H = cy + 22, pkt = (g, l) => [c + l * Math.cos(g * Math.PI / 180), cy - l * Math.sin(g * Math.PI / 180)];
    let s = '<path class="ck-messer" d="M' + (c - R) + ' ' + cy + ' A' + R + ' ' + R + ' 0 0 1 ' + (c + R) + ' ' + cy + 'Z"/>';
    for (let g = 0; g <= 180; g += 5) {
      const lang = g % 10 === 0, a = pkt(g, R), b = pkt(g, R - (g % 30 === 0 ? 16 : lang ? 11 : 6));
      s += linie(a[0], a[1], b[0], b[1], 'ck-skala');
      if (g % 30 === 0) { const t = pkt(g, R - 28); s += text(t[0], t[1] + 4, g, 'ck-text mini'); }
    }
    const e = pkt(grad, R + 8), b0 = pkt(0, R + 8), bg = pkt(grad, 30);
    s += linie(c, cy, b0[0], b0[1], 'ck-linie') + linie(c, cy, e[0], e[1], 'ck-linie');
    s += '<path class="ck-bogen" d="M' + (c + 30) + ' ' + cy + ' A30 30 0 0 0 ' + r(bg[0]) + ' ' + r(bg[1]) + '"/>';
    s += '<circle class="ck-punkt" cx="' + c + '" cy="' + cy + '" r="4"/>';
    return svg(B, H, s, 'Winkelmesser');
  }

  /* Kreis mit Mittelpunkt M; o = { linie: 'radius'|'durchmesser', wert: '3 cm', teile: n (gleiche Kreisausschnitte) } */
  function kreisMass(o) {
    o = o || {};
    const c = 100, R = 80;
    let s = '<circle class="ck-kreislinie" cx="' + c + '" cy="' + c + '" r="' + R + '"/>';
    for (let i = 0; i < (o.teile || 0); i++) { const w = -Math.PI / 2 + i * 2 * Math.PI / o.teile; s += linie(c, c, c + R * Math.cos(w), c + R * Math.sin(w), 'ck-gitter hell'); }
    if (o.teile) s += '<path class="ck-bogen" d="M' + c + ' ' + (c - 22) + ' A22 22 0 0 1 ' + r(c + 22 * Math.sin(2 * Math.PI / o.teile)) + ' ' + r(c - 22 * Math.cos(2 * Math.PI / o.teile)) + '"/>' +
      text(c + 38 * Math.sin(Math.PI / o.teile), c - 38 * Math.cos(Math.PI / o.teile) + 5, '?', 'ck-text marke');
    if (o.linie === 'radius') s += linie(c, c, c + R, c, 'ck-linie');
    if (o.linie === 'durchmesser') s += linie(c - R, c, c + R, c, 'ck-linie');
    if (o.wert) s += text(o.linie === 'radius' ? c + R / 2 : c, c - 16, o.wert, 'ck-text marke');
    s += '<circle class="ck-punkt" cx="' + c + '" cy="' + c + '" r="4"/>' + text(c - 4, c + 20, 'M', 'ck-text klein', 'end');
    return svg(2 * c, 2 * c, s, 'Kreis');
  }

  window.ZZ = window.ZZ || {};
  ZZ.plot = { linien, winkelmesser, kreisMass, koordinaten, winkel, nebenwinkel, kaestchen, saeulen, zahlenstrahl, bruch, stellentafel, graph, hundert, quader, netz, kreis, fmt, komma };
})();
