import React from 'react';
import { Trash2 } from 'lucide-react';
import type { ParsedCharacterBuild } from '../types/enka';
import { deriveAvatarFallbackIcon, ELEMENT_STYLES } from '../utils/enkaParser';
import { EnkaImage } from './EnkaImage';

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
    <div className="mb-5 rounded-2xl border border-white/10 bg-[#0f1420]/85 px-3 py-3 backdrop-blur-xl light:border-slate-200 light:bg-white/95 light:shadow-sm">
      <div className="sleek-scrollbar flex items-center gap-3 overflow-x-auto pb-1.5">
        {builds.map((char) => {
          const isSelected = char.avatarId === selectedAvatarId;
          const elStyle = ELEMENT_STYLES[char.element];
          const isLive = liveAvatarIds.has(char.avatarId);

          return (
            <div key={char.avatarId} className="group relative shrink-0">
              <button
                type="button"
                onClick={() => onSelect(char.avatarId)}
                className={`relative flex w-20 cursor-pointer flex-col items-center rounded-xl border p-2 transition ${
                  isSelected
                    ? `${elStyle.border} ${elStyle.bgSoft} ring-2 ${elStyle.ring}`
                    : 'border-white/5 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.05] light:border-slate-200/80 light:bg-slate-50/70 light:hover:border-slate-300 light:hover:bg-slate-100'
                }`}
              >
                {/* Portrait */}
                <div
                  className={`relative h-12 w-12 overflow-hidden rounded-full border-2 ${elStyle.border} bg-[#090d16] light:bg-slate-100`}
                >
                  <EnkaImage
                    icon={char.sideIcon}
                    fallbackIcon={deriveAvatarFallbackIcon(char.sideIcon)}
                    alt={char.name}
                    className="h-full w-full scale-110 object-cover object-top"
                  />
                </div>

                {/* Constellation badge */}
                <span className="absolute top-1.5 right-1.5 rounded-md border border-white/15 bg-[#080b12]/90 px-1.5 py-0.2 text-[10px] font-bold text-slate-200 tabular-nums light:border-slate-300 light:bg-white/95 light:text-slate-700">
                  C{char.constellation}
                </span>

                {/* Name + Level */}
                <span className="mt-1.5 w-full truncate text-center text-[11px] font-semibold text-slate-200 light:text-slate-800">
                  {char.name}
                </span>
                <div className="mt-0.5 flex items-center gap-1">
                  <span className="text-[10px] font-medium text-slate-400 tabular-nums light:text-slate-500">
                    Lv.{char.level}
                  </span>
                  <span
                    className={`rounded px-1 py-0 text-[9px] font-bold uppercase ${
                      isLive
                        ? 'bg-emerald-500/20 text-emerald-300 light:bg-emerald-500/15 light:text-emerald-700'
                        : 'bg-purple-500/20 text-purple-300 light:bg-purple-500/15 light:text-purple-700'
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
      </div>
    </div>
  );
};
