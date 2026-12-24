import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = 'C:\\Users\\user\\.gemini\\antigravity\\brain\\a4bda28a-25dd-4940-9f4d-44e0f06fa9e8\\scratch\\stills_v2_check';
mkdirSync(outDir, { recursive: true });

const serveUrl = await bundle({
  entryPoint: path.join(rootDir, 'src', 'camver2027', 'index.ts'),
  publicDir: path.join(rootDir, 'public_camver2027'),
});

const checks = [
  { id: 'Camver2027WillyAbonos9x16', frame: 22, name: '9x16_f022_wallet.jpg' },
  { id: 'Camver2027WillyAbonos9x16', frame: 202, name: '9x16_f202_wave.jpg' },
  { id: 'Camver2027WillyAbonos9x16', frame: 516, name: '9x16_f516_detalles.jpg' },
  { id: 'Camver2027WillyAbonos9x16', frame: 700, name: '9x16_f700_cierre.jpg' },
];

const comp = await selectComposition({ serveUrl, id: 'Camver2027WillyAbonos9x16', timeoutInMilliseconds: 60000 });
for (const c of checks) {
  await renderStill({
    composition: comp,
    serveUrl,
    frame: c.frame,
    imageFormat: 'jpeg',
    jpegQuality: 88,
    output: path.join(outDir, c.name),
  });
  console.log(`Check OK: ${c.name}`);
}
