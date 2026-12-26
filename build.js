// Generates the static pages in public/ from src/. Run: npm run build
import { writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { company as co, offices, services, journey, finder } from './src/content.js';
import { icon, small, flexi } from './src/art.js';
import { terms, privacy } from './src/legal.js';

const out = new URL('./public/', import.meta.url);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ver = f => createHash('sha1').update(readFileSync(new URL('assets/' + f, out))).digest('hex').slice(0, 8);
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
const by = Object.fromEntries(services.map(s => [s.slug, s]));
const logo = ['logo.svg', 'logo.png'].find(f => existsSync(new URL('assets/' + f, out)));

const svcPages = ['services.html', ...services.map(x => x.slug + '.html')], coPages = ['about.html', 'contact.html', 'terms.html', 'privacy.html'];
const link = (h, t, a) => `<a href="${h}"${a === h ? ' aria-current="page"' : ''}>${t}</a>`;
const drop = (id, t, on, items, a) => `<div class="drop${on ? ' on' : ''}"><button type="button" aria-expanded="false" aria-controls="${id}">${t} ${small('down')}</button><div class="panel" id="${id}">${items.map(([h, x]) => link(h, esc(x), a)).join('')}</div></div>`;
const navHtml = a => link('quote.html', 'Quotes', a) + link('track.html', 'Tracking', a) + link('calculator.html', 'Calculator', a)
  + drop('m-svc', 'Services', svcPages.includes(a), [['services.html', 'All services'], ...services.map(x => [x.slug + '.html', x.short || x.name])], a)
  + drop('m-co', 'Company', coPages.includes(a), [['about.html', 'About us'], ['contact.html', 'Offices and enquiries'], ['terms.html', 'Terms and conditions'], ['privacy.html', 'Privacy']], a);
const brand = `<a class="brand" href="index.html">${logo ? `<img src="assets/${logo}" alt="" height="46">` : ''}<span><b>Jaguar</b> Shipping &amp; Logistics</span></a>`;

const pages = [];
function page(file, { title, desc, body, ld, noindex }) {
  const full = title ? `${title} | ${co.short}` : `${co.short} | Freight forwarding from India`;
  if (!noindex) pages.push(file);
  writeFileSync(new URL(file, out), `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${co.url}/${file === 'index.html' ? '' : file}">`}
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#00243d">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/titillium-300.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/site.css?v=${ver('site.css')}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
<div class="bar1">${brand}<div class="util"><a href="tel:${co.tel}">${small('phone')}${co.phone}</a><a href="mailto:${co.email}">${small('mail')}Email</a><a href="contact.html#enquiry">${small('help')}Support</a><a href="contact.html">${small('chat')}Contact us</a></div><button class="menu" aria-expanded="false" aria-controls="nav">Menu</button></div>
<div class="bar2" id="nav"><nav aria-label="Main">${navHtml(file)}</nav><div class="logins"><a class="btn ghost" href="login.html">${small('user')}Login</a><a class="btn" href="quote.html">Get a quote</a></div></div>
</div></header>
<main id="main">
${body}
</main>
<footer><div class="wrap foot">
<div><p class="fname">${esc(co.name)}</p><p>${esc(offices[0].address)}</p><p><a href="tel:${co.tel}">${co.phone}</a><br><a href="mailto:${co.email}">${co.email}</a></p></div>
<div><h2>Services</h2><ul>${services.map(s => `<li><a href="${s.slug}.html">${esc(s.short || s.name)}</a></li>`).join('')}</ul></div>
<div><h2>Tools</h2><ul><li><a href="quote.html">Get a quote</a></li><li><a href="track.html">Track a shipment</a></li><li><a href="calculator.html">Cargo calculator</a></li></ul></div>
<div><h2>Company</h2><ul><li><a href="about.html">About us</a></li><li><a href="contact.html">Offices and enquiries</a></li><li><a href="terms.html">Terms and conditions</a></li><li><a href="privacy.html">Privacy</a></li></ul></div>
</div><div class="wrap legal">© ${new Date().getFullYear()} ${esc(co.name)}</div></footer>
<script src="assets/site.js?v=${ver('site.js')}" defer></script>
</body>
</html>
`);
}

const trackForm = id => `<form class="track-form" action="track.html" method="get" role="search"><label for="${id}">Track a shipment</label><div class="join"><input id="${id}" name="ref" required placeholder="Shipment reference" autocomplete="off" maxlength="40"><button>Track</button></div></form>`;
const cta = (t = 'Tell us what you need to move.', p = 'Send the details once. The right office replies with a rate and a plan.') => `<section class="cta"><div class="wrap"><div><h2>${t}</h2><p>${p}</p></div><div class="acts"><a class="btn" href="quote.html">Get a quote</a><a class="btn line" href="tel:${co.tel}">Call ${co.phone}</a></div></div></section>`;

const hero = (h1, lead, extra = '', cls = '') => `<section class="hero ${cls}"><div class="wrap"><h1>${h1}</h1><p>${lead}</p>${extra}</div></section>`;
const areas = [['freight-forwarding', 'Forwarding'], ['sea-freight', 'Sea freight'], ['air-freight', 'Air freight'], ['customs-clearance', 'Customs'], ['warehousing', 'Warehousing']];
const iconRow = `<nav class="areas" aria-label="Main services">${areas.map(([s, t]) => `<a href="${s}.html">${icon(s)}<span>${t}</span></a>`).join('')}</nav>`;
const cards = list => `<div class="cards">${list.map(s => `<a class="card" href="${s.slug}.html">${icon(s.slug)}<h3>${esc(s.short || s.name)}</h3><p>${esc(s.line)}</p><span class="go">Learn more</span></a>`).join('')}</div>`;

// ---------- Home
const tabs = [['quote', 'tag', 'Get a quote'], ['track', 'pin', 'Track'], ['calc', 'calc', 'Calculate'], ['office', 'office', 'Find an office']];
const mini = (id, n, l, ph) => `<div class="f"><label for="${id}">${l}</label><input id="${id}" name="${n}" placeholder="${ph}" maxlength="160"></div>`;
page('index.html', {
  desc: 'Sea and air freight, hazardous and project cargo, customs clearance and warehousing, from offices in Mumbai, Ahmedabad, Chennai, Delhi and Kolkata.',
  ld: { '@context': 'https://schema.org', '@type': 'Organization', name: co.name, url: co.url, email: co.email, telephone: co.tel, address: { '@type': 'PostalAddress', streetAddress: offices[0].address, addressLocality: 'Mumbai', postalCode: '400059', addressCountry: 'IN' } },
  body: `${hero('We run with time', 'General, hazardous and oversized cargo in and out of India, cleared through customs at both ends.', iconRow, 'full')}
<div class="wrap"><section class="tool" aria-label="Quick tools"><div class="tabs" role="tablist">${tabs.map(([k, i, t], n) => `<button role="tab" id="tab-${k}" aria-controls="p-${k}" aria-selected="${!n}"${n ? ' tabindex="-1"' : ''}>${small(i)}${t}</button>`).join('')}</div>
<form id="p-quote" role="tabpanel" aria-labelledby="tab-quote" action="quote.html" method="get"><div class="f"><label for="h-s">Service</label><select id="h-s" name="service">${services.map(s => `<option value="${s.slug}">${esc(s.short || s.name)}</option>`).join('')}</select></div>${mini('h-o', 'origin', 'From', 'City or port')}${mini('h-d', 'destination', 'To', 'City or port')}<button class="btn">Continue</button></form>
<form id="p-track" role="tabpanel" aria-labelledby="tab-track" action="track.html" method="get" hidden><div class="f"><label for="h-r">Shipment reference</label><input id="h-r" name="ref" required maxlength="40" autocomplete="off" placeholder="The reference we gave you at booking"></div><button class="btn">Track</button></form>
<div id="p-calc" role="tabpanel" aria-labelledby="tab-calc" hidden><p>Work out volume, chargeable weight and which container your cargo fits.</p><a class="btn" href="calculator.html">Open the calculator</a></div>
<div id="p-office" role="tabpanel" aria-labelledby="tab-office" hidden><p class="olinks">${offices.map(o => `<a href="contact.html#${o.city.toLowerCase()}">${o.city}</a>`).join('')}</p><a class="btn" href="contact.html">All contacts</a></div></section></div>
<section class="sec"><div class="wrap"><h2 class="mid">Our services</h2>${cards(services)}</div></section>
<section class="sec tint"><div class="wrap finder"><div><h2>What are you shipping?</h2><div class="picks" role="group" aria-label="Cargo type">${finder.map((f, i) => `<button type="button" aria-pressed="${i === 0}" data-i="${i}">${f.q}</button>`).join('')}</div></div>
<div class="answer" aria-live="polite">${finder.map((f, i) => `<div data-a="${i}"${i ? ' hidden' : ''}><h3>${f.a}</h3><p>${f.d}</p><p class="acts"><a class="btn" href="quote.html?service=${f.go}">Quote this</a><a class="more" href="${f.go}.html">Read about ${esc((by[f.go].short || by[f.go].name).toLowerCase().replace('odc', 'ODC'))}</a></p></div>`).join('')}</div></div></section>

<section class="sec"><div class="wrap"><h2>One company from door to door</h2><p class="sub">Every step below can be booked on its own, or handed to us as a whole.</p><ol class="journey">${journey.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol></div></section>

<section class="sec tint"><div class="wrap two"><div><h2>Bulk liquids in a standard box</h2><p>A flexi tank turns an ordinary 20-foot container into a liquid carrier. Ours hold 15 to 24 kilolitres of non-hazardous liquid, including food-industry products, and are made from FDA approved virgin polyethylene.</p><p>For chemicals, gases and powders we run ISO tanks, handled to IMDG, ADR and IATA rules.</p><p><a class="more" href="hazardous-cargo.html">Hazardous cargo, ISO and flexi tanks</a></p></div><div class="draw">${flexi}</div></div></section>

<section class="sec dark"><div class="wrap two"><blockquote><p>Jaguar’s global network, along with our local support, is our strength in delivering the optimum solution to our clients.</p><footer>From the management’s desk</footer></blockquote><div><h2>Five offices in India</h2><ul class="cities">${offices.map(o => `<li><a href="contact.html#${o.city.toLowerCase()}">${o.city}</a><a href="tel:${o.tel}">${o.phone}</a></li>`).join('')}</ul></div></div></section>
${cta()}`,
});

// ---------- Services
page('services.html', {
  title: 'Services', desc: 'All Jaguar services: forwarding, sea and air freight, hazardous cargo, project cargo, customs, warehousing and value added services.',
  body: `${hero('Services', 'Book one, or let us run the whole chain under a single document.', iconRow, 'full')}<div class="wrap over">${cards(services)}</div>${cta()}`,
});
for (const s of services) page(`${s.slug}.html`, {
  title: s.name, desc: s.line,
  ld: { '@context': 'https://schema.org', '@type': 'Service', name: s.name, description: s.line, areaServed: 'Worldwide', provider: { '@type': 'Organization', name: co.name, url: co.url } },
  body: `${hero(esc(s.name), esc(s.line), `<div class="one">${icon(s.slug)}</div>`)}
<section class="sec"><div class="wrap body"><div class="prose">${s.intro.map(p => `<p>${esc(p)}</p>`).join('')}
${s.split ? `<div class="split">${s.split.map(x => `<div><h2>${x.title}</h2><ul class="ticks">${li(x.list)}</ul></div>`).join('')}</div>` : ''}
${s.list ? `<h2>${s.listTitle}</h2><ul class="ticks">${li(s.list)}</ul>` : ''}
${s.sections ? s.sections.map(x => `<h2 id="${x.id}">${esc(x.title)}</h2><p>${esc(x.text)}</p>`).join('') : ''}
${s.flexi ? `<h2>Flexi tank specification</h2><div class="draw">${flexi}</div><table><tbody><tr><th>Capacity</th><td>15 KL to 24 KL</td></tr><tr><th>Construction</th><td>4-ply virgin polyethylene, FDA approved</td></tr><tr><th>Outlet valve</th><td>3 in, reducible to 2 in or 2½ in</td></tr><tr><th>Fits</th><td>20-foot dry container</td></tr><tr><th>Suitable for</th><td>Non-hazardous liquids and chemicals, food-industry liquids</td></tr></tbody></table>` : ''}
</div>
<aside><h2>Have ready for a quote</h2><ul>${li(s.ready)}</ul><a class="btn" href="quote.html?service=${s.slug}">Quote this service</a><p>or call <a href="tel:${co.tel}">${co.phone}</a></p></aside></div></section>
<section class="sec tint"><div class="wrap"><h2>Often booked together</h2>${cards(s.related.map(r => by[r]))}</div></section>`,
});

// ---------- About
page('about.html', {
  title: 'About us', desc: 'Jaguar Shipping & Logistics is a Mumbai-headquartered freight and logistics company handling hazardous and general cargo worldwide.',
  body: `${hero('A Mumbai freight company with a worldwide network', 'We help exporters and importers grow their international trade, and we make the logistics simple.')}
<section class="sec"><div class="wrap body"><div class="prose"><p>Jaguar Shipping &amp; Logistics is headquartered in India’s business capital and works through a settled network across India and abroad. We specialise in hazardous and general cargo: global LCL consolidation, FCL forwarding, ISO and flexi tanks, cross-country trading, buyer’s consolidation, and project and over-dimensional cargo in open top, flat rack and reefer containers.</p><p>It takes a minute of mismanagement to lose excellence, and decades of perseverance to regain it. We have worked with that difference in mind for years, as an export and import logistics partner our customers can rely on.</p>
<div class="split"><div><h2>Vision</h2><p>To provide professionally managed one-stop global logistics with reliability, commitment and dedication, maintaining and improving the quality of service at realistic cost, with customer satisfaction as the prime focus.</p></div><div><h2>Mission</h2><p>To provide superior service through clear, concise two-way communication. We build relationships by being flexible enough to meet our customers’ changing needs.</p></div></div>
<h2>From the management’s desk</h2><p>Our business is customer-centric. The organisation can grow only if we empower our employees and give them space to develop into effective leaders. Our services are integrated into our clients’ businesses, and we function as an external partner for their internal processes.</p><p>We want our employees to be satisfied with their growth here, and our partners and vendors to grow with us. We believe in good process, and in information technology as the great enabler: our systems let clients see detailed information about their goods as they move.</p><p>Clients also use our network to reduce their own investment in infrastructure, in India and abroad, which leaves them more time to concentrate on their business.</p></div>
<aside><h2>At a glance</h2><ul><li>Head office in Andheri East, Mumbai</li><li>Branches in Ahmedabad, Chennai, Delhi and Kolkata</li><li>Own MTO registered bill of lading</li><li>Hazardous cargo to IMDG, ADR and IATA regulations</li></ul><a class="btn" href="contact.html">Find an office</a></aside></div></section>${cta()}`,
});

// ---------- Contact
const field = (n, l, a = '', req = false, wide = false) => `<div class="f${wide ? ' wide' : ''}"><label for="${n}">${l}${req ? '' : ' <i>optional</i>'}</label><input id="${n}" name="${n}" ${a}${req ? ' required' : ''}></div>`;
const area = (n, l, req, hint = '') => `<div class="f wide"><label for="${n}">${l}${req ? '' : ' <i>optional</i>'}</label><textarea id="${n}" name="${n}" rows="5" maxlength="4000"${req ? ' required' : ''}></textarea>${hint ? `<small>${hint}</small>` : ''}</div>`;
const trap = `<div class="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>`;
const person = () => field('name', 'Your name', 'autocomplete="name" maxlength="120"', true) + field('company', 'Company', 'autocomplete="organization" maxlength="160"') + field('email', 'Email', 'type="email" autocomplete="email" maxlength="200"', true) + field('phone', 'Phone', 'type="tel" autocomplete="tel" maxlength="40"', true);
const consent = `<p class="note">We use these details only to answer you. See <a href="privacy.html">Privacy</a>.</p>`;
page('contact.html', {
  title: 'Offices and enquiries', desc: 'Addresses, phone numbers and contacts for Jaguar offices in Mumbai, Ahmedabad, Chennai, Delhi and Kolkata, with an enquiry form.',
  body: `${hero('Offices and enquiries', 'Call the office nearest your cargo, or write to us below.')}
<section class="sec"><div class="wrap offices">${offices.map(o => `<article id="${o.city.toLowerCase()}"><h2>${o.city}${o.role === 'Head office' ? ' <span>Head office</span>' : ''}</h2><address>${esc(o.address)}</address><dl><dt>Contact</dt><dd>${o.person}</dd><dt>Phone</dt><dd><a href="tel:${o.tel}">${o.phone}</a></dd>${o.fax ? `<dt>Fax</dt><dd>${o.fax}</dd>` : ''}<dt>Email</dt><dd><a href="mailto:${o.email}">${o.email}</a></dd></dl><a class="more" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(o.address.replace(/[“”]/g, ''))}" target="_blank" rel="noopener">Open in Maps</a></article>`).join('')}</div></section>
<section class="sec tint" id="enquiry"><div class="wrap narrow"><h2>Send an enquiry</h2><form class="form" data-api="enquiry" novalidate><input type="hidden" name="type" value="enquiry">${trap}${person()}<div class="f wide"><label for="office">Office</label><select id="office" name="office">${offices.map(o => `<option>${o.city}</option>`).join('')}</select></div>${area('message', 'What would you like to know?', true)}<div class="wide">${consent}<button class="btn">Send enquiry</button><p class="err" role="alert" hidden></p></div></form></div></section>`,
});

// ---------- Quote
page('quote.html', {
  title: 'Get a quote', desc: 'Request a freight, customs or warehousing quote from Jaguar Shipping & Logistics.',
  body: `${hero('Get a quote', 'Three short steps. Leave blank anything you do not know yet.')}
<section class="sec"><div class="wrap narrow"><form class="form steps" data-api="enquiry" novalidate><input type="hidden" name="type" value="quote">${trap}
<ol class="prog" aria-hidden="true"><li>Service</li><li>Cargo and route</li><li>Your details</li></ol>
<fieldset data-step><legend>Which service do you need?</legend><div class="wide radios">${services.map(s => `<label><input type="radio" name="service" value="${s.slug}" required><span class="pic">${icon(s.slug)}</span><span>${esc(s.short || s.name)}</span></label>`).join('')}</div></fieldset>
<fieldset data-step><legend>What is moving, and where?</legend>${field('origin', 'From', 'placeholder="City, port or PIN code" maxlength="160"', true)}${field('destination', 'To', 'placeholder="City, port or PIN code" maxlength="160"', true)}${field('commodity', 'Commodity', 'maxlength="200"', true)}${field('ready_date', 'Cargo ready date', 'type="date"')}${field('weight', 'Gross weight (kg)', 'type="number" min="0" step="any" inputmode="decimal"')}${field('volume', 'Volume (CBM)', 'type="number" min="0" step="any" inputmode="decimal"')}
<div class="f"><label for="incoterm">Incoterm <i>optional</i></label><select id="incoterm" name="incoterm"><option value="">Not sure</option>${['EXW', 'FCA', 'FAS', 'FOB', 'CFR', 'CIF', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'].map(x => `<option>${x}</option>`).join('')}</select></div>
<div class="f"><label for="packages">Packages <i>optional</i></label><input id="packages" name="packages" placeholder="e.g. 12 pallets" maxlength="200"></div>
<div class="wide sub-f" data-for="hazardous-cargo">${field('un_number', 'UN number', 'placeholder="UN 1263" maxlength="40"')}${field('hazard_class', 'Class and packing group', 'maxlength="60"')}</div>
<div class="wide sub-f" data-for="project-cargo">${field('largest_piece', 'Largest piece, L × W × H (m)', 'maxlength="80"')}${field('heaviest_piece', 'Heaviest piece (tonnes)', 'maxlength="40"')}</div>
<div class="wide sub-f" data-for="sea-freight air-freight">${field('temperature', 'Temperature, if perishable (°C)', 'maxlength="40"')}</div>
<div class="wide sub-f" data-for="warehousing">${field('storage_period', 'Storage period', 'maxlength="80"')}</div></fieldset>
<fieldset data-step><legend>Where should we send the rate?</legend>${person()}${area('message', 'Anything else we should know?', false)}<div class="wide">${consent}</div></fieldset>
<div class="wide stepnav"><button type="button" class="btn line" data-back>Back</button><button type="button" class="btn" data-next>Continue</button><button class="btn" data-send>Request quote</button><p class="err" role="alert" hidden></p></div></form></div></section>`,
});

// ---------- Tracking
page('track.html', {
  title: 'Track a shipment', desc: 'Check the latest status of a shipment handled by Jaguar Shipping & Logistics.',
  body: `${hero('Track a shipment', 'Enter the reference we gave you when the shipment was booked.', trackForm('t2'))}<section class="sec"><div class="wrap" id="track-out" aria-live="polite"><p class="sub">No reference to hand? Call <a href="tel:${co.tel}">${co.phone}</a> with your bill of lading or invoice number.</p></div></section>`,
});

// ---------- Calculator
page('calculator.html', {
  title: 'Cargo calculator', desc: 'Work out cargo volume in CBM, air chargeable weight, LCL freight tonnes and which container fits.',
  body: `${hero('Cargo calculator', 'Volume, chargeable weight and container fit, worked out as you type.')}
<section class="sec"><div class="wrap calc"><div><div class="unit" role="group" aria-label="Units"><button type="button" data-unit="cm" aria-pressed="true">Centimetres</button><button type="button" data-unit="in" aria-pressed="false">Inches</button></div>
<div class="tbl"><table id="rows"><thead><tr><th>Length</th><th>Width</th><th>Height</th><th>Pieces</th><th>Kg each</th><th><span class="vh">Remove</span></th></tr></thead><tbody></tbody></table></div><button type="button" class="btn line" id="add">Add another size</button></div>
<div class="res" aria-live="polite"><div class="hold"><div id="fill"></div><span id="fit"></span></div><dl><dt>Volume</dt><dd id="r-cbm"></dd><dt>Gross weight</dt><dd id="r-kg"></dd><dt>Air chargeable weight</dt><dd id="r-air"></dd><dt>LCL freight tonnes (W/M)</dt><dd id="r-wm"></dd></dl><p id="advice"></p><a class="btn" id="toquote" href="quote.html">Quote this cargo</a></div></div>
<div class="wrap"><p class="note">Air volume weight uses 6,000 cm³ per kg. LCL uses 1 CBM or 1,000 kg, whichever is greater. Container fit assumes usable loads of 28 CBM (20 ft), 58 CBM (40 ft) and 68 CBM (40 ft high cube). Carriers may apply different rules, so treat these as a guide.</p></div></section>`,
});

for (const [f, t, d, html] of [['terms.html', 'Terms and conditions', 'Terms and conditions of access to the Jaguar Shipping & Logistics website.', terms], ['privacy.html', 'Privacy', 'What this website collects and why.', privacy]])
  page(f, { title: t, desc: d, body: `${hero(t, esc(d))}<section class="sec"><div class="wrap prose">${html}</div></section>` });
page('404.html', { title: 'Page not found', noindex: true, desc: 'Page not found', body: `${hero('This page has moved or never existed', 'Try <a href="services.html">services</a>, <a href="track.html">tracking</a> or the <a href="index.html">home page</a>.')}` });

writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p => `<url><loc>${co.url}/${p === 'index.html' ? '' : p}</loc></url>`).join('')}</urlset>\n`);
writeFileSync(new URL('robots.txt', out), `User-agent: *\nDisallow: /dashboard\nDisallow: /login.html\nDisallow: /api/\nSitemap: ${co.url}/sitemap.xml\n`);
console.log(`Built ${pages.length + 1} pages`);
