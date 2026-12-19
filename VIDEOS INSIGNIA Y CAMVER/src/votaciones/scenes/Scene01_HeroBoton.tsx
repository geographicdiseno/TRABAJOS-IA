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
  AnimatedCursor,
  EASE_OUT_EXPO,
  EASE_SPRING_MODAL,
  IconRankingStar,
  IconUpload,
  SceneStepFooter,
  VoteHeaderBar,
} from '../VotacionesUI';

export const Scene01_HeroBoton: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronía con frases: p0=[10..169], p1=[176..332]
  const p1Start = VOTACIONES_PHRASES.s1[1].startFrame;

  const headerEnter = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const heroTitleEnter = interpolate(frame, [6, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const actionsEnter = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const scoutEnter = interpolate(frame, [14, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Enfoque suave sobre el botón "Elige tu favorita" al entrar la segunda frase
  const focusProgress = interpolate(frame, [p1Start - 10, p1Start + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const calloutEnter = interpolate(frame, [p1Start + 8, p1Start + 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  // Cursor relativo al botón verde "Elige tu favorita" (garantiza clic pixel-perfect en 16:9 y 9:16)
  const clickStart = p1Start + 84;
  const cursorOpacity = interpolate(frame, [p1Start + 18, p1Start + 32, clickStart + 42, clickStart + 58], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorDx = interpolate(frame, [p1Start + 20, clickStart - 10], [isPortrait ? 190 : 280, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const cursorDy = interpolate(frame, [p1Start + 20, clickStart - 10], [isPortrait ? 150 : 120, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const isClicking = frame >= clickStart && frame <= clickStart + 12;
  const buttonClickSquish = isClicking
    ? interpolate(frame, [clickStart, clickStart + 6, clickStart + 12], [1, 0.94, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;

  const buttonHaloScale = interpolate(
    frame,
    [p1Start, p1Start + 38, clickStart, clickStart + 20],
    [1, 1.03, 1.03, 1.06],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const rippleAlpha = interpolate(frame, [clickStart, clickStart + 4, clickStart + 24], [0, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rippleScale = interpolate(frame, [clickStart, clickStart + 24], [0.95, 1.38], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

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
      {/* Brillo radial verde lima sutil de fondo */}
      <div
        style={{
          position: 'absolute',
          left: isPortrait ? '50%' : '26%',
          top: isPortrait ? '42%' : '54%',
          width: isPortrait ? 760 : 820,
          height: isPortrait ? 760 : 620,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background: `radial-gradient(circle, rgba(180, 245, 86, ${0.07 + focusProgress * 0.09}) 0%, transparent 68%)`,
          pointerEvents: 'none',
        }}
      />

      <div style={{ opacity: headerEnter, zIndex: 5 }}>
        <VoteHeaderBar stepLabel="CAMVER 2027 · VOTACIONES" isPortrait={isPortrait} />
      </div>

      {/* CONTENIDO PRINCIPAL DEL HERO FIEL AL SITIO */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: isPortrait ? 'column' : 'row',
          alignItems: isPortrait ? 'stretch' : 'center',
          justifyContent: isPortrait ? 'center' : 'space-between',
          gap: isPortrait ? 34 : 52,
          zIndex: 4,
          paddingTop: isPortrait ? 18 : 8,
          paddingBottom: isPortrait ? 18 : 8,
        }}
      >
        {/* Columna izquierda: Titular + Botón principal "Elige tu favorita" */}
        <div
          style={{
            flex: isPortrait ? '0 0 auto' : '1 1 56%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: isPortrait ? 20 : 22,
          }}
        >
          <div
            style={{
              opacity: heroTitleEnter,
              transform: `translateY(${(1 - heroTitleEnter) * 26}px)`,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '7px 14px',
              borderRadius: RADIUS.TAG,
              backgroundColor: 'rgba(180, 245, 86, 0.14)',
              border: '1px solid rgba(180, 245, 86, 0.36)',
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: isPortrait ? 18 : 15,
              color: COLORS.LIME,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            <span>Portal oficial · Paso 1</span>
          </div>

          <div
            style={{
              opacity: heroTitleEnter,
              transform: `translateY(${(1 - heroTitleEnter) * 30}px)`,
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 72 : 76,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              color: COLORS.PAPER,
            }}
          >
            <span style={{ fontStyle: 'italic' }}>Elige</span> la insignia
            <br />
            del <span style={{ color: COLORS.LIME }}>CAMVER 2027</span>
          </div>

          <div
            style={{
              opacity: heroTitleEnter * (1 - focusProgress * 0.25),
              fontFamily: FONTS.HUD,
              fontWeight: 400,
              fontSize: isPortrait ? 25 : 22,
              lineHeight: 1.5,
              color: '#C8C8C8',
              maxWidth: isPortrait ? '100%' : 660,
            }}
          >
            Tu voto ayuda a definir la insignia oficial de nuestro campamento de verano.
            Entra al sitio y toca el botón verde para ver todas las propuestas.
          </div>

          {/* Zona de botones (.hero-acciones) */}
          <div
            style={{
              marginTop: isPortrait ? 10 : 12,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 16,
              opacity: actionsEnter,
              transform: `translateY(${(1 - actionsEnter) * 22}px)`,
            }}
          >
            {/* Callout flotante sobre el botón cuando la voz lo señala */}
            <div
              style={{
                opacity: calloutEnter,
                transform: `translateY(${(1 - calloutEnter) * 10}px) scale(${0.92 + calloutEnter * 0.08})`,
                backgroundColor: COLORS.PAPER,
                color: COLORS.INK,
                padding: isPortrait ? '9px 18px' : '8px 16px',
                borderRadius: RADIUS.PILL,
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: isPortrait ? 20 : 17,
                boxShadow: '0 10px 26px rgba(0, 0, 0, 0.45)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: COLORS.LIME,
                  border: `2px solid ${COLORS.INK}`,
                }}
              />
              <span>Pulsa este botón verde para abrir las votaciones</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
              {/* Botón principal .btn-votar-hero */}
              <div style={{ position: 'relative' }}>
                {rippleAlpha > 0.01 && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: -6,
                      borderRadius: RADIUS.PILL,
                      border: `3px solid ${COLORS.LIME}`,
                      opacity: rippleAlpha,
                      transform: `scale(${rippleScale})`,
                      pointerEvents: 'none',
                    }}
                  />
                )}
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 12,
                    backgroundColor: isClicking ? COLORS.LIME_HOVER : COLORS.LIME,
                    color: COLORS.INK,
                    padding: isPortrait ? '20px 36px' : '18px 34px',
                    borderRadius: RADIUS.PILL,
                    fontFamily: FONTS.HUD,
                    fontWeight: 800,
                    fontSize: isPortrait ? 28 : 25,
                    boxShadow: `0 10px 32px rgba(180, 245, 86, ${0.28 + focusProgress * 0.35}), 0 0 0 ${focusProgress * 4}px rgba(180, 245, 86, 0.25)`,
                    transform: `scale(${buttonHaloScale * buttonClickSquish})`,
                    transformOrigin: 'center center',
                  }}
                >
                  <IconRankingStar size={isPortrait ? 28 : 25} color={COLORS.INK} />
                  <span>Elige tu favorita</span>
                </div>

                {/* Cursor anclado al centro-derecha del botón */}
                <AnimatedCursor
                  x={(isPortrait ? 235 : 215) + cursorDx}
                  y={(isPortrait ? 48 : 42) + cursorDy}
                  clicking={isClicking}
                  opacity={cursorOpacity}
                />
              </div>

              {/* Botón secundario del Hero (atenuado durante el foco) */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  color: COLORS.PAPER,
                  border: '1px solid rgba(255, 255, 255, 0.24)',
                  padding: isPortrait ? '18px 28px' : '16px 26px',
                  borderRadius: RADIUS.PILL,
                  fontFamily: FONTS.HUD,
                  fontWeight: 700,
                  fontSize: isPortrait ? 22 : 20,
                  opacity: 1 - focusProgress * 0.45,
                }}
              >
                <IconUpload size={20} color={COLORS.PAPER} />
                <span>Subir mi diseño</span>
              </div>
            </div>
          </div>
        </div>

        {/* Columna derecha (o inferior en 9:16): Imagen oficial hero-scout.jpg */}
        <div
          style={{
            flex: isPortrait ? '0 0 auto' : '0 0 40%',
            height: isPortrait ? 430 : 590,
            position: 'relative',
            borderRadius: RADIUS.CARD,
            overflow: 'hidden',
            border: `1px solid ${COLORS.BORDER}`,
            opacity: scoutEnter * (1 - focusProgress * 0.22),
            transform: `translateY(${(1 - scoutEnter) * 26}px) scale(${0.97 + scoutEnter * 0.03})`,
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          }}
        >
          <Img
            src={staticFile(ASSET_PATHS.HERO_SCOUT)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 25%',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(21,21,21,0.05) 45%, rgba(21,21,21,0.88) 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 24,
              right: 24,
              bottom: 22,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: FONTS.HUD,
                  fontWeight: 800,
                  fontSize: isPortrait ? 20 : 17,
                  color: COLORS.LIME,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}
              >
                3 Categorías abiertas
              </div>
              <div
                style={{
                  fontFamily: FONTS.HUD,
                  fontWeight: 600,
                  fontSize: isPortrait ? 22 : 19,
                  color: COLORS.PAPER,
                }}
              >
                A MANO · Talento Digital · Talento IA
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ zIndex: 5 }}>
        <SceneStepFooter activeStep={1} isPortrait={isPortrait} />
      </div>
    </AbsoluteFill>
  );
};
