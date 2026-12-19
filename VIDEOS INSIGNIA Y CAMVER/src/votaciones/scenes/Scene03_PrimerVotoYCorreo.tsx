import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ASSET_PATHS, COLORS, FONTS, RADIUS } from '../../config/theme';
import { VOTACIONES_PHRASES } from '../../config/votacionesVoiceTiming';
import {
  AnimatedCursor,
  DEMO_EMAIL,
  EASE_OUT_EXPO,
  EASE_SPRING_MODAL,
  IconArrowRight,
  IconCheckCircle,
  IconClose,
  IconHeart,
  IconLockCheck,
  IconMail,
  SceneStepFooter,
  UpdatedHeroBackdrop,
  VOTE_CATEGORIES,
  VOTE_SURFACE,
  VoteHeaderBar,
} from '../VotacionesUI';

export const Scene03_PrimerVotoYCorreo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronía con frases: p0=[8..110], p1=[116..269], p2=[275..465]
  const p1Start = VOTACIONES_PHRASES.s3[1].startFrame;
  const p2Start = VOTACIONES_PHRASES.s3[2].startFrame;

  const loginModalEnter = interpolate(frame, [4, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  // Sello destacado "SOLO 1 VEZ · QUEDA GUARDADO"
  const badgeEnter = interpolate(frame, [p1Start - 6, p1Start + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  // Tipeo del correo entre p1Start+8 y p1Start+86
  const typedCount = Math.floor(
    interpolate(frame, [p1Start + 8, p1Start + 86], [0, DEMO_EMAIL.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const typedEmail = DEMO_EMAIL.slice(0, typedCount);
  const showCaret = frame >= p1Start + 4 && frame < p1Start + 102 && Math.floor(frame / 10) % 2 === 0;

  // Clic en "Continuar y guardar"
  const continueClickFrame = p1Start + 114;
  const continueClicking = frame >= continueClickFrame && frame <= continueClickFrame + 12;
  const continueCursorOpacity = interpolate(
    frame,
    [p1Start + 72, p1Start + 86, continueClickFrame + 16, continueClickFrame + 24],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const continueCursorDx = interpolate(frame, [p1Start + 72, continueClickFrame - 8], [160, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const continueCursorDy = interpolate(frame, [p1Start + 72, continueClickFrame - 8], [110, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  // Cambio al modal de "Confirmar voto" al entrar p2
  const voteModalFrame = p2Start - 6;
  const showVoteModal = frame >= voteModalFrame;
  const voteModalEnter = interpolate(frame, [voteModalFrame, voteModalFrame + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  const confirmClickFrame = voteModalFrame + 66;
  const confirmClicking = frame >= confirmClickFrame && frame <= confirmClickFrame + 12;
  const confirmCursorOpacity = interpolate(
    frame,
    [voteModalFrame + 22, voteModalFrame + 34, confirmClickFrame + 14, confirmClickFrame + 22],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const confirmCursorDx = interpolate(
    frame,
    [voteModalFrame + 22, confirmClickFrame - 8],
    [160, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_OUT_EXPO },
  );
  const confirmCursorDy = interpolate(
    frame,
    [voteModalFrame + 22, confirmClickFrame - 8],
    [100, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_OUT_EXPO },
  );

  // Estado "¡Voto registrado!" tras confirmar
  const successStart = confirmClickFrame + 14;
  const isSuccess = frame >= successStart;
  const successEnter = interpolate(frame, [successStart, successStart + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  const modalMaxW = isPortrait ? 860 : 620;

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
          stepLabel="PASO 3 · CORREO UNA SOLA VEZ"
          isPortrait={isPortrait}
          rightBadge={frame >= continueClickFrame + 10 ? `${DEMO_EMAIL} · Guardado` : undefined}
        />

        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {!showVoteModal ? (
            /* MODAL 1: IDENTIFÍCATE PARA PARTICIPAR (SOLO LA PRIMERA VEZ) */
            <div
              style={{
                width: '100%',
                maxWidth: modalMaxW,
                backgroundColor: VOTE_SURFACE.MODAL_BG,
                border: `1px solid ${VOTE_SURFACE.MODAL_BORDER}`,
                borderRadius: 24,
                padding: isPortrait ? '42px 38px' : '34px 40px',
                boxShadow: '0 28px 90px rgba(0, 0, 0, 0.72)',
                textAlign: 'center',
                position: 'relative',
                opacity: loginModalEnter,
                transform: `scale(${0.88 + loginModalEnter * 0.12})`,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 20,
                  right: 20,
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconClose size={15} color={COLORS.PAPER} />
              </div>

              {/* Logo del grupo en círculo superior */}
              <div
                style={{
                  width: isPortrait ? 104 : 92,
                  height: isPortrait ? 104 : 92,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: `2px solid rgba(255, 255, 255, 0.12)`,
                  margin: '0 auto 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 12,
                }}
              >
                <Img
                  src={staticFile(ASSET_PATHS.LOGO_SANTA)}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </div>

              <div
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: 800,
                  fontSize: isPortrait ? 38 : 32,
                  color: COLORS.PAPER,
                  lineHeight: 1.15,
                  marginBottom: 10,
                }}
              >
                Identifícate para participar
              </div>

              <div
                style={{
                  fontFamily: FONTS.HUD,
                  fontSize: isPortrait ? 21 : 17,
                  color: '#D0D0D0',
                  lineHeight: 1.45,
                  marginBottom: 14,
                }}
              >
                Escribe tu correo <strong style={{ color: COLORS.LIME }}>una sola vez</strong> para
                validar tus votos y registrar tus diseños.
              </div>

              {/* Sello visual clave de "SOLO 1 VEZ · QUEDA GUARDADO" */}
              <div
                style={{
                  opacity: 0.4 + badgeEnter * 0.6,
                  transform: `scale(${0.92 + badgeEnter * 0.08})`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: 'rgba(180, 245, 86, 0.16)',
                  border: `1.5px solid ${COLORS.LIME}`,
                  color: COLORS.LIME,
                  padding: isPortrait ? '10px 18px' : '8px 16px',
                  borderRadius: RADIUS.PILL,
                  fontFamily: FONTS.HUD,
                  fontWeight: 800,
                  fontSize: isPortrait ? 18 : 15,
                  letterSpacing: '0.03em',
                  marginBottom: 20,
                }}
              >
                <IconLockCheck size={18} color={COLORS.LIME} />
                <span>SOLO 1 VEZ · QUEDA GUARDADO EN TU DISPOSITIVO</span>
              </div>

              {/* Campo input correo */}
              <div
                style={{
                  width: '100%',
                  backgroundColor: VOTE_SURFACE.INPUT_BG,
                  border:
                    typedCount > 0
                      ? `2px solid ${COLORS.LIME}`
                      : `1.5px solid ${VOTE_SURFACE.INPUT_BORDER}`,
                  borderRadius: 14,
                  padding: isPortrait ? '18px 20px' : '15px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 18,
                  textAlign: 'left',
                }}
              >
                <IconMail size={22} color={typedCount > 0 ? COLORS.LIME : COLORS.MUTED} />
                <span
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 600,
                    fontSize: isPortrait ? 23 : 19,
                    color: typedCount > 0 ? COLORS.PAPER : VOTE_SURFACE.TEXT_HINT,
                  }}
                >
                  {typedCount > 0 ? typedEmail : 'nombre@ejemplo.com'}
                  {showCaret && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 2,
                        height: isPortrait ? 24 : 20,
                        backgroundColor: COLORS.LIME,
                        marginLeft: 3,
                        verticalAlign: 'middle',
                      }}
                    />
                  )}
                </span>
              </div>

              {/* Botón Continuar y guardar */}
              <div style={{ position: 'relative', width: '100%' }}>
                <div
                  style={{
                    width: '100%',
                    backgroundColor: continueClicking ? COLORS.LIME_HOVER : COLORS.LIME,
                    color: COLORS.INK,
                    padding: isPortrait ? '18px 24px' : '15px 22px',
                    borderRadius: RADIUS.PILL,
                    fontFamily: FONTS.HUD,
                    fontWeight: 800,
                    fontSize: isPortrait ? 24 : 20,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    transform: `scale(${continueClicking ? 0.96 : 1})`,
                    boxShadow: '0 10px 28px rgba(180, 245, 86, 0.30)',
                  }}
                >
                  <span>Continuar y guardar</span>
                  <IconArrowRight size={20} color={COLORS.INK} />
                </div>

                <AnimatedCursor
                  x={(isPortrait ? 520 : 370) + continueCursorDx}
                  y={(isPortrait ? 38 : 30) + continueCursorDy}
                  clicking={continueClicking}
                  opacity={continueCursorOpacity}
                />
              </div>
            </div>
          ) : (
            /* MODAL 2: CONFIRMAR PRIMER VOTO -> ¡VOTO REGISTRADO! */
            <div
              style={{
                width: '100%',
                maxWidth: modalMaxW,
                backgroundColor: VOTE_SURFACE.MODAL_BG,
                border: `1px solid ${isSuccess ? COLORS.LIME : VOTE_SURFACE.MODAL_BORDER}`,
                borderRadius: 24,
                padding: isPortrait ? '42px 38px' : '34px 40px',
                boxShadow: isSuccess
                  ? '0 28px 90px rgba(180, 245, 86, 0.22)'
                  : '0 28px 90px rgba(0, 0, 0, 0.72)',
                textAlign: 'center',
                position: 'relative',
                opacity: voteModalEnter,
                transform: `scale(${0.9 + voteModalEnter * 0.1})`,
              }}
            >
              {!isSuccess ? (
                <div>
                  <div
                    style={{
                      width: isPortrait ? 124 : 108,
                      height: isPortrait ? 124 : 108,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: `3px solid ${VOTE_CATEGORIES[0].color}`,
                      margin: '0 auto 14px',
                    }}
                  >
                    <Img
                      src={staticFile(ASSET_PATHS.INSIGNIA_2022)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>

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
                      marginBottom: 10,
                    }}
                  >
                    A MANO
                  </div>

                  <div
                    style={{
                      fontFamily: FONTS.DISPLAY,
                      fontWeight: 800,
                      fontSize: isPortrait ? 36 : 31,
                      color: COLORS.PAPER,
                      marginBottom: 10,
                    }}
                  >
                    Votar por &ldquo;Diseño de muestra #2&rdquo;
                  </div>

                  <div
                    style={{
                      fontFamily: FONTS.HUD,
                      fontSize: isPortrait ? 20 : 17,
                      color: '#C6C6C6',
                      lineHeight: 1.45,
                      marginBottom: 24,
                    }}
                  >
                    Confirmarás tu voto con <strong style={{ color: COLORS.PAPER }}>{DEMO_EMAIL}</strong>.
                  </div>

                  <div style={{ position: 'relative', width: '100%' }}>
                    <div
                      style={{
                        width: '100%',
                        backgroundColor: confirmClicking ? COLORS.LIME_HOVER : COLORS.LIME,
                        color: COLORS.INK,
                        padding: isPortrait ? '18px 24px' : '15px 22px',
                        borderRadius: RADIUS.PILL,
                        fontFamily: FONTS.HUD,
                        fontWeight: 800,
                        fontSize: isPortrait ? 24 : 20,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        transform: `scale(${confirmClicking ? 0.96 : 1})`,
                        boxShadow: '0 10px 28px rgba(180, 245, 86, 0.34)',
                      }}
                    >
                      <IconHeart size={20} color={COLORS.INK} filled />
                      <span>Confirmar voto</span>
                    </div>

                    <AnimatedCursor
                      x={(isPortrait ? 490 : 350) + confirmCursorDx}
                      y={(isPortrait ? 36 : 28) + confirmCursorDy}
                      clicking={confirmClicking}
                      opacity={confirmCursorOpacity}
                    />
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    opacity: successEnter,
                    transform: `scale(${0.9 + successEnter * 0.1})`,
                    padding: '10px 0',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <IconCheckCircle size={isPortrait ? 86 : 74} color={COLORS.LIME} />

                  <div
                    style={{
                      fontFamily: FONTS.DISPLAY,
                      fontWeight: 800,
                      fontSize: isPortrait ? 42 : 36,
                      color: COLORS.PAPER,
                    }}
                  >
                    ¡Voto registrado!
                  </div>

                  <div
                    style={{
                      fontFamily: FONTS.HUD,
                      fontSize: isPortrait ? 22 : 19,
                      color: '#D2D2D2',
                    }}
                  >
                    Ya quedó tu voto en <strong style={{ color: VOTE_CATEGORIES[0].color }}>A MANO</strong>.
                  </div>

                  <div
                    style={{
                      marginTop: 6,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                      backgroundColor: 'rgba(180, 245, 86, 0.16)',
                      border: `1.5px solid ${COLORS.LIME}`,
                      color: COLORS.LIME,
                      padding: '10px 22px',
                      borderRadius: RADIUS.PILL,
                      fontFamily: FONTS.HUD,
                      fontWeight: 800,
                      fontSize: isPortrait ? 20 : 17,
                    }}
                  >
                    <IconHeart size={18} color={COLORS.LIME} filled />
                    <span>1 / 3 CATEGORÍAS VOTADAS · CORREO GUARDADO</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <SceneStepFooter activeStep={3} isPortrait={isPortrait} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
