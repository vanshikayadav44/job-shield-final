import { ShieldCheck, ArrowRight, Building2, Globe, MessageSquareText, Languages, ImageUp, FileText, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../lib/app';
import { Card } from '../components/ui';
import { SampleBar } from './Tools';
import { CASES } from './cases';

function Art() {
  const { L } = useApp();
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <svg viewBox="0 0 400 400" className="w-full">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#22e4ff" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient></defs>
        <g className="orbit" fill="none" stroke="url(#g)"><circle cx="200" cy="200" r="185" opacity=".3" strokeDasharray="4 10" /><circle cx="200" cy="200" r="145" opacity=".2" /><circle cx="385" cy="200" r="6" fill="#22e4ff" /><circle cx="68" cy="330" r="4" fill="#8b5cf6" /></g>
        <path d="M200 60 L310 102 V195 C310 270 262 318 200 345 C138 318 90 270 90 195 V102 Z" fill="url(#g)" opacity=".14" />
        <path d="M200 60 L310 102 V195 C310 270 262 318 200 345 C138 318 90 270 90 195 V102 Z" fill="none" stroke="url(#g)" strokeWidth="3" />
        <path d="M150 198 l35 35 l68 -74" fill="none" stroke="url(#g)" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
        <rect className="scanline" x="100" y="115" width="200" height="3" rx="2" fill="#22e4ff" opacity=".7" />
      </svg>
      <div className="glass float absolute top-6 -left-1 flex items-center gap-2 px-3 py-2 text-xs sm:text-sm"><XCircle className="text-rose-400" size={18} />{L('₹ fee requested', '₹ शुल्क माँगा गया')}</div>
      <div className="glass float absolute -right-1 bottom-24 flex items-center gap-2 px-3 py-2 text-xs sm:text-sm" style={{ animationDelay: '1.5s' }}><AlertTriangle className="text-amber-300" size={18} />hr@gmail.com</div>
      <div className="glass float absolute bottom-3 left-6 flex items-center gap-2 px-3 py-2 text-xs sm:text-sm" style={{ animationDelay: '3s' }}><CheckCircle2 className="text-emerald-300" size={18} />.gov.in</div>
    </div>
  );
}

export function Home() {
  const { L, go } = useApp();
  const features = [
    [Building2, 'Company Cross-Check', 'कंपनी क्रॉस-चेक', 'Name, website and HR email compared side by side.', 'नाम, वेबसाइट और HR ईमेल की साथ-साथ तुलना।', 'company'],
    [Globe, 'Offer + website together', 'ऑफ़र + वेबसाइट साथ', 'Two checks, one risk score.', 'दो जाँच, एक जोखिम स्कोर।', 'scanner'],
    [MessageSquareText, 'Explainable score', 'समझाने वाला स्कोर', 'Every point is shown with its reason.', 'हर अंक का कारण दिखता है।', 'checker'],
    [ImageUp, 'Screenshot upload', 'स्क्रीनशॉट अपलोड', 'Check a chat without retyping it.', 'बिना टाइप किए चैट जाँचें।', 'screenshot'],
    [FileText, 'Offer letter PDF', 'ऑफ़र लेटर PDF', 'Find fees and mismatched contacts.', 'शुल्क और बेमेल संपर्क खोजें।', 'pdf'],
    [Languages, 'Hindi and English', 'हिंदी और अंग्रेज़ी', 'Switch any time from the top bar.', 'ऊपर की पट्टी से कभी भी बदलें।', 'help'],
  ] as const;
  const steps = [
    ['Share the offer', 'ऑफ़र साझा करें', 'Paste text or a link, or upload a screenshot or PDF.', 'टेक्स्ट या लिंक पेस्ट करें, या स्क्रीनशॉट/PDF अपलोड करें।'],
    ['We cross-check', 'हम मिलान करते हैं', 'Wording, company identity and website are examined.', 'भाषा, कंपनी पहचान और वेबसाइट जाँची जाती है।'],
    ['See why', 'कारण देखें', 'A 0–100 risk score with plain explanations.', 'सरल व्याख्या के साथ 0–100 जोखिम स्कोर।'],
    ['Act safely', 'सुरक्षित कदम', 'Verify, preserve evidence, or draft a complaint.', 'पुष्टि करें, सबूत रखें या शिकायत ड्राफ़्ट करें।'],
  ];
  const quotes = [
    ['“I would check the HR email before paying anything.”', '“कुछ भी देने से पहले मैं HR ईमेल जाँचूँगा।”', 'Sample student persona', 'नमूना छात्र'],
    ['“The reasons help me explain the risk to my batch.”', '“कारण देखकर मैं अपने बैच को जोखिम समझा सकती हूँ।”', 'Sample placement coordinator', 'नमूना प्लेसमेंट समन्वयक'],
    ['“Hindi results make it easy to show my parents.”', '“हिंदी में परिणाम माता-पिता को दिखाना आसान है।”', 'Sample job seeker', 'नमूना नौकरी खोजने वाला'],
  ];
  return (
    <div className="rise mx-auto max-w-7xl px-4">
      <section className="grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_.9fr] lg:py-20">
        <div>
          <p className="glass mb-5 inline-flex items-center gap-2 !rounded-full px-4 py-1.5 text-sm text-cyan"><ShieldCheck size={16} />{L('Check before you pay.', 'पैसे देने से पहले जाँचें।')}</p>
          <h1 className="text-4xl leading-tight font-bold sm:text-6xl">{L('Your Dream Job Shouldn’t Be a ', 'आपकी सपनों की नौकरी ')}<span className="bg-gradient-to-r from-cyan to-violet bg-clip-text text-transparent">{L('Scam.', 'धोखा न बने।')}</span></h1>
          <p className="mt-5 max-w-xl text-lg text-muted">{L('AI-assisted job and website verification for students and freshers. Check the offer and the company behind it, and see exactly why something looks wrong.', 'छात्रों और फ्रेशर्स के लिए AI-सहायता वाली नौकरी और वेबसाइट जाँच। ऑफ़र और उसके पीछे की कंपनी जाँचें, और देखें कि क्या गड़बड़ है।')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn btn-primary !px-6 !py-3.5" onClick={() => go('checker')}>{L('Check an Offer Now', 'अभी ऑफ़र जाँचें')} <ArrowRight size={18} /></button>
            <button className="btn btn-ghost !px-6 !py-3.5" onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })}>{L('Explore How It Works', 'जानें यह कैसे काम करता है')}</button>
          </div>
          <div className="mt-8"><SampleBar /></div>
        </div>
        <Art />
      </section>

      <section>
        <h2 className="mb-1 text-2xl font-bold">{L('From reported cases', 'दर्ज मामलों से')}</h2>
        <p className="mb-4 text-sm text-muted">{L('Historical figures from the cited reports, not JobShield usage statistics.', 'ये बताई गई रिपोर्टों के पुराने आँकड़े हैं, JobShield के उपयोग के आँकड़े नहीं।')}</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {([['₹1.09 cr+', 'reported collected by a fake government job site, Delhi 2020', 'नकली सरकारी जॉब साइट द्वारा वसूली, दिल्ली 2020', 0], ['13,000+', 'fake openings advertised on that site', 'उस साइट पर विज्ञापित नकली पद', 0], ['77', 'candidates reportedly duped by a cloned HSSC site, 2025', 'नकली HSSC साइट से ठगे गए उम्मीदवार, 2025', 1]] as const).map(([n, en, hi, i]) => (
            <Card key={n}><p className="font-display text-4xl font-bold text-cyan">{n}</p><p className="mt-1 text-sm text-muted">{L(en, hi)}</p><a className="mt-2 inline-block text-xs text-cyan underline" href={CASES[i].sources[0][1]} target="_blank" rel="noopener noreferrer">{L('Source', 'स्रोत')}: {CASES[i].sources[0][0]}</a></Card>
          ))}
        </div>
      </section>

      <section className="mt-20">
        <h2 className="mb-6 text-3xl font-bold">{L('One shield, every angle', 'एक ढाल, हर तरफ़ से')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([Icon, en, hi, den, dhi, to], i) => (
            <button key={en} onClick={() => go(to)} className={`glass group cursor-pointer p-6 text-left transition hover:-translate-y-1 hover:!border-cyan/60 ${i === 0 ? '!border-cyan/50 bg-cyan/10' : ''}`}>
              <Icon className="text-cyan" size={28} /><h3 className="mt-3 text-lg font-semibold">{L(en, hi)}</h3><p className="mt-1 text-sm text-muted">{L(den, dhi)}</p>
              <ArrowRight className="mt-3 text-violet transition group-hover:translate-x-1" size={18} />
            </button>
          ))}
        </div>
      </section>

      <section id="how" className="mt-20 scroll-mt-20">
        <h2 className="mb-6 text-3xl font-bold">{L('How JobShield works', 'JobShield कैसे काम करता है')}</h2>
        <ol className="grid gap-4 md:grid-cols-4">
          {steps.map((s, i) => <li key={s[0]} className="glass p-5"><span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-cyan to-violet font-bold text-ink">{i + 1}</span><h3 className="mt-3 font-semibold">{L(s[0], s[1])}</h3><p className="mt-1 text-sm text-muted">{L(s[2], s[3])}</p></li>)}
        </ol>
      </section>

      <section className="mt-20">
        <Card className="grid items-center gap-6 !border-rose-400/30 md:grid-cols-[1fr_auto]">
          <div><h2 className="flex items-center gap-2 text-2xl font-bold"><AlertTriangle className="text-amber-300" />{L('Scams happen to careful people too', 'सावधान लोग भी ठगे जाते हैं')}</h2><p className="mt-2 text-muted">{L('Cloned government portals, fake overseas offers and even fake coding tests. Learn the warning signs from four reported cases.', 'नकली सरकारी पोर्टल, फ़र्जी विदेशी ऑफ़र और नकली कोडिंग टेस्ट भी। चार दर्ज मामलों से चेतावनी संकेत सीखें।')}</p></div>
          <button className="btn btn-primary" onClick={() => go('cases')}>{L('Read case studies', 'केस स्टडी पढ़ें')}</button>
        </Card>
      </section>

      <section className="mt-20">
        <h2 className="mb-1 text-2xl font-bold">{L('Testimonials', 'प्रतिक्रियाएँ')} <span className="rounded-full bg-amber-300/20 px-3 py-1 align-middle text-xs text-amber-200">{L('DEMO CONTENT — not real users', 'डेमो सामग्री — असली उपयोगकर्ता नहीं')}</span></h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">{quotes.map((q) => <Card key={q[0]}><p>{L(q[0], q[1])}</p><p className="mt-3 text-sm text-muted">— {L(q[2], q[3])}</p></Card>)}</div>
      </section>
    </div>
  );
}
