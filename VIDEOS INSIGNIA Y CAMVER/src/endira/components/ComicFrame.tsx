import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ENDIRA_COLORS } from '../config/endiraConfig';

export interface ComicFrameProps {
  children: React.ReactNode;
  /** Color interior de la viñeta (siempre blanco / blanco papel limpio) */
  panelBg?: string;
  /** Muestra la línea de suelo cómic y franja inferior suave */
  showGround?: boolean;
  /** Altura de la franja de piso desde el borde inferior de la viñeta (en px a 1080/1920) */
  groundHeight?: number;
  groundFill?: string;
  /** Intensidad de líneas de acción radiales limpias en el fondo (0 = sin líneas) */
  actionLinesOpacity?: number;
  actionLinesColor?: string;
  actionLinesDense?: boolean;
  /** Rotación sutil de entrada de la viñeta (en grados) para dinamismo entre cortes */
  entryTiltDeg?: number;
  /** Acento extra en el marco en escena clímax */
  climaxAccent?: boolean;
  /** Desactiva el micro-slam de entrada (0.955 -> 1) para empalmes continuos entre escenas */
  disableEntrySlam?: boolean;
}

/**
 * Cuadro de cómic pantalla completa 100% limpio (sin etiquetas ni pills),
 * construido sobre fondo blanco (#FFFFFF) con marco de tinta negra gruesa
 * y sombra dura desplazada estilo cómic editorial.
 */
export const ComicFrame: React.FC<ComicFrameProps> = ({
  children,
  panelBg = ENDIRA_COLORS.panelBg,
  showGround = true,
  groundHeight,
  groundFill = ENDIRA_COLORS.groundFill,
  actionLinesOpacity = 0.06,
  actionLinesColor = ENDIRA_COLORS.inkBlack,
  actionLinesDense = false,
  entryTiltDeg = 0,
  climaxAccent = false,
  disableEntrySlam = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isLandscape = width > height;

  // Entrada elástica de viñeta sin partir desde scale(0)
  const slam = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 280, mass: 0.72 },
  });
  const panelScale = disableEntrySlam ? 1 : interpolate(slam, [0, 1], [0.955, 1]);
  const panelTilt = disableEntrySlam ? 0 : interpolate(slam, [0, 1], [entryTiltDeg, 0]);

  const outerPad = isLandscape ? 32 : 34;
  const borderWidth = isLandscape ? 11 : 13;
  const shadowOffset = isLandscape ? 12 : 14;
  const computedGroundH =
    groundHeight ?? (isLandscape ? 128 : 264);

  // Líneas de acción radiales limpias con rotación muy lenta y viva
  const lineCount = actionLinesDense ? 40 : 22;
  const cx = width * 0.5;
  const cy = isLandscape ? height * 0.52 : height * 0.56;
  const maxR = Math.hypot(width, height) * 0.85;
  const rotAnim = frame * (actionLinesDense ? 0.14 : 0.06);

  const speedLines: React.ReactNode[] = [];
  if (actionLinesOpacity > 0.001) {
    for (let i = 0; i < lineCount; i++) {
      const angle = ((i * 360) / lineCount) * (Math.PI / 180);
      const innerR =
        (isLandscape ? 340 : 390) + (i % 3) * (actionLinesDense ? 48 : 65);
      const x1 = cx + Math.cos(angle) * innerR;
      const y1 = cy + Math.sin(angle) * innerR;
      const x2 = cx + Math.cos(angle) * maxR;
      const y2 = cy + Math.sin(angle) * maxR;
      const strokeW = actionLinesDense ? (i % 2 === 0 ? 5.5 : 3.2) : 3.2;
      speedLines.push(
        <line
          key={`sl-${i}`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={actionLinesColor}
          strokeWidth={strokeW}
          strokeLinecap="round"
        />,
      );
    }
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: ENDIRA_COLORS.pageWhite,
        padding: outerPad,
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Viñeta cómic pantalla completa */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          backgroundColor: panelBg,
          border: `${borderWidth}px solid ${ENDIRA_COLORS.pureBlack}`,
          borderRadius: 10,
          boxShadow: climaxAccent
            ? `${shadowOffset}px ${shadowOffset}px 0 ${ENDIRA_COLORS.pureBlack}, 0 0 0 6px ${ENDIRA_COLORS.heroYellow}`
            : `${shadowOffset}px ${shadowOffset}px 0 ${ENDIRA_COLORS.pureBlack}`,
          overflow: 'hidden',
          boxSizing: 'border-box',
          transform: `scale(${panelScale}) rotate(${panelTilt}deg)`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
      >
        {/* Líneas cinéticas radiales limpias (cero puntos halftone) */}
        {actionLinesOpacity > 0.001 ? (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: actionLinesOpacity,
              pointerEvents: 'none',
              zIndex: 2,
            }}
          >
            <g transform={`rotate(${rotAnim} ${cx} ${cy})`}>{speedLines}</g>
          </svg>
        ) : null}

        {/* Piso cómic limpio */}
        {showGround ? (
          <>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: computedGroundH,
                background: `linear-gradient(180deg, ${groundFill} 0%, ${ENDIRA_COLORS.pageWhite} 100%)`,
                zIndex: 4,
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: -12,
                right: -12,
                bottom: computedGroundH - 4,
                height: isLandscape ? 7 : 8,
                backgroundColor: ENDIRA_COLORS.inkBlack,
                zIndex: 14,
                pointerEvents: 'none',
              }}
            />
          </>
        ) : null}

        {/* Contenido de la escena */}
        {children}

        {/* Borde interior sutil para acabado editorial impreso */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 48,
            boxShadow: 'inset 0 0 60px rgba(0, 0, 0, 0.045)',
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
