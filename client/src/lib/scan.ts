/** Talks to the backend when it exists; otherwise runs the same rules in the browser (DEMO MODE). */
import { analyze, type ScanInput } from '../../../shared/engine';
import { store, type Result } from './app';

const headers = (): Record<string, string> => {
  const token = store.get<{ token?: string }>('session', {}).token;
  return token ? { authorization: `Bearer ${token}` } : {};
};
async function read(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Request failed. Please try again.');
  return data as any;
}
export const api = {
  auth: (mode: 'login' | 'register', email: string, password: string) =>
    fetch(`api/auth/${mode}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) }).then(read),
  history: () => fetch('api/history', { headers: headers() }).then(read),
  clearHistory: () => fetch('api/history', { method: 'DELETE', headers: headers() }).then(read),
};

export async function scan(input: ScanInput, kind: Result['kind'], hasServer: boolean, aiConsent = false): Promise<Result> {
  if (hasServer) {
    const data = await fetch('api/scan', { method: 'POST', headers: { 'content-type': 'application/json', ...headers() }, body: JSON.stringify({ ...input, kind, aiConsent }) }).then(read);
    return { ...data, input, kind, text: input.text, mode: 'server' };
  }
  await new Promise((r) => setTimeout(r, 500));
  return { analysis: analyze(input), input, kind, text: input.text, mode: 'demo' };
}

export async function scanFile(file: File, hasServer: boolean, aiConsent: boolean, progress: (m: string) => void): Promise<Result> {
  const kind = file.type === 'application/pdf' ? 'pdf' : 'screenshot';
  if (hasServer) {
    const body = new FormData();
    body.append('aiConsent', String(aiConsent));
    body.append('file', file);
    const data = await fetch('api/upload', { method: 'POST', headers: headers(), body }).then(read);
    return { ...data, input: { text: data.text }, kind, mode: 'server' };
  }
  const { extractPdf, extractImage } = await import('./extract');
  const text = (kind === 'pdf' ? await extractPdf(file) : await extractImage(file, progress)).slice(0, 20000);
  if (!text) throw new Error(kind === 'pdf' ? 'No readable text found in this PDF. Upload a screenshot of the page instead.' : 'No readable text found. Try a clearer screenshot or paste the text.');
  return { analysis: analyze({ text }), input: { text }, kind, text, mode: 'demo' };
}
