import React, { useId } from 'react';
import { Easing, Img, interpolate, staticFile } from 'remotion';
import { ENDIRA_ASSETS, ENDIRA_COLORS } from '../config/endiraConfig';
import { ENDIRA_SCENE_TIMING } from '../config/endiraVoiceTiming';

export const ENDIRA_IRIS_TIMING = {
  /** Inicio del cierre cómic amarillo al final de Escena 06 (tras pausa del grito en f246) */
  s6CloseStart: 256,
  /** Instante exacto (r = 0) donde la insignia ENDIRA empieza a nacer desde el centro */
  s6Turnover: 274,
  /** Frame final de apertura completa del iris en Escena 07 */
  s7OpenEnd: 26,
  /** Ventana de disolución de la insignia ENDIRA al acercarse a pantalla en Escena 07 */
  s7LogoFadeStart: 2,
  s7LogoFadeEnd: 17,
} as const;

const S6_POST_TURNOVER_FRAMES =
  ENDIRA_SCENE_TIMING.s6.dur - ENDIRA_IRIS_TIMING.s6Turnover; // 20f
const UNIFIED_OPEN_SPAN =
  S6_POST_TURNOVER_FRAMES + ENDIRA_IRIS_TIMING.s7OpenEnd; // 46f continuos

export function getComicInnerDimensions(width: number, height: number): {
  innerW: number;
  innerH: number;
} {
  const isLandscape = width > height;
  const outerPad = isLandscape ? 32 : 34;
  const borderW = isLandscape ? 11 : 13;
  return {
    innerW: Math.round(width - (outerPad + borderW) * 2),
    innerH: Math.round(height - (outerPad + borderW) * 2),
  };
}

export function getIrisMaxRadius(innerW: number, innerH: number): number {
  return Math.hypot(innerW * 0.5, innerH * 0.5) * 1.06;
}

/**
 * Curva continua única para la apertura de la insignia ENDIRA desde el centro:
 * - Escena 06 (`274..293`) -> offset `0..19`
 * - Escena 07 (`0..26`)    -> offset `20..46`
 * Garantiza continuidad exacta de posición y velocidad en el empalme s6 -> s7.
 */
export function computeUnifiedIrisOpenRadius(
  unifiedOffsetFrames: number,
  innerW: number,
  innerH: number,
): number {
  const t = interpolate(unifiedOffsetFrames, [0, UNIFIED_OPEN_SPAN], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.55, 0.02, 0.25, 1),
  });
  return getIrisMaxRadius(innerW, innerH) * t;
}

export function computeScene06IrisState(
  frame: number,
  innerW: number,
  innerH: number,
): { active: boolean; radius: number; logoOpacity: number } {
  if (frame < ENDIRA_IRIS_TIMING.s6CloseStart) {
    return { active: false, radius: getIrisMaxRadius(innerW, innerH), logoOpacity: 0 };
  }

  if (frame < ENDIRA_IRIS_TIMING.s6Turnover) {
    const closeT = interpolate(
      frame,
      [ENDIRA_IRIS_TIMING.s6CloseStart, ENDIRA_IRIS_TIMING.s6Turnover],
      [0, 1],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.bezier(0.45, 0, 0.55, 1),
      },
    );
    return {
      active: true,
      radius: getIrisMaxRadius(innerW, innerH) * (1 - closeT),
      logoOpacity: 0,
    };
  }

  return {
    active: true,
    radius: computeUnifiedIrisOpenRadius(
      frame - ENDIRA_IRIS_TIMING.s6Turnover,
      innerW,
      innerH,
    ),
    logoOpacity: 1,
  };
}

export function computeScene07IrisState(
  frame: number,
  innerW: number,
  innerH: number,
  enabled: boolean,
): { active: boolean; radius: number; logoOpacity: number } {
  if (!enabled || frame > ENDIRA_IRIS_TIMING.s7OpenEnd + 2) {
    return { active: false, radius: getIrisMaxRadius(innerW, innerH), logoOpacity: 0 };
  }

  const radius = computeUnifiedIrisOpenRadius(
    S6_POST_TURNOVER_FRAMES + frame,
    innerW,
    innerH,
  );
  const logoOpacity = interpolate(
    frame,
    [ENDIRA_IRIS_TIMING.s7LogoFadeStart, ENDIRA_IRIS_TIMING.s7LogoFadeEnd],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    },
  );
  return { active: true, radius, logoOpacity };
}

export interface EndiraIrisOverlayProps {
  innerW: number;
  innerH: number;
  radius: number;
  logoOpacity: number;
}

/**
 * Cortina iris cómic amarillo-tinta compartida entre el cierre de Escena 06
 * y la apertura de Escena 07 con el emblema ENDIRA creciendo desde el centro.
 */
export const EndiraIrisOverlay: React.FC<EndiraIrisOverlayProps> = ({
  innerW,
  innerH,
  radius,
  logoOpacity,
}) => {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const maskId = `endira-iris-mask-${rawId}`;

  return (
    <>
      {logoOpacity > 0.005 && radius > 2 ? (
        <div
          style={{
            position: 'absolute',
            left: innerW * 0.5,
            top: innerH * 0.5,
            width: radius * 2,
            height: radius * 2,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: logoOpacity,
            zIndex: 44,
            pointerEvents: 'none',
          }}
        >
          <Img
            src={staticFile(ENDIRA_ASSETS.logoEndira)}
            style={{
              width: '103%',
              height: '103%',
              flexShrink: 0,
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      ) : null}

      <svg
        width={innerW}
        height={innerH}
        viewBox={`0 0 ${innerW} ${innerH}`}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: 45,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <mask id={maskId}>
            <rect width={innerW} height={innerH} fill="white" />
            <circle cx={innerW * 0.5} cy={innerH * 0.5} r={radius} fill="black" />
          </mask>
        </defs>
        <rect
          width={innerW}
          height={innerH}
          fill={ENDIRA_COLORS.heroYellow}
          mask={`url(#${maskId})`}
        />
        {radius > 8 ? (
          <circle
            cx={innerW * 0.5}
            cy={innerH * 0.5}
            r={radius}
            fill="none"
            stroke={ENDIRA_COLORS.pureBlack}
            strokeWidth={14}
          />
        ) : null}
      </svg>
    </>
  );
};
