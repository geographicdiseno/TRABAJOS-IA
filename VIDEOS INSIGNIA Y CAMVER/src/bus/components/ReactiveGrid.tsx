import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COLORS, getGridLayout } from '../config/projectConfig';
import { beatPulse } from '../utils/timing';

export interface GridMover {
  x: number;
  y: number;
  radius?: number;
  maxRotateDeg?: number;
  maxShiftPx?: number;
}

export interface ReactiveGridProps {
  revealMode?: 'diagonal' | 'static' | 'shutter';
  revealStartFrame?: number;
  mover?: GridMover | null;
  beatWaveActive?: boolean;
  beatWaveStartFrame?: number;
  beatWaveEndFrame?: number;
  shutterProgress?: number;
  hiddenRows?: readonly number[];
  /** Devuelve el frame local de inicio de la vuelta completa 3D (0->360 deg) para cada celda, o null si no voltea aún. */
  getTileFlipStart?: (row: number, col: number) => number | null;
  flipDuration?: number;
  /** Contenido opcional a mostrar en la cara revelada de la baldosa central al completar media vuelta (>=180 deg). */
  centerTileContent?: React.ReactNode;
  /** Cuando es true, deja el fondo transparente para revelar la escena inferior al abrirse el obturador. */
  transparentBg?: boolean;
}

/**
 * Grilla Swiss responsiva (3x5 en 9:16 y 5x3 en 16:9) de baldosas amarillas (#FFD600)
 * sobre fondo negro (#000000) con líneas nítidas de 6px, soporte para vueltas completas 3D y contenido central.
 */
export const ReactiveGrid: React.FC<ReactiveGridProps> = ({
  revealMode = 'static',
  revealStartFrame = 0,
  mover = null,
  beatWaveActive = false,
  beatWaveStartFrame = 0,
  beatWaveEndFrame = Number.POSITIVE_INFINITY,
  shutterProgress = 0,
  hiddenRows = [],
  getTileFlipStart,
  flipDuration = 44,
  centerTileContent,
  transparentBg = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { cols, rows, lineWidth, centerRow, centerCol, cellW, cellH } =
    getGridLayout(width, height);

  const tiles: React.ReactNode[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const isHidden = hiddenRows.includes(row);
      const isCenterTile = row === centerRow && col === centerCol;
      const cellCenterX = lineWidth + col * (cellW + lineWidth) + cellW * 0.5;
      const cellCenterY = lineWidth + row * (cellH + lineWidth) + cellH * 0.5;

      // 1. Armado diagonal inicial (sin overshoot para conservar las líneas negras de 6px)
      let baseScale = 1;
      let baseOpacity = 1;
      let baseTranslateY = 0;

      if (revealMode === 'diagonal') {
        const diagIndex = col + row;
        const delay = revealStartFrame + diagIndex * 6;
        const s = spring({
          frame: Math.max(0, frame - delay),
          fps,
          config: {
            damping: 18,
            stiffness: 210,
            mass: 0.85,
            overshootClamping: true,
          },
        });
        baseScale = interpolate(s, [0, 1], [0.22, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        baseOpacity = interpolate(s, [0, 0.25], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        baseTranslateY = interpolate(s, [0, 1], [38, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
      }

      // 2. Onda rítmica suave al beat con envolvente limpia al cierre de escena
      let beatScaleDelta = 0;
      let beatRotDelta = 0;
      if (beatWaveActive && frame >= beatWaveStartFrame && frame < beatWaveEndFrame) {
        const phaseOffset = (col + row) * 2;
        const pulse = beatPulse(Math.max(0, frame - phaseOffset), 16);
        const tailEnvelope = Number.isFinite(beatWaveEndFrame)
          ? interpolate(frame, [beatWaveEndFrame - 20, beatWaveEndFrame], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          : 1;
        beatScaleDelta = -0.032 * pulse * tailEnvelope;
        const sign = (col + row) % 2 === 0 ? 1 : -1;
        beatRotDelta = sign * 1.8 * pulse * tailEnvelope;
      }

      // 3. Reacción sutil de proximidad (si está habilitada)
      let reactRot = 0;
      let reactShiftX = 0;
      let reactShiftY = 0;
      let reactScaleDelta = 0;

      if (mover) {
        const radius = mover.radius ?? 460;
        const maxRot = mover.maxRotateDeg ?? 8;
        const maxShift = mover.maxShiftPx ?? 10;
        const dx = cellCenterX - mover.x;
        const dy = cellCenterY - mover.y;
        const dist = Math.hypot(dx, dy);

        if (dist < radius) {
          const norm = 1 - dist / radius;
          const influence = Math.pow(norm, 1.4);
          const dirX = dist > 1 ? dx / dist : 0;
          const dirY = dist > 1 ? dy / dist : 0;
          const torqueSign = (col + row) % 2 === 0 ? 1 : -1;

          reactRot = (dirX * 0.65 + torqueSign * 0.35) * maxRot * influence;
          reactShiftX = dirX * maxShift * influence;
          reactShiftY = dirY * maxShift * influence;
          reactScaleDelta = -0.04 * influence;
        }
      }

      // 4. Vuelta completa en 3D (rotateY: 0 -> 360deg) tras el paso del bus
      const flipStart = getTileFlipStart ? getTileFlipStart(row, col) : null;
      let flipDeg = 0;
      let flipBrightness = 1;
      if (flipStart !== null && frame >= flipStart) {
        const flipLocal = frame - flipStart;
        flipDeg = interpolate(flipLocal, [0, flipDuration], [0, 360], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(0.36, 0.12, 0.22, 1),
        });
        // Sombreado sutil cuando la cara gira oblicua respecto a la luz frontal
        const cosAngle = Math.abs(Math.cos((flipDeg * Math.PI) / 180));
        flipBrightness = 0.72 + 0.28 * cosAngle;
      }
      const showCenterReveal = isCenterTile && Boolean(centerTileContent) && flipDeg >= 180;

      // 5. Obturador mecánico opcional
      let shutterScale = 1;
      let shutterRot = 0;
      let shutterShiftX = 0;
      let shutterShiftY = 0;
      let shutterOpacity = 1;

      if (shutterProgress > 0) {
        const eased = Easing.bezier(0.76, 0, 0.24, 1)(
          Math.min(1, Math.max(0, shutterProgress)),
        );
        const colNorm = col - centerCol;
        const rowNorm = row - centerRow;
        shutterShiftX = colNorm * 390 * eased;
        shutterShiftY =
          (rowNorm === 0 ? (col === centerCol ? -520 : 0) : rowNorm * 310) * eased;
        shutterRot = (colNorm * 22 + rowNorm * 9) * eased;
        shutterScale = interpolate(eased, [0, 1], [1, 0.32]);
        shutterOpacity = interpolate(eased, [0.45, 1], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
      }

      const finalScale = Math.max(
        0,
        (baseScale + beatScaleDelta + reactScaleDelta) * shutterScale,
      );
      const finalRot = beatRotDelta + reactRot + shutterRot;
      const finalX = reactShiftX + shutterShiftX;
      const finalY = baseTranslateY + reactShiftY + shutterShiftY;
      const finalOpacity = isHidden ? 0 : baseOpacity * shutterOpacity;

      tiles.push(
        <div
          key={`tile-${row}-${col}`}
          style={{
            width: '100%',
            height: '100%',
            perspective: '1100px',
            opacity: finalOpacity < 0.999 ? finalOpacity : undefined,
            transform: `translate3d(${finalX}px, ${finalY}px, 0) scale(${finalScale}) rotate(${finalRot}deg)`,
            transformOrigin: 'center center',
            willChange: 'transform, opacity',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              transformStyle: 'preserve-3d',
              transform: `rotateY(${flipDeg}deg)`,
            }}
          >
            {/* Cara frontal amarilla (#FFD600); al superar 180 deg en la celda central revela el logo Santa */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: COLORS.heroYellow,
                filter: flipBrightness < 0.999 ? `brightness(${flipBrightness.toFixed(3)})` : undefined,
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {showCenterReveal ? centerTileContent : null}
            </div>

            {/* Cara posterior (visible entre 90 deg y 270 deg para evidenciar la vuelta completa) */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: '#0E0E0E',
                border: `4px solid ${COLORS.heroYellow}`,
                boxSizing: 'border-box',
                filter: flipBrightness < 0.999 ? `brightness(${flipBrightness.toFixed(3)})` : undefined,
                transform: 'rotateY(180deg)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
            />
          </div>
        </div>,
      );
    }
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: transparentBg ? 'transparent' : COLORS.black,
        padding: lineWidth,
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        gap: lineWidth,
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {tiles}
    </AbsoluteFill>
  );
};
