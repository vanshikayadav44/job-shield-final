/**
 * JobShield deterministic scoring engine. Shared by the server and the browser preview.
 * Same input => same score. Scores are risk indicators, not proof of fraud or safety.
 */
export type Lang = 'en' | 'hi';
export type Bi = { en: string; hi: string };
export type Category = 'money' | 'data' | 'identity' | 'website' | 'language';
export type Level = 'low' | 'medium' | 'high';

export interface Finding {
  id: string;
  category: Category;
  points: number;
  title: Bi;
  why: Bi;
  action: Bi;
  evidence?: string;
}
export interface CrossRow { key: 'name' | 'website' | 'email'; status: 'match' | 'mismatch' | 'warn' | 'unverified'; detail: Bi }
export interface Analysis {
  score: number;
  level: Level;
  findings: Finding[];
  breakdown: { category: Category; raw: number; counted: number; cap: number }[];
  cross: CrossRow[];
  checks: { label: Bi; ran: boolean }[];
}
export interface ScanInput {
  text?: string;
  company?: string;
  website?: string; // the company's official website, as found by the user
  email?: string; // recruiter / HR email
  link?: string; // link received in the offer (or URL being scanned)
}
export interface LiveData {
  domainAgeDays?: number | null;
  blocklist?: 'match' | 'no-match' | 'unavailable';
}

export const CAPS: Record<Category, number> = { money: 40, data: 30, identity: 40, website: 50, language: 25 };
export const CATEGORY_LABEL: Record<Category, Bi> = {
  money: { en: 'Money requests', hi: 'पैसे की माँग' },
  data: { en: 'Personal data', hi: 'निजी जानकारी' },
  identity: { en: 'Company & recruiter identity', hi: 'कंपनी और भर्तीकर्ता की पहचान' },
  website: { en: 'Website & links', hi: 'वेबसाइट और लिंक' },
  language: { en: 'Pressure & promises', hi: 'दबाव और वादे' },
};
export const levelOf = (score: number): Level => (score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low');

export const FREE_MAIL = ['gmail.com', 'yahoo.com', 'yahoo.in', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'live.com', 'rediffmail.com', 'protonmail.com', 'proton.me', 'icloud.com', 'aol.com', 'yandex.com', 'mail.com', 'zoho.com'];

/** Small reference list, used only to spot imitations. It is not a full registry. */
export const KNOWN: { brand: string; names: string[]; domains: string[] }[] = [
  { brand: 'tcs', names: ['tcs', 'tata consultancy'], domains: ['tcs.com'] },
  { brand: 'infosys', names: ['infosys'], domains: ['infosys.com'] },
  { brand: 'wipro', names: ['wipro'], domains: ['wipro.com'] },
  { brand: 'hcltech', names: ['hcl'], domains: ['hcltech.com', 'hcl.com'] },
  { brand: 'accenture', names: ['accenture'], domains: ['accenture.com'] },
  { brand: 'cognizant', names: ['cognizant'], domains: ['cognizant.com'] },
  { brand: 'capgemini', names: ['capgemini'], domains: ['capgemini.com'] },
  { brand: 'techmahindra', names: ['tech mahindra'], domains: ['techmahindra.com'] },
  { brand: 'deloitte', names: ['deloitte'], domains: ['deloitte.com'] },
  { brand: 'amazon', names: ['amazon'], domains: ['amazon.com', 'amazon.in', 'amazon.jobs'] },
  { brand: 'google', names: ['google'], domains: ['google.com', 'google.co.in'] },
  { brand: 'microsoft', names: ['microsoft'], domains: ['microsoft.com'] },
  { brand: 'flipkart', names: ['flipkart'], domains: ['flipkart.com', 'flipkartcareers.com'] },
  { brand: 'internshala', names: ['internshala'], domains: ['internshala.com'] },
  { brand: 'naukri', names: ['naukri'], domains: ['naukri.com'] },
  { brand: 'linkedin', names: ['linkedin'], domains: ['linkedin.com'] },
  { brand: 'binance', names: ['binance'], domains: ['binance.com'] },
  { brand: 'hssc', names: ['haryana staff selection', 'hssc'], domains: ['hssc.gov.in'] },
  { brand: 'upsc', names: ['union public service', 'upsc'], domains: ['upsc.gov.in'] },
  { brand: 'ssc', names: ['staff selection commission'], domains: ['ssc.gov.in'] },
];

const bi = (en: string, hi: string): Bi => ({ en, hi });
const MULTI = ['co.in', 'gov.in', 'nic.in', 'ac.in', 'org.in', 'net.in', 'edu.in', 'res.in', 'co.uk', 'org.uk', 'com.au', 'co.th'];

export function parseUrl(raw: string): URL | null {
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null;
    return u;
  } catch { return null; }
}
export function registrable(host: string): string {
  const h = host.toLowerCase().replace(/\.$/, '');
  if (/^[\d.]+$/.test(h)) return h;
  const p = h.split('.');
  return p.slice(MULTI.includes(p.slice(-2).join('.')) ? -3 : -2).join('.');
}
export const emailDomain = (e: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim()) ? e.trim().split('@')[1].toLowerCase() : null);

export function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
const skeleton = (s: string) => s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/[1i]/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
const sld = (domain: string) => domain.split('.')[0];

/** Is `domain` an imitation of `official`? Returns false when they are the same site. */
export function imitates(domain: string, official: string): boolean {
  if (domain === official) return false;
  const a = sld(domain), b = sld(official);
  if (a === b) return true; // same name, different ending
  const flat = a.replace(/-/g, ''), ref = b.replace(/-/g, '');
  if (skeleton(flat) === skeleton(ref)) return true;
  if (ref.length >= 5 && distance(flat, ref) <= 2) return true;
  if (ref.length >= 5 && skeleton(flat).includes(skeleton(ref))) return true;
  return a.split('-').includes(b);
}
export function brandImitation(host: string): { brand: string; domain: string } | null {
  const reg = registrable(host);
  if (KNOWN.some((k) => k.domains.includes(reg))) return null;
  const labels = host.toLowerCase().split(/[.-]/);
  for (const k of KNOWN) {
    const official = k.domains[0];
    if (k.brand.length <= 4) { if (labels.includes(k.brand)) return { brand: k.brand, domain: official }; }
    else if (imitates(reg, official) || labels.includes(k.brand)) return { brand: k.brand, domain: official };
  }
  return null;
}

interface Rule { id: string; category: Category; points: number; patterns: RegExp[]; negatable?: boolean; title: Bi; why: Bi; action: Bi }

export const RULES: Rule[] = [
  { id: 'fee', category: 'money', points: 30, negatable: true,
    patterns: [/(registration|security|processing|training|application|verification|joining|document(ation)?|interview|kit|laptop|id[- ]card)\s*(fee|fees|charge|charges|deposit|amount)/i, /refundable\s+(deposit|amount|fee)/i, /(pay|send|transfer|deposit)\s+(a\s+|an\s+|the\s+|of\s+)?(₹|rs\.?|inr)\s?[\d,]+/i, /(पंजीकरण|रजिस्ट्रेशन|सिक्योरिटी|प्रोसेसिंग|ट्रेनिंग)\s*(शुल्क|फीस|राशि)/, /(registration|security)\s+(ke liye|fees? bhej|paisa)/i],
    title: bi('You are being asked to pay money', 'आपसे पैसे देने को कहा जा रहा है'),
    why: bi('The message asks for a fee or deposit. Genuine recruitment should be independently verified before you make any payment.', 'संदेश में शुल्क या जमा राशि माँगी गई है। कोई भी भुगतान करने से पहले भर्ती की अलग से पुष्टि करें।'),
    action: bi('Do not pay. Confirm through the company’s official careers page or phone number.', 'भुगतान न करें। कंपनी के आधिकारिक करियर पेज या फ़ोन नंबर से पुष्टि करें।') },
  { id: 'paylink', category: 'money', points: 15, negatable: true,
    patterns: [/\b(upi|qr\s*code|google\s*pay|gpay|phonepe|paytm)\b/i, /[\w.-]+@(ok(axis|sbi|icici|hdfcbank)|ybl|upi|paytm)\b/i, /(क्यूआर|यूपीआई)/, /\b(crypto|usdt|bitcoin|gift card)\b/i],
    title: bi('Payment by QR, UPI or crypto', 'QR, UPI या क्रिप्टो से भुगतान'),
    why: bi('Money sent this way goes straight to the receiver and is hard to get back.', 'इस तरह भेजा गया पैसा सीधे पाने वाले के पास जाता है और वापस पाना कठिन होता है।'),
    action: bi('Do not scan the code or approve any payment request.', 'कोड स्कैन न करें और कोई भुगतान अनुरोध स्वीकार न करें।') },
  { id: 'otp', category: 'data', points: 30, negatable: true,
    patterns: [/\b(otp|cvv|upi pin|atm pin|net ?banking password)\b/i, /(anydesk|teamviewer|quicksupport|screen ?shar(e|ing) app)/i, /ओटीपी/],
    title: bi('Asks for OTP, PIN or remote access', 'OTP, PIN या रिमोट एक्सेस की माँग'),
    why: bi('No employer needs your OTP, PIN or control of your phone. These let someone take your money.', 'किसी नियोक्ता को आपका OTP, PIN या फ़ोन का नियंत्रण नहीं चाहिए। इनसे कोई आपका पैसा निकाल सकता है।'),
    action: bi('Never share these. Call your bank if you already did.', 'इन्हें कभी साझा न करें। कर चुके हैं तो तुरंत बैंक को फ़ोन करें।') },
  { id: 'docs', category: 'data', points: 20, negatable: true,
    patterns: [/(send|share|submit|upload|provide|whatsapp|bhej)[^.\n]{0,80}\b(aadhaa?r|pan card|passport|bank (account|details|statement)|cancelled che(que|ck)|debit card)/i, /\b(aadhaa?r|pan card|bank details)\b[^.\n]{0,60}(send|share|immediately|bhej)/i, /(आधार|पैन कार्ड|बैंक (विवरण|खाता))[^।\n]{0,40}(भेज|साझा)/],
    title: bi('Asks for bank details or ID documents early', 'बैंक विवरण या पहचान पत्र जल्दी माँगे गए'),
    why: bi('Your documents can be misused to open accounts or take loans in your name.', 'आपके दस्तावेज़ों से आपके नाम पर खाता खोला या लोन लिया जा सकता है।'),
    action: bi('Share documents only after you have verified the employer, through their official system.', 'नियोक्ता की पुष्टि के बाद ही, उनके आधिकारिक सिस्टम से दस्तावेज़ साझा करें।') },
  { id: 'code', category: 'data', points: 20,
    patterns: [/(download|clone|run|install)[^.\n]{0,60}(coding (assignment|test|task)|repository|repo\b|\.exe|\.apk|assessment (app|tool))/i],
    title: bi('Asks you to download or run a file', 'फ़ाइल डाउनलोड करने या चलाने को कहा गया'),
    why: bi('A “test” file can secretly install software that steals your passwords.', '“टेस्ट” वाली फ़ाइल चुपचाप पासवर्ड चुराने वाला सॉफ़्टवेयर लगा सकती है।'),
    action: bi('Do not run it on a personal or work device until the employer is verified.', 'नियोक्ता की पुष्टि से पहले इसे अपने या काम के डिवाइस पर न चलाएँ।') },
  { id: 'salary', category: 'language', points: 15,
    patterns: [/(earn|salary|income|stipend)[^.\n]{0,40}(₹|rs\.?|inr)\s?[\d,]{4,}[^.\n]{0,20}(per|a|\/)\s?(day|week)/i, /(₹|rs\.?|inr)\s?[\d,]{4,}\s?(per|a|\/)\s?day/i, /(guaranteed|assured)\s+(job|salary|income|placement|selection)/i, /(without|no)\s+(any\s+)?interview/i, /(1|2|one|two)[- ]?(2|3)?\s?hours?[^.\n]{0,40}(₹|rs\.?|inr)\s?[\d,]{4,}/i, /(रोज़|रोज|प्रतिदिन)[^।\n]{0,20}(₹|रुपये)\s?[\d,]{3,}/, /गारंटी/],
    title: bi('Promise sounds too good', 'वादा ज़रूरत से ज़्यादा अच्छा है'),
    why: bi('Very high pay for little work, or a job without any selection process, is a common bait.', 'कम काम के बदले बहुत अधिक वेतन, या बिना चयन प्रक्रिया की नौकरी, आम लालच है।'),
    action: bi('Compare with normal pay for this role and ask how you were selected.', 'इस पद के सामान्य वेतन से तुलना करें और पूछें कि चयन कैसे हुआ।') },
  { id: 'urgent', category: 'language', points: 15,
    patterns: [/(within|in)\s+(the\s+)?(next\s+)?\d+\s*(hours?|hrs?|minutes?)/i, /\b(urgent(ly)?|immediately|last chance|today only|act now|hurry)\b/i, /(limited|only \d+)\s+(seats?|slots?|vacanc)/i, /(offer|seat)[^.\n]{0,30}(cancel|expire|forfeit)/i, /(तुरंत|आज ही|जल्दी|अंतिम मौका)/, /\b(jaldi|turant|aaj hi)\b/i],
    title: bi('You are being rushed', 'आप पर जल्दबाज़ी का दबाव है'),
    why: bi('Scammers create hurry so you do not stop to check.', 'ठग जल्दी करवाते हैं ताकि आप जाँच न करें।'),
    action: bi('Slow down. A real employer will allow time to verify.', 'रुकें। असली नियोक्ता जाँच का समय देगा।') },
  { id: 'unpro', category: 'language', points: 10,
    patterns: [/dear (candidate|sir\s*\/?\s*madam|winner|user)/i, /congratulations?!{1,}[^.\n]{0,60}(selected|shortlisted)/i, /!!!+/, /\bkindly do the needful\b/i, /(whatsapp|telegram)\s+(only|me|us|our hr|number)/i, /(contact|message|join)[^.\n]{0,30}(on\s+)?telegram/i, /(like|rate|review)\s+(videos?|hotels?|products?)[^.\n]{0,40}(earn|paid|₹)/i],
    title: bi('Unprofessional or generic messaging', 'अव्यवस्थित या सामान्य संदेश'),
    why: bi('Generic greetings, chat-app-only contact and task-for-money messages are common in scams.', 'सामान्य अभिवादन, केवल चैट-ऐप संपर्क और टास्क के बदले पैसे वाले संदेश ठगी में आम हैं।'),
    action: bi('Ask for an email from the company’s own domain.', 'कंपनी के अपने डोमेन से ईमेल माँगें।') },
  { id: 'overseas', category: 'language', points: 15,
    patterns: [/(job|work|hiring|vacancy|position)[^.\n]{0,80}\b(bangkok|thailand|myanmar|cambodia|laos|dubai)\b/i, /\b(tourist|visit)\s+visa\b/i],
    title: bi('Overseas job that needs extra checking', 'विदेशी नौकरी जिसकी अतिरिक्त जाँच ज़रूरी है'),
    why: bi('Fake overseas offers have been used to traffic people into forced online-scam work.', 'नकली विदेशी ऑफ़र से लोगों को तस्करी कर जबरन ऑनलाइन ठगी का काम करवाया गया है।'),
    action: bi('Verify the recruiter on the government eMigrate portal and never travel to work on a visitor visa.', 'सरकारी eMigrate पोर्टल पर एजेंट की जाँच करें और विज़िटर वीज़ा पर काम के लिए न जाएँ।') },
];

const NEG_BEFORE = /\b(no|not|never|don'?t|do not|does not|doesn'?t|without|free of|will not|won'?t)\b[^.!?\n।]{0,40}$/i;
const NEG_AFTER = /^[^.!?\n।]{0,30}(नहीं|मत|\bis not (required|charged)|\bnot (required|charged))/i;

export function detectText(text: string): Finding[] {
  const out: Finding[] = [];
  for (const r of RULES) {
    let evidence: string | undefined;
    for (const p of r.patterns) {
      const re = new RegExp(p.source, p.flags.includes('g') ? p.flags : p.flags + 'g');
      for (const m of text.matchAll(re)) {
        const i = m.index ?? 0;
        if (r.negatable && (NEG_BEFORE.test(text.slice(Math.max(0, i - 60), i)) || NEG_AFTER.test(text.slice(i + m[0].length, i + m[0].length + 40)))) continue;
        evidence = m[0].trim();
        break;
      }
      if (evidence) break;
    }
    if (evidence) out.push({ id: r.id, category: r.category, points: r.points, title: r.title, why: r.why, action: r.action, evidence });
  }
  return out;
}

export function extractContacts(text: string) {
  const emails = [...new Set(text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? [])];
  const urls = [...new Set((text.match(/\b(https?:\/\/[^\s<>")]+|www\.[^\s<>")]+)/gi) ?? []).map((u) => u.replace(/[.,;]+$/, '')))];
  return { emails, urls };
}

export function analyzeUrl(raw: string, official?: string, live?: LiveData): Finding[] {
  const u = parseUrl(raw);
  if (!u) return [];
  const host = u.hostname.toLowerCase(), reg = registrable(host), out: Finding[] = [];
  const add = (id: string, points: number, title: Bi, why: Bi, action: Bi, evidence = host) =>
    out.push({ id, category: 'website', points, title, why, action, evidence });
  const open = bi('Do not enter details here. Type the official address yourself.', 'यहाँ जानकारी न भरें। आधिकारिक पता खुद टाइप करें।');
  if (live?.blocklist === 'match') add('blocklist', 50, bi('Listed in a phishing / threat database', 'फ़िशिंग / खतरा डेटाबेस में दर्ज'), bi('A threat database has reported this address as dangerous.', 'एक खतरा डेटाबेस ने इस पते को खतरनाक बताया है।'), bi('Do not open it.', 'इसे न खोलें।'));
  const officialDomain = official ? parseUrl(official)?.hostname : undefined;
  const target = officialDomain ? registrable(officialDomain) : undefined;
  const brand = brandImitation(host);
  if ((target && imitates(reg, target)) || brand) {
    const real = target && imitates(reg, target) ? target : brand!.domain;
    add('lookalike', 35, bi('Looks like a copy of another website’s name', 'किसी दूसरी वेबसाइट के नाम की नकल लगती है'), bi(`This address resembles ${real} but is a different website.`, `यह पता ${real} जैसा दिखता है पर अलग वेबसाइट है।`), open);
  }
  if (live?.domainAgeDays != null && live.domainAgeDays < 180) add('newdomain', live.domainAgeDays < 30 ? 25 : 15, bi('Website address is very new', 'वेबसाइट का पता बहुत नया है'), bi(`This domain was registered about ${live.domainAgeDays} days ago. Fake sites are often new.`, `यह डोमेन लगभग ${live.domainAgeDays} दिन पहले पंजीकृत हुआ। नकली साइटें अक्सर नई होती हैं।`), open);
  if (/^http:\/\//i.test(raw.trim())) add('http', 15, bi('No secure connection (HTTP)', 'सुरक्षित कनेक्शन नहीं (HTTP)'), bi('Anything you type can be read on the way. HTTPS alone does not make a site genuine either.', 'आपकी टाइप की गई जानकारी रास्ते में पढ़ी जा सकती है। केवल HTTPS होने से भी साइट असली नहीं हो जाती।'), open, u.protocol);
  if (/^[\d.]+$/.test(host)) add('ip', 25, bi('Numbers used instead of a website name', 'वेबसाइट नाम की जगह अंक'), bi('Real employers do not send candidates to a bare number address.', 'असली नियोक्ता केवल अंकों वाले पते पर नहीं भेजते।'), open);
  if (host.includes('xn--')) add('punycode', 25, bi('Uses special look-alike characters', 'मिलते-जुलते विशेष अक्षरों का प्रयोग'), bi('Some letters may only look like English letters.', 'कुछ अक्षर केवल अंग्रेज़ी जैसे दिखते हैं।'), open);
  if (/(^|\.)(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|is\.gd|rb\.gy|shorturl\.at)$/.test(host)) add('short', 15, bi('Shortened link hides the destination', 'छोटा लिंक असली पता छिपाता है'), bi('You cannot see where it goes before opening it.', 'खोलने से पहले पता नहीं चलता कि यह कहाँ ले जाएगा।'), open);
  if (/\.(xyz|top|click|icu|buzz|tk|ml|gq|cf|work|loan|zip)$/.test(host)) add('tld', 10, bi('Unusual website ending', 'वेबसाइट का असामान्य अंत'), bi('This ending is cheap and often misused. That alone proves nothing.', 'यह अंत सस्ता है और अक्सर दुरुपयोग होता है। केवल इससे कुछ साबित नहीं होता।'), open);
  if (/(sarkari|govt?|yojana|recruit|bharti)/.test(host) && !/\.(gov|nic)\.in$/.test(host)) add('govlike', 20, bi('Government-style name without .gov.in', '.gov.in के बिना सरकारी जैसा नाम'), bi('Indian government sites normally end in .gov.in or .nic.in.', 'भारत की सरकारी साइटें आम तौर पर .gov.in या .nic.in पर खत्म होती हैं।'), open);
  if (u.username || host.split('.').length > 4 || (host.match(/-/g)?.length ?? 0) >= 3) add('pattern', 10, bi('Confusing address pattern', 'उलझा हुआ पता'), bi('Extra dots, dashes or an @ sign can hide the real website.', 'अतिरिक्त बिंदु, डैश या @ असली वेबसाइट छिपा सकते हैं।'), open);
  return out;
}

export function crossCheck(input: ScanInput): { rows: CrossRow[]; findings: Finding[] } {
  const rows: CrossRow[] = [], findings: Finding[] = [];
  const name = (input.company ?? '').trim();
  const site = input.website ? parseUrl(input.website) : null;
  const reg = site ? registrable(site.hostname) : null;
  const mail = input.email ? emailDomain(input.email) : null;
  if (!name && !reg && !mail) return { rows, findings };
  const known = name ? KNOWN.find((k) => k.names.some((n) => new RegExp(`(^|[^a-z])${n}([^a-z]|$)`, 'i').test(name))) : undefined;
  const add = (id: string, points: number, title: Bi, why: Bi, evidence: string) =>
    findings.push({ id, category: 'identity', points, title, why, evidence, action: bi('Contact the company using details from a source you found yourself.', 'खुद खोजे गए स्रोत के संपर्क से कंपनी से पूछें।') });

  // 1. company name vs website
  if (!name || !reg) rows.push({ key: 'name', status: 'unverified', detail: bi('Enter both company name and website to compare.', 'तुलना के लिए कंपनी का नाम और वेबसाइट दोनों भरें।') });
  else {
    const words = name.toLowerCase().replace(/\b(pvt|private|limited|ltd|llp|inc|india|technologies|technology|solutions|services|the)\b/g, ' ').split(/[^a-z0-9]+/).filter(Boolean);
    const label = sld(reg).replace(/-/g, '');
    const initials = words.map((w) => w[0]).join('');
    const nameOk = words.some((w) => w.length > 2 && label.includes(w)) || (initials.length > 2 && label.startsWith(initials));
    if (known && !known.domains.includes(reg)) {
      rows.push({ key: 'name', status: 'mismatch', detail: bi(`Our reference list has ${known.domains[0]} for this company, not ${reg}.`, `हमारी संदर्भ सूची में इस कंपनी का डोमेन ${known.domains[0]} है, ${reg} नहीं।`) });
      add('brandsite', 25, bi('Website does not match the company', 'वेबसाइट कंपनी से मेल नहीं खाती'), bi(`The offer uses the name ${name} but the website is not the one on record.`, `ऑफ़र में ${name} का नाम है पर वेबसाइट दर्ज वेबसाइट नहीं है।`), reg);
    } else if (known) rows.push({ key: 'name', status: 'match', detail: bi(`${reg} is on our reference list for this company.`, `${reg} इस कंपनी के लिए हमारी संदर्भ सूची में है।`) });
    else if (nameOk) rows.push({ key: 'name', status: 'warn', detail: bi('Name and address look consistent, but this does not prove the company owns it.', 'नाम और पता मिलते हैं, पर इससे स्वामित्व साबित नहीं होता।') });
    else {
      rows.push({ key: 'name', status: 'mismatch', detail: bi(`“${name}” does not appear in ${reg}.`, `${reg} में “${name}” नहीं दिखता।`) });
      add('namesite', 15, bi('Company name and website differ', 'कंपनी का नाम और वेबसाइट अलग हैं'), bi('The website address does not reflect the company name. Some companies do this, so check it.', 'वेबसाइट के पते में कंपनी का नाम नहीं है। कुछ कंपनियाँ ऐसा करती हैं, इसलिए जाँच लें।'), reg);
    }
  }

  // 2. website vs link received
  const link = input.link ? parseUrl(input.link) : null;
  if (!reg) rows.push({ key: 'website', status: 'unverified', detail: bi('No official website given.', 'आधिकारिक वेबसाइट नहीं दी गई।') });
  else if (link && registrable(link.hostname) !== reg) {
    rows.push({ key: 'website', status: 'mismatch', detail: bi(`The link you received (${registrable(link.hostname)}) is not ${reg}.`, `मिला हुआ लिंक (${registrable(link.hostname)}) ${reg} नहीं है।`) });
    add('linksite', 20, bi('Link goes to a different website', 'लिंक किसी दूसरी वेबसाइट पर जाता है'), bi('The offer sends you somewhere other than the official site.', 'ऑफ़र आपको आधिकारिक साइट के बजाय कहीं और भेज रहा है।'), registrable(link.hostname));
  } else if (link) rows.push({ key: 'website', status: 'match', detail: bi('The received link is on the website you gave.', 'मिला लिंक आपकी दी हुई वेबसाइट पर ही है।') });
  else rows.push({ key: 'website', status: 'unverified', detail: bi('No received link to compare with.', 'तुलना के लिए कोई मिला हुआ लिंक नहीं।') });

  // 3. HR email vs website
  if (!mail) rows.push({ key: 'email', status: 'unverified', detail: bi('No valid HR email given.', 'मान्य HR ईमेल नहीं दिया गया।') });
  else if (FREE_MAIL.includes(mail)) {
    rows.push({ key: 'email', status: 'mismatch', detail: bi(`${mail} is a free personal email service.`, `${mail} एक मुफ़्त निजी ईमेल सेवा है।`) });
    add('freemail', 20, bi('Recruiter uses a personal email', 'भर्तीकर्ता निजी ईमेल इस्तेमाल कर रहा है'), bi('Anyone can create this address. Established companies usually write from their own domain.', 'यह पता कोई भी बना सकता है। स्थापित कंपनियाँ आम तौर पर अपने डोमेन से लिखती हैं।'), input.email!.trim());
  } else if (!reg) rows.push({ key: 'email', status: 'unverified', detail: bi('Add the official website to compare the email domain.', 'ईमेल डोमेन की तुलना के लिए आधिकारिक वेबसाइट जोड़ें।') });
  else if (registrable(mail) === reg) rows.push({ key: 'email', status: 'match', detail: bi(`Email domain matches ${reg}. Sender addresses can still be faked.`, `ईमेल डोमेन ${reg} से मेल खाता है। प्रेषक पता फिर भी नकली हो सकता है।`) });
  else {
    const copy = imitates(registrable(mail), reg);
    rows.push({ key: 'email', status: 'mismatch', detail: bi(`Email is from ${mail}, not ${reg}.`, `ईमेल ${mail} से है, ${reg} से नहीं।`) });
    add(copy ? 'maillook' : 'mailother', copy ? 30 : 20, copy ? bi('Email domain imitates the company', 'ईमेल डोमेन कंपनी की नकल करता है') : bi('Email domain does not match the company', 'ईमेल डोमेन कंपनी से मेल नहीं खाता'), bi('The recruiter’s address does not belong to the website given for the company.', 'भर्तीकर्ता का पता कंपनी की दी गई वेबसाइट का नहीं है।'), mail);
  }
  return { rows, findings };
}

export function analyze(input: ScanInput, live?: LiveData): Analysis {
  const text = (input.text ?? '').slice(0, 20000);
  const found = extractContacts(text);
  const email = input.email?.trim() || found.emails[0];
  const link = input.link?.trim() || found.urls[0];
  const cross = crossCheck({ ...input, email, link });
  const findings = [...detectText(text), ...cross.findings];
  if (link) findings.push(...analyzeUrl(link, input.website, live));
  if (input.website && (!link || parseUrl(link)?.hostname !== parseUrl(input.website)?.hostname)) {
    // still check the given website itself for risky patterns
    for (const f of analyzeUrl(input.website)) if (!findings.some((x) => x.id === f.id)) findings.push(f);
  }
  findings.sort((a, b) => b.points - a.points);
  const breakdown = (Object.keys(CAPS) as Category[]).map((category) => {
    const raw = findings.filter((f) => f.category === category).reduce((s, f) => s + f.points, 0);
    return { category, raw, counted: Math.min(raw, CAPS[category]), cap: CAPS[category] };
  });
  const total = Math.min(100, breakdown.reduce((s, b) => s + b.counted, 0));
  // A confirmed threat-database match is always High, whatever else was found.
  const score = live?.blocklist === 'match' ? Math.max(total, 75) : total;
  const checks = [
    { label: bi('Message wording rules', 'संदेश की भाषा के नियम'), ran: !!text },
    { label: bi('Company cross-check', 'कंपनी क्रॉस-चेक'), ran: cross.rows.some((r) => r.status !== 'unverified') },
    { label: bi('Link pattern and spelling check', 'लिंक पैटर्न और वर्तनी जाँच'), ran: !!(link || input.website) },
    { label: bi('Domain registration age (live)', 'डोमेन पंजीकरण आयु (लाइव)'), ran: live?.domainAgeDays != null },
    { label: bi('Threat database (live)', 'खतरा डेटाबेस (लाइव)'), ran: !!live?.blocklist && live.blocklist !== 'unavailable' },
  ];
  return { score, level: levelOf(score), findings, breakdown, cross: cross.rows, checks };
}

/** Masks ID, card, account and phone numbers before text is stored or sent to an AI service. */
export const redact = (t: string) =>
  t.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[PAN]')
    .replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}(?:[ -]?\d{4})?\b/g, '[ID/CARD NUMBER]')
    .replace(/(?:\+91[ -]?)?\b[6-9]\d{4}[ -]?\d{5}\b/g, '[PHONE]')
    .replace(/\b\d{9,18}\b/g, '[ACCOUNT NUMBER]');
