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
import { INVITACION_PHRASES } from '../../config/invitacionTiming';
import { COMPETING_BADGES } from '../insigniasData';
import { CITRICO, INVITACION_FONTS, getInvitacionLayout } from '../invitacionTheme';
import { EditorialPill, SummerShapes, ZBottomBar, ZTopBar } from '../InvitacionUI';

const MINI_BADGES = [COMPETING_BADGES[2], COMPETING_BADGES[3], COMPETING_BADGES[8]];

export const Scene03_InvitacionPositiva: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const layout = getInvitacionLayout(width, height);

  const mainPop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const phrase2Start = INVITACION_PHRASES.s3[1]?.startFrame ?? 72;
  const uploadPop = spring({
    frame: Math.max(0, frame - Math.max(20, phrase2Start - 4)),
    fps,
    config: { damping: 12, stiffness: 190 },
  });

  const titleSize = layout.isPortrait ? 72 : 66;

  return (
    <AbsoluteFill style={{ backgroundColor: CITRICO.BG, overflow: 'hidden' }}>
      <SummerShapes accentA={CITRICO.BG_SKY} accentB={CITRICO.BG_LIME} />

      <ZTopBar
        layout={layout}
        leftText="QUEDAN POCOS DÍAS"
        leftBg={CITRICO.CORAL}
        leftFg={CITRICO.WHITE}
        rightText="CAMVER 2027"
        rightBg={CITRICO.BG_LIME}
        rightFg={CITRICO.INK}
      />

      {/* Z3 Relato central positivo */}
      <div
        style={{
          position: 'absolute',
          top: layout.isPortrait ? 245 : 155,
          bottom: layout.isPortrait ? 250 : 155,
          left: layout.padX,
          right: layout.padX,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: layout.isPortrait ? 38 : 26,
          zIndex: 10,
        }}
      >
        <div
          style={{
            transform: `translateY(${interpolate(mainPop, [0, 1], [28, 0])}px)`,
            opacity: interpolate(mainPop, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          <EditorialPill
            text="¡APROVECHA!"
            bg={CITRICO.LIME}
            fg={CITRICO.INK}
            fontSize={layout.isPortrait ? 32 : 28}
            shadow
            style={{ transform: 'rotate(-2.5deg)', marginBottom: 22 }}
          />
          <div
            style={{
              fontFamily: INVITACION_FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: titleSize,
              lineHeight: 1.04,
              letterSpacing: '-0.025em',
              color: CITRICO.INK,
            }}
          >
            Elige al <span style={{ color: CITRICO.BLUE }}>ganador</span> de nuestra insignia para
            campamento de verano.
          </div>
        </div>

        {/* Tarjeta destacada sincronizada con frase 2: También puedes seguir subiendo la tuya */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            padding: layout.isPortrait ? '28px 30px' : '24px 28px',
            borderRadius: 24,
            backgroundColor: CITRICO.BG_SKY,
            border: `4px solid ${CITRICO.INK}`,
            boxShadow: `8px 8px 0 ${CITRICO.INK}`,
            transform: `translateY(${interpolate(uploadPop, [0, 1], [32, 0])}px) scale(${interpolate(
              uploadPop,
              [0, 1],
              [0.92, 1]
            )})`,
            opacity: interpolate(uploadPop, [0, 0.25], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontFamily: INVITACION_FONTS.MONO,
                fontWeight: 700,
                fontSize: 21,
                color: CITRICO.CORAL,
                marginBottom: 8,
                textTransform: 'uppercase',
              }}
            >
              ✦ CONVOCATORIA ABIERTA
            </div>
            <div
              style={{
                fontFamily: INVITACION_FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: layout.isPortrait ? 38 : 34,
                lineHeight: 1.12,
                color: CITRICO.INK,
              }}
            >
              También puedes seguir subiendo la tuya,{' '}
              <span style={{ color: CITRICO.BLUE }}>¡no te quedes fuera!</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            {MINI_BADGES.map((b, idx) => {
              const bob = Math.sin(frame * 0.16 + idx * 1.4) * 5;
              return (
                <div
                  key={b.slug}
                  style={{
                    width: layout.isPortrait ? 92 : 96,
                    height: layout.isPortrait ? 92 : 96,
                    marginLeft: idx === 0 ? 0 : -24,
                    transform: `translateY(${bob}px) rotate(${(idx - 1) * 5}deg)`,
                    filter: 'drop-shadow(0 6px 8px rgba(18,24,38,0.20))',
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
      </div>

      <ZBottomBar
        layout={layout}
        leftNode={
          <span
            style={{
              fontFamily: INVITACION_FONTS.BODY,
              fontWeight: 800,
              fontSize: 23,
              color: CITRICO.MUTED,
            }}
          >
            ¡CADA DISEÑO Y VOTO SUMA!
          </span>
        }
        ctaText="TU VOTO CUENTA ★"
        ctaBg={CITRICO.BLUE}
        ctaFg={CITRICO.WHITE}
      />
    </AbsoluteFill>
  );
};
