const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const DURATION_SEC = 12.6;
const TOTAL_SAMPLES = Math.floor(SAMPLE_RATE * DURATION_SEC);
const BPM = 124; // Upbeat, energetic Indie Pop Rock tempo
const BEAT_SEC = 60 / BPM; // ~0.483s
const BAR_SEC = BEAT_SEC * 4;

const left = new Float32Array(TOTAL_SAMPLES);
const right = new Float32Array(TOTAL_SAMPLES);

// 1. Kick Drum (Punchy Indie Rock Kick)
function addKick(startTime, velocity = 1.0) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = 0.25;
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const pitch = 52 + 130 * Math.exp(-t * 36);
    const env = Math.exp(-t * 12) * velocity * 0.7;
    const click = Math.sin(2 * Math.PI * 2200 * t) * Math.exp(-t * 110) * 0.2;
    const val = Math.sin(2 * Math.PI * pitch * t) * env + click;
    const sat = Math.tanh(val * 2.0) * 0.85;
    left[idx] += sat;
    right[idx] += sat;
  }
}

// 2. Snare + Camp Handclap (Palmas scouts + caja viva)
function addSnareClap(startTime, velocity = 1.0) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = 0.24;
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const tone = Math.sin(2 * Math.PI * (210 + 90 * Math.exp(-t * 40)) * t) * Math.exp(-t * 20) * 0.35;
    const noise = (Math.random() * 2 - 1) * Math.exp(-t * 16) * 0.45;
    // Layered multiple claps (palmas juveniles)
    const clap1 = t > 0.012 && t < 0.1 ? (Math.random() * 2 - 1) * Math.exp(-(t - 0.012) * 26) * 0.35 : 0;
    const clap2 = t > 0.024 && t < 0.12 ? (Math.random() * 2 - 1) * Math.exp(-(t - 0.024) * 28) * 0.3 : 0;
    const total = (tone + noise + clap1 + clap2) * velocity;
    left[idx] += total * 0.95;
    right[idx] += total * 1.05;
  }
}

// 3. Tambourine & Hi-Hat (Pandereta viva de campamento)
function addTambourine(startTime, velocity = 0.45) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = 0.15;
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    // Jingle rattle
    const rattle = Math.sin(2 * Math.PI * 6500 * t) * (Math.random() * 2 - 1) * Math.exp(-t * 28) * 0.25;
    const noise = (Math.random() * 2 - 1) * Math.exp(-t * 32) * 0.35;
    const total = (rattle + noise) * velocity;
    left[idx] += total * 1.1;
    right[idx] += total * 0.9;
  }
}

// 4. Acoustic & Indie Guitar Chords (Strum D - A - Bm - G)
function addGuitarStrum(startTime, freqs, velocity = 0.5) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const dur = 0.42;
  const samples = Math.floor(dur * SAMPLE_RATE);

  freqs.forEach((freq, stringIdx) => {
    const stringDelay = stringIdx * 0.012; // rasgueo realista de cuerdas
    const strStart = Math.floor((startTime + stringDelay) * SAMPLE_RATE);

    for (let s = 0; s < samples; s++) {
      const idx = strStart + s;
      if (idx >= TOTAL_SAMPLES) break;
      const t = s / SAMPLE_RATE;
      const decay = 8 + stringIdx * 1.5;
      const fundamental = Math.sin(2 * Math.PI * freq * t);
      const harmonic = Math.sin(2 * Math.PI * freq * 2 * t) * 0.5;
      const harmonic3 = Math.sin(2 * Math.PI * freq * 3 * t) * 0.25;
      const env = Math.exp(-t * decay) * velocity * 0.3;
      const val = (fundamental + harmonic + harmonic3) * env;
      const pan = (stringIdx - 2.5) / 3; // Apertura estéreo de cuerdas
      left[idx] += val * (1 - pan * 0.4);
      right[idx] += val * (1 + pan * 0.4);
    }
  });
}

// 5. Driving Indie Bass (Bajo melódico enérgico)
function addBassNote(startTime, freq, dur = 0.45, velocity = 0.6) {
  const startSample = Math.floor(startTime * SAMPLE_RATE);
  const samples = Math.floor(dur * SAMPLE_RATE);

  for (let s = 0; s < samples; s++) {
    const idx = startSample + s;
    if (idx >= TOTAL_SAMPLES) break;
    const t = s / SAMPLE_RATE;
    const env = Math.exp(-t * 3.8) * velocity;
    const fund = Math.sin(2 * Math.PI * freq * t);
    const harm = Math.sin(2 * Math.PI * freq * 2 * t) * 0.35;
    const val = Math.tanh((fund + harm) * 1.6) * env * 0.5;
    left[idx] += val;
    right[idx] += val;
  }
}

// DEFINICIÓN DE ACORDES (D - A - Bm - G)
const CHORDS = {
  D: { freqs: [146.83, 220.0, 293.66, 369.99, 440.0], bass: 73.42 }, // D3, A3, D4, F#4, A4 | Bass: D2
  A: { freqs: [110.0, 164.81, 220.0, 277.18, 329.63], bass: 55.0 },  // A2, E3, A3, C#4, E4 | Bass: A1
  Bm: { freqs: [123.47, 185.0, 246.94, 293.66, 369.99], bass: 61.74 }, // B2, F#3, B3, D4, F#4 | Bass: B1
  G: { freqs: [98.0, 146.83, 196.0, 246.94, 293.66], bass: 49.0 },   // G2, D3, G3, B3, D4 | Bass: G1
};

const progression = ['D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'D'];

// CONSTRUCCIÓN DEL TRACK DE 12.5 SEGUNDOS
for (let bar = 0; bar < progression.length; bar++) {
  const barStart = bar * BAR_SEC;
  if (barStart >= DURATION_SEC) break;
  const chordName = progression[bar];
  const chord = CHORDS[chordName];

  // 4 Beats por compás
  for (let beat = 0; beat < 4; beat++) {
    const beatTime = barStart + beat * BEAT_SEC;
    if (beatTime >= DURATION_SEC) break;

    // Kick en beat 1 y beat 3
    if (beat === 0 || beat === 2) {
      addKick(beatTime, 1.0);
    }
    // Kick syncopado estilo indie pop
    if (beat === 1.5 || beat === 3.5) {
      addKick(barStart + beat * BEAT_SEC, 0.7);
    }

    // Snare + Claps en beat 2 y 4 (Las palmas scouts de campamento)
    if (beat === 1 || beat === 3) {
      addSnareClap(beatTime, 1.1);
    }

    // Tambourine en cada corchea
    addTambourine(beatTime, 0.45);
    addTambourine(beatTime + BEAT_SEC / 2, 0.55);

    // Rasgueos de guitarra acústica / indie
    addGuitarStrum(beatTime, chord.freqs, 0.55);
    addGuitarStrum(beatTime + BEAT_SEC / 2, chord.freqs, 0.42);

    // Bajo en cada beat
    addBassNote(beatTime, chord.bass, BEAT_SEC * 0.9, 0.65);
  }
}

// Fade out suave en los últimos 0.6 segundos
const fadeOutStart = Math.floor((DURATION_SEC - 0.6) * SAMPLE_RATE);
for (let s = fadeOutStart; s < TOTAL_SAMPLES; s++) {
  const progress = (s - fadeOutStart) / (TOTAL_SAMPLES - fadeOutStart);
  const factor = Math.cos(progress * Math.PI * 0.5);
  left[s] *= factor;
  right[s] *= factor;
}

// ESCRITURA DE ARCHIVO WAV ESTÉREO 16-BIT
const buffer = Buffer.alloc(44 + TOTAL_SAMPLES * 4);
buffer.write('RIFF', 0);
buffer.writeUInt32LE(36 + TOTAL_SAMPLES * 4, 4);
buffer.write('WAVE', 8);
buffer.write('fmt ', 12);
buffer.writeUInt32LE(16, 16);
buffer.writeUInt16LE(1, 20); // PCM
buffer.writeUInt16LE(2, 22); // Stereo
buffer.writeUInt32LE(SAMPLE_RATE, 24);
buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
buffer.writeUInt16LE(4, 32);
buffer.writeUInt16LE(16, 34);
buffer.write('data', 36);
buffer.writeUInt32LE(TOTAL_SAMPLES * 4, 40);

let offset = 44;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const l = Math.max(-1, Math.min(1, left[i]));
  const r = Math.max(-1, Math.min(1, right[i]));
  buffer.writeInt16LE(Math.floor(l * 32767), offset);
  buffer.writeInt16LE(Math.floor(r * 32767), offset + 2);
  offset += 4;
}

const outputPath = path.join(__dirname, 'public', 'audio', 'indie-pop-rock-camver.wav');
fs.writeFileSync(outputPath, buffer);
console.log(`Audio generado exitosamente en: ${outputPath} (${DURATION_SEC}s, 44.1kHz Stereo)`);
