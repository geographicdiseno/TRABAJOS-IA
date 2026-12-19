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
import { INVITACION_PHRASES, INVITACION_TIMING } from '../../config/invitacionTiming';
import { CATEGORY_STYLE, COMPETING_BADGES } from '../insigniasData';
import { CITRICO, INVITACION_FONTS, getInvitacionLayout } from '../invitacionTheme';
import { TypewriterPlate, ZBottomBar, ZTopBar } from '../InvitacionUI';

const BG_CYCLE = [CITRICO.BG, CITRICO.BG_LIME, CITRICO.BG_SKY] as const;
const BAND_CYCLE = [CITRICO.BLUE, CITRICO.LIME, CITRICO.CORAL] as const;

export const Scene02_FlashInsignias: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const layout = getInvitacionLayout(width, height);

  const flashStart = INVITACION_TIMING.FLASH_START_FRAME;
  const perBadge = INVITACION_TIMING.FLASH_FRAMES_PER_BADGE;
  const total = COMPETING_BADGES.length;

  const relFrame = Math.max(0, frame - flashStart);
  const badgeIdx = Math.min(total - 1, Math.floor(relFrame / perBadge));
  const local = frame < flashStart ? frame : relFrame - badgeIdx * perBadge;
  const badge = COMPETING_BADGES[badgeIdx];
  const catStyle = CATEGORY_STYLE[badge.categoryKey];

  const bgColor = BG_CYCLE[badgeIdx % BG_CYCLE.length];
  const bandColor = BAND_CYCLE[badgeIdx % BAND_CYCLE.length];

  // Shutter flash on each cut (only after flashStart)
  const shutterOpacity =
    frame >= flashStart && local < 3
      ? interpolate(local, [0, 2.5], [0.58, 0], { extrapolateRight: 'clamp' })
      : 0;

  // Energetic spring pop-in + continuous lively motion (never static!)
  const popIn = spring({
    frame: local,
    fps,
    config: { damping: 11, stiffness: 280, mass: 0.7 },
  });
  const enterTilt = (badgeIdx % 2 === 0 ? -6.5 : 6.5) * (1 - Math.min(1, local / 6));
  const swayTilt = Math.sin(local * 0.34 + badgeIdx * 1.1) * 3.2;
  const floatY = Math.sin(local * 0.42 + badgeIdx) * 8;
  const breathScale = interpolate(local, [0, perBadge], [0.97, 1.06], {
    extrapolateRight: 'clamp',
  });
  const totalScale = interpolate(popIn, [0, 1], [0.76, 1]) * breathScale;

  // "Todas geniales!" celebratory burst at the end phrase
  const punchStart = INVITACION_PHRASES.s2[2]?.startFrame ?? Math.max(0, INVITACION_TIMING.S2_DUR - 38);
  const punchShow = frame >= punchStart;
  const punchPop = punchShow
    ? spring({
        frame: frame - punchStart,
        fps,
        config: { damping: 10, stiffness: 240 },
      })
    : 0;

  const badgeSize = layout.isPortrait ? 580 : 500;
  const typeSize = layout.isPortrait ? 38 : 34;

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor, overflow: 'hidden' }}>
      {/* Diagonal energetic summer ribbon behind badge */}
      <div
        style={{
          position: 'absolute',
          left: -120,
          right: -120,
          top: layout.isPortrait ? '35%' : '33%',
          height: layout.isPortrait ? 340 : 280,
          backgroundColor: bandColor,
          opacity: 0.2,
          transform: `rotate(${badgeIdx % 2 === 0 ? -6 : 5}deg)`,
          pointerEvents: 'none',
        }}
      />

      <ZTopBar
        layout={layout}
        rightText={badge.category.toUpperCase()}
        rightBg={catStyle.bg}
        rightFg={catStyle.fg}
        rightBorder={CITRICO.INK}
      />

      {/* Z3 Protagonista: Insignia real con movimiento vivo + etiqueta máquina de escribir (solo Nombre y Categoría) */}
      <div
        style={{
          position: 'absolute',
          top: layout.isPortrait ? 230 : 140,
          bottom: layout.isPortrait ? 235 : 140,
          left: layout.padX,
          right: layout.padX,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: layout.isPortrait ? 44 : 26,
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: badgeSize,
            height: badgeSize,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translateY(${floatY}px) scale(${totalScale}) rotate(${enterTilt + swayTilt}deg)`,
            filter: `drop-shadow(${Math.round(swayTilt * 1.5)}px 18px 20px rgba(18,24,38,0.26))`,
          }}
        >
          <Img
            src={staticFile(badge.file)}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        <TypewriterPlate
          text={badge.name}
          localFrame={local}
          charsPerFrame={2.5}
          fontSize={typeSize}
          maxWidth={layout.isPortrait ? 900 : 880}
        />

        {punchShow && (
          <div
            style={{
              position: 'absolute',
              top: layout.isPortrait ? 20 : 12,
              right: layout.isPortrait ? 12 : 20,
              padding: '14px 28px',
              borderRadius: 18,
              backgroundColor: CITRICO.LIME,
              color: CITRICO.INK,
              border: `4px solid ${CITRICO.INK}`,
              boxShadow: `7px 7px 0 ${CITRICO.INK}`,
              fontFamily: INVITACION_FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: layout.isPortrait ? 40 : 34,
              transform: `scale(${punchPop}) rotate(${4 + Math.sin(frame * 0.25) * 2}deg)`,
            }}
          >
            ¡TODAS GENIALES!
          </div>
        )}
      </div>

      {/* Z4 + 15-step dot bar */}
      <ZBottomBar
        layout={layout}
        leftNode={
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            {COMPETING_BADGES.map((item, idx) => (
              <div
                key={item.slug}
                style={{
                  width: idx === badgeIdx ? 28 : 10,
                  height: 10,
                  borderRadius: 999,
                  backgroundColor:
                    idx === badgeIdx
                      ? CITRICO.CORAL
                      : idx < badgeIdx
                        ? CITRICO.INK
                        : 'rgba(18,24,38,0.20)',
                }}
              />
            ))}
          </div>
        }
        ctaText="¿CUÁL ES TU FAVORITA?"
        ctaBg={CITRICO.INK}
        ctaFg={CITRICO.LIME}
      />

      {/* Shutter flash layer */}
      {shutterOpacity > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: badgeIdx % 2 === 0 ? CITRICO.WHITE : CITRICO.BG_LIME,
            opacity: shutterOpacity,
            pointerEvents: 'none',
            zIndex: 30,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
