import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  WILLY3D_FAREWELL_START_FRAME,
  WILLY3D_FPS,
  WILLY3D_SCENE1_FRAMES,
  WILLY3D_SCENE2_FRAMES,
  WILLY3D_SCENE2_START_FRAME,
  WILLY3D_SCENE3_START_FRAME,
  WILLY3D_TOTAL_FRAMES,
  WILLY3D_VOICE_START_FRAME,
} from './config/willy3dTiming';
import { ClosingOverlay } from './willy3d/ClosingOverlay';
import { RetroWebcamHud } from './willy3d/RetroWebcamHud';
import { WillyWebcamPuppet } from './willy3d/WillyWebcamPuppet';
import {
  WILLY3D_ASSETS,
  WILLY3D_COLORS,
  ensureWilly3dFontsLoaded,
} from './willy3d/willy3dAssets';

export { WILLY3D_FPS, WILLY3D_TOTAL_FRAMES };

export interface Willy3dAgradecimientoProps {
  readonly enableMusic?: boolean;
}

/**
 * Cadencia orgánica de tecleo stop-motion (alterna pose A y B con ritmo humano, nunca mecánico).
 */
const isTypingPoseB = (frame: number): boolean => {
  const pattern = [0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1];
  return pattern[Math.abs(frame) % pattern.length] === 1;
};

/**
 * Luces cálidas y motas de polvo iluminadas por la ventana para dar vida real al diorama 3D.
 */
const DioramaAtmosphere: React.FC<{ frame: number; opacity: number }> = ({ frame, opacity }) => {
  if (opacity <= 0.01) return null;

  const fairyPoints = [
    { x: 24, y: 36.5, color: '#FDE047', phase: 0.0 },
    { x: 35, y: 39.2, color: '#FB7185', phase: 1.4 },
    { x: 46, y: 37.8, color: '#60A5FA', phase: 2.6 },
    { x: 58, y: 39.5, color: '#FBBF24', phase: 3.8 },
    { x: 70, y: 37.4, color: '#4ADE80', phase: 5.1 },
    { x: 80, y: 39.0, color: '#FDE047', phase: 0.9 },
  ];

  // Soft CRT screen light flicker on Willy's desk (right side of room)
  const crtPulse = 0.22 + Math.sin(frame * 0.42) * 0.06 + Math.sin(frame * 1.1) * 0.03;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity,
      }}
    >
      {/* Subtle twinkling fairy-light halos */}
      {fairyPoints.map((pt, i) => {
        const glow = 0.28 + 0.34 * (0.5 + 0.5 * Math.sin(frame * 0.11 + pt.phase));
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${pt.x}%`,
              top: `${pt.y}%`,
              width: 34,
              height: 34,
              marginLeft: -17,
              marginTop: -17,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${pt.color} 0%, rgba(255,248,235,0) 70%)`,
              opacity: glow,
              mixBlendMode: 'screen',
            }}
          />
        );
      })}

      {/* Warm CRT glow pulsing gently near Willy's desk */}
      <div
        style={{
          position: 'absolute',
          left: '72%',
          top: '51%',
          width: 240,
          height: 220,
          marginLeft: -120,
          marginTop: -110,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(255, 235, 184, 0.55) 0%, rgba(255, 210, 140, 0) 70%)',
          opacity: crtPulse,
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
};

export const Willy3dAgradecimientoVideo: React.FC<Willy3dAgradecimientoProps> = ({
  enableMusic = true,
}) => {
  ensureWilly3dFontsLoaded();

  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Stage is authored natively in 1080x1920 (9:16) with guaranteed 1:1 central safe zone.
  // In 1:1 (1080x1080), shift the 1080x1920 stage cleanly so Willy (Acto 1) and full room (Acto 2/3) sit dead center!
  const s2Local = frame - WILLY3D_SCENE2_START_FRAME;
  const s3Local = frame - WILLY3D_SCENE3_START_FRAME;

  const cropOffsetY = isPortrait
    ? 0
    : interpolate(
        frame,
        [WILLY3D_SCENE2_START_FRAME, WILLY3D_SCENE2_START_FRAME + 60],
        [-520, -381],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
      );

  // ---------- ACTO 2A: Optical Pull-out through glowing 2000s CRT screen (s2Local = 0 .. 30) ----------
  const pullOutT = interpolate(s2Local, [0, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Webcam dissolves rapidly into the glowing CRT screen center with warm phosphor bloom (zero ghosting)
  const webcamCardScale = interpolate(pullOutT, [0, 1], [1.0, 0.34]);
  const webcamCardTx = interpolate(pullOutT, [0, 1], [0, 175]);
  const webcamCardTy = interpolate(pullOutT, [0, 1], [0, 68]);
  const webcamCardBlur = interpolate(s2Local, [2, 16], [0, 18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const webcamCardOpacity = interpolate(s2Local, [2, 14], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const crtBloomOpacity = interpolate(s2Local, [0, 8, 22], [0, 0.82, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const hudOpacity =
    frame < WILLY3D_SCENE2_START_FRAME
      ? 1
      : interpolate(s2Local, [0, 10], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  // ---------- ACTO 2B: Medium Desk Shot pulling smoothly OUT from the glowing CRT glass (s2Local = 0 .. 122) ----------
  const deskPullRaw = interpolate(s2Local, [0, 52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  // Exponential zoom out from 3.4x (glowing CRT monitor glass fills frame) -> 1.04x -> 0.94x
  const midDeskZoom =
    3.4 * Math.pow(1.04 / 3.4, deskPullRaw) *
    interpolate(s2Local, [52, 118], [1.0, 0.94], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  const midDeskOpacity =
    s2Local < 0
      ? 0
      : interpolate(s2Local, [0, 9, 96, 122], [0, 1, 1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const typingB = isTypingPoseB(frame);

  // ---------- ACTO 2C & ACTO 3: Continuous exponential dolly-out to Full Cardboard Diorama Room ----------
  // Optical zoom curve anchored on Willy's CRT desk (73.5%, 54.5%) pulling smoothly out to 1.00
  const dollyRaw = interpolate(s2Local, [94, WILLY3D_SCENE2_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const startZoom = 2.42;
  const endZoom = 1.0;
  // Exponential zoom curve keeps perceived pull-back velocity velvety smooth from start to finish!
  const opticalDollyScale = startZoom * Math.pow(endZoom / startZoom, dollyRaw);
  // Subtle settling breathe during closing title Acto 3
  const act3SettleScale =
    s3Local > 0
      ? interpolate(s3Local, [0, 135], [1.0, 0.982], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.quad),
        })
      : 1.0;

  const wideRoomScale = opticalDollyScale * act3SettleScale;
  const wideRoomOpacity =
    s2Local < 94
      ? 0
      : interpolate(s2Local, [94, 120], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  // Dynamic background music ducking (gentle lift at intro, tucked softly during speech, joyful swell at pull-out & ending)
  const musicVolume = (f: number): number => {
    const fadeIn = interpolate(f, [0, 14], [0, 1], { extrapolateRight: 'clamp' });
    const fadeOut = interpolate(
      f,
      [WILLY3D_TOTAL_FRAMES - 48, WILLY3D_TOTAL_FRAMES],
      [1, 0],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );
    const duckSpeech = interpolate(
      f,
      [
        WILLY3D_VOICE_START_FRAME - 10,
        WILLY3D_VOICE_START_FRAME + 6,
        WILLY3D_FAREWELL_START_FRAME - 4,
        WILLY3D_FAREWELL_START_FRAME + 22,
        WILLY3D_SCENE2_START_FRAME + 45,
      ],
      [0.36, 0.16, 0.16, 0.34, 0.44],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );
    return fadeIn * fadeOut * duckSpeech;
  };

  // Global gentle opening fade-in from warm dark wood & closing fade-out on last 14 frames
  const masterFade =
    interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' }) *
    interpolate(frame, [WILLY3D_TOTAL_FRAMES - 14, WILLY3D_TOTAL_FRAMES], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: WILLY3D_COLORS.WOOD_DARK,
        overflow: 'hidden',
      }}
    >
      {/* AUDIO LAYERS */}
      {enableMusic && (
        <Audio src={staticFile(WILLY3D_ASSETS.MUSIC)} volume={musicVolume} />
      )}

      {/* Willy's warm tender manly Spanish voiceover */}
      <Sequence from={WILLY3D_VOICE_START_FRAME}>
        <Audio src={staticFile(WILLY3D_ASSETS.VOICE)} volume={1.0} />
      </Sequence>

      {/* Soft 2000s webcam disconnect chime when camera pulls out of monitor */}
      <Sequence from={WILLY3D_SCENE2_START_FRAME - 2} durationInFrames={24}>
        <Audio src={staticFile(WILLY3D_ASSETS.SFX_WEBCAM_OUT)} volume={0.42} />
      </Sequence>

      {/* Gentle retro 2000s beige keyboard clicks while Willy types during pull-out */}
      <Sequence from={WILLY3D_SCENE2_START_FRAME + 26} durationInFrames={250}>
        <Audio
          src={staticFile(WILLY3D_ASSETS.SFX_KEYBOARD)}
          volume={(f) =>
            interpolate(f, [0, 15, 190, 245], [0, 0.42, 0.24, 0.05], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      </Sequence>

      {/* Warm marimba storybook sparkle when closing title appears */}
      <Sequence from={WILLY3D_SCENE3_START_FRAME + 4} durationInFrames={60}>
        <Audio src={staticFile(WILLY3D_ASSETS.SFX_TITLE_MARIMBA)} volume={0.48} />
      </Sequence>

      {/* VISUAL 1080x1920 MASTER STAGE (auto-framed cleanly for both 9:16 and 1:1) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: cropOffsetY,
          width: 1080,
          height: 1920,
          opacity: masterFade,
        }}
      >
        {/* LAYER 1 (Deepest): Full Cardboard Diorama Room (Acto 2C & Acto 3) — both typing poses pre-mounted */}
        {wideRoomOpacity > 0.005 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: wideRoomOpacity,
              transform: `scale(${wideRoomScale})`,
              transformOrigin: '73.5% 54.5%',
              willChange: 'transform',
            }}
          >
            <Img
              src={staticFile(WILLY3D_ASSETS.KF2_WIDE_A)}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
            <Img
              src={staticFile(WILLY3D_ASSETS.KF2_WIDE_B)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                opacity: typingB ? 1 : 0,
              }}
            />
            <DioramaAtmosphere
              frame={frame}
              opacity={interpolate(dollyRaw, [0.35, 0.85], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })}
            />
          </div>
        )}

        {/* LAYER 2: Medium Desk Shot — Willy typing at his glowing 2000s CRT PC + webcam (pre-mounted) */}
        {midDeskOpacity > 0.005 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: midDeskOpacity,
              transform: `scale(${midDeskZoom})`,
              transformOrigin: '69% 54.5%',
              willChange: 'transform',
            }}
          >
            <Img
              src={staticFile(WILLY3D_ASSETS.KF2_MID_A)}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
            <Img
              src={staticFile(WILLY3D_ASSETS.KF2_MID_B)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                opacity: typingB ? 1 : 0,
              }}
            />
          </div>
        )}

        {/* LAYER 3 (Foreground): Acto 1 Webcam Puppet — fluid 30fps stop-motion with bed behind Willy */}
        {(frame < WILLY3D_SCENE2_START_FRAME || webcamCardOpacity > 0.005) && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: frame < WILLY3D_SCENE2_START_FRAME ? 1 : webcamCardOpacity,
              transform:
                frame < WILLY3D_SCENE2_START_FRAME
                  ? undefined
                  : `translate(${webcamCardTx}px, ${webcamCardTy}px) scale(${webcamCardScale})`,
              transformOrigin: '50% 50%',
              filter: s2Local > 0 ? `blur(${webcamCardBlur}px) brightness(${1 + pullOutT * 0.52})` : undefined,
              overflow: 'hidden',
            }}
          >
            <WillyWebcamPuppet frame={frame} isPortrait={isPortrait} />
          </div>
        )}

        {/* Warm golden CRT phosphor bloom bridging the camera pull-out seamlessly */}
        {crtBloomOpacity > 0.005 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              opacity: crtBloomOpacity,
              background:
                'radial-gradient(circle at 69% 54.5%, rgba(255, 245, 214, 0.96) 0%, rgba(255, 232, 178, 0.52) 38%, rgba(255, 220, 150, 0) 76%)',
              mixBlendMode: 'screen',
            }}
          />
        )}
      </div>

      {/* VIEWPORT-ADAPTED RETRO 2000s WEBCAM HUD (fits both 9:16 and 1:1 cleanly) */}
      <RetroWebcamHud
        frame={frame}
        fps={fps}
        isPortrait={isPortrait}
        opacity={hudOpacity * masterFade}
        isClosing={frame >= WILLY3D_SCENE1_FRAMES - 14}
      />

      {/* VIEWPORT-ADAPTED CLOSING TITLE OVERLAY ("Se viene nuestro campamento..." + CAMVER 2027 + Logo Santa Isabel) */}
      {s3Local >= 0 && (
        <div style={{ position: 'absolute', inset: 0, opacity: masterFade }}>
          <ClosingOverlay
            localFrame={s3Local}
            fps={fps}
            isPortrait={isPortrait}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};
