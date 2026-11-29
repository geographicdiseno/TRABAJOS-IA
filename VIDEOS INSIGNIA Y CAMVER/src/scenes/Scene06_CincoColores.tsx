import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { KineticTextMask } from '../components/KineticTextMask';
import { SafeMediaAsset } from '../components/SafeMediaAsset';
import { SplitFrameContainer } from '../components/SplitFrameContainer';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { Pill, Tag } from '../components/ui';
import { stepSelect } from '../config/beatMap';
import {
  ASSET_PATHS,
  COLORS,
  DISPLAY_WEIGHT,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

export const Scene06_CincoColores: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale, isPortrait } = getLayoutMetrics(width, height);

  // 0..24: letras masivas 5C sobre lima | 24..60: 3 franjas con la textura y un 5 central
  const isPhase1 = frame < 24;
  const fiveMode = stepSelect(
    frame,
    ['paper', 'outline', 'ink'] as const,
    4
  );

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.LIME, overflow: 'hidden' }}>
      {isPhase1 ? (
        <AbsoluteFill>
          <KineticTextMask
            text="5C"
            mode="video-mask"
            fontSize={isPortrait ? 620 : 680}
            imageSrc={ASSET_PATHS.INSIGNIA_2023}
            fallbackLabel="INSIGNIA 2023 // 5 COLORES"
            zoomDurationFrames={24}
          />
        </AbsoluteFill>
      ) : (
        <SplitFrameContainer
          columns={3}
          letterboxHeightPx={isPortrait ? 88 : 68}
          letterboxColor={COLORS.INK}
          dividerColor={COLORS.LIME}
          dividerWidthPx={6}
          columnOffsetsPx={[-20, 0, 20]}
          renderColumn={(colIdx) => (
            <div style={{ position: 'relative', width: '100%', height: '100%' }}>
              <SafeMediaAsset
                srcPath={ASSET_PATHS.INSIGNIA_2023}
                fallbackLabel={`COL ${colIdx + 1} // 5 COLORES`}
                fallbackYear="2023"
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor:
                    colIdx === 1 ? COLORS.INK : COLORS.LIME,
                  mixBlendMode: colIdx === 1 ? 'normal' : 'multiply',
                  opacity: colIdx === 1 ? 0.55 : 1,
                }}
              />
            </div>
          )}
        />
      )}

      {!isPhase1 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            gap: 14,
            pointerEvents: 'none',
            zIndex: 50,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: Math.round((isPortrait ? 680 : 560) * scale),
              lineHeight: 0.78,
              letterSpacing: '-0.05em',
              color:
                fiveMode === 'paper'
                  ? COLORS.PAPER
                  : fiveMode === 'ink'
                    ? COLORS.INK
                    : 'transparent',
              WebkitTextStroke:
                fiveMode === 'outline' ? `5px ${COLORS.PAPER}` : '0px transparent',
            }}
          >
            5
          </div>

          <Tag
            fontSize={Math.round(46 * scale)}
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              letterSpacing: '-0.03em',
              padding: '8px 26px',
            }}
          >
            Máximo 5 colores
          </Tag>

          <Pill
            background={COLORS.INK}
            color={COLORS.PAPER}
            fontSize={isPortrait ? 17 : 20}
            style={{ letterSpacing: '0.12em', textTransform: 'uppercase' }}
          >
            Forma libre (escudo • circular • irregular)
          </Pill>
        </AbsoluteFill>
      )}

      <SwissHudOverlay
        topLeftText="REGLA TÉCNICA // BORDADO E IMPRESIÓN"
        topRightText="MÁXIMO 5 COLORES"
        bottomLeftText="FORMA LIBRE: ESCUDO • CIRCULAR • IRREGULAR"
        bottomRightText="CAMVER 2027"
        counterValue="05"
        secondaryCounter="06"
        theme={isPhase1 ? 'lime' : 'dark'}
      />
    </AbsoluteFill>
  );
};
