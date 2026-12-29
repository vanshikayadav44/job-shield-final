import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';

export default defineConfig({
  root: 'client',
  base: './',
  plugins: [react(), tailwindcss(), {
    name: 'ocr-assets', // self-hosted so demo-mode OCR needs no third-party host
    closeBundle() {
      const b64 = readFileSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz').toString('base64');
      mkdirSync('dist/ocr', { recursive: true });
      // The worker carries the English data and answers its own request for it.
      const shim = `self.OCR_ENG="${b64}";const realFetch=self.fetch.bind(self);self.fetch=(u,o)=>String(u).endsWith('eng.traineddata.gz')?Promise.resolve(new Response(Uint8Array.from(atob(self.OCR_ENG),c=>c.charCodeAt(0)))):realFetch(u,o);\n`;
      writeFileSync('dist/ocr/worker.js', shim + readFileSync('node_modules/tesseract.js/dist/worker.min.js', 'utf8'));
      for (const f of ['tesseract.js/dist/tesseract.min.js', 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js'])
        copyFileSync(`node_modules/${f}`, `dist/ocr/${f.split('/').pop()}`);
    },
  }],
  build: { outDir: '../dist', emptyOutDir: true },
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
