/* =====================================================================
   CODEKNACKER – Start: Profile aktualisieren, Elternportal-Link, erster Bildschirm
   ===================================================================== */
(function () {
  'use strict';
  const G = ZZ.spiel, Z = G.zustand;
  Z.D.profile.forEach(G.migriere);
  const portal = document.getElementById('el-konto-portal');
  if (portal) { portal.href = G.portalAdresse(); portal.target = '_blank'; portal.rel = 'noopener'; }
  // Zuletzt aktiver Agent dieses Geräts, sonst der einzige, sonst Auswahl
  const agenten = Z.D.profile.filter(G.istAgent);
  Z.P = agenten.filter(p => p.id === Z.D.aktiv)[0] || (agenten.length === 1 ? agenten[0] : null);
  if (Z.P) G.karte(); else G.profilWahl();
})();
