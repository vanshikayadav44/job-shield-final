import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import { analyze, analyzeUrl } from '../shared/engine';
import { SAMPLES } from '../shared/samples';
import { createApp } from '../server/src/app';

const s = (id: string) => analyze(SAMPLES.find((x) => x.id === id)!.input);

describe('engine', () => {
  it('rates every demo scenario medium or high', () => {
    for (const x of SAMPLES) expect(analyze(x.input).level, x.id).not.toBe('low');
    expect(s('fee').level).toBe('high');
    expect(s('look').findings.map((f) => f.id)).toContain('lookalike');
    expect(s('gmail').findings.map((f) => f.id)).toContain('freemail');
  });
  it('never exceeds 100', () => expect(analyze({ ...SAMPLES[4].input, text: SAMPLES.map((x) => x.input.text).join(' ') }).score).toBeLessThanOrEqual(100));
  it('ignores negated warnings', () => {
    for (const text of ['We do not charge any registration fee.', 'There is no security deposit.', 'Never share your OTP with anyone.', 'कोई पंजीकरण शुल्क नहीं है।'])
      expect(analyze({ text }).score, text).toBe(0);
  });
  it('detects Hindi fee requests', () => expect(analyze({ text: 'कृपया तुरंत पंजीकरण शुल्क जमा करें' }).score).toBeGreaterThanOrEqual(45));
  it('accepts a matching company', () => expect(analyze({ company: 'Infosys', website: 'https://www.infosys.com', email: 'hr@infosys.com' }).score).toBe(0));
  it('does not flag real brand or government domains', () => {
    for (const u of ['https://www.infosys.com/careers', 'https://hssc.gov.in', 'https://amazon.jobs', 'https://ssc.gov.in']) expect(analyzeUrl(u), u).toEqual([]);
  });
  it('flags imitations', () => {
    for (const u of ['https://infosys-careers.com', 'https://arnazon.in', 'https://g00gle.com']) expect(analyzeUrl(u).map((f) => f.id), u).toContain('lookalike');
  });
});

describe('api', () => {
  let server: Server, base: string;
  beforeAll(async () => {
    Object.assign(process.env, { DB_DRIVER: 'memory', DOMAIN_LOOKUP: 'off' });
    delete process.env.ANTHROPIC_API_KEY; delete process.env.SAFE_BROWSING_API_KEY;
    server = (await createApp()).listen(0);
    base = `http://localhost:${(server.address() as { port: number }).port}/api`;
  });
  afterAll(() => { server.close(); });
  const post = (path: string, body: unknown, headers = {}) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

  it('scans and reports unavailable services honestly', async () => {
    const r = await (await post('/scan', { text: SAMPLES[0].input.text, aiConsent: true })).json();
    expect(r.analysis.level).toBe('high'); expect(r.aiStatus).toBe('unavailable'); expect(r.blocklist).toBe('unavailable');
  });
  it('validates input', async () => {
    expect((await post('/scan', {})).status).toBe(400);
    expect((await post('/scan', { link: 'not a url' })).status).toBe(400);
  });
  it('rejects disguised files and reads a real PDF', async () => {
    const send = (bytes: string, name: string) => { const f = new FormData(); f.append('file', new Blob([bytes]), name); return fetch(base + '/upload', { method: 'POST', body: f }); };
    expect((await send('MZ executable', 'offer.pdf')).status).toBe(415);
    const stream = 'BT /F1 12 Tf 20 100 Td (Pay the registration fee of Rs 999 immediately) Tj ET';
    const pdf = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length ${stream.length}>>stream\n${stream}\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF`;
    const r = await (await send(pdf, 'offer.pdf')).json();
    expect(r.text).toContain('registration fee'); expect(r.analysis.score).toBeGreaterThanOrEqual(45);
  });
  it('keeps history per signed-in user', async () => {
    expect((await fetch(base + '/history')).status).toBe(401);
    const { token } = await (await post('/auth/register', { email: 'a@test.example', password: 'longpassword' })).json();
    const auth = { authorization: `Bearer ${token}` };
    await post('/scan', { company: 'Acme', email: 'x@gmail.com' }, auth);
    expect(await (await fetch(base + '/history', { headers: auth })).json()).toHaveLength(1);
    expect((await post('/auth/login', { email: 'a@test.example', password: 'wrongpassword' })).status).toBe(401);
  });
});
