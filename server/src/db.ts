/** Configurable storage: DB_DRIVER=sqlite (default) or memory. Offer text is never stored. */
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export interface User { id: number; email: string; hash: string }
export interface Scan { id: number; kind: string; label: string; score: number; level: string; createdAt: string }
export interface Store {
  createUser(email: string, hash: string): User | null;
  findUser(email: string): User | null;
  addScan(userId: number, s: Omit<Scan, 'id' | 'createdAt'>): void;
  scans(userId: number): Scan[];
  clearScans(userId: number): void;
}

function memory(): Store {
  const users: User[] = [];
  let scans: (Scan & { userId: number })[] = [];
  return {
    createUser(email, hash) { if (users.some((u) => u.email === email)) return null; const u = { id: users.length + 1, email, hash }; users.push(u); return u; },
    findUser: (email) => users.find((u) => u.email === email) ?? null,
    addScan(userId, s) { scans.push({ ...s, userId, id: scans.length + 1, createdAt: new Date().toISOString() }); },
    scans: (userId) => scans.filter((s) => s.userId === userId).slice(-50).reverse().map(({ userId: _, ...s }) => s),
    clearScans(userId) { scans = scans.filter((s) => s.userId !== userId); },
  };
}

export async function createStore(): Promise<Store> {
  if ((process.env.DB_DRIVER || 'sqlite') === 'memory') return memory();
  const { DatabaseSync } = await import('node:sqlite'); // built into Node 22.13+
  const file = process.env.DB_PATH || 'data/jobshield.db';
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS scans(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, kind TEXT, label TEXT, score INTEGER, level TEXT, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')));`);
  const findUser = (email: string) => (db.prepare('SELECT id,email,hash FROM users WHERE email=?').get(email) as unknown as User) ?? null;
  return {
    findUser,
    createUser(email, hash) { if (findUser(email)) return null; db.prepare('INSERT INTO users(email,hash) VALUES(?,?)').run(email, hash); return findUser(email); },
    addScan(userId, s) { db.prepare('INSERT INTO scans(user_id,kind,label,score,level) VALUES(?,?,?,?,?)').run(userId, s.kind, s.label, s.score, s.level); },
    scans: (userId) => db.prepare('SELECT id,kind,label,score,level,created_at AS createdAt FROM scans WHERE user_id=? ORDER BY id DESC LIMIT 50').all(userId) as unknown as Scan[],
    clearScans(userId) { db.prepare('DELETE FROM scans WHERE user_id=?').run(userId); },
  };
}
