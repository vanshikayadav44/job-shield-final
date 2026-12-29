/** In-browser text extraction for demo mode. The file never leaves the device. */
import * as pdfjs from 'pdfjs-dist';
import * as pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs';
(globalThis as any).pdfjsWorker = pdfWorker;

export async function extractPdf(file: File): Promise<string> {
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    let out = '';
    for (let i = 1; i <= Math.min(doc.numPages, 10); i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      out += content.items.map((it: any) => (it.str ?? '') + (it.hasEOL ? '\n' : ' ')).join('') + '\n';
    }
    return out.trim();
  } finally { await task.destroy(); }
}

const loadScript = (src: string) => new Promise<void>((ok, fail) => {
  const s = document.createElement('script');
  s.src = src; s.onload = () => ok(); s.onerror = () => { s.remove(); fail(new Error('load')); };
  document.head.appendChild(s);
});

/** English OCR with engine and language data shipped with the app (dist/ocr). */
export async function extractImage(file: File, progress: (m: string) => void): Promise<string> {
  const run = async () => {
    const w = window as any;
    const asset = (name: string) => new URL('ocr/' + name, document.baseURI).href;
    if (!w.Tesseract) await loadScript(asset('tesseract.min.js'));
    const worker = await w.Tesseract.createWorker('eng', 1, {
      workerPath: asset('worker.js'),
      corePath: asset('tesseract-core-simd-lstm.wasm.js'),
      langPath: 'https://bundled.invalid', // never contacted: worker.js serves the data itself
      cacheMethod: 'none',
      logger: (m: any) => m.status === 'recognizing text' && progress(`${Math.round(m.progress * 100)}%`),
    });
    try { return ((await worker.recognize(file)).data.text as string).trim(); }
    finally { await worker.terminate(); }
  };
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, fail) => { timer = setTimeout(() => fail(new Error('timeout')), 60000); });
  try { return await Promise.race([run(), timeout]); }
  catch { throw new Error('This browser could not run text recognition in demo mode. Paste the message text below, or run the full app locally (English + Hindi OCR).'); }
  finally { clearTimeout(timer!); }
}
