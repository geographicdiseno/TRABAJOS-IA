import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ENDIRA_ASSETS, ENDIRA_COLORS } from '../config/endiraConfig';

export interface YellowComicExplosionProps {
  variant: 'broom-original' | 'squad-wide' | 'climax-mega';
  /** Frame local en que estalla la explosión detrás del personaje */
  enterFrame?: number;
  /** Escala base */
  baseScale?: number;
  /** Pulso dinámico activo mientras hablan/gritan */
  shoutStartFrame?: number;
  shoutEndFrame?: number;
  style?: React.CSSProperties;
}

/**
 * Explosión amarilla (#FFD600) animada detrás de los personajes.
 * Usa el trazo original extraído para el personaje de la escoba y
 * explosiones SVG hand-drawn coherentes para el escuadrón y el clímax.
 */
export const YellowComicExplosion: React.FC<YellowComicExplosionProps> = ({
  variant,
  enterFrame = 4,
  baseScale = 1,
  shoutStartFrame = 12,
  shoutEndFrame = 95,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localF = Math.max(0, frame - enterFrame);
  const pop = spring({
    frame: localF,
    fps,
    config: { damping: 8.5, stiffness: 260, mass: 0.78 },
  });
  const opacity = interpolate(frame, [enterFrame, enterFrame + 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Estallido con rebote elástico (nunca parte de 0 absoluto)
  const enterScale = interpolate(pop, [0, 1], [0.28, 1]);

  // Expansión cómica al iniciar el grito + latido radiante armónico
  const shoutEnv = interpolate(
    frame,
    [shoutStartFrame - 2, shoutStartFrame + 4, shoutEndFrame - 6, shoutEndFrame + 10],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const sf = Math.max(0, frame - shoutStartFrame);
  const burstKick = spring({
    frame: sf,
    fps,
    config: { damping: 10.5, stiffness: 220, mass: 0.74 },
  });
  const kickScale = interpolate(burstKick, [0, 0.45, 1], [0, 0.055, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shoutPulse =
    1 +
    (kickScale + Math.sin(sf * 0.16) * 0.026) * shoutEnv +
    Math.sin(frame * 0.09) * 0.01 * (1 - shoutEnv);
  const microRot =
    Math.sin(sf * 0.13) * 1.5 * shoutEnv +
    Math.sin(frame * 0.07) * 0.5 * (1 - shoutEnv);

  const finalScale = baseScale * enterScale * shoutPulse;

  if (variant === 'broom-original') {
    return (
      <div
        style={{
          pointerEvents: 'none',
          opacity,
          transform: `scale(${finalScale}) rotate(${microRot}deg)`,
          transformOrigin: 'center 62%',
          willChange: 'transform, opacity',
          ...style,
        }}
      >
        <Img
          src={staticFile(ENDIRA_ASSETS.explosionOriginal)}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            filter: 'saturate(1.14) contrast(1.04)',
          }}
        />
      </div>
    );
  }

  if (variant === 'climax-mega') {
    const outerPts =
      '320,14 378,144 532,36 482,184 634,132 526,264 642,348 506,392 624,512 472,500 542,634 396,558 374,668 296,562 194,658 208,532 66,602 148,466 10,484 128,368 8,288 144,244 38,112 192,174 176,30 270,142';
    const innerPts =
      '320,104 362,208 468,134 436,240 540,218 460,304 540,368 442,394 504,486 398,464 408,558 318,488 244,560 244,468 138,498 192,402 98,376 184,302 114,218 222,244 198,138 288,208';
    return (
      <div
        style={{
          pointerEvents: 'none',
          opacity,
          transform: `scale(${finalScale}) rotate(${microRot * 1.25}deg)`,
          transformOrigin: 'center center',
          willChange: 'transform, opacity',
          ...style,
        }}
      >
        <svg
          viewBox="0 0 650 680"
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
        >
          {/* Sombra dura cómic sutil sobre fondo blanco */}
          <polygon
            points={outerPts}
            fill={ENDIRA_COLORS.pureBlack}
            transform="translate(10, 10)"
            opacity={0.14}
          />
          <polygon
            points={outerPts}
            fill={ENDIRA_COLORS.heroYellow}
            stroke={ENDIRA_COLORS.pureBlack}
            strokeWidth={7}
            strokeLinejoin="miter"
          />
          <polygon
            points={innerPts}
            fill={ENDIRA_COLORS.heroYellowLight}
            opacity={0.78}
          />
          {/* Destellos exteriores estilo dibujo original */}
          <g
            stroke={ENDIRA_COLORS.heroYellow}
            strokeWidth={13}
            strokeLinecap="round"
          >
            <line x1="34" y1="74" x2="88" y2="128" />
            <line x1="616" y1="68" x2="562" y2="126" />
            <line x1="322" y1="-22" x2="322" y2="20" />
            <line x1="-18" y1="334" x2="32" y2="338" />
            <line x1="668" y1="336" x2="618" y2="340" />
          </g>
        </svg>
      </div>
    );
  }

  // squad-wide: Explosión amarilla ancha detrás de los 4 personajes (mismo trazo cómic que Escena 1)
  const widePts =
    '280,36 326,128 424,52 426,148 536,92 494,198 576,206 498,274 566,350 480,374 522,446 426,424 374,458 290,430 198,456 138,422 48,446 88,368 8,342 82,268 12,196 104,190 62,88 164,144 178,48 246,128';

  return (
    <div
      style={{
        pointerEvents: 'none',
        opacity,
        transform: `scale(${finalScale}) rotate(${microRot}deg)`,
        transformOrigin: 'center 68%',
        willChange: 'transform, opacity',
        ...style,
      }}
    >
      <svg
        viewBox="0 0 584 470"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <polygon points={widePts} fill={ENDIRA_COLORS.heroYellow} />
        <g
          stroke={ENDIRA_COLORS.heroYellow}
          strokeWidth={12}
          strokeLinecap="round"
        >
          <line x1="38" y1="98" x2="72" y2="140" />
          <line x1="546" y1="96" x2="510" y2="140" />
          <line x1="286" y1="4" x2="286" y2="44" />
          <line x1="10" y1="262" x2="50" y2="266" />
          <line x1="574" y1="266" x2="534" y2="268" />
          <line x1="92" y1="42" x2="122" y2="90" />
          <line x1="486" y1="40" x2="454" y2="88" />
        </g>
      </svg>
    </div>
  );
};
