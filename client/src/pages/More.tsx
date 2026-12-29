import { useEffect, useState, type FormEvent } from 'react';
import { BookOpen, Radar, Siren, FileText, History, Copy, Check, Phone, Trash2, LogOut } from 'lucide-react';
import { RULES, CATEGORY_LABEL } from '../../../shared/engine';
import { useApp, store, errorText, type HistoryItem } from '../lib/app';
import { api } from '../lib/scan';
import { Card, Page, Label, Ext } from '../components/ui';
import { LEVEL, TONE } from '../components/Results';
import { CASES } from './cases';

export function Cases() {
  const { L } = useApp();
  const t = (p: [string, string]) => L(p[0], p[1]);
  return (
    <Page icon={<BookOpen size={28} />} title={L('Real-world scam case studies', 'वास्तविक ठगी के मामले')} sub={L('Summaries of published reports. Allegations are not convictions.', 'प्रकाशित रिपोर्टों का सार। आरोप दोषसिद्धि नहीं हैं।')}>
      <div className="grid gap-5 lg:grid-cols-2">
        {CASES.map((c, i) => (
          <Card key={i}>
            <span className="rounded-full border border-violet/60 px-3 py-1 text-xs text-violet-200">{t(c.tag)}</span>
            <h2 className="mt-3 text-xl font-bold">{t(c.title)}</h2>
            <h3 className="mt-4 font-semibold text-cyan">{L('What happened?', 'क्या हुआ?')}</h3><p className="text-sm text-muted">{t(c.happened)}</p>
            <h3 className="mt-4 font-semibold text-cyan">{L('Warning signs', 'चेतावनी संकेत')}</h3><ul className="list-disc pl-5 text-sm text-muted">{c.signs.map((s) => <li key={s[0]}>{t(s)}</li>)}</ul>
            <h3 className="mt-4 font-semibold text-cyan">{L('How to identify similar fraud', 'ऐसी ठगी कैसे पहचानें')}</h3><p className="text-sm text-muted">{t(c.identify)}</p>
            <h3 className="mt-4 font-semibold text-cyan">{L('Safety lesson', 'सुरक्षा सबक')}</h3><p className="text-sm">{t(c.lesson)}</p>
            <p className="mt-4 flex flex-wrap gap-3 border-t border-white/10 pt-3 text-xs">{L('Sources', 'स्रोत')}: {c.sources.map(([n, u]) => <Ext key={u} href={u}>{n}</Ext>)}</p>
          </Card>
        ))}
      </div>
    </Page>
  );
}

const Sample = () => { const { L } = useApp(); return <span className="ml-2 rounded-full bg-amber-300/20 px-2 py-0.5 align-middle text-xs font-normal text-amber-200">{L('SAMPLE DATA', 'नमूना डेटा')}</span>; };

export function Dashboard() {
  const { L, tr, history } = useApp();
  const cats: [string, string, number][] = [['Fee & deposit scams', 'शुल्क और जमा ठगी', 38], ['Fake recruiter identity', 'नकली भर्तीकर्ता', 24], ['Phishing websites', 'फ़िशिंग वेबसाइट', 18], ['Task / work-from-home', 'टास्क / घर से काम', 13], ['Overseas job fraud', 'विदेशी नौकरी ठगी', 7]];
  const months = [['Jul', 22], ['Aug', 31], ['Sep', 28], ['Oct', 40], ['Nov', 35], ['Dec', 44]] as const;
  const alerts: [string, string, string, string][] = [['“Laptop security deposit” before a remote internship', 'रिमोट इंटर्नशिप से पहले “लैपटॉप सिक्योरिटी जमा”', 'high', ''], ['Exam-form links on non-.gov.in domains', '.gov.in से अलग डोमेन पर परीक्षा-फ़ॉर्म लिंक', 'high', ''], ['Interview “test tool” that asks to be installed', 'इंस्टॉल करने को कहने वाला इंटरव्यू “टेस्ट टूल”', 'medium', ''], ['Telegram video-rating tasks with prepaid “upgrades”', 'प्रीपेड “अपग्रेड” वाले टेलीग्राम रेटिंग टास्क', 'medium', '']];
  return (
    <Page icon={<Radar size={28} />} title={L('Threat Intelligence Dashboard', 'थ्रेट इंटेलिजेंस डैशबोर्ड')} sub={L('No live threat feed is connected. Charts and alerts below are illustrative.', 'कोई लाइव खतरा फ़ीड जुड़ा नहीं है। नीचे के चार्ट और अलर्ट केवल उदाहरण हैं।')}>
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        {([[history.length, 'Your checks', 'आपकी जाँच'], [history.filter((h) => h.level === 'high').length, 'High risk', 'उच्च जोखिम'], [history.filter((h) => h.level === 'medium').length, 'Medium risk', 'मध्यम जोखिम'], [history.filter((h) => h.level === 'low').length, 'Low risk', 'कम जोखिम']] as const).map(([n, en, hi]) => <Card key={en} className="!py-4"><p className="font-display text-3xl font-bold text-cyan">{n}</p><p className="text-sm text-muted">{L(en, hi)} · {L('this device', 'यह डिवाइस')}</p></Card>)}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><h2 className="mb-4 font-semibold">{L('Threat categories', 'खतरे की श्रेणियाँ')}<Sample /></h2>{cats.map(([en, hi, v]) => <div key={en} className="mb-3 text-sm"><div className="flex justify-between"><span>{L(en, hi)}</span><span className="text-muted">{v}%</span></div><div className="mt-1 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan to-violet" style={{ width: `${v * 2}%` }} /></div></div>)}</Card>
        <Card><h2 className="mb-4 font-semibold">{L('Scam pattern trend', 'ठगी का रुझान')}<Sample /></h2><div className="flex h-48 items-end gap-3">{months.map(([m, v]) => <div key={m} className="flex h-full flex-1 flex-col justify-end text-center text-xs text-muted"><span>{v}</span><div className="rounded-t-lg bg-gradient-to-t from-violet to-cyan" style={{ height: `${v * 1.8}%` }} /><span className="mt-1">{m}</span></div>)}</div></Card>
        <Card><h2 className="mb-4 font-semibold">{L('Recent threat alerts', 'हाल के खतरा अलर्ट')}<Sample /></h2>{alerts.map(([en, hi, lv]) => <p key={en} className="mb-2 flex items-start gap-3 rounded-xl bg-white/5 p-3 text-sm"><span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: TONE[lv as 'high'] }} />{L(en, hi)}</p>)}</Card>
        <Card><h2 className="mb-4 font-semibold">{L('Common job fraud indicators', 'नौकरी ठगी के आम संकेत')}</h2><ul className="space-y-2 text-sm">{RULES.map((r) => <li key={r.id} className="flex justify-between gap-3 border-b border-white/5 pb-2"><span>{tr(r.title)}</span><span className="shrink-0 text-xs text-muted">{tr(CATEGORY_LABEL[r.category])}</span></li>)}</ul></Card>
        <Card className="lg:col-span-2"><h2 className="mb-3 font-semibold">{L('Safety recommendations', 'सुरक्षा सुझाव')}</h2><ul className="grid gap-2 text-sm sm:grid-cols-2">{[['Apply through the company’s own careers page.', 'कंपनी के अपने करियर पेज से आवेदन करें।'], ['Verify with your placement cell before paying anything.', 'कुछ भी देने से पहले प्लेसमेंट सेल से पूछें।'], ['Never share OTP, PIN or screen access.', 'OTP, PIN या स्क्रीन एक्सेस कभी न दें।'], ['Turn on two-step verification on your email.', 'ईमेल पर दो-चरण सत्यापन चालू करें।']].map(([en, hi]) => <li key={en} className="rounded-xl bg-white/5 p-3">{L(en, hi)}</li>)}</ul></Card>
      </div>
    </Page>
  );
}

export function Help() {
  const { L, go } = useApp();
  const blocks: [string, string, [string, string][]][] = [
    ['If you paid a suspicious recruiter', 'अगर आपने संदिग्ध भर्तीकर्ता को पैसे दिए', [['Call 1930 immediately. Speed improves the chance of stopping the money.', 'तुरंत 1930 पर फ़ोन करें। जल्दी करने से पैसा रुकने की संभावना बढ़ती है।'], ['Tell your bank or payment app and dispute the transaction.', 'बैंक या पेमेंट ऐप को बताएँ और लेनदेन पर आपत्ति दर्ज करें।'], ['File a complaint at cybercrime.gov.in.', 'cybercrime.gov.in पर शिकायत दर्ज करें।'], ['Do not pay a “refund fee”: that is a second scam.', '“रिफ़ंड शुल्क” न दें: यह दूसरी ठगी है।']]],
    ['If you shared personal information', 'अगर आपने निजी जानकारी साझा की', [['Change passwords and turn on two-step verification.', 'पासवर्ड बदलें और दो-चरण सत्यापन चालू करें।'], ['Shared OTP or card details? Block the card and alert the bank.', 'OTP या कार्ड विवरण दिया? कार्ड ब्लॉक करें और बैंक को बताएँ।'], ['Shared Aadhaar? Lock biometrics in the mAadhaar app or UIDAI site.', 'आधार दिया? mAadhaar ऐप या UIDAI साइट पर बायोमेट्रिक लॉक करें।'], ['Watch your credit report for loans you did not take.', 'क्रेडिट रिपोर्ट में अनजान लोन पर नज़र रखें।'], ['Installed a file or app? Disconnect, uninstall and get the device checked.', 'कोई फ़ाइल या ऐप लगाया? इंटरनेट बंद करें, हटाएँ और डिवाइस जाँच कराएँ।']]],
    ['How to preserve evidence', 'सबूत कैसे सुरक्षित रखें', [['Screenshot chats with numbers, dates and times visible.', 'नंबर, तारीख और समय के साथ चैट के स्क्रीनशॉट लें।'], ['Keep original emails, offer letters and links.', 'मूल ईमेल, ऑफ़र लेटर और लिंक रखें।'], ['Save transaction IDs, UPI IDs and receipts.', 'लेनदेन ID, UPI ID और रसीदें सहेजें।'], ['Do not delete the chat or confront the scammer.', 'चैट न हटाएँ और ठग से न उलझें।']]],
  ];
  return (
    <Page icon={<Siren size={28} />} title={L('Emergency safety', 'आपातकालीन सहायता')} sub={L('Act quickly and calmly. Being scammed is not your fault.', 'जल्दी और शांति से कदम उठाएँ। ठगा जाना आपकी गलती नहीं है।')}>
      <Card className="mb-5 flex flex-wrap items-center gap-6 !border-rose-400/50 bg-rose-500/10">
        <Phone className="text-rose-300" size={36} />
        <div><p className="text-sm text-muted">{L('National cybercrime helpline', 'राष्ट्रीय साइबर अपराध हेल्पलाइन')}</p><p className="font-display text-5xl font-bold">1930</p></div>
        <div className="text-sm"><p>{L('Official reporting portal', 'आधिकारिक रिपोर्ट पोर्टल')}</p><Ext href="https://cybercrime.gov.in/">https://cybercrime.gov.in/</Ext></div>
        <button className="btn btn-primary sm:ml-auto" onClick={() => go('report')}>{L('Draft a complaint', 'शिकायत ड्राफ़्ट करें')}</button>
      </Card>
      <div className="grid gap-5 lg:grid-cols-3">{blocks.map(([en, hi, items]) => <Card key={en}><h2 className="mb-3 font-semibold">{L(en, hi)}</h2><ol className="list-decimal space-y-2 pl-5 text-sm text-muted">{items.map(([a, b]) => <li key={a}>{L(a, b)}</li>)}</ol></Card>)}</div>
    </Page>
  );
}

export function Report() {
  const { L, tr, lang, result } = useApp();
  const [f, setF] = useState({ company: result?.input.company ?? '', website: result?.input.link || result?.input.website || '', recruiter: result?.input.email ?? '', description: '', evidence: '' });
  const [draft, setDraft] = useState(''), [error, setError] = useState(''), [copied, setCopied] = useState('');
  useEffect(() => {
    if (!result) return;
    setF((x) => ({ ...x,
      description: result.analysis.findings.map((v) => '- ' + tr(v.title)).join('\n'),
      evidence: result.analysis.findings.filter((v) => v.evidence).map((v) => `- "${v.evidence}"`).join('\n') }));
  }, [lang]);

  function build(e: FormEvent) {
    e.preventDefault(); setCopied('');
    if (!f.description.trim()) return setError(L('Describe what happened.', 'बताएँ कि क्या हुआ।'));
    if (!f.company.trim() && !f.website.trim() && !f.recruiter.trim()) return setError(L('Add a company, website or recruiter contact.', 'कंपनी, वेबसाइट या भर्तीकर्ता का संपर्क जोड़ें।'));
    setError('');
    const na = L('[add]', '[जोड़ें]');
    setDraft(`${L('Subject: Complaint about a suspected job fraud', 'विषय: संदिग्ध नौकरी धोखाधड़ी की शिकायत')}

${L('To the Cyber Crime Cell,', 'सेवा में, साइबर क्राइम सेल,')}

${L('I want to report a suspicious job/internship offer.', 'मैं एक संदिग्ध नौकरी/इंटर्नशिप ऑफ़र की रिपोर्ट करना चाहता/चाहती हूँ।')}

${L('Company name', 'कंपनी का नाम')}: ${f.company || na}
${L('Website', 'वेबसाइट')}: ${f.website || na}
${L('Recruiter contact', 'भर्तीकर्ता संपर्क')}: ${f.recruiter || na}

${L('Description of suspicious activity', 'संदिग्ध गतिविधि का विवरण')}:
${f.description}

${L('Evidence summary', 'सबूत का सार')}:
${f.evidence || na}

${L('Amount paid and transaction ID (if any)', 'दी गई राशि और लेनदेन ID (यदि हो)')}: ${na}
${L('Date of incident', 'घटना की तारीख')}: ${na}

${L('My name and contact', 'मेरा नाम और संपर्क')}: ${na}`);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(draft); setCopied(L('Copied.', 'कॉपी हो गया।')); }
    catch { setCopied(L('Copy blocked: select the text and copy it manually.', 'कॉपी नहीं हो सका: टेक्स्ट चुनकर खुद कॉपी करें।')); }
  }
  const input = (k: keyof typeof f, en: string, hi: string, area = false) => (
    <Label label={L(en, hi)}>{area ? <textarea id={'r-' + k} className="field min-h-28" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /> : <input id={'r-' + k} className="field" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}</Label>
  );
  return (
    <Page icon={<FileText size={28} />} title={L('One-tap report', 'एक-टैप रिपोर्ट')} sub={L('Creates a draft for you to review. JobShield never submits anything.', 'समीक्षा के लिए ड्राफ़्ट बनाता है। JobShield कुछ भी जमा नहीं करता।')}>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><form onSubmit={build} className="space-y-4">
          {input('company', 'Company name', 'कंपनी का नाम')}{input('website', 'Website', 'वेबसाइट')}{input('recruiter', 'Recruiter contact (email or phone)', 'भर्तीकर्ता संपर्क (ईमेल या फ़ोन)')}
          {input('description', 'Description of suspicious activity', 'संदिग्ध गतिविधि का विवरण', true)}{input('evidence', 'Evidence summary', 'सबूत का सार', true)}
          <button className="btn btn-primary"><FileText size={17} />{L('Create draft', 'ड्राफ़्ट बनाएँ')}</button>
          {error && <p role="alert" className="text-rose-300">{error}</p>}
        </form></Card>
        <Card>
          {draft ? <>
            <Label label={L('Review and edit your draft', 'ड्राफ़्ट जाँचें और बदलें')}><textarea className="field min-h-[28rem] text-sm" value={draft} onChange={(e) => setDraft(e.target.value)} /></Label>
            <div className="mt-3 flex flex-wrap items-center gap-3"><button className="btn btn-primary" onClick={copy}>{copied ? <Check size={17} /> : <Copy size={17} />}{L('Copy draft', 'ड्राफ़्ट कॉपी करें')}</button><span role="status" className="text-sm text-emerald-300">{copied}</span></div>
          </> : <p className="py-16 text-center text-muted">{L('Your draft will appear here.', 'आपका ड्राफ़्ट यहाँ दिखेगा।')}</p>}
          <p className="mt-4 text-sm">{L('Submit it yourself at', 'इसे खुद यहाँ जमा करें:')} <Ext href="https://cybercrime.gov.in/">cybercrime.gov.in</Ext> · {L('Helpline', 'हेल्पलाइन')} <b>1930</b></p>
        </Card>
      </div>
    </Page>
  );
}

export function HistoryPage() {
  const { L, lang, history, clearHistory, server } = useApp();
  const KIND: Record<string, string> = { offer: L('Offer', 'ऑफ़र'), company: L('Company', 'कंपनी'), url: L('Link', 'लिंक'), screenshot: L('Screenshot', 'स्क्रीनशॉट'), pdf: 'PDF' };
  const [session, setSession] = useState(() => store.get<{ token?: string; email?: string }>('session', {}));
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const [remote, setRemote] = useState<HistoryItem[] | null>(null);
  const signOut = () => { store.set('session', {}); setSession({}); setRemote(null); };
  useEffect(() => { if (server && session.token) api.history().then(setRemote).catch((e) => { setMsg(e.message); signOut(); }); }, [server, session.token]);
  async function auth(mode: 'login' | 'register') {
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return setMsg(L('Enter a valid email and a password of 8+ characters.', 'सही ईमेल और 8+ अक्षरों का पासवर्ड भरें।'));
    setBusy(true); setMsg('');
    try { const s = await api.auth(mode, email, password); store.set('session', s); setSession(s); setPassword(''); setMsg(L('Signed in.', 'साइन इन हो गया।')); }
    catch (e) { setMsg((e as Error).message); }
    finally { setBusy(false); }
  }
  const items = remote ?? history;
  return (
    <Page icon={<History size={28} />} title={L('Scan history', 'जाँच इतिहास')} sub={L('Only the label, score and date are kept. Offer text and files are not saved.', 'केवल नाम, स्कोर और तारीख रखी जाती है। ऑफ़र टेक्स्ट और फ़ाइलें सहेजी नहीं जातीं।')}>
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <Card>
          {items.length === 0 ? <p className="py-12 text-center text-muted">{L('No checks yet.', 'अभी कोई जाँच नहीं।')} <a className="text-cyan underline" href="#checker">{L('Check an offer', 'ऑफ़र जाँचें')}</a></p> : <>
            <ul className="divide-y divide-white/10">{items.map((h) => <li key={h.id} className="flex items-center gap-3 py-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl font-bold text-ink" style={{ background: TONE[h.level as 'low'] }}>{h.score}</span><span className="min-w-0 flex-1"><b className="block truncate">{h.label === 'Untitled check' ? L('Untitled check', 'बिना नाम की जाँच') : h.label}</b><span className="text-xs text-muted">{KIND[h.kind] ?? h.kind} · {new Date(h.createdAt).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN')}</span></span><span className="text-sm" style={{ color: TONE[h.level as 'low'] }}>{L(...(LEVEL[h.level as 'low'] as unknown as [string, string]))}</span></li>)}</ul>
            <button className="btn btn-ghost mt-4" onClick={async () => { try { if (remote) { await api.clearHistory(); setRemote([]); } clearHistory(); setMsg(L('History cleared.', 'इतिहास मिटा दिया गया।')); } catch (e) { setMsg((e as Error).message); } }}><Trash2 size={16} />{L('Clear history', 'इतिहास मिटाएँ')}</button>
          </>}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">{L('Account', 'खाता')}</h2>
          {!server ? <p className="text-sm text-muted">{L('Accounts need the backend. In DEMO MODE history stays in this browser.', 'खाते के लिए बैकएंड चाहिए। डेमो मोड में इतिहास इसी ब्राउज़र में रहता है।')}</p>
            : session.token ? <><p className="text-sm break-all">{session.email}</p><button className="btn btn-ghost mt-3" onClick={signOut}><LogOut size={16} />{L('Sign out', 'साइन आउट')}</button></>
              : <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); auth('login'); }}>
                <Label label={L('Email', 'ईमेल')}><input type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></Label>
                <Label label={L('Password', 'पासवर्ड')}><input type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></Label>
                <div className="flex gap-2"><button className="btn btn-primary" disabled={busy}>{L('Sign in', 'साइन इन')}</button><button type="button" className="btn btn-ghost" disabled={busy} onClick={() => auth('register')}>{L('Register', 'रजिस्टर')}</button></div>
              </form>}
          {msg && <p role="status" className="mt-3 text-sm text-cyan">{lang === 'hi' && /^[A-Za-z]/.test(msg) ? errorText(msg, lang) : msg}</p>}
        </Card>
      </div>
    </Page>
  );
}
