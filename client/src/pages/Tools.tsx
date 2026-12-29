import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FileSearch, Building2, Link2, ImageUp, FileUp, Loader2, ShieldAlert, UploadCloud, FlaskConical } from 'lucide-react';
import { emailDomain, parseUrl, type ScanInput } from '../../../shared/engine';
import { SAMPLES, type Sample } from '../../../shared/samples';
import { useApp, store, errorText, type Result } from '../lib/app';
import { scan, scanFile } from '../lib/scan';
import { Card, Label, Page, Ext } from '../components/ui';
import { Results } from '../components/Results';

/** Sample picked on another page (e.g. the home page) is picked up here. */
export function useRunSample() {
  const { go } = useApp();
  return (s: Sample) => { store.set('pending', s.id); if (location.hash === '#' + s.page) dispatchEvent(new Event('js-sample')); else go(s.page); };
}
export function SampleBar({ pages }: { pages?: string[] }) {
  const { L } = useApp();
  const run = useRunSample();
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="flex items-center gap-1 text-muted"><FlaskConical size={15} />{L('Try a sample (fictitious):', 'नमूना आज़माएँ (काल्पनिक):')}</span>
      {SAMPLES.filter((s) => !pages || pages.includes(s.page)).map((s) => <button type="button" key={s.id} className="btn btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => run(s)}>{L(s.en, s.hi)}</button>)}
    </div>
  );
}

type Field = keyof ScanInput;
const FIELDS: Record<Field, [string, string, string]> = {
  text: ['Job description, offer, HR email or message', 'नौकरी विवरण, ऑफ़र, HR ईमेल या संदेश', 'Paste the full message here…'],
  company: ['Company name', 'कंपनी का नाम', 'e.g. Northwind Technologies'],
  website: ['Official company website (find it yourself)', 'कंपनी की आधिकारिक वेबसाइट (खुद खोजें)', 'https://company.com'],
  email: ['Recruiter / HR email', 'भर्तीकर्ता / HR ईमेल', 'hr@company.com'],
  link: ['Link you received', 'आपको मिला लिंक', 'https://…'],
};

function ScanForm({ kind, fields, required, button }: { kind: Result['kind']; fields: Field[]; required: Field[]; button: [string, string] }) {
  const { L, lang, server, setResult, result, page } = useApp();
  const [form, setForm] = useState<ScanInput>({});
  const [errors, setErrors] = useState<Partial<Record<Field | 'all', string>>>({});
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [mine, setMine] = useState<Result | null>(result?.kind === kind ? result : null);

  async function run(input: ScanInput) {
    setBusy(true); setErrors({}); setMine(null);
    try { const r = await scan(input, kind, !!server, consent); setMine(r); setResult(r); }
    catch (e) { setErrors({ all: (e as Error).message }); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    const load = () => {
      const s = SAMPLES.find((x) => x.id === store.get('pending', ''));
      if (s && s.page === page) { store.set('pending', ''); setForm(s.input); run(s.input); }
    };
    if (server !== undefined) load();
    addEventListener('js-sample', load);
    return () => removeEventListener('js-sample', load);
  }, [server === undefined]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const err: typeof errors = {};
    for (const f of required) if (!form[f]?.trim()) err[f] = L('This field is required.', 'यह भरना ज़रूरी है।');
    if (form.text && form.text.trim().length < 20) err.text = L('Paste at least 20 characters.', 'कम से कम 20 अक्षर पेस्ट करें।');
    if (form.email && !emailDomain(form.email)) err.email = L('Enter a valid email address.', 'सही ईमेल पता लिखें।');
    for (const f of ['website', 'link'] as const) if (form[f] && !parseUrl(form[f]!)) err[f] = L('Enter a valid web address.', 'सही वेब पता लिखें।');
    if (!Object.keys(err).length && !fields.some((f) => form[f]?.trim())) err.all = L('Enter something to check.', 'जाँच के लिए कुछ भरें।');
    setErrors(err);
    if (!Object.keys(err).length) run(form);
  }

  return (
    <>
      <Card>
        <form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-2">
          {fields.map((f) => (
            <div key={f} className={f === 'text' || (f === 'link' && fields[0] === 'link') ? 'md:col-span-2' : ''}>
              <Label label={L(FIELDS[f][0], FIELDS[f][1]) + (required.includes(f) ? ' *' : '')} error={errors[f]}>
                {f === 'text'
                  ? <textarea id="f-text" className="field min-h-44" maxLength={20000} placeholder={FIELDS[f][2]} value={form.text ?? ''} onChange={(e) => setForm({ ...form, text: e.target.value })} />
                  : <input id={'f-' + f} className="field" maxLength={f === 'link' ? 2000 : 200} placeholder={FIELDS[f][2]} value={form[f] ?? ''} onChange={(e) => setForm({ ...form, [f]: e.target.value })} />}
              </Label>
            </div>
          ))}
          {server?.ai && fields.includes('text') && <Consent value={consent} set={setConsent} />}
          <div className="flex flex-wrap items-center gap-3 md:col-span-2">
            <button className="btn btn-primary" disabled={busy || server === undefined}>{busy ? <Loader2 className="animate-spin" size={18} /> : <ShieldAlert size={18} />}{busy ? L('Checking…', 'जाँच हो रही है…') : L(...button)}</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setForm({}); setErrors({}); setMine(null); }}>{L('Clear', 'साफ़ करें')}</button>
            {errors.all && <span role="alert" className="text-rose-300">{errorText(errors.all, lang)}</span>}
          </div>
        </form>
      </Card>
      <div className="mt-4"><SampleBar pages={[page]} /></div>
      {mine ? <Results result={mine} /> : !busy && <p className="mt-10 text-center text-muted">{L('No result yet. Your risk score and reasons will appear here.', 'अभी कोई परिणाम नहीं। जोखिम स्कोर और कारण यहाँ दिखेंगे।')}</p>}
    </>
  );
}

function Consent({ value, set }: { value: boolean; set(v: boolean): void }) {
  const { L } = useApp();
  return (
    <label className="flex items-start gap-2 text-sm text-muted md:col-span-2">
      <input type="checkbox" className="mt-1 accent-cyan-400" checked={value} onChange={(e) => set(e.target.checked)} />
      {L('Also run AI review. I agree to send this text to an external AI service (ID, card, account and phone numbers are masked first).', 'AI समीक्षा भी करें। मैं यह टेक्स्ट बाहरी AI सेवा को भेजने की सहमति देता/देती हूँ (पहचान, कार्ड, खाता और फ़ोन नंबर पहले छिपाए जाते हैं)।')}
    </label>
  );
}

export function Checker() {
  const { L } = useApp();
  return (
    <Page icon={<FileSearch size={28} />} title={L('Job Offer Checker', 'जॉब ऑफ़र जाँच')} sub={L('Paste an offer or message. Get a score and the exact reasons.', 'ऑफ़र या संदेश पेस्ट करें। स्कोर और सटीक कारण पाएँ।')}>
      <ScanForm kind="offer" fields={['text', 'company', 'website', 'email', 'link']} required={['text']} button={['Analyse offer', 'ऑफ़र जाँचें']} />
    </Page>
  );
}
export function Company() {
  const { L } = useApp();
  return (
    <Page icon={<Building2 size={28} />} title={L('Company Cross-Check', 'कंपनी क्रॉस-चेक')} sub={L('Do the company name, website and recruiter email actually belong together?', 'क्या कंपनी का नाम, वेबसाइट और भर्तीकर्ता का ईमेल वाकई एक-दूसरे से जुड़े हैं?')}>
      <Card className="mb-4 !border-cyan/40 text-sm">
        {L('Important: take the official website from your own search, not from the message. This compares spellings and domains; it does not check a company registry. Confirm registration on the ', 'ज़रूरी: आधिकारिक वेबसाइट संदेश से नहीं, अपनी खोज से लें। यह वर्तनी और डोमेन की तुलना करता है; कंपनी रजिस्ट्री नहीं जाँचता। पंजीकरण यहाँ जाँचें: ')}<Ext href="https://www.mca.gov.in/">MCA portal</Ext>
      </Card>
      <ScanForm kind="company" fields={['company', 'website', 'email', 'link']} required={['company', 'website', 'email']} button={['Cross-check company', 'कंपनी क्रॉस-चेक करें']} />
    </Page>
  );
}
export function Scanner() {
  const { L, server } = useApp();
  return (
    <Page icon={<Link2 size={28} />} title={L('Website & Link Scanner', 'वेबसाइट और लिंक स्कैनर')} sub={L('Checks spelling, address patterns, HTTPS and, with the server running, domain age and threat lists. The page is never opened.', 'वर्तनी, पते का पैटर्न, HTTPS और सर्वर चालू होने पर डोमेन आयु व खतरा सूची जाँचता है। पेज कभी नहीं खोला जाता।')}>
      {server === null && <p className="mb-4 text-sm text-amber-200">{L('Domain age and phishing databases are not checked in DEMO MODE.', 'डेमो मोड में डोमेन आयु और फ़िशिंग डेटाबेस नहीं जाँचे जाते।')}</p>}
      <ScanForm kind="url" fields={['link', 'website', 'company']} required={['link']} button={['Scan link', 'लिंक स्कैन करें']} />
    </Page>
  );
}

function Upload({ kind }: { kind: 'screenshot' | 'pdf' }) {
  const { L, lang, server, setResult, result, page, go } = useApp();
  const [mine, setMine] = useState<Result | null>(result?.kind === kind ? result : null);
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [ok, setOk] = useState(''), [consent, setConsent] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const accept = kind === 'pdf' ? ['application/pdf'] : ['image/png', 'image/jpeg', 'image/webp'];

  async function handle(file?: File) {
    if (!file || server === undefined) return;
    setError(''); setOk(''); setMine(null);
    if (!accept.includes(file.type)) return setError(kind === 'pdf' ? 'Upload a PNG, JPG, WEBP or PDF file (maximum 5 MB).' : 'Upload a PNG, JPG, WEBP or PDF file (maximum 5 MB).');
    if (file.size > 5 * 1024 * 1024) return setError('File is larger than 5 MB.');
    setBusy(L('Reading text…', 'टेक्स्ट पढ़ा जा रहा है…'));
    try {
      const r = await scanFile(file, !!server, consent, (p) => setBusy(L('Reading text… ', 'टेक्स्ट पढ़ा जा रहा है… ') + p));
      setMine(r); setResult(r); setOk(L('File analysed.', 'फ़ाइल की जाँच हो गई।'));
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); if (input.current) input.current.value = ''; }
  }
  // Samples use pre-written text, clearly labelled, so judges can test without a file.
  useEffect(() => {
    const load = async () => {
      const s = SAMPLES.find((x) => x.id === store.get('pending', ''));
      if (!s || s.page !== page) return;
      store.set('pending', ''); setError('');
      const r = await scan(s.input, kind, !!server);
      setMine(r); setResult(r); setOk(L('Sample text loaded (no file was read).', 'नमूना टेक्स्ट लोड हुआ (कोई फ़ाइल नहीं पढ़ी गई)।'));
    };
    if (server !== undefined) load().catch((e) => setError(e.message));
    addEventListener('js-sample', load);
    return () => removeEventListener('js-sample', load);
  }, [server === undefined]);

  return (
    <>
      <Card>
        <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); handle(e.dataTransfer.files[0]); }}
          className="rounded-2xl border-2 border-dashed border-cyan/35 bg-cyan/5 p-8 text-center">
          {busy ? <Loader2 className="mx-auto animate-spin text-cyan" size={40} /> : <UploadCloud className="mx-auto text-cyan" size={40} />}
          <p className="mt-3 font-semibold">{busy || L('Drop a file here', 'फ़ाइल यहाँ छोड़ें')}</p>
          <p className="mt-1 text-sm text-muted">{kind === 'pdf' ? 'PDF' : 'PNG · JPG · WEBP'} · {L('max 5 MB', 'अधिकतम 5 MB')}</p>
          <input ref={input} id={'file-' + kind} type="file" hidden accept={accept.join(',')} onChange={(e) => handle(e.target.files?.[0])} />
          <button className="btn btn-primary mt-4" disabled={!!busy} onClick={() => input.current?.click()}>{kind === 'pdf' ? <FileUp size={18} /> : <ImageUp size={18} />}{L('Choose file', 'फ़ाइल चुनें')}</button>
        </div>
        <p className="mt-3 text-sm text-muted">{server
          ? L('Your file is sent to the JobShield server, read in memory and not saved.', 'आपकी फ़ाइल JobShield सर्वर पर भेजी जाती है, मेमोरी में पढ़ी जाती है और सहेजी नहीं जाती।')
          : L('DEMO MODE: the file is read inside your browser and is not uploaded. Image reading here is English only.', 'डेमो मोड: फ़ाइल आपके ब्राउज़र में ही पढ़ी जाती है, अपलोड नहीं होती। यहाँ चित्र पढ़ना केवल अंग्रेज़ी में है।')}</p>
        {server?.ai && <div className="mt-3"><Consent value={consent} set={setConsent} /></div>}
        {error && <p role="alert" className="mt-3 text-rose-300">{errorText(error, lang)} <button className="underline" onClick={() => go('checker')}>{L('Paste text instead', 'टेक्स्ट पेस्ट करें')}</button></p>}
        {ok && !error && <p role="status" className="mt-3 text-emerald-300">{ok}</p>}
      </Card>
      <div className="mt-4"><SampleBar pages={[page]} /></div>
      {mine ? <Results result={mine} /> : !busy && <p className="mt-10 text-center text-muted">{L('No file analysed yet.', 'अभी कोई फ़ाइल नहीं जाँची गई।')}</p>}
    </>
  );
}

export function Screenshot() {
  const { L } = useApp();
  return <Page icon={<ImageUp size={28} />} title={L('Screenshot Scanner', 'स्क्रीनशॉट स्कैनर')} sub={L('Upload a WhatsApp, SMS or email screenshot.', 'WhatsApp, SMS या ईमेल का स्क्रीनशॉट अपलोड करें।')}><Upload key="s" kind="screenshot" /></Page>;
}
export function Pdf() {
  const { L } = useApp();
  return <Page icon={<FileUp size={28} />} title={L('Offer Letter PDF Scanner', 'ऑफ़र लेटर PDF स्कैनर')} sub={L('Checks company identity, HR contacts, salary claims, fees and links in the letter.', 'पत्र में कंपनी पहचान, HR संपर्क, वेतन दावे, शुल्क और लिंक जाँचता है।')}><Upload key="p" kind="pdf" /></Page>;
}
