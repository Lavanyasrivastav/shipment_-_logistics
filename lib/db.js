import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomInt } from 'node:crypto';

const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0/O, 1/I/L
export const newRef = p => `${p}-${Array.from({ length: 8 }, () => ALPHA[randomInt(ALPHA.length)]).join('')}`;

export function openDb(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL, type TEXT NOT NULL, name TEXT NOT NULL, company TEXT, email TEXT NOT NULL,
      phone TEXT NOT NULL, message TEXT, details TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'New', note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS shipments (
      ref TEXT PRIMARY KEY, mode TEXT NOT NULL, origin TEXT NOT NULL, destination TEXT NOT NULL, eta TEXT, customer TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY, ref TEXT NOT NULL, date TEXT NOT NULL, status TEXT NOT NULL, location TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL, state TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS events_ref ON events(ref);
  `);
  const now = () => new Date().toISOString();
  const events = ref => db.prepare('SELECT id, date, status, location, note FROM events WHERE ref = ? ORDER BY date DESC, id DESC').all(ref);
  return {
    close: () => db.close(),
    // Pipeline progress for the dashboard: quotes, bookings, invoices and payments, keyed by enquiry reference
    workspace() { const w = db.prepare('SELECT version, state FROM workspace').get(); return w ? { version: w.version, state: JSON.parse(w.state) } : { version: 0, state: null }; },
    saveWorkspace(version, state) {
      if (version === 0) return db.prepare('INSERT OR IGNORE INTO workspace VALUES (1, 1, ?)').run(JSON.stringify(state)).changes;
      return db.prepare('UPDATE workspace SET version = version + 1, state = ? WHERE id = 1 AND version = ?').run(JSON.stringify(state), version).changes;
    },
    wipe: () => db.exec('DELETE FROM enquiries; DELETE FROM events; DELETE FROM shipments; DELETE FROM workspace;'),
    addEnquiry(e) {
      const ref = newRef(e.type === 'quote' ? 'Q' : 'E');
      db.prepare('INSERT INTO enquiries (ref,type,name,company,email,phone,message,details,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(ref, e.type, e.name, e.company, e.email, e.phone, e.message, JSON.stringify(e.details), now());
      return ref;
    },
    enquiries: () => db.prepare('SELECT * FROM enquiries ORDER BY id DESC').all().map(r => ({ ...r, details: JSON.parse(r.details) })),
    updateEnquiry: (id, s, n) => db.prepare('UPDATE enquiries SET status = ?, note = ? WHERE id = ?').run(s, n, id).changes,
    deleteEnquiry: id => db.prepare('DELETE FROM enquiries WHERE id = ?').run(id).changes,
    shipments: () => db.prepare('SELECT * FROM shipments ORDER BY created_at DESC').all().map(s => ({ ...s, events: events(s.ref) })),
    shipment(ref) { const s = db.prepare('SELECT * FROM shipments WHERE ref = ? COLLATE NOCASE').get(ref); return s && { ...s, events: events(s.ref) }; },
    addShipment(s) {
      const ref = s.ref || newRef('JSL');
      db.prepare('INSERT INTO shipments VALUES (?,?,?,?,?,?,?)').run(ref, s.mode, s.origin, s.destination, s.eta || null, s.customer, now());
      return ref;
    },
    updateShipment: (ref, s) => db.prepare('UPDATE shipments SET mode=?, origin=?, destination=?, eta=?, customer=? WHERE ref=?').run(s.mode, s.origin, s.destination, s.eta || null, s.customer, ref).changes,
    deleteShipment(ref) { db.prepare('DELETE FROM events WHERE ref = ?').run(ref); return db.prepare('DELETE FROM shipments WHERE ref = ?').run(ref).changes; },
    addEvent: (ref, e) => db.prepare('INSERT INTO events (ref,date,status,location,note) VALUES (?,?,?,?,?)').run(ref, e.date, e.status, e.location, e.note),
    deleteEvent: (ref, id) => db.prepare('DELETE FROM events WHERE ref = ? AND id = ?').run(ref, id).changes,
  };
}
