// Generado por scripts/generate-endira-audio.py + Parte 2 (Scene07_MapaRuta) + Outro final (Scene07_Outro)
export const ENDIRA_FPS = 60 as const;
export const ENDIRA_OUTRO_FRAMES = 666 as const; // 11.10s @ 60fps (logo Santa -> giro -> ENDIRA -> lectura -> líder esquina)
export const ENDIRA_PART1_TOTAL_FRAMES = 961 as const;
export const ENDIRA_MAPA_RUTA_FRAMES = 844 as const;
export const ENDIRA_CORE_TOTAL_FRAMES = 1805 as const; // Parte 1 (961f) + Parte 2 Mapa Ruta (844f)
export const ENDIRA_TOTAL_FRAMES = 2471 as const; // Core (1805f) + Outro final (666f) = 41.18s @ 60fps

export const ENDIRA_OUTRO_TIMING = {
  from: ENDIRA_CORE_TOTAL_FRAMES,
  dur: ENDIRA_OUTRO_FRAMES,
  bannerEnter: 6,
  santaLogoEnter: 14,
  creditsEnter: 30,
  santaSpinStart: 92, // 1.53s: Logo Santa gira lentamente hacia la derecha mientras se desplaza a la izquierda
  santaSpinEnd: 172, // 2.87s: completa giro 360° y queda derecho en posición izquierda
  endiraEnter: 136, // 2.27s: insignia ENDIRA aparece a la derecha con caída elástica acorde al Logo Santa
  endiraSheenStart: 162,
  endiraSheenEnd: 190,
  readHoldStart: 196, // 3.27s: inicio pausa de lectura limpia (~2.5s)
  leaderEnter: 346, // 5.77s: irrupción del líder con escoba desde la esquina
  cloudEnter: 352, // 5.87s: nube cómic de picos
  voiceDelay: 356, // 5.93s: arranque del grito eufórico
  audioFrames: 239, // 3.971s medido por ffprobe (voice-outro-fecha.mp3)
  voiceFile: 'audio/endira/voice-outro-fecha.mp3',
  musicFile: 'audio/endira/take-on-me-outro.mp3',
} as const;

export const ENDIRA_SCENE_TIMING = {
  s1: {
    from: 0,
    dur: 133,
    voiceDelay: 10,
    audioFrames: 99,
    file: 'audio/endira/voice-s1-quienes.mp3',
  },
  s2: {
    from: 133,
    dur: 144,
    voiceDelay: 10,
    audioFrames: 110,
    file: 'audio/endira/voice-s2-scouts.mp3',
  },
  s3: {
    from: 277,
    dur: 119,
    voiceDelay: 10,
    audioFrames: 87,
    file: 'audio/endira/voice-s3-grupo.mp3',
  },
  s4: {
    from: 396,
    dur: 156,
    voiceDelay: 10,
    audioFrames: 120,
    file: 'audio/endira/voice-s4-santaisabel.mp3',
  },
  s5: {
    from: 552,
    dur: 115,
    voiceDelay: 10,
    audioFrames: 85,
    file: 'audio/endira/voice-s5-donde.mp3',
  },
  s6: {
    from: 667,
    dur: 294,
    voiceDelay: 12,
    audioFrames: 234,
    file: 'audio/endira/voice-s6-endira.mp3',
  },
  s7: {
    from: 961,
    dur: 844,
    voiceDelay: 26,
    audioFrames: 170,
    file: 'audio/endira/voice-s7a-salida.mp3',
    secondVoiceDelay: 420,
    secondAudioFrames: 264,
    secondFile: 'audio/endira/voice-s7b-destino.mp3',
  },
} as const;

export const ENDIRA_SFX = {
  pop: 'audio/endira/sfx-pop.mp3',
  boom: 'audio/endira/sfx-boom.mp3',
  boing: 'audio/endira/sfx-boing.mp3',
  climax: 'audio/endira/sfx-climax.mp3',
} as const;
