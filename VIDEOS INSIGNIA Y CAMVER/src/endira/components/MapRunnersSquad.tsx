import React from 'react';
import {
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ENDIRA_ASSETS, ENDIRA_COLORS } from '../config/endiraConfig';
import {
  ENDIRA_BEAT_FRAMES,
  MAPA_RUTA_BEATS,
} from '../config/endiraMapData';

export interface ScreenPt {
  x: number;
  y: number;
}

export interface MapRunnersSquadProps {
  /** Posición proyectada en pantalla de inicio de carrera (borde este de Las Violetas) */
  originEntryPt: ScreenPt;
  /** Posición proyectada en pantalla del punto de partida (Las Catalpas 99 / Las Violetas) */
  originStartPt: ScreenPt;
  /** Posición proyectada en pantalla de la punta viva de la ruta (`routeProgress`) */
  routeHeadPt: ScreenPt;
  /** Punto proyectado unos metros por delante sobre la ruta para calcular dirección */
  routeAheadPt: ScreenPt;
  /** Posición proyectada en pantalla del destino final (Mailef / Cahuelmó 1398) */
  destEndPt: ScreenPt;
}

interface RunnerMemberSpec {
  id: 'pelo' | 'intenso' | 'brazos' | 'salto' | 'escoba';
  src: string;
  /** Posición horizontal relativa al centro del pelotón (en unidades de altura base) */
  relX: number;
  /** Desfase vertical sutil de formación para dar sensación grupal 2.5D */
  relY: number;
  scale: number;
  phaseOffset: number;
  staggerF: number;
  roleMode: 'leader' | 'highHop' | 'turboArms' | 'strain' | 'tailBob';
}

const RUNNER_FORMATION: readonly RunnerMemberSpec[] = [
  {
    id: 'pelo',
    src: ENDIRA_ASSETS.charPelo,
    relX: -0.92,
    relY: -0.02,
    scale: 0.88,
    phaseOffset: 0.64,
    staggerF: 6,
    roleMode: 'tailBob',
  },
  {
    id: 'intenso',
    src: ENDIRA_ASSETS.charIntenso,
    relX: -0.5,
    relY: 0.03,
    scale: 0.86,
    phaseOffset: 0.42,
    staggerF: 4,
    roleMode: 'strain',
  },
  {
    id: 'brazos',
    src: ENDIRA_ASSETS.charBrazos,
    relX: -0.1,
    relY: 0.0,
    scale: 0.94,
    phaseOffset: 0.22,
    staggerF: 2,
    roleMode: 'turboArms',
  },
  {
    id: 'salto',
    src: ENDIRA_ASSETS.charSalto,
    relX: 0.34,
    relY: -0.05,
    scale: 0.96,
    phaseOffset: 0.82,
    staggerF: 1,
    roleMode: 'highHop',
  },
  {
    id: 'escoba',
    src: ENDIRA_ASSETS.escobaSolo,
    relX: 0.84,
    relY: 0.02,
    scale: 1.06,
    phaseOffset: 0.0,
    staggerF: 0,
    roleMode: 'leader',
  },
];

interface DustPuffProps {
  x: number;
  y: number;
  radius: number;
  opacity: number;
}

const ComicDustPuff: React.FC<DustPuffProps> = ({ x, y, radius, opacity }) => {
  if (opacity <= 0.02 || radius <= 1.2) {
    return null;
  }
  const strokeW = Math.max(1.6, Math.min(3.2, radius * 0.16));
  const w = radius * 3.6;
  const h = radius * 2.8;

  return (
    <svg
      width={w}
      height={h}
      viewBox="-26 -22 52 44"
      style={{
        position: 'absolute',
        left: x - w * 0.5,
        top: y - h * 0.5,
        opacity,
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <path
        d="M -14 6 C -21 6 -22 -4 -14 -7 C -13 -15 -2 -17 4 -11 C 11 -15 20 -9 18 -1 C 23 3 19 11 11 10 L -11 10 C -15 10 -17 8 -14 6 Z"
        fill="#FFFDF8"
        stroke={ENDIRA_COLORS.inkBlack}
        strokeWidth={strokeW}
        strokeLinejoin="round"
      />
      <path
        d="M -9 2 C -10 -3 -4 -7 2 -4"
        fill="none"
        stroke="#D8D2C5"
        strokeWidth={strokeW * 0.7}
        strokeLinecap="round"
      />
    </svg>
  );
};

/**
 * Pelotón de los 5 personajes base de ENDIRA corriendo juntos sobre el mapa al ritmo
 * exacto de Take On Me (168.66 BPM) con nubes de polvo cómic:
 * 1) Llegan corriendo por Las Violetas y frenan con derrape en Las Catalpas 99
 * 2) Rebotan en el beat mientras la cámara hace Zoom-Out (tamaño 85px en vista panorámica)
 * 3) Corren juntos sobre la punta azul dejando estela de polvo cómic
 * 4) Llegan frenando a Parque Dany Lorca (Parque Mailef) y celebran saltando al compás
 */
export const MapRunnersSquad: React.FC<MapRunnersSquadProps> = ({
  originEntryPt,
  originStartPt,
  routeHeadPt,
  routeAheadPt,
  destEndPt,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isLandscape = width > height;

  const {
    runnerEntryStart,
    runnerEntryBrake,
    runnerEntrySettle,
    zoomOutStart,
    zoomOutEnd,
    routeDrawStart,
    routeDrawEnd,
    zoomInStart,
    zoomInEnd,
  } = MAPA_RUTA_BEATS;

  if (frame < runnerEntryStart - 2) {
    return null;
  }

  // Escala calibrada: ~136px en close-up Origen -> 85px exactos en panorámica 3.0 km -> ~144px en Destino
  const closeOriginH = isLandscape ? 124 : 136;
  const overviewH = isLandscape ? 78 : 85;
  const closeDestH = isLandscape ? 128 : 144;

  const zoomOutT = interpolate(frame, [zoomOutStart, zoomOutEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.32, 0.04, 0.22, 1),
  });
  const zoomInT = interpolate(frame, [zoomInStart, zoomInEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.32, 0.04, 0.2, 1),
  });
  const charH = interpolate(
    zoomInT,
    [0, 1],
    [interpolate(zoomOutT, [0, 1], [closeOriginH, overviewH]), closeDestH],
  );

  // Posición maestra del pelotón en pantalla (en Destino continúa 24f un paso más a la izquierda sobre Mailef para lucir junto al pin rojo)
  const entryT = interpolate(frame, [runnerEntryStart, runnerEntryBrake], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const destSettleOffsetX = isLandscape ? -115 : -98;
  const destSettleOffsetY = isLandscape ? 18 : 20;
  const destSlideT = interpolate(frame, [routeDrawEnd, routeDrawEnd + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const destSpotX = destEndPt.x + destSettleOffsetX * destSlideT;
  const destSpotY = destEndPt.y + destSettleOffsetY * destSlideT;

  let squadX = originStartPt.x;
  let squadY = originStartPt.y;
  if (frame < runnerEntryBrake) {
    squadX = interpolate(entryT, [0, 1], [originEntryPt.x, originStartPt.x]);
    squadY = interpolate(entryT, [0, 1], [originEntryPt.y, originStartPt.y]);
  } else if (frame < routeDrawStart) {
    squadX = originStartPt.x;
    squadY = originStartPt.y;
  } else if (frame <= routeDrawEnd) {
    squadX = routeHeadPt.x;
    squadY = routeHeadPt.y;
  } else {
    squadX = destSpotX;
    squadY = destSpotY;
  }

  // Vector tangente de avance en pantalla
  const rawDx =
    frame < routeDrawStart
      ? originStartPt.x - originEntryPt.x
      : routeAheadPt.x - routeHeadPt.x;
  const rawDy =
    frame < routeDrawStart
      ? originStartPt.y - originEntryPt.y
      : routeAheadPt.y - routeHeadPt.y;
  const vecLen = Math.hypot(rawDx, rawDy) || 1;
  const normDx = rawDx / vecLen;
  const normDy = rawDy / vecLen;

  // Orientación horizontal limpia: mirar hacia la dirección de avance (izquierda por defecto al entrar y llegar a Mailef)
  let flipSign = -1;
  if (frame >= routeDrawStart && frame <= routeDrawEnd) {
    // En Av. Las Rejas Sur (vertical hacia abajo, |normDx| < 0.25) conservan orientación mirando hacia el sur/oeste
    if (normDx > 0.28) {
      flipSign = 1;
    } else if (normDx < -0.22) {
      flipSign = -1;
    } else {
      flipSign = frame < 340 ? 1 : -1;
    }
  }

  const isRunningEntry = frame >= runnerEntryStart && frame < runnerEntryBrake;
  const isBrakingEntry = frame >= runnerEntryBrake && frame < runnerEntrySettle;
  const isWaitingBeat = frame >= runnerEntrySettle && frame < routeDrawStart;
  const isRunningRoute = frame >= routeDrawStart && frame <= routeDrawEnd + 16;
  const isBrakingDest = frame > routeDrawEnd + 16 && frame <= routeDrawEnd + 42;
  const isCelebratingDest = frame > routeDrawEnd + 42;

  const isSprinting = isRunningEntry || isRunningRoute;

  // Anticipación cómic justo antes de despegar en f230
  const launchSquash = interpolate(
    frame,
    [routeDrawStart - 10, routeDrawStart - 3, routeDrawStart + 4],
    [0, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // Squash de frenada al pisar Las Catalpas 99 (f76) y al llegar a Mailef (f448)
  const entryBrakeSpring = spring({
    frame: Math.max(0, frame - runnerEntryBrake),
    fps,
    config: { damping: 8.5, stiffness: 260, mass: 0.72 },
  });
  const entryBrakeWave = isBrakingEntry
    ? interpolate(entryBrakeSpring, [0, 0.45, 1], [1, -0.35, 0], {
        extrapolateRight: 'clamp',
      })
    : 0;

  const destBrakeSpring = spring({
    frame: Math.max(0, frame - routeDrawEnd),
    fps,
    config: { damping: 8.2, stiffness: 250, mass: 0.74 },
  });
  const destBrakeWave = isBrakingDest
    ? interpolate(destBrakeSpring, [0, 0.45, 1], [1, -0.35, 0], {
        extrapolateRight: 'clamp',
      })
    : 0;

  // Opacidad de entrada sin pop brusco
  const squadOpacity = interpolate(
    frame,
    [runnerEntryStart, runnerEntryStart + 8],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // === POLVO CÓMIC DETERMINISTA ===
  const dustClouds: React.ReactNode[] = [];

  // 1) Polvo detrás mientras entran corriendo por Las Violetas (f18..f76)
  if (frame >= 18 && frame < runnerEntrySettle) {
    for (let i = 0; i < 6; i++) {
      const emitF = 18 + i * 9;
      if (frame >= emitF && frame <= emitF + 26) {
        const ageT = (frame - emitF) / 26;
        const emitX = interpolate(emitF, [runnerEntryStart, runnerEntryBrake], [originEntryPt.x, originStartPt.x]);
        const emitY = interpolate(emitF, [runnerEntryStart, runnerEntryBrake], [originEntryPt.y, originStartPt.y]);
        dustClouds.push(
          <ComicDustPuff
            key={`entry-dust-${i}`}
            x={emitX + 26 + ageT * 42}
            y={emitY - 6 - ageT * 18}
            radius={(7 + ageT * 13) * (charH / 100)}
            opacity={(1 - ageT) * 0.9}
          />,
        );
      }
    }
  }

  // 2) Explosión de polvo por derrape al frenar en Las Catalpas 99 (f74..f108)
  if (frame >= runnerEntryBrake - 2 && frame <= runnerEntrySettle + 8) {
    const bt = interpolate(frame, [runnerEntryBrake - 2, runnerEntrySettle + 8], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    for (let i = 0; i < 7; i++) {
      const spreadAngle = -0.35 + (i - 3) * 0.34;
      const dist = bt * (28 + (i % 3) * 18) * (charH / 100);
      dustClouds.push(
        <ComicDustPuff
          key={`brake-dust-${i}`}
          x={originStartPt.x - 24 + Math.cos(spreadAngle) * -dist}
          y={originStartPt.y - 8 - Math.abs(Math.sin(spreadAngle)) * dist * 0.9}
          radius={(10 + bt * 15) * (charH / 115)}
          opacity={(1 - bt) * 0.94}
        />,
      );
    }
  }

  // 3) Estela continua de polvo cómic al ritmo de Take On Me durante los 3.0 km (f230..f464)
  if (frame >= routeDrawStart && frame <= routeDrawEnd + 34) {
    const puffLife = 28;
    const stepF = ENDIRA_BEAT_FRAMES * 0.5; // 1 bocanada cada medio tiempo (10.67f)
    const firstSlot = Math.max(0, Math.floor((frame - routeDrawStart - puffLife) / stepF));
    const lastSlot = Math.floor((Math.min(frame, routeDrawEnd + 14) - routeDrawStart) / stepF);

    for (let sIdx = firstSlot; sIdx <= lastSlot; sIdx++) {
      const emitF = routeDrawStart + sIdx * stepF;
      const age = frame - emitF;
      if (age < 0 || age > puffLife) {
        continue;
      }
      const ageT = age / puffLife;
      // En descenso vertical (Av. Las Rejas), abre las bocanadas ligeramente a los costados para que no queden tapadas por el pelotón
      const sideBias = sIdx % 2 === 0 ? -1 : 1;
      const lateralOffset =
        sideBias * (charH * (0.28 + ageT * 0.34)) + Math.sin(sIdx * 2.37) * (charH * 0.12);
      const backDist = charH * 0.35 + ageT * (charH * 1.95);
      const px = squadX - normDx * backDist + lateralOffset * Math.abs(normDy);
      const py = squadY - normDy * backDist - ageT * (charH * 0.18) + lateralOffset * 0.35 * Math.abs(normDx);
      dustClouds.push(
        <ComicDustPuff
          key={`run-dust-${sIdx}`}
          x={px}
          y={py}
          radius={(6.8 + ageT * 12.2) * (charH / 85)}
          opacity={(1 - ageT) * 0.94}
        />,
      );
    }
  }

  // 4) Aro de polvo cómic al frenar en Parque Dany Lorca / Mailef (f464..f504)
  if (frame >= routeDrawEnd + 16 && frame <= routeDrawEnd + 56) {
    const at = interpolate(frame, [routeDrawEnd + 16, routeDrawEnd + 56], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const dist = at * (52 * (charH / 110));
      dustClouds.push(
        <ComicDustPuff
          key={`dest-dust-${i}`}
          x={destSpotX + Math.cos(ang) * dist}
          y={destSpotY - 6 + Math.sin(ang) * dist * 0.42}
          radius={(10 + at * 11) * (charH / 120)}
          opacity={(1 - at) * 0.94}
        />,
      );
    }
  }

  // Rayitas cinéticas de velocidad cómic detrás del pelotón mientras corren
  const showSpeedStreaks = isSprinting && charH > 40;
  const streakBaseAngle = Math.atan2(-normDy, -normDx) * (180 / Math.PI);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: squadOpacity,
        zIndex: 25,
      }}
    >
      {/* Nubes de polvo cómic detrás / alrededor de los pies */}
      {dustClouds}

      {/* Rayas cinéticas de frenada en Plaza El Cristo (f74..f96) */}
      {isBrakingEntry && frame < runnerEntryBrake + 20 ? (
        <svg
          width={charH * 1.1}
          height={charH * 0.4}
          viewBox="0 0 100 36"
          style={{
            position: 'absolute',
            left: originStartPt.x - charH * 0.95,
            top: originStartPt.y - charH * 0.16,
            opacity: interpolate(frame, [runnerEntryBrake, runnerEntryBrake + 20], [0.95, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <line x1="8" y1="8" x2="76" y2="14" stroke={ENDIRA_COLORS.inkBlack} strokeWidth="4" strokeLinecap="round" />
          <line x1="2" y1="20" x2="88" y2="23" stroke={ENDIRA_COLORS.inkBlack} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="16" y1="31" x2="72" y2="31" stroke={ENDIRA_COLORS.inkBlack} strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : null}

      {/* Rayitas de velocidad detrás del grupo al correr */}
      {showSpeedStreaks ? (
        <div
          style={{
            position: 'absolute',
            left: squadX - normDx * (charH * 0.92),
            top: squadY - normDy * (charH * 0.92) - charH * 0.45,
            width: charH * 0.9,
            height: charH * 0.45,
            marginLeft: -(charH * 0.45),
            marginTop: -(charH * 0.22),
            transform: `rotate(${streakBaseAngle}deg)`,
            opacity: 0.72,
          }}
        >
          <svg width="100%" height="100%" viewBox="0 0 90 45">
            <line
              x1={8 + (frame % 7) * 2}
              y1="10"
              x2={56 + (frame % 5) * 3}
              y2="10"
              stroke={ENDIRA_COLORS.inkBlack}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1={16 - (frame % 6) * 2}
              y1="22"
              x2={74 - (frame % 4) * 2}
              y2="22"
              stroke={ENDIRA_COLORS.heroYellow}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              x1={10 + (frame % 5) * 2}
              y1="34"
              x2={60 + (frame % 6) * 2}
              y2="34"
              stroke={ENDIRA_COLORS.inkBlack}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ) : null}

      {/* Los 5 personajes base corriendo juntos al ritmo exacto de 168.66 BPM */}
      {RUNNER_FORMATION.map((m) => {
        const beatPos = frame / ENDIRA_BEAT_FRAMES;
        const stepFreq = isSprinting ? 2.0 : 1.0;
        const strideAngle = beatPos * Math.PI * stepFreq + m.phaseOffset * Math.PI * 2;
        const hop = Math.abs(Math.sin(strideAngle));

        // Personalidad cómica por personaje sin redibujar el arte original
        let extraHop = 1.0;
        let extraLean = 0;
        let extraWiggle = 0;
        if (m.roleMode === 'leader') {
          extraHop = 1.08;
          extraLean = 0.8;
        } else if (m.roleMode === 'highHop') {
          extraHop = 1.32;
          extraWiggle = Math.sin(strideAngle * 0.5) * 4.5;
        } else if (m.roleMode === 'turboArms') {
          extraHop = 0.96;
          extraWiggle = Math.sin(beatPos * Math.PI * 4) * 5.2;
        } else if (m.roleMode === 'strain') {
          extraHop = 0.86;
          extraLean = 4.2;
          extraWiggle = isSprinting ? Math.sin(frame * 0.85) * 1.4 : 0;
        } else if (m.roleMode === 'tailBob') {
          extraHop = 1.15;
          extraWiggle = Math.sin(strideAngle * 0.5 + 1.1) * 5.0;
        }

        const hopAmp = isSprinting
          ? charH * 0.22 * extraHop
          : isCelebratingDest
            ? charH * 0.19 * extraHop
            : isWaitingBeat
              ? charH * 0.13 * extraHop
              : charH * 0.06;

        // Salto escalonado de celebración al llegar a Parque Mailef
        const celebStagger = isCelebratingDest
          ? spring({
              frame: Math.max(0, frame - (routeDrawEnd + 42 + m.staggerF * 2)),
              fps,
              config: { damping: 7.5, stiffness: 220, mass: 0.72 },
            })
          : 1;

        const jumpY = -hop * hopAmp * celebStagger;
        const stretch = (hop - 0.45) * (isSprinting ? 0.14 : 0.09);

        // Inclinación física hacia el frente + derrape hacia atrás al frenar
        const baseLean = isSprinting
          ? flipSign * (9.5 + extraLean)
          : isBrakingEntry || isBrakingDest
            ? -flipSign * 13 * Math.max(Math.abs(entryBrakeWave), Math.abs(destBrakeWave))
            : 0;

        const brakeSquash = (entryBrakeWave + destBrakeWave) * 0.14;
        const sx =
          flipSign *
          (1 - stretch * 0.65 + launchSquash * 0.16 + brakeSquash);
        const sy =
          1 + stretch - launchSquash * 0.14 - brakeSquash * 0.85;

        // Separación de grupo proporcional al tamaño actual del pelotón
        const px = squadX + m.relX * charH * 0.44 * flipSign;
        const py = squadY + m.relY * charH * 0.18;
        const memberH = charH * m.scale;
        const memberW = memberH * 0.92;

        // Sombra de contacto en suelo que responde al salto
        const shadowW = memberH * 0.52 * (1 - hop * 0.34);
        const shadowH = shadowW * 0.26;

        return (
          <React.Fragment key={m.id}>
            <div
              style={{
                position: 'absolute',
                left: px - shadowW * 0.5,
                top: py - shadowH * 0.35,
                width: shadowW,
                height: shadowH,
                borderRadius: '50%',
                backgroundColor: 'rgba(11, 11, 12, 0.24)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: px - memberW * 0.5,
                top: py - memberH,
                width: memberW,
                height: memberH,
                transform: `translate3d(0, ${jumpY}px, 0) rotate(${baseLean + extraWiggle}deg) scale(${sx}, ${sy})`,
                transformOrigin: '50% 96%',
                willChange: 'transform',
              }}
            >
              <Img
                src={staticFile(m.src)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  filter: 'drop-shadow(0 3px 0 rgba(0, 0, 0, 0.16))',
                }}
              />
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
