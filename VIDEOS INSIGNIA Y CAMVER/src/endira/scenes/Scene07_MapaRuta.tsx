import React, { useEffect, useRef, useState } from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont as loadBangers } from '@remotion/google-fonts/Bangers';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { Map as MapLibreMap, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ComicFrame } from '../components/ComicFrame';
import {
  EndiraIrisOverlay,
  computeScene07IrisState,
  getComicInnerDimensions,
} from '../components/EndiraIrisOverlay';
import { MapRunnersSquad, type ScreenPt } from '../components/MapRunnersSquad';
import { ENDIRA_ASSETS, ENDIRA_COLORS, ENDIRA_FLAGS } from '../config/endiraConfig';
import { buildMapRutaSfxCues } from '../config/endiraSfx';
import {
  ENDIRA_MAP_STYLE_URL,
  GMAPS_CLEAN_PALETTE,
  MAPA_LANDMARKS,
  MAPA_RUTA_BEATS,
  MAPA_RUTA_TOTAL_FRAMES,
  MAPA_RUTA_VOICE_CUES,
  type LngLatTuple,
  applyGoogleMapsCleanStyle,
  getPartialRouteGeoJSON,
  getRouteHeadAndAhead,
} from '../config/endiraMapData';

const { fontFamily: BANGERS_FONT } = loadBangers();
const { fontFamily: MONTSERRAT_FONT } = loadMontserrat('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin'],
});

export interface Scene07MapaRutaProps {
  /** True en composiciones aisladas (`EndiraMapaRuta`); False dentro de `EndiraMasterVideo` */
  standaloneAudio?: boolean;
  /** Iris cómic amarillo-tinta de apertura para empalmar sin corte desde `Scene06_AlEndira` */
  withIntroIris?: boolean;
}

interface ProjectedMarkers {
  originScout: ScreenPt;
  originEntry: ScreenPt;
  originStart: ScreenPt;
  routeHead: ScreenPt;
  routeAhead: ScreenPt;
  destPin: ScreenPt;
  destPark: ScreenPt;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpLngLat = (a: LngLatTuple, b: LngLatTuple, t: number): LngLatTuple => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

function computeCameraState(frame: number, isLandscape: boolean): {
  center: LngLatTuple;
  zoom: number;
} {
  const {
    zoomOutStart,
    zoomOutEnd,
    routeDrawStart,
    routeDrawEnd,
    zoomInStart,
    zoomInEnd,
  } = MAPA_RUTA_BEATS;

  const originCenter = MAPA_LANDMARKS.originCameraCenter;
  const overviewCenter = isLandscape
    ? MAPA_LANDMARKS.overviewCenterLandscape
    : MAPA_LANDMARKS.overviewCenterPortrait;
  const destCenter = isLandscape
    ? MAPA_LANDMARKS.destCameraCenterLandscape
    : MAPA_LANDMARKS.destCameraCenterPortrait;

  const zCloseOrigin = isLandscape ? 17.65 : 17.55;
  const zOverview = isLandscape ? 14.32 : 14.98;
  const zCloseDest = isLandscape ? 17.75 : 17.68;

  // Fase 1: Zoom-Out continuo desde Grupo Santa Isabel -> Estación Central
  const tOut = interpolate(frame, [zoomOutStart, zoomOutEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.32, 0.04, 0.22, 1),
  });

  // Drift sutil hacia el sur mientras se dibuja el corredor completo (sensación viva de avance)
  const tDrift = interpolate(frame, [routeDrawStart, routeDrawEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });

  // Fase 2: Zoom-In continuo hacia Mailef / Parque Dany Lorca
  const tIn = interpolate(frame, [zoomInStart, zoomInEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.32, 0.04, 0.2, 1),
  });

  // Respiración cinematográfica en origen y destino para evitar sensación estática
  const originBreath = interpolate(frame, [0, zoomOutStart], [0.16, -0.14], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const destBreath = interpolate(frame, [zoomInEnd, MAPA_RUTA_TOTAL_FRAMES], [0, 0.22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const overviewDrifted: LngLatTuple = [
    overviewCenter[0] + lerp(-0.0005, 0.0007, tDrift),
    overviewCenter[1] + lerp(0.0014, -0.0016, tDrift),
  ];

  // Encadenamiento continuo sin cortes de centro y zoom
  const centerAfterOut = lerpLngLat(originCenter, overviewDrifted, tOut);
  const center = lerpLngLat(centerAfterOut, destCenter, tIn);

  const zoomAfterOut = lerp(zCloseOrigin + originBreath, zOverview, tOut);
  const zoom = lerp(zoomAfterOut, zCloseDest + destBreath, tIn);

  return { center, zoom };
}

/** Audio autocontenido cuando `EndiraMapaRuta` se previsualiza o renderiza por separado */
const StandaloneRutaAudio: React.FC = () => {
  const { salida, destino } = MAPA_RUTA_VOICE_CUES;

  const getDuck = (f: number): number => {
    let minD = 1.0;
    for (const cue of [salida, destino]) {
      const st = cue.from;
      const en = cue.from + cue.audioFrames;
      if (f >= st - 10 && f <= en + 14) {
        const env = interpolate(
          f,
          [st - 10, st - 2, en + 2, en + 14],
          [1.0, 0.52, 0.52, 1.0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        if (env < minD) minD = env;
      }
    }
    return minD;
  };

  const sfxCues = buildMapRutaSfxCues(0);

  return (
    <>
      {ENDIRA_FLAGS.enableMusic ? (
        <Audio
          src={staticFile(ENDIRA_FLAGS.musicTrackRuta)}
          volume={(f) => {
            const masterEnv = interpolate(
              f,
              [0, 6, MAPA_RUTA_TOTAL_FRAMES - 24, MAPA_RUTA_TOTAL_FRAMES],
              [0, 1, 1, 0],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
            );
            return masterEnv * ENDIRA_FLAGS.musicVolume * 1.32 * getDuck(f);
          }}
        />
      ) : null}

      {ENDIRA_FLAGS.enableVoices ? (
        <>
          <Sequence from={salida.from} durationInFrames={salida.audioFrames + 12}>
            <Audio src={staticFile(salida.file)} volume={Math.min(1, ENDIRA_FLAGS.voiceVolume * 1.08)} />
          </Sequence>
          <Sequence from={destino.from} durationInFrames={destino.audioFrames + 12}>
            <Audio src={staticFile(destino.file)} volume={Math.min(1, ENDIRA_FLAGS.voiceVolume * 1.08)} />
          </Sequence>
        </>
      ) : null}

      {ENDIRA_FLAGS.enableSfx
        ? sfxCues.map((c) => (
          <Sequence key={c.id} from={c.from} durationInFrames={c.asset.durFrames + 2}>
            <Audio
              src={staticFile(c.asset.file)}
              volume={Math.min(1, c.volume * ENDIRA_FLAGS.sfxVolume)}
            />
          </Sequence>
        ))
        : null}
    </>
  );
};

/**
 * Escena 07 (Parte 2 ENDIRA — Plano Secuencia Cartográfico Sin Cortes):
 * - Estilo Google Maps Limpio (vectorial nítido con MapLibre GL JS + Turf, sin barras/UI externa)
 *   integrado dentro del `ComicFrame` oficial de ENDIRA.
 * - Secuencia continua 100% determinista:
 *   1) Origen en Plaza El Cristo / Grupo Guías y Scout Santa Isabel de Hungría (Las Catalpas 99)
 *   2) Zoom-Out fluido a la ruta completa de 3.0 km (por Los Alerces y Av. Las Rejas)
 *   3) Trazado índigo limpio (sin ícono viajero sobre la punta, listo para próximas ideas)
 *   4) Zoom-In continuo hacia Parque Dany Lorca ("Parque Mailef", Mailef / Cahuelmó 1398)
 */
export const Scene07_MapaRuta: React.FC<Scene07MapaRutaProps> = ({
  standaloneAudio = false,
  withIntroIris = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isLandscape = width > height;

  const { innerW: mapW, innerH: mapH } = getComicInnerDimensions(width, height);

  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [loadingHandle] = useState(() => delayRender('Loading MapLibre ENDIRA clean map'));
  const [projected, setProjected] = useState<ProjectedMarkers>({
    originScout: { x: mapW * 0.5, y: mapH * 0.45 },
    originEntry: { x: mapW * 0.92, y: mapH * 0.55 },
    originStart: { x: mapW * 0.55, y: mapH * 0.55 },
    routeHead: { x: mapW * 0.55, y: mapH * 0.55 },
    routeAhead: { x: mapW * 0.45, y: mapH * 0.55 },
    destPin: { x: mapW * 0.5, y: mapH * 0.45 },
    destPark: { x: mapW * 0.48, y: mapH * 0.55 },
  });

  // Inicialización única de MapLibre GL JS (sin cleanup `remove()` según remotion-maps)
  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    setWorkerUrl(
      new URL(staticFile('vendor/maplibre-gl-worker.mjs'), window.location.href).href,
    );

    const cam0 = computeCameraState(0, isLandscape);
    const mapInstance = new MapLibreMap({
      container: containerRef.current,
      style: ENDIRA_MAP_STYLE_URL,
      center: cam0.center,
      zoom: cam0.zoom,
      pitch: 0,
      bearing: 0,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
      canvasContextAttributes: {
        preserveDrawingBuffer: true,
      },
    });

    mapInstance.on('load', () => {
      applyGoogleMapsCleanStyle(mapInstance);
      mapInstance.jumpTo({
        center: cam0.center,
        zoom: cam0.zoom,
        pitch: 0,
        bearing: 0,
      });

      mapInstance.once('idle', () => {
        const pScout = mapInstance.project(MAPA_LANDMARKS.originScoutPin);
        const pEntry = mapInstance.project(MAPA_LANDMARKS.originRunnerEntry);
        const pStart = mapInstance.project(MAPA_LANDMARKS.originRouteStart);
        const { head, ahead } = getRouteHeadAndAhead(0.004);
        const pHead = mapInstance.project(head);
        const pAhead = mapInstance.project(ahead);
        const pDest = mapInstance.project(MAPA_LANDMARKS.destRouteEnd);
        const pPark = mapInstance.project(MAPA_LANDMARKS.destParkPin);
        setProjected({
          originScout: { x: pScout.x, y: pScout.y },
          originEntry: { x: pEntry.x, y: pEntry.y },
          originStart: { x: pStart.x, y: pStart.y },
          routeHead: { x: pHead.x, y: pHead.y },
          routeAhead: { x: pAhead.x, y: pAhead.y },
          destPin: { x: pDest.x, y: pDest.y },
          destPark: { x: pPark.x, y: pPark.y },
        });
        setMap(mapInstance);
        continueRender(loadingHandle);
      });
    });
  }, [isLandscape, loadingHandle]);

  // Progreso de la línea de ruta: trazo corto inicial en Las Catalpas 99 -> crece tras los corredores en f230..f448
  const routeProgress =
    frame < MAPA_RUTA_BEATS.routeDrawStart
      ? interpolate(frame, [0, MAPA_RUTA_BEATS.zoomOutStart], [0.004, 0.015], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      })
      : interpolate(
        frame,
        [MAPA_RUTA_BEATS.routeDrawStart, MAPA_RUTA_BEATS.routeDrawEnd],
        [0.015, 1.0],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(0.36, 0.04, 0.24, 1),
        },
      );

  const guideOpacity = interpolate(
    frame,
    [
      MAPA_RUTA_BEATS.zoomOutStart + 30,
      MAPA_RUTA_BEATS.zoomOutEnd,
      MAPA_RUTA_BEATS.routeDrawEnd - 10,
      MAPA_RUTA_BEATS.routeDrawEnd + 24,
    ],
    [0, 0.26, 0.22, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // Actualización determinista por frame en MapLibre (cámara + trazado + proyección de pines)
  useEffect(() => {
    if (!map) {
      return;
    }
    const handle = delayRender(`Rendering MapLibre frame ${frame}`);
    const cam = computeCameraState(frame, isLandscape);

    const routeSource = map.getSource('endira-route-live') as GeoJSONSource | undefined;
    routeSource?.setData(getPartialRouteGeoJSON(routeProgress));

    if (map.getLayer('endira-route-guide-line')) {
      map.setPaintProperty('endira-route-guide-line', 'line-opacity', guideOpacity);
    }

    // Calibrar grosor de la ruta según el nivel de zoom para estética Google Maps impecable
    const zoomFactor = interpolate(cam.zoom, [15.1, 17.8], [0.88, 1.28], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    if (map.getLayer('endira-route-core')) {
      map.setPaintProperty('endira-route-core', 'line-width', 9.2 * zoomFactor);
      map.setPaintProperty('endira-route-casing', 'line-width', 14.2 * zoomFactor);
      map.setPaintProperty('endira-route-shadow', 'line-width', 18.0 * zoomFactor);
    }

    map.jumpTo({
      center: cam.center,
      zoom: cam.zoom,
      pitch: 0,
      bearing: 0,
    });

    const pScout = map.project(MAPA_LANDMARKS.originScoutPin);
    const pEntry = map.project(MAPA_LANDMARKS.originRunnerEntry);
    const pStart = map.project(MAPA_LANDMARKS.originRouteStart);
    const { head, ahead } = getRouteHeadAndAhead(routeProgress);
    const pHead = map.project(head);
    const pAhead = map.project(ahead);
    const pDest = map.project(MAPA_LANDMARKS.destRouteEnd);
    const pPark = map.project(MAPA_LANDMARKS.destParkPin);
    setProjected({
      originScout: { x: pScout.x, y: pScout.y },
      originEntry: { x: pEntry.x, y: pEntry.y },
      originStart: { x: pStart.x, y: pStart.y },
      routeHead: { x: pHead.x, y: pHead.y },
      routeAhead: { x: pAhead.x, y: pAhead.y },
      destPin: { x: pDest.x, y: pDest.y },
      destPark: { x: pPark.x, y: pPark.y },
    });

    map.once('idle', () => continueRender(handle));
    map.triggerRepaint();
  }, [frame, guideOpacity, isLandscape, map, routeProgress]);

  // --- Animaciones de overlays proyectados y HUD Patrón Z ---
  const originSpring = spring({
    frame: Math.max(0, frame - MAPA_RUTA_BEATS.originPinEnter),
    fps,
    config: { damping: 10.5, stiffness: 210, mass: 0.78 },
  });
  const originFullOpacity = interpolate(
    frame,
    [MAPA_RUTA_BEATS.originPinEnter, MAPA_RUTA_BEATS.originPinEnter + 10, MAPA_RUTA_BEATS.zoomOutStart + 28, MAPA_RUTA_BEATS.zoomOutStart + 64],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const originCompactOpacity = interpolate(
    frame,
    [MAPA_RUTA_BEATS.zoomOutStart + 44, MAPA_RUTA_BEATS.zoomOutStart + 76, MAPA_RUTA_BEATS.zoomInStart + 10, MAPA_RUTA_BEATS.zoomInStart + 46],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const originPulse = ((frame * 0.028) % 1);

  // Tarjeta de telemetría + indicaciones de recorrido (Patrón Z) durante vista panorámica de la ruta
  const telemetryIn = spring({
    frame: Math.max(0, frame - MAPA_RUTA_BEATS.telemetryEnter),
    fps,
    config: { damping: 12, stiffness: 190, mass: 0.8 },
  });
  const transitCardStart = MAPA_RUTA_BEATS.telemetryEnter + 8;
  const transitCardIn = spring({
    frame: Math.max(0, frame - transitCardStart),
    fps,
    config: { damping: 11.5, stiffness: 195, mass: 0.8 },
  });
  const transitCardOpacity = interpolate(
    frame,
    [transitCardStart, transitCardStart + 10],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const telemetryOut = interpolate(
    frame,
    [MAPA_RUTA_BEATS.telemetryExit, MAPA_RUTA_BEATS.telemetryExit + 18],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.7, 0, 0.84, 0),
    },
  );
  const telemetryVisible = frame >= MAPA_RUTA_BEATS.telemetryEnter - 2 && telemetryOut > 0.01;

  // Pin rojo de destino y etiqueta Parque Dany Lorca (Mailef)
  const destPinSpring = spring({
    frame: Math.max(0, frame - MAPA_RUTA_BEATS.destPinEnter),
    fps,
    config: { damping: 9.2, stiffness: 225, mass: 0.74 },
  });
  const destPinOpacity = interpolate(
    frame,
    [MAPA_RUTA_BEATS.destPinEnter - 4, MAPA_RUTA_BEATS.destPinEnter + 8],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const destPinDropY = interpolate(destPinSpring, [0, 1], [-72, 0]);
  const destPinScale = interpolate(destPinSpring, [0, 1], [0.35, 1]);
  const destRingT = interpolate(
    frame,
    [MAPA_RUTA_BEATS.destPinEnter + 6, MAPA_RUTA_BEATS.destPinEnter + 46],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) },
  );

  // Etiqueta verde de parque dentro de Parque Dany Lorca (fiel a Ref. 3)
  const destParkLabelOpacity = interpolate(
    frame,
    [MAPA_RUTA_BEATS.zoomInStart + 58, MAPA_RUTA_BEATS.zoomInEnd],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // Tarjetas protagonistas de destino (Patrón Z: Lugar + Horario 09:30 + Llegada directa)
  const destCardSpring = spring({
    frame: Math.max(0, frame - MAPA_RUTA_BEATS.destCardEnter),
    fps,
    config: { damping: 11.5, stiffness: 185, mass: 0.82 },
  });
  const destCardOpacity = interpolate(
    frame,
    [MAPA_RUTA_BEATS.destCardEnter, MAPA_RUTA_BEATS.destCardEnter + 12],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const arrivalCardStart = MAPA_RUTA_BEATS.destCardEnter + 7;
  const arrivalCardSpring = spring({
    frame: Math.max(0, frame - arrivalCardStart),
    fps,
    config: { damping: 10.5, stiffness: 205, mass: 0.78 },
  });
  const arrivalCardOpacity = interpolate(
    frame,
    [arrivalCardStart, arrivalCardStart + 10],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const directCardStart = MAPA_RUTA_BEATS.destCardEnter + 14;
  const directCardSpring = spring({
    frame: Math.max(0, frame - directCardStart),
    fps,
    config: { damping: 11.5, stiffness: 195, mass: 0.8 },
  });
  const directCardOpacity = interpolate(
    frame,
    [directCardStart, directCardStart + 10],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // Pill contextual superior-izquierda (Patrón Z Fase 1)
  const headerTagText =
    frame < MAPA_RUTA_BEATS.zoomOutStart + 38
      ? 'PARTIDA REFERENCIAL'
      : frame < MAPA_RUTA_BEATS.zoomInStart + 36
        ? 'RUTA AL ENDIRA · 3.0 KM'
        : 'DESTINO ENDIRA';
  const headerTagAccent =
    frame < MAPA_RUTA_BEATS.zoomOutStart + 38
      ? ENDIRA_COLORS.heroYellow
      : frame < MAPA_RUTA_BEATS.zoomInStart + 36
        ? GMAPS_CLEAN_PALETTE.routeIndigo
        : ENDIRA_COLORS.scoutRedBright;
  const headerTagTextColor =
    frame < MAPA_RUTA_BEATS.zoomOutStart + 38 ? ENDIRA_COLORS.inkBlack : '#FFFFFF';
  const headerTagSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 13, stiffness: 200, mass: 0.78 },
  });

  // Continuación exacta del iris ENDIRA iniciado al final de Escena 06 (`¡AL ENDIRA!`)
  const irisState = computeScene07IrisState(frame, mapW, mapH, withIntroIris);

  return (
    <AbsoluteFill>
      {standaloneAudio ? <StandaloneRutaAudio /> : null}

      <ComicFrame
        panelBg={GMAPS_CLEAN_PALETTE.land}
        showGround={false}
        actionLinesOpacity={0}
        entryTiltDeg={0}
        disableEntrySlam={withIntroIris}
      >
        {/* Lienzo vectorial MapLibre GL JS (Google Maps Limpio, 100% sin UI de navegador) */}
        <div
          ref={containerRef}
          style={{
            position: 'absolute',
            inset: 0,
            width: mapW,
            height: mapH,
            zIndex: 5,
          }}
        />

        {/* Capa de marcadores y rótulos proyectados a pantalla (cero pop/flicker en zoom) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 20,
            overflow: 'hidden',
          }}
        >
          {/* Pulso limpio en punto de partida (Las Violetas / Las Catalpas 99) */}
          {originFullOpacity > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                left: projected.originStart.x,
                top: projected.originStart.y,
                width: 44 + originPulse * 62,
                height: 44 + originPulse * 62,
                marginLeft: -(22 + originPulse * 31),
                marginTop: -(22 + originPulse * 31),
                borderRadius: '50%',
                border: `4px solid ${GMAPS_CLEAN_PALETTE.routeIndigo}`,
                opacity: (1 - originPulse) * 0.52 * originFullOpacity,
              }}
            />
          ) : null}

          {/* Pin protagonista de Origen: Grupo Guías y Scout Santa Isabel de Hungría (Ref. 1) */}
          {originFullOpacity > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                left: projected.originScout.x,
                top: projected.originScout.y,
                transform: `translate(-50%, -118%) scale(${interpolate(originSpring, [0, 1], [0.55, 1])})`,
                opacity: originFullOpacity,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {/* Subtítulo suave Plaza El Cristo encima */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: 'rgba(255, 255, 255, 0.94)',
                  border: '2px solid rgba(24, 128, 56, 0.45)',
                  borderRadius: 999,
                  padding: '5px 14px',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
                }}
              >
                <span
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: '50%',
                    backgroundColor: GMAPS_CLEAN_PALETTE.parkGreenPin,
                    display: 'inline-block',
                  }}
                />
                <span
                  style={{
                    fontFamily: MONTSERRAT_FONT,
                    fontWeight: 700,
                    fontSize: isLandscape ? 16 : 19,
                    color: '#13652C',
                    letterSpacing: '-0.01em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Plaza El Cristo · Barrio Las Rejas
                </span>
              </div>

              {/* Etiqueta principal Grupo Guías y Scout Santa Isabel de Hungría */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: isLandscape ? 12 : 14,
                  backgroundColor: '#FFFFFF',
                  border: `4.5px solid ${ENDIRA_COLORS.pureBlack}`,
                  borderRadius: 18,
                  padding: isLandscape ? '10px 18px 10px 12px' : '12px 20px 12px 14px',
                  boxShadow: `6px 6px 0 ${ENDIRA_COLORS.pureBlack}`,
                }}
              >
                <div
                  style={{
                    width: isLandscape ? 54 : 62,
                    height: isLandscape ? 54 : 62,
                    borderRadius: '50%',
                    backgroundColor: ENDIRA_COLORS.heroYellow,
                    border: `3.5px solid ${ENDIRA_COLORS.pureBlack}`,
                    padding: 4,
                    flexShrink: 0,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src={staticFile(ENDIRA_ASSETS.logoScout)}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 800,
                      fontSize: isLandscape ? 14 : 16,
                      color: GMAPS_CLEAN_PALETTE.parkGreenPin,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      lineHeight: 1.1,
                    }}
                  >
                    Grupo Guías y Scout
                  </span>
                  <span
                    style={{
                      fontFamily: BANGERS_FONT,
                      fontSize: isLandscape ? 32 : 38,
                      color: ENDIRA_COLORS.inkBlack,
                      letterSpacing: '0.03em',
                      lineHeight: 1.02,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    SANTA ISABEL DE HUNGRÍA
                  </span>
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 600,
                      fontSize: isLandscape ? 13 : 15,
                      color: '#5F6368',
                      lineHeight: 1.15,
                    }}
                  >
                    Las Catalpas 99 · Las Violetas
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {/* Mini-badge compacto de origen durante la vista panorámica (bajo el punto de partida para no tapar la ruta) */}
          {originCompactOpacity > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                left: projected.originStart.x,
                top: projected.originStart.y + 18,
                transform: 'translate(-50%, 0%)',
                opacity: originCompactOpacity,
                backgroundColor: '#FFFFFF',
                border: `3.5px solid ${ENDIRA_COLORS.pureBlack}`,
                borderRadius: 12,
                padding: '6px 14px',
                boxShadow: `4px 4px 0 ${ENDIRA_COLORS.pureBlack}`,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  backgroundColor: ENDIRA_COLORS.heroYellow,
                  border: `2.5px solid ${ENDIRA_COLORS.pureBlack}`,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: MONTSERRAT_FONT,
                  fontWeight: 800,
                  fontSize: isLandscape ? 16 : 19,
                  color: ENDIRA_COLORS.inkBlack,
                  whiteSpace: 'nowrap',
                }}
              >
                GGSS Santa Isabel
              </span>
            </div>
          ) : null}

          {/* Etiqueta verde cartográfica dentro de Parque Dany Lorca (fiel a Ref. 3) */}
          {destParkLabelOpacity > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                left: projected.destPark.x,
                top: projected.destPark.y,
                transform: 'translate(-50%, -50%)',
                opacity: destParkLabelOpacity,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                backgroundColor: 'rgba(255, 255, 255, 0.94)',
                border: `3px solid ${GMAPS_CLEAN_PALETTE.parkGreenPin}`,
                borderRadius: 999,
                padding: isLandscape ? '8px 18px 8px 12px' : '9px 20px 9px 14px',
                boxShadow: '0 8px 20px rgba(24, 128, 56, 0.18)',
              }}
            >
              <svg width={isLandscape ? 26 : 30} height={isLandscape ? 26 : 30} viewBox="0 0 28 28">
                <circle cx="14" cy="14" r="13" fill={GMAPS_CLEAN_PALETTE.parkGreenPin} />
                <path
                  d="M14 6.5 L19.2 14.2 H16.3 L20 19.6 H8 L11.7 14.2 H8.8 Z"
                  fill="#FFFFFF"
                />
                <rect x="12.7" y="19.3" width="2.6" height="3.2" fill="#FFFFFF" />
              </svg>
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.08 }}>
                <span
                  style={{
                    fontFamily: MONTSERRAT_FONT,
                    fontWeight: 800,
                    fontSize: isLandscape ? 20 : 23,
                    color: '#13652C',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Parque Dany Lorca
                </span>
                <span
                  style={{
                    fontFamily: MONTSERRAT_FONT,
                    fontWeight: 700,
                    fontSize: isLandscape ? 13 : 15,
                    color: '#2E7D32',
                    letterSpacing: '0.02em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Parque Mailef
                </span>
              </div>
            </div>
          ) : null}

          {/* Pin rojo clásico de Google Maps en Mailef / Cahuelmó 1398 */}
          {destPinOpacity > 0.01 ? (
            <>
              {/* Onda de impacto al aterrizar el pin */}
              {destRingT > 0 && destRingT < 1 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: projected.destPin.x,
                    top: projected.destPin.y,
                    width: 24 + destRingT * 116,
                    height: 24 + destRingT * 116,
                    marginLeft: -(12 + destRingT * 58),
                    marginTop: -(12 + destRingT * 58),
                    borderRadius: '50%',
                    border: `4.5px solid ${GMAPS_CLEAN_PALETTE.pinRed}`,
                    opacity: (1 - destRingT) * 0.72,
                  }}
                />
              ) : null}

              <div
                style={{
                  position: 'absolute',
                  left: projected.destPin.x,
                  top: projected.destPin.y,
                  transform: `translate(-50%, -100%) translate3d(0, ${destPinDropY}px, 0) scale(${destPinScale})`,
                  transformOrigin: '50% 100%',
                  opacity: destPinOpacity,
                }}
              >
                <svg
                  width={isLandscape ? 60 : 72}
                  height={isLandscape ? 78 : 94}
                  viewBox="0 0 64 84"
                  style={{
                    overflow: 'visible',
                    filter: 'drop-shadow(0px 7px 10px rgba(0, 0, 0, 0.28))',
                  }}
                >
                  <path
                    d="M32 4 C16.5 4 4 16.5 4 32 C4 52.5 32 80 32 80 C32 80 60 52.5 60 32 C60 16.5 47.5 4 32 4 Z"
                    fill={GMAPS_CLEAN_PALETTE.pinRed}
                    stroke="#FFFFFF"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M32 4 C16.5 4 4 16.5 4 32 C4 52.5 32 80 32 80 C32 80 60 52.5 60 32 C60 16.5 47.5 4 32 4 Z"
                    fill="none"
                    stroke={GMAPS_CLEAN_PALETTE.pinRedDark}
                    strokeWidth="2"
                  />
                  <circle cx="32" cy="31" r="11.5" fill="#991110" />
                  <circle cx="32" cy="31" r="7.5" fill="#FFFFFF" />
                </svg>
              </div>
            </>
          ) : null}

          {/* Pelotón de los 5 personajes corriendo al ritmo de Take On Me con nubes de polvo cómic */}
          <MapRunnersSquad
            originEntryPt={projected.originEntry}
            originStartPt={projected.originStart}
            routeHeadPt={projected.routeHead}
            routeAheadPt={projected.routeAhead}
            destEndPt={projected.destPin}
          />
        </div>

        {/* === HUD PATRÓN Z (Ancla Principal Arriba-Izquierda) === */}
        <div
          style={{
            position: 'absolute',
            top: isLandscape ? 28 : 42,
            left: isLandscape ? 32 : 34,
            zIndex: 32,
            transform: `scale(${interpolate(headerTagSpring, [0, 1], [0.7, 1])})`,
            transformOrigin: 'top left',
            opacity: interpolate(frame, [14, 24], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              backgroundColor: headerTagAccent,
              color: headerTagTextColor,
              border: `4.5px solid ${ENDIRA_COLORS.pureBlack}`,
              borderRadius: 14,
              padding: isLandscape ? '10px 22px' : '12px 26px',
              boxShadow: `6px 6px 0 ${ENDIRA_COLORS.pureBlack}`,
            }}
          >
            <span
              style={{
                fontFamily: BANGERS_FONT,
                fontSize: isLandscape ? 34 : 42,
                letterSpacing: '0.06em',
                lineHeight: 1,
                whiteSpace: 'nowrap',
              }}
            >
              {headerTagText}
            </span>
          </div>
        </div>

        {/* === Tarjetas de Telemetría e Indicaciones de Ruta (Patrón Z: zona segura inferior en 9:16 / derecha en 16:9) === */}
        {telemetryVisible ? (
          <div
            style={{
              position: 'absolute',
              ...(isLandscape
                ? { right: 40, top: '50%', transform: 'translateY(-50%)', width: 510 }
                : { left: 36, right: 36, bottom: 76 }),
              zIndex: 34,
              display: 'flex',
              flexDirection: 'column',
              gap: isLandscape ? 14 : 16,
            }}
          >
            {/* Tarjeta de telemetría (distancia y tiempo estimado) */}
            <div
              style={{
                opacity:
                  interpolate(
                    frame,
                    [MAPA_RUTA_BEATS.telemetryEnter, MAPA_RUTA_BEATS.telemetryEnter + 10],
                    [0, 1],
                    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
                  ) * telemetryOut,
                transform: `translate3d(0, ${interpolate(telemetryIn, [0, 1], [28, 0])}px, 0) scale(${interpolate(telemetryIn, [0, 1], [0.88, 1]) * interpolate(telemetryOut, [0, 1], [0.9, 1])
                  })`,
                backgroundColor: '#FFFFFF',
                border: `5px solid ${ENDIRA_COLORS.pureBlack}`,
                borderRadius: 20,
                boxShadow: `8px 8px 0 ${ENDIRA_COLORS.pureBlack}`,
                overflow: 'hidden',
              }}
            >
              {/* Barra índigo Google Maps */}
              <div
                style={{
                  height: 10,
                  backgroundColor: GMAPS_CLEAN_PALETTE.routeIndigo,
                }}
              />
              <div
                style={{
                  padding: isLandscape ? '18px 24px' : '18px 26px',
                  display: 'flex',
                  flexDirection: isLandscape ? 'column' : 'row',
                  alignItems: isLandscape ? 'flex-start' : 'center',
                  justifyContent: 'space-between',
                  gap: isLandscape ? 12 : 18,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 800,
                      fontSize: isLandscape ? 15 : 17,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: GMAPS_CLEAN_PALETTE.routeIndigo,
                    }}
                  >
                    Por Los Alerces y Av. Las Rejas
                  </span>
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 700,
                      fontSize: isLandscape ? 18 : 22,
                      color: '#3C4043',
                    }}
                  >
                    Santa Isabel → Parque Mailef
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 12,
                    backgroundColor: ENDIRA_COLORS.heroYellow,
                    border: `3.5px solid ${ENDIRA_COLORS.pureBlack}`,
                    borderRadius: 12,
                    padding: '10px 18px',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 800,
                      fontSize: isLandscape ? 30 : 34,
                      color: ENDIRA_COLORS.inkBlack,
                      letterSpacing: '-0.02em',
                      lineHeight: 1,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    7 min
                  </span>
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 800,
                      fontSize: isLandscape ? 20 : 22,
                      color: ENDIRA_COLORS.scoutBurgundy,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    3.0 km
                  </span>
                </div>
              </div>
            </div>

            {/* Tarjeta de indicaciones: caminar hasta Las Rejas y tomar micro 107 / 102 */}
            {transitCardOpacity > 0.01 ? (
              <div
                style={{
                  opacity: transitCardOpacity * telemetryOut,
                  transform: `translate3d(0, ${interpolate(transitCardIn, [0, 1], [32, 0])}px, 0) scale(${interpolate(transitCardIn, [0, 1], [0.88, 1]) * interpolate(telemetryOut, [0, 1], [0.9, 1])
                    })`,
                  backgroundColor: ENDIRA_COLORS.panelPaperWarm,
                  border: `5px solid ${ENDIRA_COLORS.pureBlack}`,
                  borderRadius: 20,
                  boxShadow: `8px 8px 0 ${ENDIRA_COLORS.pureBlack}`,
                  padding: isLandscape ? '16px 22px' : '20px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: isLandscape ? 12 : 14,
                }}
              >
                {/* Paso 1: Caminar hasta Las Rejas */}
                <div style={{ display: 'flex', alignItems: 'center', gap: isLandscape ? 12 : 16 }}>
                  <div
                    style={{
                      width: isLandscape ? 38 : 48,
                      height: isLandscape ? 38 : 48,
                      borderRadius: 12,
                      backgroundColor: ENDIRA_COLORS.heroYellow,
                      border: `3px solid ${ENDIRA_COLORS.pureBlack}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg width={isLandscape ? 22 : 28} height={isLandscape ? 22 : 28} viewBox="0 0 24 24" fill="none">
                      <circle cx="13.5" cy="4.5" r="2.1" fill={ENDIRA_COLORS.inkBlack} />
                      <path
                        d="M12.5 8.2L9.4 12.6L12.6 15.2L11.6 20.5M12.5 8.2L15.8 11.4L18.4 10.6M9.8 14.5L6.8 19.8"
                        stroke={ENDIRA_COLORS.inkBlack}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 800,
                      fontSize: isLandscape ? 19 : 25,
                      lineHeight: 1.18,
                      letterSpacing: '-0.01em',
                      color: ENDIRA_COLORS.inkBlack,
                    }}
                  >
                    Caminar hasta Las Rejas
                  </span>
                </div>

                {/* Separador sutil */}
                <div style={{ height: 2, backgroundColor: 'rgba(11, 11, 12, 0.12)' }} />

                {/* Paso 2: Tomar micro en Las Rejas (Recorrido 107 y 102) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: isLandscape ? 12 : 16 }}>
                  <div
                    style={{
                      width: isLandscape ? 38 : 48,
                      height: isLandscape ? 38 : 48,
                      borderRadius: 12,
                      backgroundColor: GMAPS_CLEAN_PALETTE.routeIndigo,
                      border: `3px solid ${ENDIRA_COLORS.pureBlack}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg width={isLandscape ? 22 : 28} height={isLandscape ? 22 : 28} viewBox="0 0 24 24" fill="none">
                      <rect
                        x="4.5"
                        y="3.5"
                        width="15"
                        height="14.5"
                        rx="3.2"
                        fill="#FFFFFF"
                        stroke={ENDIRA_COLORS.pureBlack}
                        strokeWidth="1.8"
                      />
                      <rect x="6.5" y="5.8" width="11" height="5.6" rx="1.2" fill={GMAPS_CLEAN_PALETTE.routeIndigo} />
                      <circle cx="8" cy="14.8" r="1.3" fill={ENDIRA_COLORS.inkBlack} />
                      <circle cx="16" cy="14.8" r="1.3" fill={ENDIRA_COLORS.inkBlack} />
                      <path d="M7 18.2V20.2M17 18.2V20.2" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: isLandscape ? 8 : 10,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: MONTSERRAT_FONT,
                        fontWeight: 800,
                        fontSize: isLandscape ? 19 : 25,
                        lineHeight: 1.2,
                        letterSpacing: '-0.01em',
                        color: ENDIRA_COLORS.inkBlack,
                      }}
                    >
                      Tomar micro en Las Rejas · Recorrido
                    </span>

                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: isLandscape ? 6 : 8 }}>
                      <span
                        style={{
                          fontFamily: MONTSERRAT_FONT,
                          fontWeight: 800,
                          fontSize: isLandscape ? 20 : 26,
                          lineHeight: 1,
                          fontVariantNumeric: 'tabular-nums',
                          color: ENDIRA_COLORS.heroYellow,
                          backgroundColor: ENDIRA_COLORS.scoutBurgundy,
                          border: `3px solid ${ENDIRA_COLORS.pureBlack}`,
                          borderRadius: 10,
                          padding: isLandscape ? '5px 12px' : '6px 14px',
                          boxShadow: `3px 3px 0 ${ENDIRA_COLORS.pureBlack}`,
                        }}
                      >
                        107
                      </span>
                      <span
                        style={{
                          fontFamily: MONTSERRAT_FONT,
                          fontWeight: 800,
                          fontSize: isLandscape ? 17 : 22,
                          color: ENDIRA_COLORS.inkBlack,
                        }}
                      >
                        y
                      </span>
                      <span
                        style={{
                          fontFamily: MONTSERRAT_FONT,
                          fontWeight: 800,
                          fontSize: isLandscape ? 20 : 26,
                          lineHeight: 1,
                          fontVariantNumeric: 'tabular-nums',
                          color: ENDIRA_COLORS.heroYellow,
                          backgroundColor: ENDIRA_COLORS.scoutBurgundy,
                          border: `3px solid ${ENDIRA_COLORS.pureBlack}`,
                          borderRadius: 10,
                          padding: isLandscape ? '5px 12px' : '6px 14px',
                          boxShadow: `3px 3px 0 ${ENDIRA_COLORS.pureBlack}`,
                        }}
                      >
                        102
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* === Tarjetas Protagonistas de Destino (Patrón Z Terminal — Optimizado para Lectura en Celular) === */}
        {destCardOpacity > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              ...(isLandscape
                ? { right: 40, bottom: 40, width: 644 }
                : { left: 36, right: 36, bottom: 78 }),
              zIndex: 36,
              display: 'flex',
              flexDirection: 'column',
              gap: isLandscape ? 14 : 18,
            }}
          >
            {/* Tarjeta 1: Parque Dany Lorca / Parque Mailef */}
            <div
              style={{
                opacity: destCardOpacity,
                transform: `translate3d(0, ${interpolate(destCardSpring, [0, 1], [42, 0])}px, 0) scale(${interpolate(destCardSpring, [0, 1], [0.86, 1])})`,
                transformOrigin: 'center bottom',
                backgroundColor: '#FFFFFF',
                border: `5px solid ${ENDIRA_COLORS.pureBlack}`,
                borderRadius: 20,
                boxShadow: `8px 8px 0 ${ENDIRA_COLORS.pureBlack}`,
                padding: isLandscape ? '18px 24px' : '22px 26px',
                display: 'flex',
                flexDirection: 'column',
                gap: isLandscape ? 8 : 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <span
                  style={{
                    fontFamily: MONTSERRAT_FONT,
                    fontWeight: 800,
                    fontSize: isLandscape ? 15 : 18,
                    letterSpacing: '0.09em',
                    textTransform: 'uppercase',
                    color: GMAPS_CLEAN_PALETTE.parkGreenPin,
                  }}
                >
                  ★ Punto de Encuentro ENDIRA
                </span>
                <span
                  style={{
                    fontFamily: MONTSERRAT_FONT,
                    fontWeight: 800,
                    fontSize: isLandscape ? 14 : 17,
                    color: '#5F6368',
                  }}
                >
                  Estación Central
                </span>
              </div>

              <div
                style={{
                  fontFamily: BANGERS_FONT,
                  fontSize: isLandscape ? 56 : 66,
                  lineHeight: 0.96,
                  letterSpacing: '0.03em',
                  color: ENDIRA_COLORS.inkBlack,
                }}
              >
                PARQUE DANY LORCA
              </div>

              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 2 }}>
                <div
                  style={{
                    backgroundColor: ENDIRA_COLORS.heroYellow,
                    border: `3.5px solid ${ENDIRA_COLORS.pureBlack}`,
                    borderRadius: 10,
                    padding: '6px 16px',
                    boxShadow: `4px 4px 0 ${ENDIRA_COLORS.pureBlack}`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: BANGERS_FONT,
                      fontSize: isLandscape ? 28 : 33,
                      letterSpacing: '0.05em',
                      color: ENDIRA_COLORS.scoutBurgundy,
                      lineHeight: 1,
                    }}
                  >
                    CONOCIDO COMO PARQUE MAILEF
                  </span>
                </div>

                <span
                  style={{
                    fontFamily: MONTSERRAT_FONT,
                    fontWeight: 700,
                    fontSize: isLandscape ? 16 : 20,
                    color: '#3C4043',
                  }}
                >
                  Mailef · Cahuelmó 1398
                </span>
              </div>
            </div>

            {/* Tarjeta 2: Horario de Llegada al Parque Mailef (09:30 hrs) */}
            {arrivalCardOpacity > 0.01 ? (
              <div
                style={{
                  opacity: arrivalCardOpacity,
                  transform: `translate3d(0, ${interpolate(arrivalCardSpring, [0, 1], [34, 0])}px, 0) scale(${interpolate(arrivalCardSpring, [0, 1], [0.88, 1])})`,
                  transformOrigin: 'center bottom',
                  backgroundColor: ENDIRA_COLORS.scoutBurgundy,
                  border: `5px solid ${ENDIRA_COLORS.pureBlack}`,
                  borderRadius: 20,
                  boxShadow: `8px 8px 0 ${ENDIRA_COLORS.pureBlack}`,
                  padding: isLandscape ? '14px 18px 14px 22px' : '18px 22px 18px 26px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: isLandscape ? 16 : 20,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: isLandscape ? 14 : 18 }}>
                  <svg
                    width={isLandscape ? 42 : 54}
                    height={isLandscape ? 42 : 54}
                    viewBox="0 0 28 28"
                    fill="none"
                    style={{ flexShrink: 0 }}
                  >
                    <circle
                      cx="14"
                      cy="14"
                      r="11.5"
                      fill={ENDIRA_COLORS.heroYellow}
                      stroke={ENDIRA_COLORS.pureBlack}
                      strokeWidth="2.6"
                    />
                    <path
                      d="M14 8.2V14.3L18.2 16.6"
                      stroke={ENDIRA_COLORS.pureBlack}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: isLandscape ? 2 : 4 }}>
                    <span
                      style={{
                        fontFamily: MONTSERRAT_FONT,
                        fontWeight: 800,
                        fontSize: isLandscape ? 14 : 18,
                        letterSpacing: '0.09em',
                        textTransform: 'uppercase',
                        color: ENDIRA_COLORS.heroYellowLight,
                        lineHeight: 1.1,
                      }}
                    >
                      Horario de llegada
                    </span>
                    <span
                      style={{
                        fontFamily: MONTSERRAT_FONT,
                        fontWeight: 800,
                        fontSize: isLandscape ? 22 : 29,
                        letterSpacing: '-0.01em',
                        textTransform: 'uppercase',
                        color: '#FFFFFF',
                        lineHeight: 1.08,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Al Parque Mailef
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: ENDIRA_COLORS.heroYellow,
                    border: `4px solid ${ENDIRA_COLORS.pureBlack}`,
                    borderRadius: 14,
                    boxShadow: `4px 4px 0 ${ENDIRA_COLORS.pureBlack}`,
                    padding: isLandscape ? '10px 18px' : '12px 24px',
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: isLandscape ? 5 : 7,
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 800,
                      fontSize: isLandscape ? 36 : 48,
                      color: ENDIRA_COLORS.inkBlack,
                      fontVariantNumeric: 'tabular-nums',
                      letterSpacing: '-0.03em',
                      lineHeight: 0.96,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    09:30
                  </span>
                  <span
                    style={{
                      fontFamily: MONTSERRAT_FONT,
                      fontWeight: 800,
                      fontSize: isLandscape ? 18 : 23,
                      color: ENDIRA_COLORS.scoutBurgundy,
                      letterSpacing: '0.02em',
                      lineHeight: 1,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    hrs
                  </span>
                </div>
              </div>
            ) : null}

            {/* Tarjeta 3: Opción de Llegada Directa */}
            {directCardOpacity > 0.01 ? (
              <div
                style={{
                  opacity: directCardOpacity,
                  transform: `translate3d(0, ${interpolate(directCardSpring, [0, 1], [34, 0])}px, 0) scale(${interpolate(directCardSpring, [0, 1], [0.88, 1])})`,
                  transformOrigin: 'center bottom',
                  backgroundColor: '#FFFFFF',
                  border: `5px solid ${ENDIRA_COLORS.pureBlack}`,
                  borderRadius: 20,
                  boxShadow: `8px 8px 0 ${ENDIRA_COLORS.pureBlack}`,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'stretch',
                }}
              >
                <div
                  style={{
                    width: isLandscape ? 14 : 16,
                    backgroundColor: GMAPS_CLEAN_PALETTE.parkGreenPin,
                    borderRight: `4px solid ${ENDIRA_COLORS.pureBlack}`,
                    flexShrink: 0,
                  }}
                />
                <div
                  style={{
                    flex: 1,
                    padding: isLandscape ? '14px 20px' : '18px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: isLandscape ? 14 : 18,
                  }}
                >
                  <div
                    style={{
                      width: isLandscape ? 40 : 50,
                      height: isLandscape ? 40 : 50,
                      borderRadius: '50%',
                      backgroundColor: GMAPS_CLEAN_PALETTE.parkGreenPin,
                      border: `3.5px solid ${ENDIRA_COLORS.pureBlack}`,
                      boxShadow: `3px 3px 0 ${ENDIRA_COLORS.pureBlack}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg width={isLandscape ? 20 : 25} height={isLandscape ? 20 : 25} viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3 8.4L6.4 11.8L13 4.6"
                        stroke="#FFFFFF"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: isLandscape ? 3 : 5 }}>
                    <span
                      style={{
                        fontFamily: MONTSERRAT_FONT,
                        fontWeight: 800,
                        fontSize: isLandscape ? 13.5 : 17,
                        letterSpacing: '0.09em',
                        textTransform: 'uppercase',
                        color: GMAPS_CLEAN_PALETTE.parkGreenPin,
                        lineHeight: 1.1,
                      }}
                    >
                      Llegada directa opcional
                    </span>
                    <span
                      style={{
                        fontFamily: MONTSERRAT_FONT,
                        fontWeight: 700,
                        fontSize: isLandscape ? 21 : 28,
                        lineHeight: 1.24,
                        letterSpacing: '-0.01em',
                        color: ENDIRA_COLORS.inkBlack,
                      }}
                    >
                      Puedes llegar directamente si lo deseas,{' '}
                      <span style={{ fontWeight: 800, color: ENDIRA_COLORS.scoutBurgundy }}>
                        previo aviso a tu equipo de unidad
                      </span>
                      .
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Atribución obligatoria de proveedores de mapa (discreta y limpia) */}
        <div
          style={{
            position: 'absolute',
            right: 14,
            bottom: 10,
            zIndex: 30,
            fontFamily: MONTSERRAT_FONT,
            fontWeight: 600,
            fontSize: 11,
            color: 'rgba(60, 64, 67, 0.72)',
            backgroundColor: 'rgba(255, 255, 255, 0.75)',
            padding: '2px 7px',
            borderRadius: 4,
            pointerEvents: 'none',
          }}
        >
          © OpenStreetMap · OpenFreeMap
        </div>

        {/* Continuación de apertura tipo iris cómic amarillo-tinta con logo ENDIRA que se disuelve al acercarse */}
        {irisState.active ? (
          <EndiraIrisOverlay
            innerW={mapW}
            innerH={mapH}
            radius={irisState.radius}
            logoOpacity={irisState.logoOpacity}
          />
        ) : null}
      </ComicFrame>
    </AbsoluteFill>
  );
};
