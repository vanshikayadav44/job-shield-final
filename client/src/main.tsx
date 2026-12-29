import { createRoot } from 'react-dom/client';
import './index.css';
import { AppProvider, useApp } from './lib/app';
import { Navbar, Footer, ModeBanner } from './components/ui';
import { Home } from './pages/Home';
import { Checker, Company, Scanner, Screenshot, Pdf } from './pages/Tools';
import { Cases, Dashboard, Help, Report, HistoryPage } from './pages/More';

const PAGES: Record<string, () => React.JSX.Element> = { home: Home, checker: Checker, company: Company, scanner: Scanner, screenshot: Screenshot, pdf: Pdf, cases: Cases, dashboard: Dashboard, help: Help, report: Report, history: HistoryPage };

function Shell() {
  const { page } = useApp();
  const Current = PAGES[page] ?? Home;
  return (<><Navbar /><ModeBanner /><main><Current key={page} /></main><Footer /></>);
}
createRoot(document.getElementById('root')!).render(<AppProvider><Shell /></AppProvider>);
