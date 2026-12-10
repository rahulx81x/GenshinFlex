import React, { useEffect, useState } from 'react';
import { getFallbackUiImageUrl, getUiImageUrl } from '../services/enkaApi';

interface EnkaImageProps {
  icon: string;
  alt: string;
  className?: string;
  fallbackText?: string;
}

export const EnkaImage: React.FC<EnkaImageProps> = ({
  icon,
  alt,
  className = '',
  fallbackText,
}) => {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'failed'>('primary');

  useEffect(() => {
    setStage('primary');
  }, [icon]);

  if (!icon || stage === 'failed') {
    return (
      <div
        className={`flex items-center justify-center bg-slate-800/70 text-xs font-semibold text-slate-400 ${className}`}
        aria-label={alt}
      >
        {fallbackText ?? alt.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  const src =
    stage === 'primary' ? getUiImageUrl(icon) : getFallbackUiImageUrl(icon);

  return (
    <img
      src={src}
      alt={alt}
      crossOrigin="anonymous"
      loading="lazy"
      className={className}
      onError={() => {
        if (stage === 'primary') {
          setStage('fallback');
        } else {
          setStage('failed');
        }
      }}
    />
  );
};
