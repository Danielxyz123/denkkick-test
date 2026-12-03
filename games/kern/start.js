/* =====================================================================
   DENKKICK GAMES – Start: Profile aktualisieren, Elternportal-Link, erster Bildschirm
   ===================================================================== */
(function () {
  'use strict';
  const G = ZZ.spiel, Z = G.zustand;
  Z.D.profile.forEach(G.migriere);
  const portal = document.getElementById('el-konto-portal');
  if (portal) { portal.href = G.portalAdresse(); portal.target = '_blank'; portal.rel = 'noopener'; }
  // Zuletzt aktives Kind dieses Geräts, sonst das einzige, sonst Auswahl
  Z.P = Z.D.profile.filter(p => p.id === Z.D.aktiv)[0] || (Z.D.profile.length === 1 ? Z.D.profile[0] : null);
  if (Z.P) G.karte(); else G.profilWahl();
})();
