import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const out9x16Dir = 'c:\\Users\\user\\Desktop\\TRABAJOS IA\\Publicidad CAMVER2027\\02_Videos_y_Reels\\9x16_Reels_Historias';
const out1x1Dir = 'c:\\Users\\user\\Desktop\\TRABAJOS IA\\Publicidad CAMVER2027\\02_Videos_y_Reels\\1x1_IG_WP';
mkdirSync(out9x16Dir, { recursive: true });
mkdirSync(out1x1Dir, { recursive: true });

const targets = [
  {
    id: 'Camver2027WillyAbonos9x16',
    out: path.join(out9x16Dir, 'CAMVER2027_Video01_Willy_Abonos_9x16.mp4'),
  },
  {
    id: 'Camver2027WillyAbonos1x1',
    out: path.join(out1x1Dir, 'CAMVER2027_Video01_Willy_Abonos_1x1.mp4'),
  },
];

console.log('Bundling isolated CAMVER2027 entry...');
const serveUrl = await bundle({
  entryPoint: path.join(rootDir, 'src', 'camver2027', 'index.ts'),
  publicDir: path.join(rootDir, 'public_camver2027'),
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
    timeoutInMilliseconds: 120000,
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
console.log('\nALL CAMVER 2027 VIDEO 01 EXPORTS COMPLETE!');
