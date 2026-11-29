import { ENDIRA_BEAT_FRAMES, MAPA_RUTA_BEATS } from './endiraMapData';
import { ENDIRA_OUTRO_TIMING } from './endiraVoiceTiming';

export interface SfxCueAsset {
  readonly file: string;
  readonly durFrames: number;
  readonly peakFrames: number;
}

export interface PlacedSfxCue {
  id: string;
  from: number;
  asset: SfxCueAsset;
  volume: number;
}

/**
 * Catálogo de efectos reales generados con `earshot make --spec` (WAV 48 kHz, nivelados entre sí).
 * Conserva duraciones y picos exactos (a 60 fps) para alinear golpes e impactos al frame visual.
 */
export const ENDIRA_EARSHOT_SFX = {
  panelTurn: [
    { file: 'audio/endira/sfx/panel_turn_1.wav', durFrames: 22, peakFrames: 7 },
    { file: 'audio/endira/sfx/panel_turn_2.wav', durFrames: 26, peakFrames: 9 },
    { file: 'audio/endira/sfx/panel_turn_3.wav', durFrames: 24, peakFrames: 8 },
  ],
  broomSweep: [
    { file: 'audio/endira/sfx/broom_sweep_1.wav', durFrames: 26, peakFrames: 18 },
    { file: 'audio/endira/sfx/broom_sweep_2.wav', durFrames: 26, peakFrames: 19 },
    { file: 'audio/endira/sfx/broom_sweep_3.wav', durFrames: 26, peakFrames: 18 },
  ],
  broomWhip: [
    { file: 'audio/endira/sfx/broom_whip_1.wav', durFrames: 19, peakFrames: 2 },
    { file: 'audio/endira/sfx/broom_whip_2.wav', durFrames: 15, peakFrames: 2 },
  ],
  squadPop: [
    { file: 'audio/endira/sfx/squad_pop_1.wav', durFrames: 3, peakFrames: 1 },
    { file: 'audio/endira/sfx/squad_pop_2.wav', durFrames: 3, peakFrames: 1 },
    { file: 'audio/endira/sfx/squad_pop_3.wav', durFrames: 3, peakFrames: 1 },
    { file: 'audio/endira/sfx/squad_pop_4.wav', durFrames: 3, peakFrames: 1 },
  ],
  cloudPop: [
    { file: 'audio/endira/sfx/cloud_pop_1.wav', durFrames: 17, peakFrames: 2 },
    { file: 'audio/endira/sfx/cloud_pop_2.wav', durFrames: 17, peakFrames: 1 },
    { file: 'audio/endira/sfx/cloud_pop_3.wav', durFrames: 17, peakFrames: 1 },
    { file: 'audio/endira/sfx/cloud_pop_4.wav', durFrames: 17, peakFrames: 1 },
  ],
  spikyPop: [
    { file: 'audio/endira/sfx/spiky_pop_1.wav', durFrames: 31, peakFrames: 13 },
    { file: 'audio/endira/sfx/spiky_pop_2.wav', durFrames: 33, peakFrames: 15 },
  ],
  boomOpener: {
    file: 'audio/endira/sfx/boom_opener.wav',
    durFrames: 15,
    peakFrames: 4,
  },
  boomLight: [
    { file: 'audio/endira/sfx/boom_light_1.wav', durFrames: 31, peakFrames: 12 },
    { file: 'audio/endira/sfx/boom_light_2.wav', durFrames: 31, peakFrames: 12 },
    { file: 'audio/endira/sfx/boom_light_3.wav', durFrames: 30, peakFrames: 12 },
  ],
  boomHeavy: [
    { file: 'audio/endira/sfx/boom_heavy_1.wav', durFrames: 31, peakFrames: 17 },
    { file: 'audio/endira/sfx/boom_heavy_2.wav', durFrames: 30, peakFrames: 17 },
  ],
  badgeStamp: [
    { file: 'audio/endira/sfx/badge_stamp_1.wav', durFrames: 22, peakFrames: 0 },
    { file: 'audio/endira/sfx/badge_stamp_2.wav', durFrames: 23, peakFrames: 1 },
  ],
  preRiser: {
    file: 'audio/endira/sfx/pre_riser.wav',
    durFrames: 29,
    peakFrames: 28,
  },
  climaxDrop: {
    file: 'audio/endira/sfx/climax_drop.wav',
    durFrames: 35,
    peakFrames: 17,
  },
  starShine: [
    { file: 'audio/endira/sfx/star_shine_1.wav', durFrames: 22, peakFrames: 11 },
    { file: 'audio/endira/sfx/star_shine_2.wav', durFrames: 22, peakFrames: 11 },
  ],
  outroLogo: {
    file: 'audio/endira/sfx/outro_logo.wav',
    durFrames: 31,
    peakFrames: 19,
  },
  runStep: [
    { file: 'audio/endira/sfx-run/step_2.wav', durFrames: 20, peakFrames: 4 },
    { file: 'audio/endira/sfx-run/step_4.wav', durFrames: 25, peakFrames: 1 },
    { file: 'audio/endira/sfx-run/step_1.wav', durFrames: 28, peakFrames: 10 },
  ],
  skidBrake: {
    file: 'audio/endira/sfx-run/skid_brake.wav',
    durFrames: 19,
    peakFrames: 14,
  },
  sprintBurst: {
    file: 'audio/endira/sfx-run/sprint_burst.wav',
    durFrames: 17,
    peakFrames: 6,
  },
  destSkid: {
    file: 'audio/endira/sfx-run/dest_skid.wav',
    durFrames: 67,
    peakFrames: 51,
  },
  outroSpinGlide: {
    file: 'audio/endira/sfx-outro/spin_glide.wav',
    durFrames: 26,
    peakFrames: 19,
  },
  outroEndiraLockup: {
    file: 'audio/endira/sfx-outro/endira_lockup.wav',
    durFrames: 31,
    peakFrames: 22,
  },
  outroEndiraSparkle: {
    file: 'audio/endira/sfx-outro/endira_sparkle.wav',
    durFrames: 22,
    peakFrames: 11,
  },
  outroCornerPop: {
    file: 'audio/endira/sfx-outro/corner_pop.wav',
    durFrames: 19,
    peakFrames: 2,
  },
} as const;

const placePeakAt = (targetPeakFrame: number, asset: SfxCueAsset): number =>
  Math.max(0, Math.round(targetPeakFrame - asset.peakFrames));

/**
 * Cues de foley sincronizados al beat (168.66 BPM) y hitos de `Scene07_MapaRuta`,
 * compartidos entre `EndiraAudioDesign` (video completo) y `StandaloneRutaAudio` (aislado).
 */
export function buildMapRutaSfxCues(offsetFrames: number): PlacedSfxCue[] {
  const cues: PlacedSfxCue[] = [
    { id: 's7-iris', from: placePeakAt(offsetFrames + 12, ENDIRA_EARSHOT_SFX.panelTurn[0]), asset: ENDIRA_EARSHOT_SFX.panelTurn[0], volume: 0.28 },
    { id: 's7-origin', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.originPinEnter + 6, ENDIRA_EARSHOT_SFX.badgeStamp[0]), asset: ENDIRA_EARSHOT_SFX.badgeStamp[0], volume: 0.34 },
    { id: 's7-brake-origin', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.runnerEntryBrake, ENDIRA_EARSHOT_SFX.skidBrake), asset: ENDIRA_EARSHOT_SFX.skidBrake, volume: 0.34 },
    { id: 's7-zoomout', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.zoomOutStart + 16, ENDIRA_EARSHOT_SFX.broomSweep[0]), asset: ENDIRA_EARSHOT_SFX.broomSweep[0], volume: 0.30 },
    { id: 's7-sprint', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.routeDrawStart, ENDIRA_EARSHOT_SFX.sprintBurst), asset: ENDIRA_EARSHOT_SFX.sprintBurst, volume: 0.34 },
    { id: 's7-telemetry', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.telemetryEnter + 4, ENDIRA_EARSHOT_SFX.cloudPop[1]), asset: ENDIRA_EARSHOT_SFX.cloudPop[1], volume: 0.28 },
    { id: 's7-zoomin', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.zoomInStart + 12, ENDIRA_EARSHOT_SFX.broomSweep[1]), asset: ENDIRA_EARSHOT_SFX.broomSweep[1], volume: 0.30 },
    { id: 's7-dest-skid', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.routeDrawEnd, ENDIRA_EARSHOT_SFX.destSkid), asset: ENDIRA_EARSHOT_SFX.destSkid, volume: 0.32 },
    { id: 's7-dest', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.destPinEnter + 8, ENDIRA_EARSHOT_SFX.boomLight[0]), asset: ENDIRA_EARSHOT_SFX.boomLight[0], volume: 0.38 },
    { id: 's7-star', from: placePeakAt(offsetFrames + MAPA_RUTA_BEATS.destCardEnter + 10, ENDIRA_EARSHOT_SFX.starShine[0]), asset: ENDIRA_EARSHOT_SFX.starShine[0], volume: 0.30 },
  ];

  // 6 pisadas rápidas sincronizadas a corcheas del beat entrando a Plaza El Cristo (f20..f73)
  const stepTakes = ENDIRA_EARSHOT_SFX.runStep;
  const halfBeat = ENDIRA_BEAT_FRAMES * 0.5;
  for (let i = 0; i < 6; i++) {
    const asset = stepTakes[i % stepTakes.length];
    const peakF = offsetFrames + 20 + i * halfBeat;
    cues.push({
      id: `s7-entry-step-${i}`,
      from: placePeakAt(peakF, asset),
      asset,
      volume: 0.18,
    });
  }

  // 16 pasitos en la ruta durante la ventana instrumental limpia (f238..f398, antes de s7b en f420)
  for (let i = 0; i < 16; i++) {
    const asset = stepTakes[(i + 1) % stepTakes.length];
    const peakF = offsetFrames + MAPA_RUTA_BEATS.routeDrawStart + 8 + i * halfBeat;
    cues.push({
      id: `s7-route-step-${i}`,
      from: placePeakAt(peakF, asset),
      asset,
      volume: 0.14,
    });
  }

  // Saltos festivos escalonados al llegar al Parque Dany Lorca (Mailef)
  for (let i = 0; i < 4; i++) {
    const asset = ENDIRA_EARSHOT_SFX.squadPop[i];
    cues.push({
      id: `s7-arrive-hop-${i}`,
      from: offsetFrames + MAPA_RUTA_BEATS.routeDrawEnd + 32 + i * 4,
      asset,
      volume: 0.24,
    });
  }

  return cues;
}

/**
 * Cues de foley `earshot` para el Outro final (`Scene07_Outro`), compartidos entre
 * `EndiraAudioDesign` (video maestro completo) y `StandaloneOutroAudio` (clip aislado).
 */
export function buildOutroSfxCues(offsetFrames: number): PlacedSfxCue[] {
  const t = ENDIRA_OUTRO_TIMING;
  return [
    {
      id: 'outro-panel',
      from: placePeakAt(offsetFrames, ENDIRA_EARSHOT_SFX.panelTurn[1]),
      asset: ENDIRA_EARSHOT_SFX.panelTurn[1],
      volume: 0.24,
    },
    {
      id: 'outro-banner',
      from: placePeakAt(offsetFrames + t.bannerEnter + 2, ENDIRA_EARSHOT_SFX.badgeStamp[1]),
      asset: ENDIRA_EARSHOT_SFX.badgeStamp[1],
      volume: 0.34,
    },
    {
      id: 'outro-santa-logo',
      from: placePeakAt(offsetFrames + t.santaLogoEnter + 10, ENDIRA_EARSHOT_SFX.outroLogo),
      asset: ENDIRA_EARSHOT_SFX.outroLogo,
      volume: 0.44,
    },
    {
      id: 'outro-santa-spin',
      from: placePeakAt(offsetFrames + t.santaSpinStart + 40, ENDIRA_EARSHOT_SFX.outroSpinGlide),
      asset: ENDIRA_EARSHOT_SFX.outroSpinGlide,
      volume: 0.32,
    },
    {
      id: 'outro-endira-lockup',
      from: placePeakAt(offsetFrames + t.endiraEnter + 14, ENDIRA_EARSHOT_SFX.outroEndiraLockup),
      asset: ENDIRA_EARSHOT_SFX.outroEndiraLockup,
      volume: 0.42,
    },
    {
      id: 'outro-endira-sparkle',
      from: placePeakAt(offsetFrames + t.endiraSheenStart + 10, ENDIRA_EARSHOT_SFX.outroEndiraSparkle),
      asset: ENDIRA_EARSHOT_SFX.outroEndiraSparkle,
      volume: 0.28,
    },
    {
      id: 'outro-leader-whip',
      from: placePeakAt(offsetFrames + t.leaderEnter + 2, ENDIRA_EARSHOT_SFX.outroCornerPop),
      asset: ENDIRA_EARSHOT_SFX.outroCornerPop,
      volume: 0.42,
    },
    {
      id: 'outro-leader-boom',
      from: placePeakAt(offsetFrames + t.leaderEnter + 8, ENDIRA_EARSHOT_SFX.boomOpener),
      asset: ENDIRA_EARSHOT_SFX.boomOpener,
      volume: 0.38,
    },
    {
      id: 'outro-cloud-pop',
      from: placePeakAt(offsetFrames + t.cloudEnter + 4, ENDIRA_EARSHOT_SFX.spikyPop[1]),
      asset: ENDIRA_EARSHOT_SFX.spikyPop[1],
      volume: 0.36,
    },
  ];
}
