const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const DURATION_SEC = 20.5;
const TOTAL_SAMPLES = Math.floor(SAMPLE_RATE * DURATION_SEC);
const BPM = 116; // Upbeat, danceable Funk tempo
const BEAT_SEC = 60 / BPM; // ~0.517s
const SIXTEENTH = BEAT_SEC / 4; // ~0.129s
const BAR_SEC = BEAT_SEC * 4;

const left = new Float32Array(TOTAL_SAMPLES);
const right = new Float32Array(TOTAL_SAMPLES);

// 1. Helper: Add Tight Funk Kick
function addKick(startTime, velocity = 1.0) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = 0.22;
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const pitch = 48 + 110 * Math.exp(-t * 38);
    const env = Math.exp(-t * 14) * velocity * 0.65;
    const click = Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 120) * 0.15;
    const val = Math.sin(2 * Math.PI * pitch * t) * env + click;
    const sat = Math.tanh(val * 2.2) * 0.85;
    left[idx] += sat;
    right[idx] += sat;
  }
}

// 2. Helper: Add Snappy Funk Snare + Clap
function addSnare(startTime, velocity = 1.0) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = 0.2;
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    // Tonal crack
    const tonal = Math.sin(2 * Math.PI * (180 + 100 * Math.exp(-t * 50)) * t) * Math.exp(-t * 22) * 0.4;
    // Crisp noise snap
    const noise = (Math.random() * 2 - 1) * Math.exp(-t * 18) * 0.45;
    // Clap delay
    const clap = (Math.random() * 2 - 1) * (t > 0.015 && t < 0.08 ? Math.exp(-(t - 0.015) * 25) * 0.3 : 0);
    const total = (tonal + noise + clap) * velocity;
    left[idx] += total * 0.95;
    right[idx] += total * 1.05;
  }
}

// 3. Helper: Add Hi-Hat & Shaker
function addHat(startTime, velocity = 0.45, open = false) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = open ? 0.28 : 0.045;
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const decay = open ? 14 : 75;
    const noise = (Math.random() * 2 - 1) * Math.exp(-t * decay) * velocity * 0.18;
    left[idx] += noise * 0.8;
    right[idx] += noise * 1.2;
  }
}

// 4. Helper: Funky Slap Bass (Thump & Pop)
function addSlapBass(startTime, freq, isPop = false, dur = 0.35, vel = 1.0) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;

    if (isPop) {
      // Pop (snappy high resonant pluck)
      const pluckEnv = Math.exp(-t * 16) * vel * 0.42;
      const f1 = Math.sin(2 * Math.PI * freq * t);
      const f2 = Math.sin(2 * Math.PI * freq * 2 * t) * 0.6;
      const f3 = Math.sin(2 * Math.PI * freq * 3 * t) * 0.35;
      const snapNoise = (Math.random() * 2 - 1) * Math.exp(-t * 80) * 0.2;
      const wave = Math.tanh((f1 + f2 + f3 + snapNoise) * 1.8) * pluckEnv;
      left[idx] += wave;
      right[idx] += wave;
    } else {
      // Slap thumb (deep sub with punchy attack)
      const thumbEnv = Math.exp(-t * 9) * vel * 0.55;
      const pitchMod = freq * (1 + 0.4 * Math.exp(-t * 35));
      const f1 = Math.sin(2 * Math.PI * pitchMod * t);
      const f2 = Math.sin(2 * Math.PI * pitchMod * 2 * t) * 0.4;
      const wave = Math.tanh((f1 + f2) * 1.5) * thumbEnv;
      left[idx] += wave;
      right[idx] += wave;
    }
  }
}

// 5. Helper: Brass / Horn Stabs (Energetic Vientos)
function addBrassStab(startTime, freqs, dur = 0.22, vel = 0.8) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const samples = Math.floor(dur * SAMPLE_RATE);

  freqs.forEach((baseFreq, chordIdx) => {
    // Stereo spread
    const panL = 0.4 + chordIdx * 0.2;
    const panR = 1.4 - panL;

    for (let s = 0; s < samples; s++) {
      const idx = startSample + s;
      if (idx >= TOTAL_SAMPLES) break;
      const t = s / SAMPLE_RATE;
      // Brass envelope: sharp attack, punchy decay
      const env = (1 - Math.exp(-t * 70)) * Math.exp(-t * 8.5) * vel * 0.12;

      // Sawtooth with slight detuning for multi-horn section feel
      let saw1 = 2 * ((baseFreq * t) % 1) - 1;
      let saw2 = 2 * ((baseFreq * 1.006 * t) % 1) - 1;
      let saw3 = 2 * ((baseFreq * 0.994 * t) % 1) - 1;

      // Bright filter envelope
      const filterCutoff = 1 + 2.5 * Math.exp(-t * 18);
      const wave = Math.tanh((saw1 + saw2 + saw3) * 0.5 * filterCutoff) * env;

      left[idx] += wave * panL;
      right[idx] += wave * panR;
    }
  });
}

// 6. Helper: Funk Clavinet / Rhythm Guitar Chank (16th groove)
function addFunkChank(startTime, freq, vel = 0.35) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = 0.065;
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const env = Math.exp(-t * 45) * vel * 0.16;
    // Square wave with high odd harmonics (clavinet character)
    const sq = Math.sin(2 * Math.PI * freq * t) > 0 ? 1 : -1;
    const sq2 = Math.sin(2 * Math.PI * freq * 2 * t) > 0 ? 0.4 : -0.4;
    const noise = (Math.random() * 2 - 1) * 0.25;
    const wave = (sq + sq2 + noise) * env;
    left[idx] += wave * 1.1;
    right[idx] += wave * 0.9;
  }
}

// 7. Helper: Crash / Cymbal Riser
function addCrash(startTime, vel = 0.6) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = 1.4;
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const env = Math.exp(-t * 2.8) * vel * 0.22;
    const noise = (Math.random() * 2 - 1) * env;
    left[idx] += noise * 0.9;
    right[idx] += noise * 1.1;
  }
}

// -------------------------------------------------------------
// COMPOSE THE 20-SECOND ENERGETIC FUNK TRACK (116 BPM)
// Progression: Em9 -> A13 -> Dmaj9 -> B7(#9) (Classic Uptown Funk vibe)
// Key frequencies:
// E bass = 41.2Hz / 82.4Hz
// A bass = 55.0Hz / 110.0Hz
// D bass = 73.4Hz / 146.8Hz
// B bass = 61.7Hz / 123.5Hz
// -------------------------------------------------------------
const brassChords = [
  [329.63, 392.00, 493.88, 587.33], // Em9 (E4, G4, B4, D5)
  [440.00, 554.37, 659.25, 783.99], // A13 (A4, C#5, E5, G5)
  [293.66, 369.99, 440.00, 587.33], // Dmaj9 (D4, F#4, A4, D5)
  [493.88, 622.25, 739.99, 880.00]  // B7(#9) (B4, D#5, F#5, A5)
];

const bassRoots = [82.41, 110.00, 73.42, 123.47]; // E2, A2, D2, B2

const totalBars = Math.ceil(DURATION_SEC / BAR_SEC); // ~10 bars

for (let bar = 0; bar < totalBars; bar++) {
  const barStart = bar * BAR_SEC;
  if (barStart >= 20.0) break;
  const chordIdx = bar % brassChords.length;
  const chord = brassChords[chordIdx];
  const root = bassRoots[chordIdx];

  // Crash on bar 0, 4, 8 (scene milestones)
  if (bar === 0 || bar === 3 || bar === 6 || bar === 8) {
    addCrash(barStart, 0.7);
  }

  // 1. DRUMS (Funky 4-bar Breakbeat)
  for (let beat = 0; beat < 4; beat++) {
    const beatTime = barStart + beat * BEAT_SEC;
    if (beatTime >= 20.0) break;

    // Kicks: Four-on-the-floor syncopated funk pattern
    addKick(beatTime, 1.0);
    if (beat === 1) addKick(beatTime + SIXTEENTH * 2.5, 0.85); // offbeat bounce
    if (beat === 2) addKick(beatTime + SIXTEENTH * 3.0, 0.9);
    if (beat === 3) addKick(beatTime + SIXTEENTH * 1.5, 0.85);

    // Snares on 2 and 4
    if (beat === 1 || beat === 3) {
      addSnare(beatTime, 1.0);
    }

    // Hi-Hats: 16th groove with swing & open hat accents
    for (let s = 0; s < 4; s++) {
      const swing = s % 2 === 1 ? 0.018 : 0;
      const hatTime = beatTime + s * SIXTEENTH + swing;
      if (hatTime >= 20.0) break;
      const isOpen = (beat === 1 && s === 2) || (beat === 3 && s === 2);
      addHat(hatTime, isOpen ? 0.75 : 0.45, isOpen);
    }
  }

  // 2. FUNK SLAP BASS RIFF (Slap thumb on roots, Pop on octaves)
  // Step 0: Slap root
  addSlapBass(barStart, root * 0.5, false, 0.35, 1.0);
  // Step 2: Ghost note
  addSlapBass(barStart + SIXTEENTH * 2, root * 0.5, false, 0.15, 0.6);
  // Step 3: Pop octave!
  addSlapBass(barStart + SIXTEENTH * 3, root, true, 0.22, 1.1);
  // Step 6: Slap 5th
  addSlapBass(barStart + SIXTEENTH * 6, root * 0.75, false, 0.25, 0.9);
  // Step 7: Pop 7th
  addSlapBass(barStart + SIXTEENTH * 7, root * 0.89, true, 0.2, 1.0);
  // Step 10: Slap root
  addSlapBass(barStart + SIXTEENTH * 10, root * 0.5, false, 0.3, 0.95);
  // Step 12: Pop octave
  addSlapBass(barStart + SIXTEENTH * 12, root, true, 0.22, 1.05);
  // Step 14: Walk up
  addSlapBass(barStart + SIXTEENTH * 14, root * 0.56, false, 0.18, 0.8);

  // 3. BRASS STABS (Los vientos que prenden el tema!)
  // Syncopated Brass Hits ("BAP! ... BA-BAP!")
  addBrassStab(barStart + SIXTEENTH * 1.5, chord, 0.22, 0.9);
  addBrassStab(barStart + SIXTEENTH * 4.5, chord, 0.18, 0.85);
  addBrassStab(barStart + SIXTEENTH * 7.0, chord, 0.24, 0.95);
  addBrassStab(barStart + SIXTEENTH * 11.5, chord, 0.22, 0.9);
  addBrassStab(barStart + SIXTEENTH * 13.0, chord, 0.28, 1.0);

  // 4. FUNKY CLAVINET / GUITAR CHANK (16th groove filling the space)
  for (let step = 0; step < 16; step++) {
    const chankTime = barStart + step * SIXTEENTH;
    if (chankTime >= 20.0) break;
    if (step % 2 === 1 || step === 4 || step === 8 || step === 12) {
      addFunkChank(chankTime, chord[1], 0.3);
    }
  }
}

// Final big hit at 20.0s
addCrash(20.0, 0.8);
addKick(20.0, 1.0);
addSnare(20.0, 1.0);
addBrassStab(20.0, brassChords[0], 0.6, 1.0);
addSlapBass(20.0, bassRoots[0] * 0.5, false, 0.6, 1.0);

// Normalization & soft clipping
let peak = 0;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
}
const targetPeak = 0.92;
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

const outPath = path.join(__dirname, 'public', 'audio', 'funk-beat-preview.wav');
fs.writeFileSync(outPath, buffer);
console.log('Successfully generated FUNK preview track at:', outPath, 'Bytes:', buffer.length);
