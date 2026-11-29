import React, { useId } from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  ASSET_PATHS,
  BrandColorHex,
  COLORS,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';
import { SafeMediaAsset } from './SafeMediaAsset';
import { CleanOutlineText } from './ui';

export type KineticMaskMode =
  | 'video-mask'
  | 'solid-fill'
  | 'outline-only'
  | 'inverted-cutout';

export interface KineticTextMaskProps {
  readonly text: string | readonly string[];
  readonly mode: KineticMaskMode;
  readonly fontSize?: number;
  readonly imageSrc?: string;
  readonly fallbackLabel?: string;
  readonly fillColor?: BrandColorHex;
  readonly strokeColor?: BrandColorHex;
  readonly strokeWidth?: number;
  readonly cutoutBgColor?: BrandColorHex;
  readonly zoomDurationFrames?: number;
  readonly letterSpacing?: string;
  readonly lineHeight?: number;
  readonly textAlign?: 'center' | 'left' | 'right';
  readonly preserveColor?: boolean;
  readonly style?: React.CSSProperties;
}

export const KineticTextMask: React.FC<KineticTextMaskProps> = ({
  text,
  mode,
  fontSize = 420,
  imageSrc = ASSET_PATHS.HERO_SCOUT,
  fallbackLabel = 'CAMVER 2027',
  fillColor = COLORS.LIME,
  strokeColor = COLORS.PAPER,
  strokeWidth = 4,
  cutoutBgColor = COLORS.INK,
  zoomDurationFrames = 36,
  letterSpacing = '-0.05em',
  lineHeight = 0.82,
  textAlign = 'center',
  preserveColor = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale: layoutScale } = getLayoutMetrics(width, height);
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const lines = Array.isArray(text) ? text : [text];
  const effectiveFontSize = Math.round(fontSize * layoutScale);
  const lineGap = effectiveFontSize * lineHeight;

  const zoomScale = interpolate(
    frame,
    [0, Math.max(6, zoomDurationFrames)],
    [1.0, 1.15],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  const anchorX =
    textAlign === 'left'
      ? width * 0.06
      : textAlign === 'right'
        ? width * 0.94
        : width * 0.5;

  const textAnchor =
    textAlign === 'left'
      ? 'start'
      : textAlign === 'right'
        ? 'end'
        : 'middle';

  const totalBlockHeight = (lines.length - 1) * lineGap;
  const startY = height * 0.5 - totalBlockHeight * 0.5;

  if (mode === 'outline-only') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          pointerEvents: 'none',
          ...style,
        }}
      >
        <CleanOutlineText
          lines={lines}
          fontSize={effectiveFontSize}
          strokeColor={strokeColor}
          strokeWidth={strokeWidth}
          lineHeight={lineHeight}
          letterSpacing={letterSpacing}
          textAlign={textAlign}
        />
      </div>
    );
  }

  if (mode === 'solid-fill') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems:
            textAlign === 'left'
              ? 'flex-start'
              : textAlign === 'right'
                ? 'flex-end'
                : 'center',
          padding: textAlign === 'center' ? 0 : '0 6%',
          boxSizing: 'border-box',
          pointerEvents: 'none',
          ...style,
        }}
      >
        {lines.map((line, idx) => (
          <div
            key={`${line}-${idx}`}
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: effectiveFontSize,
              lineHeight,
              letterSpacing,
              textTransform: 'uppercase',
              color: fillColor,
              whiteSpace: 'nowrap',
              userSelect: 'none',
            }}
          >
            {line}
          </div>
        ))}
      </div>
    );
  }

  const maskId = `kinetic-mask-${rawId}-${mode}`;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        ...style,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      >
        <defs>
          <mask id={maskId}>
            <rect
              x={0}
              y={0}
              width={width}
              height={height}
              fill={mode === 'video-mask' ? 'black' : 'white'}
            />
            {lines.map((line, idx) => (
              <text
                key={`${line}-${idx}`}
                x={anchorX}
                y={startY + idx * lineGap}
                textAnchor={textAnchor}
                dominantBaseline="central"
                fill={mode === 'video-mask' ? 'white' : 'black'}
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: 800,
                  fontSize: effectiveFontSize,
                  letterSpacing,
                  textTransform: 'uppercase',
                }}
              >
                {line}
              </text>
            ))}
          </mask>
        </defs>

        {mode === 'video-mask' ? (
          <g mask={`url(#${maskId})`}>
            <foreignObject x={0} y={0} width={width} height={height}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  transform: `scale(${zoomScale})`,
                  transformOrigin: 'center center',
                }}
              >
                <SafeMediaAsset
                  srcPath={imageSrc}
                  fallbackLabel={fallbackLabel}
                  preserveColor={preserveColor}
                />
              </div>
            </foreignObject>
          </g>
        ) : (
          <>
            <foreignObject x={0} y={0} width={width} height={height}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  transform: `scale(${zoomScale})`,
                  transformOrigin: 'center center',
                }}
              >
                <SafeMediaAsset
                  srcPath={imageSrc}
                  fallbackLabel={fallbackLabel}
                  preserveColor={preserveColor}
                />
              </div>
            </foreignObject>
            <rect
              x={0}
              y={0}
              width={width}
              height={height}
              fill={cutoutBgColor}
              mask={`url(#${maskId})`}
            />
          </>
        )}
      </svg>

      {mode === 'inverted-cutout' && (
        <CleanOutlineText
          lines={lines}
          fontSize={effectiveFontSize}
          strokeColor={strokeColor}
          strokeWidth={strokeWidth}
          lineHeight={lineHeight}
          letterSpacing={letterSpacing}
          textAlign={textAlign}
        />
      )}
    </div>
  );
};
