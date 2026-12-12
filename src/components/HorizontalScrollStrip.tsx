import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalScrollStripProps {
  children: React.ReactNode;
  itemCount: number;
  trackClassName?: string;
  leftFadeClassName?: string;
  rightFadeClassName?: string;
  ariaLabel?: string;
}

/**
 * Horizontal scroll container that hides native scrollbars while preserving touch/wheel scrolling
 * and showing frosted, edge-fading left/right navigation arrows when overflow is scrollable.
 */
export const HorizontalScrollStrip: React.FC<HorizontalScrollStripProps> = ({
  children,
  itemCount,
  trackClassName = 'gap-2 px-0.5 py-1',
  leftFadeClassName = 'from-[#121726] via-[#121726]/75 to-transparent light:from-[#fbf8f2] light:via-[#fbf8f2]/80',
  rightFadeClassName = 'from-[#121726] via-[#121726]/75 to-transparent light:from-[#fbf8f2] light:via-[#fbf8f2]/80',
  ariaLabel = 'Scroll items',
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  });

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const canScrollLeft = el.scrollLeft > 4;
    const canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setScrollState((prev) =>
      prev.canScrollLeft === canScrollLeft && prev.canScrollRight === canScrollRight
        ? prev
        : { canScrollLeft, canScrollRight }
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateScrollState();
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(el);
    return () => observer.disconnect();
  }, [itemCount, updateScrollState]);

  const handleScroll = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <div className="relative">
      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        className={`no-scrollbar flex items-center overflow-x-auto scroll-smooth ${trackClassName}`}
      >
        {children}
      </div>

      {/* Left Frosted Fading Scroll Arrow */}
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 z-10 flex w-9 items-center justify-start bg-gradient-to-r pl-0.5 transition-opacity duration-200 ${leftFadeClassName} ${
          scrollState.canScrollLeft ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={() => handleScroll(-1)}
          disabled={!scrollState.canScrollLeft}
          tabIndex={scrollState.canScrollLeft ? 0 : -1}
          aria-label={`${ariaLabel} left`}
          className={`flex h-7 w-7 items-center justify-center rounded-full border border-[#d3bc8e]/30 bg-[#121726]/75 text-[#f3ece0] shadow-[0_4px_12px_rgba(0,0,0,0.45)] backdrop-blur-md transition hover:scale-105 hover:border-[#d3bc8e]/65 hover:bg-[#1a2236]/90 light:border-[#a6844a]/35 light:bg-[#fbf8f2]/85 light:text-[#2d3345] light:shadow-md light:hover:bg-[#fbf8f2] ${
            scrollState.canScrollLeft ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
          }`}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Right Frosted Fading Scroll Arrow */}
      <div
        className={`pointer-events-none absolute inset-y-0 right-0 z-10 flex w-9 items-center justify-end bg-gradient-to-l pr-0.5 transition-opacity duration-200 ${rightFadeClassName} ${
          scrollState.canScrollRight ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={() => handleScroll(1)}
          disabled={!scrollState.canScrollRight}
          tabIndex={scrollState.canScrollRight ? 0 : -1}
          aria-label={`${ariaLabel} right`}
          className={`flex h-7 w-7 items-center justify-center rounded-full border border-[#d3bc8e]/30 bg-[#121726]/75 text-[#f3ece0] shadow-[0_4px_12px_rgba(0,0,0,0.45)] backdrop-blur-md transition hover:scale-105 hover:border-[#d3bc8e]/65 hover:bg-[#1a2236]/90 light:border-[#a6844a]/35 light:bg-[#fbf8f2]/85 light:text-[#2d3345] light:shadow-md light:hover:bg-[#fbf8f2] ${
            scrollState.canScrollRight ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
          }`}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
