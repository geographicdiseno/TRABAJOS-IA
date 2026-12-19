import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ASSET_PATHS, COLORS, FONTS, RADIUS } from '../../config/theme';
import { VOTACIONES_PHRASES } from '../../config/votacionesVoiceTiming';
import {
  EASE_OUT_EXPO,
  EASE_SPRING_MODAL,
  IconArrowRight,
  IconCheckCircle,
  PORTAL_DISPLAY_URL,
  SceneStepFooter,
  VOTE_SURFACE,
} from '../VotacionesUI';

const RECAP_STEPS = [
  {
    num: '1',
    title: 'Pulsa «Elige tu favorita»',
    desc: 'Se abre la tarjeta con todas las insignias.',
  },
  {
    num: '2',
    title: 'Correo solo 1 vez',
    desc: 'Queda guardado en tu dispositivo.',
  },
  {
    num: '3',
    title: '1 voto por categoría',
    desc: 'A Mano, Talento Digital y Talento IA.',
  },
] as const;

export const Scene05_CierreCTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronía con frases: p0=[8..114], p1=[121..283]
  const p1Start = VOTACIONES_PHRASES.s5[1].startFrame;

  const crestEnter = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const titleEnter = interpolate(frame, [10, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const ctaEnter = interpolate(frame, [p1Start - 10, p1Start + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  const ctaPulse =
    frame >= p1Start + 20
      ? 1 + 0.025 * Math.sin(((frame - (p1Start + 20)) / 18) * Math.PI)
      : 1;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.INK,
        overflow: 'hidden',
        padding: isPortrait ? '96px 48px 150px' : '44px 72px 44px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Halo verde lima suave centrado */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '44%',
          width: isPortrait ? 860 : 1040,
          height: isPortrait ? 860 : 660,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(180, 245, 86, 0.14) 0%, rgba(180, 245, 86, 0.02) 55%, transparent 72%)',
          pointerEvents: 'none',
        }}
      />

      {/* Encabezado limpio centrado */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          opacity: crestEnter,
          transform: `translateY(${(1 - crestEnter) * 14}px)`,
          zIndex: 4,
        }}
      >
        <Img
          src={staticFile(ASSET_PATHS.LOGO_SANTA)}
          style={{ height: isPortrait ? 56 : 50, width: 'auto', objectFit: 'contain' }}
        />
        <span
          style={{
            fontFamily: FONTS.HUD,
            fontWeight: 800,
            fontSize: isPortrait ? 20 : 18,
            color: COLORS.LIME,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
          }}
        >
          Grupo Santa Isabel de Hungría · CAMVER 2027
        </span>
      </div>

      {/* Cuerpo central: Titular + 3 Pasos + CTA URL */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isPortrait ? 32 : 28,
          zIndex: 4,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            opacity: titleEnter,
            transform: `translateY(${(1 - titleEnter) * 24}px)`,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 66 : 70,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              color: COLORS.PAPER,
              marginBottom: 14,
            }}
          >
            ¡TU VOTO ELIGE
            <br />
            <span style={{ color: COLORS.LIME }}>LA INSIGNIA!</span>
          </div>
          <div
            style={{
              fontFamily: FONTS.HUD,
              fontWeight: 500,
              fontSize: isPortrait ? 24 : 22,
              color: '#CCCCCC',
            }}
          >
            Apoya los diseños de nuestro grupo en las 3 categorías
          </div>
        </div>

        {/* Resumen rápido en 3 pasos */}
        <div
          style={{
            width: '100%',
            maxWidth: isPortrait ? 920 : 1280,
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : 'repeat(3, 1fr)',
            gap: isPortrait ? 16 : 22,
          }}
        >
          {RECAP_STEPS.map((step, idx) => {
            const cardEnter = spring({
              frame: Math.max(0, frame - (28 + idx * 12)),
              fps,
              config: { damping: 14, stiffness: 125 },
            });
            return (
              <div
                key={step.num}
                style={{
                  backgroundColor: VOTE_SURFACE.MODAL_BG,
                  border: `1px solid ${VOTE_SURFACE.MODAL_BORDER}`,
                  borderRadius: 20,
                  padding: isPortrait ? '20px 24px' : '24px 24px',
                  display: 'flex',
                  flexDirection: isPortrait ? 'row' : 'column',
                  alignItems: 'center',
                  textAlign: isPortrait ? 'left' : 'center',
                  gap: isPortrait ? 18 : 12,
                  opacity: cardEnter,
                  transform: `translateY(${(1 - cardEnter) * 20}px)`,
                }}
              >
                <div
                  style={{
                    width: isPortrait ? 52 : 48,
                    height: isPortrait ? 52 : 48,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(180, 245, 86, 0.16)',
                    border: `1.5px solid ${COLORS.LIME}`,
                    color: COLORS.LIME,
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: 800,
                    fontSize: 24,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {step.num}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontFamily: FONTS.HUD,
                      fontWeight: 800,
                      fontSize: isPortrait ? 23 : 21,
                      color: COLORS.PAPER,
                      marginBottom: 4,
                    }}
                  >
                    {step.title}
                  </div>
                  <div
                    style={{
                      fontFamily: FONTS.HUD,
                      fontSize: isPortrait ? 19 : 17,
                      color: VOTE_SURFACE.TEXT_SUB,
                      lineHeight: 1.35,
                    }}
                  >
                    {step.desc}
                  </div>
                </div>
                {isPortrait && <IconCheckCircle size={28} color={COLORS.LIME} />}
              </div>
            );
          })}
        </div>

        {/* Pastilla CTA verde lima con enlace oficial */}
        <div
          style={{
            opacity: ctaEnter,
            transform: `scale(${(0.9 + ctaEnter * 0.1) * ctaPulse})`,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            backgroundColor: COLORS.LIME,
            color: COLORS.INK,
            padding: isPortrait ? '22px 34px' : '20px 42px',
            borderRadius: RADIUS.PILL,
            fontFamily: FONTS.HUD,
            fontWeight: 800,
            fontSize: isPortrait ? 25 : 27,
            boxShadow: '0 16px 46px rgba(180, 245, 86, 0.34)',
          }}
        >
          <span>{PORTAL_DISPLAY_URL}</span>
          <IconArrowRight size={isPortrait ? 24 : 26} color={COLORS.INK} />
        </div>
      </div>

      <SceneStepFooter activeStep={5} isPortrait={isPortrait} />
    </AbsoluteFill>
  );
};
