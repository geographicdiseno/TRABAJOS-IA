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
 * Escena 05: Close-up meme exagerado del personaje de la escoba sobre fondo blanco,
 * explosión amarilla gigante llenando el fondo, micro-shake intenso y nube de grito:
 * "Y DÓNDE VAMOS!!!".
 */
export const Scene05_DondeVamos: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isLandscape = width > height;
  const { dur, voiceDelay, audioFrames } = ENDIRA_SCENE_TIMING.s5;

  const shoutStart = voiceDelay;
  const shoutEnd = voiceDelay + audioFrames;

  const camZoom = interpolate(frame, [0, dur], [1.02, 1.11], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Golpe breve de cámara al lanzar "Y DÓNDE VAMOS!!!" (sin vibración prolongada)
  const shake =
    frame >= shoutStart && frame <= shoutStart + 14
      ? interpolate(frame, [shoutStart, shoutStart + 14], [4.8, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <ComicFrame
      panelBg={ENDIRA_COLORS.panelBg}
      showGround={false}
      actionLinesOpacity={0.12}
      actionLinesDense
      entryTiltDeg={-1.4}
    >
      <CameraRig zoom={camZoom} shakeIntensity={shake}>
        {/* Explosión amarilla masiva detrás del personaje */}
        <YellowComicExplosion
          variant="broom-original"
          enterFrame={2}
          baseScale={1.34}
          shoutStartFrame={shoutStart}
          shoutEndFrame={shoutEnd}
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  left: 10,
                  bottom: -60,
                  width: 1020,
                  zIndex: 8,
                }
              : {
                  position: 'absolute',
                  left: '50%',
                  marginLeft: -590,
                  bottom: -10,
                  width: 1180,
                  zIndex: 8,
                }
          }
        />

        {/* Nube de grito con picos */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  top: 72,
                  right: 48,
                  width: 890,
                  height: 550,
                  zIndex: 32,
                }
              : {
                  position: 'absolute',
                  top: 96,
                  left: 20,
                  right: 20,
                  height: 605,
                  zIndex: 32,
                }
          }
        >
          <ComicSpeechCloud
            variant="spiky"
            rotateDeg={-2.8}
            enterFrame={6}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          >
            <span
              style={{
                fontSize: isLandscape ? 106 : 118,
                color: ENDIRA_COLORS.inkBlack,
                whiteSpace: 'nowrap',
              }}
            >
              Y DÓNDE
            </span>
            <span
              style={{
                fontSize: isLandscape ? 142 : 160,
                color: ENDIRA_COLORS.inkBlack,
                marginTop: -8,
                textShadow: `8px 8px 0 ${ENDIRA_COLORS.heroYellow}`,
                whiteSpace: 'nowrap',
              }}
            >
              VAMOS
              <span style={{ color: ENDIRA_COLORS.memeMagenta }}>!!!</span>
            </span>
          </ComicSpeechCloud>
        </div>

        {/* Extreme Meme Close-Up del personaje de la escoba */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  left: 96,
                  bottom: -95,
                  zIndex: 22,
                }
              : {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: -76,
                  zIndex: 22,
                  display: 'flex',
                  justifyContent: 'center',
                }
          }
        >
          <AnimatedBroomLeader
            widthPx={isLandscape ? 860 : 900}
            baseScale={1.32}
            baseTiltDeg={2.2}
            hypeIntensity={1.65}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          />
        </div>
      </CameraRig>
    </ComicFrame>
  );
};
