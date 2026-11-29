import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ASSET_PATHS } from './config/theme';
import {
  fontFamily as caveatFont,
  loadFont as loadCaveat,
} from '@remotion/google-fonts/Caveat';
import {
  fontFamily as fredokaFont,
  loadFont as loadFredoka,
} from '@remotion/google-fonts/Fredoka';
import {
  fontFamily as monoFont,
  loadFont as loadSpaceMono,
} from '@remotion/google-fonts/SpaceMono';

let sketchFontsLoaded = false;
const ensureSketchFontsLoaded = (): void => {
  if (sketchFontsLoaded || typeof window === 'undefined') {
    return;
  }
  sketchFontsLoaded = true;
  loadCaveat('normal', { weights: ['700'], subsets: ['latin'] });
  loadFredoka('normal', { weights: ['700'], subsets: ['latin'] });
  loadSpaceMono('normal', { weights: ['700'], subsets: ['latin'] });
};

const PALETTE = {
  paper: '#FBF7EE',
  grid: 'rgba(43, 89, 195, 0.11)',
  marginRed: 'rgba(255, 90, 54, 0.38)',
  ink: '#1E1E24',
  coral: '#FF5A36',
  yellow: '#FFD13B',
  cobalt: '#2B59C3',
  mint: '#2EC4B6',
  white: '#FFFFFF',
};

const UPLOAD_URL = 'concurso-insignia-ggssih.netlify.app';

/**
 * Hand-Drawn Notebook Paper Backdrop + SVG Line-Boil Filter
 */
const SketchPaperBackground: React.FC<{
  isPortrait: boolean;
  frame: number;
}> = ({ isPortrait, frame }) => {
  // Change turbulence seed every 4 frames for authentic hand-drawn "line boil"
  const boilSeed = Math.floor(frame / 4) % 6;
  const gridStep = isPortrait ? 38 : 44;
  const marginX = isPortrait ? 86 : 140;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.paper,
        backgroundImage: `
          linear-gradient(${PALETTE.grid} 1.5px, transparent 1.5px),
          linear-gradient(90deg, ${PALETTE.grid} 1.5px, transparent 1.5px)
        `,
        backgroundSize: `${gridStep}px ${gridStep}px`,
        overflow: 'hidden',
      }}
    >
      {/* SVG Filter Definition for Hand-Drawn Wobbly Stroke Effect */}
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id="sketch-boil-filter" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.018"
              numOctaves={2}
              seed={boilSeed}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={3.6}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* School Notebook Red Vertical Margin Line */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: marginX,
          width: 3,
          backgroundColor: PALETTE.marginRed,
        }}
      />

      {/* Notebook Binder Holes on the left */}
      {Array.from({ length: isPortrait ? 9 : 6 }).map((_, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            left: isPortrait ? 28 : 48,
            top: isPortrait ? 140 + idx * 205 : 110 + idx * 175,
            width: isPortrait ? 28 : 34,
            height: isPortrait ? 28 : 34,
            borderRadius: '50%',
            backgroundColor: '#E5DFD0',
            border: `2.5px solid ${PALETTE.ink}`,
            boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.18)',
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

/**
 * SCENE 1 (0s - 4s | Frames 0 - 120):
 * El Primer Trazo — Lápiz animado dibujando garabatos creativos a mano alzada
 */
const Scene1_PrimerTrazo: React.FC<{ isPortrait: boolean }> = ({ isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const strokeProgress = interpolate(frame, [0, 55], [1400, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const highlightProgress = interpolate(frame, [28, 75], [900, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const titlePop = spring({
    frame: Math.max(0, frame - 22),
    fps,
    config: { damping: 12, stiffness: 150 },
  });

  const subPop = spring({
    frame: Math.max(0, frame - 48),
    fps,
    config: { damping: 14, stiffness: 140 },
  });

  const pencilX = interpolate(frame, [0, 55], [isPortrait ? 180 : 320, isPortrait ? 840 : 1480], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const pencilY = interpolate(
    frame,
    [0, 18, 36, 55],
    isPortrait ? [980, 620, 880, 540] : [640, 290, 560, 270],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  const pencilWobble = Math.sin(frame * 0.35) * 8;

  return (
    <AbsoluteFill
      style={{
        filter: 'url(#sketch-boil-filter)',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {/* Hand-drawn SVG Canvas */}
      <svg
        viewBox={isPortrait ? '0 0 1080 1920' : '0 0 1920 1080'}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        {/* Yellow Highlighter Under-stroke */}
        <path
          d={
            isPortrait
              ? 'M 190 1120 Q 540 1040, 890 1110'
              : 'M 420 670 Q 960 600, 1520 660'
          }
          fill="none"
          stroke={PALETTE.yellow}
          strokeWidth={isPortrait ? 56 : 64}
          strokeLinecap="round"
          strokeDasharray={900}
          strokeDashoffset={highlightProgress}
          opacity={0.75}
        />

        {/* Cobalt Blue Freehand Loop Line */}
        <path
          d={
            isPortrait
              ? 'M 170 980 C 340 520, 580 1180, 740 660 C 820 460, 880 620, 910 520'
              : 'M 320 650 C 610 180, 980 790, 1260 320 C 1390 140, 1450 380, 1540 260'
          }
          fill="none"
          stroke={PALETTE.cobalt}
          strokeWidth={isPortrait ? 12 : 14}
          strokeLinecap="round"
          strokeDasharray={1400}
          strokeDashoffset={strokeProgress}
        />

        {/* Playful Doodles: Stars & Sparkles */}
        <g
          transform={
            isPortrait ? 'translate(240, 520)' : 'translate(420, 240)'
          }
          style={{ transform: `scale(${titlePop})` }}
        >
          <path
            d="M 0 -45 L 12 -12 L 45 0 L 12 12 L 0 45 L -12 12 L -45 0 L -12 -12 Z"
            fill={PALETTE.yellow}
            stroke={PALETTE.ink}
            strokeWidth={5}
            strokeLinejoin="round"
          />
        </g>

        <g
          transform={
            isPortrait ? 'translate(840, 1340)' : 'translate(1540, 760)'
          }
          style={{ transform: `scale(${subPop})` }}
        >
          <circle
            cx={0}
            cy={0}
            r={38}
            fill={PALETTE.mint}
            stroke={PALETTE.ink}
            strokeWidth={5}
          />
          <path
            d="M -16 -6 L -6 -6 M 6 -6 L 16 -6 M -16 12 Q 0 26 16 12"
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={5}
            strokeLinecap="round"
          />
        </g>

        {/* Animated Hand-Drawn Pencil */}
        <g
          transform={`translate(${pencilX}, ${pencilY}) rotate(${28 + pencilWobble})`}
        >
          {/* Pencil Tip Cone */}
          <polygon
            points="0,0 44,0 22,-52"
            fill="#F4D39B"
            stroke={PALETTE.ink}
            strokeWidth={6}
            strokeLinejoin="round"
          />
          {/* Graphite Lead */}
          <polygon points="13,-30 31,-30 22,-52" fill={PALETTE.ink} />
          {/* Pencil Body */}
          <rect
            x={0}
            y={0}
            width={44}
            height={120}
            rx={4}
            fill={PALETTE.coral}
            stroke={PALETTE.ink}
            strokeWidth={6}
          />
          {/* Metal Ferrule & Eraser */}
          <rect
            x={0}
            y={120}
            width={44}
            height={20}
            fill="#D8D8D8"
            stroke={PALETTE.ink}
            strokeWidth={6}
          />
          <rect
            x={0}
            y={140}
            width={44}
            height={28}
            rx={8}
            fill="#FF99AC"
            stroke={PALETTE.ink}
            strokeWidth={6}
          />
        </g>
      </svg>

      {/* Main Callout Card */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: isPortrait ? '0 70px' : '0 120px',
          marginLeft: isPortrait ? 30 : 40,
          transform: `scale(${titlePop}) rotate(-2deg)`,
        }}
      >
        {/* Official Group Logo Sticker */}
        <div
          style={{
            width: isPortrait ? 132 : 124,
            height: isPortrait ? 132 : 124,
            borderRadius: '50%',
            backgroundColor: PALETTE.white,
            border: `5px solid ${PALETTE.ink}`,
            boxShadow: `8px 8px 0px ${PALETTE.ink}`,
            padding: 12,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Img
            src={staticFile(ASSET_PATHS.LOGO_SANTA)}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        <div
          style={{
            backgroundColor: PALETTE.white,
            border: `6px solid ${PALETTE.ink}`,
            borderRadius: 28,
            padding: isPortrait ? '28px 42px' : '32px 64px',
            boxShadow: `12px 12px 0px ${PALETTE.ink}`,
          }}
        >
          <div
            style={{
              fontFamily: caveatFont,
              fontSize: isPortrait ? 64 : 74,
              fontWeight: 700,
              color: PALETTE.cobalt,
              lineHeight: 1.05,
            }}
          >
            ¿Tienes papel y lápiz a mano?
          </div>
          <div
            style={{
              fontFamily: fredokaFont,
              fontSize: isPortrait ? 68 : 88,
              fontWeight: 700,
              color: PALETTE.ink,
              lineHeight: 1.05,
              marginTop: 8,
            }}
          >
            ¡TODO GRAN DISEÑO
          </div>
          <div
            style={{
              fontFamily: fredokaFont,
              fontSize: isPortrait ? 68 : 88,
              fontWeight: 700,
              color: PALETTE.coral,
              lineHeight: 1.05,
            }}
          >
            EMPIEZA CON UN TRAZO!
          </div>
        </div>

        {/* Subtitle Tag */}
        <div
          style={{
            marginTop: 32,
            backgroundColor: PALETTE.mint,
            border: `5px solid ${PALETTE.ink}`,
            borderRadius: 999,
            padding: isPortrait ? '14px 36px' : '16px 48px',
            boxShadow: `7px 7px 0px ${PALETTE.ink}`,
            transform: `scale(${subPop}) rotate(2.5deg)`,
            fontFamily: fredokaFont,
            fontSize: isPortrait ? 34 : 40,
            fontWeight: 700,
            color: PALETTE.ink,
          }}
        >
          ✏️ Concurso Oficial de Insignia CAMVER 2027
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * SCENE 2 (4s - 9s | Frames 120 - 270):
 * Presentación Lúdica de la Categoría "¡A MANO!"
 */
const Scene2_ExplosionCategoria: React.FC<{ isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const badgeSpring = spring({
    frame,
    fps,
    config: { damping: 11, stiffness: 160 },
  });

  const markerWipe = interpolate(frame, [12, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const smileDraw = interpolate(frame, [30, 75], [600, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const floatWobble = Math.sin(frame * 0.14) * 6;

  return (
    <AbsoluteFill
      style={{
        filter: 'url(#sketch-boil-filter)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingLeft: isPortrait ? 40 : 60,
      }}
    >
      {/* Decorative Hand-Drawn Burst Rays & Stars */}
      <svg
        viewBox={isPortrait ? '0 0 1080 1920' : '0 0 1920 1080'}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        {/* Left & Right Exclamation Burst Lines */}
        <g
          stroke={PALETTE.coral}
          strokeWidth={10}
          strokeLinecap="round"
          opacity={badgeSpring}
        >
          {isPortrait ? (
            <>
              <line x1={180} y1={520} x2={260} y2={580} />
              <line x1={150} y1={640} x2={245} y2={650} />
              <line x1={900} y1={520} x2={820} y2={580} />
              <line x1={930} y1={640} x2={835} y2={650} />
            </>
          ) : (
            <>
              <line x1={280} y1={240} x2={380} y2={310} />
              <line x1={250} y1={380} x2={365} y2={395} />
              <line x1={1680} y1={240} x2={1580} y2={310} />
              <line x1={1710} y1={380} x2={1595} y2={395} />
            </>
          )}
        </g>

        {/* Big Hand-Drawn Smiley Curve Under the Title */}
        <path
          d={
            isPortrait
              ? 'M 250 1320 Q 560 1510, 860 1310'
              : 'M 580 860 Q 980 1010, 1380 850'
          }
          fill="none"
          stroke={PALETTE.coral}
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray={600}
          strokeDashoffset={smileDraw}
        />
      </svg>

      {/* Center Sketch Frame */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `scale(${badgeSpring}) translateY(${floatWobble}px)`,
        }}
      >
        {/* Top Ribbon */}
        <div
          style={{
            backgroundColor: PALETTE.cobalt,
            color: PALETTE.white,
            fontFamily: fredokaFont,
            fontSize: isPortrait ? 38 : 44,
            fontWeight: 700,
            padding: isPortrait ? '12px 42px' : '14px 54px',
            borderRadius: 18,
            border: `5px solid ${PALETTE.ink}`,
            boxShadow: `8px 8px 0px ${PALETTE.ink}`,
            transform: 'rotate(-2deg)',
            marginBottom: -22,
            zIndex: 3,
            letterSpacing: '0.04em',
          }}
        >
          PRESENTAMOS LA CATEGORÍA:
        </div>

        {/* Dashed Sketch Box */}
        <div
          style={{
            position: 'relative',
            backgroundColor: PALETTE.white,
            border: `7px dashed ${PALETTE.ink}`,
            borderRadius: 36,
            padding: isPortrait ? '64px 56px 50px' : '68px 110px 56px',
            boxShadow: `16px 16px 0px ${PALETTE.ink}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {/* Animated Yellow Marker Highlight Behind Text */}
          <div
            style={{
              position: 'absolute',
              top: isPortrait ? '38%' : '36%',
              left: '6%',
              width: `${88 * markerWipe}%`,
              height: isPortrait ? 120 : 145,
              backgroundColor: PALETTE.yellow,
              borderRadius: 16,
              transform: 'rotate(-1.5deg)',
              zIndex: 0,
            }}
          />

          <div
            style={{
              position: 'relative',
              zIndex: 1,
              fontFamily: fredokaFont,
              fontSize: isPortrait ? 148 : 190,
              fontWeight: 700,
              color: PALETTE.ink,
              lineHeight: 0.95,
              letterSpacing: '-0.02em',
              textShadow: `5px 5px 0px ${PALETTE.white}`,
            }}
          >
            ¡A MANO!
          </div>

          <div
            style={{
              position: 'relative',
              zIndex: 1,
              marginTop: 22,
              fontFamily: caveatFont,
              fontSize: isPortrait ? 58 : 68,
              fontWeight: 700,
              color: PALETTE.cobalt,
              textAlign: 'center',
            }}
          >
            Dibujo libre, pintura, lápices, plumones y pura creatividad
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * SCENE 3 (9s - 14s | Frames 270 - 420):
 * ¿Cómo funciona? 3 Pasos Lúdicos y muy entendibles
 */
const Scene3_ComoFunciona: React.FC<{ isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const steps = [
    {
      num: '1',
      title: 'DIBUJA EN PAPEL',
      desc: 'Usa lápices de palo, plumones, acuarela, témpera o tinta.',
      bg: PALETTE.white,
      accent: PALETTE.mint,
      rotate: '-2deg',
      icon: (
        <svg viewBox="0 0 120 120" style={{ width: 92, height: 92 }}>
          <circle
            cx={60}
            cy={60}
            r={48}
            fill={PALETTE.mint}
            opacity={0.35}
          />
          <path
            d="M 32 88 L 86 34 M 72 26 L 94 48"
            stroke={PALETTE.coral}
            strokeWidth={10}
            strokeLinecap="round"
          />
          <circle
            cx={60}
            cy={60}
            r={46}
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={5}
            strokeDasharray="10 6"
          />
        </svg>
      ),
    },
    {
      num: '2',
      title: 'CREA TU INSIGNIA',
      desc: 'Incluye los elementos scout e imagina la aventura CAMVER 2027.',
      bg: PALETTE.yellow,
      accent: PALETTE.coral,
      rotate: '1.8deg',
      icon: (
        <svg viewBox="0 0 120 120" style={{ width: 92, height: 92 }}>
          <path
            d="M 60 96 C 24 72, 26 34, 60 50 C 94 34, 96 72, 60 96 Z"
            fill={PALETTE.coral}
            stroke={PALETTE.ink}
            strokeWidth={5}
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      num: '3',
      title: 'TÓMALE UNA FOTO',
      desc: 'Con buena luz y súbela directo a la página oficial del concurso.',
      bg: PALETTE.white,
      accent: PALETTE.cobalt,
      rotate: '-1.5deg',
      icon: (
        <svg viewBox="0 0 120 120" style={{ width: 92, height: 92 }}>
          <rect
            x={20}
            y={34}
            width={80}
            height={56}
            rx={12}
            fill={PALETTE.cobalt}
            stroke={PALETTE.ink}
            strokeWidth={5}
          />
          <circle
            cx={60}
            cy={62}
            r={16}
            fill={PALETTE.yellow}
            stroke={PALETTE.ink}
            strokeWidth={5}
          />
          <rect
            x={42}
            y={22}
            width={36}
            height={14}
            rx={4}
            fill={PALETTE.coral}
            stroke={PALETTE.ink}
            strokeWidth={4}
          />
        </svg>
      ),
    },
  ];

  return (
    <AbsoluteFill
      style={{
        filter: 'url(#sketch-boil-filter)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: isPortrait ? '110px 60px 100px 110px' : '90px 90px 90px 170px',
      }}
    >
      {/* Header Title */}
      <div
        style={{
          fontFamily: fredokaFont,
          fontSize: isPortrait ? 58 : 66,
          fontWeight: 700,
          color: PALETTE.ink,
          marginBottom: isPortrait ? 34 : 44,
          textAlign: 'center',
          backgroundColor: PALETTE.mint,
          padding: '10px 38px',
          borderRadius: 20,
          border: `5px solid ${PALETTE.ink}`,
          boxShadow: `8px 8px 0px ${PALETTE.ink}`,
        }}
      >
        ¿CÓMO PARTICIPAR EN 3 PASOS?
      </div>

      {/* Cards Container */}
      <div
        style={{
          display: 'flex',
          flexDirection: isPortrait ? 'column' : 'row',
          gap: isPortrait ? 28 : 38,
          width: '100%',
          justifyContent: 'center',
          alignItems: 'stretch',
        }}
      >
        {steps.map((step, i) => {
          const cardPop = spring({
            frame: Math.max(0, frame - i * 16),
            fps,
            config: { damping: 12, stiffness: 150 },
          });

          return (
            <div
              key={step.num}
              style={{
                flex: 1,
                backgroundColor: step.bg,
                border: `6px solid ${PALETTE.ink}`,
                borderRadius: 28,
                padding: isPortrait ? '24px 30px' : '34px 32px',
                boxShadow: `12px 12px 0px ${PALETTE.ink}`,
                display: 'flex',
                flexDirection: isPortrait ? 'row' : 'column',
                alignItems: 'center',
                gap: isPortrait ? 24 : 18,
                transform: `scale(${cardPop}) rotate(${step.rotate})`,
              }}
            >
              {/* Number + Icon */}
              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: -10,
                    left: -10,
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    backgroundColor: PALETTE.coral,
                    border: `4px solid ${PALETTE.ink}`,
                    fontFamily: fredokaFont,
                    fontSize: 26,
                    fontWeight: 700,
                    color: PALETTE.white,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {step.num}
                </div>
                {step.icon}
              </div>

              {/* Text Content */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isPortrait ? 'flex-start' : 'center',
                  textAlign: isPortrait ? 'left' : 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: fredokaFont,
                    fontSize: isPortrait ? 40 : 42,
                    fontWeight: 700,
                    color: PALETTE.ink,
                    lineHeight: 1.05,
                  }}
                >
                  {step.title}
                </div>
                <div
                  style={{
                    fontFamily: caveatFont,
                    fontSize: isPortrait ? 38 : 42,
                    fontWeight: 700,
                    color: PALETTE.ink,
                    lineHeight: 1.12,
                    marginTop: 8,
                  }}
                >
                  {step.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * SCENE 4 (14s - 17s | Frames 420 - 510):
 * Sello de Autenticidad: "¡No necesitas ser experto, importa tu idea!"
 */
const Scene4_Autenticidad: React.FC<{ isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const popMain = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 150 },
  });

  const circleDraw = interpolate(frame, [10, 52], [1600, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 32),
    fps,
    config: { damping: 10, stiffness: 180 },
  });

  return (
    <AbsoluteFill
      style={{
        filter: 'url(#sketch-boil-filter)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingLeft: isPortrait ? 40 : 60,
      }}
    >
      {/* Hand-drawn Red Circle Highlight SVG */}
      <svg
        viewBox={isPortrait ? '0 0 1080 1920' : '0 0 1920 1080'}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <ellipse
          cx={isPortrait ? 560 : 990}
          cy={isPortrait ? 960 : 540}
          rx={isPortrait ? 430 : 670}
          ry={isPortrait ? 270 : 250}
          fill={PALETTE.yellow}
          opacity={0.32}
        />
        <ellipse
          cx={isPortrait ? 560 : 990}
          cy={isPortrait ? 960 : 540}
          rx={isPortrait ? 430 : 670}
          ry={isPortrait ? 270 : 250}
          fill="none"
          stroke={PALETTE.coral}
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray={1600}
          strokeDashoffset={circleDraw}
        />
      </svg>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: isPortrait ? '0 80px' : '0 160px',
          transform: `scale(${popMain})`,
        }}
      >
        <div
          style={{
            fontFamily: caveatFont,
            fontSize: isPortrait ? 68 : 82,
            fontWeight: 700,
            color: PALETTE.cobalt,
          }}
        >
          Sin programas complicados ni moldes...
        </div>

        <div
          style={{
            fontFamily: fredokaFont,
            fontSize: isPortrait ? 86 : 118,
            fontWeight: 700,
            color: PALETTE.ink,
            lineHeight: 0.98,
            marginTop: 10,
          }}
        >
          100% PULSO, ALMA
        </div>
        <div
          style={{
            fontFamily: fredokaFont,
            fontSize: isPortrait ? 86 : 118,
            fontWeight: 700,
            color: PALETTE.coral,
            lineHeight: 0.98,
          }}
        >
          Y TALENTO HUMANO
        </div>

        {/* Rubber Stamp Badge */}
        <div
          style={{
            marginTop: 38,
            backgroundColor: PALETTE.white,
            border: `6px solid ${PALETTE.ink}`,
            borderRadius: 20,
            padding: isPortrait ? '16px 38px' : '18px 52px',
            boxShadow: `10px 10px 0px ${PALETTE.ink}`,
            transform: `scale(${stampPop}) rotate(-3deg)`,
            fontFamily: fredokaFont,
            fontSize: isPortrait ? 38 : 46,
            fontWeight: 700,
            color: PALETTE.ink,
          }}
        >
          ⭐ ¡Cada trazo cuenta tu historia Scout!
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * SCENE 5 (17s - 20s | Frames 510 - 600):
 * Cierre Lúdico + Página Oficial para subir los trabajos
 * URL: concurso-insignia-ggssih.netlify.app
 */
const Scene5_CierreWebCTA: React.FC<{ isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const ctaPop = spring({
    frame,
    fps,
    config: { damping: 11, stiffness: 160 },
  });

  const urlPop = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 12, stiffness: 150 },
  });

  const arrowDraw = interpolate(frame, [10, 42], [400, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const pulse = 1 + Math.sin(frame * 0.25) * 0.025;

  return (
    <AbsoluteFill
      style={{
        filter: 'url(#sketch-boil-filter)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingLeft: isPortrait ? 45 : 70,
      }}
    >
      {/* Hand-drawn Converging Arrows Pointing to the Upload Website */}
      <svg
        viewBox={isPortrait ? '0 0 1080 1920' : '0 0 1920 1080'}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <g
          fill="none"
          stroke={PALETTE.cobalt}
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={400}
          strokeDashoffset={arrowDraw}
        >
          {isPortrait ? (
            <>
              <path d="M 555 310 L 555 470 M 515 425 L 555 475 L 595 425" />
              <path d="M 220 1560 Q 380 1480 460 1390 M 405 1395 L 465 1385 L 455 1445" />
              <path d="M 890 1560 Q 730 1480 650 1390 M 705 1395 L 645 1385 L 655 1445" />
            </>
          ) : (
            <>
              <path d="M 240 280 Q 380 380 510 430 M 455 445 L 515 435 L 485 380" />
              <path d="M 1720 280 Q 1580 380 1450 430 M 1505 445 L 1445 435 L 1475 380" />
            </>
          )}
        </g>
      </svg>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: isPortrait ? 32 : 24,
          maxWidth: isPortrait ? 920 : 1460,
          width: '100%',
          padding: isPortrait ? '0 36px' : '0 60px',
        }}
      >
        {/* Official Group Logo Sticker */}
        <div
          style={{
            width: isPortrait ? 150 : 138,
            height: isPortrait ? 150 : 138,
            borderRadius: '50%',
            backgroundColor: PALETTE.white,
            border: `6px solid ${PALETTE.ink}`,
            boxShadow: `10px 10px 0px ${PALETTE.ink}`,
            padding: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            transform: `scale(${ctaPop})`,
          }}
        >
          <Img
            src={staticFile(ASSET_PATHS.LOGO_SANTA)}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        {/* Top Action Badge */}
        <div
          style={{
            backgroundColor: PALETTE.coral,
            border: `7px solid ${PALETTE.ink}`,
            borderRadius: 32,
            padding: isPortrait ? '30px 44px' : '32px 76px',
            boxShadow: `14px 14px 0px ${PALETTE.ink}`,
            textAlign: 'center',
            transform: `scale(${ctaPop}) rotate(-1.5deg)`,
          }}
        >
          <div
            style={{
              fontFamily: fredokaFont,
              fontSize: isPortrait ? 36 : 42,
              fontWeight: 700,
              color: PALETTE.yellow,
              letterSpacing: '0.04em',
            }}
          >
            ¡HAZ QUE TU TRAZO SEA HISTORIA EN CAMVER 2027!
          </div>
          <div
            style={{
              fontFamily: fredokaFont,
              fontSize: isPortrait ? 72 : 96,
              fontWeight: 700,
              color: PALETTE.white,
              lineHeight: 0.98,
              marginTop: 6,
            }}
          >
            CATEGORÍA: ¡A MANO!
          </div>
        </div>

        {/* Prominent Website Upload Sticker Box */}
        <div
          style={{
            backgroundColor: PALETTE.yellow,
            border: `7px solid ${PALETTE.ink}`,
            borderRadius: 28,
            padding: isPortrait ? '32px 36px' : '32px 68px',
            boxShadow: `16px 16px 0px ${PALETTE.ink}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            transform: `scale(${urlPop * pulse}) rotate(1deg)`,
            width: '100%',
          }}
        >
          <div
            style={{
              backgroundColor: PALETTE.ink,
              color: PALETTE.white,
              fontFamily: fredokaFont,
              fontSize: isPortrait ? 30 : 34,
              fontWeight: 700,
              padding: '8px 28px',
              borderRadius: 999,
              marginBottom: 16,
              letterSpacing: '0.05em',
            }}
          >
            📸 SUBE TU TRABAJO AQUÍ:
          </div>

          <div
            style={{
              fontFamily: monoFont,
              fontSize: isPortrait ? 36 : 54,
              fontWeight: 700,
              color: PALETTE.ink,
              backgroundColor: PALETTE.white,
              border: `5px solid ${PALETTE.ink}`,
              borderRadius: 18,
              padding: isPortrait ? '18px 22px' : '18px 42px',
              wordBreak: 'break-all',
              lineHeight: 1.15,
              boxShadow: `6px 6px 0px ${PALETTE.cobalt}`,
            }}
          >
            {UPLOAD_URL}
          </div>

          <div
            style={{
              fontFamily: caveatFont,
              fontSize: isPortrait ? 46 : 52,
              fontWeight: 700,
              color: PALETTE.cobalt,
              marginTop: 14,
            }}
          >
            ¡Fotografía tu dibujo a mano, súbelo a la web y participa!
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * MASTER 20-SECOND (600 FRAMES @ 30FPS) COMPOSITION FOR "A MANO"
 * Supports both 16:9 (1920x1080) and 9:16 (1080x1920)
 */
export const CategoriaAManoVideo: React.FC = () => {
  ensureSketchFontsLoaded();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;

  return (
    <AbsoluteFill>
      <SketchPaperBackground isPortrait={isPortrait} frame={frame} />

      {/* Base musical suave de fondo (no invasiva, protagonismo total para la voz en off) */}
      <Audio
        src={staticFile('assets/audio/aberrantrealities-since-a-sensei-557253.mp3')}
        volume={(f) =>
          interpolate(f, [0, 20, 1090, 1130], [0, 0.12, 0.12, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        }
      />

      {/* Escena 1 (Frames 0 - 200 | 6.67s): El Primer Trazo (Audio: 6.07s) */}
      <Sequence from={0} durationInFrames={200}>
        <Audio src={staticFile('assets/voiceover/amano-s1.mp3')} volume={1} />
        <Scene1_PrimerTrazo isPortrait={isPortrait} />
      </Sequence>

      {/* Escena 2 (Frames 200 - 425 | 7.50s): Explosión Categoría ¡A MANO! (Audio: 6.82s) */}
      <Sequence from={200} durationInFrames={225}>
        <Audio src={staticFile('assets/voiceover/amano-s2.mp3')} volume={1} />
        <Scene2_ExplosionCategoria isPortrait={isPortrait} />
      </Sequence>

      {/* Escena 3 (Frames 425 - 760 | 11.17s): 3 Pasos Lúdicos (Audio: 10.56s) */}
      <Sequence from={425} durationInFrames={335}>
        <Audio src={staticFile('assets/voiceover/amano-s3.mp3')} volume={1} />
        <Scene3_ComoFunciona isPortrait={isPortrait} />
      </Sequence>

      {/* Escena 4 (Frames 760 - 935 | 5.83s): 100% Pulso y Talento Humano (Audio: 5.14s) */}
      <Sequence from={760} durationInFrames={175}>
        <Audio src={staticFile('assets/voiceover/amano-s4.mp3')} volume={1} />
        <Scene4_Autenticidad isPortrait={isPortrait} />
      </Sequence>

      {/* Escena 5 (Frames 935 - 1130 | 6.50s): Cierre + Web Oficial (Audio: 5.62s) */}
      <Sequence from={935} durationInFrames={195}>
        <Audio src={staticFile('assets/voiceover/amano-s5.mp3')} volume={1} />
        <Scene5_CierreWebCTA isPortrait={isPortrait} />
      </Sequence>
    </AbsoluteFill>
  );
};

