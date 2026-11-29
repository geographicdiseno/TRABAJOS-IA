import React, { useCallback, useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import {
  COLORS,
  DEFAULT_BW_FILTER,
  FONTS,
  REMOTE_BASE_URL,
} from '../config/theme';

export interface SafeMediaAssetProps {
  readonly srcPath: string;
  readonly fallbackLabel?: string;
  readonly fallbackYear?: string;
  readonly preserveColor?: boolean;
  readonly customFilter?: string;
  readonly objectFit?: 'cover' | 'contain';
  readonly style?: React.CSSProperties;
}

type LoadStage = 'local' | 'remote' | 'fallback';

export const SafeMediaAsset: React.FC<SafeMediaAssetProps> = ({
  srcPath,
  fallbackLabel = 'CAMVER 2027',
  fallbackYear = '2027',
  preserveColor = false,
  customFilter,
  objectFit = 'cover',
  style,
}) => {
  const [stage, setStage] = useState<LoadStage>('local');
  const [handle] = useState(() => delayRender(`SafeMediaAsset:${srcPath}`));
  const [resolved, setResolved] = useState(false);

  const finishRender = useCallback(() => {
    if (!resolved) {
      setResolved(true);
      continueRender(handle);
    }
  }, [handle, resolved]);

  useEffect(() => {
    const timer = setTimeout(() => {
      finishRender();
    }, 3500);
    return () => {
      clearTimeout(timer);
      finishRender();
    };
  }, [finishRender]);

  const handleError = useCallback(() => {
    if (stage === 'local') {
      setStage('remote');
    } else if (stage === 'remote') {
      setStage('fallback');
      finishRender();
    }
  }, [stage, finishRender]);

  const filterValue =
    customFilter !== undefined
      ? customFilter
      : preserveColor
        ? 'none'
        : DEFAULT_BW_FILTER;

  if (stage === 'fallback') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: COLORS.INK,
          color: COLORS.PAPER,
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 24,
          boxSizing: 'border-box',
          filter: filterValue,
          ...style,
        }}
      >
        <svg
          viewBox="0 0 400 400"
          preserveAspectRatio="xMidYMid slice"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0.35,
          }}
        >
          <defs>
            <pattern
              id={`swiss-grid-${fallbackYear}`}
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke={COLORS.PAPER}
                strokeWidth="1.5"
              />
              <circle cx="20" cy="20" r="2.5" fill={COLORS.PAPER} />
            </pattern>
          </defs>
          <rect width="400" height="400" fill={`url(#swiss-grid-${fallbackYear})`} />
          <line
            x1="0"
            y1="0"
            x2="400"
            y2="400"
            stroke={COLORS.PAPER}
            strokeWidth="4"
          />
          <line
            x1="400"
            y1="0"
            x2="0"
            y2="400"
            stroke={COLORS.PAPER}
            strokeWidth="4"
          />
          <circle
            cx="200"
            cy="200"
            r="120"
            fill="none"
            stroke={COLORS.PAPER}
            strokeWidth="8"
          />
        </svg>
        <div
          style={{
            position: 'relative',
            fontFamily: FONTS.HUD,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            borderBottom: `2px solid ${COLORS.PAPER}`,
            paddingBottom: 6,
          }}
        >
          GGSSIH // ARCHIVE ASSET
        </div>
        <div
          style={{
            position: 'relative',
            fontFamily: FONTS.DISPLAY,
            fontSize: 72,
            fontWeight: 800,
            lineHeight: 0.85,
            letterSpacing: '-0.05em',
          }}
        >
          {fallbackYear}
        </div>
        <div
          style={{
            position: 'relative',
            fontFamily: FONTS.HUD,
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: '0.15em',
            backgroundColor: COLORS.INK,
            color: COLORS.PAPER,
            padding: '6px 10px',
            alignSelf: 'flex-start',
          }}
        >
          {fallbackLabel}
        </div>
      </div>
    );
  }

  const cleanRelPath = srcPath.replace(/^\/+/, '');
  const resolvedSrc =
    stage === 'local'
      ? staticFile(cleanRelPath)
      : `${REMOTE_BASE_URL}/${cleanRelPath}`;

  return (
    <img
      src={resolvedSrc}
      alt={fallbackLabel}
      onLoad={finishRender}
      onError={handleError}
      style={{
        width: '100%',
        height: '100%',
        objectFit,
        display: 'block',
        filter: filterValue,
        ...style,
      }}
    />
  );
};

