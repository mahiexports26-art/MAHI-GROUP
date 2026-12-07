import { ImgHTMLAttributes, useCallback, useEffect, useRef, useState } from 'react';

export interface UseIntersectionLazyLoadOptions {
  rootMargin?: string;
  threshold?: number;
  eager?: boolean;
  resetKey?: string;
}

export function useIntersectionLazyLoad<T extends Element>({
  rootMargin = '220px 0px',
  threshold = 0.01,
  eager = false,
  resetKey,
}: UseIntersectionLazyLoadOptions = {}) {
  const targetRef = useRef<T | null>(null);
  const [shouldLoad, setShouldLoad] = useState<boolean>(eager);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
    if (eager) {
      setShouldLoad(true);
    }
  }, [eager, resetKey]);

  useEffect(() => {
    if (eager || shouldLoad) return;

    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const node = targetRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setShouldLoad(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin, threshold },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [eager, rootMargin, shouldLoad, threshold]);

  const markLoaded = useCallback(() => {
    setIsLoaded(true);
  }, []);

  const markError = useCallback(() => {
    setHasError(true);
  }, []);

  return {
    targetRef,
    shouldLoad,
    isLoaded,
    hasError,
    markLoaded,
    markError,
  };
}

interface LazyImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  eager?: boolean;
  rootMargin?: string;
}

export function LazyImage({
  src,
  alt,
  className = '',
  eager = false,
  rootMargin = '220px 0px',
  onLoad,
  onError,
  ...rest
}: LazyImageProps) {
  const { targetRef, shouldLoad, isLoaded, markLoaded, markError } =
    useIntersectionLazyLoad<HTMLImageElement>({
      eager,
      rootMargin,
      resetKey: src,
    });

  useEffect(() => {
    if (shouldLoad && targetRef.current?.complete && targetRef.current.naturalWidth > 0) {
      markLoaded();
    }
  }, [markLoaded, shouldLoad, src, targetRef]);

  return (
    <img
      ref={targetRef}
      src={shouldLoad ? src : undefined}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={(e) => {
        markLoaded();
        onLoad?.(e);
      }}
      onError={(e) => {
        markError();
        onError?.(e);
      }}
      className={`${className} transition-opacity duration-300 ${
        shouldLoad && isLoaded ? 'opacity-100' : shouldLoad ? 'opacity-90' : 'opacity-0'
      }`}
      {...rest}
    />
  );
}
