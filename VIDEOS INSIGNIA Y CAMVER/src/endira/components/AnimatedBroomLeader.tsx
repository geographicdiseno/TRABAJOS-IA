import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ENDIRA_ASSETS } from '../config/endiraConfig';

export interface AnimatedBroomLeaderProps {
  /** Escala base (progresiva 1.0 -> 1.18 -> 1.36) */
  baseScale?: number;
  /** Inclinación cómic base en grados */
  baseTiltDeg?: number;
  /** Intensidad de la vibración cómica al gritar */
  hypeIntensity?: number;
  shoutStartFrame?: number;
  shoutEndFrame?: number;
  /** Desplazamiento horizontal inicial de entrada (0 = entra recto desde abajo) */
  enterFromX?: number;
  /** Desplazamiento vertical inicial de entrada (150 por defecto) */
  enterFromY?: number;
  /** Refleja horizontalmente al personaje (útil al entrar desde la esquina derecha en 16:9) */
  mirrorX?: boolean;
  widthPx: number;
  style?: React.CSSProperties;
}

/**
 * Personaje de la escoba en mano con entrada elástica tipo cómic,
 * squash-and-stretch al caer y vibración meme al gritar.
 */
export const AnimatedBroomLeader: React.FC<AnimatedBroomLeaderProps> = ({
  baseScale = 1,
  baseTiltDeg = 0,
  hypeIntensity = 1,
  shoutStartFrame = 12,
  shoutEndFrame = 75,
  enterFromX = 0,
  enterFromY = 150,
  mirrorX = false,
  widthPx,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrada elástica saltando desde abajo o en diagonal desde una esquina
  const enter = spring({
    frame,
    fps,
    config: { damping: 9.5, stiffness: 225, mass: 0.82 },
  });
  const enterX = interpolate(enter, [0, 1], [enterFromX, 0]);
  const enterY = interpolate(enter, [0, 1], [enterFromY, 0]);
  const enterScale = interpolate(enter, [0, 1], [0.76, 1]);
  const opacity = interpolate(frame, [0, 5], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Squash-and-stretch divertido al aterrizar
  const landSquash = interpolate(
    frame,
    [7, 11, 16, 22],
    [0, 1, -0.45, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // Envolvente suave de euforia (sin cortes bruscos al iniciar/terminar el grito)
  const shoutEnv = interpolate(
    frame,
    [shoutStartFrame - 2, shoutStartFrame + 5, shoutEndFrame - 6, shoutEndFrame + 10],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const sf = Math.max(0, frame - shoutStartFrame);

  // Impulso elástico inicial justo al lanzar el grito
  const shoutKick = spring({
    frame: sf,
    fps,
    config: { damping: 10, stiffness: 210, mass: 0.78 },
  });
  const kickPulse = interpolate(shoutKick, [0, 0.45, 1], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Rebote alegre y expresivo (~2.5 saltitos/seg a 60fps) con squash-and-stretch clásico
  const hypeScale = Math.min(1.35, 0.85 + hypeIntensity * 0.28);
  const wave = Math.sin(sf * 0.155);
  const bounce = Math.abs(wave);

  const idleY = Math.sin(frame * 0.085) * 3.5;
  const idleRot = Math.sin(frame * 0.07) * 0.9;

  const shoutX = wave * 7 * hypeScale * shoutEnv;
  const shoutY =
    idleY * (1 - shoutEnv) - (bounce * 20 + kickPulse * 14) * hypeScale * shoutEnv;
  const shoutRot =
    idleRot * (1 - shoutEnv) + wave * 3.2 * hypeScale * shoutEnv;

  // Squash al apoyar, stretch al elevarse en el grito
  const stretchDelta = (bounce - 0.45) * 0.075 * hypeScale * shoutEnv;
  const kickScale = kickPulse * 0.045 * hypeScale * shoutEnv;

  const sx =
    baseScale * enterScale * (1 + landSquash * 0.09 - stretchDelta * 0.65 + kickScale);
  const sy =
    baseScale * enterScale * (1 - landSquash * 0.08 + stretchDelta + kickScale);

  return (
    <div
      style={{
        width: widthPx,
        opacity,
        transform: `translate3d(${enterX + shoutX}px, ${enterY + shoutY}px, 0) scale(${sx}, ${sy}) rotate(${baseTiltDeg + shoutRot}deg)`,
        transformOrigin: '50% 96%',
        willChange: 'transform, opacity',
        ...style,
      }}
    >
      <Img
        src={staticFile(ENDIRA_ASSETS.escobaSolo)}
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          transform: mirrorX ? 'scaleX(-1)' : undefined,
          filter: 'drop-shadow(0 10px 0 rgba(0, 0, 0, 0.14))',
        }}
      />
    </div>
  );
};
