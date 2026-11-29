import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { KineticTextMask } from '../components/KineticTextMask';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { Tag } from '../components/ui';
import {
  ASSET_PATHS,
  BrandColorHex,
  COLORS,
  DISPLAY_WEIGHT,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

export const Scene05_ConcursoOficial: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale, isPortrait, padX, padY } = getLayoutMetrics(width, height);

  // En el frame local 20 el fondo parpadea a lima durante 8 frames y vuelve a #F8F8F8
  const isFlash = frame >= 20 && frame < 28;
  const bg: BrandColorHex = isFlash ? COLORS.LIME : COLORS.PAPER;

  const copyStyle: React.CSSProperties = {
    fontFamily: FONTS.HUD,
    fontWeight: 500,
    fontSize: isPortrait ? 17 : 16,
    lineHeight: 1.55,
    color: COLORS.INK,
    borderLeft: `2px solid ${COLORS.INK}`,
    paddingLeft: 18,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: bg, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          top: padY * 1.15,
          left: padX,
          right: padX,
          display: 'grid',
          gridTemplateColumns: isPortrait ? '1fr' : 'auto 1fr 1fr',
          gap: isPortrait ? 20 : 48,
          alignItems: 'start',
          borderBottom: `3px solid ${COLORS.INK}`,
          paddingBottom: 24,
          zIndex: 30,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.DISPLAY,
            fontWeight: DISPLAY_WEIGHT,
            fontSize: Math.round(180 * scale),
            lineHeight: 0.78,
            letterSpacing: '-0.05em',
            color: COLORS.INK,
          }}
        >
          27
        </div>

        <div style={copyStyle}>
          <Tag
            background={isFlash ? COLORS.INK : COLORS.LIME}
            color={isFlash ? COLORS.PAPER : COLORS.INK}
            fontSize={12}
            style={{ marginBottom: 10 }}
          >
            Convocatoria oficial
          </Tag>
          <br />
          Buscamos el diseño oficial para la insignia del campamento de verano
          2027. Prepara tus materiales, deja volar tu imaginación y sé parte de
          la historia de nuestro Grupo Scout.
        </div>

        <div style={copyStyle}>
          <Tag
            background={isFlash ? COLORS.INK : COLORS.LIME}
            color={isFlash ? COLORS.PAPER : COLORS.INK}
            fontSize={12}
            style={{ marginBottom: 10 }}
          >
            Temática
          </Tag>
          <br />
          Debe representar el espíritu del campamento de verano y los valores
          de nuestro Grupo Scout.
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: isPortrait ? '36%' : '30%',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 20,
        }}
      >
        <KineticTextMask
          text={['CONCURSO', 'OFICIAL -']}
          mode={isFlash ? 'solid-fill' : 'video-mask'}
          fillColor={COLORS.INK}
          fontSize={isPortrait ? 114 : 136}
          imageSrc={ASSET_PATHS.HERO_SCOUT}
          fallbackLabel="CONCURSO OFICIAL 2027"
          textAlign="left"
          zoomDurationFrames={54}
        />
      </div>

      <SwissHudOverlay
        topLeftText="GRUPO SANTA ISABEL DE HUNGRÍA"
        topRightText="BASES OFICIALES"
        bottomLeftText="DIBUJA A MANO O EN DIGITAL"
        bottomRightText="CAMVER 2027"
        counterValue="2027"
        secondaryCounter="05"
        theme={isFlash ? 'lime' : 'light'}
      />
    </AbsoluteFill>
  );
};
