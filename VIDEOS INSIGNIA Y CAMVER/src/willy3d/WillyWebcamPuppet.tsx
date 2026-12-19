import React from 'react';
import { Img, interpolate, staticFile } from 'remotion';
import {
  WILLY3D_FAREWELL_START_FRAME,
  WILLY3D_PHONEME_VISEMES,
  WILLY3D_SCENE1_FRAMES,
  WILLY3D_SPEECH_ACCENT,
  WILLY3D_VOICE_START_FRAME,
} from '../config/willy3dTiming';
import { WILLY3D_ASSETS, WILLY3D_RIG_LAYOUT } from './willy3dAssets';

interface WillyWebcamPuppetProps {
  /** Frame local del Acto 1 (0 .. WILLY3D_SCENE1_FRAMES) */
  readonly frame: number;
  readonly isPortrait: boolean;
}

type MouthShape = 'closed' | 'small' | 'round' | 'mid' | 'wide' | 'smile';

const VISEME_TO_MOUTH: readonly MouthShape[] = ['closed', 'small', 'round', 'mid', 'wide'];

/**
 * Selecciona UNA sola boca 100% sólida por cuadro (estilo stop-motion profesional Laika / Aardman).
 * Cero transparencias fantasma, cero desplazamiento de barba, sincronizada palabra por palabra al guion en español.
 */
const pickActiveMouth = (frame: number): MouthShape => {
  // 1. Saludo inicial cálido antes de empezar a hablar
  if (frame < WILLY3D_VOICE_START_FRAME) {
    if (frame >= 6 && frame <= 25) {
      return 'smile';
    }
    return 'closed';
  }

  // 2. Despedida radiante con sonrisa amplia
  if (frame >= WILLY3D_FAREWELL_START_FRAME) {
    const fBye = frame - WILLY3D_FAREWELL_START_FRAME;
    return fBye < 2 ? 'closed' : 'smile';
  }

  // 3. Habla activa: fonemas reales del español cuantizados a cadencia stop-motion "on twos" (15 fps)
  const idx = Math.max(0, Math.min(WILLY3D_PHONEME_VISEMES.length - 1, Math.floor(frame)));
  const vis = WILLY3D_PHONEME_VISEMES[idx] ?? 0;
  return VISEME_TO_MOUTH[vis] ?? 'closed';
};

/**
 * Parpadeo limpio en stop-motion (párpados de fieltro 3D estrictamente dentro de los lentes).
 */
const computeBlinkOpacity = (frame: number): number => {
  const blinkBeats = [22, 92, 166, 240, 292];
  for (const beat of blinkBeats) {
    const dt = frame - beat;
    if (dt >= 0 && dt < 6) {
      if (dt < 1) return 0.55;
      if (dt < 4) return 1.0;
      if (dt < 5) return 0.55;
      return 0;
    }
  }
  return 0;
};

/**
 * Controla la mano articulada de saludo en cadencia stop-motion "on twos" (15 fps).
 * CERO fundidos fantasma de doble brazo: el brazo cambia en un golpe limpio stop-motion.
 */
const computeWaveArmState = (frame: number): { armUp: boolean; handDeg: number; bounceY: number } => {
  // Cuantizar a pares de frames (15 fps stop-motion auténtico)
  const fStep = Math.floor(frame / 2) * 2;

  // 1. Saludo inicial ("¡Hola!", frames 0..29): comienza ya saludando y baja limpio en el frame 30
  if (frame < 30) {
    const deg =
      fStep < 24
        ? Math.sin(((fStep + 2) / 11) * Math.PI * 2) * 14.5
        : interpolate(fStep, [24, 28], [-12, -38], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
    const bounceY = fStep < 24 ? Math.cos(((fStep + 2) / 11) * Math.PI * 2) * 3.0 : 4.0;
    return { armUp: true, handDeg: deg, bounceY };
  }

  // 2. Despedida final ("¡Chao!", desde FAREWELL_START_FRAME + 4 hasta el cierre del Acto 1)
  const byeStart = WILLY3D_FAREWELL_START_FRAME + 4;
  if (frame >= byeStart) {
    const fBye = Math.floor((frame - byeStart) / 2) * 2;
    const deg =
      fBye < 6
        ? interpolate(fBye, [0, 4], [-36, -8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : Math.sin(((fBye - 4) / 13) * Math.PI * 2) * 15.5;
    const bounceY = fBye < 6 ? 3.5 : Math.cos(((fBye - 4) / 13) * Math.PI * 2) * 3.5;
    return { armUp: true, handDeg: deg, bounceY };
  }

  // 3. Durante todo el discurso las manos reposan tranquilas en el escritorio
  return { armUp: false, handDeg: -36, bounceY: 0 };
};

/**
 * Luces cálidas de guirnalda y lámpara de botón titilando suavemente en la pieza real.
 */
const WebcamFairyLights: React.FC<{ frame: number }> = ({ frame }) => {
  const bulbs = [
    { x: 35.8, y: 26.2, color: '#FDE047', phase: 0.0 },
    { x: 46.2, y: 23.0, color: '#FB7185', phase: 1.3 },
    { x: 56.5, y: 17.5, color: '#60A5FA', phase: 2.5 },
    { x: 64.8, y: 11.4, color: '#FDE047', phase: 3.7 },
    { x: 75.5, y: 15.8, color: '#FBBF24', phase: 4.9 },
    { x: 87.5, y: 11.5, color: '#F87171', phase: 0.8 },
  ];

  const lampGlow = 0.20 + 0.05 * Math.sin(frame * 0.14);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {bulbs.map((b, i) => {
        const glow = 0.22 + 0.24 * (0.5 + 0.5 * Math.sin(frame * 0.12 + b.phase));
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: 52,
              height: 52,
              marginLeft: -26,
              marginTop: -26,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${b.color} 0%, rgba(255,248,235,0) 70%)`,
              opacity: glow,
              mixBlendMode: 'screen',
            }}
          />
        );
      })}
      <div
        style={{
          position: 'absolute',
          left: '95.5%',
          top: '56.2%',
          width: 190,
          height: 190,
          marginLeft: -95,
          marginTop: -95,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(255, 224, 150, 0.65) 0%, rgba(255, 195, 100, 0) 70%)',
          opacity: lampGlow,
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
};

/**
 * Escena 1: Marioneta 3D stop-motion de Willy frente a su webcam fija con la cama real detrás.
 * - Bocas 100% sólidas (cero fantasmas) sincronizadas a fonemas reales del español (on twos, 15 fps).
 * - Mano articulada sin doble brazo fantasma.
 * - Encuadre sentado coherente con la Escena 2 tanto en 9:16 como en 1:1.
 */
export const WillyWebcamPuppet: React.FC<WillyWebcamPuppetProps> = ({ frame, isPortrait }) => {
  const fClamped = Math.max(0, Math.min(WILLY3D_SCENE1_FRAMES - 1, frame));
  const activeMouth = pickActiveMouth(fClamped);
  const blinkOpacity = computeBlinkOpacity(fClamped);
  const arm = computeWaveArmState(fClamped);

  const accentIdx = Math.max(0, Math.min(WILLY3D_SPEECH_ACCENT.length - 1, Math.floor(fClamped)));
  const accent =
    fClamped >= WILLY3D_VOICE_START_FRAME && fClamped < WILLY3D_FAREWELL_START_FRAME
      ? (WILLY3D_SPEECH_ACCENT[accentIdx] ?? 0)
      : 0;

  // Elevación expresiva sutil de cejas en los picos alegres y saludos (cuantizada en pasos suaves)
  const rawBrows =
    fClamped < WILLY3D_VOICE_START_FRAME
      ? fClamped >= 4 && fClamped <= 26
        ? 0.68
        : 0.12
      : fClamped >= WILLY3D_FAREWELL_START_FRAME
        ? 0.74
        : accent > 0.58
          ? Math.min(0.72, (accent - 0.35) * 1.15)
          : 0;
  const browsOpacity = Math.round(rawBrows * 5) / 5;

  // Webcam fija sobre el monitor CRT: sin vaivén artificial de la pieza;
  // en 9:16 aplicamos un leve zoom de encuadre sentado (oculta los jeans y acerca a Willy y su cama).
  const slowPush = interpolate(fClamped, [0, WILLY3D_SCENE1_FRAMES], [1.0, 1.016], {
    extrapolateRight: 'clamp',
  });
  const baseScale = isPortrait ? 1.125 * slowPush : 1.005 * slowPush;
  const origin = isPortrait ? '55% 0%' : '55% 54%';

  const M = WILLY3D_RIG_LAYOUT.MOUTH;
  const B = WILLY3D_RIG_LAYOUT.BLINK;
  const BR = WILLY3D_RIG_LAYOUT.BROWS;
  const AP = WILLY3D_RIG_LAYOUT.ARM_PATCH;
  const WA = WILLY3D_RIG_LAYOUT.WAVE_ARM;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `scale(${baseScale.toFixed(4)})`,
        transformOrigin: origin,
        willChange: 'transform',
      }}
    >
      {/* 1. Base 100% fija: Willy + cama verde + pieza real de cartón */}
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_BASE)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
      />

      {/* 2. Brazo articulado de saludo (100% sólido, sin fundido fantasma de doble brazo) */}
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_ARM_PATCH)}
        style={{
          position: 'absolute',
          left: AP.left,
          top: AP.top,
          width: AP.width,
          height: AP.height,
          opacity: arm.armUp ? 1 : 0,
          pointerEvents: 'none',
        }}
      />
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_WAVE_ELBOW)}
        style={{
          position: 'absolute',
          left: WA.left,
          top: WA.top,
          width: WA.width,
          height: WA.height,
          opacity: arm.armUp ? 1 : 0,
          transform: `translateY(${arm.bounceY.toFixed(1)}px)`,
          pointerEvents: 'none',
        }}
      />
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_WAVE_HAND)}
        style={{
          position: 'absolute',
          left: WA.left,
          top: WA.top,
          width: WA.width,
          height: WA.height,
          opacity: arm.armUp ? 1 : 0,
          transform: `translateY(${arm.bounceY.toFixed(1)}px) rotate(${arm.handDeg.toFixed(1)}deg)`,
          transformOrigin: '56% 72%',
          willChange: 'transform',
          pointerEvents: 'none',
        }}
      />

      {/* 3. Bocas de reemplazo 100% sólidas (exactamente UNA activa por frame, cero desplazamiento de barba) */}
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_MOUTH_SMALL)}
        style={{
          position: 'absolute',
          left: M.left,
          top: M.top,
          width: M.width,
          height: M.height,
          opacity: activeMouth === 'small' ? 1 : 0,
          pointerEvents: 'none',
        }}
      />
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_MOUTH_ROUND)}
        style={{
          position: 'absolute',
          left: M.left,
          top: M.top,
          width: M.width,
          height: M.height,
          opacity: activeMouth === 'round' ? 1 : 0,
          pointerEvents: 'none',
        }}
      />
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_MOUTH_MID)}
        style={{
          position: 'absolute',
          left: M.left,
          top: M.top,
          width: M.width,
          height: M.height,
          opacity: activeMouth === 'mid' ? 1 : 0,
          pointerEvents: 'none',
        }}
      />
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_MOUTH_WIDE)}
        style={{
          position: 'absolute',
          left: M.left,
          top: M.top,
          width: M.width,
          height: M.height,
          opacity: activeMouth === 'wide' ? 1 : 0,
          pointerEvents: 'none',
        }}
      />
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_MOUTH_SMILE)}
        style={{
          position: 'absolute',
          left: M.left,
          top: M.top,
          width: M.width,
          height: M.height,
          opacity: activeMouth === 'smile' ? 1 : 0,
          pointerEvents: 'none',
        }}
      />

      {/* 4. Cejas elevadas expresivas */}
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_BROWS_UP)}
        style={{
          position: 'absolute',
          left: BR.left,
          top: BR.top,
          width: BR.width,
          height: BR.height,
          opacity: browsOpacity,
          pointerEvents: 'none',
        }}
      />

      {/* 5. Parpadeo natural en fieltro dentro de los lentes */}
      <Img
        src={staticFile(WILLY3D_ASSETS.RIG_BLINK)}
        style={{
          position: 'absolute',
          left: B.left,
          top: B.top,
          width: B.width,
          height: B.height,
          opacity: blinkOpacity,
          pointerEvents: 'none',
        }}
      />

      {/* 6. Destellos cálidos en las luces de guirnalda y la lámpara de botón */}
      <WebcamFairyLights frame={fClamped} />
    </div>
  );
};
