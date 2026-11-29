import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { SafeMediaAsset } from '../components/SafeMediaAsset';
import { SplitFrameContainer } from '../components/SplitFrameContainer';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { HBlur, Pill, Tag } from '../components/ui';
import { getKineticWhip } from '../config/beatMap';
import {
  ASSET_PATHS,
  COLORS,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

export const Scene04_TuHistoria: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale, isPortrait } = getLayoutMetrics(width, height);

  // 0..8 whip horizontal con desenfoque | corte seco en 15 a pantalla dividida
  const isSplitPhase = frame >= 15;
  const whip = getKineticWhip(frame, 0, 8, -400, 0, 22);
  const textSize = Math.round((isPortrait ? 190 : 165) * scale);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.LIME, overflow: 'hidden' }}>
      {!isSplitPhase ? (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
          <HBlur stdDev={whip.blurPx * 0.55}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: Math.round(textSize * 0.3),
                transform: `translate3d(${whip.value}px, 0, 0)`,
              }}
            >
              {/* caja en contorno, guiño al video de referencia */}
              <div
                style={{
                  width: Math.round(textSize * 0.9),
                  height: Math.round(textSize * 0.16),
                  border: `2px solid ${COLORS.INK}`,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.HUD,
                  fontWeight: 300,
                  fontStyle: 'italic',
                  fontSize: textSize,
                  lineHeight: 0.92,
                  letterSpacing: '-0.04em',
                  color: COLORS.INK,
                  whiteSpace: 'nowrap',
                }}
              >
                Tu Historia
              </span>
            </div>
          </HBlur>
        </AbsoluteFill>
      ) : (
        <SplitFrameContainer
          columns={2}
          letterboxHeightPx={isPortrait ? 84 : 64}
          letterboxColor={COLORS.INK}
          dividerColor={COLORS.LIME}
          dividerWidthPx={6}
          renderColumn={(colIdx) => (
            <div style={{ position: 'relative', width: '100%', height: '100%' }}>
              <SafeMediaAsset
                srcPath={
                  colIdx === 0
                    ? ASSET_PATHS.INSIGNIA_2024
                    : ASSET_PATHS.INSIGNIA_2026
                }
                fallbackLabel={colIdx === 0 ? 'CAMVER 2024' : 'CAMVER 2026'}
                fallbackYear={colIdx === 0 ? '2024' : '2026'}
              />
              <Tag
                style={{
                  position: 'absolute',
                  top: isPortrait ? 104 : 86,
                  left: 24,
                }}
              >
                {colIdx === 0 ? 'Archivo // 2024' : 'Ganadora // 2026'}
              </Tag>
            </div>
          )}
        />
      )}

      {isSplitPhase && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            pointerEvents: 'none',
            zIndex: 50,
          }}
        >
          <Pill
            background={COLORS.INK}
            color={COLORS.PAPER}
            fontSize={Math.round(96 * scale)}
            style={{
              fontFamily: FONTS.HUD,
              fontWeight: 300,
              fontStyle: 'italic',
            }}
          >
            Tu Historia
          </Pill>
        </AbsoluteFill>
      )}

      <SwissHudOverlay
        topLeftText="SÉ PARTE DE LA HISTORIA"
        topRightText="ARCHIVO GGSSIH"
        bottomLeftText="INSIGNIA 2024 // 2026"
        bottomRightText="TRADICIÓN ESCULTISTA"
        counterValue="2027"
        secondaryCounter="04"
        theme={isSplitPhase ? 'dark' : 'lime'}
      />
    </AbsoluteFill>
  );
};
