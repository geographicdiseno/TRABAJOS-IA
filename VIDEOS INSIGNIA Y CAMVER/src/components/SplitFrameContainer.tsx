import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { STOMP_BEZIER } from '../config/beatMap';
import { BrandColorHex, COLORS, getLayoutMetrics } from '../config/theme';

export interface SplitFrameContainerProps {
  readonly columns?: 1 | 2 | 3;
  readonly letterboxHeightPx?: number;
  readonly animateLetterbox?: boolean;
  readonly letterboxColor?: BrandColorHex;
  readonly columnOffsetsPx?: readonly number[];
  readonly dividerColor?: BrandColorHex;
  readonly dividerWidthPx?: number;
  readonly renderColumn?: (columnIndex: number) => React.ReactNode;
  readonly children?: React.ReactNode;
  readonly style?: React.CSSProperties;
}

export const SplitFrameContainer: React.FC<SplitFrameContainerProps> = ({
  columns = 1,
  letterboxHeightPx = 68,
  animateLetterbox = false,
  letterboxColor = COLORS.INK,
  columnOffsetsPx = [0, 0, 0],
  dividerColor = COLORS.INK,
  dividerWidthPx = 4,
  renderColumn,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { isPortrait } = getLayoutMetrics(width, height);

  const currentBarHeight = animateLetterbox
    ? interpolate(frame, [0, 5], [0, letterboxHeightPx], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: STOMP_BEZIER,
      })
    : letterboxHeightPx;

  const colIndices = Array.from({ length: columns }, (_, i) => i);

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
      {/* Columns Grid */}
      {columns > 1 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            gridTemplateColumns: isPortrait
              ? '1fr'
              : `repeat(${columns}, 1fr)`,
            gridTemplateRows: isPortrait
              ? `repeat(${columns}, 1fr)`
              : '1fr',
          }}
        >
          {colIndices.map((colIdx) => {
            const offset = columnOffsetsPx[colIdx] ?? 0;
            const isLast = colIdx === columns - 1;
            return (
              <div
                key={`split-col-${colIdx}`}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  overflow: 'hidden',
                  borderRight:
                    !isPortrait && !isLast
                      ? `${dividerWidthPx}px solid ${dividerColor}`
                      : 'none',
                  borderBottom:
                    isPortrait && !isLast
                      ? `${dividerWidthPx}px solid ${dividerColor}`
                      : 'none',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    transform: isPortrait
                      ? `translateY(${offset}px)`
                      : `translateX(${offset}px)`,
                  }}
                >
                  {renderColumn ? renderColumn(colIdx) : children}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ position: 'absolute', inset: 0 }}>{children}</div>
      )}

      {/* Top Letterbox Bar */}
      {currentBarHeight > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: currentBarHeight,
            backgroundColor: letterboxColor,
            zIndex: 45,
          }}
        />
      )}

      {/* Bottom Letterbox Bar */}
      {currentBarHeight > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: currentBarHeight,
            backgroundColor: letterboxColor,
            zIndex: 45,
          }}
        />
      )}
    </div>
  );
};

