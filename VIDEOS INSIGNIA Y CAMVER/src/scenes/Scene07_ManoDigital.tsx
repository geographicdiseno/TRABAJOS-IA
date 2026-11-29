import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { SafeMediaAsset } from '../components/SafeMediaAsset';
import { SplitFrameContainer } from '../components/SplitFrameContainer';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { Tag, Ticker } from '../components/ui';
import { getStepIndex } from '../config/beatMap';
import {
  ASSET_PATHS,
  COLORS,
  DISPLAY_WEIGHT,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

const BAND_TEXT = 'PNG • JPG • PDF • ALTA RESOLUCIÓN';
const COLUMN_IMAGES = [
  ASSET_PATHS.INSIGNIA_2022,
  ASSET_PATHS.HERO_SCOUT,
  ASSET_PATHS.INSIGNIA_2024,
] as const;

export const Scene07_ManoDigital: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale, isPortrait } = getLayoutMetrics(width, height);

  // Alterna cada 4 frames entre lima y #F8F8F8
  const isEvenStep = getStepIndex(frame, 4) % 2 === 0;
  const bandFont = Math.round(32 * scale) + (isPortrait ? 6 : 0);

  const bandStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: COLORS.INK,
    borderTop: `2px solid ${COLORS.PAPER}`,
    borderBottom: `2px solid ${COLORS.PAPER}`,
    padding: '14px 0',
    overflow: 'hidden',
    zIndex: 30,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK, overflow: 'hidden' }}>
      <SplitFrameContainer
        columns={3}
        letterboxHeightPx={0}
        dividerColor={COLORS.INK}
        dividerWidthPx={4}
        renderColumn={(colIdx) => (
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              backgroundColor: colIdx === 1 ? COLORS.LIME : COLORS.INK,
              overflow: 'hidden',
            }}
          >
            <SafeMediaAsset
              srcPath={COLUMN_IMAGES[colIdx % COLUMN_IMAGES.length]}
              fallbackLabel="TÉCNICA A MANO O DIGITAL"
              style={{
                opacity: colIdx === 1 ? 0.32 : 0.42,
                transform: 'scale(1.06)',
              }}
            />
            {colIdx === 1 && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: COLORS.LIME,
                  mixBlendMode: 'multiply',
                }}
              />
            )}
          </div>
        )}
      />

      <div style={{ ...bandStyle, top: isPortrait ? '16%' : '14%' }}>
        <Ticker
          text={BAND_TEXT}
          fontSize={bandFont}
          color={COLORS.PAPER}
          outline
          speed={9}
          blurPx={1.5}
        />
      </div>

      <div style={{ ...bandStyle, bottom: isPortrait ? '16%' : '14%' }}>
        <Ticker
          text={BAND_TEXT}
          fontSize={bandFont}
          color={COLORS.PAPER}
          outline
          speed={9}
          reverse
          offset={-900}
          blurPx={1.5}
        />
      </div>

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          flexDirection: 'column',
          gap: 16,
          zIndex: 40,
          pointerEvents: 'none',
        }}
      >
        <Tag
          background={COLORS.INK}
          color={COLORS.LIME}
          fontSize={isPortrait ? 13 : 15}
          style={{ border: `1.5px solid ${COLORS.LIME}` }}
        >
          Técnica libre • Escanea o fotografía tu obra
        </Tag>

        <div
          style={{
            backgroundColor: isEvenStep ? COLORS.LIME : COLORS.PAPER,
            color: COLORS.INK,
            border: `3px solid ${COLORS.INK}`,
            padding: isPortrait ? '16px 26px' : '22px 48px',
            fontFamily: FONTS.DISPLAY,
            fontWeight: DISPLAY_WEIGHT,
            fontSize: isPortrait ? 56 : 108,
            lineHeight: 0.88,
            letterSpacing: '-0.05em',
            whiteSpace: 'nowrap',
          }}
        >
          a mano - digital
        </div>
      </AbsoluteFill>

      <SwissHudOverlay
        topLeftText="DIBUJA A MANO O EN DIGITAL"
        topRightText="PNG • JPG • PDF"
        bottomLeftText="FOTO BIEN ILUMINADA Y EN ALTA RESOLUCIÓN"
        bottomRightText="CAMVER 2027"
        counterValue="2027"
        secondaryCounter="07"
        theme="dark"
      />
    </AbsoluteFill>
  );
};
