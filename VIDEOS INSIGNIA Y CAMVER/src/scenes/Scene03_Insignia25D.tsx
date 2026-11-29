import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { SafeMediaAsset } from '../components/SafeMediaAsset';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { CleanOutlineText, Tag } from '../components/ui';
import { stepSelect } from '../config/beatMap';
import {
  ASSET_PATHS,
  COLORS,
  DISPLAY_WEIGHT,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

const STACK_LINES = ['LA', 'INSIG', 'NIA'] as const;

export const Scene03_Insignia25D: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { scale, isPortrait } = getLayoutMetrics(width, height);

  const bgTextY = interpolate(frame, [0, 48], [32, -32], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subjectScale = interpolate(frame, [0, 48], [0.95, 1.11], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subjectY = interpolate(frame, [0, 48], [22, -22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fgTextY = interpolate(frame, [0, 48], [-24, 24], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const outlineColor = stepSelect(
    frame,
    [COLORS.PAPER, COLORS.LIME] as const,
    8
  );
  const invertStripes = Math.floor(frame / 8) % 2 === 1;
  const fontSize = Math.round((isPortrait ? 245 : 220) * scale);

  const lineStyle: React.CSSProperties = {
    fontFamily: FONTS.DISPLAY,
    fontWeight: DISPLAY_WEIGHT,
    fontSize,
    lineHeight: 0.82,
    letterSpacing: '-0.05em',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  };

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* Franjas horizontales #F8F8F8 / #151515 */}
      <AbsoluteFill
        style={{ display: 'grid', gridTemplateRows: '1fr 1fr 1fr 1fr' }}
      >
        {[0, 1, 2, 3].map((rowIdx) => {
          const isDark = invertStripes ? rowIdx % 2 === 0 : rowIdx % 2 === 1;
          return (
            <div
              key={`stripe-${rowIdx}`}
              style={{
                backgroundColor: isDark ? COLORS.INK : COLORS.PAPER,
              }}
            />
          );
        })}
      </AbsoluteFill>

      {/* Capa 1: texto sólido en lima */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          transform: `translate3d(0, ${bgTextY}px, 0)`,
          zIndex: 10,
        }}
      >
        {STACK_LINES.map((line) => (
          <div key={`bg-${line}`} style={{ ...lineStyle, color: COLORS.LIME }}>
            {line}
          </div>
        ))}
      </AbsoluteFill>

      {/* Capa 2: foto B/N con paralaje */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: isPortrait ? width * 0.66 : width * 0.32,
            height: isPortrait ? height * 0.44 : height * 0.68,
            transform: `translate3d(0, ${subjectY}px, 0) scale(${subjectScale})`,
            backgroundColor: COLORS.INK,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <SafeMediaAsset
            srcPath={ASSET_PATHS.HERO_SCOUT}
            fallbackLabel="SCOUT INSIGNIA 2.5D"
            fallbackYear="2027"
          />
          <Tag
            style={{ position: 'absolute', left: 16, bottom: 16 }}
            fontSize={13}
          >
            CAMVER 2027 // INSIGNIA OFICIAL
          </Tag>
        </div>
      </AbsoluteFill>

      {/* Capa 3: solamente el borde exterior limpio (sin líneas internas ni guiones) */}
      <AbsoluteFill
        style={{
          transform: `translate3d(0, ${fgTextY}px, 0)`,
          zIndex: 30,
          pointerEvents: 'none',
        }}
      >
        <CleanOutlineText
          lines={STACK_LINES}
          fontSize={fontSize}
          strokeColor={outlineColor}
          strokeWidth={4}
          lineHeight={0.82}
          letterSpacing="-0.05em"
        />
      </AbsoluteFill>

      <SwissHudOverlay
        topLeftText="GRUPO SANTA ISABEL DE HUNGRÍA"
        topRightText="LA INSIGNIA OFICIAL"
        bottomLeftText="ESPÍRITU DE CAMPAMENTO"
        bottomRightText="VALORES SCOUT"
        counterValue="2027"
        secondaryCounter="03"
        theme={invertStripes ? 'light' : 'dark'}
      />
    </AbsoluteFill>
  );
};
