import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { STOMP_BEZIER } from '../config/beatMap';
import {
  BrandColorHex,
  COLORS,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

export interface DiagonalSliceTextProps {
  readonly text: string;
  readonly fontSize?: number;
  readonly upperColor?: BrandColorHex;
  readonly lowerColor?: BrandColorHex;
  readonly lockFrame?: number;
  readonly initialOffsetPx?: number;
  readonly slashHighlightColor?: BrandColorHex;
}

export const DiagonalSliceText: React.FC<DiagonalSliceTextProps> = ({
  text,
  fontSize = 230,
  upperColor = COLORS.LIME,
  lowerColor = COLORS.INK,
  lockFrame = 12,
  initialOffsetPx = 180,
  slashHighlightColor = COLORS.LIME,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale } = getLayoutMetrics(width, height);

  const effectiveFontSize = Math.round(fontSize * scale);

  // Offset seguro para que las letras extremas ('C' y '7') jamás se corten
  const safeInitialOffset = Math.min(initialOffsetPx, width * 0.05);

  const slideOffset =
    frame >= lockFrame
      ? 0
      : interpolate(frame, [0, lockFrame], [safeInitialOffset, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: STOMP_BEZIER,
        });

  const blurAmount =
    frame >= lockFrame
      ? 0
      : interpolate(frame, [0, lockFrame], [12, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const sharedTextStyle: React.CSSProperties = {
    fontFamily: FONTS.DISPLAY,
    fontWeight: 800,
    fontSize: effectiveFontSize,
    lineHeight: 0.82,
    letterSpacing: '-0.05em',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    userSelect: 'none',
    filter: blurAmount > 0.3 ? `blur(${blurAmount.toFixed(1)}px)` : 'none',
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Upper-Left Diagonal Half */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          clipPath: 'polygon(0% 0%, 62% 0%, 38% 100%, 0% 100%)',
          transform: `translate3d(${-slideOffset}px, ${-slideOffset * 0.25}px, 0)`,
        }}
      >
        <div style={{ ...sharedTextStyle, color: upperColor }}>{text}</div>
      </div>

      {/* Lower-Right Diagonal Half */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          clipPath: 'polygon(62% 0%, 100% 0%, 100% 100%, 38% 100%)',
          transform: `translate3d(${slideOffset}px, ${slideOffset * 0.25}px, 0)`,
        }}
      >
        <div style={{ ...sharedTextStyle, color: lowerColor }}>{text}</div>
      </div>

      {/* Diagonal Razor Cut Line */}
      {slideOffset > 1 && (
        <div
          style={{
            position: 'absolute',
            width: 4,
            height: '140%',
            backgroundColor: slashHighlightColor,
            transform: 'rotate(26deg)',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};
