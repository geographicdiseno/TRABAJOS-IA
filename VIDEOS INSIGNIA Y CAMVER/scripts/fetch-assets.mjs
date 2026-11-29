import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const BASE_URL = 'https://concurso-insignia-ggssih.netlify.app';

const ASSETS = [
  'assets/logo/LOGO_SANTA.png',
  'assets/hero-scout.jpg',
  'assets/galeria/insignia_01.jpg',
  'assets/galeria/insignia_02.jpg',
  'assets/galeria/insignia_03.jpg',
  'assets/galeria/insignia_04.jpg',
  'assets/galeria/scout_fase1.jpg',
];

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    const file = fs.createWriteStream(destPath);
    https
      .get(url, (response) => {
        if (
          response.statusCode &&
          response.statusCode >= 300 &&
          response.statusCode < 400 &&
          response.headers.location
        ) {
          file.close();
          downloadFile(response.headers.location, destPath)
            .then(resolve)
            .catch(reject);
          return;
        }
        if (response.statusCode !== 200) {
          file.close();
          fs.unlink(destPath, () => { });
          reject(new Error(`HTTP ${response.statusCode} for ${url}`));
          return;
        }
        response.pipe(file);
        file.on('finish', () => {
          file.close(() => resolve(destPath));
        });
      })
      .on('error', (err) => {
        file.close();
        fs.unlink(destPath, () => { });
        reject(err);
      });
  });
}

/**
 * Generates a procedural 110 BPM Stomp & Clap percussion track (16.05s)
 * so <Audio src={staticFile('assets/audio/stomp-beat.mp3')} /> works out of the box.
 */
function generateStompBeatAudio() {
  const audioDir = path.join(PUBLIC_DIR, 'assets', 'audio');
  fs.mkdirSync(audioDir, { recursive: true });
  const wavPath = path.join(audioDir, 'stomp-beat-temp.wav');
  const mp3Path = path.join(audioDir, 'stomp-beat.mp3');
  const mp3Path25s = path.join(audioDir, 'stomp-beat-25s.mp3');

  const sampleRate = 44100;
  const durationSeconds = 25.2;
  const totalSamples = Math.floor(sampleRate * durationSeconds);
  const samples = new Float32Array(totalSamples);

  const bpm = 110;
  const beatDuration = 60 / bpm; // ~0.54545s
  const sixteenthDuration = beatDuration / 4; // ~0.13636s (~4 frames)

  // Add Stomp kicks on every beat and syncopated 16th hits across full 25 seconds (46 beats)
  for (let beat = 0; beat < 46; beat++) {
    const beatStart = Math.floor(beat * beatDuration * sampleRate);
    const isClapBeat = beat % 2 === 1;

    // Deep Stomp Kick
    const kickLen = Math.floor(0.22 * sampleRate);
    for (let i = 0; i < kickLen && beatStart + i < totalSamples; i++) {
      const t = i / sampleRate;
      const freq = 135 * Math.exp(-t * 26) + 42;
      const env = Math.exp(-t * 14);
      samples[beatStart + i] += Math.sin(2 * Math.PI * freq * t) * env * 0.75;
    }

    // Sharp Clap on backbeats (beats 2 & 4) + double-clap turnarounds
    if (isClapBeat || beat % 4 === 3) {
      const clapLen = Math.floor(0.11 * sampleRate);
      for (let i = 0; i < clapLen && beatStart + i < totalSamples; i++) {
        const t = i / sampleRate;
        const burstEnv =
          t < 0.012
            ? Math.sin((t / 0.012) * Math.PI)
            : Math.exp(-(t - 0.012) * 38);
        const noise = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        samples[beatStart + i] += (noise * 2 - 1) * burstEnv * 0.55;
      }
    }
  }

  // Add subtle high-hat / rim ticks every 4 frames (16th note) across full 25.0s
  const totalSixteenths = Math.floor(25.0 / sixteenthDuration);
  for (let s = 0; s < totalSixteenths; s++) {
    const startIdx = Math.floor(s * sixteenthDuration * sampleRate);
    const tickLen = Math.floor(0.03 * sampleRate);
    const accent = s % 4 === 2 ? 0.32 : 0.16;
    for (let i = 0; i < tickLen && startIdx + i < totalSamples; i++) {
      const t = i / sampleRate;
      const env = Math.exp(-t * 95);
      const metallic = Math.sin(2 * Math.PI * 3200 * t) * Math.sin(2 * Math.PI * 5100 * t);
      samples[startIdx + i] += metallic * env * accent;
    }
  }

  // Write 16-bit mono WAV
  const dataSize = totalSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < totalSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(wavPath, buffer);

  try {
    execSync(`npx remotion ffmpeg -y -i "${wavPath}" -codec:a libmp3lame -qscale:a 2 "${mp3Path}"`, {
      cwd: ROOT_DIR,
      stdio: 'ignore',
    });
    fs.copyFileSync(mp3Path, mp3Path25s);
    fs.unlinkSync(wavPath);
    console.log('[OK] assets/audio/stomp-beat-25s.mp3 (Synthesized 25.2s 110 BPM Stomp & Clap MP3)');
  } catch {
    fs.renameSync(wavPath, mp3Path);
    fs.copyFileSync(mp3Path, mp3Path25s);
    console.log('[OK] assets/audio/stomp-beat-25s.mp3 (Synthesized 25.2s 110 BPM Stomp & Clap WAV container)');
  }
}

async function run() {
  console.log('=== CAMVER 2027 Asset Fetcher ===');
  for (const relPath of ASSETS) {
    const url = `${BASE_URL}/${relPath}`;
    const dest = path.join(PUBLIC_DIR, relPath);
    try {
      await downloadFile(url, dest);
      const stats = fs.statSync(dest);
      console.log(`[OK] ${relPath} (${(stats.size / 1024).toFixed(1)} KB)`);
    } catch (err) {
      console.warn(
        `[WARN] No se pudo descargar ${relPath}: ${err.message}. SafeMediaAsset usará fallback suizo.`
      );
    }
  }
  generateStompBeatAudio();
  console.log('=== Sincronización de assets finalizada ===');
}

run();
