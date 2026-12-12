import React from 'react';

/**
 * Clean, unboxed footer attributing Enka.Network, Project Amber (Yatta.moe), and HoYoverse.
 */
export const SiteFooter: React.FC<{ className?: string }> = ({ className = '' }) => (
  <footer
    className={`mt-6 border-t border-[#d3bc8e]/14 pt-4 text-[11px] leading-relaxed text-[#9c9487] light:border-[#a6844a]/22 light:text-[#6b6459] ${className}`}
  >
    <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
        <span>Data &amp; Assets via</span>
        <a
          href="https://enka.network"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#ded5c4] underline decoration-[#d3bc8e]/25 underline-offset-2 transition hover:text-[#e8d5ad] light:text-[#3d362c] light:decoration-[#a6844a]/35 light:hover:text-[#9a7128]"
        >
          Enka.Network
        </a>
        <span className="text-[#d3bc8e]/30 light:text-[#a6844a]/40">·</span>
        <a
          href="https://github.com/EnkaNetwork/API-docs"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#ded5c4] underline decoration-[#d3bc8e]/25 underline-offset-2 transition hover:text-[#e8d5ad] light:text-[#3d362c] light:decoration-[#a6844a]/35 light:hover:text-[#9a7128]"
        >
          Enka API-docs
        </a>
        <span className="text-[#d3bc8e]/30 light:text-[#a6844a]/40">·</span>
        <a
          href="https://gi.yatta.moe"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#ded5c4] underline decoration-[#d3bc8e]/25 underline-offset-2 transition hover:text-[#e8d5ad] light:text-[#3d362c] light:decoration-[#a6844a]/35 light:hover:text-[#9a7128]"
        >
          Project Amber (Yatta.moe)
        </a>
      </div>

      <p>
        Genshin Impact&trade; assets &amp; trademarks &copy;{' '}
        <a
          href="https://genshin.hoyoverse.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#ded5c4] underline decoration-[#d3bc8e]/25 underline-offset-2 transition hover:text-[#e8d5ad] light:text-[#3d362c] light:decoration-[#a6844a]/35 light:hover:text-[#9a7128]"
        >
          HoYoverse
        </a>{' '}
        · Not affiliated with HoYoverse / Cognosphere
      </p>
    </div>
  </footer>
);
