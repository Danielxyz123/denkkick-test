/* =====================================================================
   ROBOTERARM 3D – 3D-Modelle (Roboter, Arbeitstisch, Bauteile) für DK.drei
   Reine Zeichenfunktionen ohne Spielablauf: bekommen einen Pinsel (z) und eine Lage, zeichnen.
   Maße in Metern „Spielwelt“: Tischplatte bei y = 0, Roboter im Ursprung, Plätze in +z-Richtung.
   Lage eines Platzes: Winkel θ (Drehplatz) und Radius ρ (Ring) → x = ρ·sin θ, z = ρ·cos θ.
   ===================================================================== */
(function () {
  'use strict';
  const DK = window.DK, M = DK.drei.M;
  const PH = .6;                                  // Höhe eines Bauteils (Stapelmaß)
  const SCHULTER = 1.3, L1 = 2.6, L2 = 2.4;       // Schulterhöhe, Oberarm, Unterarm
  const HALTEN = .9;                              // Handgelenk über der Unterkante eines gehaltenen Teils
  const OFFEN = .56, HAELT = .4, ZU = .06;         // Greiferspalt (halbe Öffnung)
  const VIERTEL = Math.PI / 2;

  const TEILE = {
    a: { name: 'Zahnrad', farbe: '#ffd23f' }, b: { name: 'Akku', farbe: '#3dffa2' }, c: { name: 'Chip', farbe: '#ff4fd8' },
    d: { name: 'Motor', farbe: '#36e2ff' }, x: { name: 'Kamera', farbe: '#ff9f1c' }, y: { name: 'Laser', farbe: '#b48cff' }
  };

  /* Lage der Plätze */
  const schrittweite = n => n > 1 ? Math.min(Math.PI / 4, 160 / (n - 1) * Math.PI / 180) : 0;
  const winkel = (a, w) => (w - (a.n - 1) / 2) * schrittweite(a.n);
  const radius = (a, r) => a.rg === 1 ? 3.4 : [2.6, 4.2][r];
  const lage = (a, i) => { const th = winkel(a, i % a.n), rh = radius(a, Math.floor(i / a.n)); return { th, rh, x: rh * Math.sin(th), z: rh * Math.cos(th) }; };
  /* Blickrichtung eines Teils mit Richtung o (0 weg vom Roboter, 1 rechts, 2 zum Roboter, 3 links) */
  const gier = (th, o) => th - o * VIERTEL;

  /* ---------- Bauteil: T = Lage der Unterseite (Mitte), +z = Blickrichtung ---------- */
  const DUNKEL = '#0b1022';
  function teil(z, T, t) {
    const f = TEILE[t[0]].farbe, k = (...m) => M.kette(T, ...m);
    switch (t[0]) {
      case 'a':   // Zahnrad
        z.zylinder(k(M.verschiebe(0, .28, 0), M.skaliere(.62, .52, .62)), f);
        for (let i = 0; i < 8; i++) z.quader(k(M.dreheY(i * Math.PI / 4), M.verschiebe(0, .28, .33), M.skaliere(.16, .52, .14)), f);
        z.zylinder(k(M.verschiebe(0, .56, 0), M.skaliere(.2, .06, .2)), DUNKEL);
        break;
      case 'b':   // Akku
        z.quader(k(M.verschiebe(0, .27, 0), M.skaliere(.52, .54, .74)), f);
        z.quader(k(M.verschiebe(0, .27, 0), M.skaliere(.54, .12, .76)), DUNKEL);
        z.zylinder(k(M.verschiebe(0, .58, .2), M.skaliere(.14, .08, .14)), '#c9d4ff');
        break;
      case 'c':   // Chip auf Träger
        z.quader(k(M.verschiebe(0, .2, 0), M.skaliere(.74, .4, .74)), f);
        z.quader(k(M.verschiebe(0, .47, 0), M.skaliere(.46, .14, .46)), DUNKEL);
        z.quader(k(M.verschiebe(0, .55, 0), M.skaliere(.14, .03, .14)), '#3dffa2', .8);
        break;
      case 'd':   // Motor
        z.zylinder(k(M.verschiebe(0, .25, 0), M.skaliere(.64, .5, .64)), f);
        z.zylinder(k(M.verschiebe(0, .25, 0), M.skaliere(.66, .08, .66)), DUNKEL);
        z.zylinder(k(M.verschiebe(0, .56, 0), M.skaliere(.12, .14, .12)), '#c9d4ff');
        break;
      case 'x':   // Kamera: Objektiv zeigt in Blickrichtung
        z.quader(k(M.verschiebe(0, .27, -.05), M.skaliere(.62, .52, .58)), f);
        z.zylinder(k(M.verschiebe(0, .3, .32), M.dreheX(VIERTEL), M.skaliere(.34, .2, .34)), DUNKEL);
        z.zylinder(k(M.verschiebe(0, .3, .43), M.dreheX(VIERTEL), M.skaliere(.22, .04, .22)), '#36e2ff', .7);
        z.kugel(k(M.verschiebe(.2, .5, .25), M.skaliere(.08)), '#ff5470', 1);
        break;
      default:    // Laser: Lauf zeigt in Blickrichtung
        z.quader(k(M.verschiebe(0, .24, -.06), M.skaliere(.5, .48, .62)), f);
        z.zylinder(k(M.verschiebe(0, .3, .36), M.dreheX(VIERTEL), M.skaliere(.14, .36, .14)), '#c9d4ff');
        z.kugel(k(M.verschiebe(0, .3, .56), M.skaliere(.13)), '#ff5470', 1);
    }
  }

  /* ---------- Tisch mit Plätzen und Türmen. farben[i]: Plattenfarbe (optional) ---------- */
  function tisch(z, a, s, farben) {
    z.zylinder(M.kette(M.verschiebe(0, -.14, 0), M.skaliere(10.2, .26, 10.2)), '#141c40');
    z.zylinder(M.kette(M.verschiebe(0, -.24, 0), M.skaliere(10.36, .06, 10.36)), '#36e2ff', .35);
    s.forEach((turm, i) => {
      const p = lage(a, i), pf = farben && farben[i] || ['#2b3563', 0];
      z.zylinder(M.kette(M.verschiebe(p.x, .02, p.z), M.skaliere(1.04, .05, 1.04)), pf[0], pf[1]);
      turm.forEach((t, j) => teil(z, M.kette(M.verschiebe(p.x, .05 + j * PH, p.z), M.dreheY(gier(p.th, Number(t[1])))), t));
    });
  }

  /* ---------- Roboter. pose = { phi, rho, y, roll, spalt, led, teil } ---------- */
  /* Gelenke in der Armebene (r = Abstand von der Drehachse, y = Höhe); Ellbogen oben */
  function gelenke(rho, y) {
    const dy = y - SCHULTER, d = Math.max(Math.abs(L1 - L2) + .01, Math.min(Math.hypot(rho, dy), L1 + L2 - .01));
    const w = Math.atan2(dy, rho) + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
    const E = { r: L1 * Math.cos(w), y: SCHULTER + L1 * Math.sin(w) };
    const u = Math.atan2(y - E.y, rho - E.r);
    return { E, W: { r: E.r + L2 * Math.cos(u), y: E.y + L2 * Math.sin(u) } };
  }
  function glied(z, B, p, q, dicke, farbe) {
    const dr = q.r - p.r, dy = q.y - p.y, laenge = Math.hypot(dr, dy);
    z.quader(M.kette(B, M.verschiebe(0, (p.y + q.y) / 2, (p.r + q.r) / 2), M.dreheX(-Math.atan2(dy, dr)), M.skaliere(dicke, dicke, laenge)), farbe);
  }
  /* Sockel allein (Bauplan: zeigt, wo der Roboter steht) */
  const sockel = z => z.zylinder(M.kette(M.verschiebe(0, .16, 0), M.skaliere(1.6, .32, 1.6)), '#1d2a55');
  function roboter(z, pose) {
    const B = M.dreheY(pose.phi), g = gelenke(pose.rho, pose.y), S = { r: 0, y: SCHULTER };
    sockel(z);
    z.zylinder(M.kette(B, M.verschiebe(0, .72, 0), M.skaliere(.96, .84, .96)), '#24346e');
    z.zylinder(M.kette(B, M.verschiebe(0, .5, 0), M.skaliere(.98, .08, .98)), '#ffd23f');
    z.kugel(M.kette(B, M.verschiebe(0, 1.02, -.42), M.skaliere(.16)), pose.led || '#3dffa2', 1);
    glied(z, B, S, g.E, .34, '#2b6fff');
    glied(z, B, g.E, g.W, .28, '#2fc6ff');
    z.kugel(M.kette(B, M.verschiebe(0, SCHULTER, 0), M.skaliere(.56)), '#1d2a55');
    z.kugel(M.kette(B, M.verschiebe(0, g.E.y, g.E.r), M.skaliere(.42)), '#1d2a55');
    /* Greifer hängt immer senkrecht unter dem Handgelenk und dreht um die Hochachse (roll) */
    const G = M.kette(M.verschiebe(pose.rho * Math.sin(pose.phi), pose.y, pose.rho * Math.cos(pose.phi)), M.dreheY(gier(pose.phi, pose.roll)));
    z.kugel(M.kette(G, M.skaliere(.3)), '#1d2a55');
    z.zylinder(M.kette(G, M.verschiebe(0, -.16, 0), M.skaliere(.16, .24, .16)), '#c9d4ff');
    z.quader(M.kette(G, M.verschiebe(0, -.3, 0), M.skaliere(1.24, .12, .28)), '#93a0c8');
    z.quader(M.kette(G, M.verschiebe(0, -.24, .16), M.skaliere(.12, .06, .06)), '#ffd23f', .6);   // Markierung „vorn“
    [-1, 1].forEach(sg => z.quader(M.kette(G, M.verschiebe(sg * (pose.spalt + .04), -.62, 0), M.skaliere(.08, .56, .26)), '#c9d4ff'));
    if (pose.teil) teil(z, M.kette(G, M.verschiebe(0, -HALTEN, 0)), pose.teil[0] + '0');
  }

  DK.roboterarmModelle = { PH, HALTEN, OFFEN, HAELT, ZU, TEILE, winkel, radius, lage, gier, teil, tisch, sockel, roboter, gelenke };
})();
