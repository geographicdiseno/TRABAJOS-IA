import React, { useId } from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraRig } from '../components/CameraRig';
import { ReactiveGrid } from '../components/ReactiveGrid';
import { SmartAsset } from '../components/SmartAsset';
import {
  ASSETS,
  COLORS,
  SCENE_DURATIONS,
  getGridLayout,
} from '../config/projectConfig';

const BUS_PASS_END = 136;
const FLIP_DURATION = 44;

// Frame en que la estela del bus activa el giro 3D de cada columna (adaptado a 3 cols en 9:16 o 5 cols en 16:9)
const getColFlipBaseFrame = (col: number, cols: number): number => {
  if (cols === 5) {
    return 46 + col * 16; // 46, 62, 78 (centro), 94, 110
  }
  return 58 + col * 24; // 58, 82 (centro), 106
};

/**
 * Escena 2 (120–360f | 0:02.0–0:06.0):
 * Cruce fluido de bus-top.png desde arriba sobre la grilla amarilla (responsiva 9:16 y 16:9).
 * Al ir pasando, cada baldosa realiza una vuelta completa 3D (360 deg)
 * y la baldosa central revela el logo Santa directamente sobre el amarillo.
 */
export const Scene02_TopDownPass: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const dur = SCENE_DURATIONS.s2;
  const sweepId = `center-santa-sweep-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const { isLandscape, cols, centerRow, cellW, cellH } = getGridLayout(width, height);

  const busDisplayW = isLandscape ? 1040 : 940;
  const busDisplayH = isLandscape ? 236 : 216;
  const startX = -busDisplayW * 0.6;
  const endX = width + busDisplayW * 0.62;

  // Trayectoria fluida continua sin frenazos ni saltos (entrada izquierda -> salida derecha)
  const busX = interpolate(frame, [0, BUS_PASS_END], [startX, endX], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.28, 0.05, 0.25, 0.95),
  });

  const busY = height * 0.5;

  // Respiración de cámara suave acompañando el paso del bus y estabilizando el logo
  const camZoom = interpolate(frame, [0, 88, 170, dur], [1.0, 1.022, 1.008, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Destello diagonal elegante en la baldosa central tras completar su vuelta (frames 130..190)
  const sweepPos = interpolate(frame, [130, 190], [-60, 170], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const sweepOpacity = interpolate(frame, [130, 145, 175, 190], [0, 0.85, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const centerRevealPop = interpolate(frame, [104, 130], [0.92, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const busVisible = frame <= BUS_PASS_END;
  const logoSize = Math.round(Math.min(cellW, cellH) * 0.79);

  const centerSantaBadge = (
    <div
      style={{
        position: 'relative',
        width: logoSize,
        height: logoSize,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `scale(${centerRevealPop})`,
        overflow: 'hidden',
      }}
    >
      <SmartAsset
        src={ASSETS.logoScout.src}
        fallbackType="logo-scout"
        flipX={ASSETS.logoScout.flipX}
        scale={ASSETS.logoScout.scale}
        offsetX={ASSETS.logoScout.offsetX}
        offsetY={ASSETS.logoScout.offsetY}
        width="100%"
        height="100%"
      />

      <svg
        viewBox="0 0 100 100"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: sweepOpacity,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      >
        <defs>
          <linearGradient
            id={sweepId}
            x1={`${sweepPos - 35}%`}
            y1={`${sweepPos - 35}%`}
            x2={`${sweepPos + 35}%`}
            y2={`${sweepPos + 35}%`}
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="45%" stopColor={COLORS.heroYellow} stopOpacity="0.25" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="55%" stopColor={COLORS.heroYellow} stopOpacity="0.25" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="49" fill={`url(#${sweepId})`} />
      </svg>
    </div>
  );

  return (
    <CameraRig zoom={camZoom}>
      <ReactiveGrid
        revealMode="static"
        flipDuration={FLIP_DURATION}
        getTileFlipStart={(row, col) =>
          getColFlipBaseFrame(col, cols) + Math.abs(row - centerRow) * 5
        }
        centerTileContent={centerSantaBadge}
      />

      {/* Bus cenital sobre el plano de la grilla con doble sombra realista */}
      {busVisible ? (
        <div
          style={{
            position: 'absolute',
            left: busX - busDisplayW * 0.5,
            top: busY - busDisplayH * 0.5,
            width: busDisplayW,
            height: busDisplayH,
            zIndex: 20,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: '12% 4%',
              borderRadius: 56,
              background: 'rgba(0, 0, 0, 0.42)',
              transform: 'translate(22px, 34px) scale(1.02)',
              filter: 'blur(24px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: '18% 7%',
              borderRadius: 42,
              background: 'rgba(0, 0, 0, 0.72)',
              transform: 'translate(5px, 10px)',
              filter: 'blur(8px)',
            }}
          />
          <SmartAsset
            src={ASSETS.busTop.src}
            fallbackType="bus-top"
            flipX={ASSETS.busTop.flipX}
            scale={ASSETS.busTop.scale}
            offsetX={ASSETS.busTop.offsetX}
            offsetY={ASSETS.busTop.offsetY}
            width="100%"
            height="100%"
            style={{ position: 'relative', zIndex: 2 }}
          />
        </div>
      ) : null}
    </CameraRig>
  );
};
