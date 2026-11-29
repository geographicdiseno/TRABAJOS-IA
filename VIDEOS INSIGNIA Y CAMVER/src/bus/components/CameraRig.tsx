import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

export interface CameraRigProps {
  zoom?: number;
  panX?: number;
  panY?: number;
  rotationDeg?: number;
  shakeIntensity?: number;
  children: React.ReactNode;
}

/**
 * Contenedor global de cámara con zoom, paneos y micro-camera shake 100% determinístico.
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  zoom = 1,
  panX = 0,
  panY = 0,
  rotationDeg = 0,
  shakeIntensity = 0,
  children,
}) => {
  const frame = useCurrentFrame();

  // Ondas armónicas determinísticas basadas únicamente en `frame`
  const shakeX =
    shakeIntensity > 0
      ? (Math.sin(frame * 1.73) * 0.6 + Math.cos(frame * 2.91) * 0.4) *
        shakeIntensity
      : 0;
  const shakeY =
    shakeIntensity > 0
      ? (Math.cos(frame * 2.17) * 0.65 + Math.sin(frame * 3.47) * 0.35) *
        shakeIntensity
      : 0;
  const shakeRot =
    shakeIntensity > 0
      ? Math.sin(frame * 2.53) * (shakeIntensity * 0.045)
      : 0;

  return (
    <AbsoluteFill
      style={{
        transform: `translate3d(${panX + shakeX}px, ${panY + shakeY}px, 0) scale(${zoom}) rotate(${rotationDeg + shakeRot}deg)`,
        transformOrigin: 'center center',
        willChange: 'transform',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
