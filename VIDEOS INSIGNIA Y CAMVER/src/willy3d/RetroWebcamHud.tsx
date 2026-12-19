import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { WILLY3D_COLORS, WILLY3D_FONTS } from './willy3dAssets';

interface RetroWebcamHudProps {
  readonly frame: number;
  readonly fps: number;
  readonly isPortrait: boolean;
  readonly opacity: number;
  readonly isClosing?: boolean;
}

const formatTimecode = (frame: number, fps: number): string => {
  const totalSec = Math.max(0, Math.floor(frame / fps));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const f = Math.max(0, Math.floor(frame % fps));
  return `00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
};

/**
 * Marco sutil estilo cámara web años 2000 (● REC, código de tiempo, esquinas finas y scanlines muy suaves).
 * Pensado para dejar a Willy 100% limpio al centro y desvanecerse justo al salir de la pantalla CRT.
 */
export const RetroWebcamHud: React.FC<RetroWebcamHudProps> = ({
  frame,
  fps,
  isPortrait,
  opacity,
  isClosing = false,
}) => {
  if (opacity <= 0.005) {
    return null;
  }

  const blinkOn = Math.floor(frame / 15) % 2 === 0;
  const padX = isPortrait ? 44 : 40;
  const padTop = isPortrait ? 86 : 36;
  const padBottom = isPortrait ? 92 : 36;
  const cornerLen = isPortrait ? 34 : 30;
  const cornerBorder = '2.5px solid rgba(255, 248, 235, 0.58)';

  const recDotOpacity = isClosing ? 0.25 : blinkOn ? 1 : 0.28;
  const scanlineShift = (frame * 1.2) % 8;

  // Gentle CRT opening fade-in over first 10 frames
  const introAlpha = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const finalOpacity = opacity * introAlpha;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        opacity: finalOpacity,
      }}
    >
      {/* Ultra-subtle 2000s webcam scanlines */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.11) 0px, rgba(0,0,0,0.11) 1px, transparent 1px, transparent 4px)',
          backgroundPosition: `0px ${scanlineShift}px`,
          opacity: 0.26,
        }}
      />

      {/* Soft optical webcam lens vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 56%, rgba(16, 10, 6, 0.36) 100%)',
        }}
      />

      {/* 4 Viewfinder corner brackets */}
      <div
        style={{
          position: 'absolute',
          top: padTop,
          left: padX,
          width: cornerLen,
          height: cornerLen,
          borderTop: cornerBorder,
          borderLeft: cornerBorder,
          borderTopLeftRadius: 4,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: padTop,
          right: padX,
          width: cornerLen,
          height: cornerLen,
          borderTop: cornerBorder,
          borderRight: cornerBorder,
          borderTopRightRadius: 4,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: padBottom,
          left: padX,
          width: cornerLen,
          height: cornerLen,
          borderBottom: cornerBorder,
          borderLeft: cornerBorder,
          borderBottomLeftRadius: 4,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: padBottom,
          right: padX,
          width: cornerLen,
          height: cornerLen,
          borderBottom: cornerBorder,
          borderRight: cornerBorder,
          borderBottomRightRadius: 4,
        }}
      />

      {/* Top-left REC pill */}
      <div
        style={{
          position: 'absolute',
          top: padTop + 14,
          left: padX + 18,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '7px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(18, 12, 8, 0.56)',
          border: '1px solid rgba(255, 248, 235, 0.22)',
          backdropFilter: 'blur(4px)',
        }}
      >
        <div
          style={{
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: WILLY3D_COLORS.REC_RED,
            boxShadow: `0 0 10px ${WILLY3D_COLORS.REC_RED}`,
            opacity: recDotOpacity,
          }}
        />
        <span
          style={{
            fontFamily: WILLY3D_FONTS.MONO,
            fontWeight: 700,
            fontSize: 18,
            letterSpacing: '0.12em',
            color: WILLY3D_COLORS.CREAM,
          }}
        >
          {isClosing ? 'END' : 'REC'}
        </span>
      </div>

      {/* Top-right retro webcam label */}
      <div
        style={{
          position: 'absolute',
          top: padTop + 14,
          right: padX + 18,
          padding: '7px 14px',
          borderRadius: 6,
          backgroundColor: 'rgba(18, 12, 8, 0.50)',
          border: '1px solid rgba(255, 248, 235, 0.18)',
        }}
      >
        <span
          style={{
            fontFamily: WILLY3D_FONTS.MONO,
            fontWeight: 700,
            fontSize: 16,
            letterSpacing: '0.08em',
            color: 'rgba(255, 248, 235, 0.88)',
          }}
        >
          WEBCAM · 2000s
        </span>
      </div>

      {/* Bottom-left timecode */}
      <div
        style={{
          position: 'absolute',
          bottom: padBottom + 14,
          left: padX + 18,
          padding: '5px 12px',
          borderRadius: 5,
          backgroundColor: 'rgba(18, 12, 8, 0.48)',
        }}
      >
        <span
          style={{
            fontFamily: WILLY3D_FONTS.MONO,
            fontWeight: 700,
            fontSize: 16,
            letterSpacing: '0.08em',
            color: 'rgba(255, 248, 235, 0.84)',
          }}
        >
          {formatTimecode(frame, fps)}
        </span>
      </div>

      {/* Bottom-right audio signal indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: padBottom + 14,
          right: padX + 18,
          padding: '5px 12px',
          borderRadius: 5,
          backgroundColor: 'rgba(18, 12, 8, 0.48)',
        }}
      >
        <span
          style={{
            fontFamily: WILLY3D_FONTS.MONO,
            fontWeight: 400,
            fontSize: 15,
            letterSpacing: '0.06em',
            color: 'rgba(255, 248, 235, 0.78)',
          }}
        >
          320×240 · MIC ON
        </span>
      </div>
    </AbsoluteFill>
  );
};
