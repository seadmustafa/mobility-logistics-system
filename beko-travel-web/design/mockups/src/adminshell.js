/* Staff panel sidebar for the admin mockups. Mock "now": Tuesday 8 December 2026, 11:20 Albanian time. */
(function () {
  const B = (window.BEKO = window.BEKO || {});
  B.NOW = new Date("2026-12-08T10:20:00Z");
  const I = {
    dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
    dep: '<path d="M4 16V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10M4 16h16M4 16v3h3v-3M17 16v3h3v-3M7 12h.01M17 12h.01M4 9h16"/>',
    res: '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM12 5v12"/>',
    chk: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z"/>',
    mgmt: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    rep: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  };
  B.navDict = {
    en: { dash: "Dashboard", dep: "Departures", res: "Reservations", chk: "Check-in", mgmt: "Management", rep: "Reports", office: "Shkodër office" },
    sq: { dash: "Paneli", dep: "Nisjet", res: "Rezervimet", chk: "Check-in", mgmt: "Menaxhimi", rep: "Raportet", office: "Zyra e Shkodrës" },
    it: { dash: "Pannello", dep: "Partenze", res: "Prenotazioni", chk: "Check-in", mgmt: "Gestione", rep: "Report", office: "Ufficio di Scutari" },
    fr: { dash: "Tableau de bord", dep: "Départs", res: "Réservations", chk: "Embarquement", mgmt: "Gestion", rep: "Rapports", office: "Bureau de Shkodër" },
  };
  B.sidebar = (active, badge) => {
    const d = B.navDict[B.state.lang] || B.navDict.en;
    const link = (k, href) => `<a class="nav ${k === active ? "on" : ""}" href="${href}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg><span class="l">${d[k]}</span>${k === "res" && badge ? `<span class="badge">${badge}</span>` : ""}</a>`;
    return `<a class="logo" href="admin-dashboard.html"><svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#1d2b42"/><path d="M25 22 C20 22 19 10 13 10 C9 10 8 14 6 14" fill="none" stroke="#f2b33d" stroke-width="3" stroke-linecap="round"/><circle cx="25" cy="22" r="3" fill="#e0393f"/><circle cx="6" cy="14" r="2.5" fill="#fff"/></svg><span>Beko Travel<small>Staff</small></span></a>
      ${link("dash", "admin-dashboard.html")}${link("dep", "#")}${link("res", "admin-reservation.html")}${link("chk", "#")}${link("mgmt", "#")}${link("rep", "#")}
      <div class="me"><span class="avatar">MM</span><span><b>Marco Manager</b>${d.office}</span></div>`;
  };
})();
