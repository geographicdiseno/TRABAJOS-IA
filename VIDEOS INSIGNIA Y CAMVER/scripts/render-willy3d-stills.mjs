import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const artDir =
  'C:\\Users\\user\\.gemini\\antigravity\\brain\\c8dda9f6-6331-4971-a9b7-ab7715574895';

const shots = [
  { comp: 'Willy3dAgradecimiento9x16', frame: 14, out: 'willy3d-v3-still-9x16-seated-wave.png' },
  { comp: 'Willy3dAgradecimiento9x16', frame: 60, out: 'willy3d-v3-still-9x16-round-o.png' },
];

console.log('Bundling Remotion project once...');
const serveUrl = await bundle({
  entryPoint: path.join(rootDir, 'src', 'index.ts'),
  onProgress: (p) => {
    if (p % 25 === 0) console.log(`Bundle: ${p}%`);
  },
});

const compCache = new Map();
for (const s of shots) {
  let composition = compCache.get(s.comp);
  if (!composition) {
    composition = await selectComposition({ serveUrl, id: s.comp });
    compCache.set(s.comp, composition);
  }
  const output = path.join(artDir, s.out);
  await renderStill({
    composition,
    serveUrl,
    frame: s.frame,
    output,
  });
  console.log(`Rendered ${s.out} (frame ${s.frame})`);
}
console.log('ALL STILLS RENDERED!');
