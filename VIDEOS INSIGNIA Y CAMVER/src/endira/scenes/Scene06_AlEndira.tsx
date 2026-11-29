import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont as loadBangers } from '@remotion/google-fonts/Bangers';
import { CameraRig } from '../../bus/components/CameraRig';
import { AnimatedSquad } from '../components/AnimatedSquad';
import { ComicFrame } from '../components/ComicFrame';
import { ComicSpeechCloud } from '../components/ComicSpeechCloud';
import {
  EndiraIrisOverlay,
  computeScene06IrisState,
  getComicInnerDimensions,
} from '../components/EndiraIrisOverlay';
import { YellowComicExplosion } from '../components/YellowComicExplosion';
import { ENDIRA_ASSETS, ENDIRA_COLORS } from '../config/endiraConfig';
import { ENDIRA_SCENE_TIMING } from '../config/endiraVoiceTiming';

const { fontFamily: BANGERS_FONT } = loadBangers();

interface StarSpec {
  xPct: number;
  yPct: number;
  size: number;
  color: string;
  delay: number;
  rotSpeed: number;
}

const COMIC_STARS: readonly StarSpec[] = [
  { xPct: 11, yPct: 43, size: 78, color: ENDIRA_COLORS.heroYellow, delay: 8, rotSpeed: 1.4 },
  { xPct: 88, yPct: 41, size: 72, color: ENDIRA_COLORS.memeMagenta, delay: 11, rotSpeed: -1.7 },
  { xPct: 9, yPct: 76, size: 58, color: ENDIRA_COLORS.scoutBurgundy, delay: 14, rotSpeed: 1.2 },
  { xPct: 90, yPct: 74, size: 64, color: ENDIRA_COLORS.heroYellow, delay: 16, rotSpeed: -1.3 },
];

/**
 * Escena 06 (CLÍMAX): 100% sobre fondo blanco cómic (diferenciado del bus),
 * explosión amarilla gigante con contorno negro detrás de los 4 personajes,
 * estrellas cómic animadas y nube de grito monumental: "¡AL ENDIRA!".
 */
export const Scene06_AlEndira: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isLandscape = width > height;
  const { dur, voiceDelay, audioFrames } = ENDIRA_SCENE_TIMING.s6;

  const shoutStart = voiceDelay;
  const shoutEnd = voiceDelay + audioFrames;

  const camZoom = interpolate(frame, [0, 26, dur], [0.985, 1.035, 1.075], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shake =
    frame >= shoutStart && frame <= shoutStart + 16
      ? interpolate(frame, [shoutStart, shoutStart + 16], [5.5, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  const bannerHeight = isLandscape ? 76 : 122;
  const bannerBottom = isLandscape ? 26 : 78;

  // Sello oficial ENDIRA brotando desde el centro con el mismo estilo visual y baile festivo de Santa Isabel
  const badgePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 7.8, stiffness: 210, mass: 0.78 },
  });
  const badgeEnv = interpolate(
    frame,
    [shoutStart - 2, shoutStart + 5, shoutEnd - 6, shoutEnd + 10],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const bsf = Math.max(0, frame - shoutStart);
  const badgeWave = Math.sin(bsf * 0.145);
  const badgeBounce = Math.abs(badgeWave) * 18 * badgeEnv;
  const badgeFloat = Math.sin(frame * 0.085) * 5 * (1 - badgeEnv);
  const badgeRot =
    -3 + badgeWave * 6.5 * badgeEnv + Math.sin(frame * 0.07) * 1.8 * (1 - badgeEnv);
  const badgePulse = 1 + Math.sin(bsf * 0.16) * 0.055 * badgeEnv;

  const badgeSize = isLandscape ? 390 : 435;
  const badgeStartX = isLandscape ? -480 : 0;
  const badgeStartY = isLandscape ? 120 : 80;
  const badgeOffsetX = interpolate(badgePop, [0, 1], [badgeStartX, 0]);
  const badgeRiseY =
    interpolate(badgePop, [0, 1], [badgeStartY, 0]) - badgeBounce + badgeFloat;
  const badgeScale = interpolate(badgePop, [0, 1], [0.22, 1]) * badgePulse;
  const badgeOpacity = interpolate(frame, [8, 13], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Coordenadas Patrón Z para estrellas cómic en 16:9 y 9:16 sin tapar nube ni logo
  const stars = isLandscape
    ? [
        { xPct: 7, yPct: 48, size: 70, color: ENDIRA_COLORS.heroYellow, delay: 8, rotSpeed: 1.4 },
        { xPct: 58, yPct: 16, size: 62, color: ENDIRA_COLORS.memeMagenta, delay: 11, rotSpeed: -1.7 },
        { xPct: 9, yPct: 76, size: 56, color: ENDIRA_COLORS.scoutBurgundy, delay: 14, rotSpeed: 1.2 },
        { xPct: 91, yPct: 73, size: 64, color: ENDIRA_COLORS.heroYellow, delay: 16, rotSpeed: -1.3 },
      ]
    : COMIC_STARS;

  const { innerW, innerH } = getComicInnerDimensions(width, height);
  const irisState = computeScene06IrisState(frame, innerW, innerH);

  return (
    <ComicFrame
      panelBg={ENDIRA_COLORS.panelBg}
      showGround={false}
      actionLinesOpacity={0.11}
      actionLinesColor={ENDIRA_COLORS.inkBlack}
      actionLinesDense
      entryTiltDeg={1.4}
      climaxAccent={frame < 270}
    >
      <CameraRig zoom={camZoom} shakeIntensity={shake}>
        {/* Explosión amarilla gigante con contorno cómic negro sobre fondo blanco */}
        <YellowComicExplosion
          variant="climax-mega"
          enterFrame={3}
          baseScale={isLandscape ? 1.0 : 1.08}
          shoutStartFrame={shoutStart}
          shoutEndFrame={shoutEnd}
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  left: 330,
                  bottom: 52,
                  width: 980,
                  height: 635,
                  zIndex: 8,
                }
              : {
                  position: 'absolute',
                  left: -76,
                  right: -76,
                  bottom: 110,
                  height: 1140,
                  zIndex: 8,
                }
          }
        />

        {/* Estrellas cómic limpias brotando alrededor del escuadrón */}
        {stars.map((st, i) => {
          const sp = spring({
            frame: Math.max(0, frame - st.delay),
            fps,
            config: { damping: 7.5, stiffness: 230, mass: 0.7 },
          });
          const sc = interpolate(sp, [0, 1], [0.25, 1]);
          const op = interpolate(frame, [st.delay, st.delay + 4], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const rot = (frame - st.delay) * st.rotSpeed;
          const sz = st.size;

          return (
            <svg
              key={`star-${i}`}
              viewBox="0 0 60 60"
              style={{
                position: 'absolute',
                left: `${st.xPct}%`,
                top: `${st.yPct}%`,
                width: sz,
                height: sz,
                marginLeft: -sz / 2,
                marginTop: -sz / 2,
                opacity: op,
                transform: `scale(${sc}) rotate(${rot}deg)`,
                zIndex: 26,
                pointerEvents: 'none',
              }}
            >
              <polygon
                points="30,4 37,21 56,22 41,34 46,53 30,42 14,53 19,34 4,22 23,21"
                fill={st.color}
                stroke={ENDIRA_COLORS.pureBlack}
                strokeWidth={4}
                strokeLinejoin="round"
              />
            </svg>
          );
        })}

        {/* Logo oficial ENDIRA (Patrón Z: centro en 9:16 detrás de personajes; ancla secundaria derecha segura en 16:9) */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  top: 155,
                  left: 1320,
                  width: badgeSize,
                  height: badgeSize,
                  opacity: badgeOpacity,
                  transform: `translate3d(${badgeOffsetX}px, ${badgeRiseY}px, 0) scale(${badgeScale}) rotate(${badgeRot}deg)`,
                  transformOrigin: 'center center',
                  willChange: 'transform, opacity',
                  zIndex: 18,
                }
              : {
                  position: 'absolute',
                  top: 635,
                  left: '50%',
                  marginLeft: -badgeSize / 2,
                  width: badgeSize,
                  height: badgeSize,
                  opacity: badgeOpacity,
                  transform: `translate3d(${badgeOffsetX}px, ${badgeRiseY}px, 0) scale(${badgeScale}) rotate(${badgeRot}deg)`,
                  transformOrigin: 'center center',
                  willChange: 'transform, opacity',
                  zIndex: 18,
                }
          }
        >
          <Img
            src={staticFile(ENDIRA_ASSETS.logoEndira)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              filter: 'drop-shadow(8px 8px 0 rgba(0, 0, 0, 0.24))',
            }}
          />
        </div>

        {/* Nube de grito monumental "¡AL ENDIRA!" (Patrón Z: Ancla Principal arriba-izquierda en 16:9) */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  top: 38,
                  left: 105,
                  width: 790,
                  height: 274,
                  zIndex: 34,
                }
              : {
                  position: 'absolute',
                  top: 48,
                  left: 20,
                  right: 20,
                  height: 530,
                  zIndex: 34,
                }
          }
        >
          <ComicSpeechCloud
            variant="spiky"
            fillColor="#FFFFFF"
            yellowOuterHalo
            rotateDeg={1.5}
            enterFrame={6}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          >
            <span
              style={{
                fontSize: isLandscape ? 54 : 82,
                color: ENDIRA_COLORS.inkBlack,
                letterSpacing: '0.06em',
                whiteSpace: 'nowrap',
              }}
            >
              ¡AL
            </span>
            <span
              style={{
                fontSize: isLandscape ? 120 : 174,
                color: ENDIRA_COLORS.scoutRedBright,
                marginTop: isLandscape ? -8 : -14,
                letterSpacing: '0.04em',
                WebkitTextStroke: isLandscape
                  ? `4px ${ENDIRA_COLORS.pureBlack}`
                  : `5px ${ENDIRA_COLORS.pureBlack}`,
                textShadow: `10px 10px 0 ${ENDIRA_COLORS.heroYellow}`,
                whiteSpace: 'nowrap',
              }}
            >
              ENDIRA!
            </span>
          </ComicSpeechCloud>
        </div>

        {/* Los 4 personajes saltando y gritando al máximo en primer plano (zIndex 22 sobre el logo en 9:16) */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  left: 440,
                  bottom: bannerBottom + bannerHeight - 10,
                  zIndex: 22,
                  display: 'flex',
                  justifyContent: 'center',
                }
              : {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: bannerBottom + bannerHeight - 10,
                  zIndex: 22,
                  display: 'flex',
                  justifyContent: 'center',
                }
          }
        >
          <AnimatedSquad
            widthPx={isLandscape ? 745 : 940}
            chaosLevel={1.6}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          />
        </div>

        {/* Franja cómic amarilla luminosa dentro de zona segura (sin recorte por zoom) */}
        <div
          style={{
            position: 'absolute',
            left: isLandscape ? 96 : 36,
            right: isLandscape ? 96 : 36,
            bottom: bannerBottom,
            height: bannerHeight,
            backgroundColor: ENDIRA_COLORS.heroYellow,
            border: `${isLandscape ? 6 : 8}px solid ${ENDIRA_COLORS.pureBlack}`,
            borderRadius: 12,
            boxShadow: `8px 8px 0 ${ENDIRA_COLORS.pureBlack}`,
            zIndex: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 20px',
            boxSizing: 'border-box',
          }}
        >
          <span
            style={{
              fontFamily: BANGERS_FONT,
              color: ENDIRA_COLORS.inkBlack,
              fontSize: isLandscape ? 46 : 52,
              lineHeight: 1,
              letterSpacing: '0.08em',
              textShadow: '3px 3px 0 rgba(255, 255, 255, 0.72)',
              whiteSpace: 'nowrap',
            }}
          >
            ★ SANTA ISABEL DE HUNGRÍA ★
          </span>
        </div>
      </CameraRig>

      {/* Cierre amarillo y apertura continua de la insignia ENDIRA desde el centro hacia Escena 07 */}
      {irisState.active ? (
        <EndiraIrisOverlay
          innerW={innerW}
          innerH={innerH}
          radius={irisState.radius}
          logoOpacity={irisState.logoOpacity}
        />
      ) : null}
    </ComicFrame>
  );
};
