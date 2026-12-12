import React from 'react';
import { Lock } from 'lucide-react';
import type { ParsedConstellation } from '../types/enka';
import { EnkaImage } from './EnkaImage';

interface ConstellationStripProps {
  constellations: ParsedConstellation[];
  names?: string[];
  onSelect?: (constellation: ParsedConstellation, idx: number) => void;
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
  names,
  onSelect,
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
      {constellations.map((c, idx) => {
        const displayName = names?.[idx] ?? c.name;
        const tooltip = displayName
          ? `C${c.level}: ${displayName} (${c.unlocked ? 'Unlocked' : 'Locked'}) — Click for details`
          : `C${c.level} (${c.unlocked ? 'Unlocked' : 'Locked'})${onSelect ? ' — Click for details' : ''}`;
        const slotClasses = `relative flex items-center justify-center rounded-full border backdrop-blur-sm transition ${sizing.slot} ${
          onSelect ? 'cursor-pointer hover:scale-110 hover:border-[#d3bc8e]' : ''
        } ${
          c.unlocked
            ? 'border-[#58d5f7]/65 bg-[#10182b]/90 shadow-[0_0_12px_rgba(88,213,247,0.28)] ring-1 ring-inset ring-[#d3bc8e]/25 light:border-[#1889ad] light:bg-[#1b2840] light:shadow-sm'
            : 'border-[#d3bc8e]/15 bg-[#0b0e18]/75 opacity-45 light:border-[#a6844a]/35 light:bg-[#2d3345]/55'
        }`;

        const inner = (
          <>
            <EnkaImage
              icon={c.icon}
              alt={displayName ? `C${c.level}: ${displayName}` : `C${c.level}`}
              fallbackText={`C${c.level}`}
              fallbackClassName={`rounded-full bg-transparent font-mono font-bold leading-none ${
                size === 'xs' ? 'text-[8px]' : size === 'sm' ? 'text-[9px]' : 'text-[10px]'
              } ${c.unlocked ? 'text-[#c9f3ff]' : 'text-[#a8a095]'}`}
              eager={eagerImages}
              className={`h-full w-full rounded-full object-contain ${
                c.unlocked ? 'brightness-125 contrast-125 drop-shadow-[0_0_4px_rgba(255,255,255,0.35)]' : 'grayscale brightness-50'
              }`}
            />
            {!c.unlocked && (
              <span
                className={`absolute flex items-center justify-center rounded-full border border-[#d3bc8e]/25 bg-[#0b0e18] text-[#cbc3b4] light:border-[#a6844a]/40 light:bg-[#2d3345] light:text-[#f3eee4] ${sizing.lockBadge}`}
              >
                <Lock className={sizing.lockIcon} />
              </span>
            )}
          </>
        );

        if (onSelect) {
          return (
            <button
              key={c.level}
              type="button"
              onClick={() => onSelect(c, idx)}
              title={tooltip}
              className={slotClasses}
            >
              {inner}
            </button>
          );
        }

        return (
          <div key={c.level} title={tooltip} className={slotClasses}>
            {inner}
          </div>
        );
      })}
    </div>
  );
};
