// All site copy lives here. Edit this file, then run `npm run build`.
export const company = {
  name: 'Jaguar Shipping & Logistics Pvt. Ltd.',
  short: 'Jaguar Shipping & Logistics',
  tagline: 'We run with time.',
  url: process.env.SITE_URL || 'https://www.jaguarship.com',
  email: 'enquiry@jaguarship.com',
  phone: '(+91-22) 4355 0900',
  tel: '+912243550900',
};

export const offices = [
  { city: 'Mumbai', role: 'Head office', address: '“Meadows” Building, Unit No. 610, 6th Floor, Sahar Plaza Complex, M.V. Road, Andheri East, Mumbai 400 059', phone: '(+91-22) 4355 0900', tel: '+912243550900', fax: '(+91-22) 4355 0904', email: 'enquiry@jaguarship.com', person: 'Mr. Tony Fernandes' },
  { city: 'Ahmedabad', role: 'Branch', address: 'A/7-8, 2nd Floor, Dhanjibhai Complex, near Naranpura Railway Crossing, Naranpura, Ahmedabad 380 013', phone: '(+91-79) 2755 7785', tel: '+917927557785', fax: '(+91-79) 2755 7786', email: 'amd@jaguarship.com', person: 'Mr. Falgun Bhatt' },
  { city: 'Chennai', role: 'Branch', address: '2/52, Mariyados Street, Royapuram, Chennai 600 013', phone: '(+91-44) 4263 2205 / 06', tel: '+914442632205', fax: 'Same as telephone', email: 'chennai@jaguarship.com', person: 'Mr. Syed Basha' },
  { city: 'Delhi', role: 'Branch', address: 'B-72/73, 4th Floor, Rohit House, Vishwakarma Colony, M.B. Road, opp. ICD TKD, New Delhi 110 044', phone: '(+91-11) 2236 8443', tel: '+911122368443', fax: 'Same as telephone', email: 'cs_del@jaguarship.com', person: 'Mr. Rameshwar Kushwaha' },
  { city: 'Kolkata', role: 'Branch', address: '156-A, Lenin Sarani, Kamalalaya Centre, Unit No. 68, Kolkata 700 013', phone: '(+91-33) 4062 7020', tel: '+913340627020', email: 'cs_kolkata@jaguarship.com', person: 'Ms. Papi Mondal' },
];

export const services = [
  {
    slug: 'freight-forwarding', name: 'Freight forwarding', old: 'freight-forwarding.html',
    line: 'One contract and one negotiable document from origin to destination.',
    intro: ['A forwarder stands between you and the carriers. Jaguar issues its own MTO registered bill of lading and works through agents across air, ocean, rail and road, so a single company answers for the whole movement.', 'The volumes we handle let us offer competitive freight rates across multiple locations. Pre-shipment and post-shipment formalities run around the clock, including customs clearance of containerised, break-bulk and project cargo.'],
    listTitle: 'What you get',
    list: ['Single negotiable documents', 'Door-to-door service', 'Solutions built around your own requirements', 'Services covering every part of the supply chain', 'An international partner network that keeps cargo moving', 'Shipping line relationships for priority space and competitive freight', 'Documentation support', 'Partner companies in shipping, warehousing, transport and customs broking'],
    ready: ['Origin and destination', 'Commodity and HS code, if known', 'Weight, dimensions and package count', 'Incoterm on your contract'],
    related: ['sea-freight', 'air-freight', 'customs-clearance'],
  },
  {
    slug: 'sea-freight', name: 'Sea freight', old: 'sea_freight.html',
    line: 'FCL and LCL, inbound and outbound, for general and hazardous cargo.',
    intro: ['With no restriction on size or weight, we handle sea freight from door pick-up through to shipping documents. Our associates guide you through the complexities of international shipping at every step.', 'We book across multiple carriers, which gives you flexible sailing schedules and protects your space during periods of high demand. Shipment tracking and purchase order management are part of the service.'],
    listTitle: 'What we move by sea',
    list: ['Global LCL consolidation, inbound and outbound', 'Full container load (FCL)', 'Worldwide FCL consolidation', 'Multimodal transport by sea, air and road', 'Refrigerated service for perishable products', 'Cargo tracking'],
    ready: ['Port or door addresses at both ends', 'Container type, or volume in CBM for LCL', 'Cargo ready date', 'Temperature, if the cargo is perishable'],
    related: ['freight-forwarding', 'hazardous-cargo', 'customs-clearance'],
  },
  {
    slug: 'air-freight', name: 'Air freight', old: 'air_freight.html',
    line: 'Airport to airport or door to door, when the date cannot move.',
    intro: ['Our airport-to-airport service suits customers with high volumes and time-critical delivery. We work to your schedule and choose the airline that fits the shipment.', 'Operators are available 24 × 7. We regularly handle printed material, electronic equipment, automobile components, and general and perishable cargo.'],
    listTitle: 'Included in the service',
    list: ['Worldwide consolidation', 'Pick-up from the shipper’s warehouse, delivery to the consignee’s door', 'Expediting and vendor management', 'Export clearance at the country of origin', 'Import clearance at the port of discharge', 'In-house export packing', 'Documentation specialists', 'Track and trace', 'Safe handling of general and perishable cargo', 'Door-to-door express products'],
    ready: ['Dimensions of every piece, for chargeable weight', 'Gross weight', 'Deadline at destination', 'Perishable, battery or dangerous goods details'],
    related: ['freight-forwarding', 'value-added-services', 'customs-clearance'],
  },
  {
    slug: 'hazardous-cargo', name: 'Hazardous cargo, ISO and flexi tanks', short: 'Hazardous and tanks', old: 'hazardous_cargo.html',
    line: 'Dangerous goods handled to IMDG, ADR and IATA rules. Bulk liquids in tanks.',
    intro: ['Hazardous cargo needs precautions at every step: classification, packing and re-packing, labelling, storage, transport and delivery. We follow IMO safety regulations throughout, and our sea and air movements comply with IMDG, ADR and IATA regulations.', 'A dedicated team is trained regularly on current regulations. Our ISO and flexi tank division serves exports and imports worldwide, for spot shipments as well as nominated and dedicated ones.'],
    listTitle: 'What we handle',
    list: ['Hazardous cargo by sea, air and surface', 'Classification, packing, re-packing and labelling', 'Liquid, gaseous and powder chemicals in ISO tanks', 'Non-hazardous liquids and food-industry liquids in flexi tanks', 'Spot, nominated and dedicated tank shipments'],
    ready: ['UN number, class and packing group', 'Material Safety Data Sheet (MSDS)', 'Volume and density for liquids', 'Packaging type and count'],
    related: ['sea-freight', 'project-cargo', 'customs-clearance'], flexi: true,
  },
  {
    slug: 'project-cargo', name: 'Project cargo, ODC and heavy lift', short: 'Project cargo and ODC', old: 'project_cargo_odc.html',
    line: 'Plant, machinery and over-dimensional loads, delivered to your site schedule.',
    intro: ['When you are building a plant, mining or drilling, delivery has to meet the project schedule. Our work begins when purchase orders are issued, alongside your purchase team, and ends at your final site location.', 'We plan each facet of the move, from freight evaluation and carrier selection to site surveys and route clearances. That planning saves our clients time and money.'],
    listTitle: 'How we run a project',
    list: ['Freight evaluation and carrier selection', 'Site surveys and route clearances', 'Heavy lifts and low-bed trailers', 'Load securing equipment', 'Open top and flat rack containers', 'Coordination from purchase order to final site'],
    ready: ['Drawings with length, width, height and weight', 'Lifting points and centre of gravity', 'Site address and access limits', 'Project schedule and purchase order dates'],
    related: ['hazardous-cargo', 'customs-clearance', 'warehousing'],
  },
  {
    slug: 'customs-clearance', name: 'Customs clearance', old: 'custom_clearance.html',
    line: 'Import and export clearance, from HSN classification to out of charge.',
    intro: ['Our customs team keeps up with new laws and regulations in India and abroad, and guides you through the process so that your goods clear quickly.', 'We also review purchase orders, contracts, invoices and packing lists before shipment, so the paperwork supports the right classification when it reaches Indian customs.'],
    split: [
      { title: 'Import', list: ['HSN classification and rate of duty', 'Preparation of bills of entry', 'Assessment and customs examination', 'Out of charge, dispatch and delivery to your door'] },
      { title: 'Export', list: ['Shipping bill from your letter of instruction', 'Classification for drawback, DEPB or DEEC', 'Receipt, measurement, weighing, marking and labelling', 'Examination, out of charge and loading by sea or air'] },
    ],
    listTitle: 'Also handled',
    list: ['Carting and receiving goods', 'Registering project contracts with customs, and reconciliation after import', 'Port handling and bonded warehousing', 'Packing advice for economical, safe handling', 'Stuffing and de-stuffing at ports, ICDs and your warehouse'],
    ready: ['Commercial invoice and packing list', 'Purchase order or contract', 'Importer Exporter Code (IEC)', 'Bill of lading or air waybill'],
    related: ['freight-forwarding', 'warehousing', 'project-cargo'],
  },
  {
    slug: 'warehousing', name: 'Warehousing and distribution', short: 'Warehousing', old: 'warehousing_distribution.html',
    line: 'Insured storage in key locations and at ICDs, short or long term.',
    intro: ['We have warehousing space in key locations across the country. We de-consolidate or segregate your merchandise without unnecessary delay, at reasonable rates for both short and long periods.', 'Our warehouse management system gives accurate visibility of inventory and order processing, and can be interfaced with yours.'],
    listTitle: 'What the warehouse does',
    list: ['Storage, consolidation, repacking and labelling', 'Documentation and invoicing', 'Finished goods and spares inventory management', 'Repair and reverse logistics, replacement, re-export and scrapping of spares', 'Entry and exit control checks', 'Private, insured warehouse space', 'Warehouse space at ICDs'],
    ready: ['Commodity and storage conditions', 'Pallet or carton count', 'Expected storage period', 'Inbound and outbound frequency'],
    related: ['value-added-services', 'customs-clearance', 'freight-forwarding'],
  },
  {
    slug: 'value-added-services', name: 'Value added services', old: 'value-added-services.html',
    line: 'Door delivery, exhibition cargo, insurance and switch B/L.',
    intro: ['Four services that sit around the main movement. Take one on its own or add it to a shipment.'],
    sections: [
      { id: 'door-to-door', title: 'Door-to-door delivery', text: 'For customers who want to simplify logistics, reduce cost and lower the risk of loss or damage. One integrated service covers carton labelling, freight and package delivery, so there is no stack of carrier bills to reconcile. An electronic pre-alert lets most shipments clear customs before the aircraft or vessel lands.' },
      { id: 'exhibition-cargo', title: 'Exhibition cargo', text: 'We take corporate exhibitors’ material to international venues, and help foreign companies bring their equipment to exhibitions in India in time for opening.' },
      { id: 'cargo-insurance', title: 'Cargo insurance', text: 'On request, we cover your cargo against transport risk. Our international presence lets us negotiate insurance that is both complete and cost-effective.' },
      { id: 'switch-bl', title: 'Cross-country trading and switch B/L', text: 'When buyer, seller and indentor are in different countries, we arrange cross-country trading and switch bills of lading from any port. We are well versed in the international documentation this needs.' },
    ],
    ready: ['Which of the four services you need', 'Pick-up and delivery addresses', 'Invoice value, for insurance', 'Event dates, for exhibition cargo'],
    related: ['freight-forwarding', 'air-freight', 'warehousing'],
  },
];

export const journey = [
  ['Pick-up and packing', 'Collected from the shipper’s warehouse, packed, marked and labelled.'],
  ['Export customs', 'Shipping bill filed, cargo examined and cleared for loading.'],
  ['Sea or air', 'Space booked with the carrier that fits the shipment.'],
  ['Import customs', 'Bill of entry, duty assessment and out of charge.'],
  ['Delivery', 'To the consignee’s door, or into our warehouse.'],
];

export const finder = [
  { q: 'Boxes or pallets', go: 'sea-freight', a: 'Sea freight, LCL or FCL', d: 'Share a container below roughly 15 CBM, or take your own above it. Use the calculator to see where your cargo lands.' },
  { q: 'Something urgent', go: 'air-freight', a: 'Air freight', d: 'Airport to airport or to the door. Airlines charge on weight or volume, whichever is higher.' },
  { q: 'Liquids in bulk', go: 'hazardous-cargo', a: 'ISO tank or flexi tank', d: 'Flexi tanks of 15 to 24 KL for non-hazardous liquids, ISO tanks for chemicals.' },
  { q: 'Dangerous goods', go: 'hazardous-cargo', a: 'Hazardous cargo', d: 'Have the UN number and MSDS ready. Packing, labelling and transport follow IMDG, ADR or IATA rules.' },
  { q: 'Oversized machinery', go: 'project-cargo', a: 'Project cargo and ODC', d: 'Flat racks, low-bed trailers and heavy lifts, with a route survey before anything moves.' },
  { q: 'Perishables', go: 'sea-freight', a: 'Refrigerated service', d: 'Reefer containers by sea, or air when shelf life is short.' },
  { q: 'Exhibition stands', go: 'value-added-services', a: 'Exhibition cargo', d: 'To a venue abroad or in India, timed to the opening date.' },
];
