import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BrandColorHex,
  COLORS,
  FONTS,
  getLayoutMetrics,
  RADIUS,
} from '../config/theme';

export type HudTheme = 'light' | 'dark' | 'lime';

export interface SwissHudOverlayProps {
  readonly topLeftText?: string;
  readonly topRightText?: string;
  readonly bottomLeftText?: string;
  readonly bottomRightText?: string;
  readonly counterValue?: string;
  readonly secondaryCounter?: string;
  readonly theme?: HudTheme;
  readonly showCenterCrosshairs?: boolean;
}

interface HudPalette {
  readonly text: BrandColorHex;
  readonly tagBg: BrandColorHex;
  readonly tagText: BrandColorHex;
  readonly cross: BrandColorHex;
}

const PALETTES: Record<HudTheme, HudPalette> = {
  light: {
    text: COLORS.INK,
    tagBg: COLORS.LIME,
    tagText: COLORS.INK,
    cross: COLORS.INK,
  },
  dark: {
    text: COLORS.PAPER,
    tagBg: COLORS.LIME,
    tagText: COLORS.INK,
    cross: COLORS.LIME,
  },
  lime: {
    text: COLORS.INK,
    tagBg: COLORS.INK,
    tagText: COLORS.PAPER,
    cross: COLORS.INK,
  },
};

export const SwissHudOverlay: React.FC<SwissHudOverlayProps> = () => {
  return null;
};
