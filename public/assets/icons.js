// 24px line icons shared by the staff area and the demo.
window.ICON = (() => {
  const P = {
    overview: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', website: 'M3 5h18v14H3zM3 9h18M6 7h.1M8.5 7h.1', seo: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21', ads: 'M4 10v4h3l8 5V5l-8 5zM18 9a4 4 0 0 1 0 6',
    linkedin: 'M4 4h16v16H4zM8 11v5M8 8v.1M12 16v-5M12 13a2 2 0 0 1 4 0v3', agents: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19a6 6 0 0 1 12 0M16 5.5a3 3 0 0 1 0 5M17.5 14a6 6 0 0 1 3.5 5', reactivation: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',
    enquiry: 'M4 13l3-8h10l3 8v6H4zM4 13h5l1 2h4l1-2h5', crm: 'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z', ai: 'M3 4h18v13H9l-5 4v-4H3zM12 7l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z', quotes: 'M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h6', followup: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
    booking: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M9 15l2 2 4-4', portal: 'M3 16h18l-2 4H5zM6 16v-5h12v5M9 11V6h6v5M12 6V3', docs: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', warehouse: 'M3 20V9l9-5 9 5v11M7 20v-8h10v8M7 16h10',
    books: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14', collections: 'M3 6h18v12H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 9v.1M18 15v.1', dashboard: 'M4 20V4M4 20h16M8 17v-5M12 17V8M16 17v-7',
    arrow: 'M4 12h16M14 6l6 6-6 6', out: 'M14 4h6v16h-6M4 12h11M11 8l4 4-4 4', phone: 'M8 2h8v20H8zM11 19h2', check: 'M5 12l5 5 9-10', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', plus: 'M12 5v14M5 12h14', download: 'M12 4v11M7 11l5 5 5-5M4 20h16', calc: 'M5 3h14v18H5zM8 6h8v4H8zM8.5 14h.1M12 14h.1M15.5 14h.1M8.5 17.5h.1M12 17.5h.1M15.5 17.5h.1',
  };
  return n => `<svg class="sm" viewBox="0 0 24 24" aria-hidden="true"><path d="${(P[n] || P.overview)}"/></svg>`;
})();
