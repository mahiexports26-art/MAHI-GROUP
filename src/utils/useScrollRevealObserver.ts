import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export interface ScrollRevealObserverOptions {
  threshold?: number | number[];
  rootMargin?: string;
  once?: boolean;
}

/**
 * Reusable native IntersectionObserver hook for triggering smooth scroll-in
 * entrance and counting animations as elements enter the viewport.
 */
export function useScrollRevealObserver<T extends HTMLElement = HTMLDivElement>({
  threshold = 0.16,
  rootMargin = '0px 0px -36px 0px',
  once = true,
}: ScrollRevealObserverOptions = {}) {
  const ref = useRef<T | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [hasIntersected, setHasIntersected] = useState<boolean>(() =>
    Boolean(prefersReducedMotion),
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      setHasIntersected(true);
      return;
    }

    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setHasIntersected(true);
      return;
    }

    const node = ref.current;
    if (!node) return;
    if (once && hasIntersected) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setHasIntersected(true);
            if (once) {
              observer.unobserve(entry.target);
              observer.disconnect();
            }
          } else if (!once) {
            setHasIntersected(false);
          }
        }
      },
      {
        threshold,
        rootMargin,
      },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [hasIntersected, once, prefersReducedMotion, rootMargin, threshold]);

  return {
    ref,
    isInView: Boolean(prefersReducedMotion) || hasIntersected,
    prefersReducedMotion: Boolean(prefersReducedMotion),
  };
}
