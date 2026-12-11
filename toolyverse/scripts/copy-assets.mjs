// Copies files the browser loads at run time into /public: the pdf.js worker (matching the
// installed pdfjs-dist), the OCR engine and language data (from the editor, so both use the same
// Tesseract version) and, when it has been built, the PDF editor app.
import { cpSync, existsSync, mkdirSync, copyFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');

mkdirSync(join(pub, 'pdfjs'), { recursive: true });
copyFileSync(join(root, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'), join(pub, 'pdfjs/pdf.worker.min.mjs'));

const ocr = join(root, '../pdf-editor/public/ocr');
if (existsSync(ocr)) cpSync(ocr, join(pub, 'ocr'), { recursive: true });
else console.log('copy-assets: OCR files not found: run "npm install" in pdf-editor first (Image to Text needs them).');

const editor = join(root, '../pdf-editor/dist-embed');
if (existsSync(editor)) {
  cpSync(editor, join(pub, 'pdf-editor/app'), { recursive: true });
  console.log('copy-assets: pdf.js worker and the PDF editor copied to public/');
} else {
  console.log('copy-assets: pdf.js worker copied. (PDF editor not built yet: run "npm run build:editor".)');
}

// The HSN & SAC Code Finder's list, from the GST portal's spreadsheet in data/hsn.
const { buildHsn } = await import('./build-hsn.mjs');
buildHsn();

// The Background Remover: the ONNX runtime's WebAssembly build (loaded by the page at run time,
// not bundled) and the MODNet model with its licence. Copied only when changed: they are large.
const copyChanged = (from, to) => {
  if (!existsSync(from)) return console.log(`copy-assets: ${from} not found (the Background Remover needs it).`);
  mkdirSync(dirname(to), { recursive: true });
  const a = statSync(from);
  const b = existsSync(to) ? statSync(to) : null;
  if (!b || b.size !== a.size || b.mtimeMs < a.mtimeMs) copyFileSync(from, to);
};
for (const f of ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'])
  copyChanged(join(root, 'node_modules/onnxruntime-web/dist', f), join(pub, 'ort', f));
copyChanged(join(root, 'data/models/modnet/model_quantized.onnx'), join(pub, 'models/modnet-quantized.onnx'));
copyChanged(join(root, 'data/models/modnet/LICENSE.txt'), join(pub, 'models/modnet-LICENSE.txt'));

// Word to PDF bundles docx-preview (Apache License 2.0); its licence is offered on the tool's page.
copyChanged(join(root, 'node_modules/docx-preview/LICENSE'), join(pub, 'licenses/docx-preview-LICENSE.txt'));
