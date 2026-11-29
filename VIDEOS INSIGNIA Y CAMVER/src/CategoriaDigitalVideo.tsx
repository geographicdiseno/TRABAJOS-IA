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
import {
  ASSET_PATHS,
  ensureBrandFontsLoaded,
  FONTS,
} from './config/theme';
import {
  fontFamily as spaceMonoFamily,
  loadFont as loadSpaceMono,
} from '@remotion/google-fonts/SpaceMono';

let digitalFontsLoaded = false;
const ensureDigitalFontsLoaded = (): void => {
  ensureBrandFontsLoaded();
  if (digitalFontsLoaded || typeof window === 'undefined') {
    return;
  }
  digitalFontsLoaded = true;
  loadSpaceMono('normal', { weights: ['700'], subsets: ['latin'] });
};

const STUDIO = {
  bgDeep: '#0B0D12',
  chrome: '#181C26',
  chromeDark: '#131720',
  panel: '#1E2330',
  artboard: '#10141F',
  border: '#2D3548',
  cyan: '#00F0FF',
  magenta: '#FF2A85',
  lime: '#C8FF00',
  amber: '#FFB800',
  violet: '#8B5CF6',
  white: '#FFFFFF',
  muted: '#94A3B8',
} as const;

const UPLOAD_URL = 'concurso-insignia-ggssih.netlify.app';

// Duraciones exactas por escena medidas de digital-s1.mp3 .. digital-s5.mp3 (es-CL-LorenzoNeural +10%, +10Hz)
export const DIGITAL_SCENE_TIMING = {
  S1_FROM: 0,
  S1_DUR: 282, // Audio: 8.78s (264f) -> 9.40s (282f)
  S2_FROM: 282,
  S2_DUR: 272, // Audio: 8.42s (253f) -> 9.07s (272f)
  S3_FROM: 554,
  S3_DUR: 338, // Audio: 10.61s (318f) -> 11.27s (338f)
  S4_FROM: 892,
  S4_DUR: 194, // Audio: 5.88s (176f) -> 6.47s (194f)
  S5_FROM: 1086,
  S5_DUR: 214, // Audio: 6.41s (192f) -> 7.13s (214f)
  TOTAL_FRAMES: 1300, // 43.33s @ 30fps
} as const;

/**
 * Insignia Vectorial CAMVER 2027 (Escudo Geométrico con Montañas, Carpa, Estrella y 5 Colores)
 */
const VectorInsigniaEmblem: React.FC<{
  size: number;
  drawProgress?: number;
  showBezierNodes?: boolean;
}> = ({ size, drawProgress = 1, showBezierNodes = false }) => {
  const dashOffset = interpolate(drawProgress, [0, 1], [340, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fillOpacity = interpolate(drawProgress, [0.2, 0.85], [0.15, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shieldPath =
    'M 0,-46 C 21,-46 35,-37 37,-31 L 37,24 C 37,38 16,47 0,50 C -16,47 -37,38 -37,24 L -37,-31 C -35,-37 -21,-46 0,-46 Z';

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="-56 -56 112 112"
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        {/* Resplandor exterior de capa */}
        <path
          d={shieldPath}
          fill="none"
          stroke={STUDIO.cyan}
          strokeWidth="4.5"
          opacity={0.25 * fillOpacity}
        />
        {/* Trazado vectorial de contorno */}
        <path
          d={shieldPath}
          fill="none"
          stroke={STUDIO.lime}
          strokeWidth="2.2"
          strokeDasharray={showBezierNodes ? '4 2.5' : '340'}
          strokeDashoffset={showBezierNodes ? undefined : dashOffset}
        />

        {showBezierNodes && (
          <g>
            {/* Bounding box técnico de selección */}
            <rect
              x="-39"
              y="-48"
              width="78"
              height="100"
              fill="none"
              stroke={STUDIO.cyan}
              strokeWidth="1"
              opacity={0.75}
            />
            {/* Manejadores de tangente Bézier */}
            <line
              x1="-26"
              y1="-46"
              x2="26"
              y2="-46"
              stroke={STUDIO.cyan}
              strokeWidth="1.3"
            />
            <circle
              cx="-26"
              cy="-46"
              r="3"
              fill={STUDIO.cyan}
              stroke="#0F1219"
              strokeWidth="1"
            />
            <circle
              cx="26"
              cy="-46"
              r="3"
              fill={STUDIO.cyan}
              stroke="#0F1219"
              strokeWidth="1"
            />
            {/* Nodos de anclaje de contorno y esquinas */}
            {[
              [0, -46],
              [37, -31],
              [37, 24],
              [-37, -31],
              [-37, 24],
              [0, 50],
              [-39, -48],
              [39, -48],
              [-39, 52],
              [39, 52],
            ].map(([nx, ny], idx) => (
              <rect
                key={idx}
                x={nx - 3}
                y={ny - 3}
                width="6"
                height="6"
                fill={STUDIO.white}
                stroke={idx === 5 ? STUDIO.magenta : STUDIO.cyan}
                strokeWidth="1.4"
              />
            ))}
          </g>
        )}
      </svg>

      {/* Insignia vectorizada recortada (sin fondo) */}
      <Img
        src={staticFile('assets/logo/campamento-2026-cutout.png')}
        style={{
          width: size * 0.64,
          height: size * 0.86,
          objectFit: 'contain',
          opacity: fillOpacity,
          position: 'relative',
          zIndex: 2,
        }}
      />
    </div>
  );
};

/**
 * Sello del Logo Oficial GGSSIH (con imagen real LOGO_SANTA.png + anillo técnico)
 */
const OfficialLogoSmartObject: React.FC<{
  size: number;
  showLabel?: boolean;
  showSmartBox?: boolean;
}> = ({ size, showLabel = true, showSmartBox = false }) => {
  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: showSmartBox ? `2px dashed ${STUDIO.cyan}` : 'none',
        padding: showSmartBox ? 10 : 0,
        backgroundColor: showSmartBox ? 'rgba(16, 20, 31, 0.7)' : 'transparent',
      }}
    >
      {showSmartBox &&
        [
          { top: -5, left: -5 },
          { top: -5, right: -5 },
          { bottom: -5, left: -5 },
          { bottom: -5, right: -5 },
        ].map((pos, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              ...pos,
              width: 10,
              height: 10,
              backgroundColor: STUDIO.white,
              border: `2px solid ${STUDIO.cyan}`,
            }}
          />
        ))}

      <div
        style={{
          width: size - (showSmartBox ? 20 : 0),
          height: size - (showSmartBox ? 20 : 0),
          borderRadius: '50%',
          border: `4px solid ${STUDIO.cyan}`,
          boxShadow: `0 0 0 3px ${STUDIO.bgDeep}, 0 0 0 5px ${STUDIO.lime}`,
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Img
          src={staticFile(ASSET_PATHS.LOGO_SANTA)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />
      </div>

      {showLabel && (
        <div
          style={{
            position: 'absolute',
            bottom: -14,
            backgroundColor: STUDIO.bgDeep,
            border: `2px solid ${STUDIO.lime}`,
            borderRadius: 6,
            padding: '3px 10px',
            fontFamily: spaceMonoFamily,
            fontWeight: 700,
            fontSize: Math.max(11, Math.round(size * 0.11)),
            color: STUDIO.lime,
            letterSpacing: '0.06em',
            whiteSpace: 'nowrap',
          }}
        >
          LOGO OFICIAL GGSSIH
        </div>
      )}
    </div>
  );
};

/**
 * Cursor de Diseñador Animado con Onda de Clic y Etiqueta Técnica
 */
const DesignerCursor: React.FC<{
  x: number;
  y: number;
  label: string;
  clicking?: boolean;
}> = ({ x, y, label, clicking = false }) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex: 80,
        pointerEvents: 'none',
        transform: `scale(${clicking ? 0.9 : 1})`,
      }}
    >
      {/* Puntero SVG de alto contraste */}
      <svg width="46" height="54" viewBox="0 0 28 34" style={{ overflow: 'visible' }}>
        <path
          d="M 0 0 L 0 27 L 7.2 20.5 L 13.2 31 L 17.8 28.5 L 11.8 18.2 L 21 18.2 Z"
          fill="#FFFFFF"
          stroke="#0B0D12"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>

      {/* Tooltip técnico junto al cursor */}
      <div
        style={{
          position: 'absolute',
          left: 28,
          top: 28,
          backgroundColor: STUDIO.bgDeep,
          border: `2px solid ${STUDIO.cyan}`,
          borderRadius: 8,
          padding: '6px 14px',
          boxShadow: '0 8px 20px rgba(0,0,0,0.65)',
          fontFamily: spaceMonoFamily,
          fontWeight: 700,
          fontSize: 15,
          color: STUDIO.lime,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
};

/**
 * Interfaz Completa Estilo Photoshop / Illustrator con Paridad Estética 16:9 y 9:16
 * Incluye: Header de Aplicación + Reglas Dinámicas X/Y sincronizadas al Cursor +
 * Barra de Herramientas Lateral + Rueda Cromática & 5 Colores Oficiales +
 * Panel/Bandeja de Capas PSD + Lienzo con Cuadrícula de Transparencia y Guías Cian.
 */
const PhotoshopWorkspaceChrome: React.FC<{
  isPortrait: boolean;
  activeToolIndex: number;
  activeLayerIndex: number;
  cursorX: number;
  cursorY: number;
  cursorLabel: string;
  clicking?: boolean;
  children: React.ReactNode;
}> = ({
  isPortrait,
  activeToolIndex,
  activeLayerIndex,
  cursorX,
  cursorY,
  cursorLabel,
  clicking = false,
  children,
}) => {
    const tools = ['V', 'M', 'P', 'T', 'U', 'I', 'G'];
    const layers = [
      { name: 'CTA_Web_Oficial.url', tag: STUDIO.lime, fx: 'FX' },
      { name: 'Titulo_Digital_3D', tag: STUDIO.magenta, fx: 'T' },
      { name: 'Insignia_Vectores.ai', tag: STUDIO.cyan, fx: '✒' },
      { name: 'Paleta_5_Colores', tag: STUDIO.amber, fx: '●' },
      { name: 'Logo_Oficial_GGSSIH', tag: STUDIO.violet, fx: '★' },
    ];

    // Dimensiones del Chrome adaptadas con precisión a 1920x1080 (16:9) y 1080x1920 (9:16)
    const headerH = isPortrait ? 132 : 64;
    const leftToolW = isPortrait ? 86 : 92;
    const rulerSize = 28;
    const rightPanelW = isPortrait ? 0 : 370;
    const bottomLayersH = isPortrait ? 310 : 0;

    const canvasLeft = leftToolW + rulerSize;
    const canvasTop = headerH + rulerSize;
    const canvasWidth = (isPortrait ? 1080 : 1920) - canvasLeft - rightPanelW;
    const canvasHeight = (isPortrait ? 1920 : 1080) - canvasTop - bottomLayersH;

    return (
      <AbsoluteFill style={{ backgroundColor: STUDIO.bgDeep, overflow: 'hidden' }}>
        {/* 1. HEADER SUPERIOR DE ESTUDIO */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: headerH,
            backgroundColor: STUDIO.chrome,
            borderBottom: `2px solid ${STUDIO.border}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: isPortrait ? '10px 20px' : '0 24px',
            gap: isPortrait ? 10 : 0,
            zIndex: 30,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            {/* Botones ventana + Iconos Ps / Ai + Menú */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#FF5F56' }} />
                <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#FFBD2E' }} />
                <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#27C93F' }} />
              </div>

              <div
                style={{
                  backgroundColor: '#001E36',
                  border: '2px solid #31A8FF',
                  borderRadius: 7,
                  padding: '3px 10px',
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: 800,
                  fontSize: 18,
                  color: '#31A8FF',
                }}
              >
                Ps
              </div>
              <div
                style={{
                  backgroundColor: '#330000',
                  border: '2px solid #FF9A00',
                  borderRadius: 7,
                  padding: '3px 10px',
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: 800,
                  fontSize: 18,
                  color: '#FF9A00',
                }}
              >
                Ai
              </div>

              {!isPortrait && (
                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 700,
                    fontSize: 17,
                    color: STUDIO.muted,
                    display: 'flex',
                    gap: 24,
                    marginLeft: 12,
                  }}
                >
                  <span>Archivo</span>
                  <span>Edición</span>
                  <span>Capa</span>
                  <span>Tipografía</span>
                  <span>Vector</span>
                  <span>Filtro</span>
                  <span>Vista</span>
                </div>
              )}
            </div>

            {/* Pestaña Activa del Documento */}
            <div
              style={{
                backgroundColor: STUDIO.bgDeep,
                border: `2px solid ${STUDIO.cyan}`,
                borderRadius: 8,
                padding: isPortrait ? '6px 16px' : '7px 22px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: STUDIO.lime,
                }}
              />
              <span
                style={{
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: isPortrait ? 16 : 17,
                  color: STUDIO.white,
                }}
              >
                INSIGNIA_CAMVER_2027.psd
              </span>
            </div>

            {!isPortrait && (
              <div
                style={{
                  backgroundColor: '#23293A',
                  borderRadius: 7,
                  padding: '6px 16px',
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 15,
                  color: STUDIO.lime,
                }}
              >
                CMYK / RGB • MÁX 5 COLORES
              </div>
            )}
          </div>

          {/* Segunda fila del Header en 9:16: Rueda Cromática + 5 Muestras Oficiales */}
          {isPortrait && (
            <div
              style={{
                backgroundColor: '#121620',
                border: `1.5px solid ${STUDIO.border}`,
                borderRadius: 8,
                padding: '7px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: `conic-gradient(${STUDIO.cyan}, ${STUDIO.lime}, ${STUDIO.magenta}, ${STUDIO.amber}, ${STUDIO.violet}, ${STUDIO.cyan})`,
                    border: '2px solid #FFFFFF',
                  }}
                />
                <span
                  style={{
                    fontFamily: spaceMonoFamily,
                    fontWeight: 700,
                    fontSize: 15,
                    color: STUDIO.muted,
                  }}
                >
                  5 COLORES CAMVER:
                </span>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                {[STUDIO.lime, STUDIO.cyan, STUDIO.magenta, STUDIO.amber, STUDIO.violet].map(
                  (col, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: 56,
                        height: 24,
                        borderRadius: 5,
                        backgroundColor: col,
                        border: idx === 0 ? '2px solid #FFFFFF' : '1px solid rgba(255,255,255,0.25)',
                      }}
                    />
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. BARRA DE HERRAMIENTAS LATERAL IZQUIERDA */}
        <div
          style={{
            position: 'absolute',
            top: headerH,
            left: 0,
            width: leftToolW,
            bottom: bottomLayersH,
            backgroundColor: STUDIO.chrome,
            borderRight: `2px solid ${STUDIO.border}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: 22,
            gap: 16,
            zIndex: 25,
          }}
        >
          {tools.map((key, idx) => {
            const isAct = idx === activeToolIndex;
            return (
              <div
                key={key}
                style={{
                  position: 'relative',
                  width: isPortrait ? 58 : 62,
                  height: isPortrait ? 54 : 56,
                  borderRadius: 10,
                  backgroundColor: isAct ? STUDIO.cyan : STUDIO.panel,
                  border: `2px solid ${isAct ? STUDIO.white : '#2E364A'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 24,
                  color: isAct ? STUDIO.bgDeep : STUDIO.muted,
                  boxShadow: isAct ? `0 0 18px rgba(0, 240, 255, 0.45)` : 'none',
                }}
              >
                {isAct && (
                  <div
                    style={{
                      position: 'absolute',
                      left: -9,
                      width: 5,
                      height: 32,
                      borderRadius: 3,
                      backgroundColor: STUDIO.lime,
                    }}
                  />
                )}
                {key}
              </div>
            );
          })}

          {/* Muestras Frontal / Fondo superpuestas */}
          <div
            style={{
              position: 'relative',
              width: 56,
              height: 56,
              marginTop: 14,
            }}
          >
            <div
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: 36,
                height: 36,
                borderRadius: 7,
                backgroundColor: STUDIO.magenta,
                border: '2px solid #FFFFFF',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 36,
                height: 36,
                borderRadius: 7,
                backgroundColor: STUDIO.lime,
                border: '2.5px solid #FFFFFF',
              }}
            />
          </div>
        </div>

        {/* 3. REGLA HORIZONTAL SUPERIOR (CON MARCADOR CIAN DEL CURSOR) */}
        <div
          style={{
            position: 'absolute',
            top: headerH,
            left: leftToolW,
            width: canvasWidth + rulerSize,
            height: rulerSize,
            backgroundColor: '#141821',
            borderBottom: `1.5px solid ${STUDIO.border}`,
            overflow: 'hidden',
            zIndex: 20,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: Math.max(rulerSize, cursorX - leftToolW),
              top: 0,
              bottom: 0,
              width: 4,
              backgroundColor: STUDIO.cyan,
              boxShadow: `0 0 10px ${STUDIO.cyan}`,
            }}
          />
        </div>

        {/* 4. REGLA VERTICAL IZQUIERDA (CON MARCADOR CIAN DEL CURSOR) */}
        <div
          style={{
            position: 'absolute',
            top: headerH + rulerSize,
            left: leftToolW,
            width: rulerSize,
            height: canvasHeight,
            backgroundColor: '#141821',
            borderRight: `1.5px solid ${STUDIO.border}`,
            overflow: 'hidden',
            zIndex: 20,
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: Math.max(0, cursorY - canvasTop),
              left: 0,
              right: 0,
              height: 4,
              backgroundColor: STUDIO.cyan,
              boxShadow: `0 0 10px ${STUDIO.cyan}`,
            }}
          />
        </div>

        {/* 5. LIENZO CENTRAL CON CUADRÍCULA DE TRANSPARENCIA Y MESA DE TRABAJO */}
        <div
          style={{
            position: 'absolute',
            left: canvasLeft,
            top: canvasTop,
            width: canvasWidth,
            height: canvasHeight,
            backgroundColor: '#0E111A',
            backgroundImage: `
            linear-gradient(45deg, #131824 25%, transparent 25%),
            linear-gradient(-45deg, #131824 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #131824 75%),
            linear-gradient(-45deg, transparent 75%, #131824 75%)
          `,
            backgroundSize: '32px 32px',
            backgroundPosition: '0 0, 0 16px, 16px -16px, -16px 0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: isPortrait ? 24 : 28,
          }}
        >
          {/* Mesa de Trabajo Activa (Artboard) */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              backgroundColor: STUDIO.artboard,
              border: `2.5px solid #2E3852`,
              borderRadius: 16,
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
              overflow: 'hidden',
            }}
          >
            {/* Guías Inteligentes Cian Centradas */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 0,
                bottom: 0,
                width: 1.5,
                borderLeft: `1.5px dashed rgba(0, 240, 255, 0.32)`,
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: 0,
                right: 0,
                height: 1.5,
                borderTop: `1.5px dashed rgba(0, 240, 255, 0.32)`,
                pointerEvents: 'none',
              }}
            />

            {children}
          </div>
        </div>

        {/* 6A. PANEL DERECHO DE ESTUDIO EN 16:9 (RUEDA CROMÁTICA + 5 COLORES + CAPAS PSD) */}
        {!isPortrait && (
          <div
            style={{
              position: 'absolute',
              top: headerH,
              right: 0,
              width: rightPanelW,
              bottom: 0,
              backgroundColor: STUDIO.chrome,
              borderLeft: `2px solid ${STUDIO.border}`,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
              zIndex: 25,
            }}
          >
            {/* Subpanel Muestras 5 Colores */}
            <div
              style={{
                backgroundColor: '#121620',
                border: `1.5px solid #293042`,
                borderRadius: 12,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <span
                style={{
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 15,
                  color: STUDIO.muted,
                }}
              >
                MUESTRAS // 5 COLORES OFICIALES
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div
                  style={{
                    width: 78,
                    height: 78,
                    borderRadius: '50%',
                    background: `conic-gradient(${STUDIO.cyan}, ${STUDIO.lime}, ${STUDIO.magenta}, ${STUDIO.amber}, ${STUDIO.violet}, ${STUDIO.cyan})`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: '50%',
                      backgroundColor: '#121620',
                      border: '3px solid #FFFFFF',
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 10,
                    flex: 1,
                  }}
                >
                  {[
                    STUDIO.lime,
                    STUDIO.cyan,
                    STUDIO.magenta,
                    STUDIO.amber,
                    STUDIO.violet,
                    STUDIO.white,
                  ].map((col, idx) => (
                    <div
                      key={idx}
                      style={{
                        height: 36,
                        borderRadius: 7,
                        backgroundColor: col,
                        border: idx === 0 ? '2.5px solid #FFFFFF' : '1px solid rgba(255,255,255,0.2)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Subpanel Capas PSD */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div
                style={{
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 16,
                  color: STUDIO.cyan,
                }}
              >
                CAPAS (5) • MODO: NORMAL 100%
              </div>

              {layers.map((layer, idx) => {
                const isAct = idx === activeLayerIndex;
                return (
                  <div
                    key={layer.name}
                    style={{
                      backgroundColor: isAct ? '#252E42' : '#171B26',
                      border: `${isAct ? 2.5 : 1.5}px solid ${isAct ? STUDIO.cyan : '#293042'}`,
                      borderRadius: 10,
                      padding: '12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        backgroundColor: isAct ? STUDIO.lime : '#64748B',
                      }}
                    />
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 6,
                        backgroundColor: '#0F1219',
                        border: `2px solid ${layer.tag}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: spaceMonoFamily,
                        fontWeight: 700,
                        fontSize: 15,
                        color: layer.tag,
                      }}
                    >
                      {layer.fx}
                    </div>
                    <span
                      style={{
                        fontFamily: spaceMonoFamily,
                        fontWeight: 700,
                        fontSize: 16,
                        color: isAct ? STUDIO.white : '#CBD5E1',
                      }}
                    >
                      {layer.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 6B. BANDEJA INFERIOR DE CAPAS PSD EN 9:16 (PARIDAD VISUAL CON 16:9) */}
        {isPortrait && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: bottomLayersH,
              backgroundColor: STUDIO.chrome,
              borderTop: `2.5px solid ${STUDIO.border}`,
              display: 'flex',
              flexDirection: 'column',
              zIndex: 30,
            }}
          >
            <div
              style={{
                backgroundColor: STUDIO.chromeDark,
                padding: '10px 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: `1.5px solid ${STUDIO.border}`,
              }}
            >
              <span
                style={{
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 16,
                  color: STUDIO.cyan,
                }}
              >
                CAPAS // PSD VERTICAL (MODO: NORMAL • 100%)
              </span>
              <span
                style={{
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 15,
                  color: STUDIO.lime,
                }}
              >
                PRO STUDIO
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 14,
                padding: '18px 24px',
                flex: 1,
              }}
            >
              {layers.slice(0, 4).map((layer, idx) => {
                const isAct = idx === activeLayerIndex % 4;
                return (
                  <div
                    key={layer.name}
                    style={{
                      backgroundColor: isAct ? '#252E42' : '#161A24',
                      border: `${isAct ? 2.5 : 1.5}px solid ${isAct ? STUDIO.cyan : '#293042'}`,
                      borderRadius: 10,
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        backgroundColor: isAct ? STUDIO.lime : '#64748B',
                        flexShrink: 0,
                      }}
                    />
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 6,
                        backgroundColor: '#0F1219',
                        border: `2px solid ${layer.tag}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: spaceMonoFamily,
                        fontWeight: 700,
                        fontSize: 15,
                        color: layer.tag,
                        flexShrink: 0,
                      }}
                    >
                      {layer.fx}
                    </div>
                    <span
                      style={{
                        fontFamily: spaceMonoFamily,
                        fontWeight: 700,
                        fontSize: 16,
                        color: isAct ? STUDIO.white : '#CBD5E1',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {layer.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 7. CURSOR DE DISEÑADOR GLOBAL */}
        <DesignerCursor
          x={cursorX}
          y={cursorY}
          label={cursorLabel}
          clicking={clicking}
        />
      </AbsoluteFill>
    );
  };

/**
 * ESCENA 1: Nuevo Lienzo + Construcción Vectorial de la Insignia + Logo Oficial GGSSIH
 */
const Scene1_LienzoVectorial: React.FC<{ isPortrait: boolean }> = ({ isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const drawProgress = interpolate(frame, [10, 145], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const bannerSpring = spring({
    frame: Math.max(0, frame - 28),
    fps,
    config: { damping: 14, stiffness: 140 },
  });

  const cursorX = isPortrait
    ? interpolate(frame, [0, 80, 180, 282], [240, 680, 560, 620], {
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    })
    : interpolate(frame, [0, 80, 180, 282], [420, 1020, 880, 960], {
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });

  const cursorY = isPortrait
    ? interpolate(frame, [0, 80, 180, 282], [460, 840, 960, 880], {
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    })
    : interpolate(frame, [0, 80, 180, 282], [320, 480, 620, 520], {
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });

  return (
    <PhotoshopWorkspaceChrome
      isPortrait={isPortrait}
      activeToolIndex={2}
      activeLayerIndex={2}
      cursorX={Math.round(cursorX)}
      cursorY={Math.round(cursorY)}
      cursorLabel={`PLUMA BÉZIER (${Math.round(cursorX)}, ${Math.round(cursorY)})`}
      clicking={frame > 60 && frame < 85}
    >
      <AbsoluteFill
        style={{
          padding: isPortrait ? '36px 36px' : '40px 56px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        {/* Cabecera Técnica del Artboard */}
        <div
          style={{
            alignSelf: isPortrait ? 'center' : 'flex-start',
            backgroundColor: '#192030',
            border: `2px solid ${STUDIO.cyan}`,
            borderRadius: 10,
            padding: '10px 24px',
            fontFamily: spaceMonoFamily,
            fontWeight: 700,
            fontSize: isPortrait ? 18 : 20,
            color: STUDIO.cyan,
            letterSpacing: '0.08em',
          }}
        >
          ARTBOARD 01 // CONSTRUCCIÓN VECTORIAL CAMVER 2027
        </div>

        {/* Zona Central: Logo Oficial Smart Object + Insignia Vectorial en Construcción */}
        <div
          style={{
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isPortrait ? 44 : 90,
            width: '100%',
            flex: 1,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: isPortrait ? 'row' : 'column',
              alignItems: 'center',
              gap: 24,
              backgroundColor: 'rgba(20, 25, 38, 0.85)',
              border: `2px dashed ${STUDIO.cyan}`,
              borderRadius: 16,
              padding: isPortrait ? '20px 32px' : '28px 34px',
            }}
          >
            <OfficialLogoSmartObject
              size={isPortrait ? 140 : 190}
              showLabel={!isPortrait}
              showSmartBox={false}
            />
            {isPortrait && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span
                  style={{
                    fontFamily: spaceMonoFamily,
                    fontWeight: 700,
                    fontSize: 16,
                    color: STUDIO.lime,
                  }}
                >
                  SMART OBJECT ACTIVO
                </span>
                <span
                  style={{
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: 800,
                    fontSize: 32,
                    color: STUDIO.white,
                  }}
                >
                  LOGO GGSSIH
                </span>
                <span
                  style={{
                    fontFamily: spaceMonoFamily,
                    fontWeight: 700,
                    fontSize: 15,
                    color: STUDIO.muted,
                  }}
                >
                  IDENTIDAD OFICIAL SCOUT
                </span>
              </div>
            )}
          </div>

          <VectorInsigniaEmblem
            size={isPortrait ? 430 : 450}
            drawProgress={drawProgress}
            showBezierNodes={true}
          />
        </div>

        {/* Banner Inferior Neo-Brutalista */}
        <div
          style={{
            transform: `scale(${bannerSpring})`,
            backgroundColor: '#141824',
            border: `3px solid ${STUDIO.lime}`,
            boxShadow: `10px 10px 0px ${STUDIO.cyan}`,
            borderRadius: 16,
            padding: isPortrait ? '22px 32px' : '22px 48px',
            width: '100%',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <span
            style={{
              fontFamily: spaceMonoFamily,
              fontWeight: 700,
              fontSize: isPortrait ? 18 : 20,
              color: STUDIO.cyan,
              letterSpacing: '0.1em',
            }}
          >
            CONCURSO OFICIAL DE DISEÑO • GGSSIH
          </span>
          <span
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 38 : 48,
              color: STUDIO.white,
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            ¡TU INSIGNIA <span style={{ color: STUDIO.lime }}>EMPIEZA CON UN CLIC!</span>
          </span>
        </div>
      </AbsoluteFill>
    </PhotoshopWorkspaceChrome>
  );
};

/**
 * ESCENA 2: Explosión Categoría "DISEÑO DIGITAL" con Transformación Libre (Ctrl+T) y Software Pro
 */
const Scene2_ExplosionDigital: React.FC<{ isPortrait: boolean }> = ({ isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const boxScale = spring({
    frame,
    fps,
    config: { damping: 13, stiffness: 130 },
  });

  const dragScale = interpolate(frame, [30, 140], [0.94, 1.05], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const cursorX = isPortrait
    ? interpolate(frame, [0, 85, 185, 272], [320, 860, 780, 840], {
      extrapolateRight: 'clamp',
    })
    : interpolate(frame, [0, 85, 185, 272], [580, 1180, 1100, 1150], {
      extrapolateRight: 'clamp',
    });

  const cursorY = isPortrait
    ? interpolate(frame, [0, 85, 185, 272], [780, 560, 620, 580], {
      extrapolateRight: 'clamp',
    })
    : interpolate(frame, [0, 85, 185, 272], [480, 260, 340, 290], {
      extrapolateRight: 'clamp',
    });

  const softwareBadges = [
    { code: 'Ps', name: 'Photoshop', bg: '#001E36', border: '#31A8FF', color: '#31A8FF' },
    { code: 'Ai', name: 'Illustrator', bg: '#330000', border: '#FF9A00', color: '#FF9A00' },
    { code: 'Canva', name: 'Canva Studio', bg: '#132A38', border: '#00C4CC', color: '#00F0FF' },
    { code: 'Vec', name: 'Procreate / Vector', bg: '#23153C', border: '#A855F7', color: '#E9D5FF' },
  ];

  return (
    <PhotoshopWorkspaceChrome
      isPortrait={isPortrait}
      activeToolIndex={3}
      activeLayerIndex={1}
      cursorX={Math.round(cursorX)}
      cursorY={Math.round(cursorY)}
      cursorLabel={`CTRL+T ESCALA: ${Math.round(dragScale * 100)}%`}
      clicking={frame > 45 && frame < 130}
    >
      <AbsoluteFill
        style={{
          padding: isPortrait ? '36px 36px' : '44px 56px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        {/* Dock Superior de Badges de Programas de Diseño */}
        <div
          style={{
            display: 'flex',
            gap: isPortrait ? 16 : 28,
            width: '100%',
            justifyContent: 'center',
          }}
        >
          {softwareBadges.map((sw, i) => {
            const pop = spring({
              frame: Math.max(0, frame - i * 8),
              fps,
              config: { damping: 12, stiffness: 150 },
            });
            return (
              <div
                key={sw.code}
                style={{
                  transform: `scale(${pop})`,
                  backgroundColor: sw.bg,
                  border: `3px solid ${sw.border}`,
                  borderRadius: 14,
                  padding: isPortrait ? '14px 22px' : '16px 32px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  boxShadow: '0 10px 24px rgba(0,0,0,0.5)',
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: 800,
                    fontSize: isPortrait ? 30 : 34,
                    color: sw.color,
                  }}
                >
                  {sw.code}
                </span>
                <span
                  style={{
                    fontFamily: spaceMonoFamily,
                    fontWeight: 700,
                    fontSize: isPortrait ? 12 : 14,
                    color: STUDIO.white,
                  }}
                >
                  {sw.name}
                </span>
              </div>
            );
          })}
        </div>

        {/* Caja Central de Transformación Libre (Ctrl+T) con Tipografía 3D Extruida */}
        <div
          style={{
            position: 'relative',
            transform: `scale(${boxScale * dragScale})`,
            backgroundColor: '#151A28',
            border: `3.5px solid ${STUDIO.cyan}`,
            boxShadow: `16px 16px 0px rgba(255, 42, 133, 0.45)`,
            borderRadius: 14,
            padding: isPortrait ? '56px 44px' : '54px 86px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            width: isPortrait ? '94%' : '84%',
          }}
        >
          {/* Manejadores Cuadrados de Transformación Libre */}
          {[
            { top: -10, left: -10, bg: STUDIO.white },
            { top: -10, left: '50%', bg: STUDIO.white },
            { top: -10, right: -10, bg: STUDIO.lime },
            { bottom: -10, left: -10, bg: STUDIO.white },
            { bottom: -10, left: '50%', bg: STUDIO.white },
            { bottom: -10, right: -10, bg: STUDIO.white },
          ].map((pos, idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                ...pos,
                width: 18,
                height: 18,
                backgroundColor: pos.bg,
                border: `3px solid ${STUDIO.cyan}`,
              }}
            />
          ))}

          <div
            style={{
              backgroundColor: STUDIO.magenta,
              borderRadius: 999,
              padding: '8px 28px',
              fontFamily: spaceMonoFamily,
              fontWeight: 700,
              fontSize: isPortrait ? 18 : 20,
              color: STUDIO.white,
              letterSpacing: '0.14em',
            }}
          >
            CATEGORÍA OFICIAL • CAMVER 2027
          </div>

          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 88 : 108,
              color: STUDIO.white,
              letterSpacing: '-0.03em',
              lineHeight: 0.98,
            }}
          >
            DISEÑO
          </div>

          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 102 : 128,
              color: STUDIO.lime,
              letterSpacing: '-0.03em',
              lineHeight: 0.98,
            }}
          >
            ¡DIGITAL!
          </div>
        </div>

        {/* Barra Inferior de Propiedades de Capa */}
        <div
          style={{
            backgroundColor: '#141824',
            border: `2px solid #2E3852`,
            borderRadius: 12,
            padding: isPortrait ? '18px 28px' : '16px 42px',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontFamily: spaceMonoFamily,
              fontWeight: 700,
              fontSize: isPortrait ? 16 : 18,
              color: STUDIO.cyan,
            }}
          >
            CAPA: TITULO_DIGITAL_3D.PSD
          </span>
          <span
            style={{
              fontFamily: FONTS.HUD,
              fontWeight: 800,
              fontSize: isPortrait ? 20 : 22,
              color: STUDIO.white,
            }}
          >
            ¡USA TU PROGRAMA DE DISEÑO FAVORITO!
          </span>
        </div>
      </AbsoluteFill>
    </PhotoshopWorkspaceChrome>
  );
};

/**
 * ESCENA 3: Las Bases en 3 Ventanas de Capas (1. Programa, 2. Insignia 5 Colores, 3. Exporta HD)
 */
const Scene3_FlujoTresCapas: React.FC<{ isPortrait: boolean }> = ({ isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activeStep = frame < 105 ? 0 : frame < 215 ? 1 : 2;

  const cursorX = isPortrait
    ? interpolate(frame, [0, 105, 215, 338], [520, 620, 660, 620], {
      extrapolateRight: 'clamp',
    })
    : interpolate(frame, [0, 105, 215, 338], [380, 420, 820, 1220], {
      extrapolateRight: 'clamp',
    });

  const cursorY = isPortrait
    ? interpolate(frame, [0, 105, 215, 338], [380, 420, 860, 1280], {
      extrapolateRight: 'clamp',
    })
    : interpolate(frame, [0, 105, 215, 338], [520, 560, 540, 560], {
      extrapolateRight: 'clamp',
    });

  const cards = [
    {
      num: '01',
      windowTitle: '01_PROGRAMA.psd',
      title: 'ABRE TU PROGRAMA',
      subtitle: 'Ps • Ai • Canva • Procreate',
      accent: STUDIO.cyan,
      headerBg: '#1E2638',
    },
    {
      num: '02',
      windowTitle: '02_INSIGNIA_2027.ai',
      title: 'DISEÑA LA INSIGNIA',
      subtitle: 'CAMVER 2027 • MÁX. 5 COLORES',
      accent: STUDIO.lime,
      headerBg: '#252E42',
    },
    {
      num: '03',
      windowTitle: '03_EXPORTAR_HD.png',
      title: 'EXPORTA EN ALTA CALIDAD',
      subtitle: 'PNG / JPG • SIN PIXELAR',
      accent: STUDIO.magenta,
      headerBg: '#2D1B2E',
    },
  ];

  return (
    <PhotoshopWorkspaceChrome
      isPortrait={isPortrait}
      activeToolIndex={0}
      activeLayerIndex={activeStep + 1}
      cursorX={Math.round(cursorX)}
      cursorY={Math.round(cursorY)}
      cursorLabel={`VENTANA ACTIVA: PASO 0${activeStep + 1}`}
      clicking={Math.abs(frame - 90) < 12 || Math.abs(frame - 195) < 12}
    >
      <AbsoluteFill
        style={{
          padding: isPortrait ? '32px 34px' : '40px 44px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        <div
          style={{
            textAlign: 'center',
            fontFamily: FONTS.DISPLAY,
            fontWeight: 800,
            fontSize: isPortrait ? 42 : 48,
            color: STUDIO.white,
          }}
        >
          ¿CÓMO PARTICIPAR EN <span style={{ color: STUDIO.lime }}>3 PASOS DIGITALES?</span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            gap: isPortrait ? 24 : 28,
            flex: 1,
            alignItems: 'stretch',
            justifyContent: 'center',
          }}
        >
          {cards.map((card, i) => {
            const isSelected = i === activeStep;
            const pop = spring({
              frame: Math.max(0, frame - i * 18),
              fps,
              config: { damping: 13, stiffness: 140 },
            });

            return (
              <div
                key={card.num}
                style={{
                  flex: 1,
                  transform: `scale(${pop * (isSelected ? 1.02 : 0.98)})`,
                  backgroundColor: '#151A26',
                  border: `${isSelected ? 4 : 2.5}px solid ${card.accent}`,
                  boxShadow: isSelected
                    ? `12px 12px 0px ${card.accent}`
                    : '0 12px 30px rgba(0,0,0,0.5)',
                  borderRadius: 16,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Barra de título de la ventana de diseño */}
                <div
                  style={{
                    backgroundColor: card.headerBg,
                    padding: '10px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: `2px solid ${card.accent}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        backgroundColor: card.accent,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: spaceMonoFamily,
                        fontWeight: 700,
                        fontSize: 15,
                        color: card.accent,
                      }}
                    >
                      {card.windowTitle}
                    </span>
                  </div>
                  <span
                    style={{
                      fontFamily: spaceMonoFamily,
                      fontWeight: 700,
                      fontSize: 13,
                      color: STUDIO.white,
                    }}
                  >
                    {isSelected ? '● ACTIVA' : 'CAPA'}
                  </span>
                </div>

                {/* Cuerpo de la tarjeta */}
                <div
                  style={{
                    flex: 1,
                    padding: isPortrait ? '22px 28px' : '28px 24px',
                    display: 'flex',
                    flexDirection: isPortrait ? 'row' : 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 20,
                  }}
                >
                  {i === 1 ? (
                    <VectorInsigniaEmblem size={isPortrait ? 150 : 185} drawProgress={1} />
                  ) : (
                    <div
                      style={{
                        width: isPortrait ? 118 : 136,
                        height: isPortrait ? 118 : 136,
                        borderRadius: '50%',
                        backgroundColor: '#0F131D',
                        border: `3.5px solid ${card.accent}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: FONTS.DISPLAY,
                        fontWeight: 800,
                        fontSize: isPortrait ? 52 : 58,
                        color: card.accent,
                        flexShrink: 0,
                      }}
                    >
                      {card.num}
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isPortrait ? 'flex-start' : 'center',
                      textAlign: isPortrait ? 'left' : 'center',
                      gap: 12,
                      flex: 1,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.DISPLAY,
                        fontWeight: 800,
                        fontSize: isPortrait ? 34 : 32,
                        color: STUDIO.white,
                        lineHeight: 1.1,
                      }}
                    >
                      {card.title}
                    </span>

                    <div
                      style={{
                        backgroundColor: '#0F131D',
                        border: `1.5px solid ${card.accent}`,
                        borderRadius: 8,
                        padding: '8px 16px',
                        fontFamily: spaceMonoFamily,
                        fontWeight: 700,
                        fontSize: isPortrait ? 17 : 16,
                        color: card.accent,
                      }}
                    >
                      {card.subtitle}
                    </div>

                    {i === 1 && (
                      <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                        {[
                          STUDIO.lime,
                          STUDIO.cyan,
                          STUDIO.magenta,
                          STUDIO.amber,
                          STUDIO.white,
                        ].map((c, idx) => (
                          <div
                            key={idx}
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              backgroundColor: c,
                              border: '2px solid #0B0D12',
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </PhotoshopWorkspaceChrome>
  );
};

/**
 * ESCENA 4: Desglose Isométrico de Capas + Cuentagotas de Color + 100% Ingenio Digital
 */
const Scene4_DesgloseIsometrico: React.FC<{ isPortrait: boolean }> = ({ isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const spread = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const cursorX = isPortrait
    ? interpolate(frame, [0, 90, 194], [340, 620, 520], { extrapolateRight: 'clamp' })
    : interpolate(frame, [0, 90, 194], [520, 680, 920], { extrapolateRight: 'clamp' });

  const cursorY = isPortrait
    ? interpolate(frame, [0, 90, 194], [520, 680, 980], { extrapolateRight: 'clamp' })
    : interpolate(frame, [0, 90, 194], [440, 520, 480], { extrapolateRight: 'clamp' });

  return (
    <PhotoshopWorkspaceChrome
      isPortrait={isPortrait}
      activeToolIndex={5}
      activeLayerIndex={3}
      cursorX={Math.round(cursorX)}
      cursorY={Math.round(cursorY)}
      cursorLabel="CUENTAGOTAS: #C8FF00"
      clicking={frame > 70 && frame < 110}
    >
      <AbsoluteFill
        style={{
          padding: isPortrait ? '36px 36px' : '44px 56px',
          display: 'flex',
          flexDirection: isPortrait ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 40,
        }}
      >
        {/* Desglose Isométrico de 3 Capas Vectoriales */}
        <div
          style={{
            position: 'relative',
            width: isPortrait ? 680 : 620,
            height: isPortrait ? 560 : 580,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Capa 01: Retícula Base */}
          <div
            style={{
              position: 'absolute',
              width: isPortrait ? 380 : 390,
              height: isPortrait ? 380 : 390,
              transform: `translate(${-95 * spread}px, ${75 * spread}px)`,
              backgroundColor: '#131826',
              border: `3px dashed ${STUDIO.violet}`,
              borderRadius: 24,
              padding: 20,
              display: 'flex',
              alignItems: 'flex-end',
            }}
          >
            <span
              style={{
                fontFamily: spaceMonoFamily,
                fontWeight: 700,
                fontSize: 16,
                color: '#A78BFA',
              }}
            >
              CAPA_01: RETÍCULA_BASE
            </span>
          </div>

          {/* Capa 02: Trazos Vectoriales */}
          <div
            style={{
              position: 'absolute',
              width: isPortrait ? 380 : 390,
              height: isPortrait ? 380 : 390,
              transform: `translate(0px, 0px)`,
              backgroundColor: '#171E30',
              border: `3px solid ${STUDIO.cyan}`,
              borderRadius: 24,
              padding: 20,
              display: 'flex',
              alignItems: 'flex-start',
            }}
          >
            <span
              style={{
                fontFamily: spaceMonoFamily,
                fontWeight: 700,
                fontSize: 16,
                color: STUDIO.cyan,
              }}
            >
              CAPA_02: TRAZOS_BÉZIER
            </span>
          </div>

          {/* Capa 03: Insignia Final */}
          <div
            style={{
              position: 'absolute',
              width: isPortrait ? 380 : 390,
              height: isPortrait ? 380 : 390,
              transform: `translate(${95 * spread}px, ${-75 * spread}px)`,
              backgroundColor: '#1D253B',
              border: `4px solid ${STUDIO.lime}`,
              boxShadow: '0 24px 50px rgba(0,0,0,0.65)',
              borderRadius: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <VectorInsigniaEmblem
              size={isPortrait ? 310 : 320}
              drawProgress={1}
              showBezierNodes={true}
            />
          </div>
        </div>

        {/* Tarjeta de Potencia Gráfica */}
        <div
          style={{
            flex: 1,
            width: isPortrait ? '100%' : 'auto',
            backgroundColor: '#151926',
            border: `3.5px solid ${STUDIO.cyan}`,
            boxShadow: `14px 14px 0px rgba(0, 240, 255, 0.25)`,
            borderRadius: 20,
            padding: isPortrait ? '36px 36px' : '48px 44px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 22,
          }}
        >
          <span
            style={{
              fontFamily: spaceMonoFamily,
              fontWeight: 700,
              fontSize: 20,
              color: STUDIO.cyan,
              letterSpacing: '0.1em',
            }}
          >
            CAPAS • VECTORES • IDENTIDAD
          </span>

          <div
            style={{
              backgroundColor: STUDIO.lime,
              borderRadius: 12,
              padding: '18px 32px',
              width: '100%',
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 46 : 48,
              color: STUDIO.bgDeep,
              lineHeight: 1.05,
            }}
          >
            100% INGENIO DIGITAL
          </div>

          <div
            style={{
              backgroundColor: STUDIO.magenta,
              borderRadius: 12,
              padding: '16px 32px',
              width: '100%',
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 42 : 44,
              color: STUDIO.white,
              lineHeight: 1.05,
            }}
          >
            Y TALENTO SCOUT
          </div>

          <span
            style={{
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: 22,
              color: STUDIO.muted,
            }}
          >
            Domina cada herramienta y crea la insignia oficial CAMVER 2027
          </span>
        </div>
      </AbsoluteFill>
    </PhotoshopWorkspaceChrome>
  );
};

/**
 * ESCENA 5: Ventana de Exportación + Logo Oficial GGSSIH + Página Oficial concurso-insignia-ggssih.netlify.app
 */
const Scene5_ExportarWebCTA: React.FC<{ isPortrait: boolean }> = ({ isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const modalPop = spring({
    frame,
    fps,
    config: { damping: 13, stiffness: 135 },
  });

  const ctaPop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 12, stiffness: 145 },
  });

  const progressWidth = interpolate(frame, [5, 75], [20, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cursorX = isPortrait
    ? interpolate(frame, [0, 75, 150, 214], [320, 620, 680, 650], {
      extrapolateRight: 'clamp',
    })
    : interpolate(frame, [0, 75, 150, 214], [520, 980, 1060, 1020], {
      extrapolateRight: 'clamp',
    });

  const cursorY = isPortrait
    ? interpolate(frame, [0, 75, 150, 214], [520, 1180, 1240, 1210], {
      extrapolateRight: 'clamp',
    })
    : interpolate(frame, [0, 75, 150, 214], [380, 790, 830, 810], {
      extrapolateRight: 'clamp',
    });

  return (
    <PhotoshopWorkspaceChrome
      isPortrait={isPortrait}
      activeToolIndex={0}
      activeLayerIndex={0}
      cursorX={Math.round(cursorX)}
      cursorY={Math.round(cursorY)}
      cursorLabel="SUBIR INSIGNIA AHORA ↗"
      clicking={frame > 80}
    >
      <AbsoluteFill
        style={{
          padding: isPortrait ? '34px 36px' : '38px 56px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 28,
        }}
      >
        {/* Ventana Modal de Exportación de Estudio */}
        <div
          style={{
            transform: `scale(${modalPop})`,
            backgroundColor: '#151A28',
            border: `3px solid ${STUDIO.cyan}`,
            boxShadow: `14px 14px 0px rgba(0, 240, 255, 0.22)`,
            borderRadius: 18,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
          }}
        >
          {/* Barra superior del modal */}
          <div
            style={{
              backgroundColor: '#1F273B',
              padding: '12px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `2px solid ${STUDIO.cyan}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  backgroundColor: '#27C93F',
                }}
              />
              <span
                style={{
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 17,
                  color: STUDIO.cyan,
                }}
              >
                EXPORTAR PARA WEB // INSIGNIA_CAMVER_2027.PNG
              </span>
            </div>
            <span
              style={{
                fontFamily: spaceMonoFamily,
                fontWeight: 700,
                fontSize: 15,
                color: STUDIO.lime,
              }}
            >
              300 DPI • RGB/8
            </span>
          </div>

          {/* Contenido del Modal: Logo Oficial + Insignia + Mensaje */}
          <div
            style={{
              flex: 1,
              padding: isPortrait ? '28px 32px' : '28px 48px',
              display: 'flex',
              flexDirection: isPortrait ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'space-around',
              gap: 32,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 38 }}>
              <OfficialLogoSmartObject size={isPortrait ? 185 : 200} showLabel={true} />
              <VectorInsigniaEmblem size={isPortrait ? 210 : 230} drawProgress={1} />
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: isPortrait ? 'center' : 'flex-start',
                textAlign: isPortrait ? 'center' : 'left',
                gap: 14,
              }}
            >
              <span
                style={{
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 18,
                  color: STUDIO.lime,
                }}
              >
                ARCHIVO DIGITAL LISTO (PNG / JPG)
              </span>
              <div
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: 800,
                  fontSize: isPortrait ? 52 : 58,
                  color: STUDIO.white,
                  lineHeight: 1.04,
                }}
              >
                ¡SUBE TU DISEÑO{' '}
                <span style={{ color: STUDIO.magenta }}>DIGITAL HOY!</span>
              </div>

              {/* Barra de Progreso 100% */}
              <div
                style={{
                  width: isPortrait ? 520 : 460,
                  height: 30,
                  backgroundColor: '#0F1219',
                  border: '2px solid #27C93F',
                  borderRadius: 999,
                  padding: 4,
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: `${progressWidth}%`,
                    height: '100%',
                    backgroundColor: '#27C93F',
                    borderRadius: 999,
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    textAlign: 'center',
                    fontFamily: spaceMonoFamily,
                    fontWeight: 700,
                    fontSize: 14,
                    color: STUDIO.bgDeep,
                  }}
                >
                  EXPORTACIÓN HD {Math.round(progressWidth)}% COMPLETA
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bloque Protagonista de la Página Oficial de Subida */}
        <div
          style={{
            transform: `scale(${ctaPop})`,
            backgroundColor: STUDIO.lime,
            border: `4px solid ${STUDIO.white}`,
            boxShadow: `14px 14px 0px ${STUDIO.magenta}`,
            borderRadius: 18,
            padding: isPortrait ? '26px 32px' : '24px 44px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span
            style={{
              fontFamily: spaceMonoFamily,
              fontWeight: 700,
              fontSize: isPortrait ? 20 : 22,
              color: STUDIO.bgDeep,
              letterSpacing: '0.08em',
            }}
          >
            PÁGINA OFICIAL DE SUBIDA DE TRABAJOS:
          </span>

          <div
            style={{
              backgroundColor: STUDIO.bgDeep,
              borderRadius: 12,
              padding: isPortrait ? '18px 28px' : '16px 48px',
              width: '100%',
              textAlign: 'center',
              border: `2.5px solid ${STUDIO.cyan}`,
            }}
          >
            <span
              style={{
                fontFamily: spaceMonoFamily,
                fontWeight: 700,
                fontSize: isPortrait ? 33 : 44,
                color: STUDIO.cyan,
                letterSpacing: '-0.01em',
              }}
            >
              {UPLOAD_URL}
            </span>
          </div>
        </div>
      </AbsoluteFill>
    </PhotoshopWorkspaceChrome>
  );
};

/**
 * COMPOSICIÓN MAESTRA CATEGORÍA DIGITAL (SOPORTA 16:9 Y 9:16)
 */
export const CategoriaDigitalVideo: React.FC = () => {
  ensureDigitalFontsLoaded();
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;

  return (
    <AbsoluteFill>
      {/* Base musical 18259555-one-drop-484192 desde 45.0s (tramo más limpio, ZCR=0.062) con ducking dinámico (+6 dB presencia sin saturar la voz) */}
      <Audio
        src={staticFile('assets/audio/18259555-one-drop-484192.mp3')}
        startFrom={1350}
        endAt={1350 + DIGITAL_SCENE_TIMING.TOTAL_FRAMES}
        volume={(f) =>
          interpolate(
            f,
            [0, 15, 255, 272, 286, 526, 544, 558, 862, 882, 896, 1058, 1077, 1090, 1268, 1280, 1300],
            [0, 0.095, 0.095, 0.16, 0.095, 0.095, 0.16, 0.095, 0.095, 0.16, 0.095, 0.095, 0.16, 0.095, 0.095, 0.13, 0],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }
          )
        }
      />

      {/* Escena 1: Mesa de Trabajo + Logo Oficial + Construcción Vectorial */}
      <Sequence
        from={DIGITAL_SCENE_TIMING.S1_FROM}
        durationInFrames={DIGITAL_SCENE_TIMING.S1_DUR}
      >
        <Audio src={staticFile('assets/voiceover/digital-s1.mp3')} volume={1} />
        <Scene1_LienzoVectorial isPortrait={isPortrait} />
      </Sequence>

      {/* Escena 2: Explosión Categoría Diseño Digital (Ctrl+T + Programas) */}
      <Sequence
        from={DIGITAL_SCENE_TIMING.S2_FROM}
        durationInFrames={DIGITAL_SCENE_TIMING.S2_DUR}
      >
        <Audio src={staticFile('assets/voiceover/digital-s2.mp3')} volume={1} />
        <Scene2_ExplosionDigital isPortrait={isPortrait} />
      </Sequence>

      {/* Escena 3: Los 3 Pasos en Ventanas de Capas */}
      <Sequence
        from={DIGITAL_SCENE_TIMING.S3_FROM}
        durationInFrames={DIGITAL_SCENE_TIMING.S3_DUR}
      >
        <Audio src={staticFile('assets/voiceover/digital-s3.mp3')} volume={1} />
        <Scene3_FlujoTresCapas isPortrait={isPortrait} />
      </Sequence>

      {/* Escena 4: Desglose Isométrico de Capas + 100% Ingenio Digital */}
      <Sequence
        from={DIGITAL_SCENE_TIMING.S4_FROM}
        durationInFrames={DIGITAL_SCENE_TIMING.S4_DUR}
      >
        <Audio src={staticFile('assets/voiceover/digital-s4.mp3')} volume={1} />
        <Scene4_DesgloseIsometrico isPortrait={isPortrait} />
      </Sequence>

      {/* Escena 5: Exportación + Logo Oficial + Web Oficial CTA */}
      <Sequence
        from={DIGITAL_SCENE_TIMING.S5_FROM}
        durationInFrames={DIGITAL_SCENE_TIMING.S5_DUR}
      >
        <Audio src={staticFile('assets/voiceover/digital-s5.mp3')} volume={1} />
        <Scene5_ExportarWebCTA isPortrait={isPortrait} />
      </Sequence>
    </AbsoluteFill>
  );
};
