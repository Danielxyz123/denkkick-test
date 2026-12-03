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
     o = { max: 10, punkte: [{ x, y, name }], vieleck: [[x,y],…], strecken: [[[x,y],[x,y]],…] } */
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
      const v = von + i * schritt, gross = o.beschrift && Math.round((v - von) / o.beschrift) * o.beschrift === v - von;
      s += linie(px(v), y - (gross ? 10 : 6), px(v), y + (gross ? 10 : 6), 'ck-achse');
      if (gross) s += text(px(v), y + 28, fmt(v), 'ck-text klein');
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

  window.ZZ = window.ZZ || {};
  ZZ.plot = { koordinaten, winkel, nebenwinkel, kaestchen, saeulen, zahlenstrahl, bruch, stellentafel, fmt };
})();
