import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { DiagonalSliceText } from '../components/DiagonalSliceText';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { IrisReveal, Tag } from '../components/ui';
import {
  BrandColorHex,
  COLORS,
  DISPLAY_WEIGHT,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

export const Scene01_Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale, isPortrait } = getLayoutMetrics(width, height);

  // 0..9: iris lima sobre #151515 | 9..28: corte diagonal | 28..38: encaje en lima | 38..48: cierre en #F8F8F8
  const isIris = frame < 9;
  const isSlice = frame >= 9 && frame < 28;
  const isLockLime = frame >= 28 && frame < 38;
  const isLockPaper = frame >= 38;

  const bg: BrandColorHex = isLockLime
    ? COLORS.LIME
    : isLockPaper
      ? COLORS.PAPER
      : COLORS.INK;

  // Tamaño responsivo seguro: evita recortes en bordes en 16:9 y 9:16
  const titleSize = isPortrait ? 102 : 134;
  const scaledTitle = isPortrait ? 90 : 134;

  return (
    <AbsoluteFill style={{ backgroundColor: bg, overflow: 'hidden' }}>
      {isIris && <IrisReveal color={COLORS.LIME} durationInFrames={9} />}

      {isSlice && (
        <AbsoluteFill>
          <DiagonalSliceText
            text="CAMVER2027"
            fontSize={titleSize}
            upperColor={COLORS.LIME}
            lowerColor={COLORS.PAPER}
            slashHighlightColor={COLORS.LIME}
            lockFrame={19}
            initialOffsetPx={isPortrait ? 24 : 44}
          />
        </AbsoluteFill>
      )}

      {(isLockLime || isLockPaper) && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            gap: Math.round(26 * scale),
          }}
        >
          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: scaledTitle,
              lineHeight: 0.82,
              letterSpacing: '-0.05em',
              color: COLORS.INK,
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            CAMVER2027
          </div>
          {isLockPaper && (
            <Tag fontSize={isPortrait ? 18 : 20}>
              Concurso de diseño de insignia
            </Tag>
          )}
        </AbsoluteFill>
      )}

      {!isIris && (
        <SwissHudOverlay
          topLeftText="GRUPO SANTA ISABEL DE HUNGRÍA"
          topRightText="CONCURSO INSIGNIA // 2027"
          bottomLeftText="RAMAS 7-21 AÑOS"
          bottomRightText="CAMPAMENTO DE VERANO"
          counterValue="2027"
          secondaryCounter="01"
          theme={isLockLime ? 'lime' : isLockPaper ? 'light' : 'dark'}
        />
      )}
    </AbsoluteFill>
  );
};
