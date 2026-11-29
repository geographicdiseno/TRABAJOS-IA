import React, { useId } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { PROJECT_CONFIG } from '../config/projectConfig';

export interface PostProcessingProps {
  children: React.ReactNode;
}

/**
 * Capa de acabado cinematográfico 100% nativa:
 * - Grade sutil de contraste y saturación
 * - Film Grain animado SVG (cambia seed cada 2 frames al 3.5% overlay)
 * - Viñeta radial suave en bordes
 * - CameraMotionBlur condicional vía PROJECT_CONFIG.flags.highQualityFX
 */
export const PostProcessing: React.FC<PostProcessingProps> = ({ children }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const filterId = `bus-grain-${rawId}`;
  const grainSeed = Math.floor(frame / 2) % 120;
  const grainW = Math.round(width / 2);
  const grainH = Math.round(height / 2);

  const content = (
    <AbsoluteFill
      style={{
        filter: 'contrast(1.04) saturate(1.03)',
        overflow: 'hidden',
      }}
    >
      {children}

      {/* Viñeta radial sutil */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0) 60%, rgba(0, 0, 0, 0.36) 100%)',
        }}
      />

      {/* Film Grain SVG animado al 3.5% en modo overlay */}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${grainW} ${grainH}`}
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0.035,
          mixBlendMode: 'overlay',
          pointerEvents: 'none',
        }}
      >
        <filter id={filterId}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves={2}
            seed={grainSeed}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={grainW} height={grainH} filter={`url(#${filterId})`} />
      </svg>
    </AbsoluteFill>
  );

  if (PROJECT_CONFIG.flags.highQualityFX) {
    return (
      <CameraMotionBlur shutterAngle={150} samples={6}>
        {content}
      </CameraMotionBlur>
    );
  }

  return content;
};
