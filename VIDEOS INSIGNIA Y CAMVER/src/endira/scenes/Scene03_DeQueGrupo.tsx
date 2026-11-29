import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig } from '../../bus/components/CameraRig';
import { AnimatedBroomLeader } from '../components/AnimatedBroomLeader';
import { ComicFrame } from '../components/ComicFrame';
import { ComicSpeechCloud } from '../components/ComicSpeechCloud';
import { YellowComicExplosion } from '../components/YellowComicExplosion';
import { ENDIRA_COLORS } from '../config/endiraConfig';
import { ENDIRA_SCENE_TIMING } from '../config/endiraVoiceTiming';

/**
 * Escena 03: Vuelve el personaje de la escoba con escalada de zoom (1.16x) e inclinación cómic,
 * explosión amarilla detrás y nube diciendo "...¿DE QUÉ GRUPO?".
 */
export const Scene03_DeQueGrupo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isLandscape = width > height;
  const { dur, voiceDelay, audioFrames } = ENDIRA_SCENE_TIMING.s3;

  const shoutStart = voiceDelay;
  const shoutEnd = voiceDelay + audioFrames;

  const camZoom = interpolate(frame, [0, dur], [1.01, 1.07], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shake =
    frame >= shoutStart && frame <= shoutStart + 12
      ? interpolate(frame, [shoutStart, shoutStart + 12], [3.6, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <ComicFrame
      panelBg={ENDIRA_COLORS.panelBg}
      showGround
      groundHeight={isLandscape ? 102 : 206}
      actionLinesOpacity={0.085}
      actionLinesDense
      entryTiltDeg={-1.1}
    >
      <CameraRig zoom={camZoom} shakeIntensity={shake}>
        {/* Nube de cómic con variación de cola */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  top: 96,
                  right: 68,
                  width: 850,
                  height: 520,
                  zIndex: 30,
                }
              : {
                  position: 'absolute',
                  top: 130,
                  left: 30,
                  right: 30,
                  height: 575,
                  zIndex: 30,
                }
          }
        >
          <ComicSpeechCloud
            variant="puffy"
            tailDir={isLandscape ? 'left-down' : 'right-down'}
            rotateDeg={-2.6}
            enterFrame={6}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          >
            <span
              style={{
                fontSize: isLandscape ? 102 : 114,
                color: ENDIRA_COLORS.scoutBurgundy,
                whiteSpace: 'nowrap',
              }}
            >
              ...¿DE QUÉ
            </span>
            <span
              style={{
                fontSize: isLandscape ? 148 : 164,
                color: ENDIRA_COLORS.inkBlack,
                marginTop: -6,
                textShadow: `7px 7px 0 ${ENDIRA_COLORS.heroYellow}`,
                whiteSpace: 'nowrap',
              }}
            >
              GRUPO?
            </span>
          </ComicSpeechCloud>
        </div>

        {/* Explosión amarilla más intensa */}
        <YellowComicExplosion
          variant="broom-original"
          enterFrame={3}
          baseScale={1.16}
          shoutStartFrame={shoutStart}
          shoutEndFrame={shoutEnd}
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  left: 44,
                  bottom: 64,
                  width: 920,
                  zIndex: 10,
                }
              : {
                  position: 'absolute',
                  left: '50%',
                  marginLeft: -535,
                  bottom: 162,
                  width: 1070,
                  zIndex: 10,
                }
          }
        />

        {/* Personaje de la escoba en zoom escalada */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  left: 132,
                  bottom: 72,
                  zIndex: 20,
                }
              : {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 170,
                  zIndex: 20,
                  display: 'flex',
                  justifyContent: 'center',
                }
          }
        >
          <AnimatedBroomLeader
            widthPx={isLandscape ? 750 : 835}
            baseScale={1.15}
            baseTiltDeg={-2.4}
            hypeIntensity={1.25}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          />
        </div>
      </CameraRig>
    </ComicFrame>
  );
};
