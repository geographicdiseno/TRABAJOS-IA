import React, { useId } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { BEAT_CONFIG } from '../config/beatMap';
import {
  BrandColorHex,
  COLORS,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

export interface StackedSyllableStompProps {
  readonly lines: readonly string[];
  readonly stepFrames?: number;
  readonly fontSize?: number;
  readonly invertAtFrame?: number;
  readonly align?: 'center' | 'left' | 'right';
  readonly primaryFill?: BrandColorHex;
  readonly secondaryFill?: BrandColorHex;
  readonly outlineColor?: BrandColorHex;
  readonly style?: React.CSSProperties;
}

type SyllableVisualStyle = 'red-fill' | 'white-fill' | 'outline';

const VISUAL_SEQUENCE: readonly SyllableVisualStyle[] = [
  'red-fill',
  'white-fill',
  'outline',
];

export const StackedSyllableStomp: React.FC<StackedSyllableStompProps> = ({
  lines,
  stepFrames = BEAT_CONFIG.SYLLABLE_STOMP_FRAMES,
  fontSize = 230,
  invertAtFrame,
  align = 'center',
  primaryFill = COLORS.LIME,
  secondaryFill = COLORS.PAPER,
  outlineColor = COLORS.PAPER,
  style,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale } = getLayoutMetrics(width, height);
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const isInverted =
    invertAtFrame !== undefined && frame >= invertAtFrame;
  const effectiveFontSize = Math.round(fontSize * scale);
  const rowHeight = Math.round(effectiveFontSize * 0.84);
  const rowWidth = Math.round(effectiveFontSize * 2.3);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems:
          align === 'left'
            ? 'flex-start'
            : align === 'right'
              ? 'flex-end'
              : 'center',
        gap: Math.round(effectiveFontSize * 0.02),
        pointerEvents: 'none',
        ...style,
      }}
    >
      {lines.map((syllable, index) => {
        const triggerFrame = index * stepFrames;
        const isVisible = frame >= triggerFrame;
        if (!isVisible) {
          return (
            <div
              key={`${syllable}-${index}`}
              style={{
                height: rowHeight,
                visibility: 'hidden',
              }}
            >
              {syllable}
            </div>
          );
        }

        const stompTicksSinceAppear = Math.floor(
          (frame - triggerFrame) / stepFrames
        );
        const modeIndex = (index + stompTicksSinceAppear) % VISUAL_SEQUENCE.length;
        const activeStyle = VISUAL_SEQUENCE[modeIndex];

        if (!isInverted && activeStyle === 'outline') {
          const maskId = `stomp-outline-${rawId}-${index}`;
          const textStyle: React.CSSProperties = {
            fontFamily: FONTS.DISPLAY,
            fontWeight: 800,
            fontSize: effectiveFontSize,
            letterSpacing: '-0.05em',
            textTransform: 'uppercase',
          };
          return (
            <div
              key={`${syllable}-${index}`}
              style={{
                width: rowWidth,
                height: rowHeight,
                position: 'relative',
              }}
            >
              <svg
                width={rowWidth}
                height={rowHeight}
                viewBox={`0 0 ${rowWidth} ${rowHeight}`}
                style={{ overflow: 'visible', display: 'block' }}
              >
                <defs>
                  <mask id={maskId}>
                    <rect
                      x={-40}
                      y={-40}
                      width={rowWidth + 80}
                      height={rowHeight + 80}
                      fill="black"
                    />
                    <text
                      x="50%"
                      y="52%"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="white"
                      stroke="white"
                      strokeWidth={7}
                      strokeLinejoin="round"
                      style={textStyle}
                    >
                      {syllable}
                    </text>
                    <text
                      x="50%"
                      y="52%"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="black"
                      stroke="none"
                      style={textStyle}
                    >
                      {syllable}
                    </text>
                  </mask>
                </defs>
                <rect
                  x={-40}
                  y={-40}
                  width={rowWidth + 80}
                  height={rowHeight + 80}
                  fill={outlineColor}
                  mask={`url(#${maskId})`}
                />
              </svg>
            </div>
          );
        }

        const boxBackground = isInverted
          ? index % 2 === 0
            ? COLORS.PAPER
            : COLORS.LIME
          : 'transparent';
        const textColor = isInverted
          ? COLORS.INK
          : activeStyle === 'red-fill'
            ? primaryFill
            : secondaryFill;

        return (
          <div
            key={`${syllable}-${index}`}
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: effectiveFontSize,
              lineHeight: 0.84,
              letterSpacing: '-0.05em',
              textTransform: 'uppercase',
              color: textColor,
              backgroundColor: boxBackground,
              padding: isInverted ? '4px 20px' : '0px',
              whiteSpace: 'nowrap',
              userSelect: 'none',
            }}
          >
            {syllable}
          </div>
        );
      })}
    </div>
  );
};
