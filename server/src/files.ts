/** Uploads stay in memory, are type-checked by content, parsed as data only and never executed. */
import { createWorker } from 'tesseract.js';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';

export const MAX_BYTES = 5 * 1024 * 1024;

export function sniff(b: Buffer): 'png' | 'jpeg' | 'webp' | 'pdf' | null {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (b.subarray(0, 5).toString() === '%PDF-') return 'pdf';
  return null;
}

/** Language data comes from the installed npm packages, so OCR needs no network. */
function languageDir() {
  mkdirSync('data/tessdata', { recursive: true });
  for (const l of ['eng', 'hin']) {
    const to = `data/tessdata/${l}.traineddata.gz`;
    if (!existsSync(to)) copyFileSync(`node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, to);
  }
  return 'data/tessdata';
}

export async function ocr(image: Buffer): Promise<string> {
  const worker = await createWorker(['eng', 'hin'], 1, { langPath: languageDir(), cacheMethod: 'none', errorHandler: (e) => console.error(e) });
  try { return (await worker.recognize(image)).data.text.trim(); }
  finally { await worker.terminate(); }
}

export async function pdfText(data: Buffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(data) });
  try {
    const doc = await task.promise;
    let out = '';
    for (let i = 1; i <= Math.min(doc.numPages, 10); i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      out += content.items.map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : ' ') : '')).join('') + '\n';
    }
    return out.trim();
  } finally { await task.destroy(); }
}
