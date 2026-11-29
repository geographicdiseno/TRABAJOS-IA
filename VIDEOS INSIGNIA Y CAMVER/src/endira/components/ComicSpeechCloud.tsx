import React from 'react';
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont as loadBangers } from '@remotion/google-fonts/Bangers';
import { ENDIRA_COLORS } from '../config/endiraConfig';

const { fontFamily: BANGERS_FONT } = loadBangers();

export interface ComicSpeechCloudProps {
  variant: 'puffy' | 'spiky';
  tailDir?: 'center-down' | 'left-down' | 'right-down';
  fillColor?: string;
  /** Borde dorado extra para la nube clímax de ENDIRA */
  yellowOuterHalo?: boolean;
  /** Frame local en que brota la nube desde el personaje */
  enterFrame?: number;
  /** Ventana de habla para micro-rebote cómico sincronizado con la voz */
  shoutStartFrame?: number;
  shoutEndFrame?: number;
  rotateDeg?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * Nube de cómic vectorial limpia (cero puntos halftone, trazo tinta negra gruesa,
 * sombra sólida desplazada y cola continua apuntando hacia quien grita).
 */
export const ComicSpeechCloud: React.FC<ComicSpeechCloudProps> = ({
  variant,
  tailDir = 'center-down',
  fillColor = '#FFFFFF',
  yellowOuterHalo = false,
  enterFrame = 8,
  shoutStartFrame = 12,
  shoutEndFrame = 92,
  rotateDeg = 0,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localF = Math.max(0, frame - enterFrame);
  const pop = spring({
    frame: localF,
    fps,
    config: { damping: 9.2, stiffness: 270, mass: 0.72 },
  });

  const opacity = interpolate(frame, [enterFrame, enterFrame + 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Escala desde el origen de la cola (nunca desde scale(0))
  const scaleIn = interpolate(pop, [0, 1], [0.42, 1]);
  const riseY = interpolate(pop, [0, 1], [28, 0]);

  // Golpe cómico inicial + pulso rítmico suave para mantener el texto 100% legible
  const shoutEnv = interpolate(
    frame,
    [shoutStartFrame - 2, shoutStartFrame + 4, shoutEndFrame - 6, shoutEndFrame + 8],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const sf = Math.max(0, frame - shoutStartFrame);
  const shoutPop = spring({
    frame: sf,
    fps,
    config: { damping: 10, stiffness: 235, mass: 0.7 },
  });
  const popKick = interpolate(shoutPop, [0, 0.45, 1], [0, 0.042, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shoutScale = 1 + (popKick + Math.sin(sf * 0.18) * 0.014) * shoutEnv;
  const shoutTilt = Math.sin(sf * 0.14) * 0.95 * shoutEnv;

  const transformOrigin =
    tailDir === 'left-down'
      ? '26% 96%'
      : tailDir === 'right-down'
        ? '74% 96%'
        : '50% 96%';

  const puffyPath =
    'M 84 198 C 34 196, 18 152, 42 118 C 24 78, 62 34, 116 48 C 146 14, 218 12, 254 42 C 294 12, 368 18, 396 52 C 448 40, 488 82, 466 124 C 492 162, 462 204, 412 202 C 386 226, 336 226, 304 212 C 276 228, 224 228, 194 212 C 158 228, 108 224, 84 198 Z';

  const tailPath =
    tailDir === 'left-down'
      ? 'M 165 210 Q 138 258 112 292 Q 168 256 218 214'
      : tailDir === 'right-down'
        ? 'M 332 214 Q 378 258 408 292 Q 350 256 286 212'
        : 'M 225 215 Q 242 262 252 294 Q 274 256 284 214';

  const spikyPath =
    tailDir === 'left-down'
      ? 'M 56 154 L 18 118 L 72 96 L 46 46 L 116 64 L 138 14 L 194 52 L 252 10 L 298 52 L 362 16 L 380 68 L 456 44 L 428 104 L 494 128 L 436 168 L 474 218 L 402 208 L 382 246 L 316 218 L 266 238 L 222 218 L 154 294 L 146 214 L 84 232 L 104 186 L 32 184 Z'
      : tailDir === 'right-down'
        ? 'M 56 154 L 18 118 L 72 96 L 46 46 L 116 64 L 138 14 L 194 52 L 252 10 L 298 52 L 362 16 L 380 68 L 456 44 L 428 104 L 494 128 L 436 168 L 474 218 L 402 208 L 388 294 L 328 216 L 266 240 L 228 218 L 188 248 L 160 212 L 88 232 L 104 186 L 32 184 Z'
        : 'M 56 154 L 18 118 L 72 96 L 46 46 L 116 64 L 138 14 L 194 52 L 252 10 L 298 52 L 362 16 L 380 68 L 456 44 L 428 104 L 494 128 L 436 168 L 474 218 L 402 208 L 382 246 L 316 218 L 274 292 L 256 220 L 188 248 L 160 212 L 88 232 L 104 186 L 32 184 Z';

  return (
    <div
      style={{
        position: 'relative',
        opacity,
        transform: `translate3d(0, ${riseY}px, 0) scale(${scaleIn * shoutScale}) rotate(${rotateDeg + shoutTilt}deg)`,
        transformOrigin,
        willChange: 'transform, opacity',
        ...style,
      }}
    >
      {variant === 'puffy' ? (
        <svg
          viewBox="0 0 510 310"
          preserveAspectRatio="none"
          style={{ width: '100%', height: '100%', overflow: 'visible', display: 'block' }}
        >
          {/* Sombra tinta sólida desplazada */}
          <g transform="translate(11, 11)">
            <path d={puffyPath} fill={ENDIRA_COLORS.pureBlack} />
            <path d={`${tailPath} Z`} fill={ENDIRA_COLORS.pureBlack} />
          </g>
          {/* Contorno cola + cuerpo */}
          <path
            d={`${tailPath} Z`}
            fill={fillColor}
            stroke={ENDIRA_COLORS.pureBlack}
            strokeWidth={7.5}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
          <path
            d={puffyPath}
            fill={fillColor}
            stroke={ENDIRA_COLORS.pureBlack}
            strokeWidth={7.5}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
          {/* Limpieza de costura interior entre nube y cola */}
          <path d={tailPath} fill={fillColor} stroke="none" />
          {/* Trazos finos interiores de tinta */}
          <path
            d="M 62 122 Q 66 86 102 74"
            fill="none"
            stroke={ENDIRA_COLORS.pureBlack}
            strokeWidth={3.2}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            opacity={0.2}
          />
          <path
            d="M 418 74 Q 446 92 442 124"
            fill="none"
            stroke={ENDIRA_COLORS.pureBlack}
            strokeWidth={3.2}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            opacity={0.2}
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 512 308"
          preserveAspectRatio="none"
          style={{ width: '100%', height: '100%', overflow: 'visible', display: 'block' }}
        >
          {/* Sombra tinta sólida desplazada */}
          <g transform="translate(12, 12)">
            <path d={spikyPath} fill={ENDIRA_COLORS.pureBlack} />
          </g>
          {yellowOuterHalo ? (
            <path
              d={spikyPath}
              fill="none"
              stroke={ENDIRA_COLORS.heroYellow}
              strokeWidth={16}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="miter"
            />
          ) : null}
          <path
            d={spikyPath}
            fill={fillColor}
            stroke={ENDIRA_COLORS.pureBlack}
            strokeWidth={8}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="miter"
          />
        </svg>
      )}

      {/* Contenido tipográfico Bangers centrado exactamente en el área útil de la nube */}
      <div
        style={{
          position: 'absolute',
          top: variant === 'puffy' ? '10%' : '19%',
          bottom: variant === 'puffy' ? '29%' : '27%',
          left: variant === 'puffy' ? '9%' : '14%',
          right: variant === 'puffy' ? '9%' : '14%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontFamily: BANGERS_FONT,
          lineHeight: 0.93,
          letterSpacing: '0.04em',
          userSelect: 'none',
        }}
      >
        {children}
      </div>
    </div>
  );
};
