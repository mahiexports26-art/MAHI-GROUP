import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

export function FocusLightingOverlay() {
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const el = spotlightRef.current;
    if (!el || prefersReducedMotion) return;

    let rafId = 0;
    let latestX = window.innerWidth * 0.5;
    let latestY = window.innerHeight * 0.32;

    const commitPosition = () => {
      rafId = 0;
      el.style.setProperty('--focus-x', `${latestX}px`);
      el.style.setProperty('--focus-y', `${latestY}px`);
    };

    const handlePointerMove = (event: PointerEvent) => {
      latestX = event.clientX;
      latestY = event.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(commitPosition);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [prefersReducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-20 pointer-events-none overflow-hidden print:hidden"
    >
      {/* Top Stage Ambient Breathing Highlight */}
      <div className="absolute inset-x-0 top-0 h-[42vh] website-focus-halo" />

      {/* Continuous Sweeping Editorial Focus Light */}
      {!prefersReducedMotion && (
        <div className="absolute -inset-24 website-focus-sweep" />
      )}

      {/* Interactive Cursor-Tracking Warm Gold Spotlight */}
      <div
        ref={spotlightRef}
        className="absolute inset-0 website-focus-spotlight transition-opacity duration-300"
      />
    </div>
  );
}
