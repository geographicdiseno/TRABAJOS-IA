import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig } from '../../bus/components/CameraRig';
import { AnimatedSquad } from '../components/AnimatedSquad';
import { ComicFrame } from '../components/ComicFrame';
import { ComicSpeechCloud } from '../components/ComicSpeechCloud';
import { YellowComicExplosion } from '../components/YellowComicExplosion';
import { ENDIRA_COLORS } from '../config/endiraConfig';
import { ENDIRA_SCENE_TIMING } from '../config/endiraVoiceTiming';

/**
 * Escena 02: Aparecen los otros 4 personajes de igual forma que el primero,
 * con explosión amarilla detrás y nube de cómic gritando "¡LOS SCOUTS!".
 */
export const Scene02_LosScouts: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isLandscape = width > height;
  const { dur, voiceDelay, audioFrames } = ENDIRA_SCENE_TIMING.s2;

  const shoutStart = voiceDelay;
  const shoutEnd = voiceDelay + audioFrames;

  const camZoom = interpolate(frame, [0, dur], [1.0, 1.045], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shake =
    frame >= shoutStart && frame <= shoutStart + 12
      ? interpolate(frame, [shoutStart, shoutStart + 12], [3.2, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <ComicFrame
      panelBg={ENDIRA_COLORS.panelBg}
      showGround
      groundHeight={isLandscape ? 116 : 262}
      actionLinesOpacity={0.065}
      entryTiltDeg={0.9}
    >
      <CameraRig zoom={camZoom} shakeIntensity={shake}>
        {/* Nube de cómic limpia */}
        <div
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  top: 6,
                  left: '50%',
                  marginLeft: -390,
                  width: 780,
                  height: 265,
                  zIndex: 30,
                }
              : {
                  position: 'absolute',
                  top: 158,
                  left: 30,
                  right: 30,
                  height: 550,
                  zIndex: 30,
                }
          }
        >
          <ComicSpeechCloud
            variant="puffy"
            tailDir={isLandscape ? 'center-down' : 'left-down'}
            rotateDeg={2}
            enterFrame={7}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          >
            <span
              style={{
                fontSize: isLandscape ? 62 : 108,
                color: ENDIRA_COLORS.scoutBurgundy,
                letterSpacing: '0.06em',
                whiteSpace: 'nowrap',
              }}
            >
              ¡LOS
            </span>
            <span
              style={{
                fontSize: isLandscape ? 116 : 178,
                color: ENDIRA_COLORS.inkBlack,
                marginTop: -8,
                textShadow: `7px 7px 0 ${ENDIRA_COLORS.heroYellow}`,
                whiteSpace: 'nowrap',
              }}
            >
              SCOUTS!
            </span>
          </ComicSpeechCloud>
        </div>

        {/* Explosión amarilla ancha detrás de los 4 personajes */}
        <YellowComicExplosion
          variant="squad-wide"
          enterFrame={4}
          shoutStartFrame={shoutStart}
          shoutEndFrame={shoutEnd}
          style={
            isLandscape
              ? {
                  position: 'absolute',
                  left: '50%',
                  marginLeft: -560,
                  bottom: 68,
                  width: 1120,
                  height: 610,
                  zIndex: 10,
                }
              : {
                  position: 'absolute',
                  left: -46,
                  right: -46,
                  bottom: 254,
                  height: 820,
                  zIndex: 10,
                }
          }
        />

        {/* Los 4 personajes animados individualmente */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: isLandscape ? 72 : 254,
            zIndex: 20,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <AnimatedSquad
            widthPx={isLandscape ? 780 : 950}
            chaosLevel={1.05}
            shoutStartFrame={shoutStart}
            shoutEndFrame={shoutEnd}
          />
        </div>
      </CameraRig>
    </ComicFrame>
  );
};
