import { RefObject, useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export interface UseIntersectionRevealOptions {
  threshold?: number | number[];
  rootMargin?: string;
  triggerOnce?: boolean;
}

export function useIntersectionReveal<T extends HTMLElement>(
  ref: RefObject<T | null>,
  {
    threshold = 0.02,
    rootMargin = '0px 0px -56px 0px',
    triggerOnce = true,
  }: UseIntersectionRevealOptions = {}
): boolean {
  const prefersReducedMotion = useReducedMotion();
  const [isVisible, setIsVisible] = useState<boolean>(() => Boolean(prefersReducedMotion));

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    // Immediately reveal elements already within or above the initial viewport (above-the-fold or anchor deep-links)
    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight - 36) {
      setIsVisible(true);
      if (triggerOnce) return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.bottom <= 0) {
            setIsVisible(true);
            if (triggerOnce) {
              observer.disconnect();
            }
          } else if (!triggerOnce) {
            setIsVisible(false);
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [ref, threshold, rootMargin, triggerOnce, prefersReducedMotion]);

  return Boolean(prefersReducedMotion) || isVisible;
}
