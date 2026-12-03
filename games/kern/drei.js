/* =====================================================================
   DENKKICK GAMES – kleine 3D-Grundlage (WebGL 1, ohne fremde Bibliothek)
   Für alle 3D-Spiele: Quader, Zylinder, Kugel mit Licht im Labor-Look, Kamera zum Drehen und Zoomen.
     const d = DK.drei.erstelle(canvas)   → null, wenn das Gerät kein WebGL kann (Spiel zeigt dann einen Hinweis)
     d.zeichne(z => { z.quader(matrix, farbe); z.zylinder(...); z.kugel(...); })   Szene festlegen, zeichnet bei Bedarf neu
     d.anfordern()                         neu zeichnen (z. B. in einer Animation)
     d.entsorge()                          beim Verlassen des Spiels aufrufen
     d.kamera = { dreh, neig, abstand, ziel }  Kamerabahn um das Ziel; DK.drei.steuerung(...) koppelt Maus/Finger
   Matrizen (4×4, spaltenweise wie WebGL): DK.drei.M
   Farben: [r, g, b] 0…1 oder '#rrggbb'. leucht 0…1 lässt ein Teil selbst leuchten (LEDs).
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK = window.DK || {};

  /* ---------- Matrizen ---------- */
  const M = {
    einheit: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mal(a, b) {
      const o = new Array(16);
      for (let s = 0; s < 4; s++) for (let z = 0; z < 4; z++) {
        o[s * 4 + z] = a[z] * b[s * 4] + a[4 + z] * b[s * 4 + 1] + a[8 + z] * b[s * 4 + 2] + a[12 + z] * b[s * 4 + 3];
      }
      return o;
    },
    /* Kette: M.kette(A, B, C) = A · B · C (zuerst wirkt C) */
    kette(...m) { return m.reduce((a, b) => M.mal(a, b)); },
    verschiebe: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    skaliere: (x, y, z) => [x, 0, 0, 0, 0, y === undefined ? x : y, 0, 0, 0, 0, z === undefined ? x : z, 0, 0, 0, 0, 1],
    dreheX: w => { const c = Math.cos(w), s = Math.sin(w); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    dreheY: w => { const c = Math.cos(w), s = Math.sin(w); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    dreheZ: w => { const c = Math.cos(w), s = Math.sin(w); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    perspektive(fov, seiten, nah, fern) {
      const f = 1 / Math.tan(fov / 2), nf = 1 / (nah - fern);
      return [f / seiten, 0, 0, 0, 0, f, 0, 0, 0, 0, (fern + nah) * nf, -1, 0, 0, 2 * fern * nah * nf, 0];
    },
    blick(e, c, u) {
      const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
      const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(kreuz(u, z)), y = kreuz(z, x);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punkt(x, e), -punkt(y, e), -punkt(z, e), 1];
    },
    /* Normalen-Matrix (3×3, invers-transponiert ohne Teilung – im Shader wird normiert) */
    normalen(m) {
      const r0 = [m[0], m[4], m[8]], r1 = [m[1], m[5], m[9]], r2 = [m[2], m[6], m[10]];
      const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const c0 = kreuz(r1, r2), c1 = kreuz(r2, r0), c2 = kreuz(r0, r1);
      return [c0[0], c1[0], c2[0], c0[1], c1[1], c2[1], c0[2], c1[2], c2[2]];
    }
  };

  /* ---------- Formen (Einheitsgröße, Mitte im Ursprung) ---------- */
  function quaderDaten() {
    const p = [], i = [];
    const seiten = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
    seiten.forEach(n => {
      const u = n[1] ? [1, 0, 0] : [0, 1, 0], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], b = p.length / 6;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c]) => p.push(
        (n[0] + a * u[0] + c * v[0]) / 2, (n[1] + a * u[1] + c * v[1]) / 2, (n[2] + a * u[2] + c * v[2]) / 2, n[0], n[1], n[2]));
      i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    return { p, i };
  }
  function zylinderDaten(teile) {
    const p = [], i = [];
    for (let k = 0; k <= teile; k++) {   // Mantel
      const w = k / teile * Math.PI * 2, x = Math.sin(w), z = Math.cos(w);
      p.push(x / 2, -.5, z / 2, x, 0, z, x / 2, .5, z / 2, x, 0, z);
      if (k < teile) i.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3);
    }
    [.5, -.5].forEach(y => {   // Deckel
      const mitte = p.length / 6;
      p.push(0, y, 0, 0, Math.sign(y), 0);
      for (let k = 0; k <= teile; k++) { const w = k / teile * Math.PI * 2; p.push(Math.sin(w) / 2, y, Math.cos(w) / 2, 0, Math.sign(y), 0); }
      for (let k = 0; k < teile; k++) i.push(mitte, mitte + 1 + (y > 0 ? k : k + 1), mitte + 1 + (y > 0 ? k + 1 : k));
    });
    return { p, i };
  }
  function kugelDaten(ringe, teile) {
    const p = [], i = [];
    for (let r = 0; r <= ringe; r++) {
      const t = r / ringe * Math.PI, y = Math.cos(t), s = Math.sin(t);
      for (let k = 0; k <= teile; k++) {
        const w = k / teile * Math.PI * 2, x = s * Math.sin(w), z = s * Math.cos(w);
        p.push(x / 2, y / 2, z / 2, x, y, z);
        if (r < ringe && k < teile) { const a = r * (teile + 1) + k, b = a + teile + 1; i.push(a, b, a + 1, a + 1, b, b + 1); }
      }
    }
    return { p, i };
  }

  const VS = 'attribute vec3 aPos; attribute vec3 aNorm; uniform mat4 uMVP; uniform mat4 uModel; uniform mat3 uNorm;' +
    'varying vec3 vN; varying vec3 vW; void main(){ vN = uNorm * aNorm; vW = (uModel * vec4(aPos, 1.0)).xyz; gl_Position = uMVP * vec4(aPos, 1.0); }';
  const FS = 'precision mediump float; uniform vec3 uFarbe; uniform float uLeucht; uniform vec3 uAuge; varying vec3 vN; varying vec3 vW;' +
    'void main(){ vec3 n = normalize(vN); vec3 l = normalize(vec3(0.45, 1.0, -0.35)); vec3 v = normalize(uAuge - vW);' +
    'float d = max(dot(n, l), 0.0); float glanz = pow(max(dot(n, normalize(l + v)), 0.0), 40.0) * 0.35;' +
    'float rand = pow(1.0 - max(dot(n, v), 0.0), 2.5);' +
    'vec3 c = uFarbe * (0.36 + 0.72 * d) + glanz + rand * vec3(0.12, 0.45, 0.6) * 0.7;' +
    'gl_FragColor = vec4(mix(c, uFarbe * 1.25 + 0.1, uLeucht), 1.0); }';

  const farbe = f => typeof f === 'string' ? [1, 3, 5].map(i => parseInt(f.substr(i, 2), 16) / 255) : f;

  function erstelle(canvas) {
    let gl = null;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
    if (!gl) return null;
    const shader = (art, text) => { const s = gl.createShader(art); gl.shaderSource(s, text); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const ort = n => gl.getUniformLocation(prog, n);
    const U = { mvp: ort('uMVP'), model: ort('uModel'), norm: ort('uNorm'), farbe: ort('uFarbe'), leucht: ort('uLeucht'), auge: ort('uAuge') };
    const aPos = gl.getAttribLocation(prog, 'aPos'), aNorm = gl.getAttribLocation(prog, 'aNorm');
    gl.enableVertexAttribArray(aPos); gl.enableVertexAttribArray(aNorm);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);

    function form(d) {
      const vb = gl.createBuffer(), ib = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.p), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(d.i), gl.STATIC_DRAW);
      return { vb, ib, n: d.i.length };
    }
    const FORMEN = { quader: form(quaderDaten()), zylinder: form(zylinderDaten(28)), kugel: form(kugelDaten(10, 16)) };

    const ich = { kamera: { dreh: 0, neig: .6, abstand: 10, ziel: [0, 0, 0] }, M };
    let szene = null, angefordert = 0, vp = null, auge = [0, 0, 0], aktiv = null;

    function male(f, m, fa, leucht) {
      if (aktiv !== f) {
        gl.bindBuffer(gl.ARRAY_BUFFER, f.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f.ib);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 24, 12);
        aktiv = f;
      }
      gl.uniformMatrix4fv(U.mvp, false, M.mal(vp, m));
      gl.uniformMatrix4fv(U.model, false, m);
      gl.uniformMatrix3fv(U.norm, false, M.normalen(m));
      gl.uniform3fv(U.farbe, farbe(fa));
      gl.uniform1f(U.leucht, leucht || 0);
      gl.drawElements(gl.TRIANGLES, f.n, gl.UNSIGNED_SHORT, 0);
    }
    const pinsel = {
      quader: (m, f, l) => male(FORMEN.quader, m, f, l),
      zylinder: (m, f, l) => male(FORMEN.zylinder, m, f, l),
      kugel: (m, f, l) => male(FORMEN.kugel, m, f, l)
    };

    function bild() {
      angefordert = 0;
      if (!szene) return;
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      const b = Math.max(1, Math.round(canvas.clientWidth * pr)), h = Math.max(1, Math.round(canvas.clientHeight * pr));
      if (canvas.width !== b || canvas.height !== h) { canvas.width = b; canvas.height = h; }
      gl.viewport(0, 0, b, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const k = ich.kamera, z = k.ziel;
      auge = [z[0] + k.abstand * Math.sin(k.dreh) * Math.cos(k.neig), z[1] + k.abstand * Math.sin(k.neig), z[2] + k.abstand * Math.cos(k.dreh) * Math.cos(k.neig)];
      vp = M.mal(M.perspektive(.7, b / h, .1, 100), M.blick(auge, z, [0, 1, 0]));
      gl.uniform3fv(U.auge, auge);
      aktiv = null;
      szene(pinsel);
    }
    ich.anfordern = () => { if (!angefordert) angefordert = requestAnimationFrame(bild); };
    ich.sofort = () => { cancelAnimationFrame(angefordert); bild(); };
    ich.zeichne = fn => { szene = fn; ich.anfordern(); };
    /* Aufräumen beim Verlassen: Grafikspeicher sofort freigeben (Browser erlauben nur wenige WebGL-Kontexte) */
    ich.entsorge = () => {
      cancelAnimationFrame(angefordert); szene = null;
      const weg = gl.getExtension('WEBGL_lose_context');
      if (weg) weg.loseContext();
    };
    return ich;
  }

  /* Kamera mit Maus oder Finger drehen (ziehen), zoomen (Mausrad, zwei Finger).
     kameras: Liste von Objekten mit .kamera (z. B. Werkbank und Bauplan bewegen sich gemeinsam) */
  function steuerung(el, kameras, geaendert, grenzen) {
    const g = Object.assign({ neigMin: .15, neigMax: 1.35, nah: 7, fern: 22 }, grenzen);
    const finger = new Map();
    let abstandVorher = 0;
    const alle = f => kameras.forEach(k => { if (k) f(k.kamera); });
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => { finger.set(e.pointerId, [e.clientX, e.clientY]); if (el.setPointerCapture) el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      const alt = finger.get(e.pointerId); if (!alt) return;
      finger.set(e.pointerId, [e.clientX, e.clientY]);
      if (finger.size === 1) {
        const dx = e.clientX - alt[0], dy = e.clientY - alt[1];
        alle(k => { k.dreh -= dx * .01; k.neig = Math.max(g.neigMin, Math.min(g.neigMax, k.neig + dy * .008)); });
      } else if (finger.size === 2) {
        const [a, b] = Array.from(finger.values()), d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (abstandVorher) alle(k => { k.abstand = Math.max(g.nah, Math.min(g.fern, k.abstand * abstandVorher / d)); });
        abstandVorher = d;
      }
      geaendert();
    });
    const los = e => { finger.delete(e.pointerId); abstandVorher = 0; };
    el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
    el.addEventListener('wheel', e => { e.preventDefault(); alle(k => { k.abstand = Math.max(g.nah, Math.min(g.fern, k.abstand * (e.deltaY > 0 ? 1.08 : .93))); }); geaendert(); }, { passive: false });
  }

  DK.drei = { M, erstelle, steuerung, farbe };
})();
