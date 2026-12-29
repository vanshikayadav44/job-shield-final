import { useEffect, useState, type ReactNode } from 'react';
import { ShieldCheck, Menu, X, Languages, ExternalLink, FlaskConical, Radio, Phone } from 'lucide-react';
import { useApp } from '../lib/app';

export const NAV: [string, string, string][] = [
  ['checker', 'Offer Checker', 'ऑफ़र जाँच'],
  ['company', 'Company Check', 'कंपनी जाँच'],
  ['scanner', 'Link Scanner', 'लिंक स्कैनर'],
  ['screenshot', 'Screenshot', 'स्क्रीनशॉट'],
  ['pdf', 'PDF', 'PDF'],
  ['cases', 'Case Studies', 'केस स्टडी'],
  ['dashboard', 'Threats', 'खतरे'],
  ['help', 'Emergency', 'आपातकाल'],
];

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-lg font-bold tracking-wide">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-cyan to-violet text-ink"><ShieldCheck size={21} /></span>
      JOB<span className="-ml-2 text-cyan">SHIELD</span>
    </span>
  );
}

export function Navbar() {
  const { page, lang, setLang, L } = useApp();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [page]);
  const links = [...NAV, ['report', 'Report', 'रिपोर्ट'], ['history', 'History', 'इतिहास']].map(([id, en, hi]) => (
    <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}
      className={`rounded-lg px-2.5 py-2 text-sm whitespace-nowrap transition ${page === id ? 'bg-white/10 text-cyan' : 'text-muted hover:text-white'}`}>{L(en, hi)}</a>
  ));
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <a href="#home" aria-label="JobShield home"><Logo /></a>
        <nav className="ml-4 hidden flex-1 flex-wrap xl:flex">{links}</nav>
        <button className="btn btn-ghost ml-auto !px-3 !py-2 text-sm" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} aria-label="Change language">
          <Languages size={16} /> {lang === 'en' ? 'हिंदी' : 'English'}
        </button>
        <button className="btn btn-ghost !p-2 xl:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
      </div>
      {open && <nav className="grid grid-cols-2 gap-1 border-t border-white/10 px-4 py-3 sm:grid-cols-3 xl:hidden">{links}</nav>}
    </header>
  );
}

export function ModeBanner() {
  const { server, L } = useApp();
  if (server === undefined) return null;
  if (server === null) return (
    <div className="border-b border-amber-300/30 bg-amber-300/10 px-4 py-2 text-center text-xs text-amber-200">
      <FlaskConical className="mr-1 inline" size={14} /><b>DEMO MODE</b> · {L('Rule-based checks run in your browser. No AI, domain-age or phishing-database lookup is performed.', 'नियम-आधारित जाँच आपके ब्राउज़र में होती है। AI, डोमेन आयु या फ़िशिंग डेटाबेस की जाँच नहीं होती।')}
    </div>
  );
  const status = [['AI', server.ai], [L('Safe Browsing', 'सेफ़ ब्राउज़िंग'), server.safeBrowsing], [L('Domain lookup', 'डोमेन लुकअप'), server.domainAge]] as const;
  return (
    <div className="border-b border-white/10 px-4 py-2 text-center text-xs text-muted">
      <Radio className="mr-1 inline text-cyan" size={14} />{status.map(([n, on]) => `${n}: ${on ? L('configured', 'चालू') : L('not configured (DEMO)', 'चालू नहीं (डेमो)')}`).join(' · ')}
    </div>
  );
}

export function Page({ title, sub, icon, children }: { title: string; sub: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="rise mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8 flex items-start gap-4">
        <span className="glass grid size-14 shrink-0 place-items-center text-cyan">{icon}</span>
        <div><h1 className="text-3xl font-bold sm:text-4xl">{title}</h1><p className="mt-1 max-w-2xl text-muted">{sub}</p></div>
      </div>
      {children}
    </div>
  );
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`glass p-5 sm:p-6 ${className}`}>{children}</div>;
export const Label = ({ label, error, children }: { label: string; error?: string; children: ReactNode }) => (
  <label className="block text-sm font-medium">
    <span className="mb-1.5 block text-muted">{label}</span>{children}
    {error && <span role="alert" className="mt-1 block text-rose-300">{error}</span>}
  </label>
);
export const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-cyan underline-offset-4 hover:underline">{children} <ExternalLink className="inline" size={13} /></a>
);

export function Footer() {
  const { L } = useApp();
  return (
    <footer className="mt-20 border-t border-white/10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div><Logo /><p className="mt-3 text-muted">{L('Check before you pay.', 'पैसे देने से पहले जाँचें।')}</p></div>
        <div><h3 className="mb-3 font-semibold">{L('Tools', 'टूल')}</h3>{NAV.slice(0, 5).map(([id, en, hi]) => <a key={id} href={'#' + id} className="block py-1 text-muted hover:text-cyan">{L(en, hi)}</a>)}</div>
        <div><h3 className="mb-3 font-semibold">{L('Official help', 'आधिकारिक सहायता')}</h3>
          <p className="py-1"><Ext href="https://cybercrime.gov.in/">cybercrime.gov.in</Ext></p>
          <p className="py-1 text-muted"><Phone className="mr-1 inline" size={14} />{L('Cybercrime helpline', 'साइबर अपराध हेल्पलाइन')}: <b className="text-white">1930</b></p>
          <p className="py-1"><Ext href="https://sancharsaathi.gov.in/">Sanchar Saathi (Chakshu)</Ext></p>
        </div>
        <p className="text-muted">{L('JobShield is an independent student project, not a government service. Results are risk indicators, not proof that an offer is genuine or fraudulent.', 'JobShield एक स्वतंत्र छात्र प्रोजेक्ट है, सरकारी सेवा नहीं। परिणाम जोखिम के संकेत हैं, असली या नकली होने का प्रमाण नहीं।')}</p>
      </div>
    </footer>
  );
}
