import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export interface ScrollSpyTarget {
  /** Unique identifier returned as `activeId` (typically section href like `#divisions`). */
  id: string;
  /** Primary and secondary DOM element IDs whose union forms this section's scroll band. */
  sectionIds: string[];
  /**
   * When true, if a matched element lives inside a `[data-section-hub="true"]` container,
   * tracks the full hub wrapper so switching tabs never shifts the top/bottom boundary.
   */
  matchHubContainer?: boolean;
}

export interface UseScrollSpyOptions {
  targets: ScrollSpyTarget[];
  /** Optional ref to the sticky navbar/header so the reading probe sits cleanly beneath it. */
  headerRef?: RefObject<HTMLElement | null>;
  /** Fallback header height in px when `headerRef` is unavailable. Default: 98. */
  fallbackHeaderHeight?: number;
  /** Viewport offset factor below the sticky header (0..0.5). Default: 0.22. */
  probeOffsetRatio?: number;
  /** Maximum extra px below the sticky header for the reading probe. Default: 140. */
  maxProbeOffsetPx?: number;
  /**
   * When true, clears `activeId` when the probe is outside every tracked band (e.g. inside an
   * untracked section between two nav targets). Default: false.
   */
  strictBounds?: boolean;
  /** Grace padding (px) around each band when `strictBounds` is enabled. Default: 28. */
  bandPaddingPx?: number;
  /** Threshold (px) from the bottom of the document that activates the final band. Default: 64. */
  bottomThresholdPx?: number;
  /** ScrollY threshold (px) that sets `isScrolled` to true. Default: 12. */
  scrolledThresholdPx?: number;
}

export interface ScrollSpyResult {
  activeId: string | null;
  sectionProgress: number;
  isScrolled: boolean;
  scrollDirection: 'up' | 'down';
  /** Temporarily highlights a clicked target while smooth-scrolling toward it. */
  lockActiveId: (id: string, durationMs?: number) => void;
  /** Immediately clears any active click-lock (e.g. when jumping to `#top`). */
  clearLock: () => void;
}

interface ResolvedBand {
  id: string;
  top: number;
  bottom: number;
  elements: HTMLElement[];
}

function resolveTargetElements(target: ScrollSpyTarget): HTMLElement[] {
  const seen = new Set<HTMLElement>();

  for (const rawId of target.sectionIds) {
    const el = document.getElementById(rawId);
    if (!el) continue;

    if (target.matchHubContainer) {
      const hub = el.closest<HTMLElement>('[data-section-hub="true"]');
      if (hub && hub.offsetHeight > 0) {
        seen.add(hub);
        continue;
      }
    }

    if (el.offsetHeight > 0) {
      seen.add(el);
    } else if (el.parentElement && el.parentElement.offsetHeight > 0) {
      seen.add(el.parentElement);
    }
  }

  return Array.from(seen);
}

const SCROLL_CANCEL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

/**
 * High-precision scroll-spy hook combining IntersectionObserver, rAF-throttled scroll geometry,
 * ResizeObserver, and MutationObserver (for tabbed section hubs and lazy-loaded media).
 */
export function useScrollSpy({
  targets,
  headerRef,
  fallbackHeaderHeight = 98,
  probeOffsetRatio = 0.22,
  maxProbeOffsetPx = 140,
  strictBounds = false,
  bandPaddingPx = 28,
  bottomThresholdPx = 64,
  scrolledThresholdPx = 12,
}: UseScrollSpyOptions): ScrollSpyResult {
  const [state, setState] = useState<{
    activeId: string | null;
    sectionProgress: number;
    isScrolled: boolean;
    scrollDirection: 'up' | 'down';
  }>({
    activeId: null,
    sectionProgress: 0,
    isScrolled: false,
    scrollDirection: 'down',
  });

  const clickLockRef = useRef<{ id: string; until: number } | null>(null);
  const lastScrollYRef = useRef<number>(typeof window !== 'undefined' ? window.scrollY : 0);

  const lockActiveId = useCallback((id: string, durationMs = 900) => {
    clickLockRef.current = { id, until: Date.now() + durationMs };
    setState((prev) => ({
      ...prev,
      activeId: id,
      sectionProgress: Math.max(0.18, prev.activeId === id ? prev.sectionProgress : 0.18),
    }));
  }, []);

  const clearLock = useCallback(() => {
    clickLockRef.current = null;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || targets.length === 0) return;

    let rafId = 0;
    let intersectionObserver: IntersectionObserver | null = null;
    let observedSet = new Set<HTMLElement>();

    const collectBands = (scrollY: number): ResolvedBand[] => {
      const resolved: ResolvedBand[] = [];

      for (const target of targets) {
        const elements = resolveTargetElements(target);
        if (elements.length === 0) continue;

        let minTop = Number.POSITIVE_INFINITY;
        let maxBottom = Number.NEGATIVE_INFINITY;

        for (const el of elements) {
          const rect = el.getBoundingClientRect();
          const top = rect.top + scrollY;
          const bottom = top + Math.max(1, rect.height);
          if (top < minTop) minTop = top;
          if (bottom > maxBottom) maxBottom = bottom;
        }

        if (Number.isFinite(minTop) && Number.isFinite(maxBottom)) {
          resolved.push({ id: target.id, top: minTop, bottom: maxBottom, elements });
        }
      }

      return resolved.sort((a, b) => a.top - b.top);
    };

    const syncObservedElements = (bands: ResolvedBand[]) => {
      if (!intersectionObserver) return;
      const nextElements = new Set<HTMLElement>();
      for (const band of bands) {
        for (const el of band.elements) {
          nextElements.add(el);
        }
      }

      for (const prevEl of observedSet) {
        if (!nextElements.has(prevEl)) {
          intersectionObserver.unobserve(prevEl);
        }
      }
      for (const el of nextElements) {
        if (!observedSet.has(el)) {
          intersectionObserver.observe(el);
        }
      }
      observedSet = nextElements;
    };

    const compute = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const deltaY = scrollY - lastScrollYRef.current;
      const nextDirection: 'up' | 'down' =
        Math.abs(deltaY) > 2 ? (deltaY > 0 ? 'down' : 'up') : stateDirectionRef.current;
      lastScrollYRef.current = scrollY;
      stateDirectionRef.current = nextDirection;

      const isScrolled = scrollY > scrolledThresholdPx;
      const headerHeight = headerRef?.current?.getBoundingClientRect().height ?? fallbackHeaderHeight;
      const viewportH = window.innerHeight;
      const probeY = scrollY + headerHeight + Math.min(maxProbeOffsetPx, viewportH * probeOffsetRatio);

      const docHeight = document.documentElement.scrollHeight;
      const nearBottom = docHeight > viewportH + 40 && scrollY + viewportH >= docHeight - bottomThresholdPx;

      const bands = collectBands(scrollY);
      syncObservedElements(bands);

      let nextId: string | null = null;
      let nextProgress = 0;

      if (bands.length > 0) {
        if (nearBottom) {
          const last = bands[bands.length - 1];
          nextId = last.id;
          nextProgress = 1;
        } else if (probeY < bands[0].top - (strictBounds ? bandPaddingPx : 0)) {
          // User is above the first tracked section (Hero / top banner area)
          nextId = null;
          nextProgress = 0;
        } else if (strictBounds) {
          for (let i = 0; i < bands.length; i += 1) {
            const band = bands[i];
            if (probeY >= band.top - bandPaddingPx && probeY <= band.bottom + bandPaddingPx) {
              const spanLen = Math.max(1, band.bottom - band.top);
              nextId = band.id;
              nextProgress = Math.min(1, Math.max(0, (probeY - band.top) / spanLen));
              break;
            }
          }
        } else {
          let activeIdx = 0;
          for (let i = 0; i < bands.length; i += 1) {
            if (probeY >= bands[i].top) {
              activeIdx = i;
            }
          }
          const band = bands[activeIdx];
          const nextBand = bands[activeIdx + 1];
          const spanEnd = nextBand
            ? nextBand.top
            : Math.max(band.bottom, docHeight - viewportH * 0.45);
          const spanLen = Math.max(1, spanEnd - band.top);
          nextId = band.id;
          nextProgress = Math.min(1, Math.max(0, (probeY - band.top) / spanLen));
        }
      }

      // Honor temporary click-lock while smooth-scrolling to a clicked navigation item
      const lock = clickLockRef.current;
      if (lock) {
        if (Date.now() < lock.until && nextId !== lock.id) {
          nextId = lock.id;
          nextProgress = 0.22;
        } else {
          clickLockRef.current = null;
        }
      }

      setState((prev) => {
        const prevPct = Math.round(prev.sectionProgress * 100);
        const nextPct = Math.round(nextProgress * 100);
        if (
          prev.activeId === nextId &&
          prev.isScrolled === isScrolled &&
          prev.scrollDirection === nextDirection &&
          prevPct === nextPct
        ) {
          return prev;
        }
        return {
          activeId: nextId,
          sectionProgress: nextProgress,
          isScrolled,
          scrollDirection: nextDirection,
        };
      });
    };

    const stateDirectionRef = { current: 'down' as 'up' | 'down' };

    const schedule = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(compute);
    };

    const releaseClickLock = () => {
      if (clickLockRef.current) {
        clickLockRef.current = null;
        schedule();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_CANCEL_KEYS.has(event.key)) {
        releaseClickLock();
      }
    };

    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        () => {
          schedule();
        },
        {
          threshold: [0, 0.05, 0.25, 0.5, 0.75, 1],
        }
      );
    }

    compute();

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('hashchange', schedule, { passive: true });
    window.addEventListener('load', schedule, { passive: true });
    window.addEventListener('scrollend', releaseClickLock, { passive: true });
    window.addEventListener('wheel', releaseClickLock, { passive: true });
    window.addEventListener('touchstart', releaseClickLock, { passive: true });
    window.addEventListener('keydown', handleKeyDown, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (resizeObserver && document.body) {
      resizeObserver.observe(document.body);
    }

    const mainEl = document.querySelector('main');
    const mutationObserver =
      typeof MutationObserver !== 'undefined' && mainEl
        ? new MutationObserver(schedule)
        : null;
    if (mutationObserver && mainEl) {
      mutationObserver.observe(mainEl, { childList: true, subtree: true });
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
      window.removeEventListener('load', schedule);
      window.removeEventListener('scrollend', releaseClickLock);
      window.removeEventListener('wheel', releaseClickLock);
      window.removeEventListener('touchstart', releaseClickLock);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    targets,
    headerRef,
    fallbackHeaderHeight,
    probeOffsetRatio,
    maxProbeOffsetPx,
    strictBounds,
    bandPaddingPx,
    bottomThresholdPx,
    scrolledThresholdPx,
  ]);

  return {
    activeId: state.activeId,
    sectionProgress: state.sectionProgress,
    isScrolled: state.isScrolled,
    scrollDirection: state.scrollDirection,
    lockActiveId,
    clearLock,
  };
}
