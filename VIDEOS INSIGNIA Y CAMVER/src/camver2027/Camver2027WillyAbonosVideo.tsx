import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  CAMVER_ASSETS,
  ensureCamver2027FontsLoaded,
} from './camver2027Fonts';
import {
  WILLY_ABONOS_ACCENT,
  WILLY_ABONOS_VISEMES,
  WILLY_ABONOS_VOICE_FRAMES,
} from './camver2027Phonemes';
import { CAMVER_RIG_LAYOUT } from './camver2027RigLayout';
import {
  CAMVER_ABONOS_FPS,
  CAMVER_ABONOS_TIMING,
  CAMVER_ABONOS_TOTAL_FRAMES,
} from './camver2027Timing';
import {
  FullDetailsCard,
  InstallmentsClickCards,
  InstitutionalClosingScene,
  TopHeaderBadge,
} from './WillyAbonosCards';

export { CAMVER_ABONOS_FPS, CAMVER_ABONOS_TOTAL_FRAMES };

export interface Camver2027WillyAbonosProps {
  readonly enableMusic?: boolean;
}

type MouthShape = 'closed' | 'small' | 'round' | 'mid' | 'wide' | 'smile';
const VISEME_TO_MOUTH: readonly MouthShape[] = ['closed', 'small', 'round', 'mid', 'wide'];

const MOUTH_SRC: Record<Exclude<MouthShape, 'closed'>, string> = {
  small: CAMVER_ASSETS.MOUTH_SMALL,
  round: CAMVER_ASSETS.MOUTH_ROUND,
  mid: CAMVER_ASSETS.MOUTH_MID,
  wide: CAMVER_ASSETS.MOUTH_WIDE,
  smile: CAMVER_ASSETS.MOUTH_SMILE,
};

/**
 * Posición exacta cuantizada "on twos" (15 fps) del mosquito artesanal,
 * compartida entre el sprite del mosquito y el seguimiento ocular de Willy.
 */
const getMosquitoPosition = (
  frame: number
): { readonly active: boolean; readonly t: number; readonly mx: number; readonly my: number; readonly stepFrame: number } => {
  const T = CAMVER_ABONOS_TIMING;
  const local = frame - T.MOSQUITO_START_FRAME;
  if (local < 0 || local > T.MOSQUITO_DURATION_FRAMES) {
    return { active: false, t: local < 0 ? 0 : 1, mx: 540, my: 1258, stepFrame: 0 };
  }
  const stepFrame = Math.floor(local / 2) * 2;
  const t = Math.min(1, Math.max(0, stepFrame / T.MOSQUITO_DURATION_FRAMES));

  const xBase = interpolate(
    t,
    [0, 0.14, 0.34, 0.56, 0.78, 1.0],
    [540, 505, 395, 695, 845, 1185],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const yBase = interpolate(
    t,
    [0, 0.14, 0.34, 0.56, 0.78, 1.0],
    [1258, 1135, 965, 765, 520, 260],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const flutterX = Math.sin(stepFrame * 0.95) * 14 * Math.sin(t * Math.PI);
  const flutterY = Math.cos(stepFrame * 1.25) * 18 * Math.sin(t * Math.PI);

  return {
    active: true,
    t,
    mx: xBase + flutterX,
    my: yBase + flutterY,
    stepFrame,
  };
};

/**
 * Luces cálidas de guirnalda titilando sobre las bombillitas reales de la pieza diorama de Willy.
 */
const DioramaFairyLights: React.FC<{ readonly frame: number; readonly opacity: number }> = ({
  frame,
  opacity,
}) => {
  if (opacity <= 0.01) return null;
  const bulbs = [
    { x: 12.6, y: 8.6, color: '#FDE047', phase: 0.0 },
    { x: 18.2, y: 13.0, color: '#FBBF24', phase: 1.1 },
    { x: 27.1, y: 15.1, color: '#38BDF8', phase: 2.3 },
    { x: 35.8, y: 14.0, color: '#FB7185', phase: 3.4 },
    { x: 43.7, y: 9.7, color: '#FDE047', phase: 4.5 },
    { x: 60.0, y: 7.4, color: '#FEF08A', phase: 0.7 },
    { x: 67.2, y: 12.5, color: '#FB923C', phase: 1.9 },
    { x: 75.5, y: 15.6, color: '#38BDF8', phase: 3.1 },
    { x: 89.2, y: 15.4, color: '#FDE047', phase: 4.2 },
    { x: 96.4, y: 12.0, color: '#FB7185', phase: 5.3 },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity, zIndex: 8 }}>
      {bulbs.map((b, i) => {
        const glow = 0.24 + 0.32 * (0.5 + 0.5 * Math.sin(frame * 0.13 + b.phase));
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: 58,
              height: 58,
              marginLeft: -29,
              marginTop: -29,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${b.color} 0%, rgba(255,248,235,0) 70%)`,
              opacity: glow,
              mixBlendMode: 'screen',
            }}
          />
        );
      })}
    </div>
  );
};

/**
 * Escena 1: Willy revisando la billetera vacía con movimiento real de brazos/billetera
 * y seguimiento ocular exacto al mosquito (conservando 100% el color original de sus ojos)
 * ANTES del cambio de escena al Crash Zoom.
 */
const WillyScene1Puppet: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const T = CAMVER_ABONOS_TIMING;
  const fStep = Math.floor(Math.max(0, frame) / 2) * 2;
  const mosqEnd = T.MOSQUITO_START_FRAME + T.MOSQUITO_DURATION_FRAMES; // 138f
  const mosq = getMosquitoPosition(frame);

  // 1. Cálculo de mirada (gazeX, gazeY) en píxeles de desplazamiento dentro de los lentes:
  //    - 0..51f: mira hacia ABAJO dentro de la billetera vacía (escaneando izquierda-derecha)
  //    - 52..57f: fija la mirada abajo al centro cuando asoma el mosquito
  //    - 58..138f: sigue con precisión la posición real (mx, my) del mosquito (abajo -> izq -> der -> arriba der)
  //    - 138..149f: sostiene mirada arriba-derecha viendo salir al mosquito (con parpadeo cómico)
  //    - 150..155f: vuelve hacia el centro justo antes del Crash Zoom (156f)
  let gazeX = 0;
  let gazeY = 12;

  if (fStep < T.MOSQUITO_START_FRAME - 2) {
    // Buscando monedas dentro de la billetera vacía
    gazeX = Math.sin(fStep * 0.17) * 5.0;
    gazeY = 12.0 + Math.cos(fStep * 0.14) * 1.4;
  } else if (fStep < T.MOSQUITO_START_FRAME + 4) {
    // Sorpresa al ver asomar el mosquito desde la billetera
    gazeX = 0;
    gazeY = 13.0;
  } else if (fStep <= mosqEnd) {
    // Seguimiento activo 1:1 del vuelo real del mosquito (antes del cambio de escena)
    const dx = mosq.mx - 534;
    const dy = mosq.my - 731;
    gazeX = interpolate(dx, [-160, 0, 320], [-16.5, 0, 17.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    gazeY = interpolate(dy, [-420, 0, 520], [-13.5, 0, 13.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (fStep < T.SCENE2_START_FRAME - 6) {
    // Sostiene mirada arriba-derecha tras ver escapar al mosquito (antes del corte a Escena 2)
    gazeX = 16.5;
    gazeY = -12.5;
  } else {
    // Vuelve rápido al centro justo antes del impacto del Crash Zoom
    const backT = interpolate(fStep, [T.SCENE2_START_FRAME - 6, T.SCENE2_START_FRAME], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    gazeX = 16.5 * (1 - backT);
    gazeY = -12.5 * (1 - backT);
  }

  // 2. Parpadeo natural stop-motion (uno mirando la billetera en f=26, otro cómico al ver irse el mosquito en f=142)
  let blinkOpacity = 0;
  for (const beat of [26, 142]) {
    const dt = frame - beat;
    if (dt >= 0 && dt < 5) {
      blinkOpacity = dt < 1 ? 0.55 : dt < 3 ? 1.0 : dt < 4 ? 0.55 : 0;
      break;
    }
  }

  // 3. Cejas preocupadas mientras busca dinero (0..54f), luego pasa suavemente a mirada curiosa siguiendo al mosquito
  const sadBrowsOpacity = interpolate(fStep, [0, 50, 62], [1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 4. Movimiento stop-motion de brazos, manos y billetera vacía:
  //    - 0..51f: sacude y ladea la billetera vacía con frustración cómica
  //    - 54..66f: pequeño sobresalto hacia abajo cuando sale volando el mosquito
  //    - 66..155f: respiración y leve acompañamiento con manos mientras sigue al mosquito
  let walletRot = 0;
  let walletTx = 0;
  let walletTy = 0;

  if (fStep < T.MOSQUITO_START_FRAME) {
    const shakePhase = fStep * 0.24;
    const envelope = interpolate(fStep, [4, 12, 44, 52], [0, 1, 1, 0.2], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    walletRot = Math.sin(shakePhase) * 2.4 * envelope;
    walletTx = Math.sin(shakePhase) * 4.2 * envelope;
    walletTy = Math.abs(Math.sin(shakePhase)) * -4.5 * envelope;
  } else if (fStep < T.MOSQUITO_START_FRAME + 14) {
    const dt = fStep - T.MOSQUITO_START_FRAME;
    walletTy = interpolate(dt, [0, 4, 12], [0, 6.5, 1.5], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    walletRot = interpolate(dt, [0, 4, 12], [0, -1.9, 0.5], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else {
    // Leve acompañamiento orgánico hacia el lado donde mira al mosquito
    walletRot = gazeX * 0.06 + Math.sin(fStep * 0.12) * 0.65;
    walletTx = gazeX * 0.16;
    walletTy = 1.5 + Math.sin(fStep * 0.14) * 2.2;
  }

  // Ligero acompañamiento de inclinación corporal al seguir al mosquito
  const subtleFollowRot = interpolate(gazeX, [-17, 17], [-0.95, 1.05], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const L = CAMVER_RIG_LAYOUT;
  const eyePairs = [
    {
      spec: L.S1_EYE_LEFT,
      iris: CAMVER_ASSETS.S1_IRIS_LEFT,
      pupil: CAMVER_ASSETS.S1_PUPIL_LEFT,
      irisRadius: 36,
    },
    {
      spec: L.S1_EYE_RIGHT,
      iris: CAMVER_ASSETS.S1_IRIS_RIGHT,
      pupil: CAMVER_ASSETS.S1_PUPIL_RIGHT,
      irisRadius: 36.5,
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `rotate(${subtleFollowRot}deg) scale(1.036)`,
        transformOrigin: '50% 56%',
      }}
    >
      {/* Base limpia de Escena 1 */}
      <Img
        src={staticFile(CAMVER_ASSETS.S1_BASE_CLEAN)}
        style={{ position: 'absolute', inset: 0, width: 1080, height: 1920 }}
      />

      {/* Cuencas de fieltro limpias dentro de los lentes */}
      <Img
        src={staticFile(CAMVER_ASSETS.S1_SOCKETS_CLEAN)}
        style={{
          position: 'absolute',
          left: L.S1_EYES_PATCH.left,
          top: L.S1_EYES_PATCH.top,
          width: L.S1_EYES_PATCH.width,
          height: L.S1_EYES_PATCH.height,
        }}
      />

      {/* Ojos originales exactos de Willy (100% mismo color café oscuro brillante + pupila negra) */}
      {eyePairs.map((eye, idx) => {
        const half = eye.spec.size / 2;
        const beadX = eye.spec.cx + gazeX * 0.72;
        const beadY = eye.spec.cy + gazeY * 0.72;
        const pupilOffX = gazeX * 0.34;
        const pupilOffY = gazeY * 0.34;
        const clipD = eye.irisRadius * 2;
        const clipOffset = half - eye.irisRadius;

        return (
          <React.Fragment key={idx}>
            {/* Iris café oscuro brillante + sombra de contacto */}
            <Img
              src={staticFile(eye.iris)}
              style={{
                position: 'absolute',
                left: beadX - half,
                top: beadY - half,
                width: eye.spec.size,
                height: eye.spec.size,
              }}
            />
            {/* Pupila negra brillante + reflejo de estudio recortados estrictamente dentro del iris */}
            <div
              style={{
                position: 'absolute',
                left: beadX - eye.irisRadius,
                top: beadY - eye.irisRadius,
                width: clipD,
                height: clipD,
                borderRadius: '50%',
                overflow: 'hidden',
              }}
            >
              <Img
                src={staticFile(eye.pupil)}
                style={{
                  position: 'absolute',
                  left: -clipOffset + pupilOffX,
                  top: -clipOffset + pupilOffY,
                  width: eye.spec.size,
                  height: eye.spec.size,
                }}
              />
            </div>
          </React.Fragment>
        );
      })}

      {/* Parpadeo limpio dentro de los lentes */}
      {blinkOpacity > 0.01 && (
        <Img
          src={staticFile(CAMVER_ASSETS.S1_BLINK)}
          style={{
            position: 'absolute',
            left: L.S1_EYES_PATCH.left,
            top: L.S1_EYES_PATCH.top,
            width: L.S1_EYES_PATCH.width,
            height: L.S1_EYES_PATCH.height,
            opacity: blinkOpacity,
          }}
        />
      )}

      {/* Marco negro real de los lentes siempre por ENCIMA de los ojos */}
      <Img
        src={staticFile(CAMVER_ASSETS.S1_GLASSES_FRAME)}
        style={{
          position: 'absolute',
          left: L.S1_EYES_PATCH.left,
          top: L.S1_EYES_PATCH.top,
          width: L.S1_EYES_PATCH.width,
          height: L.S1_EYES_PATCH.height,
        }}
      />

      {/* Cejas preocupadas mientras revisa la billetera vacía */}
      {sadBrowsOpacity > 0.01 && (
        <Img
          src={staticFile(CAMVER_ASSETS.S1_BROWS_SAD)}
          style={{
            position: 'absolute',
            left: L.S1_BROWS_SAD.left,
            top: L.S1_BROWS_SAD.top,
            width: L.S1_BROWS_SAD.width,
            height: L.S1_BROWS_SAD.height,
            opacity: sadBrowsOpacity,
          }}
        />
      )}

      {/* Capa articulada de antebrazos, manos y billetera vacía */}
      <Img
        src={staticFile(CAMVER_ASSETS.S1_WALLET_ARMS)}
        style={{
          position: 'absolute',
          left: L.S1_WALLET_ARMS.left,
          top: L.S1_WALLET_ARMS.top,
          width: L.S1_WALLET_ARMS.width,
          height: L.S1_WALLET_ARMS.height,
          transformOrigin: '50% 24%',
          transform: `translate(${walletTx}px, ${walletTy}px) rotate(${walletRot}deg)`,
        }}
      />
    </div>
  );
};

/**
 * Trayectoria orgánica en stop-motion "on twos" (15 fps) del mosquito artesanal
 * saliendo literalmente desde el interior oscuro de la billetera vacía de Willy.
 */
const AnimatedStopMotionMosquito: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const T = CAMVER_ABONOS_TIMING;
  const local = frame - T.MOSQUITO_START_FRAME;
  const mosq = getMosquitoPosition(frame);
  if (!mosq.active) return null;

  const { t, mx, my, stepFrame } = mosq;

  const scale = interpolate(t, [0, 0.12, 0.55, 1.0], [0.1, 0.24, 0.27, 0.22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = interpolate(t, [0, 0.06, 0.92, 1.0], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const facingRight = t >= 0.34;
  const rotDeg = facingRight
    ? -14 + Math.sin(stepFrame * 0.8) * 11
    : 12 + Math.sin(stepFrame * 0.8) * 11;

  const wingDown = Math.floor(local / 2) % 2 === 1;

  const trailOpacity = interpolate(t, [0.06, 0.18, 0.85, 1.0], [0, 0.65, 0.45, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const trailPoints: string[] = [];
  const trailSteps = 22;
  for (let i = 0; i <= trailSteps; i++) {
    const ti = (i / trailSteps) * t;
    const px = interpolate(
      ti,
      [0, 0.14, 0.34, 0.56, 0.78, 1.0],
      [540, 505, 395, 695, 845, 1185],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );
    const py = interpolate(
      ti,
      [0, 0.14, 0.34, 0.56, 0.78, 1.0],
      [1258, 1135, 965, 765, 520, 260],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );
    const fStepI = ti * T.MOSQUITO_DURATION_FRAMES;
    const fx = Math.sin(fStepI * 0.95) * 14 * Math.sin(ti * Math.PI);
    const fy = Math.cos(fStepI * 1.25) * 18 * Math.sin(ti * Math.PI);
    trailPoints.push(`${(px + fx).toFixed(1)},${(py + fy).toFixed(1)}`);
  }

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}>
      <svg
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: trailOpacity }}
      >
        <polyline
          points={trailPoints.join(' ')}
          fill="none"
          stroke="#FBF5E8"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="10 18"
          style={{ filter: 'drop-shadow(0 2px 4px rgba(24,10,6,0.45))' }}
        />
      </svg>

      <div
        style={{
          position: 'absolute',
          left: mx,
          top: my,
          width: 710,
          height: 711,
          marginLeft: -355,
          marginTop: -355,
          opacity,
          transform: `scale(${facingRight ? -scale : scale}, ${scale}) rotate(${rotDeg}deg)`,
          filter: 'drop-shadow(0 14px 18px rgba(20, 10, 5, 0.42))',
        }}
      >
        <Img
          src={staticFile(wingDown ? CAMVER_ASSETS.MOSQUITO_DOWN : CAMVER_ASSETS.MOSQUITO_UP)}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>
    </div>
  );
};

/**
 * Helper suave de pulso gaussiano para coreografiar gestos en los hitos exactos del guion.
 */
const beatBump = (f: number, center: number, sigma: number): number => {
  const d = (f - center) / sigma;
  return Math.exp(-0.5 * d * d);
};

/**
 * Escena 3: Willy pixel-locked hablando feliz con lip-sync fonémico exacto "on twos" (15 fps),
 * parpadeos naturales, cejas expresivas y BRAZOS + MANOS ARTICULADOS en 2 niveles
 * (hombro -> brazo -> muñeca -> mano) sincronizados a la energía vocal y los hitos de las tarjetas.
 */
const WillyTalkingPuppet: React.FC<{ readonly localFrame: number }> = ({ localFrame }) => {
  const T = CAMVER_ABONOS_TIMING;
  const L = CAMVER_RIG_LAYOUT;

  // 1. Boca 100% sólida por cuadro
  let mouth: MouthShape = 'closed';
  if (localFrame >= WILLY_ABONOS_VOICE_FRAMES) {
    mouth = 'smile';
  } else if (localFrame >= 0) {
    const idx = Math.min(WILLY_ABONOS_VISEMES.length - 1, Math.floor(localFrame));
    const vis = WILLY_ABONOS_VISEMES[idx] ?? 0;
    mouth = VISEME_TO_MOUTH[vis] ?? 'closed';
  }

  // 2. Parpadeo limpio stop-motion dentro de los lentes
  const blinkBeats = [42, 122, 208, 298, 386, 456];
  let blinkOpacity = 0;
  for (const beat of blinkBeats) {
    const dt = localFrame - beat;
    if (dt >= 0 && dt < 6) {
      blinkOpacity = dt < 1 ? 0.55 : dt < 4 ? 1.0 : dt < 5 ? 0.55 : 0;
      break;
    }
  }

  // 3. Cejas y energía vocal suavizada ("on twos" 15 fps)
  const fStep = Math.floor(Math.max(0, localFrame) / 2) * 2;
  const getAcc = (i: number): number =>
    i >= 0 && i < WILLY_ABONOS_ACCENT.length ? WILLY_ABONOS_ACCENT[i] ?? 0 : 0.45;
  const accentVal = getAcc(fStep);
  const accentSmooth = (getAcc(fStep - 4) + getAcc(fStep - 2) + accentVal + getAcc(fStep + 2)) / 4;

  const browOpacity = interpolate(accentVal, [0.22, 0.85], [0, 0.92], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 4. Coreografía expresiva de BRAZOS Y MANOS (stop-motion 15 fps):
  //    - Saludo inicial (0..46f): mano derecha (izq pantalla) levanta y saluda con ritmo alegre
  //    - Conversación guiada por acento vocal: gestos asimétricos naturales en ambos brazos y muñecas
  //    - Hito CLIC 1 (92f): énfasis claro del brazo derecho (izq pantalla)
  //    - Hito CLIC 2 (181f): énfasis claro del brazo izquierdo (der pantalla) + contrapeso alegre
  //    - Hito DETALLES (290..355f): ambos brazos señalan/presentan hacia la tarjeta inferior
  //    - Hito TESORERO CTA (375f): impulso entusiasta con ambas manos
  //    - Despedida final (428..470f): saludo final cálido antes del cierre institucional
  const greetWeight = interpolate(fStep, [0, 8, 34, 50], [0.85, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const farewellWeight = interpolate(fStep, [424, 438, 468], [0, 1, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const presentDetailsWeight = interpolate(fStep, [282, 294, 345, 366], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const c1Bump = beatBump(fStep, T.CLICK1_OFFSET_FRAMES + 4, 11);
  const c2Bump = beatBump(fStep, T.CLICK2_OFFSET_FRAMES + 4, 11);
  const ctaBump = beatBump(fStep, T.CTA_PULSE_OFFSET_FRAMES + 6, 14);

  const talkWeight = Math.max(0, 1 - greetWeight * 0.85 - farewellWeight * 0.9);
  const speechDrive = 0.48 + accentSmooth * 0.85;

  // Brazo derecho de Willy (lado IZQUIERDO de pantalla): positivo = sube/abre, negativo = baja/señala
  const talkArmVL =
    (Math.sin(fStep * 0.14) * 8.5 + Math.sin(fStep * 0.29) * 3.8) * speechDrive * talkWeight;
  const talkHandVL =
    (Math.sin(fStep * 0.28 + 0.6) * 14.5 + Math.cos(fStep * 0.17) * 5.0) * speechDrive * talkWeight;

  const waveArmVL = (11.5 + Math.sin(fStep * 0.34) * 3.5) * Math.max(greetWeight, farewellWeight);
  const waveHandVL = Math.sin(fStep * 0.68) * 21.0 * Math.max(greetWeight, farewellWeight);

  const armVLeftDeg = Math.max(
    -11.5,
    Math.min(
      10.5,
      talkArmVL +
        waveArmVL * 0.78 +
        c1Bump * 9.5 +
        ctaBump * 8.5 -
        presentDetailsWeight * 10.5
    )
  );
  const handVLeftDeg = Math.max(
    -24,
    Math.min(
      24,
      talkHandVL +
        waveHandVL * 1.1 +
        c1Bump * 15.0 +
        ctaBump * 13.0 -
        presentDetailsWeight * 14.0
    )
  );

  // Brazo izquierdo de Willy (lado DERECHO de pantalla): negativo = sube/abre, positivo = baja/presenta
  const talkArmVR =
    (Math.sin(fStep * 0.13 + 1.9) * 6.5 + Math.cos(fStep * 0.25) * 2.8) * speechDrive * talkWeight;
  const talkHandVR =
    (Math.sin(fStep * 0.26 + 2.1) * 15.5 + Math.sin(fStep * 0.15) * 5.5) * speechDrive * talkWeight;

  const greetArmVR = (-3.5 + Math.sin(fStep * 0.22) * 2.2) * Math.max(greetWeight, farewellWeight);
  const greetHandVR = (11.0 + Math.sin(fStep * 0.42) * 9.0) * Math.max(greetWeight, farewellWeight);

  const armVRightDeg = Math.max(
    -7.0,
    Math.min(
      11.5,
      talkArmVR +
        greetArmVR -
        c2Bump * 7.0 -
        ctaBump * 6.0 +
        presentDetailsWeight * 10.0
    )
  );
  const handVRightDeg = Math.max(
    -24,
    Math.min(
      24,
      talkHandVR +
        greetHandVR -
        c2Bump * 16.0 -
        ctaBump * 13.0 +
        presentDetailsWeight * 16.0
    )
  );

  // 5. Vida orgánica del torso y cabeza ("on twos") sincronizada a la voz (con overscan 1.036 para cero bordes negros)
  const lifeBobY = Math.sin(fStep * 0.12) * 3.0 - accentSmooth * 2.2;
  const lifeSwayRot = Math.sin(fStep * 0.085) * 0.72 + (c1Bump * -0.75 + c2Bump * 0.75);
  const lifeScale = 1.036 + Math.sin(fStep * 0.08) * 0.0045;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translateY(${lifeBobY}px) rotate(${lifeSwayRot}deg) scale(${lifeScale})`,
        transformOrigin: '50% 56%',
      }}
    >
      {/* Base limpia con torso, cabeza y fondo reconstruido detrás de los brazos */}
      <Img
        src={staticFile(CAMVER_ASSETS.S3_TORSO_CLEAN)}
        style={{ position: 'absolute', inset: 0, width: 1080, height: 1920 }}
      />

      {/* BRAZO DERECHO DE WILLY (lado izquierdo de pantalla): Hombro -> Mano dentro de manga -> Manga encima */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: `${L.S3_ARM_VLEFT.pivotX}px ${L.S3_ARM_VLEFT.pivotY}px`,
          transform: `rotate(${armVLeftDeg}deg)`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${L.S3_HAND_VLEFT.pivotX}px ${L.S3_HAND_VLEFT.pivotY}px`,
            transform: `rotate(${handVLeftDeg}deg)`,
          }}
        >
          <Img
            src={staticFile(CAMVER_ASSETS.S3_HAND_VLEFT)}
            style={{
              position: 'absolute',
              left: L.S3_HAND_VLEFT.left,
              top: L.S3_HAND_VLEFT.top,
              width: L.S3_HAND_VLEFT.width,
              height: L.S3_HAND_VLEFT.height,
            }}
          />
        </div>
        <Img
          src={staticFile(CAMVER_ASSETS.S3_ARM_VLEFT)}
          style={{
            position: 'absolute',
            left: L.S3_ARM_VLEFT.left,
            top: L.S3_ARM_VLEFT.top,
            width: L.S3_ARM_VLEFT.width,
            height: L.S3_ARM_VLEFT.height,
          }}
        />
      </div>

      {/* BRAZO IZQUIERDO DE WILLY (lado derecho de pantalla): Hombro -> Manga detrás -> Mano articulada encima */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: `${L.S3_ARM_VRIGHT.pivotX}px ${L.S3_ARM_VRIGHT.pivotY}px`,
          transform: `rotate(${armVRightDeg}deg)`,
        }}
      >
        <Img
          src={staticFile(CAMVER_ASSETS.S3_ARM_VRIGHT)}
          style={{
            position: 'absolute',
            left: L.S3_ARM_VRIGHT.left,
            top: L.S3_ARM_VRIGHT.top,
            width: L.S3_ARM_VRIGHT.width,
            height: L.S3_ARM_VRIGHT.height,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${L.S3_HAND_VRIGHT.pivotX}px ${L.S3_HAND_VRIGHT.pivotY}px`,
            transform: `rotate(${handVRightDeg}deg)`,
          }}
        >
          <Img
            src={staticFile(CAMVER_ASSETS.S3_HAND_VRIGHT)}
            style={{
              position: 'absolute',
              left: L.S3_HAND_VRIGHT.left,
              top: L.S3_HAND_VRIGHT.top,
              width: L.S3_HAND_VRIGHT.width,
              height: L.S3_HAND_VRIGHT.height,
            }}
          />
        </div>
      </div>

      {/* Boca activa 100% sólida (pixel-locked exacto) */}
      {mouth !== 'closed' && (
        <Img
          src={staticFile(MOUTH_SRC[mouth])}
          style={{
            position: 'absolute',
            left: L.MOUTH.left,
            top: L.MOUTH.top,
            width: L.MOUTH.width,
            height: L.MOUTH.height,
          }}
        />
      )}

      {/* Cejas elevadas expresivas */}
      {browOpacity > 0.02 && (
        <Img
          src={staticFile(CAMVER_ASSETS.BROWS_UP)}
          style={{
            position: 'absolute',
            left: L.BROWS.left,
            top: L.BROWS.top,
            width: L.BROWS.width,
            height: L.BROWS.height,
            opacity: browOpacity,
          }}
        />
      )}

      {/* Parpadeo limpio estrictamente dentro de los lentes */}
      {blinkOpacity > 0.01 && (
        <Img
          src={staticFile(CAMVER_ASSETS.BLINK)}
          style={{
            position: 'absolute',
            left: L.BLINK.left,
            top: L.BLINK.top,
            width: L.BLINK.width,
            height: L.BLINK.height,
            opacity: blinkOpacity,
          }}
        />
      )}
    </div>
  );
};

export const Camver2027WillyAbonosVideo: React.FC<Camver2027WillyAbonosProps> = ({
  enableMusic = true,
}) => {
  ensureCamver2027FontsLoaded();

  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  const T = CAMVER_ABONOS_TIMING;
  const s2Start = T.SCENE2_START_FRAME;
  const crashImpact = T.CRASH_IMPACT_FRAME;
  const s3Start = T.SCENE3_START_FRAME;
  const s4Start = T.SCENE4_START_FRAME;

  const click1Frame = s3Start + T.CLICK1_OFFSET_FRAMES;
  const click2Frame = s3Start + T.CLICK2_OFFSET_FRAMES;
  const detailsFrame = s3Start + T.DETAILS_OFFSET_FRAMES;
  const ctaPulseFrame = s3Start + T.CTA_PULSE_OFFSET_FRAMES;

  // Encuadre inteligente en 1:1 (1080x1080):
  // - Escena 1: muestra cabeza completa + billetera abierta + mosquito saliendo
  // - Escena 2 y 3: sube limpio para dejar rostro, lentes y boca 100% despejados sobre las tarjetas móviles
  const squareOffsetY = isPortrait
    ? 0
    : interpolate(
        frame,
        [s2Start, crashImpact + 4],
        [T.SQUARE_CROP_Y_S1, T.SQUARE_CROP_Y_S3],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }
      );

  let stageScale = 1.0;
  let stageTx = 0;
  let stageTy = 0;
  let originY = '42%';

  if (frame < s2Start) {
    const stepS1 = Math.floor(frame / 2) * 2;
    stageScale = interpolate(stepS1, [0, s2Start], [1.0, 1.035], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    stageTy = Math.sin(stepS1 * 0.1) * 2.2;
    originY = '48%';
  } else if (frame < crashImpact) {
    stageScale = interpolate(frame, [s2Start, crashImpact], [1.035, 1.62], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.exp),
    });
    originY = '40%';
  } else if (frame < s3Start) {
    const dt = frame - crashImpact;
    stageScale = interpolate(dt, [0, 3, 9, 20], [1.26, 0.985, 1.02, 1.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    if (dt < 5) {
      const amp = (5 - dt) * 2.6;
      stageTx = (dt % 2 === 0 ? 1 : -1) * amp;
      stageTy = (dt % 3 === 0 ? -1 : 1) * (amp * 0.65);
    }
    originY = '43%';
  }

  const impactFlash = interpolate(frame, [crashImpact - 1, crashImpact + 1, crashImpact + 5], [0, 0.24, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const lowerScrimOpacity = interpolate(
    frame,
    [click1Frame - 6, click1Frame + 8, s4Start - 8, s4Start],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const musicVolume = (f: number): number => {
    if (!enableMusic) return 0;
    const fadeIn = interpolate(f, [0, 16], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const fadeOut = interpolate(
      f,
      [CAMVER_ABONOS_TOTAL_FRAMES - 24, CAMVER_ABONOS_TOTAL_FRAMES],
      [1, 0],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );
    const duck =
      f < s3Start - 6
        ? 0.22
        : f < s3Start + 8
        ? interpolate(f, [s3Start - 6, s3Start + 8], [0.22, 0.1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : f < s4Start - 10
        ? 0.1
        : interpolate(f, [s4Start - 10, s4Start + 10], [0.1, 0.25], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
    return fadeIn * fadeOut * duck;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#1A0F0A', overflow: 'hidden' }}>
      {/* STAGE MAESTRO 1080x1920 (desplazado inteligentemente en 1:1) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: squareOffsetY,
          width: 1080,
          height: 1920,
          overflow: 'hidden',
          transform: `translate(${stageTx}px, ${stageTy}px) scale(${stageScale})`,
          transformOrigin: `50% ${originY}`,
        }}
      >
        {/* ESCENA 1 + CRASH ZOOM ENTRADA (0..164f): Willy siguiendo al mosquito con la mirada + billetera viva */}
        {frame < crashImpact && (
          <>
            <WillyScene1Puppet frame={frame} />
            <AnimatedStopMotionMosquito frame={frame} />
          </>
        )}

        {/* ESCENA 2 IMPACTO (165..185f): Rostro de impresión cómica al recordar las fechas */}
        {frame >= crashImpact && frame < s3Start && (
          <Img
            src={staticFile(CAMVER_ASSETS.S2_SHOCK)}
            style={{ position: 'absolute', inset: 0, width: 1080, height: 1920 }}
          />
        )}

        {/* ESCENA 3 (186..655f): Willy hablando feliz con lip-sync y brazos/manos articulados */}
        {frame >= s3Start && frame < s4Start + 12 && (
          <WillyTalkingPuppet localFrame={frame - s3Start} />
        )}

        {/* Luces cálidas de guirnalda vivas en el diorama */}
        <DioramaFairyLights frame={frame} opacity={frame < s4Start ? 1 : 0} />
      </div>

      {/* Flash cálido sutil de impacto en el Crash Zoom */}
      {impactFlash > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#FFF7E0',
            opacity: impactFlash,
            pointerEvents: 'none',
            zIndex: 15,
          }}
        />
      )}

      {/* VIÑETA INFERIOR SUTIL DETRÁS DE LAS TARJETAS */}
      {lowerScrimOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: isPortrait ? 780 : 390,
            background:
              'linear-gradient(to top, rgba(24, 11, 7, 0.76) 0%, rgba(24, 11, 7, 0.36) 55%, rgba(24, 11, 7, 0) 100%)',
            opacity: lowerScrimOpacity,
            pointerEvents: 'none',
            zIndex: 16,
          }}
        />
      )}

      {/* ENCABEZADO OFICIAL CAMVER 2027 */}
      <TopHeaderBadge
        frame={frame}
        fps={fps}
        startFrame={s3Start + 6}
        exitFrame={s4Start - 4}
        isPortrait={isPortrait}
      />

      {/* FASE 3A: TARJETAS DE 1ª Y 2ª CUOTA CON DOBLE CLIC */}
      <InstallmentsClickCards
        frame={frame}
        fps={fps}
        click1Frame={click1Frame}
        click2Frame={click2Frame}
        exitFrame={detailsFrame - 4}
        isPortrait={isPortrait}
      />

      {/* FASE 3B: TARJETA PRINCIPAL COMPLETA AFICHE #1 */}
      <FullDetailsCard
        frame={frame}
        fps={fps}
        startFrame={detailsFrame}
        ctaPulseFrame={ctaPulseFrame}
        exitFrame={s4Start - 4}
        isPortrait={isPortrait}
      />

      {/* ESCENA 4: CIERRE INSTITUCIONAL OBLIGATORIO GGSSIH */}
      <Sequence from={s4Start} durationInFrames={T.SCENE4_DURATION_FRAMES}>
        <InstitutionalClosingScene
          localFrame={frame - s4Start}
          fps={fps}
          isPortrait={isPortrait}
        />
      </Sequence>

      {/* AUDIO: ZUMBIDO CÓMICO DEL MOSQUITO SALIENDO DE LA BILLETERA */}
      <Sequence from={T.MOSQUITO_START_FRAME} durationInFrames={T.MOSQUITO_DURATION_FRAMES}>
        <Audio src={staticFile(CAMVER_ASSETS.SFX_MOSQUITO)} volume={0.72} />
      </Sequence>

      {/* AUDIO: CRASH ZOOM WHOOSH + IMPACTO CÓMICO */}
      <Sequence from={s2Start} durationInFrames={24}>
        <Audio src={staticFile(CAMVER_ASSETS.SFX_WHOOSH)} volume={0.85} playbackRate={1.18} />
      </Sequence>
      <Sequence from={crashImpact} durationInFrames={24}>
        <Audio src={staticFile(CAMVER_ASSETS.SFX_WINK)} volume={0.62} playbackRate={1.1} />
      </Sequence>

      {/* AUDIO: VOZ OFICIAL APROBADA DE WILLY */}
      <Sequence from={s3Start} durationInFrames={T.SCENE3_DURATION_FRAMES}>
        <Audio src={staticFile(CAMVER_ASSETS.VOICE)} volume={1.0} />
      </Sequence>

      {/* AUDIO: CLIC 1 (1ª Cuota - 19 Diciembre) */}
      <Sequence from={click1Frame} durationInFrames={30}>
        <Audio src={staticFile(CAMVER_ASSETS.SFX_CLICK)} volume={0.82} />
      </Sequence>

      {/* AUDIO: CLIC 2 (2ª Cuota - 09 Enero) */}
      <Sequence from={click2Frame} durationInFrames={30}>
        <Audio src={staticFile(CAMVER_ASSETS.SFX_CLICK)} volume={0.95} playbackRate={1.08} />
      </Sequence>

      {/* AUDIO: ENTRADA SUAVE DE TARJETA DE DETALLES */}
      <Sequence from={detailsFrame} durationInFrames={30}>
        <Audio src={staticFile(CAMVER_ASSETS.SFX_CLICK)} volume={0.64} playbackRate={0.96} />
      </Sequence>

      {/* AUDIO: TRANSICIÓN SUAVE AL CIERRE INSTITUCIONAL */}
      <Sequence from={s4Start - 4} durationInFrames={30}>
        <Audio src={staticFile(CAMVER_ASSETS.SFX_WHOOSH)} volume={0.52} />
      </Sequence>

      {/* AUDIO: MÚSICA SCOUT ALEGRE Y FAMILIAR CON DUCKING */}
      {enableMusic && (
        <Audio
          src={staticFile(CAMVER_ASSETS.MUSIC)}
          volume={musicVolume}
          loop
        />
      )}
    </AbsoluteFill>
  );
};
