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
import { COMPETING_BADGES, SANTA_LOGO_FILE } from '../insigniasData';
import { CITRICO, INVITACION_FONTS, getInvitacionLayout } from '../invitacionTheme';
import { EditorialPill, SummerShapes, ZBottomBar, ZTopBar } from '../InvitacionUI';

const PREVIEW_BADGES = [
  COMPETING_BADGES[0],
  COMPETING_BADGES[1],
  COMPETING_BADGES[4],
];

/** Logo Grupo Santa Isabel de Hungría con marco editorial (disco blanco + borde tinta + sombra sólida). */
const SantaLogoBadge: React.FC<{ size: number; frame: number; fps: number; delay?: number }> = ({
  size,
  frame,
  fps,
  delay = 6,
}) => {
  const p = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 12, stiffness: 170 },
  });
  const bob = Math.sin(frame * 0.1) * 6;
  const tilt = Math.sin(frame * 0.08) * 3;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: CITRICO.WHITE,
        border: `${Math.max(4, Math.round(size * 0.022))}px solid ${CITRICO.INK}`,
        boxShadow: `${Math.round(size * 0.04)}px ${Math.round(size * 0.04)}px 0 ${CITRICO.INK}`,
        padding: Math.round(size * 0.05),
        boxSizing: 'border-box',
        transform: `translateY(${bob}px) scale(${interpolate(p, [0, 1], [0.6, 1])}) rotate(${
          tilt + interpolate(p, [0, 1], [-14, 0])
        }deg)`,
        opacity: interpolate(p, [0, 0.25], [0, 1], { extrapolateRight: 'clamp' }),
      }}
    >
      <Img
        src={staticFile(SANTA_LOGO_FILE)}
        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
      />
    </div>
  );
};

export const Scene01_GanchoVerano: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const layout = getInvitacionLayout(width, height);

  const heroPop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const headlineSize = layout.isPortrait ? 92 : 84;
  const badgeSize = layout.isPortrait ? 245 : 230;

  return (
    <AbsoluteFill style={{ backgroundColor: CITRICO.BG, overflow: 'hidden' }}>
      <SummerShapes accentA={CITRICO.BG_LIME} accentB={CITRICO.BG_SKY} />

      <ZTopBar
        layout={layout}
        rightText="● VOTACIONES ABIERTAS"
        rightBg={CITRICO.LIME}
        rightFg={CITRICO.INK}
        rightMono
      />

      {/* Z3 Contenido principal */}
      {layout.isPortrait ? (
        <div
          style={{
            position: 'absolute',
            top: 235,
            left: layout.padX,
            right: layout.padX,
            bottom: 250,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            zIndex: 10,
          }}
        >
          <div
            style={{
              transform: `translateY(${interpolate(heroPop, [0, 1], [34, 0])}px)`,
              opacity: interpolate(heroPop, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' }),
            }}
          >
            <EditorialPill
              text="CAMPAMENTO DE VERANO"
              bg={CITRICO.BLUE}
              fg={CITRICO.WHITE}
              fontSize={24}
              style={{ marginBottom: 24 }}
            />
            <div
              style={{
                fontFamily: INVITACION_FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: headlineSize,
                lineHeight: 0.98,
                letterSpacing: '-0.03em',
                color: CITRICO.INK,
                textTransform: 'uppercase',
              }}
            >
              ¡TÚ ELIGES
              <br />
              <span style={{ color: CITRICO.CORAL }}>LA INSIGNIA</span>
              <br />
              GANADORA!
            </div>
            <div
              style={{
                marginTop: 24,
                fontFamily: INVITACION_FONTS.BODY,
                fontWeight: 700,
                fontSize: 30,
                lineHeight: 1.32,
                color: CITRICO.MUTED,
                maxWidth: 780,
              }}
            >
              Colores, creatividad y espíritu scout en competencia.
            </div>
          </div>

          {/* Logo Santa Isabel en el centro libre (9:16) */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <SantaLogoBadge size={400} frame={frame} fps={fps} delay={8} />
          </div>

          {/* 3 insignias flotando en arco vivo */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 10px 30px',
            }}
          >
            {PREVIEW_BADGES.map((b, idx) => {
              const p = spring({
                frame: Math.max(0, frame - 10 - idx * 5),
                fps,
                config: { damping: 12, stiffness: 170 },
              });
              const bob = Math.sin(frame * 0.14 + idx * 1.8) * 10;
              const tilt = (idx - 1) * 5 + Math.sin(frame * 0.1 + idx) * 2.5;
              const lift = idx === 1 ? -28 : 12;
              return (
                <div
                  key={b.slug}
                  style={{
                    width: badgeSize,
                    height: badgeSize,
                    transform: `translateY(${lift + bob}px) scale(${p}) rotate(${tilt}deg)`,
                    filter: 'drop-shadow(0 14px 18px rgba(18,24,38,0.22))',
                  }}
                >
                  <Img
                    src={staticFile(b.file)}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            top: 145,
            left: layout.padX,
            right: layout.padX,
            bottom: 148,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            zIndex: 10,
          }}
        >
          <div
            style={{
              width: '60%',
              transform: `translateY(${interpolate(heroPop, [0, 1], [30, 0])}px)`,
              opacity: interpolate(heroPop, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' }),
            }}
          >
            {/* Lockup horizontal: Logo Santa Isabel protagonista + identidad del grupo */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                marginBottom: 30,
              }}
            >
              <SantaLogoBadge size={204} frame={frame} fps={fps} delay={4} />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
                <EditorialPill
                  text="CAMPAMENTO DE VERANO"
                  bg={CITRICO.BLUE}
                  fg={CITRICO.WHITE}
                  fontSize={19}
                />
                <div
                  style={{
                    fontFamily: INVITACION_FONTS.DISPLAY,
                    fontWeight: 800,
                    fontSize: 27,
                    lineHeight: 1.14,
                    color: CITRICO.INK,
                  }}
                >
                  Grupo Guía y Scout
                  <br />
                  <span style={{ color: CITRICO.BLUE }}>Santa Isabel de Hungría</span>
                </div>
              </div>
            </div>

            <div
              style={{
                fontFamily: INVITACION_FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: headlineSize,
                lineHeight: 0.97,
                letterSpacing: '-0.03em',
                color: CITRICO.INK,
                textTransform: 'uppercase',
              }}
            >
              ¡TÚ ELIGES
              <br />
              <span style={{ color: CITRICO.CORAL }}>LA INSIGNIA</span>
              <br />
              GANADORA!
            </div>
            <div
              style={{
                marginTop: 22,
                fontFamily: INVITACION_FONTS.BODY,
                fontWeight: 700,
                fontSize: 27,
                lineHeight: 1.32,
                color: CITRICO.MUTED,
              }}
            >
              Colores, talento y espíritu de verano en competencia.
            </div>
          </div>

          {/* Cascada diagonal de 3 insignias vivas a la derecha */}
          <div style={{ position: 'relative', width: '37%', height: '100%' }}>
            {PREVIEW_BADGES.map((b, idx) => {
              const p = spring({
                frame: Math.max(0, frame - 8 - idx * 5),
                fps,
                config: { damping: 12, stiffness: 175 },
              });
              const positions = [
                { top: 18, right: 16 },
                { top: 236, right: 105 },
                { top: 454, right: 12 },
              ][idx];
              const bob = Math.sin(frame * 0.14 + idx * 1.9) * 9;
              const tilt = (idx % 2 === 0 ? -5 : 6) + Math.sin(frame * 0.11 + idx) * 2.5;
              return (
                <div
                  key={b.slug}
                  style={{
                    position: 'absolute',
                    top: positions.top + bob,
                    right: positions.right,
                    width: badgeSize,
                    height: badgeSize,
                    transform: `scale(${p}) rotate(${tilt}deg)`,
                    filter: 'drop-shadow(0 12px 16px rgba(18,24,38,0.22))',
                  }}
                >
                  <Img
                    src={staticFile(b.file)}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ZBottomBar
        layout={layout}
        leftNode={
          <span
            style={{
              fontFamily: INVITACION_FONTS.MONO,
              fontWeight: 700,
              fontSize: 22,
              color: CITRICO.MUTED,
            }}
          >
            VERANO FRESCO · 2027
          </span>
        }
        ctaText="MIRA LAS PARTICIPANTES"
        ctaBg={CITRICO.CORAL}
        ctaFg={CITRICO.WHITE}
      />
    </AbsoluteFill>
  );
};
