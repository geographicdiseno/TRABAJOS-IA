import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { INVITACION_PHRASES } from '../../config/invitacionTiming';
import { CITRICO, INVITACION_FONTS, getInvitacionLayout } from '../invitacionTheme';
import { EditorialPill, SummerShapes, ZBottomBar, ZTopBar } from '../InvitacionUI';

export const Scene04_SeVieneCamver: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const layout = getInvitacionLayout(width, height);

  const prepPop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  const slamStart = INVITACION_PHRASES.s4[1]?.startFrame ?? 36;
  const slamPop = spring({
    frame: Math.max(0, frame - Math.max(18, slamStart - 4)),
    fps,
    config: { damping: 10, stiffness: 240, mass: 0.8 },
  });

  const camverSize = layout.isPortrait ? 168 : 162;
  const seVieneSize = layout.isPortrait ? 90 : 84;
  const pulse = frame >= slamStart ? 1 + Math.sin((frame - slamStart) * 0.22) * 0.024 : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: CITRICO.INK, overflow: 'hidden' }}>
      <SummerShapes dark accentA={CITRICO.BLUE} accentB={CITRICO.CORAL} />

      <ZTopBar
        layout={layout}
        leftText="CAMPAMENTO DE VERANO"
        leftBg="rgba(255,255,255,0.12)"
        leftFg={CITRICO.LIME}
        rightText="VERANO 2027"
        rightBg={CITRICO.CORAL}
        rightFg={CITRICO.WHITE}
        rightBorder={CITRICO.WHITE}
      />

      {/* Z3 Impacto de marca CAMVER 2027 */}
      <div
        style={{
          position: 'absolute',
          top: layout.isPortrait ? 240 : 150,
          bottom: layout.isPortrait ? 240 : 150,
          left: layout.padX,
          right: layout.padX,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          zIndex: 10,
        }}
      >
        <div
          style={{
            fontFamily: INVITACION_FONTS.MONO,
            fontWeight: 700,
            fontSize: layout.isPortrait ? 28 : 25,
            letterSpacing: '0.24em',
            color: CITRICO.LIME,
            marginBottom: 22,
            opacity: interpolate(prepPop, [0, 0.35], [0, 1], { extrapolateRight: 'clamp' }),
            transform: `translateY(${interpolate(prepPop, [0, 1], [16, 0])}px)`,
          }}
        >
          LA AVENTURA YA EMPEZÓ
        </div>

        <div
          style={{
            transform: `scale(${interpolate(slamPop, [0, 1], [0.76, 1]) * pulse})`,
            opacity: interpolate(slamPop, [0, 0.2], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          <div
            style={{
              fontFamily: INVITACION_FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: seVieneSize,
              lineHeight: 0.96,
              letterSpacing: '-0.03em',
              color: CITRICO.WHITE,
            }}
          >
            SE VIENE
          </div>
          <div
            style={{
              fontFamily: INVITACION_FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: camverSize,
              lineHeight: 0.92,
              letterSpacing: '-0.04em',
              color: CITRICO.LIME,
              textShadow: `0 10px 0 ${CITRICO.BLUE}`,
            }}
          >
            CAMVER
          </div>
          <div
            style={{
              fontFamily: INVITACION_FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: camverSize * 0.92,
              lineHeight: 0.92,
              letterSpacing: '-0.03em',
              color: CITRICO.SKY,
            }}
          >
            2027
          </div>
        </div>

        <EditorialPill
          text="C · A · M · V · E · R"
          bg="rgba(255,255,255,0.10)"
          fg={CITRICO.WHITE}
          borderColor="rgba(255,255,255,0.35)"
          fontSize={layout.isPortrait ? 26 : 24}
          mono
          style={{ marginTop: 28 }}
        />
      </div>

      <ZBottomBar
        layout={layout}
        leftNode={
          <span
            style={{
              fontFamily: INVITACION_FONTS.MONO,
              fontWeight: 700,
              fontSize: 22,
              color: '#94A3B8',
            }}
          >
            GRUPO SANTA ISABEL
          </span>
        }
        ctaText="¿DÓNDE PARTICIPAR?"
        ctaBg={CITRICO.LIME}
        ctaFg={CITRICO.INK}
      />
    </AbsoluteFill>
  );
};
