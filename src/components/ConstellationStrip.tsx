import React from 'react';
import { Lock } from 'lucide-react';
import type { ParsedConstellation } from '../types/enka';
import { EnkaImage } from './EnkaImage';

interface ConstellationStripProps {
  constellations: ParsedConstellation[];
  orientation?: 'vertical' | 'horizontal';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  eagerImages?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<ConstellationStripProps['size']>,
  { slot: string; lockBadge: string; lockIcon: string; gap: string }
> = {
  xs: {
    slot: 'h-5 w-5 p-0.5',
    lockBadge: '-right-0.5 -bottom-0.5 h-2.5 w-2.5',
    lockIcon: 'h-1.5 w-1.5',
    gap: 'gap-1',
  },
  sm: {
    slot: 'h-6 w-6 p-0.5',
    lockBadge: '-right-0.5 -bottom-0.5 h-3 w-3',
    lockIcon: 'h-2 w-2',
    gap: 'gap-1',
  },
  md: {
    slot: 'h-7 w-7 p-1',
    lockBadge: '-right-0.5 -bottom-0.5 h-3.5 w-3.5',
    lockIcon: 'h-2 w-2',
    gap: 'gap-1.5',
  },
  lg: {
    slot: 'h-8 w-8 p-1',
    lockBadge: '-right-0.5 -bottom-0.5 h-3.5 w-3.5',
    lockIcon: 'h-2 w-2',
    gap: 'gap-1.5',
  },
};

/**
 * Slim C1-C6 constellation icon strip showing unlocked icons lit and locked ones dimmed with a lock indicator.
 */
export const ConstellationStrip: React.FC<ConstellationStripProps> = ({
  constellations,
  orientation = 'vertical',
  size = 'md',
  eagerImages = false,
  className = '',
}) => {
  if (!constellations || constellations.length === 0) return null;

  const sizing = SIZE_CLASSES[size];

  return (
    <div
      className={`flex items-center ${
        orientation === 'vertical' ? 'flex-col' : 'flex-row'
      } ${sizing.gap} ${className}`}
    >
      {constellations.map((c) => (
        <div
          key={c.level}
          title={`C${c.level} (${c.unlocked ? 'Unlocked' : 'Locked'})`}
          className={`relative flex items-center justify-center rounded-full border backdrop-blur-sm transition ${sizing.slot} ${
            c.unlocked
              ? 'border-white/35 bg-[#0b101d]/80 shadow-[0_0_12px_rgba(255,255,255,0.16)] light:border-slate-500/80 light:bg-slate-800/90 light:shadow-sm'
              : 'border-white/10 bg-[#090d16]/55 opacity-55 light:border-slate-400/50 light:bg-slate-800/45'
          }`}
        >
          <EnkaImage
            icon={c.icon}
            alt={`C${c.level}`}
            fallbackText={`C${c.level}`}
            eager={eagerImages}
            className={`h-full w-full object-contain ${
              c.unlocked ? 'brightness-110' : 'grayscale'
            }`}
          />
          {!c.unlocked && (
            <span
              className={`absolute flex items-center justify-center rounded-full border border-white/15 bg-[#080b12] text-slate-300 light:border-slate-500 light:bg-slate-900 light:text-slate-200 ${sizing.lockBadge}`}
            >
              <Lock className={sizing.lockIcon} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
};
