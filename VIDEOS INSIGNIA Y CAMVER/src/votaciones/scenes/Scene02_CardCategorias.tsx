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
  EASE_OUT_EXPO,
  EASE_SPRING_MODAL,
  IconChevron,
  IconClose,
  IconHeart,
  SceneStepFooter,
  UpdatedHeroBackdrop,
  VOTE_CATEGORIES,
  VOTE_SURFACE,
  VoteHeaderBar,
} from '../VotacionesUI';

export const Scene02_CardCategorias: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronía con frases: p0=[8..323], p1=[329..491]
  const p1Start = VOTACIONES_PHRASES.s2[1].startFrame;
  const switchFrame = p1Start - 6;

  const modalEnter = interpolate(frame, [4, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  // Iluminación secuencial de las 3 categorías en p0
  const activeCatIdx =
    frame >= 265 && frame < switchFrame
      ? 2
      : frame >= 218 && frame < 265
        ? 1
        : frame >= 170 && frame < 218
          ? 0
          : -1;

  // Clic sobre la tarjeta "A MANO" justo antes de abrir sus diseños
  const catClickFrame = switchFrame - 16;
  const catClicking = frame >= catClickFrame && frame <= catClickFrame + 10;
  const catCursorOpacity = interpolate(
    frame,
    [switchFrame - 42, switchFrame - 30, switchFrame - 2, switchFrame + 6],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const catCursorDx = interpolate(frame, [switchFrame - 42, catClickFrame - 6], [190, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const catCursorDy = interpolate(frame, [switchFrame - 42, catClickFrame - 6], [120, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const showDesignsView = frame >= switchFrame;
  const designsEnter = interpolate(frame, [switchFrame, switchFrame + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Carrusel dentro de "A MANO": desliza de diseño #1 a #2
  const arrowClickFrame = switchFrame + 56;
  const slideOffset = interpolate(frame, [arrowClickFrame + 4, arrowClickFrame + 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const activeSlideIdx = slideOffset >= 0.5 ? 1 : 0;
  const designs = VOTE_CATEGORIES[0].sampleDesigns;

  // Clic en flecha derecha luego en botón "Votar"
  const voteClickFrame = switchFrame + 132;
  const inArrowPhase = frame >= switchFrame + 26 && frame < arrowClickFrame + 22;
  const arrowClicking = frame >= arrowClickFrame && frame <= arrowClickFrame + 9;
  const voteClicking = frame >= voteClickFrame && frame <= voteClickFrame + 12;

  const arrowCursorOpacity = interpolate(
    frame,
    [switchFrame + 26, switchFrame + 38, arrowClickFrame + 14, arrowClickFrame + 24],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const arrowCursorDx = interpolate(frame, [switchFrame + 26, arrowClickFrame - 6], [-110, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const arrowCursorDy = interpolate(frame, [switchFrame + 26, arrowClickFrame - 6], [90, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const voteCursorOpacity = interpolate(
    frame,
    [arrowClickFrame + 26, arrowClickFrame + 38, voteClickFrame + 22, voteClickFrame + 34],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const voteCursorDx = interpolate(frame, [arrowClickFrame + 26, voteClickFrame - 8], [130, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const voteCursorDy = interpolate(frame, [arrowClickFrame + 26, voteClickFrame - 8], [-110, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const cardWidth = isPortrait ? 940 : 1080;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK, overflow: 'hidden' }}>
      <UpdatedHeroBackdrop isPortrait={isPortrait} dimOpacity={0.82} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '96px 48px 150px' : '40px 72px 40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          zIndex: 4,
        }}
      >
        <VoteHeaderBar stepLabel="PASO 2 · EXPLORA Y ELIGE" isPortrait={isPortrait} />

        {/* TARJETA MODAL OSCURA (.detalle-card--oscura) */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: isPortrait ? '22px 0' : '12px 0',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: cardWidth,
              backgroundColor: VOTE_SURFACE.MODAL_BG,
              border: `1px solid ${VOTE_SURFACE.MODAL_BORDER}`,
              borderRadius: 24,
              padding: isPortrait ? '36px 34px' : '32px 40px',
              boxShadow: '0 28px 90px rgba(0, 0, 0, 0.72)',
              position: 'relative',
              opacity: modalEnter,
              transform: `scale(${0.9 + modalEnter * 0.1})`,
            }}
          >
            {/* Botón cerrar arriba a la derecha */}
            <div
              style={{
                position: 'absolute',
                top: 22,
                right: 22,
                width: 40,
                height: 40,
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconClose size={16} color={COLORS.PAPER} />
            </div>

            {!showDesignsView ? (
              /* VISTA A: LISTADO DE LAS 3 CATEGORÍAS */
              <div>
                <div
                  style={{
                    display: 'inline-block',
                    backgroundColor: COLORS.LIME,
                    color: COLORS.INK,
                    fontFamily: FONTS.HUD,
                    fontWeight: 800,
                    fontSize: isPortrait ? 16 : 14,
                    padding: '5px 14px',
                    borderRadius: RADIUS.TAG,
                    marginBottom: 14,
                  }}
                >
                  Vota
                </div>

                <div
                  style={{
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: 800,
                    fontSize: isPortrait ? 44 : 38,
                    lineHeight: 1.12,
                    color: COLORS.PAPER,
                    marginBottom: 8,
                  }}
                >
                  Elige tu categoría
                </div>

                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontSize: isPortrait ? 21 : 18,
                    color: '#C6C6C6',
                    lineHeight: 1.45,
                    marginBottom: isPortrait ? 24 : 20,
                  }}
                >
                  Selecciona una categoría para ver los diseños y elegir tu favorito. Un voto por
                  categoría, que puedes cambiar en cualquier momento.
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 18 : 14 }}>
                  {VOTE_CATEGORIES.map((cat, idx) => {
                    const enterItem = spring({
                      frame: Math.max(0, frame - (16 + idx * 8)),
                      fps,
                      config: { damping: 16, stiffness: 130 },
                    });
                    const isFocused = activeCatIdx === idx || (idx === 0 && frame >= switchFrame - 24);
                    const rowSquish = idx === 0 && catClicking ? 0.98 : 1;

                    return (
                      <div
                        key={cat.key}
                        style={{
                          position: 'relative',
                          display: 'flex',
                          alignItems: 'center',
                          gap: isPortrait ? 20 : 18,
                          backgroundColor: isFocused
                            ? 'rgba(255, 255, 255, 0.11)'
                            : VOTE_SURFACE.ITEM_BG,
                          border: isFocused
                            ? `2px solid ${cat.color}`
                            : `1px solid ${VOTE_SURFACE.ITEM_BORDER}`,
                          borderRadius: 16,
                          padding: isPortrait ? '18px 20px' : '14px 18px',
                          opacity: enterItem,
                          transform: `translateY(${(1 - enterItem) * 16}px) scale(${rowSquish})`,
                          boxShadow: isFocused ? `0 0 28px ${cat.color}33` : 'none',
                        }}
                      >
                        <div
                          style={{
                            width: isPortrait ? 96 : 82,
                            height: isPortrait ? 96 : 82,
                            borderRadius: 12,
                            overflow: 'hidden',
                            flexShrink: 0,
                            backgroundColor: '#222',
                          }}
                        >
                          <Img
                            src={staticFile(cat.thumb)}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              display: 'inline-block',
                              backgroundColor: cat.color,
                              color: cat.fg,
                              fontFamily: FONTS.HUD,
                              fontWeight: 800,
                              fontSize: isPortrait ? 16 : 14,
                              padding: '4px 12px',
                              borderRadius: RADIUS.TAG,
                              marginBottom: 6,
                            }}
                          >
                            {cat.label}
                          </div>
                          <div
                            style={{
                              fontFamily: FONTS.HUD,
                              fontSize: isPortrait ? 19 : 16,
                              color: VOTE_SURFACE.TEXT_SUB,
                              lineHeight: 1.35,
                              marginBottom: 6,
                            }}
                          >
                            {cat.desc}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span
                              style={{
                                fontFamily: FONTS.HUD,
                                fontSize: isPortrait ? 16 : 14,
                                color: VOTE_SURFACE.TEXT_HINT,
                              }}
                            >
                              Diseños en competencia
                            </span>
                            <span
                              style={{
                                fontFamily: FONTS.HUD,
                                fontWeight: 700,
                                fontSize: isPortrait ? 18 : 16,
                                color: cat.color,
                              }}
                            >
                              Ver ↗
                            </span>
                          </div>
                        </div>

                        {idx === 0 && (
                          <AnimatedCursor
                            x={(isPortrait ? 730 : 880) + catCursorDx}
                            y={(isPortrait ? 65 : 54) + catCursorDy}
                            clicking={catClicking}
                            opacity={catCursorOpacity}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* VISTA B: CARRUSEL "DISEÑOS EN COMPETENCIA" */
              <div
                style={{
                  opacity: designsEnter,
                  transform: `translateX(${(1 - designsEnter) * 28}px)`,
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontSize: isPortrait ? 18 : 15,
                    color: VOTE_SURFACE.TEXT_SUB,
                    marginBottom: 10,
                  }}
                >
                  ← Volver a categorías
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    marginBottom: 10,
                    paddingRight: 48,
                  }}
                >
                  <div
                    style={{
                      display: 'inline-block',
                      backgroundColor: VOTE_CATEGORIES[0].color,
                      color: VOTE_CATEGORIES[0].fg,
                      fontFamily: FONTS.HUD,
                      fontWeight: 800,
                      fontSize: isPortrait ? 16 : 14,
                      padding: '4px 12px',
                      borderRadius: RADIUS.TAG,
                    }}
                  >
                    A MANO
                  </div>
                  <div
                    style={{
                      fontFamily: FONTS.DISPLAY,
                      fontWeight: 800,
                      fontSize: isPortrait ? 38 : 34,
                      color: COLORS.PAPER,
                    }}
                  >
                    Diseños en competencia
                  </div>
                </div>

                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontSize: isPortrait ? 20 : 17,
                    color: '#C2C2C2',
                    marginBottom: 20,
                  }}
                >
                  Desliza o usa las flechas para ver todas las opciones y pulsa votar.
                </div>

                {/* Carrusel con flechas */}
                <div
                  style={{
                    position: 'relative',
                    backgroundColor: 'rgba(0, 0, 0, 0.34)',
                    borderRadius: 18,
                    padding: isPortrait ? '24px 28px' : '22px 64px',
                    border: `1px solid ${VOTE_SURFACE.ITEM_BORDER}`,
                  }}
                >
                  {/* Flecha izquierda */}
                  <div
                    style={{
                      position: 'absolute',
                      left: 16,
                      top: '44%',
                      transform: 'translateY(-50%)',
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      backgroundColor: COLORS.PAPER,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
                      zIndex: 6,
                    }}
                  >
                    <IconChevron dir="left" size={20} color={COLORS.INK} />
                  </div>

                  {/* Viewport del carrusel */}
                  <div style={{ overflow: 'hidden', width: '100%' }}>
                    <div
                      style={{
                        display: 'flex',
                        width: '200%',
                        transform: `translateX(-${slideOffset * 50}%)`,
                      }}
                    >
                      {designs.slice(0, 2).map((d, di) => (
                        <div
                          key={d.title}
                          style={{
                            width: '50%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 16,
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              height: isPortrait ? 360 : 310,
                              borderRadius: 14,
                              overflow: 'hidden',
                              backgroundColor: '#121212',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Img
                              src={staticFile(d.img)}
                              style={{
                                maxWidth: '100%',
                                maxHeight: '100%',
                                objectFit: 'contain',
                              }}
                            />
                          </div>

                          <div
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '0 8px',
                            }}
                          >
                            <span
                              style={{
                                fontFamily: FONTS.HUD,
                                fontWeight: 700,
                                fontSize: isPortrait ? 22 : 19,
                                color: COLORS.PAPER,
                              }}
                            >
                              {d.title}
                            </span>

                            <div style={{ position: 'relative' }}>
                              <div
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  backgroundColor:
                                    di === 1 && voteClicking ? COLORS.LIME_HOVER : COLORS.LIME,
                                  color: COLORS.INK,
                                  padding: isPortrait ? '11px 22px' : '9px 20px',
                                  borderRadius: RADIUS.PILL,
                                  fontFamily: FONTS.HUD,
                                  fontWeight: 800,
                                  fontSize: isPortrait ? 20 : 17,
                                  transform: `scale(${di === 1 && voteClicking ? 0.93 : 1})`,
                                  boxShadow:
                                    di === 1 ? '0 0 24px rgba(180, 245, 86, 0.45)' : 'none',
                                }}
                              >
                                <IconHeart size={18} color={COLORS.INK} filled={false} />
                                <span>Votar</span>
                              </div>
                              {di === 1 && (
                                <AnimatedCursor
                                  x={62 + voteCursorDx}
                                  y={22 + voteCursorDy}
                                  clicking={voteClicking}
                                  opacity={voteCursorOpacity}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Flecha derecha */}
                  <div
                    style={{
                      position: 'absolute',
                      right: 16,
                      top: '44%',
                      transform: `translateY(-50%) scale(${arrowClicking ? 0.9 : 1})`,
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      backgroundColor: arrowClicking ? COLORS.LIME : COLORS.PAPER,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
                      zIndex: 8,
                    }}
                  >
                    <IconChevron dir="right" size={20} color={COLORS.INK} />
                    {inArrowPhase && (
                      <AnimatedCursor
                        x={24 + arrowCursorDx}
                        y={24 + arrowCursorDy}
                        clicking={arrowClicking}
                        opacity={arrowCursorOpacity}
                      />
                    )}
                  </div>
                </div>

                {/* Puntos indicadores del carrusel */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: 10,
                    marginTop: 18,
                  }}
                >
                  {[0, 1, 2].map((dot) => (
                    <div
                      key={dot}
                      style={{
                        width: dot === activeSlideIdx ? 28 : 10,
                        height: 10,
                        borderRadius: RADIUS.PILL,
                        backgroundColor:
                          dot === activeSlideIdx ? COLORS.LIME : 'rgba(255, 255, 255, 0.25)',
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <SceneStepFooter activeStep={2} isPortrait={isPortrait} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
