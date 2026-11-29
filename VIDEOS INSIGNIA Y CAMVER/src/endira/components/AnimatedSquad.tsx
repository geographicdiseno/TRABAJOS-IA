import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { SQUAD_ASPECT_RATIO, SQUAD_MEMBERS } from '../config/endiraConfig';

export interface AnimatedSquadProps {
  /** Ancho total del grupo completo de 4 personajes (en px) */
  widthPx: number;
  /** Multiplicador de locura/energía cómica (1.0 en Escena 2, 1.25 en Escena 4, 1.6 en Escena 6) */
  chaosLevel?: number;
  shoutStartFrame?: number;
  shoutEndFrame?: number;
  style?: React.CSSProperties;
}

/**
 * Los 4 otros personajes scouts animados de forma INDIVIDUAL con entrada escalonada:
 * - Salto (pañoleta volando): rebote alegre en el aire
 * - 6 Brazos: vibración frenética hiperactiva
 * - Intenso (sudando): temblor cómico de máxima tensión
 * - Pelo loco (espirales): sacudida eléctrica exagerada
 */
export const AnimatedSquad: React.FC<AnimatedSquadProps> = ({
  widthPx,
  chaosLevel = 1,
  shoutStartFrame = 12,
  shoutEndFrame = 92,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const heightPx = widthPx / SQUAD_ASPECT_RATIO;

  // Envolvente suave de celebración grupal (transición orgánica de reposo a euforia)
  const shoutEnv = interpolate(
    frame,
    [shoutStartFrame - 2, shoutStartFrame + 5, shoutEndFrame - 6, shoutEndFrame + 10],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const energy = Math.min(1.4, 0.85 + chaosLevel * 0.3);

  return (
    <div
      style={{
        position: 'relative',
        width: widthPx,
        height: heightPx,
        ...style,
      }}
    >
      {SQUAD_MEMBERS.map((member) => {
        const localF = Math.max(0, frame - member.staggerFrames);
        const pop = spring({
          frame: localF,
          fps,
          config: { damping: 9.2, stiffness: 245, mass: 0.78 },
        });
        const opacity = interpolate(
          frame,
          [member.staggerFrames, member.staggerFrames + 4],
          [0, 1],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        const enterY = interpolate(pop, [0, 1], [135, 0]);
        const enterScale = interpolate(pop, [0, 1], [0.74, 1]);

        let dx = 0;
        let dy = 0;
        let rot = 0;
        let sx = 1;
        let sy = 1;

        if (member.id === 'salto') {
          // Salto alegre con arco claro y squash-stretch caricaturesco (~1.4 ciclos/s)
          const w = Math.sin((frame + 4) * 0.145);
          const hop = Math.abs(w);
          const amp = (0.45 + 0.85 * shoutEnv) * energy;
          dy = -hop * 28 * amp;
          rot = w * 4.5 * amp;
          sx = 1 + (0.45 - hop) * 0.065 * amp;
          sy = 1 + (hop - 0.45) * 0.08 * amp;
        } else if (member.id === 'brazos') {
          // Balanceo y brincos alegres agitando brazos al ritmo del grito
          const w = Math.sin((frame + 13) * 0.17);
          const hop = Math.abs(w);
          const amp = (0.4 + 0.85 * shoutEnv) * energy;
          dx = w * 6.5 * amp;
          dy = -hop * 20 * amp;
          rot = w * 4.2 * amp;
          sx = 1 + (0.45 - hop) * 0.055 * amp;
          sy = 1 + (hop - 0.45) * 0.07 * amp;
        } else if (member.id === 'intenso') {
          // Empuje enérgico de puño/celebración (fuerte, firme y alegre, sin temblor nervioso)
          const w = Math.sin((frame + 22) * 0.16);
          const pump = Math.abs(w);
          const amp = (0.4 + 0.9 * shoutEnv) * energy;
          dy = -pump * 18 * amp;
          rot = Math.sin((frame + 22) * 0.08) * 3.0 * amp;
          sx = 1 + (0.45 - pump) * 0.06 * amp;
          sy = 1 + (pump - 0.45) * 0.075 * amp;
        } else if (member.id === 'pelo') {
          // Brincos festivos desfasados con cabeceo alegre
          const w = Math.sin((frame + 31) * 0.15);
          const hop = Math.abs(w);
          const amp = (0.42 + 0.85 * shoutEnv) * energy;
          dx = w * 5.8 * amp;
          dy = -hop * 23 * amp;
          rot = w * 4.8 * amp;
          sx = 1 + (0.45 - hop) * 0.055 * amp;
          sy = 1 + (hop - 0.45) * 0.07 * amp;
        }

        return (
          <div
            key={member.id}
            style={{
              position: 'absolute',
              left: `${member.relX * 100}%`,
              top: `${member.relY * 100}%`,
              width: `${member.relW * 100}%`,
              height: `${member.relH * 100}%`,
              opacity,
              transform: `translate3d(${dx}px, ${enterY + dy}px, 0) scale(${enterScale * sx}, ${enterScale * sy}) rotate(${rot}deg)`,
              transformOrigin: member.origin,
              willChange: 'transform, opacity',
            }}
          >
            <Img
              src={staticFile(member.src)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
                filter: 'drop-shadow(0 8px 0 rgba(0, 0, 0, 0.14))',
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
