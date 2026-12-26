// The full site with sample customers, held in memory only. Nothing here touches the real database.
import { randomBytes } from 'node:crypto';
import { openDb } from './lib/db.js';
import { createApp } from './server.js';
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
export function seed(db) {
  db.addShipment({ ref: 'DEMO-12345', mode: 'Sea, FCL', origin: 'Mumbai (Nhava Sheva)', destination: 'Rotterdam', eta: day(12), customer: 'Sample customer' });
  [[-9, 'Cargo collected', 'Bhiwandi'], [-7, 'Export customs cleared', 'Nhava Sheva'], [-5, 'Loaded on vessel', 'Nhava Sheva'], [-1, 'In transit', 'Arabian Sea']]
    .forEach(([d, status, location]) => db.addEvent('DEMO-12345', { date: day(d), status, location, note: '' }));
}
const db = openDb(':memory:'); seed(db);
const password = process.env.ADMIN_PASSWORD || randomBytes(4).toString('hex'), port = process.env.PORT || 3000;
createApp({ db, env: { ...process.env, ADMIN_PASSWORD: password }, sendMail: null, demo: { seed } }).listen(port, () => console.log(`\nOpen:      http://localhost:${port}\nPassword:  ${password}   (Login button, top right)\n`));
