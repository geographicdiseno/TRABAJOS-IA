import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BPM,
  PROJECT_CONFIG,
  SCENE_DURATIONS,
  VIDEO_FPS,
} from '../config/projectConfig';
import { frameToBeat } from '../utils/timing';

export interface ProductionHUDProps {
  visible?: boolean;
}

function getActiveSceneLabel(frame: number): string {
  const s1End = SCENE_DURATIONS.s1;
  const s2End = s1End + SCENE_DURATIONS.s2;
  const s3End = s2End + SCENE_DURATIONS.s3;
  if (frame < s1End) return 'Scene01_GridIntro';
  if (frame < s2End) return 'Scene02_TopDownPass';
  if (frame < s3End) return 'Scene03_FrontReveal';
  return 'Scene04_RouteMap';
}

export const ProductionHUD: React.FC<ProductionHUDProps> = ({ visible }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const show = visible ?? PROJECT_CONFIG.flags.showSafeZones;

  if (!show) {
    return null;
  }

  const isLandscape = width > height;
  const beat = frameToBeat(frame, VIDEO_FPS, BPM);
  const sceneName = getActiveSceneLabel(frame);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 100 }}>
      {/* Safe Zone responsiva (16:9 broadcast / 9:16 Reels-TikTok) */}
      <div
        style={{
          position: 'absolute',
          top: isLandscape ? 54 : 220,
          bottom: isLandscape ? 54 : 320,
          left: isLandscape ? 96 : 60,
          right: isLandscape ? 96 : 120,
          border: '2px dashed rgba(255, 255, 255, 0.5)',
          borderRadius: 12,
        }}
      />

      {/* Info badge en esquina superior izquierda */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 44,
          backgroundColor: 'rgba(0, 0, 0, 0.82)',
          border: '1px solid rgba(255, 214, 0, 0.7)',
          borderRadius: 8,
          padding: '10px 16px',
          fontFamily: 'monospace',
          fontSize: 18,
          color: '#FFFFFF',
          lineHeight: 1.4,
        }}
      >
        <div style={{ color: '#FFD600', fontWeight: 700 }}>{sceneName}</div>
        <div>
          FRAME {String(frame).padStart(3, '0')} | BEAT {beat.toFixed(2)} ({BPM} BPM)
        </div>
      </div>
    </AbsoluteFill>
  );
};
