import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { CameraRig } from '../../bus/components/CameraRig';
import { AnimatedSquad } from '../components/AnimatedSquad';
import { ComicFrame } from '../components/ComicFrame';
import { ComicSpeechCloud } from '../components/ComicSpeechCloud';
import { YellowComicExplosion } from '../components/YellowComicExplosion';
import { ENDIRA_ASSETS, ENDIRA_COLORS } from '../config/endiraConfig';
import { ENDIRA_SCENE_TIMING } from '../config/endiraVoiceTiming';

/**
 * Escena 04: Aparecen los otros 4 personajes con orgullo pañoleta (burdeos + arena),
 * escudo Santa Isabel en sello cómic limpio y nube gritando "...¡DEL SANTA ISABEL!".
 */
export const Scene04_SantaIsabel: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isLandscape = width > height;
  const { dur, voiceDelay, audioFrames } = ENDIRA_SCENE_TIMING.s4;

  const shoutStart = voiceDelay;
  const shoutEnd = voiceDelay + audioFrames;

  const camZoom = interpolate(frame, [0, dur], [1.01, 1.06], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shake =
    frame >= shoutStart && frame <= shoutStart + 14
      ? interpolate(frame, [shoutStart, shoutStart + 14], [4.0, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  // Sello del escudo Santa Isabel brotando desde el centro con rebote y baile festivo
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
  const badgeRot = -3 + badgeWave * 6.5 * badgeEnv + Math.sin(frame * 0.07) * 1.8 * (1 - badgeEnv);
  const badgePulse = 1 + Math.sin(bsf * 0.16) * 0.055 * badgeEnv;

  const badgeScale = interpolate(badgePop, [0, 1], [0.22, 1]) * badgePulse;
  const badgeRiseY = interpolate(badgePop, [0, 1], [95, 0]) - badgeBounce + badgeFloat;
  const badgeOpacity = interpolate(frame, [8, 13], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const badgeSize = isLandscape ? 196 : 268;

  return (
    <ComicFrame
      panelBg={ENDIRA_COLORS.panelBg}
      showGround
      groundHeight={isLandscape ? 114 : 220}
      groundFill={ENDIRA_COLORS.groundFillSanta}
      actionLinesOpacity={0.075}
      actionLinesColor={ENDIRA_COLORS.scoutBurgundy}
      actionLinesDense
      entryTiltDeg={1.1}
    >
      <CameraRig zoom={camZoom} shakeIntensity={shake}>
        {/* Sello circular del escudo oficial saliendo desde el centro (grande y dinámico) */}
        <div
          style={{
            position: 'absolute',
            top: isLandscape ? 276 : 716,
            left: '50%',
            marginLeft: -badgeSize / 2,
            width: badgeSize,
            height: badgeSize,
            borderRadius: '50%',
            backgroundColor: ENDIRA_COLORS.heroYellow,
            padding: isLandscape ? 10 : 12,
            boxShadow: `9px 9px 0 ${ENDIRA_COLORS.pureBlack}`,
            opacity: badgeOpacity,
            transform: `translate3d(0, ${badgeRiseY}px, 0) scale(${badgeScale}) rotate(${badgeRot}deg)`,
            transformOrigin: 'center center',
            willChange: 'transform, opacity',
            zIndex: 36,
          }}
        >
          <Img
            src={staticFile(ENDIRA_ASSETS.logoScout)}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        </div>

        {/* Nube de cómic destacando SANTA ISABEL en burdeos */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  top: 8,
                  left: '50%',
                  marginLeft: -420,
                  width: 840,
                  height: 300,
                  zIndex: 30,
                }
              : {
                  position: 'absolute',
                  top: 120,
                  left: 22,
                  right: 22,
                  height: 550,
                  zIndex: 30,
                }
          }
        >
          <ComicSpeechCloud
            variant="puffy"
            tailDir="center-down"
            fillColor={ENDIRA_COLORS.panelPaperWarm}
            rotateDeg={1.8}
            enterFrame={6}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          >
            <span
              style={{
                fontSize: isLandscape ? 66 : 98,
                color: ENDIRA_COLORS.inkBlack,
                letterSpacing: '0.05em',
                whiteSpace: 'nowrap',
              }}
            >
              ...¡DEL
            </span>
            <span
              style={{
                fontSize: isLandscape ? 104 : 128,
                color: ENDIRA_COLORS.scoutBurgundy,
                marginTop: -6,
                textShadow: `6px 6px 0 ${ENDIRA_COLORS.heroYellow}`,
                whiteSpace: 'nowrap',
              }}
            >
              SANTA ISABEL!
            </span>
          </ComicSpeechCloud>
        </div>

        {/* Explosión amarilla detrás de los 4 scouts */}
        <YellowComicExplosion
          variant="squad-wide"
          enterFrame={3}
          baseScale={1.08}
          shoutStartFrame={shoutStart}
          shoutEndFrame={shoutEnd}
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  left: '50%',
                  marginLeft: -640,
                  bottom: 84,
                  width: 1280,
                  height: 700,
                  zIndex: 10,
                }
              : {
                  position: 'absolute',
                  left: -68,
                  right: -68,
                  bottom: 204,
                  height: 910,
                  zIndex: 10,
                }
          }
        />

        {/* Escuadrón más cerca y energético */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: isLandscape ? 70 : 208,
            zIndex: 20,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <AnimatedSquad
            widthPx={isLandscape ? 880 : 995}
            chaosLevel={1.3}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          />
        </div>
      </CameraRig>
    </ComicFrame>
  );
};
