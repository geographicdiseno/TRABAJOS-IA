import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { HalftoneDots } from '../components/Vectors';
import { VideoProps } from '../types';

export const Scene4Closing: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  // Animaciones escalonadas de Patrón Z
  // Zona 1: Ancla Principal (¡SÚMATE!)
  const z1Spring = spring({
    frame,
    fps,
    config: { damping: 11, mass: 0.7, stiffness: 130 },
  });

  // Zona 2: Ancla Secundaria (Fechas)
  const z2Spring = spring({
    frame: frame - 6,
    fps,
    config: { damping: 12, mass: 0.8, stiffness: 110 },
  });

  // Zona 3: Relato de Apoyo (Nombre del Grupo + Foto Scout)
  const z3Slide = spring({
    frame: frame - 10,
    fps,
    config: { damping: 13, mass: 0.8, stiffness: 105 },
  });

  const scoutSlide = spring({
    frame: frame - 8,
    fps,
    config: { damping: 12, mass: 0.9, stiffness: 95 },
  });

  // Zona 4: Ancla Terminal (Logo Oficial SIH + 2027)
  const z4Spring = spring({
    frame: frame - 16,
    fps,
    config: { damping: 11, mass: 0.8, stiffness: 120 },
  });

  // Fade out a negro al final (150 frames // 5 segundos)
  const fadeOut = interpolate(frame, [135, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#161816',
        overflow: 'hidden',
        opacity: fadeOut,
      }}
    >
      {/* FONDO SPLIT BIDIRECCIONAL: VERDE SALVIA Y CÁLIDO */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isVertical
            ? 'linear-gradient(180deg, #7A9A76 0%, #7A9A76 46%, #D96B27 46%, #D96B27 100%)'
            : 'linear-gradient(90deg, #7A9A76 0%, #7A9A76 54%, #D96B27 54%, #D96B27 100%)',
          zIndex: 1,
        }}
      />

      {/* Trama de medios tonos sobre el verde */}
      <HalftoneDots opacity={0.16} dotRadius={2.5} spacing={16} style={{ zIndex: 2 }} />

      {/* FOTOGRAFÍA VERTICAL LIMPIA DEL SCOUT ELEVADA (LLENA EL ESPACIO SUPERIOR DERECHO SIN CUBRIR) */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          bottom: 0,
          width: isVertical ? '66%' : '48%',
          height: isVertical ? '82%' : '100%',
          transform: `translateX(${(1 - scoutSlide) * 90}px)`,
          zIndex: 4,
          overflow: 'hidden',
        }}
      >
        <Img
          src={staticFile('camver/scout_clean_portrait.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: isVertical ? 'center 6%' : 'center 14%',
            filter: 'contrast(1.05) drop-shadow(-12px 0 25px rgba(0,0,0,0.55))',
          }}
        />
      </div>

      {/* ============================================================
          ARQUITECTURA DE CONTENIDO PATRÓN Z (EDITORIAL HIGH-CRAFT)
         ============================================================ */}

      {/* FASE 1: ANCLA PRINCIPAL (ARRIBA A LA IZQUIERDA) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 60 : 40,
          left: isVertical ? 44 : 50,
          zIndex: 10,
          transform: `scale(${z1Spring}) translateY(${(1 - z1Spring) * -25}px)`,
          opacity: Math.max(0, z1Spring),
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        }}
      >
        <span
          style={{
            background: 'linear-gradient(135deg, #D93829 0%, #B71C1C 100%)',
            color: '#FFFFFF',
            fontFamily: "'Space Grotesk', monospace",
            fontSize: isVertical ? 26 : 17,
            fontWeight: 900,
            padding: isVertical ? '10px 24px' : '6px 18px',
            border: '4px solid #141714',
            boxShadow: '6px 6px 0px #141714',
            borderRadius: 10,
            letterSpacing: '0.14em',
            marginBottom: 12,
            textTransform: 'uppercase',
          }}
        >
          CAMPAMENTO DE VERANO
        </span>

        <h1
          style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: isVertical ? 145 : 115,
            fontWeight: 900,
            color: '#FFFFFF',
            WebkitTextStroke: isVertical ? '7px #141714' : '5px #141714',
            textShadow: isVertical ? '12px 12px 0px #141714' : '8px 8px 0px #141714',
            letterSpacing: '-0.03em',
            lineHeight: 0.88,
            margin: 0,
          }}
        >
          ¡SÚMATE!
        </h1>

        {/* EN FORMATO 9:16: BLOQUES INSTITUCIONALES ARMONIZADOS DIRECTAMENTE BAJO ¡SÚMATE! */}
        {isVertical && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              marginTop: 18,
            }}
          >
            <div
              style={{
                background: 'linear-gradient(135deg, #FF9800 0%, #E65100 100%)',
                color: '#FFFFFF',
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: '0.04em',
                padding: '9px 22px',
                border: '4px solid #141714',
                boxShadow: '6px 6px 0px #141714',
                borderRadius: 10,
                whiteSpace: 'nowrap',
              }}
            >
              GRUPO GUÍAS Y SCOUTS
            </div>

            <div
              style={{
                background: 'linear-gradient(135deg, #D93829 0%, #B71C1C 100%)',
                color: '#FFFFFF',
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 36,
                fontWeight: 900,
                letterSpacing: '0.02em',
                padding: '10px 24px',
                border: '4px solid #141714',
                boxShadow: '6px 6px 0px #141714',
                borderRadius: 10,
                whiteSpace: 'nowrap',
              }}
            >
              SANTA ISABEL DE HUNGRÍA
            </div>
          </div>
        )}
      </div>

      {/* FASE 2: ANCLA SECUNDARIA (ARRIBA A LA DERECHA - FECHAS DESTACADAS Y VIVAS) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 65 : 40,
          right: isVertical ? 44 : 50,
          zIndex: 10,
          transform: `scale(${z2Spring}) translateY(${(1 - z2Spring) * -20}px)`,
          opacity: Math.max(0, z2Spring),
          background: 'linear-gradient(135deg, #FFFDE7 0%, #FFF59D 100%)',
          border: '4.5px solid #141714',
          boxShadow: '7px 7px 0px #141714',
          padding: isVertical ? '12px 24px' : '8px 18px',
          borderRadius: 14,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
        }}
      >
        <div
          style={{
            backgroundColor: '#D93829',
            color: '#FFFFFF',
            fontFamily: "'Space Grotesk', monospace",
            fontSize: isVertical ? 17 : 12,
            fontWeight: 900,
            padding: '3px 10px',
            borderRadius: 6,
            letterSpacing: '0.14em',
            marginBottom: 4,
          }}
        >
          FECHAS OFICIALES
        </div>
        <span
          style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: isVertical ? 32 : 22,
            fontWeight: 900,
            color: '#141714',
            letterSpacing: '-0.01em',
          }}
        >
          30 ENE — 06 FEB
        </span>
      </div>

      {/* FASE 3: RELATO DE APOYO PATRÓN Z (CENTRAL DIAGONAL / CAMVER + LOCACIÓN DONDE ESTABAN) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '35%' : '24%',
          left: isVertical ? 44 : 50,
          zIndex: 10,
          transform: `translateX(${(1 - z3Slide) * -70}px)`,
          opacity: Math.max(0, z3Slide),
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: isVertical ? 12 : 10,
          maxWidth: isVertical ? 520 : 420,
        }}
      >
        {/* EN FORMATO 16:9: MANTENER LOS BLOQUES INSTITUCIONALES AQUÍ */}
        {!isVertical && (
          <>
            <div
              style={{
                background: 'linear-gradient(135deg, #FF9800 0%, #E65100 100%)',
                color: '#FFFFFF',
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 28,
                fontWeight: 900,
                letterSpacing: '0.04em',
                padding: '7px 18px',
                border: '4.5px solid #141714',
                boxShadow: '7px 7px 0px #141714',
                borderRadius: 12,
                whiteSpace: 'nowrap',
              }}
            >
              GRUPO GUÍAS Y SCOUTS
            </div>

            <div
              style={{
                background: 'linear-gradient(135deg, #D93829 0%, #B71C1C 100%)',
                color: '#FFFFFF',
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 28,
                fontWeight: 900,
                letterSpacing: '0.02em',
                padding: '7px 20px',
                border: '4.5px solid #141714',
                boxShadow: '7px 7px 0px #141714',
                borderRadius: 12,
                whiteSpace: 'nowrap',
              }}
            >
              SANTA ISABEL DE HUNGRÍA
            </div>
          </>
        )}

        {/* EVENTO CENTRAL: CAMVER 2027 (ÁMBAR SOLAR RADIANTE) */}
        <div
          style={{
            background: 'linear-gradient(135deg, #FFC107 0%, #FF9800 100%)',
            color: '#141714',
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: isVertical ? 46 : 32,
            fontWeight: 900,
            letterSpacing: '0.06em',
            padding: isVertical ? '10px 26px' : '7px 20px',
            border: '4.5px solid #141714',
            boxShadow: '7px 7px 0px #141714',
            borderRadius: 12,
            whiteSpace: 'nowrap',
          }}
        >
          CAMVER 2027
        </div>

        {/* PÍLDORAS DE DETALLES: ALTA LEGIBILIDAD, FONDOS CLAROS Y VIVOS */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            marginTop: 4,
          }}
        >
          <span
            style={{
              background: 'linear-gradient(135deg, #FFFDE7 0%, #FFE082 100%)',
              color: '#141714',
              fontFamily: "'Space Grotesk', monospace",
              fontSize: isVertical ? 22 : 15,
              fontWeight: 900,
              padding: isVertical ? '8px 18px' : '5px 14px',
              border: '3.5px solid #141714',
              borderRadius: 8,
              boxShadow: '4px 4px 0px #141714',
              whiteSpace: 'nowrap',
            }}
          >
            📍 CAMPING DON MEMO // SAN FABIÁN
          </span>
          <span
            style={{
              background: 'linear-gradient(135deg, #E8F5E9 0%, #A5D6A7 100%)',
              color: '#0E3813',
              fontFamily: "'Space Grotesk', monospace",
              fontSize: isVertical ? 22 : 15,
              fontWeight: 900,
              padding: isVertical ? '8px 18px' : '5px 14px',
              border: '3.5px solid #141714',
              borderRadius: 8,
              boxShadow: '4px 4px 0px #141714',
              whiteSpace: 'nowrap',
            }}
          >
            ⛺ NATURALEZA, TRADICIÓN Y AVENTURA
          </span>
        </div>
      </div>

      {/* FASE 4: ANCLA TERMINAL (LOGO OFICIAL SIH + AÑO 2027 AMPLIADO EN AMBOS FORMATOS) */}
      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? 60 : 35,
          left: isVertical ? 44 : 50,
          zIndex: 15,
          transform: `scale(${z4Spring}) translateY(${(1 - z4Spring) * 35}px)`,
          opacity: Math.max(0, z4Spring),
          display: 'flex',
          alignItems: 'center',
          gap: isVertical ? 24 : 18,
          background: 'linear-gradient(135deg, #1C231C 0%, #111611 100%)',
          padding: isVertical ? '18px 32px' : '14px 26px',
          border: `${isVertical ? 5.5 : 4.5}px solid #FFC107`,
          boxShadow: `${isVertical ? 10 : 8}px ${isVertical ? 10 : 8}px 0px #141714`,
          borderRadius: isVertical ? 22 : 16,
          maxWidth: isVertical ? 530 : 440,
        }}
      >
        {/* ESCUDO / LOGO OFICIAL DEL GRUPO (IMAGEN 3 ORIGINAL AMPLÍADO) */}
        <div
          style={{
            width: isVertical ? 120 : 90,
            height: isVertical ? 120 : 90,
            borderRadius: '50%',
            overflow: 'hidden',
            backgroundColor: '#FFF8E7',
            border: `${isVertical ? 4 : 3.5}px solid #D93829`,
            boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Img
            src={staticFile('camver/logo_sih.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              transform: 'scale(1.02)',
            }}
          />
        </div>

        {/* AÑO 2027 Y SUBTÍTULO TERMINAL (MÁS GRANDE Y LEGIBLE EN AMBOS FORMATOS) */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: isVertical ? 108 : 80,
              fontWeight: 900,
              color: '#FFFFFF',
              letterSpacing: '-0.02em',
              lineHeight: 0.88,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            2027
          </span>
          <span
            style={{
              fontFamily: "'Space Grotesk', monospace",
              fontSize: isVertical ? 20 : 15,
              fontWeight: 900,
              color: '#FFC107',
              letterSpacing: '0.12em',
              marginTop: 6,
            }}
          >
            ¡CONTACTA AL EQUIPO DE CAMPAMENTO!
          </span>
        </div>
      </div>
    </div>
  );
};
