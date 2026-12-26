// Invented figures: simulated rates, bank entry and marketing numbers, and the optional sample customers.
window.SAMPLE = {
  branches: ['Mumbai', 'Ahmedabad', 'Chennai', 'Delhi', 'Kolkata'],
  owners: { Mumbai: 'Sales user A', Ahmedabad: 'Sales user B', Chennai: 'Sales user C', Delhi: 'Sales user D', Kolkata: 'Sales user E' },
  milestones: ['Cargo collected', 'Export customs cleared', 'Loaded on vessel', 'In transit', 'Import customs cleared', 'Delivered'],
  rates: [
    { name: 'Sample carrier A', freight: 150000, days: 26, note: 'Weekly sailing' },
    { name: 'Sample carrier B', freight: 144000, days: 38, note: 'One transhipment' },
    { name: 'Sample carrier C', freight: 163000, days: 21, note: 'Fastest' },
  ],
  handling: 8000, sell: 180000, payment: 100000,
  // Other fictional customers, so the pipeline and dashboard have something to compare with. age and due are in days from today.
  others: [
    { id: 'JD-0994', customer: 'Sample Chemicals', contact: 'Contact 1', source: 'Google Ads', branch: 'Mumbai', service: 'hazardous-cargo', origin: 'Vapi', destination: 'Antwerp', commodity: 'Resin, UN 1866', age: 48, qualified: 1, quote: { carrier: 0, freight: 196000, handling: 12000, sell: 240000, status: 'approved' }, booked: 1, ms: 6, invoiced: 1, due: -3, received: 240000 },
    { id: 'JD-0995', customer: 'Sample Pharma', contact: 'Contact 2', source: 'LinkedIn', branch: 'Ahmedabad', service: 'air-freight', origin: 'Ahmedabad', destination: 'Dubai', commodity: 'Packaging', age: 41, qualified: 1, quote: { carrier: 1, freight: 108000, handling: 6000, sell: 132000, status: 'approved' }, booked: 1, ms: 6, invoiced: 1, due: -12, received: 60000 },
    { id: 'JD-0996', customer: 'Sample Traders', contact: 'Contact 3', source: 'Agent referral', branch: 'Mumbai', service: 'sea-freight', origin: 'Mumbai', destination: 'Mombasa', commodity: 'Hand tools', age: 36, qualified: 1, quote: { carrier: 1, freight: 88000, handling: 4000, sell: 95000, status: 'approved' }, booked: 1, ms: 6, invoiced: 1, due: -5, received: 0 },
    { id: 'JD-0997', customer: 'Sample Exhibitions', contact: 'Contact 4', source: 'Website search', branch: 'Delhi', service: 'value-added-services', origin: 'Delhi', destination: 'Milan', commodity: 'Exhibition stand', age: 9, qualified: 1, quote: { carrier: 0, freight: 92000, handling: 9000, sell: 118000, status: 'approved' }, follow: -4 },
    { id: 'JD-0998', customer: 'Sample Construction', contact: 'Contact 5', source: 'Website search', branch: 'Chennai', service: 'project-cargo', origin: 'Shanghai', destination: 'Chennai', commodity: 'Crane sections', age: 6, qualified: 1, quote: { carrier: 2, freight: 410000, handling: 38000, sell: 520000, status: 'submitted' }, follow: 1 },
    { id: 'JD-0999', customer: 'Sample Importers', contact: 'Contact 6', source: 'Google Ads', branch: 'Kolkata', service: 'customs-clearance', origin: 'Singapore', destination: 'Kolkata', commodity: 'Electronics', age: 2 },
  ],
  agents: [{ name: 'Sample Agent, Hamburg', status: 'Approved' }],
  bills: [{ no: 'SCA-7781', vendor: 'Sample carrier A', amount: 196000, ship: 'JD-0994' }, { no: 'SCB-2210', vendor: 'Sample carrier B', amount: 108000, ship: 'JD-0995' }],
  ads: { spend: { 'Google Ads': 24000, LinkedIn: 15000 } },
  search: [['Freight forwarder Mumbai', 'freight-forwarding.html', 420, 31], ['Hazardous cargo shipping India', 'hazardous-cargo.html', 260, 24], ['Flexi tank supplier India', 'hazardous-cargo.html', 190, 22], ['ODC transport company', 'project-cargo.html', 170, 12], ['Customs clearance agent Chennai', 'customs-clearance.html', 140, 9]],
  industries: [['Chemicals', 'hazardous-cargo', 'Class, packing and tank choice for chemical exporters'], ['Pharmaceuticals', 'air-freight', 'Temperature and deadline planning for pharma shippers'], ['Engineering', 'project-cargo', 'Moving machinery that does not fit a standard container'], ['Manufacturing', 'sea-freight', 'LCL or FCL: a guide for regular exporters'], ['Construction', 'project-cargo', 'Route surveys for oversized site deliveries'], ['Import and export', 'customs-clearance', 'Paperwork that keeps a shipment out of queries']],
  past: [['Sample Textiles', 'Mumbai to Colombo', 94, true], ['Sample Ceramics', 'Ahmedabad to Muscat', 120, true], ['Sample Foods', 'Chennai to Jeddah', 76, false]],
  stock: { Mumbai: [310, 420], Ahmedabad: [120, 200], Chennai: [205, 240], Delhi: [90, 260], Kolkata: [64, 150] },
};
