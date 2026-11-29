const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const DURATION_SEC = 20.5; // 20 seconds + 0.5s natural tail
const TOTAL_SAMPLES = Math.floor(SAMPLE_RATE * DURATION_SEC);
const BPM = 84;
const BEAT_SEC = 60 / BPM; // ~0.714s
const BAR_SEC = BEAT_SEC * 4; // ~2.857s
const SIXTEENTH = BEAT_SEC / 4;

// Float32 stereo buffers
const left = new Float32Array(TOTAL_SAMPLES);
const right = new Float32Array(TOTAL_SAMPLES);

// 1. Vinyl dust & subtle analog noise floor
let noiseL = 0, noiseR = 0;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const whiteL = (Math.random() * 2 - 1) * 0.004;
  const whiteR = (Math.random() * 2 - 1) * 0.004;
  noiseL = noiseL * 0.95 + whiteL * 0.05;
  noiseR = noiseR * 0.95 + whiteR * 0.05;
  let click = 0;
  if (Math.random() < 0.0003) {
    click = (Math.random() * 2 - 1) * 0.025;
  }
  left[i] += noiseL + click;
  right[i] += noiseR + click;
}

// Helper: Add Kick
function addKick(startTime, velocity = 1.0) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const kickDuration = 0.32;
  const kickSamples = Math.floor(kickDuration * SAMPLE_RATE);

  for (let s = 0; s < kickSamples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const pitch = 40 + 80 * Math.exp(-t * 28);
    const env = Math.exp(-t * 9) * velocity * 0.55;
    const val = Math.sin(2 * Math.PI * pitch * t) * env;
    const sat = Math.tanh(val * 1.8) * 0.8;
    left[idx] += sat;
    right[idx] += sat;
  }
}

// Helper: Add Snare / Rimshot
function addSnare(startTime, velocity = 1.0) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const snareDuration = 0.22;
  const snareSamples = Math.floor(snareDuration * SAMPLE_RATE);

  for (let s = 0; s < snareSamples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const tonal = Math.sin(2 * Math.PI * (110 + 75 * Math.exp(-t * 40)) * t) * Math.exp(-t * 18) * 0.3;
    const noise = (Math.random() * 2 - 1) * Math.exp(-t * 14) * 0.35;
    const rim = (tonal + noise) * velocity;
    left[idx] += rim * 0.95;
    right[idx] += rim * 1.05;
  }
}

// Helper: Add Hi-Hat
function addHiHat(startTime, velocity = 0.5, open = false) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const hatDuration = open ? 0.25 : 0.055;
  const hatSamples = Math.floor(hatDuration * SAMPLE_RATE);

  for (let s = 0; s < hatSamples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const decay = open ? 12 : 65;
    const noise = (Math.random() * 2 - 1) * Math.exp(-t * decay) * velocity * 0.18;
    left[idx] += noise * 0.85;
    right[idx] += noise * 1.15;
  }
}

// Helper: Add Rhodes Electric Piano Chord
function addRhodesChord(startTime, freqs, duration = 2.5, velocity = 0.7) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const durSamples = Math.floor(duration * SAMPLE_RATE);

  freqs.forEach((freq, chordIdx) => {
    const microDelay = chordIdx * 0.018;
    const chordStartSample = startSample + Math.floor(microDelay * SAMPLE_RATE);

    for (let s = 0; s < durSamples; s++) {
      const idx = chordStartSample + s;
      if (idx >= TOTAL_SAMPLES) break;
      const t = s / SAMPLE_RATE;
      const env = Math.exp(-t * 1.5) * velocity * 0.07;
      const f1 = Math.sin(2 * Math.PI * freq * t);
      const f2 = Math.sin(2 * Math.PI * freq * 2 * t) * 0.35;
      const f3 = Math.sin(2 * Math.PI * freq * 3 * t) * 0.12;
      const wave = (f1 + f2 + f3) * env;

      const tremL = 0.5 + 0.5 * Math.sin(2 * Math.PI * 2.8 * t + chordIdx);
      const tremR = 0.5 + 0.5 * Math.cos(2 * Math.PI * 2.8 * t + chordIdx);

      left[idx] += wave * (0.6 + 0.4 * tremL);
      right[idx] += wave * (0.6 + 0.4 * tremR);
    }
  });
}

// Helper: Add Sub Bass
function addSubBass(startTime, freq, duration = 1.0, velocity = 0.85) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const durSamples = Math.floor(duration * SAMPLE_RATE);

  for (let s = 0; s < durSamples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const env = (1 - Math.exp(-t * 30)) * Math.exp(-t * 3.2) * velocity * 0.38;
    const wave = Math.sin(2 * Math.PI * freq * t);
    const sat = Math.tanh(wave * 1.4) * env;
    left[idx] += sat;
    right[idx] += sat;
  }
}

// Helper: Transition Riser
function addTransitionRiser(endTime) {
  const riserDuration = 0.8;
  const startSample = Math.floor((endTime - riserDuration) * SAMPLE_RATE);
  const samples = Math.floor(riserDuration * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx < 0 || idx >= TOTAL_SAMPLES) continue;
    const t = s / samples;
    const env = Math.pow(t, 2.5) * 0.15;
    const noise = (Math.random() * 2 - 1) * env;
    left[idx] += noise * (1 - t * 0.3);
    right[idx] += noise * (0.7 + t * 0.3);
  }
}

// Chords progression
const chordProgression = [
  { freqs: [146.83, 220.00, 261.63, 329.63, 392.00], bass: 73.42 }, // Dm9 / D2 bass
  { freqs: [196.00, 246.94, 293.66, 329.63, 349.23], bass: 98.00 }, // G13 / G2 bass
  { freqs: [130.81, 196.00, 246.94, 329.63, 392.00], bass: 65.41 }, // Cmaj9 / C2 bass
  { freqs: [110.00, 164.81, 220.00, 261.63, 329.63], bass: 55.00 }  // Am7 / A1 bass
];

// 4 Scenes x 5.0 seconds each = 20.0 seconds total
for (let scene = 0; scene < 4; scene++) {
  const sceneStart = scene * 5.0;
  const chord = chordProgression[scene];

  // Rhodes chord at the beginning of each bar and half-bar
  addRhodesChord(sceneStart, chord.freqs, 2.8, 0.85);
  addRhodesChord(sceneStart + BEAT_SEC * 3.5, chord.freqs, 2.2, 0.7);

  // Sub bass line
  addSubBass(sceneStart, chord.bass, 1.4, 0.9);
  addSubBass(sceneStart + BEAT_SEC * 2.0, chord.bass * 1.5, 0.8, 0.75);
  addSubBass(sceneStart + BEAT_SEC * 3.5, chord.bass, 1.2, 0.85);
  addSubBass(sceneStart + BEAT_SEC * 5.25, chord.bass, 0.9, 0.75);

  // Drum Pattern across the 5 seconds (~7 beats)
  addKick(sceneStart, 1.0);
  addKick(sceneStart + BEAT_SEC * 1.5, 0.8);
  addKick(sceneStart + BEAT_SEC * 3.25, 0.85);
  addKick(sceneStart + BEAT_SEC * 4.75, 0.9);
  addKick(sceneStart + BEAT_SEC * 5.75, 0.8);

  addSnare(sceneStart + BEAT_SEC * 1.0, 0.95);
  addSnare(sceneStart + BEAT_SEC * 3.0, 1.0);
  addSnare(sceneStart + BEAT_SEC * 5.0, 0.95);

  // Hi-Hats: 16th note pattern
  for (let step = 0; step < 28; step++) {
    const isEven = step % 2 === 1;
    const swingOffset = isEven ? 0.022 : 0;
    const hatTime = sceneStart + step * SIXTEENTH + swingOffset;
    if (hatTime >= sceneStart + 5.0) break;

    const isAccent = step % 4 === 0;
    const isGhost = step % 2 === 1;
    const vel = isAccent ? 0.65 : (isGhost ? 0.28 : 0.45);
    addHiHat(hatTime, vel, step === 7 || step === 15 || step === 23);
  }

  // Risers before next scene
  if (scene < 3) {
    addTransitionRiser(sceneStart + 5.0);
  }
}

// Final impact chord ringout at 20.0s
addRhodesChord(20.0, chordProgression[2].freqs, 0.5, 0.5);

// Soft limiter / normalization
let peak = 0;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
}
const targetPeak = 0.88;
const gain = peak > 0 ? targetPeak / peak : 1.0;

// Convert to 16-bit PCM WAV
const dataSize = TOTAL_SAMPLES * 4;
const buffer = Buffer.alloc(44 + dataSize);

buffer.write('RIFF', 0);
buffer.writeUInt32LE(36 + dataSize, 4);
buffer.write('WAVE', 8);
buffer.write('fmt ', 12);
buffer.writeUInt32LE(16, 16);
buffer.writeUInt16LE(1, 20);
buffer.writeUInt16LE(2, 22);
buffer.writeUInt32LE(SAMPLE_RATE, 24);
buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
buffer.writeUInt16LE(4, 32);
buffer.writeUInt16LE(16, 34);
buffer.write('data', 36);
buffer.writeUInt32LE(dataSize, 40);

let offset = 44;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const sL = Math.max(-1, Math.min(1, left[i] * gain));
  const sR = Math.max(-1, Math.min(1, right[i] * gain));
  const intL = sL < 0 ? sL * 32768 : sL * 32767;
  const intR = sR < 0 ? sR * 32768 : sR * 32767;
  buffer.writeInt16LE(Math.floor(intL), offset);
  buffer.writeInt16LE(Math.floor(intR), offset + 2);
  offset += 4;
}

const outPath = path.join(__dirname, 'public', 'audio', 'hiphop-beat.wav');
fs.writeFileSync(outPath, buffer);
console.log('Successfully generated 20s audio track at:', outPath, 'Bytes:', buffer.length);
