import React, { useMemo, useState } from 'react';
import {
  getFallbackUiImageUrl,
  getProxyUiImageUrl,
  getProxyYattaUiImageUrl,
  getUiImageUrl,
} from '../services/enkaApi';

interface EnkaImageProps {
  icon: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  draggable?: boolean;
  fallbackText?: string;
  fallbackIcon?: string;
  fallbackClassName?: string;
  eager?: boolean;
}

interface ImageCandidate {
  url: string;
  cors: boolean;
}

export const EnkaImage: React.FC<EnkaImageProps> = ({
  icon,
  alt,
  className = '',
  style,
  draggable,
  fallbackText,
  fallbackIcon,
  fallbackClassName,
  eager = false,
}) => {
  const currentKey = `${icon}|${fallbackIcon ?? ''}|${eager ? '1' : '0'}`;
  const [attempt, setAttempt] = useState<{ key: string; index: number }>({
    key: currentKey,
    index: 0,
  });

  const candidates = useMemo<ImageCandidate[]>(() => {
    const list: ImageCandidate[] = [];
    const icons = [icon];
    if (fallbackIcon && fallbackIcon !== icon) {
      icons.push(fallbackIcon);
    }

    for (const ic of icons) {
      if (!ic) continue;
      if (eager) {
        // Prefer same-origin proxies for canvas/PNG export to avoid CORS tainting
        list.push({ url: getProxyUiImageUrl(ic), cors: false });
        list.push({ url: getProxyYattaUiImageUrl(ic), cors: false });
        list.push({ url: getUiImageUrl(ic), cors: true });
      } else {
        // Direct CDN without crossOrigin first, then same-origin proxy fallbacks
        list.push({ url: getUiImageUrl(ic), cors: false });
        list.push({ url: getFallbackUiImageUrl(ic), cors: false });
        list.push({ url: getProxyUiImageUrl(ic), cors: false });
        list.push({ url: getProxyYattaUiImageUrl(ic), cors: false });
      }
    }
    return list;
  }, [icon, fallbackIcon, eager]);

  const activeIndex = attempt.key === currentKey ? attempt.index : 0;
  const candidate = candidates[activeIndex];

  if (!icon || !candidate) {
    return (
      <div
        className={`flex items-center justify-center text-xs font-semibold ${
          fallbackClassName ?? 'bg-slate-800/70 text-slate-400'
        } ${className}`}
        aria-label={alt}
      >
        {fallbackText ?? alt.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      key={candidate.url}
      src={candidate.url}
      alt={alt}
      style={style}
      draggable={draggable}
      crossOrigin={candidate.cors ? 'anonymous' : undefined}
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
      className={className}
      onError={() => {
        setAttempt({ key: currentKey, index: activeIndex + 1 });
      }}
    />
  );
};
