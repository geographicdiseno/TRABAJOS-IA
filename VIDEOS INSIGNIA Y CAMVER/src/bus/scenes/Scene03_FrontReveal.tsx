import React, { useId } from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont as loadBangers } from '@remotion/google-fonts/Bangers';
import { CameraRig } from '../components/CameraRig';
import { ReactiveGrid } from '../components/ReactiveGrid';
import { SmartAsset, type AssetFallbackType } from '../components/SmartAsset';
import {
  ASSETS,
  COLORS,
  SCENE_DURATIONS,
  getGridLayout,
} from '../config/projectConfig';

const { fontFamily: BANGERS_FONT } = loadBangers();

const SHUTTER_END = 24;
const SURPRISE_START = 37; // Sincronizado al clap fuerte (global 397f / 6.62s)
const CUTS_START = 110; // Sincronizado al 1er clap del buildup 100 BPM (global 470f / 7.83s)
const EXIT_START = 218; // Sincronizado al drop completo (global 578f / 9.63s)

interface BusCutSpec {
  id: string;
  start: number;
  end: number;
  asset: {
    src: string;
    flipX: boolean;
    scale: number;
    offsetX: number;
    offsetY: number;
  };
  fallbackType: AssetFallbackType;
  bg: string;
  accentStyle: 'diagonal-black' | 'speed-lines' | 'halftone-yellow' | 'swiss-pillars' | 'hero-burst';
  portraitSize: { w: number; h: number };
  landscapeSize: { w: number; h: number };
  scaleFrom: number;
  scaleTo: number;
  panXFrom?: number;
  panXTo?: number;
}

const BUS_CUTS: readonly BusCutSpec[] = [
  {
    id: 'cut-34-front',
    start: 110, // Clap #1 (7.83s, 18f = corchea exacta a 100 BPM)
    end: 128,
    asset: ASSETS.bus34Front,
    fallbackType: 'bus-34-front',
    bg: COLORS.heroYellow,
    accentStyle: 'diagonal-black',
    portraitSize: { w: 940, h: 420 },
    landscapeSize: { w: 1260, h: 560 },
    scaleFrom: 0.94,
    scaleTo: 1.07,
    panXFrom: 28,
    panXTo: -24,
  },
  {
    id: 'cut-side',
    start: 128, // Clap #2 (8.13s, 18f)
    end: 146,
    asset: ASSETS.busSide,
    fallbackType: 'bus-side',
    bg: '#0B0B0B',
    accentStyle: 'speed-lines',
    portraitSize: { w: 1000, h: 290 },
    landscapeSize: { w: 1520, h: 430 },
    scaleFrom: 1.02,
    scaleTo: 1.08,
    panXFrom: -54,
    panXTo: 48,
  },
  {
    id: 'cut-34-rear',
    start: 146, // Clap #3 / inicio redoble (8.43s, 18f)
    end: 164,
    asset: ASSETS.bus34Rear,
    fallbackType: 'bus-34-rear',
    bg: '#F7F5EE',
    accentStyle: 'halftone-yellow',
    portraitSize: { w: 920, h: 440 },
    landscapeSize: { w: 1220, h: 580 },
    scaleFrom: 0.95,
    scaleTo: 1.07,
    panXFrom: -24,
    panXTo: 24,
  },
  {
    id: 'cut-rear',
    start: 164, // Clap #4 / pico del redoble (8.73s, 18f)
    end: 182,
    asset: ASSETS.busRear,
    fallbackType: 'bus-rear',
    bg: COLORS.heroYellow,
    accentStyle: 'swiss-pillars',
    portraitSize: { w: 540, h: 660 },
    landscapeSize: { w: 510, h: 620 },
    scaleFrom: 0.92,
    scaleTo: 1.08,
  },
  {
    id: 'cut-front-hero',
    start: 182, // Remate "WOO!" heroico (9.03s, 36f = 1 beat completo hasta el drop en 218f)
    end: 218,
    asset: ASSETS.busFront,
    fallbackType: 'bus-front',
    bg: '#0B0B0B',
    accentStyle: 'hero-burst',
    portraitSize: { w: 610, h: 700 },
    landscapeSize: { w: 560, h: 640 },
    scaleFrom: 0.94,
    scaleTo: 1.13,
  },
];

const ComicBurstBackground: React.FC<{
  width: number;
  height: number;
  intensity: number;
  rotateDeg: number;
  darkBg?: boolean;
}> = ({ width, height, intensity, rotateDeg, darkBg = true }) => {
  const patternId = `halftone-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const cx = width * 0.5;
  const cy = height > width ? height * 0.44 : height * 0.48;
  const rayCount = 16;
  const maxR = Math.hypot(width, height);

  const rays: React.ReactNode[] = [];
  for (let i = 0; i < rayCount; i++) {
    const a1 = ((i * 360) / rayCount) * (Math.PI / 180);
    const a2 = (((i + 0.42) * 360) / rayCount) * (Math.PI / 180);
    const x1 = cx + Math.cos(a1) * maxR;
    const y1 = cy + Math.sin(a1) * maxR;
    const x2 = cx + Math.cos(a2) * maxR;
    const y2 = cy + Math.sin(a2) * maxR;
    rays.push(
      <polygon
        key={`ray-${i}`}
        points={`${cx},${cy} ${x1},${y1} ${x2},${y2}`}
        fill={darkBg ? COLORS.heroYellow : '#0B0B0B'}
        opacity={darkBg ? 0.14 : 0.08}
      />,
    );
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        position: 'absolute',
        inset: 0,
        opacity: intensity,
        pointerEvents: 'none',
      }}
    >
      <defs>
        <pattern
          id={patternId}
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx="12"
            cy="12"
            r="3.2"
            fill={darkBg ? COLORS.heroYellow : '#0B0B0B'}
            opacity={darkBg ? 0.16 : 0.12}
          />
        </pattern>
      </defs>
      <rect width={width} height={height} fill={`url(#${patternId})`} />
      <g transform={`rotate(${rotateDeg} ${cx} ${cy})`}>{rays}</g>
    </svg>
  );
};

/**
 * Escena 3 (360–600f | 0:06.0–0:10.0 | Responsiva 9:16 y 16:9):
 * 1) Salida de la grilla con logo Santa -> irrupción del frente recto del bus (`bus-front.png`).
 * 2) Texto sorpresa `CAMVER 27` en tipografía Bangers saliendo desde atrás del bus en 2.5D.
 * 3) Secuencia rítmica de cambios de imagen mostrando los ángulos reales del bus.
 * 4) Cierre gráfico limpio preparado para el siguiente plano.
 */
export const Scene03_FrontReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const dur = SCENE_DURATIONS.s3;
  const { isLandscape, cellW, cellH } = getGridLayout(width, height);

  const isCutsPhase = frame >= CUTS_START;

  // --- FASE 1: Salida obturador de la grilla previa (0..24f) ---
  const shutterProgress = interpolate(frame, [0, SHUTTER_END], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const logoSize = Math.round(Math.min(cellW, cellH) * 0.79);

  // --- FASE 2: Entrada del frente del bus (4..34f) ---
  const busEnterSpring = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 185, mass: 0.9 },
  });
  const busScale = interpolate(busEnterSpring, [0, 1], [0.56, 1]);
  const busDriftScale = interpolate(frame, [34, CUTS_START], [1, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const busYOffset = interpolate(busEnterSpring, [0, 1], [140, 0]);

  // --- FASE 3: Texto sorpresa `CAMVER 27` saliendo desde atrás del bus (34..122f) ---
  const surpriseSpring = spring({
    frame: Math.max(0, frame - SURPRISE_START),
    fps,
    config: { damping: 9, stiffness: 215, mass: 0.82 },
  });
  const surpriseOpacity = interpolate(frame, [SURPRISE_START, SURPRISE_START + 5], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const surpriseScale = interpolate(surpriseSpring, [0, 1], [0.34, 1]);
  const surpriseRiseY = interpolate(
    surpriseSpring,
    [0, 1],
    [isLandscape ? 210 : 280, 0],
  );
  const burstOpacity = interpolate(frame, [SURPRISE_START, SURPRISE_START + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const burstRot = interpolate(frame, [SURPRISE_START, CUTS_START], [-10, 16], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Impacto de cámara al salir el texto sorpresa + micro-golpe al inicio de cada corte
  let activeCut: BusCutSpec | null = null;
  let cutLocalFrame = 0;
  if (isCutsPhase) {
    activeCut =
      BUS_CUTS.find((c) => frame >= c.start && frame < c.end) ??
      BUS_CUTS[BUS_CUTS.length - 1];
    cutLocalFrame = Math.max(0, frame - activeCut.start);
  }

  const surpriseShake = interpolate(
    frame,
    [SURPRISE_START, SURPRISE_START + 4, SURPRISE_START + 18],
    [0, 5.2, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const cutShake = isCutsPhase
    ? interpolate(cutLocalFrame, [0, 7], [3.6, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;
  const shakeIntensity = frame < EXIT_START ? Math.max(surpriseShake, cutShake) : 0;

  // --- FASE 4: Cortina limpia de salida hacia el siguiente plano (218..240f) ---
  const exitProgress = interpolate(frame, [EXIT_START, dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.76, 0, 0.24, 1),
  });

  // Dimensiones responsivas del frente protagonista (0..122f)
  const frontW = isLandscape ? 465 : 545;
  const frontH = isLandscape ? 530 : 620;
  const frontBottom = isLandscape ? 48 : 270;

  return (
    <CameraRig shakeIntensity={shakeIntensity}>
      {!isCutsPhase ? (
        <AbsoluteFill style={{ backgroundColor: '#0B0B0B', overflow: 'hidden' }}>
          {/* Fondo cómic radial + trama halftone que estalla detrás del bus */}
          <ComicBurstBackground
            width={width}
            height={height}
            intensity={burstOpacity}
            rotateDeg={burstRot}
            darkBg
          />

          {/* Capa de texto sorpresa `CAMVER 27` (Bangers) estrictamente DETRÁS del bus (zIndex: 5) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: isLandscape ? 36 : 285,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 5,
              opacity: surpriseOpacity,
              transform: `translate3d(0, ${surpriseRiseY}px, 0) scale(${surpriseScale}) rotate(-3.5deg)`,
              transformOrigin: 'center bottom',
              pointerEvents: 'none',
            }}
          >
            {isLandscape ? (
              <svg
                width={1540}
                height={430}
                viewBox="0 0 1540 430"
                style={{ overflow: 'visible' }}
              >
                {/* Rayos cómic de sorpresa sobre las letras */}
                <g stroke={COLORS.heroYellow} strokeWidth={10} strokeLinecap="round">
                  <line x1={115} y1={52} x2={62} y2={16} />
                  <line x1={155} y1={24} x2={132} y2={-22} />
                  <line x1={1425} y1={52} x2={1478} y2={16} />
                  <line x1={1385} y1={24} x2={1408} y2={-22} />
                </g>

                {/* Sombra dura cómic desplazada */}
                <text
                  x="784"
                  y="336"
                  textAnchor="middle"
                  fontFamily={BANGERS_FONT}
                  fontSize="310"
                  letterSpacing="14"
                  fill="#000000"
                >
                  CAMVER 27
                </text>

                {/* Contorno tinta negra + relleno alto contraste (CAMVER blanco / 27 amarillo) */}
                <text
                  x="770"
                  y="320"
                  textAnchor="middle"
                  fontFamily={BANGERS_FONT}
                  fontSize="310"
                  letterSpacing="14"
                  stroke="#000000"
                  strokeWidth="26"
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                >
                  <tspan fill="#FFFFFF">CAMVER </tspan>
                  <tspan fill={COLORS.heroYellow}>27</tspan>
                </text>
              </svg>
            ) : (
              <svg
                width={980}
                height={620}
                viewBox="0 0 980 620"
                style={{ overflow: 'visible' }}
              >
                {/* Rayos cómic de sorpresa en esquinas superiores */}
                <g stroke={COLORS.heroYellow} strokeWidth={10} strokeLinecap="round">
                  <line x1={105} y1={85} x2={48} y2={36} />
                  <line x1={165} y1={42} x2={142} y2={-14} />
                  <line x1={875} y1={85} x2={932} y2={36} />
                  <line x1={815} y1={42} x2={838} y2={-14} />
                </g>

                {/* Línea 1: CAMVER (sombra + trazo cómic) */}
                <text
                  x="502"
                  y="258"
                  textAnchor="middle"
                  fontFamily={BANGERS_FONT}
                  fontSize="246"
                  letterSpacing="12"
                  fill="#000000"
                >
                  CAMVER
                </text>
                <text
                  x="490"
                  y="244"
                  textAnchor="middle"
                  fontFamily={BANGERS_FONT}
                  fontSize="246"
                  letterSpacing="12"
                  fill="#FFFFFF"
                  stroke="#000000"
                  strokeWidth="24"
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                >
                  CAMVER
                </text>

                {/* Línea 2: 27 (amarillo heroYellow saliendo detrás del techo del bus) */}
                <text
                  x="504"
                  y="526"
                  textAnchor="middle"
                  fontFamily={BANGERS_FONT}
                  fontSize="296"
                  letterSpacing="10"
                  fill="#000000"
                >
                  27
                </text>
                <text
                  x="490"
                  y="510"
                  textAnchor="middle"
                  fontFamily={BANGERS_FONT}
                  fontSize="296"
                  letterSpacing="10"
                  fill={COLORS.heroYellow}
                  stroke="#000000"
                  strokeWidth="26"
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                >
                  27
                </text>
              </svg>
            )}
          </div>

          {/* Frente recto del bus en primer plano (zIndex: 12, recorta el texto saliendo desde atrás) */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: frontBottom,
              width: frontW,
              height: frontH,
              zIndex: 12,
              transform: `translate3d(-50%, ${busYOffset}px, 0) scale(${busScale * busDriftScale})`,
              transformOrigin: 'center bottom',
              pointerEvents: 'none',
            }}
          >
            {/* Sombra de contacto realista bajo los neumáticos */}
            <div
              style={{
                position: 'absolute',
                left: '10%',
                right: '10%',
                bottom: 4,
                height: 44,
                borderRadius: '50%',
                background:
                  'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.92) 18%, rgba(255, 214, 0, 0.16) 62%, transparent 100%)',
                filter: 'blur(12px)',
              }}
            />
            <SmartAsset
              src={ASSETS.busFront.src}
              fallbackType="bus-front"
              flipX={ASSETS.busFront.flipX}
              scale={ASSETS.busFront.scale}
              offsetX={ASSETS.busFront.offsetX}
              offsetY={ASSETS.busFront.offsetY}
              width="100%"
              height="100%"
              style={{
                position: 'relative',
                zIndex: 2,
                filter: 'drop-shadow(0 18px 34px rgba(0, 0, 0, 0.72))',
              }}
            />
          </div>

          {/* Grilla previa saliendo en obturador mecánico (0..24f) para empalme limpio desde Escena 2 */}
          {frame < SHUTTER_END ? (
            <AbsoluteFill style={{ zIndex: 25, pointerEvents: 'none' }}>
              <ReactiveGrid
                revealMode="static"
                shutterProgress={shutterProgress}
                transparentBg
                getTileFlipStart={() => -100}
                flipDuration={1}
                centerTileContent={
                  <div
                    style={{
                      width: logoSize,
                      height: logoSize,
                      borderRadius: '50%',
                      overflow: 'hidden',
                    }}
                  >
                    <SmartAsset
                      src={ASSETS.logoScout.src}
                      fallbackType="logo-scout"
                      width="100%"
                      height="100%"
                    />
                  </div>
                }
              />
            </AbsoluteFill>
          ) : null}
        </AbsoluteFill>
      ) : activeCut ? (
        /* --- FASE 3B: Cambios rápidos de imagen mostrando los distintos ángulos del bus --- */
        <AbsoluteFill style={{ backgroundColor: activeCut.bg, overflow: 'hidden' }}>
          {/* Acentos gráficos estilo cómic / Swiss por plano */}
          {activeCut.accentStyle === 'diagonal-black' ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  width: width * 1.4,
                  height: isLandscape ? 320 : 460,
                  left: -width * 0.2,
                  top: '50%',
                  backgroundColor: '#0B0B0B',
                  transform: 'translateY(-50%) rotate(-9deg)',
                }}
              />
              <ComicBurstBackground
                width={width}
                height={height}
                intensity={0.55}
                rotateDeg={cutLocalFrame * 0.7}
                darkBg={false}
              />
            </>
          ) : null}

          {activeCut.accentStyle === 'speed-lines' ? (
            <>
              {[0.24, 0.36, 0.66, 0.78].map((ratio, idx) => {
                const barW = isLandscape ? 540 : 380;
                const span = width + barW + 180;
                const x =
                  width + 90 - (((cutLocalFrame * (56 + idx * 14) + idx * 290) % span) + span) % span;
                return (
                  <div
                    key={`cut-spd-${idx}`}
                    style={{
                      position: 'absolute',
                      left: x,
                      top: height * ratio,
                      width: barW,
                      height: idx % 2 === 0 ? 10 : 6,
                      backgroundColor: idx % 2 === 0 ? COLORS.heroYellow : '#FFFFFF',
                      opacity: idx % 2 === 0 ? 0.85 : 0.42,
                    }}
                  />
                );
              })}
            </>
          ) : null}

          {activeCut.accentStyle === 'halftone-yellow' ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  width: isLandscape ? 620 : 540,
                  height: isLandscape ? 620 : 720,
                  left: '50%',
                  top: '50%',
                  backgroundColor: COLORS.heroYellow,
                  border: '8px solid #0B0B0B',
                  boxShadow: '18px 18px 0 #0B0B0B',
                  transform: `translate(-50%, -50%) rotate(${-5 + cutLocalFrame * 0.12}deg)`,
                }}
              />
              <ComicBurstBackground
                width={width}
                height={height}
                intensity={0.65}
                rotateDeg={-cutLocalFrame * 0.5}
                darkBg={false}
              />
            </>
          ) : null}

          {activeCut.accentStyle === 'swiss-pillars' ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: '50%',
                  width: isLandscape ? 460 : 520,
                  transform: 'translateX(-50%)',
                  backgroundColor: '#0B0B0B',
                  borderLeft: '8px solid #FFFFFF',
                  borderRight: '8px solid #FFFFFF',
                }}
              />
            </>
          ) : null}

          {activeCut.accentStyle === 'hero-burst' ? (
            <ComicBurstBackground
              width={width}
              height={height}
              intensity={1}
              rotateDeg={cutLocalFrame * 1.1}
              darkBg
            />
          ) : null}

          {/* Bus protagonista del corte actual */}
          {(() => {
            const cutDur = Math.max(1, activeCut.end - activeCut.start);
            const size = isLandscape ? activeCut.landscapeSize : activeCut.portraitSize;
            const cutScale = interpolate(
              cutLocalFrame,
              [0, cutDur],
              [activeCut.scaleFrom, activeCut.scaleTo],
              {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.bezier(0.22, 1, 0.36, 1),
              },
            );
            const cutPanX =
              activeCut.panXFrom !== undefined && activeCut.panXTo !== undefined
                ? interpolate(
                    cutLocalFrame,
                    [0, cutDur],
                    [activeCut.panXFrom, activeCut.panXTo],
                    {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                      easing: Easing.bezier(0.22, 1, 0.36, 1),
                    },
                  )
                : 0;

            return (
              <AbsoluteFill
                style={{
                  justifyContent: 'center',
                  alignItems: 'center',
                  pointerEvents: 'none',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: size.w,
                    height: size.h,
                    transform: `translate3d(${cutPanX}px, 0, 0) scale(${cutScale})`,
                    transformOrigin: 'center center',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: '8%',
                      right: '8%',
                      bottom: -6,
                      height: 44,
                      borderRadius: '50%',
                      background:
                        'radial-gradient(ellipse at center, rgba(0,0,0,0.68) 20%, transparent 80%)',
                      filter: 'blur(12px)',
                    }}
                  />
                  <SmartAsset
                    src={activeCut.asset.src}
                    fallbackType={activeCut.fallbackType}
                    flipX={activeCut.asset.flipX}
                    scale={activeCut.asset.scale}
                    offsetX={activeCut.asset.offsetX}
                    offsetY={activeCut.asset.offsetY}
                    width="100%"
                    height="100%"
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      filter: 'drop-shadow(0 16px 28px rgba(0, 0, 0, 0.48))',
                    }}
                  />
                </div>
              </AbsoluteFill>
            );
          })()}

          {/* Flash blanco/amarillo de 2 frames en cada corte para ritmo editorial */}
          {cutLocalFrame < 2 ? (
            <AbsoluteFill
              style={{
                backgroundColor: COLORS.heroYellow,
                opacity: cutLocalFrame === 0 ? 0.32 : 0.14,
                pointerEvents: 'none',
              }}
            />
          ) : null}
        </AbsoluteFill>
      ) : null}

      {/* Cortina gráfica final (218..240f) para pasar al siguiente plano */}
      {exitProgress > 0 ? (
        <AbsoluteFill style={{ zIndex: 40, pointerEvents: 'none', overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: COLORS.heroYellow,
              transform: `translate3d(${interpolate(exitProgress, [0, 0.78], [width, 0], { extrapolateRight: 'clamp' })}px, 0, 0)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: COLORS.black,
              transform: `translate3d(${interpolate(exitProgress, [0.18, 1], [width, 0], { extrapolateLeft: 'clamp' })}px, 0, 0)`,
            }}
          />
        </AbsoluteFill>
      ) : null}
    </CameraRig>
  );
};
