/** App-wide state: language, hash route, backend status, latest result and history. */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Analysis, Bi, Lang, ScanInput } from '../../../shared/engine';

export type Features = { ai: boolean; safeBrowsing: boolean; domainAge: boolean };
export interface Result {
  analysis: Analysis;
  input: ScanInput;
  kind: 'offer' | 'company' | 'url' | 'screenshot' | 'pdf';
  text?: string;
  ai?: { summary: Bi; observations: { quote: string; note: Bi }[] } | null;
  aiStatus?: string;
  blocklist?: string;
  domainAgeDays?: number | null;
  mode: 'server' | 'demo';
}
export interface HistoryItem { id: number; kind: string; label: string; score: number; level: string; createdAt: string }

/** Hindi text for error messages raised by the server or the file readers. */
const ERRORS: Record<string, string> = {
  'Enter something to check.': 'जाँच के लिए कुछ भरें।',
  'Enter a valid website address.': 'सही वेबसाइट पता लिखें।',
  'Invalid email address': 'सही ईमेल पता लिखें।',
  'Upload a PNG, JPG, WEBP or PDF file (maximum 5 MB).': 'PNG, JPG, WEBP या PDF फ़ाइल अपलोड करें (अधिकतम 5 MB)।',
  'Could not read this file. Try a clearer image, or paste the text.': 'फ़ाइल पढ़ी नहीं जा सकी। साफ़ चित्र आज़माएँ या टेक्स्ट पेस्ट करें।',
  'No readable text found. Scanned PDFs: upload a screenshot of the page instead.': 'पढ़ने योग्य टेक्स्ट नहीं मिला। स्कैन की हुई PDF के लिए पेज का स्क्रीनशॉट अपलोड करें।',
  'No readable text found in this PDF. Upload a screenshot of the page instead.': 'इस PDF में टेक्स्ट नहीं मिला। पेज का स्क्रीनशॉट अपलोड करें।',
  'No readable text found. Try a clearer screenshot or paste the text.': 'टेक्स्ट नहीं मिला। साफ़ स्क्रीनशॉट आज़माएँ या टेक्स्ट पेस्ट करें।',
  'This browser could not run text recognition in demo mode. Paste the message text below, or run the full app locally (English + Hindi OCR).': 'यह ब्राउज़र डेमो मोड में टेक्स्ट पहचान नहीं चला सका। संदेश पेस्ट करें या पूरा ऐप अपने कंप्यूटर पर चलाएँ।',
  'File is larger than 5 MB.': 'फ़ाइल 5 MB से बड़ी है।',
  'Enter a valid email and a password of at least 8 characters.': 'सही ईमेल और कम से कम 8 अक्षरों का पासवर्ड भरें।',
  'This email is already registered.': 'यह ईमेल पहले से रजिस्टर है।',
  'Wrong email or password.': 'गलत ईमेल या पासवर्ड।',
  'Sign in first.': 'पहले साइन इन करें।',
  'Too many requests, please try again later.': 'बहुत अधिक अनुरोध। थोड़ी देर बाद कोशिश करें।',
};
export const errorText = (message: string, lang: Lang) => (lang === 'hi' ? ERRORS[message] ?? 'कुछ गड़बड़ हुई। फिर कोशिश करें।' : message);

export const store = {
  get<T>(k: string, d: T): T { try { return JSON.parse(localStorage.getItem('js:' + k) ?? '') as T; } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem('js:' + k, JSON.stringify(v)); } catch { /* storage may be blocked */ } },
};

interface Ctx {
  lang: Lang; setLang(l: Lang): void;
  L(en: string, hi: string): string;
  tr(b: Bi): string;
  page: string; go(p: string): void;
  server: Features | null | undefined; // undefined = checking, null = demo mode
  result: Result | null; setResult(r: Result): void;
  history: HistoryItem[]; clearHistory(): void;
}
const AppCtx = createContext<Ctx>(null!);
export const useApp = () => useContext(AppCtx);

const readHash = () => location.hash.slice(1) || 'home';

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => store.get<Lang>('lang', 'en'));
  const [page, setPage] = useState(readHash);
  const [server, setServer] = useState<Features | null | undefined>(undefined);
  const [result, setResultState] = useState<Result | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => store.get<HistoryItem[]>('history', []));

  useEffect(() => {
    const onHash = () => { setPage(readHash()); scrollTo(0, 0); };
    addEventListener('hashchange', onHash);
    fetch('api/health').then((r) => (r.ok ? r.json() : null)).then((d) => setServer(d?.features ?? null)).catch(() => setServer(null));
    return () => removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; store.set('lang', lang); }, [lang]);

  const value: Ctx = {
    lang, setLang: setLangState,
    L: (en, hi) => (lang === 'hi' ? hi : en),
    tr: (b) => b[lang],
    page,
    go: (p) => { if (readHash() === p) scrollTo(0, 0); else location.hash = p; setPage(p); },
    server, result,
    setResult: (r) => {
      setResultState(r);
      let host = '';
      try { const u = r.input.link || r.input.website; if (u) host = new URL(u.includes('://') ? u : 'https://' + u).hostname; } catch { /* label only */ }
      const item: HistoryItem = { id: Date.now(), kind: r.kind, label: r.input.company || host || 'Untitled check', score: r.analysis.score, level: r.analysis.level, createdAt: new Date().toISOString() };
      setHistory((h) => { const next = [item, ...h].slice(0, 30); store.set('history', next); return next; });
    },
    history,
    clearHistory: () => { setHistory([]); store.set('history', []); },
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
