import { AlertTriangle, CheckCircle2, HelpCircle, XCircle, FileText, Sparkles, MinusCircle, ShieldQuestion, Lightbulb } from 'lucide-react';
import { CATEGORY_LABEL, FREE_MAIL, type CrossRow } from '../../../shared/engine';
import { useApp, type Result } from '../lib/app';
import { Card } from './ui';

export const TONE = { low: '#34d399', medium: '#fbbf24', high: '#fb7185' } as const;
export const LEVEL = { low: ['Low Risk', 'कम जोखिम'], medium: ['Medium Risk', 'मध्यम जोखिम'], high: ['High Risk', 'उच्च जोखिम'] } as const;

export function Meter({ score, level }: { score: number; level: keyof typeof TONE }) {
  const { L } = useApp();
  return (
    <div className="mx-auto w-64 text-center" role="img" aria-label={`${L('Risk score', 'जोखिम स्कोर')} ${score} / 100`}>
      <svg viewBox="0 0 220 130" className="w-full">
        <path d="M20 115 A90 90 0 0 1 200 115" fill="none" stroke="rgb(255 255 255 / .09)" strokeWidth="18" strokeLinecap="round" />
        <path d="M20 115 A90 90 0 0 1 200 115" fill="none" stroke={TONE[level]} strokeWidth="18" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.max(score, 0.5)} 100`}
          style={{ transition: 'stroke-dasharray .9s ease', filter: `drop-shadow(0 0 8px ${TONE[level]})` }} />
        <text x="110" y="100" textAnchor="middle" fill="white" fontSize="46" fontWeight="700" fontFamily="Space Grotesk, sans-serif">{score}</text>
        <text x="110" y="120" textAnchor="middle" fill="#a9b6d8" fontSize="12">/ 100</text>
      </svg>
      <p className="mt-1 text-xl font-bold" style={{ color: TONE[level] }}>{L(...LEVEL[level] as unknown as [string, string])}</p>
    </div>
  );
}

const STATUS = {
  match: { icon: CheckCircle2, color: '#34d399', label: ['Match', 'मेल खाता है'] },
  mismatch: { icon: XCircle, color: '#fb7185', label: ['Mismatch', 'मेल नहीं'] },
  warn: { icon: AlertTriangle, color: '#fbbf24', label: ['Consistent, not proven', 'मिलता है, प्रमाणित नहीं'] },
  unverified: { icon: HelpCircle, color: '#a9b6d8', label: ['Not checked', 'जाँचा नहीं गया'] },
};
const ROWS = { name: ['Company name match', 'कंपनी नाम मिलान'], website: ['Website match', 'वेबसाइट मिलान'], email: ['HR email match', 'HR ईमेल मिलान'] };

export function CrossTable({ rows }: { rows: CrossRow[] }) {
  const { L, tr } = useApp();
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {rows.map((r) => {
        const s = STATUS[r.status];
        return (
          <div key={r.key} className="rounded-2xl border p-4" style={{ borderColor: s.color + '66', background: s.color + '12' }}>
            <s.icon color={s.color} size={28} />
            <p className="mt-2 text-sm text-muted">{L(ROWS[r.key][0], ROWS[r.key][1])}</p>
            <p className="font-bold" style={{ color: s.color }}>{L(s.label[0], s.label[1])}</p>
            <p className="mt-1 text-sm break-words">{tr(r.detail)}</p>
          </div>
        );
      })}
    </div>
  );
}

function Highlighted({ text, phrases }: { text: string; phrases: string[] }) {
  if (!phrases.length) return <>{text}</>;
  const esc = phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return <>{text.split(new RegExp(`(${esc.join('|')})`, 'gi')).map((part, i) => (i % 2 ? <mark key={i} className="rounded bg-rose-400/30 px-0.5 text-white">{part}</mark> : part))}</>;
}

export function Results({ result }: { result: Result }) {
  const { L, tr, go } = useApp();
  const a = result.analysis;
  const phrases = a.findings.map((f) => f.evidence).filter(Boolean) as string[];
  const cross = result.input.company || result.input.website || (result.input.email && FREE_MAIL.length);
  const recs = [...new Set(a.findings.map((f) => tr(f.action)))];
  recs.push(L('Verify the offer on the company’s official careers page, using an address you typed yourself.', 'कंपनी के आधिकारिक करियर पेज पर, खुद टाइप किए पते से ऑफ़र की पुष्टि करें।'));
  const notes: string[] = [];
  if (result.mode === 'demo') notes.push(L('DEMO MODE: no AI, domain-age or phishing-database check was performed.', 'डेमो मोड: AI, डोमेन आयु या फ़िशिंग डेटाबेस जाँच नहीं हुई।'));
  else {
    if (result.blocklist === 'no-match') notes.push(L('No match in Google Safe Browsing. This does not mean the link is safe: new scam sites are often not listed yet.', 'Google Safe Browsing में मिलान नहीं। इसका मतलब लिंक सुरक्षित है, ऐसा नहीं: नई ठगी साइटें अक्सर सूची में नहीं होतीं।'));
    if (result.blocklist === 'unavailable') notes.push(L('Phishing database was not checked.', 'फ़िशिंग डेटाबेस नहीं जाँचा गया।'));
    if (result.domainAgeDays != null) notes.push(L(`Domain registered about ${result.domainAgeDays} days ago.`, `डोमेन लगभग ${result.domainAgeDays} दिन पहले पंजीकृत हुआ।`));
    else notes.push(L('Domain registration age could not be determined.', 'डोमेन पंजीकरण आयु पता नहीं चली।'));
    if (result.aiStatus === 'failed') notes.push(L('AI service was unavailable; rule-based results are shown.', 'AI सेवा उपलब्ध नहीं थी; नियम-आधारित परिणाम दिखाए गए हैं।'));
    if (result.aiStatus === 'unavailable') notes.push(L('AI review is not configured (DEMO).', 'AI समीक्षा चालू नहीं है (डेमो)।'));
    if (result.aiStatus === 'no-consent') notes.push(L('AI review skipped: you did not allow sending text to the AI service.', 'AI समीक्षा नहीं हुई: आपने AI सेवा को टेक्स्ट भेजने की अनुमति नहीं दी।'));
  }

  return (
    <section className="rise mt-8 space-y-5" aria-live="polite">
      <div className="grid gap-5 lg:grid-cols-[20rem_1fr]">
        <Card>
          <Meter score={a.score} level={a.level} />
          <p className="mt-4 text-center text-sm text-muted">{a.level === 'low'
            ? L('Few warning signs found. This is NOT proof that the offer is safe.', 'कम चेतावनी संकेत मिले। यह सुरक्षित होने का प्रमाण नहीं है।')
            : L('Do not pay or share documents until you verify independently.', 'स्वतंत्र पुष्टि तक न पैसे दें, न दस्तावेज़ भेजें।')}</p>
          <button className="btn btn-primary mt-4 w-full" onClick={() => go('report')}><FileText size={17} />{L('Create complaint draft', 'शिकायत ड्राफ़्ट बनाएँ')}</button>
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">{L('Score breakdown', 'स्कोर का विवरण')}</h2>
          {a.breakdown.map((b) => (
            <div key={b.category} className="mb-3">
              <div className="flex justify-between text-sm"><span>{tr(CATEGORY_LABEL[b.category])}</span><span className="text-muted">+{b.counted} / {b.cap}{b.raw > b.cap ? ` (${L('capped from', 'सीमा से पहले')} ${b.raw})` : ''}</span></div>
              <div className="mt-1 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan to-violet transition-all duration-700" style={{ width: `${(b.counted / b.cap) * 100}%` }} /></div>
            </div>
          ))}
          <p className="mt-3 text-xs text-muted">{L('Total = sum of categories, at most 100. 0–29 Low, 30–59 Medium, 60–100 High. A threat-database match raises the score to at least 75. Weights are hand-set, not statistically trained: a score can miss new tricks or flag a genuine offer.', 'कुल = सभी श्रेणियों का योग, अधिकतम 100। 0–29 कम, 30–59 मध्यम, 60–100 उच्च। खतरा डेटाबेस में मिलान होने पर स्कोर कम से कम 75 होता है। अंक हाथ से तय हैं, आँकड़ों से प्रशिक्षित नहीं: नई चालें छूट सकती हैं या असली ऑफ़र पर भी चेतावनी आ सकती है।')}</p>
          <ul className="mt-3 flex flex-wrap gap-2 text-xs">
            {a.checks.map((c, i) => <li key={i} className={`flex items-center gap-1 rounded-full border px-2.5 py-1 ${c.ran ? 'border-cyan/40 text-cyan' : 'border-white/15 text-muted'}`}>{c.ran ? <CheckCircle2 size={12} /> : <MinusCircle size={12} />}{tr(c.label)}{!c.ran && ` · ${L('not run', 'नहीं हुई')}`}</li>)}
          </ul>
        </Card>
      </div>

      {notes.length > 0 && <Card className="!py-4 text-sm text-amber-200">{notes.map((n) => <p key={n}>• {n}</p>)}</Card>}

      {cross && a.cross.length > 0 && <Card><h2 className="mb-4 text-lg font-semibold">{L('Company cross-check', 'कंपनी क्रॉस-चेक')}</h2><CrossTable rows={a.cross} /></Card>}

      <Card>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><ShieldQuestion className="text-cyan" />{L('Why is this risky?', 'यह जोखिम भरा क्यों है?')}</h2>
        {a.findings.length === 0 && <p className="text-muted">{L('No warning rules matched what you entered. Scams can be worded to avoid rules, so still verify independently.', 'आपकी जानकारी पर कोई चेतावनी नियम लागू नहीं हुआ। ठगी नियमों से बच सकती है, इसलिए फिर भी पुष्टि करें।')}</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {a.findings.map((f) => (
            <li key={f.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="flex items-start justify-between gap-2 font-semibold"><span className="flex gap-2"><AlertTriangle className="mt-0.5 shrink-0 text-amber-300" size={18} />{tr(f.title)}</span><span className="shrink-0 rounded-full bg-rose-400/20 px-2 py-0.5 text-xs text-rose-200">+{f.points}</span></p>
              <p className="mt-2 text-sm text-muted">{tr(f.why)}</p>
              {f.evidence && <p className="mt-2 text-xs break-all text-muted">{L('Found', 'मिला')}: <code className="rounded bg-black/40 px-1.5 py-0.5 text-cyan">{f.evidence}</code></p>}
            </li>
          ))}
        </ul>
      </Card>

      {result.ai && (
        <Card className="!border-violet/50">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="text-violet" />{L('AI observations (not part of the score)', 'AI टिप्पणियाँ (स्कोर में शामिल नहीं)')}</h2>
          <p className="mt-2">{tr(result.ai.summary)}</p>
          {result.ai.observations.map((o, i) => <p key={i} className="mt-3 text-sm"><code className="text-cyan">“{o.quote}”</code><br />{tr(o.note)}</p>)}
          <p className="mt-3 text-xs text-muted">{L('AI can be wrong.', 'AI गलत हो सकता है।')}</p>
        </Card>
      )}

      {(result.kind === 'screenshot' || result.kind === 'pdf') && result.text && (
        <Card>
          <h2 className="mb-1 text-lg font-semibold">{L('Extracted text', 'निकाला गया टेक्स्ट')}</h2>
          <p className="mb-3 text-xs text-muted">{L('Suspicious phrases are highlighted. Text recognition can make mistakes.', 'संदिग्ध वाक्यांश हाइलाइट हैं। टेक्स्ट पहचान में गलती हो सकती है।')}</p>
          <pre className="max-h-72 overflow-auto rounded-xl bg-black/40 p-4 font-sans text-sm whitespace-pre-wrap break-words"><Highlighted text={result.text} phrases={phrases} /></pre>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Lightbulb className="text-cyan" />{L('Safety recommendations', 'सुरक्षा सुझाव')}</h2>
        <ul className="space-y-2 text-sm">{recs.map((r) => <li key={r} className="flex gap-2"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-300" />{r}</li>)}</ul>
      </Card>
    </section>
  );
}
