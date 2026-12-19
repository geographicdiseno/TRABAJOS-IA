import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'out');
mkdirSync(outDir, { recursive: true });

const targets = [
  {
    id: 'Willy3dAgradecimiento9x16',
    out: path.join(outDir, 'willy3d-agradecimiento-camver2027-9x16.mp4'),
  },
  {
    id: 'Willy3dAgradecimiento1x1',
    out: path.join(outDir, 'willy3d-agradecimiento-camver2027-1x1.mp4'),
  },
];

console.log('Bundling Remotion project once...');
const serveUrl = await bundle({
  entryPoint: path.join(rootDir, 'src', 'index.ts'),
  onProgress: (p) => {
    if (p % 25 === 0) console.log(`Bundle: ${p}%`);
  },
});

for (const t of targets) {
  console.log(`\nSelecting composition ${t.id}...`);
  const composition = await selectComposition({ serveUrl, id: t.id, timeoutInMilliseconds: 90000 });
  let lastPct = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    crf: 18,
    audioCodec: 'aac',
    audioBitrate: '192k',
    timeoutInMilliseconds: 90000,
    outputLocation: t.out,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= lastPct + 10) {
        lastPct = pct;
        console.log(`[${t.id}] Render: ${pct}%`);
      }
    },
  });
  console.log(`Rendered: ${t.out}`);
}
console.log('\nALL WILLY3D MP4 EXPORTS COMPLETE!');
