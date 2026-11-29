import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoProps } from '../types';

export const UrbanHUD: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const totalSeconds = frame / fps;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const millis = Math.floor((totalSeconds % 1) * 100);
  const timecode = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(2, '0')}`;

  const currentAct =
    frame < 120
      ? 'ACT I // EL GANCHO'
      : frame < 240
      ? 'ACT II // CATEGORÍAS'
      : frame < 360
      ? 'ACT III // REQUISITOS'
      : 'ACT IV // POSTULACIÓN';

  const progress = (frame / durationInFrames) * 100;
  const isVertical = layout === 'vertical';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isVertical ? '48px 40px' : '40px 60px',
        boxSizing: 'border-box',
      }}
    >
      {/* Corner Crosshairs */}
      <div style={{ position: 'absolute', top: 24, left: 24, color: 'rgba(255,255,255,0.25)', fontFamily: 'monospace', fontSize: 16 }}>+</div>
      <div style={{ position: 'absolute', top: 24, right: 24, color: 'rgba(255,255,255,0.25)', fontFamily: 'monospace', fontSize: 16 }}>+</div>
      <div style={{ position: 'absolute', bottom: 24, left: 24, color: 'rgba(255,255,255,0.25)', fontFamily: 'monospace', fontSize: 16 }}>+</div>
      <div style={{ position: 'absolute', bottom: 24, right: 24, color: 'rgba(255,255,255,0.25)', fontFamily: 'monospace', fontSize: 16 }}>+</div>

      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          paddingBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: '#B4F556',
              boxShadow: '0 0 12px #B4F556',
              opacity: interpolate(frame % 30, [0, 15, 30], [0.4, 1, 0.4]),
            }}
          />
          <span
            style={{
              fontFamily: "'Space Grotesk', monospace",
              fontSize: isVertical ? 15 : 18,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: '#FFFFFF',
              textTransform: 'uppercase',
            }}
          >
            CONCURSO INSIGNIA 2027
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              fontFamily: "'Space Grotesk', monospace",
              fontSize: isVertical ? 13 : 16,
              fontWeight: 600,
              color: '#B4F556',
              background: 'rgba(180, 245, 86, 0.1)',
              border: '1px solid rgba(180, 245, 86, 0.3)',
              padding: '4px 10px',
              borderRadius: '6px',
              letterSpacing: '0.05em',
            }}
          >
            {currentAct}
          </div>
          <span
            style={{
              fontFamily: "'Space Grotesk', monospace",
              fontSize: isVertical ? 14 : 17,
              fontWeight: 600,
              color: '#9FA4B2',
              letterSpacing: '0.04em',
            }}
          >
            {timecode}
          </span>
        </div>
      </div>

      {/* Bottom Bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          paddingTop: '16px',
        }}
      >
        {/* Dynamic Timeline Bar */}
        <div
          style={{
            width: '100%',
            height: 4,
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              backgroundColor: '#B4F556',
              boxShadow: '0 0 10px rgba(180, 245, 86, 0.6)',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: "'Space Grotesk', monospace",
            fontSize: isVertical ? 12 : 14,
            color: '#5F6473',
            letterSpacing: '0.06em',
          }}
        >
          <span>G.G.S. SANTA ISABEL DE HUNGRÍA // AUDIO: 84 BPM HIP-HOP</span>
          <span>ESTÉREO MASTER // 1080P PRO</span>
        </div>
      </div>
    </div>
  );
};
