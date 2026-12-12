import React from 'react';
import { Trash2 } from 'lucide-react';
import type { ParsedCharacterBuild } from '../types/enka';
import { deriveAvatarFallbackIcon, ELEMENT_STYLES } from '../utils/enkaParser';
import { EnkaImage } from './EnkaImage';
import { HorizontalScrollStrip } from './HorizontalScrollStrip';

interface CharacterStripProps {
  builds: ParsedCharacterBuild[];
  selectedAvatarId: number | null;
  liveAvatarIds: Set<number>;
  onSelect: (avatarId: number) => void;
  onRemoveArchived: (avatarId: number) => void;
}

export const CharacterStrip: React.FC<CharacterStripProps> = ({
  builds,
  selectedAvatarId,
  liveAvatarIds,
  onSelect,
  onRemoveArchived,
}) => {
  if (builds.length === 0) return null;

  return (
    <div className="mb-3 sm:mb-4">
      <HorizontalScrollStrip
        itemCount={builds.length}
        trackClassName="gap-2 px-1 py-1.5 sm:gap-2.5 sm:px-1.5"
        leftFadeClassName="from-[#0b0e18] via-[#0b0e18]/75 to-transparent light:from-[#f3eee4] light:via-[#f3eee4]/75"
        rightFadeClassName="from-[#0b0e18] via-[#0b0e18]/75 to-transparent light:from-[#f3eee4] light:via-[#f3eee4]/75"
        ariaLabel="Scroll characters"
      >
        {builds.map((char) => {
          const isSelected = char.avatarId === selectedAvatarId;
          const elStyle = ELEMENT_STYLES[char.element];
          const isLive = liveAvatarIds.has(char.avatarId);

          return (
            <div key={char.avatarId} className="group relative shrink-0">
              <button
                type="button"
                onClick={() => onSelect(char.avatarId)}
                className={`relative flex w-[70px] cursor-pointer flex-col items-center rounded-xl border p-1.5 transition sm:w-20 sm:p-2 ${
                  isSelected
                    ? `${elStyle.border} ${elStyle.bgSoft} ring-2 ${elStyle.ring}`
                    : 'border-[#d3bc8e]/12 bg-[#131929]/55 hover:border-[#d3bc8e]/30 hover:bg-[#182034]/80 light:border-[#a6844a]/20 light:bg-[#fbf8f2]/80 light:hover:border-[#a6844a]/40 light:hover:bg-[#fbf8f2]'
                }`}
              >
                {/* Portrait */}
                <div
                  className={`relative h-10 w-10 overflow-hidden rounded-full border-2 sm:h-12 sm:w-12 ${elStyle.border} bg-[#0b0e18] light:bg-[#f3eee4]`}
                >
                  <EnkaImage
                    icon={char.sideIcon}
                    fallbackIcon={deriveAvatarFallbackIcon(char.sideIcon)}
                    alt={char.name}
                    className="h-full w-full scale-110 object-cover object-top"
                  />
                </div>

                {/* Constellation badge */}
                <span className="absolute top-1.5 right-1.5 rounded-md border border-[#d3bc8e]/22 bg-[#0b0e18]/90 px-1.5 py-0.2 text-[10px] font-bold text-[#ece5d8] tabular-nums light:border-[#a6844a]/30 light:bg-[#fbf8f2]/95 light:text-[#2d3345]">
                  C{char.constellation}
                </span>

                {/* Name + Level */}
                <span className="mt-1.5 w-full truncate text-center text-[11px] font-semibold text-[#ece5d8] light:text-[#2d3345]">
                  {char.name}
                </span>
                <div className="mt-0.5 flex items-center gap-1">
                  <span className="text-[10px] font-medium text-[#a8a095] tabular-nums light:text-[#6b6459]">
                    Lv.{char.level}
                  </span>
                  <span
                    className={`rounded px-1 py-0 text-[9px] font-bold uppercase ${
                      isLive
                        ? 'bg-emerald-500/20 text-emerald-300 light:bg-emerald-600/15 light:text-emerald-800'
                        : 'bg-[#a27bd6]/20 text-[#cfb3f5] light:bg-[#a27bd6]/15 light:text-[#5b3191]'
                    }`}
                  >
                    {isLive ? 'Live' : 'Arch'}
                  </span>
                </div>
              </button>

              {/* Remove button for archived builds */}
              {!isLive && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveArchived(char.avatarId);
                  }}
                  title={`Remove archived ${char.name} build`}
                  className="absolute -top-1.5 -left-1.5 hidden h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-rose-500/40 bg-[#140d15] text-rose-300 shadow transition hover:bg-rose-600 hover:text-white group-hover:flex light:bg-rose-50 light:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </HorizontalScrollStrip>
    </div>
  );
};
