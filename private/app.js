(() => {
  const D = window.SAMPLE, $ = s => document.querySelector(s);
  // html`` escapes every value unless it is already html`` output
  class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
  const esc = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(esc).join('') : v == null || v === false ? '' : String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const html = (s, ...v) => new Safe(s.reduce((a, x, i) => a + esc(v[i - 1]) + x));
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN'), pct = n => Number.isFinite(n) ? (n * 100).toFixed(2) + '%' : 'None yet';
  const date = n => new Date(Date.now() + n * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const svc = { 'freight-forwarding': 'Freight forwarding', 'sea-freight': 'Sea freight', 'air-freight': 'Air freight', 'hazardous-cargo': 'Hazardous and tanks', 'project-cargo': 'Project cargo', 'customs-clearance': 'Customs clearance', warehousing: 'Warehousing', 'value-added-services': 'Value added services' };

  // ---- Data
  // W: enquiries and shipments from the database. S: pipeline progress, saved on the server and keyed by enquiry reference, so
  // customer details are stored once. UI: this browser only. DL: the deals every screen reads, put together by build().
  let W = { enquiries: [], shipments: [], statuses: [] }, S, DL = [], ver = 0, demo = false, busy = false, dirty = false, wrote = false;
  const UI = { q: '', status: '', scope: 'all', ship: null, work: null, focus: null };
  const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem('jaguar-' + k); if (v === null) localStorage.removeItem('jaguar-' + k); else localStorage.setItem('jaguar-' + k, v); } catch { /* storage is blocked: forget it on reload */ } return null; };
  const fresh = () => ({ samples: demo, wf: {}, extra: [], posts: {}, agents: [], sent: [], bills: [], react: {} });
  const DAY = 864e5, inDays = n => new Date(Date.now() + n * DAY).toISOString(), away = iso => Math.round((new Date(iso) - Date.now()) / DAY), today = () => new Date().toLocaleDateString('en-CA');
  const deal = id => DL.find(d => d.id === id), F = () => deal(UI.focus), ship = id => W.shipments.find(s => s.ref === id);
  const AD = { 'google-ads': 'Google Ads', linkedin: 'LinkedIn' };
  const fromEnquiry = e => ({ id: e.ref, eid: e.id, kind: e.type, customer: e.company || e.name, company: e.company, contact: e.name, email: e.email, phone: e.phone, message: e.message, status: e.status, note: e.note, at: e.created_at,
    ...e.details, source: AD[e.details.source] || 'Website search', branch: D.branches.find(b => (e.details.office || '').startsWith(b)) || 'Mumbai' });

  function build() {
    const over = d => {
      const o = { ...d, ...S.wf[d.id] }, live = !d.sample && ship(d.id);
      if (o.dueAt) o.due = away(o.dueAt); if (o.followAt) o.follow = away(o.followAt);
      if (live) o.ms = Math.max(0, ...live.events.map(v => D.milestones.indexOf(v.status) + 1));
      o.status = d.eid ? d.status : o.booked ? 'Closed' : o.quote?.status === 'approved' ? 'Quoted' : o.qualified ? 'In progress' : 'New';
      o.lost = d.eid && o.status === 'Closed' && !o.booked;
      return o;
    };
    DL = [...W.enquiries.map(fromEnquiry), ...(S.samples ? D.others.map(d => ({ ...d, sample: 1, kind: 'quote', at: inDays(-d.age) })) : [])].map(over);
    // A repeat enquiry copies its details from the shipment it repeats, and goes when that one is deleted
    for (const x of S.extra) { const f = deal(x.from); if (!f) continue; const c = { id: x.id, at: x.at, source: 'Repeat customer', kind: 'quote' }; for (const k of ['sample', 'customer', 'company', 'contact', 'email', 'phone', 'branch', 'service', 'origin', 'destination', 'commodity', 'packages', 'weight', 'volume', 'incoterm']) c[k] = f[k]; DL.push(over(c)); }
    DL.sort((a, b) => b.at.localeCompare(a.at));
  }
  const set = (id, patch) => { S.wf[id] = { ...S.wf[id], ...patch }; build(); };
  const focus = id => { if (UI.focus !== id) UI.work = null; UI.focus = id; mem('focus', id); };

  async function call(path, method = 'GET', body) {
    const r = await fetch('/api/admin/' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) }), j = await r.json().catch(() => ({}));
    if (r.status === 401) location.assign('/login.html' + location.hash);
    if (!r.ok) throw Object.assign(new Error(j.error || 'That did not work. Please try again.'), { status: r.status });
    if (method !== 'GET') wrote = true;
    return j;
  }
  async function load() {
    W = await call('data'); demo = W.demo; ver = W.workspace.version; S = { ...fresh(), ...W.workspace.state };
    build(); if (!deal(UI.focus)) focus(null);
  }
  // Moves an enquiry's status forward as the deal moves, never back
  const bump = (d, to) => d.eid && W.statuses.indexOf(d.status) < W.statuses.indexOf(to) ? call('enquiries/' + d.eid, 'PATCH', { status: to, note: d.note }) : null;
  async function shipmentFor(d) {
    if (d.sample || ship(d.id)) return;
    const mode = { 'air-freight': 'Air', 'sea-freight': 'Sea', 'hazardous-cargo': 'Sea' }[d.service] || 'Multimodal';
    try { await call('shipments', 'POST', { ref: d.id, mode, origin: d.origin, destination: d.destination, customer: d.customer, eta: inDays(D.rates[d.quote.carrier].days).slice(0, 10) }); } catch (x) { if (x.status !== 409) throw x; }
  }
  async function reach(d, n) {
    if (d.sample) return set(d.id, { ms: n });
    await shipmentFor(d);
    for (let i = d.ms || 0; i < n; i++) await call(`shipments/${encodeURIComponent(d.id)}/events`, 'POST', { date: today(), status: D.milestones[i], location: '', note: '' });
  }

  // ---- Numbers: every total on every screen comes from these
  const cost = d => d.quote ? d.quote.freight + d.quote.handling : 0, gross = d => d.quote ? d.quote.sell - cost(d) : 0, margin = d => d.quote?.sell ? gross(d) / d.quote.sell : 0;
  const owed = d => d.invoiced ? d.quote.sell - (d.received || 0) : 0, billed = () => DL.filter(d => d.invoiced), sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
  const stage = d => d.booked ? 4 : d.quote?.status === 'approved' ? 3 : d.quote ? 2 : d.qualified ? 1 : 0;
  const STAGES = ['New enquiry', 'Qualified', 'Quote in progress', 'Quote approved', 'Booked'];
  const exceptions = () => DL.filter(d => !d.lost).flatMap(d => [
    owed(d) > 0 && d.due < 0 && { d, bad: 1, t: `Payment ${-d.due} days overdue`, v: inr(owed(d)), go: 'collections' },
    d.invoiced && margin(d) < .05 && { d, t: 'Margin below 5%', v: pct(margin(d)), go: 'books' },
    !d.booked && d.quote?.status === 'approved' && d.follow < 0 && { d, t: `Quote follow-up ${-d.follow} days late`, v: inr(d.quote.sell), go: 'followup' },
    !d.qualified && { d, t: 'Enquiry not assigned', v: d.branch, go: 'crm' }].filter(Boolean));

  const STEPS = [
    ['Discovery', 'ads', d => !!d, 'See how the customer finds Jaguar'], ['Website', 'website', d => !!d, 'Open the website'], ['Enquiry', 'enquiry', d => !!d, 'Send a freight enquiry'],
    ['CRM', 'crm', d => d?.qualified, 'Assign and qualify the lead'], ['Quote', 'quotes', d => d?.quote?.status === 'approved', 'Compare rates and approve the quote'], ['Booking', 'booking', d => d?.booked, 'Convert the quote into a booking'],
    ['Shipment', 'portal', d => d?.ms >= 6, 'Move the shipment to delivered'], ['Accounts', 'books', d => d?.invoiced, 'Post the invoice in AASIOM Books'], ['Collections', 'collections', d => d?.received > 0, 'Match the customer’s payment'],
    ['Dashboard', 'dashboard', d => d?.received > 0 && d.seen, 'Show the director the result'], ['Repeat', 'reactivation', d => !!d?.repeat, 'Win the next shipment'],
  ];
  const MODS = [
    ['Win customers', [['website', '01', 'Premium website', 1], ['seo', '02', 'SEO and local search'], ['ads', '03', 'Google Ads'], ['linkedin', '04', 'LinkedIn marketing'], ['agents', '05', 'Agent referral portal'], ['reactivation', '06', 'Customer reactivation']]],
    ['Sell', [['enquiry', '07', 'Freight enquiry', 1], ['crm', '08', 'Centralised CRM', 1], ['ai', '09', 'AI communication'], ['quotes', '10', 'Rates and quotes', 1], ['followup', '11', 'Follow-ups']]],
    ['Move', [['booking', '12', 'Booking management'], ['portal', '13', 'Shipment portal'], ['docs', '14', 'Documents'], ['warehouse', '15', 'Warehouse and branches']]],
    ['Money', [['books', '16', 'AASIOM Books', 1], ['collections', '17', 'Collections'], ['dashboard', '18', 'Director dashboard', 1]]],
  ];

  // ---- Building blocks
  const trip = d => d.origin && d.destination ? `${d.origin} to ${d.destination}` : 'Route not given', what = d => (d.commodity || 'your cargo').toLowerCase(), about = d => what(d) + (d.origin && d.destination ? `, ${trip(d)}` : '');
  const tone = t => /^(Delivered|Quoted)$/.test(t) ? 'good' : t === 'New' ? 'new' : t === 'On hold' ? 'bad' : t === 'In progress' ? 'warn' : '';
  const when = v => new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const ic = n => new Safe(ICON(n));
  const st = (t, c = '') => html`<span class="st ${c}">${t}</span>`;
  const go = (m, t, line) => html`<a class="btn ${line ? 'line' : ''}" href="#${m}">${t}</a>`;
  const act = (a, t, x = '', line) => html`<button type="button" class="btn ${line ? 'line' : ''}" data-act="${a}" data-x="${x}">${t}</button>`;
  const pan = (h, b) => html`<section class="pan">${h && html`<h2>${h}</h2>`}${b}</section>`;
  const table = (head, rows) => html`<div class="tw"><table><thead><tr>${head.map(h => html`<th class="${h[0] === '>' ? 'num' : ''}">${h.replace('>', '')}</th>`)}</tr></thead><tbody>${rows}</tbody></table></div>`;
  const tr = (cells, cls = '') => html`<tr class="${cls}">${cells.map(c => Array.isArray(c) && c[0] === '>' ? html`<td class="num">${c[1]}</td>` : html`<td>${c}</td>`)}</tr>`;
  const N = v => ['>', v], hot = d => d.id === UI.focus ? 'hot' : '';
  const kpi = (l, v, s, i) => html`<div class="kpi"><span>${l}</span>${ic(i)}<b>${v}</b><small>${s}</small></div>`;
  const bars = (rows, f) => { const max = Math.max(1, ...rows.map(r => r[1])); return html`<div class="bars">${rows.map(([l, v, tip]) => html`<span>${l}</span><div class="b"><i style="width:${Math.max(0, v) / max * 100}%" title="${tip || l + ': ' + f(v)}"></i></div><b>${f(v)}</b>`)}</div>`; };
  const need = (t, m, b) => pan('', html`<div class="empty"><p>${t}</p>${go(m, b)}</div>`);
  const sim = t => html`<p class="simn">${t}</p>`;
  const dl = rows => html`<dl>${rows.filter(r => r[1] || r[1] === 0).map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>`;
  const pl = d => table(['Shipment ' + d.id, '>INR'], [tr(['Customer invoice', N(inr(d.quote.sell))]), tr(['Freight and transport cost', N(inr(d.quote.freight))]), tr(['Handling expenses', N(inr(d.quote.handling))]), tr(['Gross contribution', N(inr(gross(d)))], 'sum'), tr(['Contribution margin', N(pct(margin(d)))]), ...(d.invoiced ? [tr(['Payment received', N(inr(d.received || 0))]), tr(['Outstanding', N(inr(owed(d)))], 'sum')] : [])]);

  // ---- Enquiries and shipments
  const last = s => s.events[0]?.status || 'Booked', yes = (t, v) => t ? new Safe(v) : '';
  const fld = (l, name, v = '', a = '', wide) => html`<div class="f ${wide ? 'wide' : ''}"><label>${l}<input name="${name}" value="${v ?? ''}" ${new Safe(a)}></label></div>`;
  const facts = rows => html`<dl class="facts">${rows.filter(r => r[1]).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;
  const route = (a, b) => html`<div class="route"><div><small>From</small><b>${a}</b></div>${ic('arrow')}<div><small>To</small><b>${b}</b></div></div>`;
  const dhead = (t, sub, c) => html`<div class="dhead"><div><h2>${t}</h2><p>${sub}</p></div>${st(c, tone(c))}</div>`;
  const entry = (a, id, on, t, c, x, y) => html`<button type="button" class="entry" data-act="${a}" data-x="${id}" ${yes(on, 'aria-current="true"')}><b>${t}</b>${st(c, tone(c))}<small>${x}</small><small>${y}</small></button>`;
  const del = (a, x, w) => html`<button type="button" class="lnk" data-act="${a}" data-x="${x}" data-sure="Delete ${w} for good?">Delete</button>`;
  const found = () => { const q = UI.q.toLowerCase(); return DL.filter(d => [d.id, d.customer, d.contact, d.email].join(' ').toLowerCase().includes(q)); };
  const shown = () => found().filter(d => !UI.status || d.status === UI.status), picked = () => shown().find(d => d.id === UI.focus) || shown()[0];
  const chips = () => html`${['', ...W.statuses].map(c => html`<button type="button" data-act="status" data-x="${c}" aria-pressed="${c === UI.status}">${c || 'All'} ${found().filter(d => !c || d.status === c).length}</button>`)}`;
  const inbox = () => { const l = shown(), p = picked(); return html`${l.length ? l.map(d => entry('sel', d.id, d === p, d.customer, d.status, `${d.sample ? 'Sample, ' : ''}${d.origin && d.destination ? trip(d) : d.kind === 'quote' ? 'Quote request' : 'General enquiry'}`, when(d.at))) : html`<p class="empty">${DL.length ? 'Nothing matches that search.' : 'No enquiries yet. They appear here as soon as someone sends a form on the website.'}</p>`}`; };
  const WANT = ['origin', 'destination', 'commodity', 'weight', 'volume', 'ready_date', 'incoterm', 'packages'];
  function enquiryDetail() {
    const d = picked(); if (!d) return '';
    const miss = WANT.filter(k => !d[k]), more = { un_number: 'UN number', hazard_class: 'Hazard class', largest_piece: 'Largest piece', heaviest_piece: 'Heaviest piece', temperature: 'Temperature', storage_period: 'Storage period', office: 'Office' };
    return html`<section class="pan det">${dhead(d.customer, `${d.kind === 'quote' ? 'Quote request' : 'Enquiry'} ${d.id}, received ${when(d.at)}`, d.status)}${d.origin && d.destination ? route(d.origin, d.destination) : ''}
      ${facts([['Contact', d.contact], ['Email', d.email && html`<a href="mailto:${encodeURIComponent(d.email).replace('%40', '@')}?subject=${encodeURIComponent('Your enquiry ' + d.id)}">${d.email}</a>`], ['Phone', d.phone && html`<a href="tel:${d.phone.replace(/[^\d+]/g, '')}">${d.phone}</a>`], ['Service', svc[d.service]], ['Cargo', d.commodity], ['Packages', d.packages], ['Gross weight', d.weight && d.weight + ' kg'], ['Volume', d.volume && d.volume + ' CBM'], ['Ready on', d.ready_date], ['Incoterm', d.incoterm], ...Object.entries(more).map(([k, l]) => [l, d[k]]), ['Came from', d.source]])}
      ${d.message ? html`<p class="said">${d.message}</p>` : ''}
      ${d.kind === 'quote' ? html`<p>${WANT.length - miss.length} of ${WANT.length} details needed for a rate were given.${miss.length ? ` Still to ask: ${miss.map(k => k.replace('_', ' ')).join(', ')}.` : ''}</p>` : ''}
      <div class="acts"><button type="button" class="btn" data-act="open" data-x="${d.id}">Open in CRM</button></div>
      ${d.eid ? html`<form class="form" data-form="enquiry"><input type="hidden" name="id" value="${d.eid}"><div class="f"><label>Status<select name="status">${W.statuses.map(x => html`<option ${yes(x === d.status, 'selected')}>${x}</option>`)}</select></label></div>${fld('Staff note', 'note', d.note, 'maxlength="4000"')}<div class="wide"><button class="btn line">Save</button>${del('delEnquiry', d.id, 'this enquiry')}</div></form>` : ''}</section>`;
  }
  const shipFields = (s = {}) => html`${fld('Mode', 'mode', s.mode, 'required maxlength="40" list="modes" placeholder="Sea, FCL"')}${fld('Expected arrival', 'eta', s.eta, 'type="date"')}${fld('From', 'origin', s.origin, 'required maxlength="120"')}${fld('To', 'destination', s.destination, 'required maxlength="120"')}${fld('Customer (staff only, never shown on tracking)', 'customer', s.customer, 'maxlength="160"', 1)}`;
  function shipments() {
    const cur = UI.ship === 'new' ? null : ship(UI.ship) || ship(UI.focus) || W.shipments[0];
    const opts = (id, l) => html`<datalist id="${id}">${l.map(v => html`<option value="${v}">`)}</datalist>`;
    const box = !cur ? html`<h3 class="first">New shipment</h3><form class="form" data-form="ship">${fld('Reference (leave blank to create one)', 'ref', '', 'maxlength="40"', 1)}${shipFields()}<div class="wide"><button class="btn">Add shipment</button></div></form>` : html`${dhead(cur.ref, [cur.mode, cur.customer].filter(Boolean).join(', '), last(cur))}${route(cur.origin, cur.destination)}
      <h3 class="first">Tracking history</h3>${cur.events.length ? html`<ol class="log">${cur.events.map(v => html`<li><b>${v.status}</b><span>${[v.location, when(v.date + 'T00:00')].filter(Boolean).join(', ')}</span>${del('delEvent', cur.ref + '|' + v.id, 'update')}${v.note ? html`<p>${v.note}</p>` : ''}</li>`)}</ol>` : html`<p class="empty">No updates yet.</p>`}
      <h3>Add an update</h3><form class="form" data-form="event"><input type="hidden" name="ref" value="${cur.ref}">${fld('Status', 'status', '', 'required maxlength="120" list="stats"')}${fld('Date', 'date', today(), 'type="date" required')}${fld('Location', 'location', '', 'maxlength="120"')}${fld('Note for the customer', 'note', '', 'maxlength="500"')}<div class="wide"><button class="btn">Add update</button></div></form>
      <h3>Shipment details</h3><form class="form" data-form="shipEdit"><input type="hidden" name="ref" value="${cur.ref}">${shipFields(cur)}<div class="wide"><button class="btn line">Save details</button>${del('delShip', cur.ref, 'this shipment')}</div></form>`;
    return html`<div class="tools" id="ships"><h2>All shipments</h2>${act('ship', 'Add a shipment', 'new', 1)}</div><div class="split2"><div class="list">${W.shipments.length ? W.shipments.map(s => entry('ship', s.ref, s === cur, s.ref, last(s), `${s.origin} to ${s.destination}`, s.mode)) : html`<p class="empty">No shipments yet. Bookings appear here, or you can add one.</p>`}</div><section class="pan det" id="sdet">${box}</section></div>
      ${opts('modes', ['Sea, FCL', 'Sea, LCL', 'Air', 'Road', 'Multimodal'])}${opts('stats', [...D.milestones, 'Received at warehouse', 'Departed', 'Arrived at port', 'Out for delivery', 'On hold'])}`;
  }

  // ---- Screens
  const V = {
    overview: () => { const E = W.enquiries, gone = W.shipments.filter(s => last(s) === 'Delivered').length; return html`${demo ? html`<section class="intro"><h1>One shipment, from first search to repeat order</h1><p>Follow a fictional valve manufacturer through every department at Jaguar, with one shipment ID all the way.</p><a class="btn" href="#${F() ? 'crm' : 'ads'}">${F() ? 'Continue the journey' : 'Start the journey'} ${ic('arrow')}</a></section>` : html`<section class="intro"><h1>Everything at Jaguar, in one place</h1><p>Enquiries from the website, quotes, bookings, shipments and accounts.</p><a class="btn" href="#enquiry">Open the enquiries ${ic('arrow')}</a></section>`}
      <div class="kpis">${kpi('New enquiries', E.filter(e => e.status === 'New').length, 'Waiting for a first reply', 'enquiry')}${kpi('Open quote requests', E.filter(e => e.type === 'quote' && !['Quoted', 'Closed'].includes(e.status)).length, 'Not yet quoted', 'quotes')}${kpi('Shipments under way', W.shipments.length - gone, 'Booked or moving', 'portal')}${kpi('Delivered', gone, 'Shipments completed', 'booking')}</div>
      ${demo ? pan('Five-minute tour', html`<ol class="tour">${[['Minute 1', 'Website and winning customers', 'ads'], ['Minute 2', 'Freight enquiry and CRM', 'enquiry'], ['Minute 3', 'Quotation and booking', 'quotes'], ['Minute 4', 'Accounting and collections', 'books'], ['Minute 5', 'Director dashboard and repeat business', 'dashboard']].map(([m, t, l]) => html`<li><a href="#${l}"><b>${m}</b>${t}</a></li>`)}</ol>`) : ''}
      ${pan('All 18 modules', html`<div class="mods">${MODS.map(([g, l]) => html`<div><h3>${g}</h3>${l.map(([id, , t]) => html`<a href="#${id}">${ic(id)}${t}</a>`)}</div>`)}</div>`)}`; },

    website: () => html`<section class="show"><div class="devices" aria-hidden="true"><div class="browser"><div class="live" data-w="1440"></div></div><div class="phone"><div class="live" data-w="390"></div></div></div>
      <div><h2>The Jaguar website, live</h2><p>Open it, choose “Get a quote”, and the enquiry arrives in the CRM here.</p><a class="btn" href="/">Open the website ${ic('arrow')}</a><a class="btn line" href="/quote.html">Go straight to the quote form</a></div></section>
      <div class="feats">${[['docs', 'Service pages', 'Eight services, each with what to have ready for a quote.'], ['phone', 'Works on a phone', 'The same pages and forms, laid out for a small screen.'], ['enquiry', 'Smart quote form', 'Three steps. It asks for hazardous, oversized or temperature details only when needed.'], ['calc', 'Customer tools', 'A cargo calculator and shipment tracking.']].map(([i, t, d]) => html`<section class="pan">${ic(i)}<h3>${t}</h3><p>${d}</p></section>`)}</div>`,

    seo: () => html`<div class="g2 wide2">${pan('Search report', html`${table(['Search phrase', 'Landing page', '>Views', '>Clicks', '>Click rate'], D.search.map(([q, p, v, c]) => tr([q, html`<a href="/${p}">${p.replace('.html', '').replace(/-/g, ' ')}</a>`, N(v), N(c), N(pct(c / v))])))}${sim('Simulated figures. A live report would come from Google Search Console.')}`)}
      ${pan('Clicks by phrase', bars(D.search.map(r => [r[0], r[3]]), v => v))}</div>${pan('Industry landing pages to build', table(['Industry', 'Page idea', 'Links to'], D.industries.map(([a, s, t]) => tr([a, t, svc[s]]))))}`,

    ads: () => { const src = ['Google Ads', 'LinkedIn', 'Website search', 'Agent referral']; const q = s => DL.filter(d => d.source === s && d.qualified).length;
      return html`<div class="g2">${pan('Ad preview', html`<div class="ad"><small>Sponsored · www.jaguarship.com</small><br><b>Sea Freight from India | FCL and LCL</b><p>Exports and imports with customs clearance at both ends. Offices in five cities. Ask for a rate today.</p></div>${sim('Preview only. No campaign is running.')}<p class="acts"><a class="btn" href="/?utm_source=google-ads">Follow the ad to the website</a></p>`)}
      ${pan('Qualified leads by source', bars(src.map(s => [s, q(s)]), v => v))}</div>
      ${pan('Cost per qualified lead', html`${table(['Source', '>Enquiries', '>Qualified', '>Spend', '>Per qualified lead', '>Booked'], src.map(s => { const all = DL.filter(d => d.source === s), sp = D.ads.spend[s]; return tr([s, N(all.length), N(q(s)), N(sp ? inr(sp) : 'None'), N(sp && q(s) ? inr(sp / q(s)) : 'Not applicable'), N(all.filter(d => d.booked).length)]); }))}${sim('Spend is a sample. Lead counts come from the CRM, so they change as you qualify leads.')}`)}`; },

    linkedin: () => html`<div class="g3">${D.industries.slice(0, 3).map(([a, , t], i) => pan(a, html`<div class="msg">${t}.\n\nThree checks to make before you book, from the Jaguar team.</div>${S.posts[i] ? st('Approved, not published', 'good') : act('post', 'Approve draft', i)}`))}</div>
      ${pan('Prospect pipeline', html`${table(['Prospect', 'Industry', 'Stage', 'Next step'], [['Prospect 1', 'Chemicals', 'Connected', 'Share the tank guide'], ['Prospect 2', 'Engineering', 'Replied', 'Offer a call'], ['Prospect 3', 'Pharmaceuticals', 'Identified', 'Request connection']].map(r => tr(r)))}${sim('Fictional prospects. Not connected to LinkedIn.')}`)}`,

    agents: () => html`<div class="g2">${pan('Register a partner', html`<form data-form="agent"><div class="f"><label for="ag">Agency and city</label><input id="ag" name="name" required maxlength="80" placeholder="Sample Agent, Rotterdam"></div><button class="btn">Register</button></form>`)}
      ${pan('Partners', table(['Partner', 'Status', ''], [...(S.samples ? D.agents : []), ...S.agents].map(a => tr([a.name, st(a.status, a.status === 'Approved' ? 'good' : 'warn'), a.status === 'Approved' ? '' : act('agent', 'Approve', S.agents.indexOf(a), 1)]))))}</div>
      ${pan('Referred shipments', table(['Shipment', 'Customer', 'Stage', '>Contribution'], DL.filter(d => d.source === 'Agent referral').map(d => tr([d.id, d.customer, STAGES[stage(d)], N(inr(gross(d)))]))))}`,

    reactivation: () => { const d = F(), done = d?.received > 0; return html`${pan('Repeat shipment', !done ? html`<p>Once the current shipment is delivered and paid for in part, the system suggests asking for the next one.</p>` : d.repeat ? html`<p>${st('Repeat enquiry created', 'good')}</p><p>${d.repeat} carries over the route and cargo from ${d.id}, so the customer does not type anything twice. It is now in the CRM as a new enquiry.</p>${act('open', 'See it in the CRM', d.repeat)}` : html`<p>${d.customer} shipped ${about(d)}. ${demo || d.sample ? 'It agreed to be contacted about future shipments.' : 'Check that it agreed to be contacted before you ask.'}</p><div class="msg">Hello ${d.contact}, your last shipment to ${d.destination} is complete. Shall we prepare a rate for the next one on the same terms?</div>${act('repeat', 'Approve message and create repeat enquiry')}${sim('The message is approved here but not sent. The reply is simulated.')}`)}
      ${pan('Past customers', html`${table(['Customer', 'Last route', '>Days since', 'Consent', ''], D.past.map(([c, r, n, ok], i) => tr([c, r, N(n), ok ? st('Given', 'good') : st('Not given', 'bad'), !ok ? 'Cannot be contacted' : S.react[i] ? st('Approved, not sent', 'good') : act('react', 'Approve message', i, 1)])))}${sim('Fictional customers.')}`)}`; },

    enquiry: () => html`<div class="tools"><input id="q" type="search" value="${UI.q}" placeholder="Search name, company or reference" aria-label="Search enquiries"><div class="chips" id="chips">${chips()}</div><a class="btn line" href="/api/admin/enquiries.csv">Download CSV</a></div>
      <div class="split2"><div class="list" id="elist">${inbox()}</div><div id="edet">${enquiryDetail()}</div></div>`,

    crm: () => { const s = F() || DL[0]; if (!s) return need('No enquiries yet. They arrive from the forms on the website.', 'website', 'Go to the website'); return html`${pan('Pipeline', html`<div class="board">${STAGES.map((n, i) => { const l = DL.filter(d => stage(d) === i && !d.lost); return html`<div class="col"><h3>${n}<span>${l.length}</span></h3>${l.map(d => html`<button type="button" class="deal" data-act="sel" data-x="${d.id}" aria-pressed="${d === s}"><b>${d.customer}</b>${d.id}${d.sample ? ' (sample)' : ''}<br><span>${d.branch}${d.quote ? ', ' + inr(d.quote.sell) : ''}</span></button>`)}</div>`; })}</div>`)}
      <div class="g2">${pan(s.customer, dl([['Shipment', s.id], ['Contact', s.contact], ['Source', s.source], ['Service', svc[s.service]], ['Route', trip(s)], ['Cargo', s.commodity], ['Stage', s.lost ? 'Closed without a booking' : STAGES[stage(s)]], ['Branch', s.branch], ['Owner', s.qualified ? D.owners[s.branch] : 'Not assigned']]))}
      ${pan(s.qualified ? 'Next step' : 'Assign and qualify', s.qualified ? html`<p>${s.booked ? 'This lead is booked.' : 'Assigned to ' + D.owners[s.branch] + ', ' + s.branch + ' branch.'}</p>${s.booked ? act('open', 'See the shipment', s.id + '|portal', 1) : act('open', 'Compare rates', s.id + '|quotes')}` : html`<form data-form="assign"><input type="hidden" name="id" value="${s.id}"><div class="f"><label for="br">Branch</label><select id="br" name="branch">${D.branches.map(b => html`<option value="${b}" ${b === s.branch ? new Safe('selected') : ''}>${b}, ${D.owners[b]}</option>`)}</select></div>${s.origin && s.destination && s.commodity ? '' : html`<p>This was a general enquiry, so add the shipment details once the customer confirms them.</p>${fld('From', 'origin', s.origin, 'required maxlength="120"')}${fld('To', 'destination', s.destination, 'required maxlength="120"')}${fld('Cargo', 'commodity', s.commodity, 'required maxlength="120"')}`}<label class="ck"><input type="checkbox" required>Cargo, route and dates are confirmed with the customer</label><button class="btn">Assign and qualify</button></form>`)}</div>`; },

    ai: () => { const d = F(); if (!d) return need('Drafts are written from an enquiry. Send one first.', 'enquiry', 'Go to freight enquiry');
      const q = d.quote?.status === 'approved', e = q ? `Dear ${d.contact},\n\nYour quote for ${about(d)}, is ${inr(d.quote.sell)}. Estimated transit is ${D.rates[d.quote.carrier].days} days.\n\nReference: ${d.id}. Shall we book the space?\n\nJaguar Shipping & Logistics` : `Dear ${d.contact},\n\nThank you for your enquiry about ${about(d)}. Our ${d.branch} branch is comparing rates and will reply shortly.\n\nReference: ${d.id}\n\nJaguar Shipping & Logistics`, w = q ? `Hello ${d.contact}, your quote ${d.id} is ready: ${inr(d.quote.sell)}, about ${D.rates[d.quote.carrier].days} days. Reply YES and we will call to confirm.` : `Hello ${d.contact}, we have your enquiry ${d.id} (${trip(d)}). A rate is on its way.`;
      return html`<div class="g2">${[['Email', e, 11], ['WhatsApp', w, 5]].map(([t, b, r]) => pan(t + ' draft', html`<form data-form="ai"><input type="hidden" name="ch" value="${t}"><div class="f"><label for="ai-${t}">Edit before approving</label><textarea id="ai-${t}" name="body" rows="${r}" required>${b}</textarea></div><button class="btn">Approve</button></form>`))}</div>
      ${pan('Approved messages', S.sent.length ? html`${S.sent.map(m => html`<h3>${m.ch}, ${m.id}</h3><div class="msg">${m.body}</div>`)}${st('Approved, not sent', 'good')}` : html`<p>None yet. Nothing leaves without a person’s approval.</p>`)}${sim('Drafts here come from a template. In production a language model would write them.')}`; },

    quotes: () => { const d = F(); if (!d) return need('Quotes start from an enquiry.', 'enquiry', 'Go to freight enquiry'); if (!d.qualified) return need('This lead has not been assigned to a branch yet.', 'crm', 'Go to CRM');
      const q = d.quote, lock = q && q.status !== 'draft', w = UI.work || (UI.work = { carrier: 0, handling: D.handling, sell: D.sell });
      if (lock) return html`<div class="g2">${pan('Quote ' + d.id, html`${dl([['Customer', d.customer], ['Carrier', D.rates[q.carrier].name], ['Transit', D.rates[q.carrier].days + ' days']])}${pl(d)}`)}
        ${pan(q.status === 'approved' ? 'Approved' : 'Director approval', q.status === 'approved' ? html`<p>${st('Approved by the director', 'good')}</p><p>${demo ? 'The customer’s acceptance is simulated, so you can convert this quote into a booking now.' : 'Convert it into a booking once the customer has accepted.'}</p><div class="acts">${go(d.booked ? 'portal' : 'booking', d.booked ? 'See the shipment' : 'Convert to booking')}${go('ai', 'Draft the message', 1)}</div>` : html`<p>The quote cannot go to the customer until a person approves it.</p><form data-form="approve"><label class="ck"><input type="checkbox" required>I have checked the rate, the ${pct(margin(d))} margin and the cargo details</label><div class="acts"><button class="btn">Approve quote</button>${act('unquote', 'Send back', '', 1)}</div></form>`)}</div>`;
      return html`<form data-form="quote">${pan('Compare rates', html`<div class="pick">${D.rates.map((r, i) => html`<label><input type="radio" name="carrier" value="${i}" ${+w.carrier === i ? new Safe('checked') : ''}><b>${r.name}</b><span>${inr(r.freight)}</span><span>${r.days} days</span><span>${r.note}</span></label>`)}</div>${sim('Simulated rates for ' + d.origin + ' to ' + d.destination + '. Not live carrier prices.')}`)}
        <div class="g2">${pan('Price', html`<div class="row3"><div class="f"><label for="q-h">Handling (₹)</label><input id="q-h" name="handling" type="number" min="0" value="${w.handling}" required></div><div class="f"><label for="q-s">Customer price (₹)</label><input id="q-s" name="sell" type="number" min="1" value="${w.sell}" required></div></div><button class="btn">Send for approval</button>`)}<section class="pan"><h2>Margin</h2><div id="calc">${quoteCalc(w)}</div></section></div></form>`; },

    followup: () => { const l = DL.filter(d => d.quote?.status === 'approved' && !d.booked && !d.lost); return html`${pan('Quotes waiting for the customer', l.length ? table(['Shipment', 'Customer', '>Value', 'Follow up', ''], l.map(d => tr([d.id, d.customer, N(inr(d.quote.sell)), d.follow < 0 ? st(`${-d.follow} days overdue`, 'bad') : st('Due ' + date(d.follow ?? 2), d.follow ? '' : 'warn'), act('snooze', 'Followed up, remind in 3 days', d.id, 1)], hot(d)))) : html`<p>No approved quotes are waiting.</p>`)}
      ${pan('Reminder rules', table(['When', 'What happens'], [['2 days after a quote', 'The owner is reminded to call'], ['5 days after a quote', 'The branch manager sees it as overdue'], ['Quote about to expire', 'A message is drafted for approval']].map(r => tr(r))))}`; },

    booking: () => { const d = F(); if (d?.quote?.status !== 'approved') return need('A booking needs an approved quote.', 'quotes', 'Go to rates and quotes'); return html`<div class="g2">${pan('Booking ' + d.id, dl([['Customer', d.customer], ['Route', trip(d)], ['Cargo', `${d.commodity}${d.packages ? ', ' + d.packages : ''}`], ['Carrier', D.rates[d.quote.carrier].name], ['Price', inr(d.quote.sell)], ['Status', d.booked ? 'Booked' : 'Quote approved']]))}
      ${pan(d.booked ? 'Booked' : 'Convert the quote', d.booked ? html`<p>${st('Booking created', 'good')}</p><p>Every detail came from the quote. Nothing was typed again.</p><div class="acts">${go('portal', 'Track the shipment')}${go('docs', 'Check the documents', 1)}</div>` : html`<p>The approved quote carries over as it is, with the same shipment ID.</p>${act('book', 'Create booking')}${sim('No carrier is contacted.')}`)}</div>`; },

    portal: () => { const d = F(), n = d?.ms || 0, s = d && ship(d.id), log = s ? s.events.map(v => [v.status, [v.location, when(v.date + 'T00:00')].filter(Boolean).join(', ')]) : D.milestones.slice(0, n).map((m, i) => [m, `Step ${i + 1} of 6`]).reverse();
      return html`${!d ? '' : !d.booked ? pan('', html`<div class="empty"><p>${d.id} has no booking yet, so there is nothing to track for it.</p>${go('booking', 'Go to booking')}</div>`) : html`<div class="g2">${pan('What the customer sees', html`<p><b>${d.id}</b><br>${trip(d)}</p><h3>${log[0]?.[0] || 'Booked'}</h3>${log.length ? html`<ol class="log">${log.map(([a, b]) => html`<li><b>${a}</b><span>${b}</span></li>`)}</ol>` : html`<p>Waiting for pick-up.</p>`}${s ? html`<div class="acts"><a class="btn line" href="/track.html?ref=${encodeURIComponent(d.id)}">See it on the website’s tracking page</a></div>` : ''}`)}
      ${pan('What operations does', n < 6 ? html`<p>Next update: ${D.milestones[n]}</p><div class="acts">${act('ms', 'Mark as “' + D.milestones[n] + '”')}${act('msall', 'Skip to delivered', '', 1)}</div>${sim('Staff add these updates. They are not linked to a carrier.')}` : html`<p>${st('Delivered', 'good')}</p><p>Accounts can now raise the invoice.</p>${go('books', 'Go to AASIOM Books')}`)}</div>`}${shipments()}`; },

    docs: () => { const d = F(); if (!d) return need('Documents belong to a shipment. Send an enquiry first.', 'enquiry', 'Go to freight enquiry'); const wt = (+d.weight || 4200) + 50; return html`<div class="g2">${pan('Sample packing list', html`<div class="paper"><b>PACKING LIST (sample)</b><br>Shipper: <mark>${d.customer}</mark><br>Goods: <mark>${d.commodity}</mark><br>Packages: <mark>${d.packages || '12 pallets'}</mark><br>Gross weight: <mark>${wt} kg</mark><br>Destination: <mark>${d.destination}</mark></div>`)}
      ${pan('Extracted, waiting for review', d.docs ? html`<p>${st('Checked by a person', 'good')}</p><p>Confirmed gross weight: ${d.docs} kg.</p>` : html`<p>${st('Weight does not match', 'warn')}</p><p>The packing list says ${wt} kg. The enquiry said ${d.weight || 'nothing'}${d.weight ? ' kg' : ''}. Which is right?</p><form data-form="docs"><div class="f"><label for="dw">Gross weight (kg)</label><input id="dw" name="w" type="number" min="1" value="${wt}" required></div><button class="btn">Confirm details</button></form>`)}</div>${sim('The extraction is simulated on a sample document.')}`; },

    warehouse: () => { const d = F(), rows = D.branches.map(b => [b, ...D.stock[b]]); return html`<div class="g2 wide2">${pan('Branches', table(['Branch', '>Pallets stored', '>Capacity', '>Used', '>Open shipments', '>Contribution'], rows.map(([b, u, c]) => { const l = DL.filter(x => x.branch === b); return tr([b, N(u), N(c), N(Math.round(u / c * 100) + '%'), N(l.filter(x => !x.invoiced).length), N(inr(sum(l.filter(x => x.invoiced), gross)))], d?.branch === b ? 'hot' : ''); })))}${pan('Space used', bars(rows.map(([b, u, c]) => [b, u / c * 100, `${b}: ${u} of ${c} pallets`]), v => Math.round(v) + '%'))}</div>${sim('Mock-up. Stock figures are invented and not linked to a warehouse system.')}`; },

    books: () => { const d = F(), b = billed(), by = {}; b.forEach(x => (by[x.customer] ||= []).push(x)); return html`<div class="g2">${d?.quote ? pan('Shipment profit', pl(d)) : pan('Shipment profit', html`<p>Appears once the shipment has a quote.</p>${go('quotes', 'Go to rates and quotes')}`)}
      ${pan('Customer invoice', !d?.booked ? html`<p>An invoice needs a booking.</p>${go('booking', 'Go to booking')}` : d.invoiced ? html`<p>${st('Invoice INV-' + d.id + ' posted', 'good')}</p>${dl([['Customer', d.customer], ['Amount before GST', inr(d.quote.sell)], ['Due', date(d.due)], ['Outstanding', inr(owed(d))]])}<p>Costs, invoice and margin came from the approved quote.</p>${go('collections', 'Go to collections')}` : (d.ms || 0) < 6 ? html`<p>The shipment has not been delivered yet.</p>${go('portal', 'Update the shipment')}` : html`<p>Ready to post, from the approved quote:</p>${dl([['Invoice', 'INV-' + d.id], ['Customer', d.customer], ['Amount before GST', inr(d.quote.sell)]])}<form data-form="invoice"><label class="ck"><input type="checkbox" required>I have checked the amount and the GST treatment</label><button class="btn">Post invoice</button></form>${sim('GST is left for an accountant to confirm. It is not included in these figures.')}`)}</div>
      ${pan('Profit by customer', table(['Customer', '>Shipments', '>Invoiced', '>Cost', '>Contribution', '>Margin'], [...Object.entries(by).map(([c, l]) => { const s = sum(l, x => x.quote.sell), g = sum(l, gross); return tr([c, N(l.length), N(inr(s)), N(inr(sum(l, cost))), N(inr(g)), N(pct(g / s))], l.some(x => x.id === UI.focus) ? 'hot' : ''); }), tr(['Total', N(b.length), N(inr(sum(b, x => x.quote.sell))), N(inr(sum(b, cost))), N(inr(sum(b, gross))), N(pct(sum(b, gross) / sum(b, x => x.quote.sell)))], 'sum')]))}
      <div class="g2">${pan('Vendor bills', table(['Bill', 'Vendor', 'Shipment', '>Amount'], [...(S.samples ? D.bills : []), ...S.bills].map(x => tr([x.no, x.vendor, x.ship, N(inr(x.amount))]))))}
      ${pan('Add a vendor bill', html`<form data-form="bill"><div class="row3"><div class="f"><label for="b-n">Bill number</label><input id="b-n" name="no" value="${S.samples ? 'SCA-7781' : ''}" required maxlength="30"></div><div class="f"><label for="b-v">Vendor</label><select id="b-v" name="vendor">${D.rates.map(r => html`<option>${r.name}</option>`)}</select></div><div class="f"><label for="b-a">Amount (₹)</label><input id="b-a" name="amount" type="number" min="1" value="${S.samples ? 196000 : ''}" required></div></div><button class="btn">Save bill</button></form><p class="simn">${S.samples ? 'Try it as filled in: the duplicate check stops it.' : 'A bill number that is already recorded for the same vendor is stopped.'}</p>`)}</div>
      ${pan('Foreign currency sample', html`${table(['Bill', '>USD', '>Sample rate', '>INR'], [tr(['Origin charges', N('500.00'), N('90.00'), N(inr(45000))])])}${sim('Shown as an example only. The rate is invented, and this bill is not part of the totals. AASIOM Books features must be confirmed before they are promised.')}`)}`; },

    collections: () => { const d = F(), l = billed().filter(x => owed(x) > 0); return html`${d?.invoiced ? pan('Payment to match', d.received ? html`<p>${st('Matched to ' + d.id, 'good')}</p><p>${inr(d.received)} received. ${inr(owed(d))} is still outstanding.</p>${go('dashboard', 'Show the director dashboard')}` : html`<p>Sample bank line: <b>${inr(Math.min(D.payment, d.quote.sell))} from ${d.customer}</b></p><p>Suggested match: invoice INV-${d.id}, ${inr(d.quote.sell)}. This is a part payment.</p>${act('match', 'Confirm match')}${sim('Simulated bank entry. No bank is connected.')}`) : need('Post the invoice first, then its payment can be matched.', 'books', 'Go to AASIOM Books')}
      ${pan('Outstanding', html`${table(['Shipment', 'Customer', '>Invoiced', '>Received', '>Outstanding', 'Status'], [...l.map(x => tr([x.id, x.customer, N(inr(x.quote.sell)), N(inr(x.received || 0)), N(inr(owed(x))), x.due < 0 ? st(`${-x.due} days overdue`, 'bad') : st('Due ' + date(x.due))], hot(x))), tr(['Total', '', N(inr(sum(l, x => x.quote.sell))), N(inr(sum(l, x => x.received || 0))), N(inr(sum(l, owed))), ''], 'sum')])}`)}`; },

    dashboard: () => { const all = billed(), d = F(), mine = UI.scope === 'one' && d?.invoiced, b = mine ? [d] : all, s = sum(b, x => x.quote.sell), g = sum(b, gross), o = sum(b, owed), ex = exceptions().filter(x => !mine || x.d === d);
      return html`<div class="unit" style="margin-bottom:1.2rem" role="group" aria-label="Show"><button type="button" data-act="scope" data-x="all" aria-pressed="${!mine}">All shipments</button><button type="button" data-act="scope" data-x="one" aria-pressed="${!!mine}" ${d?.invoiced ? '' : new Safe('disabled')}>${d ? d.id + ' only' : 'This shipment only'}</button></div>
      <div class="kpis">${kpi('Sales invoiced', inr(s), `${b.length} shipment${b.length === 1 ? '' : 's'}`, 'quotes')}${kpi('Gross contribution', inr(g), 'After freight and handling', 'books')}${kpi('Contribution margin', pct(g / s), 'Contribution as a share of sales', 'dashboard')}${kpi('Receivables', inr(o), `${inr(sum(b.filter(x => x.due < 0), owed))} overdue`, 'collections')}</div>
      <div class="g2 narrow1">${mine ? pan('Where the money went', bars([['Freight and transport', d.quote.freight], ['Handling', d.quote.handling], ['Contribution', gross(d)]], inr)) : pan('Contribution by branch', bars(D.branches.map(x => [x, sum(all.filter(y => y.branch === x), gross)]), inr))}
      ${pan('Needs attention', ex.length ? table(['Issue', 'Customer', '>Value', ''], ex.map(x => tr([st(x.t, x.bad ? 'bad' : 'warn'), x.d.customer, N(x.v), html`<a href="#${x.go}">Open</a>`]))) : html`<p>${st('Nothing overdue or below target', 'good')}</p>`)}</div>
      ${mine ? pan('', pl(d)) : pan('Pipeline value', html`${bars(STAGES.slice(2).map((n, i) => { const l = DL.filter(x => stage(x) === i + 2 && !x.invoiced); return [`${n} (${l.length})`, sum(l, x => x.quote.sell)]; }), inr)}<p class="simn">Shipments not yet invoiced.</p>`)}
      ${d?.received && !d.repeat ? html`<div class="acts">${go('reactivation', 'Ask for the next shipment')}</div>` : ''}`; },
  };
  const LEAD = { website: 'Service pages, mobile experience and a clear way to enquire.', seo: 'A page for each service, and a report on what people searched for.', ads: 'What the customer sees first, and which leads the spend brought in.', linkedin: 'Posts by industry, approved by a person, and a prospect list.', agents: 'Overseas partners register and see the shipments they referred.', reactivation: 'Past customers who gave consent are asked about their next shipment.', enquiry: 'Everything sent from the website’s forms, ready to answer.', crm: 'Every lead has a branch, an owner and a stage.', ai: 'Email and WhatsApp replies, drafted for approval.', quotes: 'Compare sample rates, see the margin, approve the quote.', followup: 'Reminders, so no quote goes quiet.', booking: 'An approved quote becomes a booking without retyping.', portal: 'Updates here appear on the website’s tracking page.', docs: 'Details are read from documents and checked by a person.', warehouse: 'Space and activity in all five branches.', books: 'Shipment costs, invoices and profitability.', collections: 'Outstanding balances and payment matching.', dashboard: 'Sales, margins, receivables and exceptions.' };
  function quoteCalc(w) { const f = D.rates[w.carrier].freight, g = w.sell - f - w.handling, m = w.sell > 0 ? g / w.sell : 0; return html`${dl([['Freight and transport', inr(f)], ['Handling', inr(w.handling)], ['Contribution', inr(g)], ['Margin', pct(m)]])}<p>${g < 0 ? st('This quote loses money', 'bad') : m < .05 ? st('Below the 5% guide', 'warn') : st('Above the 5% guide', 'good')}</p>`; }

  // The real website, scaled down inside the laptop and phone frames
  function live(box) {
    const w = +box.dataset.w, f = document.createElement('iframe'), fit = () => { const k = box.clientWidth / w; f.style.transform = `scale(${k})`; f.style.height = box.clientHeight / k + 'px'; };
    f.style.width = w + 'px'; f.tabIndex = -1; f.inert = true; f.title = 'Website preview'; f.src = '/'; box.append(f); new ResizeObserver(fit).observe(box);
  }

  // ---- Actions
  let timer; const toast = t => { $('#toast').textContent = t; clearTimeout(timer); timer = setTimeout(() => { $('#toast').textContent = ''; }, 3500); };
  // An action returns the message to show once everything is saved, or false when nothing changed.
  const A = {
    logout: async () => { await call('logout', 'POST'); location.assign('/'); return false; },
    reset: async () => { await call('reset', 'POST'); mem('focus', null); mem('last', null); Object.assign(UI, { q: '', status: '', scope: 'all', ship: null, work: null, focus: null }); location.hash = 'overview'; return 'Demo restarted.'; },
    samples: () => {
      if (S.samples) { const ids = DL.filter(d => d.sample).map(d => d.id); ids.forEach(id => delete S.wf[id]); S.extra = S.extra.filter(x => !ids.includes(x.id)); S.sent = S.sent.filter(m => !ids.includes(m.id)); S.bills = S.bills.filter(b => !ids.includes(b.ship)); }
      S.samples = !S.samples; build(); if (!F()) focus(null); return S.samples ? 'Sample data added. It is labelled as sample.' : 'Sample data removed.';
    },
    sel: x => focus(x), open: x => { const [id, to = 'crm'] = x.split('|'); focus(id); location.hash = to; }, status: x => { UI.status = x; }, scope: x => { UI.scope = x; }, ship: x => { UI.ship = x; },
    post: x => { S.posts[x] = 1; }, agent: x => { S.agents[x].status = 'Approved'; }, react: x => { S.react[x] = 1; },
    unquote: () => { const { carrier, handling, sell } = F().quote; UI.work = { carrier, handling, sell }; set(UI.focus, { quote: null }); },
    book: async () => { const d = F(); await shipmentFor(d); await bump(d, 'Closed'); set(d.id, { booked: 1, ...(d.sample ? { ms: 0 } : {}) }); UI.ship = null; return 'Booking created from the quote.'; },
    ms: async () => { const d = F(); await reach(d, (d.ms || 0) + 1); }, msall: async () => { await reach(F(), 6); return 'Shipment delivered.'; },
    match: () => { const d = F(), received = Math.min(D.payment, d.quote.sell); set(d.id, { received }); return `${inr(received)} matched to ${d.id}.`; },
    snooze: x => { set(x, { followAt: inDays(3) }); return 'Reminder moved.'; },
    repeat: () => { const d = F(), id = 'R-' + [...crypto.getRandomValues(new Uint8Array(8))].map(n => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[n % 31]).join(''); S.extra.push({ id, from: d.id, at: new Date().toISOString() }); set(d.id, { repeat: id }); return id + ' created.'; },
    delEnquiry: async x => { await call('enquiries/' + deal(x).eid, 'DELETE'); delete S.wf[x]; S.sent = S.sent.filter(m => m.id !== x); S.extra = S.extra.filter(e => e.from !== x); return 'Enquiry deleted.'; },
    delShip: async x => { await call('shipments/' + encodeURIComponent(x), 'DELETE'); UI.ship = null; return 'Shipment deleted.'; },
    delEvent: async x => { const [ref, id] = x.split('|'); await call(`shipments/${encodeURIComponent(ref)}/events/${id}`, 'DELETE'); return 'Update deleted.'; },
  };
  const FORMS = {
    enquiry: async v => { await call('enquiries/' + v.id, 'PATCH', { status: v.status, note: v.note }); return 'Saved.'; },
    ship: async v => { UI.ship = (await call('shipments', 'POST', v)).ref; return 'Shipment added.'; },
    shipEdit: async ({ ref, ...v }) => { await call('shipments/' + encodeURIComponent(ref), 'PUT', v); return 'Saved.'; },
    event: async ({ ref, ...v }) => { await call(`shipments/${encodeURIComponent(ref)}/events`, 'POST', v); return 'Update added.'; },
    agent: v => { S.agents.push({ name: v.name, status: 'Waiting' }); },
    assign: async ({ id, ...v }) => { await bump(deal(id), 'In progress'); set(id, { ...v, qualified: 1 }); focus(id); return 'Assigned to ' + D.owners[v.branch] + '.'; },
    ai: v => { S.sent.unshift({ ...v, id: UI.focus }); return 'Approved. Nothing was sent.'; },
    quote: v => { set(UI.focus, { quote: { carrier: +v.carrier, freight: D.rates[v.carrier].freight, handling: +v.handling, sell: +v.sell, status: 'submitted' } }); UI.work = null; return 'Sent to the director.'; },
    approve: async () => { const d = F(); await bump(d, 'Quoted'); set(d.id, { quote: { ...d.quote, status: 'approved' }, followAt: inDays(2) }); return 'Quote approved.'; },
    docs: v => set(UI.focus, { docs: +v.w }),
    invoice: () => { const d = F(); set(d.id, { invoiced: 1, dueAt: inDays(30), received: 0 }); S.bills.push({ no: 'BILL-' + d.id, vendor: D.rates[d.quote.carrier].name, amount: d.quote.freight, ship: d.id }); return 'Invoice posted.'; },
    bill: v => { const no = v.no.trim(); if ([...(S.samples ? D.bills : []), ...S.bills].some(b => b.no.toLowerCase() === no.toLowerCase() && b.vendor === v.vendor)) { toast(`Stopped: ${v.vendor} bill ${no} is already recorded.`); return false; } S.bills.push({ no, vendor: v.vendor, amount: +v.amount, ship: UI.focus || 'Not linked' }); return 'Bill saved.'; },
  };

  // Runs one action at a time: do it, save the pipeline if it changed, read everything back, redraw.
  async function run(fn) {
    if (busy) return; busy = true; wrote = false; fail('');
    const was = JSON.stringify(S);
    try {
      const said = await fn(); if (said === false) return;
      if (JSON.stringify(S) !== was) await call('workspace', 'PUT', { version: ver, state: S });
      if (wrote) await load();
      draw(); if (typeof said === 'string') toast(said);
    } catch (x) { await load().catch(() => {}); draw(); fail(x instanceof TypeError ? 'The server is not reachable. Nothing more was saved.' : x.message); scrollTo(0, 0); } finally { busy = false; }
  }
  const fail = m => { $('#err').textContent = m; $('#err').hidden = !m; };

  // ---- Drawing and routing
  const cur = () => { const h = location.hash.slice(1); return V[h] ? h : 'overview'; };
  function draw(moved) {
    const m = cur(), d = F(), info = MODS.flatMap(g => g[1]).find(x => x[0] === m), waiting = W.enquiries.filter(e => e.status === 'New').length; dirty = false;
    if (m === 'enquiry' && picked() && !d) focus(picked().id);
    const link = (id, t) => html`<a href="#${id}" ${yes(m === id, 'aria-current="page"')}>${ic(id)}${t}${id === 'enquiry' && waiting ? html`<b class="n">${waiting}</b>` : ''}</a>`;
    $('#side').innerHTML = html`${link('overview', 'Overview')}${MODS.map(([g, l]) => html`<h2>${g}</h2>${l.map(([id, , t]) => link(id, t))}`)}`;
    $('#about').textContent = demo ? 'Made-up data. Rates and integrations are simulated, and nothing is emailed, paid or booked.' : 'Carrier rates, bank entries and marketing figures are samples, not live connections.';
    const b = $('#mode'); b.hidden = false; b.dataset.act = demo ? 'reset' : 'samples'; b.textContent = demo ? 'Restart demo' : S.samples ? 'Remove sample data' : 'Add sample data'; if (demo) b.dataset.sure = 'Clear and restart?'; else delete b.dataset.sure;
    const now = F(), i = STEPS.findIndex(s => !s[2](now)), nx = STEPS[i], onIt = nx && (nx[1] === m || (!now && ['website', 'ads', 'enquiry', 'overview'].includes(m)));
    $('#trail').innerHTML = !now && (m === 'overview' || !demo) ? '' : html`<div class="trail"><div><p>${now ? html`<b>${now.id}</b> ${now.customer}<br>` : ''}${!nx ? 'The full journey is complete.' : !now ? 'Next: send the first enquiry from the website.' : 'Next: ' + nx[3][0].toLowerCase() + nx[3].slice(1) + '.'}</p>${nx && !onIt ? go(now ? nx[1] : 'ads', now ? 'Go to this step' : 'Start the journey') : ''}</div><ol>${STEPS.map((s, k) => { const ok = s[2](now); return html`<li class="${ok ? 'ok' : k === i ? 'now' : ''}"><a href="#${s[1]}" title="${s[3]}"><i>${ok ? ic('check') : k + 1}</i><span>${s[0]}</span></a></li>`; })}</ol></div>`;
    $('#view').innerHTML = html`${info ? html`<div class="mh">${ic(m)}<div><h1>${info[2]}</h1><p>${LEAD[m]}</p></div>${info[3] ? '' : st('Preview')}</div>` : ''}${V[m]()}`;
    document.querySelectorAll('.live').forEach(live);
    document.title = (info ? info[2] : 'Overview') + ' | Jaguar';
    if (moved) { $('#side').classList.remove('open'); $('#mt').setAttribute('aria-expanded', false); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
  }
  // The director looking at the finished shipment completes that step
  const seen = () => { const d = F(); if (cur() === 'dashboard' && d?.received > 0 && !d.seen) run(() => { set(d.id, { seen: 1 }); }); };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.sure && !b.dataset.armed) { const t = b.textContent; b.dataset.armed = 1; b.textContent = b.dataset.sure; setTimeout(() => { delete b.dataset.armed; if (b.isConnected && b.textContent === b.dataset.sure) b.textContent = t; }, 4000); return; }
    const { act: a, x } = b.dataset; delete b.dataset.armed;
    run(() => A[a](x)).then(() => {
      if (!['sel', 'ship', 'status'].includes(a)) return;
      const box = a === 'ship' ? $('#sdet') : cur() === 'enquiry' && a === 'sel' ? $('#edet') : null;
      if (box && innerWidth <= 940) box.scrollIntoView(); else document.querySelector(`[data-act="${a}"][data-x="${CSS.escape(x)}"]`)?.focus({ preventScroll: true });
    });
  });
  document.addEventListener('submit', e => { const f = e.target; if (!f.dataset.form) return; e.preventDefault(); const v = Object.fromEntries(new FormData(f)); run(() => FORMS[f.dataset.form](v)); });
  document.addEventListener('input', e => {
    if (e.target.id === 'q') { UI.q = e.target.value; $('#chips').innerHTML = chips(); $('#elist').innerHTML = inbox(); $('#edet').innerHTML = enquiryDetail(); return; }
    dirty = true;
    const f = e.target.closest('[data-form=quote]'); if (!f) return;
    const v = Object.fromEntries(new FormData(f)); UI.work = { carrier: +v.carrier, handling: +v.handling || 0, sell: +v.sell || 0 }; $('#calc').innerHTML = quoteCalc(UI.work);
  });
  $('#mt').addEventListener('click', () => $('#mt').setAttribute('aria-expanded', $('#side').classList.toggle('open')));
  addEventListener('hashchange', () => { if (S) { draw(true); seen(); } });

  // New enquiries show up by themselves. A form that is being filled in is left alone.
  setInterval(async () => {
    if (document.hidden || busy || dirty || !S) return;
    busy = true; const had = new Set(W.enquiries.map(e => e.id));
    try { const x = document.activeElement?.id === 'q'; await load(); const n = W.enquiries.filter(e => !had.has(e.id)); if (!dirty && !x && n.length) draw(); if (n.length) toast(`New enquiry from ${n[0].company || n[0].name}.`); } catch { /* try again next time */ } finally { busy = false; }
  }, 20000);

  UI.focus = mem('focus');
  load().then(() => {
    const e = W.enquiries[0]; // newest first
    if (e && (!F() || e.created_at > (mem('last') || ''))) { focus(e.ref); if (cur() === 'enquiry' && e.status === 'New') toast('Enquiry received as ' + e.ref + '.'); }
    if (e) mem('last', e.created_at);
    draw(); seen();
  }).catch(x => fail(x.message));
})();
