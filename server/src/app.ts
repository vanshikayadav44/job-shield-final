import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { analyze, parseUrl, extractContacts, type ScanInput, type Analysis } from '../../shared/engine';
import { aiReview, features, liveData } from './services';
import { createStore } from './db';
import { MAX_BYTES, sniff, ocr, pdfText } from './files';

const scrypt = promisify(scryptCb) as (p: string, s: string, n: number) => Promise<Buffer>;
const SECRET = process.env.SESSION_SECRET || randomBytes(32).toString('hex');
const sign = (v: string) => createHmac('sha256', SECRET).update(v).digest('base64url');
const issue = (id: number) => { const v = `${id}.${Date.now() + 7 * 86_400_000}`; return `${v}.${sign(v)}`; };
function userId(req: Request): number | null {
  const [id, exp, mac] = (req.headers.authorization?.replace('Bearer ', '') ?? '').split('.');
  if (!mac || Number(exp) < Date.now()) return null;
  const want = Buffer.from(sign(`${id}.${exp}`)), got = Buffer.from(mac);
  return want.length === got.length && timingSafeEqual(want, got) ? Number(id) : null;
}

const scanSchema = z.object({
  text: z.string().max(20000).optional(),
  company: z.string().max(120).optional(),
  website: z.string().max(500).optional(),
  email: z.union([z.literal(''), z.string().email().max(200)]).optional(),
  link: z.string().max(2000).optional(),
  aiConsent: z.boolean().optional(),
  kind: z.enum(['offer', 'company', 'url', 'screenshot', 'pdf']).default('offer'),
}).refine((d) => d.text?.trim() || d.company?.trim() || d.website?.trim() || d.email || d.link?.trim(), 'Enter something to check.')
  .refine((d) => [d.website, d.link].every((u) => !u?.trim() || parseUrl(u)), 'Enter a valid website address.');
const authSchema = z.object({ email: z.string().email().max(200), password: z.string().min(8).max(200) });

export async function createApp() {
  const store = await createStore();
  const app = express();
  if (process.env.TRUST_PROXY) app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: { directives: {
    'script-src': ["'self'", "'wasm-unsafe-eval'"], 'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'https://fonts.gstatic.com'], 'img-src': ["'self'", 'data:', 'blob:'],
  } } }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 15 * 60_000, limit: 100, standardHeaders: true, legacyHeaders: false }));
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1, fields: 4 } });

  async function run(input: ScanInput, aiConsent: boolean, kind: string, req: Request) {
    const link = input.link?.trim() || extractContacts(input.text ?? '').urls[0] || input.website;
    const live = await liveData(link);
    const analysis: Analysis = analyze(input, live);
    const ai = aiConsent && input.text ? await aiReview(input.text, analysis) : null;
    const uid = userId(req);
    // Store only a short label (company or domain), never the offer itself.
    if (uid) store.addScan(uid, { kind, label: (input.company || (link && parseUrl(link)?.hostname) || 'Untitled check').slice(0, 80), score: analysis.score, level: analysis.level });
    const aiStatus = !input.text ? 'not-applicable' : !features().ai ? 'unavailable' : !aiConsent ? 'no-consent' : ai ? 'ok' : 'failed';
    return { analysis, ai, aiStatus, blocklist: live.blocklist ?? 'unavailable', domainAgeDays: live.domainAgeDays ?? null };
  }

  app.get('/api/health', (_req, res) => { res.json({ ok: true, features: features() }); });

  app.post('/api/scan', async (req, res) => {
    const p = scanSchema.safeParse(req.body);
    if (!p.success) { res.status(400).json({ error: p.error.issues[0].message }); return; }
    const { aiConsent, kind, ...input } = p.data;
    res.json(await run(input, !!aiConsent, kind, req));
  });

  app.post('/api/upload', upload.single('file'), async (req, res) => {
    const file = req.file;
    const type = file && sniff(file.buffer);
    if (!file || !type) { res.status(415).json({ error: 'Upload a PNG, JPG, WEBP or PDF file (maximum 5 MB).' }); return; }
    let text = '';
    try { text = type === 'pdf' ? await pdfText(file.buffer) : await ocr(file.buffer); }
    catch (e) { console.error('Extraction failed:', (e as Error).message); res.status(422).json({ error: 'Could not read this file. Try a clearer image, or paste the text.' }); return; }
    if (!text) { res.status(422).json({ error: 'No readable text found. Scanned PDFs: upload a screenshot of the page instead.' }); return; }
    text = text.slice(0, 20000);
    const result = await run({ text }, req.body.aiConsent === 'true', type === 'pdf' ? 'pdf' : 'screenshot', req);
    res.json({ text, ...result });
  });

  app.post('/api/auth/:mode', rateLimit({ windowMs: 15 * 60_000, limit: 20 }), async (req, res) => {
    const p = authSchema.safeParse(req.body);
    if (!p.success) { res.status(400).json({ error: 'Enter a valid email and a password of at least 8 characters.' }); return; }
    const email = p.data.email.toLowerCase();
    if (req.params.mode === 'register') {
      const salt = randomBytes(16).toString('hex');
      const user = store.createUser(email, `${salt}:${(await scrypt(p.data.password, salt, 64)).toString('hex')}`);
      if (!user) { res.status(409).json({ error: 'This email is already registered.' }); return; }
      res.json({ token: issue(user.id), email }); return;
    }
    if (req.params.mode !== 'login') { res.status(404).json({ error: 'Not found' }); return; }
    const user = store.findUser(email);
    const [salt, hash] = (user?.hash ?? `00:${'0'.repeat(128)}`).split(':');
    const ok = timingSafeEqual(await scrypt(p.data.password, salt, 64), Buffer.from(hash, 'hex'));
    if (!user || !ok) { res.status(401).json({ error: 'Wrong email or password.' }); return; }
    res.json({ token: issue(user.id), email });
  });

  app.get('/api/history', (req, res) => { const id = userId(req); if (!id) { res.status(401).json({ error: 'Sign in first.' }); return; } res.json(store.scans(id)); });
  app.delete('/api/history', (req, res) => { const id = userId(req); if (!id) { res.status(401).json({ error: 'Sign in first.' }); return; } store.clearScans(id); res.json({ ok: true }); });

  app.use('/api', (_req, res) => { res.status(404).json({ error: 'Not found' }); });
  const dist = resolve('dist');
  if (existsSync(dist)) app.use(express.static(dist));
  app.use((err: Error & { code?: string; status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : err.status && err.status < 500 ? err.status : 500;
    if (status === 500) console.error(err.message);
    res.status(status).json({ error: status === 413 ? 'File is larger than 5 MB.' : status === 500 ? 'Something went wrong.' : 'Invalid request.' });
  });
  return app;
}
