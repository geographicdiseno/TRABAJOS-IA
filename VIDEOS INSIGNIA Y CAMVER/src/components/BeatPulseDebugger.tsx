import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BEAT_CONFIG,
  isBeatHit,
  isSubdivisionHit,
  SCENE_TIMELINE,
} from '../config/beatMap';
import { COLORS, FONTS } from '../config/theme';

export interface BeatPulseDebuggerProps {
  readonly enabled?: boolean;
}

export const BeatPulseDebugger: React.FC<BeatPulseDebuggerProps> = ({
  enabled = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (!enabled) {
    return null;
  }

  const beatActive = isBeatHit(frame, 1);
  const subActive = isSubdivisionHit(frame, 4);
  const currentBeatNumber = Math.floor(frame / BEAT_CONFIG.FRAMES_PER_BEAT) + 1;
  const activeScene =
    SCENE_TIMELINE.find(
      (s) => frame >= s.startFrame && frame < s.endFrame
    ) ?? SCENE_TIMELINE[SCENE_TIMELINE.length - 1];

  const seconds = Math.floor(frame / fps);
  const framesRem = frame % fps;
  const timecode = `00:${String(seconds).padStart(2, '0')}.${String(
    Math.round((framesRem / fps) * 100)
  ).padStart(2, '0')}`;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 14,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        backgroundColor: COLORS.INK,
        color: COLORS.PAPER,
        padding: '6px 16px',
        border: `1px solid ${beatActive ? COLORS.LIME : COLORS.INK}`,
        fontFamily: FONTS.HUD,
        fontSize: 11,
        letterSpacing: '0.14em',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: 10,
          height: 10,
          backgroundColor: beatActive
            ? COLORS.LIME
            : subActive
              ? COLORS.LIME
              : COLORS.INK,
        }}
      />
      <span>BPM: {BEAT_CONFIG.BPM}</span>
      <span>BEAT: {String(currentBeatNumber).padStart(2, '0')}</span>
      <span>FRAME: {String(frame).padStart(3, '0')}/750</span>
      <span>TC: {timecode}</span>
      <span style={{ color: COLORS.LIME }}>{activeScene.label}</span>
    </div>
  );
};

