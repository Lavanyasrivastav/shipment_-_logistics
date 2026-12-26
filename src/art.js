// Line icons (96x64, drawn in the current text colour) and the flexi tank drawing.
const I = {
  'sea-freight': '<path d="M10 46h76l-7 11H17zM14 46V34h12v12M26 46V26h14v20M40 46V8h16v38M56 46V34h20l10 12M40 18h16M48 8V3M20 34v12M33 26v20"/><path d="M4 61c4 0 4-3 8-3s4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3 4 3 8 3 4-3 8-3 4 3 8 3"/>',
  'air-freight': '<path d="M12 34l8 1 9-6-20-15 7-2 27 9 17-11c5-3 13-4 16-1 2 3-3 8-8 11L51 30l-7 26-6 3-1-22-10 6-3 9-5 2-1-12z"/><path d="M62 52h26M70 60h18"/>',
  'customs-clearance': '<path d="M6 60h38V34H6zM19 34v10h12V34M52 60h38V28H52zM64 28v11h14V28M22 34V6h32v22M32 6v10h12V6M12 53h9M58 53h11M46 23h4"/>',
  warehousing: '<path d="M4 61h88M14 61V24L48 5l34 19v37M26 61V36h44v25M26 44h44M26 52h44M26 24h6M40 24h6M54 24h6M66 24h4"/>',
  'project-cargo': '<path d="M4 61h88M24 61V8M34 61V8M24 8h10M24 61l10-12-10-12 10-12-10-12 10-5M34 12h52v8H34M8 20h16M8 12h16M8 12v14h10v-6M72 20v12M62 40l10-8 10 8M56 40h32v14H56zM66 40v14M78 40v14"/>',
  'freight-forwarding': '<path d="M22 58S8 44 8 34a14 14 0 0 1 28 0c0 10-14 24-14 24zM72 34S60 22 60 14a12 12 0 0 1 24 0c0 8-12 20-12 20zM22 58h52a8 8 0 0 0 0-16H54a7 7 0 0 1 0-14h4"/><circle cx="22" cy="34" r="5"/><circle cx="72" cy="14" r="4"/>',
  'hazardous-cargo': '<path d="M8 8v50h80V8M8 58l14-14M88 58L74 44M8 8h80M4 61h88"/><rect x="14" y="14" width="68" height="36" rx="17"/><path d="M48 21l11 11-11 11-11-11zM48 27v6M48 36.5v.5M40 14V9h16v5"/>',
  'value-added-services': '<path d="M6 48V14h50v34M56 24h16l14 14v10h-6M56 48h8M22 48h26M6 48h2M62 30h8l8 8H62zM16 31l8 8 16-16"/><circle cx="15" cy="50" r="7"/><circle cx="72" cy="50" r="7"/>',
};
export const icon = k => `<svg class="ico" viewBox="0 0 96 64" aria-hidden="true">${I[k]}</svg>`;

const S = {
  phone: '<path d="M6 3h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/>',
  mail: '<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.700M12 16.5v.2"/>',
  chat: '<path d="M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 13h6"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M5 21v-3a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v3z"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  tag: '<path d="M4 4h16v16H4zM8 9h8M8 13h8M8 17h4"/>',
  pin: '<path d="M12 21S5 14 5 9a7 7 0 0 1 14 0c0 5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  calc: '<path d="M5 3h14v18H5zM8 6h8v4H8zM8.5 14h.1M12 14h.1M15.5 14h.1M8.5 17.5h.1M12 17.5h.1M15.5 17.5h.1"/>',
  office: '<path d="M4 21V3h10v18M14 9h6v12M2 21h20M7 7h4M7 11h4M7 15h4M17 13h.1M17 17h.1"/>',
};
export const small = k => `<svg class="sm" viewBox="0 0 24 24" aria-hidden="true">${S[k]}</svg>`;

const C = { navy: '#00243d', blue: '#42b0d5', deep: '#0073ab', pale: '#eaf5fa' };
export const flexi = `<svg viewBox="0 0 760 330" role="img" aria-label="Cutaway drawing of a flexi tank inside a 20-foot container">
<path d="M40 60h560v210H40z" fill="${C.pale}"/><path d="M40 60h560v210H40zM50 70v190h540V70z" fill="${C.navy}" fill-rule="evenodd"/>
<path d="M66 252c-8-60-2-114 40-124 60-14 380-14 440 0 38 10 38 64 32 124z" fill="${C.blue}"/>
<path d="M66 252c-3-22-4-44-2-62h514c2 18 2 40 0 62z" fill="${C.deep}" opacity=".3"/>
<path d="M110 142c60-10 340-12 424-2" stroke="#fff" stroke-width="4" opacity=".6" fill="none" stroke-linecap="round"/>
<path d="M576 226h34v18h-34zM606 219h12v32h-12zM588 206h6v20h-6zM578 202h26v6h-26z" fill="${C.navy}"/>
<g stroke="${C.navy}" stroke-width="1.5" fill="none"><path d="M618 235h26v-40M40 300h560M40 292v16M600 292v16M400 134V34h244"/></g>
<g class="co"><text x="320" y="325" text-anchor="middle">20 ft × 8 ft container</text><text x="650" y="172">3 in valve</text><text x="650" y="191" class="s">2 or 2½ in with</text><text x="650" y="208" class="s">a reducer</text><text x="650" y="32">4-ply bag</text><text x="650" y="51" class="s">virgin PE</text><text x="320" y="222" text-anchor="middle" class="big">15 to 24 KL</text></g></svg>`;
