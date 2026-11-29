import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { KineticTextMask } from '../components/KineticTextMask';
import { StackedSyllableStomp } from '../components/StackedSyllableStomp';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { ASSET_PATHS, COLORS, getLayoutMetrics } from '../config/theme';

export const Scene02_Disena: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { isPortrait } = getLayoutMetrics(width, height);

  // En el frame local 24 se invierte a máscara con fondo #151515
  const isInverted = frame >= 24;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isInverted ? COLORS.INK : COLORS.LIME,
        overflow: 'hidden',
      }}
    >
      <AbsoluteFill>
        <KineticTextMask
          text="DS"
          mode={isInverted ? 'inverted-cutout' : 'video-mask'}
          fontSize={isPortrait ? 820 : 760}
          imageSrc={ASSET_PATHS.HERO_SCOUT}
          fallbackLabel="HERO SCOUT"
          cutoutBgColor={COLORS.INK}
          strokeColor={COLORS.LIME}
          strokeWidth={3}
          zoomDurationFrames={36}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20,
        }}
      >
        <StackedSyllableStomp
          lines={['DI', 'SE', 'ÑA']}
          stepFrames={8}
          fontSize={isPortrait ? 310 : 250}
          invertAtFrame={24}
          primaryFill={COLORS.INK}
          secondaryFill={COLORS.PAPER}
          outlineColor={COLORS.PAPER}
        />
      </AbsoluteFill>

      <SwissHudOverlay
        topLeftText="GRUPO SANTA ISABEL DE HUNGRÍA"
        topRightText="CONVOCATORIA ABIERTA"
        bottomLeftText="DISEÑA LA INSIGNIA"
        bottomRightText="CAMVER 2027"
        counterValue="2027"
        secondaryCounter="02"
        theme={isInverted ? 'dark' : 'lime'}
      />
    </AbsoluteFill>
  );
};
