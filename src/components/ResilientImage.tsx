import { useEffect } from 'react';
import { Building2, Car, Package, Users } from 'lucide-react';
import { CatalogDivision } from '../data/enterpriseData';
import { useIntersectionLazyLoad } from '../utils/useLazyImage';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  division?: CatalogDivision;
  fallbackLabel?: string;
  eager?: boolean;
  rootMargin?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  division = 'real-estate',
  fallbackLabel,
  eager = false,
  rootMargin = '220px 0px',
}: ResilientImageProps) {
  const {
    targetRef,
    shouldLoad,
    isLoaded,
    hasError,
    markLoaded,
    markError,
  } = useIntersectionLazyLoad<HTMLDivElement>({
    eager,
    rootMargin,
    resetKey: src,
  });

  useEffect(() => {
    if (!shouldLoad || !targetRef.current) return;
    const imgEl = targetRef.current.querySelector('img');
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      markLoaded();
    }
  }, [markLoaded, shouldLoad, src, targetRef]);

  if (hasError) {
    const FallbackIcon =
      division === 'manpower'
        ? Users
        : division === 'premium-cars'
          ? Car
          : division === 'exports'
            ? Package
            : Building2;

    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#EBEAE4] dark:bg-[#1E2228] text-[#525866] dark:text-[#A8AFB9] p-6 text-center ${className}`}
      >
        <FallbackIcon className="w-8 h-8 mb-2 text-[#9A5B13] dark:text-[#D69E56]" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide text-[#121417] dark:text-[#F7F7F4]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  // For eager hero images, mount <img> immediately without wrapper constraints
  if (eager) {
    return (
      <img
        src={src}
        alt={alt}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={markLoaded}
        onError={markError}
        className={className}
      />
    );
  }

  return (
    <div
      ref={targetRef}
      className="relative w-full h-full overflow-hidden bg-[#EBEAE4] dark:bg-[#1E2228]"
    >
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#EBEAE4] via-[#F2F1EC] to-[#E5E3DB] dark:from-[#1A1D23] dark:via-[#22262E] dark:to-[#181B20]"
        />
      )}

      {shouldLoad && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={markLoaded}
          onError={markError}
          className={`${className} transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
