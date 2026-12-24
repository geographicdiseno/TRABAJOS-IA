export const CAMVER_ABONOS_FPS = 30;

export const CAMVER_ABONOS_TIMING = {
  // Escena 1: Willy revisa billetera vacía (0..156f = 5.20s)
  SCENE1_START_FRAME: 0,
  MOSQUITO_START_FRAME: 54, // 1.80s: sale volando desde el interior de la billetera
  MOSQUITO_DURATION_FRAMES: 84, // 2.80s de vuelo zig-zag hasta salir arriba
  SCENE1_END_FRAME: 156, // 5.20s

  // Escena 2: Recuerdo súbito + Crash Zoom de golpe a su cara (156..186f = 1.00s)
  SCENE2_START_FRAME: 156, // 5.20s
  CRASH_IMPACT_FRAME: 165, // 5.50s: golpe del crash zoom sobre cara sorprendida
  SCENE2_END_FRAME: 186, // 6.20s: snap inmediato a sonrisa feliz

  // Escena 3: Willy hablando feliz con lip-sync fonémico exacto (186..654f = 15.60s)
  SCENE3_START_FRAME: 186, // 6.20s (inicio de voz oficial willy-voz-opcionA.mp3 = 15.05s = 452f)
  SCENE3_VOICE_FRAMES: 452, // 15.05s
  SCENE3_FAREWELL_FRAMES: 18, // 0.60s sonrisa radiante de cierre
  SCENE3_DURATION_FRAMES: 470, // 15.67s

  // Hitos EXACTOS de las 47 palabras (gemini-transcribe-1):
  // 3.08s "primera cuota" -> CLIC 1
  // 6.04s "la segunda" -> CLIC 2
  // 9.68s "Todos los detalles están aquí en pantalla" -> Tarjeta principal
  // 12.50s "al tesorero de tu unidad" -> Pulso CTA verde
  CLICK1_OFFSET_FRAMES: Math.round(3.08 * 30), // +92f -> frame 278
  CLICK2_OFFSET_FRAMES: Math.round(6.04 * 30), // +181f -> frame 367
  DETAILS_OFFSET_FRAMES: Math.round(9.68 * 30), // +290f -> frame 476
  CTA_PULSE_OFFSET_FRAMES: Math.round(12.5 * 30), // +375f -> frame 561

  // Escena 4: Cierre Institucional Obligatorio GGSSIH (3.00s = 90f)
  SCENE4_START_FRAME: 656, // 21.87s
  SCENE4_DURATION_FRAMES: 90, // 3.00s

  // Encuadre vertical del stage 1080x1920 dentro del canvas 1080x1080 (1:1)
  // S1: muestra cabeza completa (y=380) hasta base de billetera abierta (y=1470)
  // S3: muestra cabeza y boca despejadas por encima de las tarjetas inferiores
  SQUARE_CROP_Y_S1: -395,
  SQUARE_CROP_Y_S3: -362,
} as const;

export const CAMVER_ABONOS_TOTAL_FRAMES =
  CAMVER_ABONOS_TIMING.SCENE4_START_FRAME + CAMVER_ABONOS_TIMING.SCENE4_DURATION_FRAMES; // 746f = 24.87s
