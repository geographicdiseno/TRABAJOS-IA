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
 * Escena 01: Personaje de la escoba en cuadro cómic pantalla completa sobre fondo blanco,
 * explosión amarilla apareciendo detrás y nube de cómic diciendo "¿QUIÉNES SOMOS?".
 */
export const Scene01_QuienesSomos: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isLandscape = width > height;
  const { dur, voiceDelay, audioFrames } = ENDIRA_SCENE_TIMING.s1;

  const shoutStart = voiceDelay;
  const shoutEnd = voiceDelay + audioFrames;

  const camZoom = interpolate(frame, [0, dur], [1.0, 1.035], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shake =
    frame >= shoutStart && frame <= shoutStart + 12
      ? interpolate(frame, [shoutStart, shoutStart + 12], [2.8, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <ComicFrame
      panelBg={ENDIRA_COLORS.panelBg}
      showGround
      groundHeight={isLandscape ? 124 : 262}
      actionLinesOpacity={0.055}
      entryTiltDeg={-0.8}
    >
      <CameraRig zoom={camZoom} shakeIntensity={shake}>
        {/* Nube de cómic limpia */}
        <div
          style={
            isLandscape
              ? {
                position: 'absolute',
                top: 118,
                right: 78,
                width: 820,
                height: 510,
                zIndex: 30,
              }
              : {
                position: 'absolute',
                top: 150,
                left: 44,
                right: 44,
                height: 560,
                zIndex: 30,
              }
          }
        >
          <ComicSpeechCloud
            variant="puffy"
            tailDir={isLandscape ? 'left-down' : 'center-down'}
            rotateDeg={-2}
            enterFrame={7}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          >
            <span
              style={{
                fontSize: isLandscape ? 110 : 122,
                color: ENDIRA_COLORS.inkBlack,
                textShadow: `6px 6px 0 ${ENDIRA_COLORS.heroYellow}`,
                whiteSpace: 'nowrap',
              }}
            >
              ¿QUIÉNES
            </span>
            <span
              style={{
                fontSize: isLandscape ? 142 : 160,
                color: ENDIRA_COLORS.inkBlack,
                marginTop: -6,
                textShadow: `7px 7px 0 ${ENDIRA_COLORS.heroYellow}`,
                whiteSpace: 'nowrap',
              }}
            >
              SOMOS?
            </span>
          </ComicSpeechCloud>
        </div>

        {/* Explosión amarilla detrás del personaje */}
        <YellowComicExplosion
          variant="broom-original"
          enterFrame={4}
          shoutStartFrame={shoutStart}
          shoutEndFrame={shoutEnd}
          style={
            isLandscape
              ? {
                position: 'absolute',
                left: 72,
                bottom: 108,
                width: 860,
                zIndex: 10,
              }
              : {
                position: 'absolute',
                left: '50%',
                marginLeft: -485,
                bottom: 248,
                width: 970,
                zIndex: 10,
              }
          }
        />

        {/* Personaje de la escoba en primer plano */}
        <div
          style={
            isLandscape
              ? {
                position: 'absolute',
                left: 158,
                bottom: 110,
                zIndex: 20,
              }
              : {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 246,
                zIndex: 20,
                display: 'flex',
                justifyContent: 'center',
                paddingLeft: 32,
              }
          }
        >
          <AnimatedBroomLeader
            widthPx={isLandscape ? 700 : 800}
            baseScale={1}
            baseTiltDeg={0}
            hypeIntensity={1.0}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          />
        </div>
      </CameraRig>
    </ComicFrame>
  );
};
