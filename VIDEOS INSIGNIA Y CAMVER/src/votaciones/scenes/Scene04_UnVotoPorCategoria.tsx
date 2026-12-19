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
import { COLORS, FONTS, RADIUS } from '../../config/theme';
import { VOTACIONES_PHRASES } from '../../config/votacionesVoiceTiming';
import {
  AnimatedCursor,
  DEMO_EMAIL,
  EASE_OUT_EXPO,
  EASE_SPRING_MODAL,
  IconCheckCircle,
  IconHeart,
  IconLockCheck,
  SceneStepFooter,
  UpdatedHeroBackdrop,
  VOTE_CATEGORIES,
  VOTE_SURFACE,
  VoteHeaderBar,
} from '../VotacionesUI';

export const Scene04_UnVotoPorCategoria: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronía con frases: p0=[8..137], p1=[143..421], p2=[428..558]
  const p1Start = VOTACIONES_PHRASES.s4[1].startFrame;
  const p2Start = VOTACIONES_PHRASES.s4[2].startFrame;

  const containerEnter = interpolate(frame, [4, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Pulso del cintillo de correo guardado mientras dice "Con ese mismo correo, sin volver a escribirlo"
  const emailPulse = interpolate(
    frame,
    [p1Start, p1Start + 26, p1Start + 62, p1Start + 88],
    [1, 1.03, 1.03, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // Tiempos de votación de categoría 2 (Digital) y categoría 3 (IA) sin pedir correo
  const digitalClickFrame = p1Start + 148; // ~291
  const iaClickFrame = p1Start + 228; // ~371

  const isDigitalVoted = frame >= digitalClickFrame + 10;
  const isIaVoted = frame >= iaClickFrame + 10;
  const votesCount = 1 + (isDigitalVoted ? 1 : 0) + (isIaVoted ? 1 : 0);

  const digitalClicking = frame >= digitalClickFrame && frame <= digitalClickFrame + 10;
  const iaClicking = frame >= iaClickFrame && frame <= iaClickFrame + 10;

  // Cursor sobre Talento Digital (índice 1)
  const digCursorOpacity = interpolate(
    frame,
    [digitalClickFrame - 34, digitalClickFrame - 20, digitalClickFrame + 18, digitalClickFrame + 26],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const digCursorDx = interpolate(frame, [digitalClickFrame - 34, digitalClickFrame - 6], [130, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const digCursorDy = interpolate(frame, [digitalClickFrame - 34, digitalClickFrame - 6], [100, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Cursor sobre Talento IA (índice 2)
  const iaCursorOpacity = interpolate(
    frame,
    [iaClickFrame - 34, iaClickFrame - 20, iaClickFrame + 18, iaClickFrame + 26],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const iaCursorDx = interpolate(frame, [iaClickFrame - 34, iaClickFrame - 6], [120, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const iaCursorDy = interpolate(frame, [iaClickFrame - 34, iaClickFrame - 6], [100, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Banner final "1 CORREO = 3 VOTOS"
  const summaryEnter = interpolate(frame, [p2Start - 10, p2Start + 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK, overflow: 'hidden' }}>
      <UpdatedHeroBackdrop isPortrait={isPortrait} dimOpacity={0.86} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '96px 48px 150px' : '40px 72px 40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          zIndex: 4,
        }}
      >
        <VoteHeaderBar
          stepLabel="PASO 4 · 1 VOTO POR CATEGORÍA"
          isPortrait={isPortrait}
          rightBadge={`${DEMO_EMAIL} · Guardado`}
        />

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: isPortrait ? 24 : 22,
            opacity: containerEnter,
            transform: `translateY(${(1 - containerEnter) * 18}px)`,
          }}
        >
          {/* Barra superior de estado: Correo guardado + Contador de votos */}
          <div
            style={{
              display: 'flex',
              flexDirection: isPortrait ? 'column' : 'row',
              alignItems: isPortrait ? 'stretch' : 'center',
              justifyContent: 'space-between',
              gap: 14,
              backgroundColor: VOTE_SURFACE.MODAL_BG,
              border: `1.5px solid ${COLORS.LIME}`,
              borderRadius: 18,
              padding: isPortrait ? '18px 22px' : '16px 26px',
              transform: `scale(${emailPulse})`,
              boxShadow: '0 14px 40px rgba(0, 0, 0, 0.5)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(180, 245, 86, 0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconLockCheck size={22} color={COLORS.LIME} />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 800,
                    fontSize: isPortrait ? 19 : 16,
                    color: COLORS.LIME,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                >
                  Correo ya guardado · No se vuelve a pedir
                </div>
                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 600,
                    fontSize: isPortrait ? 20 : 18,
                    color: COLORS.PAPER,
                  }}
                >
                  {DEMO_EMAIL}
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                backgroundColor: COLORS.LIME,
                color: COLORS.INK,
                padding: isPortrait ? '10px 20px' : '10px 22px',
                borderRadius: RADIUS.PILL,
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: isPortrait ? 22 : 19,
                flexShrink: 0,
              }}
            >
              <IconHeart size={20} color={COLORS.INK} filled />
              <span>
                {votesCount} / 3 votos listos
              </span>
            </div>
          </div>

          {/* 3 Tarjetas de Categorías (horizontal 3 cols en 16:9, apiladas limpias en 9:16) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isPortrait ? '1fr' : 'repeat(3, 1fr)',
              gap: isPortrait ? 18 : 22,
            }}
          >
            {VOTE_CATEGORIES.map((cat, idx) => {
              const voted = idx === 0 || (idx === 1 && isDigitalVoted) || (idx === 2 && isIaVoted);
              const isJustClicking =
                (idx === 1 && digitalClicking) || (idx === 2 && iaClicking);

              const stampScale = spring({
                frame:
                  idx === 0
                    ? 20
                    : idx === 1
                      ? Math.max(0, frame - (digitalClickFrame + 10))
                      : Math.max(0, frame - (iaClickFrame + 10)),
                fps,
                config: { damping: 12, stiffness: 150 },
              });

              const showNoEmailChip =
                (idx === 1 && frame >= digitalClickFrame + 4 && frame < digitalClickFrame + 66) ||
                (idx === 2 && frame >= iaClickFrame + 4 && frame < iaClickFrame + 66);

              return (
                <div
                  key={cat.key}
                  style={{
                    position: 'relative',
                    backgroundColor: VOTE_SURFACE.MODAL_BG,
                    border: voted
                      ? `2px solid ${COLORS.LIME}`
                      : `1.5px solid ${VOTE_SURFACE.MODAL_BORDER}`,
                    borderRadius: 20,
                    padding: isPortrait ? '20px 22px' : '22px 22px',
                    display: 'flex',
                    flexDirection: isPortrait ? 'row' : 'column',
                    alignItems: isPortrait ? 'center' : 'stretch',
                    justifyContent: 'space-between',
                    gap: isPortrait ? 18 : 16,
                    transform: `scale(${isJustClicking ? 0.97 : 1})`,
                    boxShadow: voted
                      ? '0 16px 42px rgba(180, 245, 86, 0.14)'
                      : '0 14px 36px rgba(0, 0, 0, 0.48)',
                  }}
                >
                  {/* Toast flotante "Sin pedir correo" cuando vota la 2da y 3ra categoría */}
                  {showNoEmailChip && (
                    <div
                      style={{
                        position: 'absolute',
                        top: -14,
                        right: 16,
                        backgroundColor: COLORS.PAPER,
                        color: COLORS.INK,
                        padding: '5px 14px',
                        borderRadius: RADIUS.PILL,
                        fontFamily: FONTS.HUD,
                        fontWeight: 800,
                        fontSize: isPortrait ? 16 : 14,
                        boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
                        zIndex: 10,
                      }}
                    >
                      ✓ Mismo correo · Sin pedirlo de nuevo
                    </div>
                  )}

                  {/* Miniatura de insignia */}
                  <div
                    style={{
                      position: 'relative',
                      width: isPortrait ? 128 : '100%',
                      height: isPortrait ? 128 : 190,
                      borderRadius: 14,
                      overflow: 'hidden',
                      backgroundColor: '#121212',
                      flexShrink: 0,
                    }}
                  >
                    <Img
                      src={staticFile(cat.thumb)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        opacity: voted ? 1 : 0.72,
                      }}
                    />
                    {voted && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 10,
                          right: 10,
                          transform: `scale(${0.75 + stampScale * 0.25})`,
                        }}
                      >
                        <IconCheckCircle size={isPortrait ? 36 : 38} color={COLORS.LIME} />
                      </div>
                    )}
                  </div>

                  {/* Info + Estado de voto */}
                  <div
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: isPortrait ? 10 : 12,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'inline-block',
                          backgroundColor: cat.color,
                          color: cat.fg,
                          fontFamily: FONTS.HUD,
                          fontWeight: 800,
                          fontSize: isPortrait ? 17 : 15,
                          padding: '5px 13px',
                          borderRadius: RADIUS.TAG,
                          marginBottom: 8,
                        }}
                      >
                        {cat.label}
                      </div>
                      <div
                        style={{
                          fontFamily: FONTS.DISPLAY,
                          fontWeight: 800,
                          fontSize: isPortrait ? 25 : 22,
                          color: COLORS.PAPER,
                          lineHeight: 1.2,
                        }}
                      >
                        1 voto en {cat.label}
                      </div>
                    </div>

                    {/* Botón de estado Votado / Votar */}
                    <div style={{ position: 'relative' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          padding: isPortrait ? '12px 16px' : '12px 16px',
                          borderRadius: RADIUS.PILL,
                          backgroundColor: voted
                            ? 'rgba(180, 245, 86, 0.16)'
                            : COLORS.LIME,
                          border: voted ? `1.5px solid ${COLORS.LIME}` : 'none',
                          color: voted ? COLORS.LIME : COLORS.INK,
                          fontFamily: FONTS.HUD,
                          fontWeight: 800,
                          fontSize: isPortrait ? 19 : 17,
                        }}
                      >
                        <IconHeart size={18} color={voted ? COLORS.LIME : COLORS.INK} filled={voted} />
                        <span>{voted ? 'Voto registrado ✓' : 'Dar mi voto'}</span>
                      </div>

                      {idx === 1 && (
                        <AnimatedCursor
                          x={(isPortrait ? 210 : 140) + digCursorDx}
                          y={24 + digCursorDy}
                          clicking={digitalClicking}
                          opacity={digCursorOpacity}
                        />
                      )}
                      {idx === 2 && (
                        <AnimatedCursor
                          x={(isPortrait ? 210 : 140) + iaCursorDx}
                          y={24 + iaCursorDy}
                          clicking={iaClicking}
                          opacity={iaCursorOpacity}
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Banner inferior concluyente "1 CORREO -> 3 VOTOS" */}
          <div
            style={{
              opacity: summaryEnter,
              transform: `translateY(${(1 - summaryEnter) * 18}px) scale(${0.96 + summaryEnter * 0.04})`,
              backgroundColor: COLORS.LIME,
              color: COLORS.INK,
              borderRadius: 20,
              padding: isPortrait ? '22px 26px' : '20px 32px',
              display: 'flex',
              flexDirection: isPortrait ? 'column' : 'row',
              alignItems: isPortrait ? 'flex-start' : 'center',
              justifyContent: 'space-between',
              gap: isPortrait ? 10 : 24,
              boxShadow: '0 18px 48px rgba(180, 245, 86, 0.25)',
            }}
          >
            <div
              style={{
                fontFamily: FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: isPortrait ? 34 : 32,
                letterSpacing: '-0.02em',
                lineHeight: 1.1,
              }}
            >
              1 CORREO → 3 VOTOS EN TOTAL
            </div>
            <div
              style={{
                fontFamily: FONTS.HUD,
                fontWeight: 700,
                fontSize: isPortrait ? 21 : 19,
                lineHeight: 1.35,
              }}
            >
              Un voto por cada categoría · ¡Y puedes cambiarlo cuando quieras!
            </div>
          </div>
        </div>

        <SceneStepFooter activeStep={4} isPortrait={isPortrait} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
