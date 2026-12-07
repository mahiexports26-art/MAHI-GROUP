import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { motion, type TargetAndTransition, type Transition, useReducedMotion } from 'motion/react';
import { useIntersectionReveal } from '../hooks/useIntersectionReveal';
import { GoldSectionDivider } from './GoldSectionDivider';

export type RevealVariant =
  | 'fade-up'
  | 'fade-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'zoom-out'
  | 'blur-in'
  | 'clip-reveal'
  | 'fade';

export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'none';
export type RevealEasing = 'editorial' | 'snappy' | 'smooth' | 'spring';

export interface ResponsiveColumns {
  base?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
}

export interface AnimatedSectionContextValue {
  isRevealed: boolean;
  staggerChildren?: number;
  delayChildren?: number;
  staggerVariant?: RevealVariant;
  staggerDuration?: number;
  staggerDistance?: number;
  staggerScale?: number;
  staggerEasing?: RevealEasing;
}

interface AnimatedStaggerGridContextValue {
  containerRevealed: boolean;
  isInitialWave: boolean;
  activeColumns: number;
  staggerDelay: number;
  rowStaggerDelay: number;
  delayChildren: number;
  maxDelay: number;
  variant: RevealVariant;
  duration?: number;
  distance: number;
  scale?: number;
  easing: RevealEasing;
  once: boolean;
  threshold: number;
  rootMargin: string;
}

const AnimatedSectionContext = createContext<AnimatedSectionContextValue | null>(null);
const AnimatedStaggerGridContext = createContext<AnimatedStaggerGridContextValue | null>(null);

export function useAnimatedSectionContext(): AnimatedSectionContextValue | null {
  return useContext(AnimatedSectionContext);
}

export interface AnimatedSectionProps {
  children: ReactNode;
  /** Granular reveal preset. Overrides `direction` when provided. */
  variant?: RevealVariant;
  /** Legacy directional shorthand preserved for backwards compatibility. */
  direction?: RevealDirection;
  delay?: number;
  duration?: number;
  /** Travel offset in pixels for directional/clip reveals. */
  distance?: number;
  /** Starting scale for `zoom-in` (default 0.95) or `zoom-out` (default 1.04). */
  scale?: number;
  easing?: RevealEasing;
  /** Whether the reveal plays only the first time it enters the viewport. */
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  showDivider?: boolean;
  enableParallax?: boolean;
  enableExitFade?: boolean;
  /** Optional stagger interval (seconds) inherited by child `AnimatedStaggerGrid` / `AnimatedStaggerItem`. */
  staggerChildren?: number;
  /** Optional initial delay (seconds) before staggered child items begin entering once the section reveals. */
  delayChildren?: number;
  /** Default reveal preset inherited by staggered child items. */
  staggerVariant?: RevealVariant;
  /** Default duration (seconds) inherited by staggered child items. */
  staggerDuration?: number;
  /** Default pixel travel distance inherited by staggered child items. */
  staggerDistance?: number;
  /** Default starting scale inherited by staggered child items. */
  staggerScale?: number;
  /** Default easing curve inherited by staggered child items. */
  staggerEasing?: RevealEasing;
  className?: string;
}

export interface AnimatedStaggerGridProps {
  children: ReactNode;
  /** Column count (or responsive breakpoint map) used to compute column-aware stagger waves. */
  columns?: number | ResponsiveColumns;
  /** Delay step (seconds) between adjacent columns in a row. */
  staggerDelay?: number;
  /** Subtle extra ripple (seconds) between rows visible together in the initial reveal batch. */
  rowStaggerDelay?: number;
  /** Initial delay (seconds) before the first card in the initial reveal batch enters. */
  delayChildren?: number;
  /** Maximum stagger delay cap (seconds) so larger grids always feel crisp. */
  maxDelay?: number;
  variant?: RevealVariant;
  duration?: number;
  distance?: number;
  scale?: number;
  easing?: RevealEasing;
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  /** Changing this key re-arms the diagonal multi-row wave for newly mounted/filtered items. */
  resetKey?: string | number;
  /** Wait for an enclosing `AnimatedSection` to reveal before revealing child items. */
  syncWithSection?: boolean;
  className?: string;
  role?: string;
  'aria-label'?: string;
}

export interface AnimatedStaggerItemProps {
  children: ReactNode;
  /** Zero-based position of the item inside its grid or list. */
  index: number;
  variant?: RevealVariant;
  /** Explicit delay override (seconds). When omitted, computed automatically from grid/section context. */
  delay?: number;
  duration?: number;
  distance?: number;
  scale?: number;
  easing?: RevealEasing;
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  className?: string;
}

const EASING_CURVES: Record<Exclude<RevealEasing, 'spring'>, [number, number, number, number]> = {
  editorial: [0.22, 1, 0.36, 1],
  snappy: [0.16, 1, 0.3, 1],
  smooth: [0.25, 0.1, 0.25, 1],
};

const DEFAULT_COLUMNS: ResponsiveColumns = { base: 1, md: 2, lg: 3 };

function resolveResponsiveColumns(columns: number | ResponsiveColumns, width: number): number {
  if (typeof columns === 'number') {
    return Math.max(1, Math.floor(columns));
  }
  const base = columns.base ?? 1;
  const sm = columns.sm ?? base;
  const md = columns.md ?? sm;
  const lg = columns.lg ?? md;
  const xl = columns.xl ?? lg;

  if (width >= 1280) return Math.max(1, xl);
  if (width >= 1024) return Math.max(1, lg);
  if (width >= 768) return Math.max(1, md);
  if (width >= 640) return Math.max(1, sm);
  return Math.max(1, base);
}

function useResponsiveColumnCount(columns: number | ResponsiveColumns): number {
  const numericColumns = typeof columns === 'number' ? Math.max(1, Math.floor(columns)) : null;
  const baseCol = typeof columns === 'number' ? columns : columns.base;
  const smCol = typeof columns === 'number' ? undefined : columns.sm;
  const mdCol = typeof columns === 'number' ? undefined : columns.md;
  const lgCol = typeof columns === 'number' ? undefined : columns.lg;
  const xlCol = typeof columns === 'number' ? undefined : columns.xl;

  const [count, setCount] = useState<number>(() => {
    if (numericColumns !== null) return numericColumns;
    if (typeof window === 'undefined') return lgCol ?? mdCol ?? smCol ?? baseCol ?? 1;
    return resolveResponsiveColumns(
      { base: baseCol, sm: smCol, md: mdCol, lg: lgCol, xl: xlCol },
      window.innerWidth
    );
  });

  useEffect(() => {
    if (numericColumns !== null) {
      setCount(numericColumns);
      return;
    }
    if (typeof window === 'undefined') return;

    const spec: ResponsiveColumns = {
      base: baseCol,
      sm: smCol,
      md: mdCol,
      lg: lgCol,
      xl: xlCol,
    };

    const update = () => {
      const next = resolveResponsiveColumns(spec, window.innerWidth);
      setCount((prev) => (prev === next ? prev : next));
    };

    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, [numericColumns, baseCol, smCol, mdCol, lgCol, xlCol]);

  return count;
}

function resolveVariant(variant: RevealVariant | undefined, direction: RevealDirection): RevealVariant {
  if (variant) return variant;
  switch (direction) {
    case 'down':
      return 'fade-down';
    case 'left':
      return 'slide-right';
    case 'right':
      return 'slide-left';
    case 'none':
      return 'fade';
    case 'up':
    default:
      return 'fade-up';
  }
}

function getVariantStates(
  resolved: RevealVariant,
  distance: number | undefined,
  scale: number | undefined,
  applySubtleScale = false
): { hidden: TargetAndTransition; visible: TargetAndTransition; defaultDuration: number } {
  const verticalOffset = distance ?? 18;
  const horizontalOffset = distance ?? 26;
  const hasScale = scale !== undefined || applySubtleScale;
  const initialScale = scale ?? 0.975;

  switch (resolved) {
    case 'fade-down':
      return {
        hidden: hasScale
          ? { opacity: 0, y: -verticalOffset, scale: initialScale }
          : { opacity: 0, y: -verticalOffset },
        visible: hasScale ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1, y: 0 },
        defaultDuration: 0.68,
      };
    case 'slide-right':
      return {
        hidden: hasScale
          ? { opacity: 0, x: -horizontalOffset, scale: initialScale }
          : { opacity: 0, x: -horizontalOffset },
        visible: hasScale ? { opacity: 1, x: 0, scale: 1 } : { opacity: 1, x: 0 },
        defaultDuration: 0.72,
      };
    case 'slide-left':
      return {
        hidden: hasScale
          ? { opacity: 0, x: horizontalOffset, scale: initialScale }
          : { opacity: 0, x: horizontalOffset },
        visible: hasScale ? { opacity: 1, x: 0, scale: 1 } : { opacity: 1, x: 0 },
        defaultDuration: 0.72,
      };
    case 'zoom-in':
      return {
        hidden: { opacity: 0, scale: scale ?? 0.95, y: Math.round((distance ?? 10) * 0.6) },
        visible: { opacity: 1, scale: 1, y: 0 },
        defaultDuration: 0.66,
      };
    case 'zoom-out':
      return {
        hidden: { opacity: 0, scale: scale ?? 1.04 },
        visible: { opacity: 1, scale: 1 },
        defaultDuration: 0.68,
      };
    case 'blur-in':
      return {
        hidden: { opacity: 0, y: distance ?? 10, scale: scale ?? 0.985, filter: 'blur(4px)' },
        visible: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' },
        defaultDuration: 0.74,
      };
    case 'clip-reveal':
      return {
        hidden: { opacity: 0, y: distance ?? 14, clipPath: 'inset(4% 0% 0% 0%)' },
        visible: { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' },
        defaultDuration: 0.78,
      };
    case 'fade':
      return {
        hidden: { opacity: 0 },
        visible: { opacity: 1 },
        defaultDuration: 0.6,
      };
    case 'fade-up':
    default:
      return {
        hidden: hasScale
          ? { opacity: 0, y: verticalOffset, scale: initialScale }
          : { opacity: 0, y: verticalOffset },
        visible: hasScale ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1, y: 0 },
        defaultDuration: 0.72,
      };
  }
}

export function AnimatedSection({
  children,
  variant,
  direction = 'up',
  delay = 0,
  duration,
  distance,
  scale,
  easing = 'editorial',
  once = true,
  threshold = 0.02,
  rootMargin = '0px 0px -56px 0px',
  showDivider = true,
  staggerChildren,
  delayChildren,
  staggerVariant,
  staggerDuration,
  staggerDistance,
  staggerScale,
  staggerEasing,
  className = '',
}: AnimatedSectionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isRevealed = useIntersectionReveal(containerRef, {
    threshold,
    rootMargin,
    triggerOnce: once,
  });

  const resolvedVariant = resolveVariant(variant, direction);
  const effectiveRevealed = Boolean(prefersReducedMotion) || isRevealed;

  const sectionContextValue = useMemo<AnimatedSectionContextValue>(
    () => ({
      isRevealed: effectiveRevealed,
      staggerChildren,
      delayChildren,
      staggerVariant,
      staggerDuration,
      staggerDistance,
      staggerScale,
      staggerEasing,
    }),
    [
      effectiveRevealed,
      staggerChildren,
      delayChildren,
      staggerVariant,
      staggerDuration,
      staggerDistance,
      staggerScale,
      staggerEasing,
    ]
  );

  const variantStates = useMemo(
    () => getVariantStates(resolvedVariant, distance, scale),
    [resolvedVariant, distance, scale]
  );

  if (prefersReducedMotion) {
    return (
      <AnimatedSectionContext.Provider value={sectionContextValue}>
        <div className={className} data-revealed="true" data-reveal-variant={resolvedVariant}>
          {showDivider && <GoldSectionDivider revealed />}
          {children}
        </div>
      </AnimatedSectionContext.Provider>
    );
  }

  const transition: Transition =
    easing === 'spring'
      ? { type: 'spring', stiffness: 120, damping: 20, mass: 0.9, delay }
      : {
          duration: duration ?? variantStates.defaultDuration,
          delay,
          ease: EASING_CURVES[easing],
        };

  return (
    <AnimatedSectionContext.Provider value={sectionContextValue}>
      <div
        ref={containerRef}
        data-revealed={isRevealed ? 'true' : 'false'}
        data-reveal-variant={resolvedVariant}
        className={`group/section relative overflow-x-clip ${className}`}
      >
        {showDivider && <GoldSectionDivider revealed={isRevealed} delay={delay} />}

        <motion.div
          initial={variantStates.hidden}
          animate={isRevealed ? variantStates.visible : variantStates.hidden}
          transition={transition}
          className="print:opacity-100! print:transform-none!"
        >
          {children}
        </motion.div>
      </div>
    </AnimatedSectionContext.Provider>
  );
}

export function AnimatedStaggerGrid({
  children,
  columns = DEFAULT_COLUMNS,
  staggerDelay,
  rowStaggerDelay = 0.055,
  delayChildren,
  maxDelay = 0.42,
  variant,
  duration,
  distance,
  scale,
  easing,
  once = true,
  threshold = 0.04,
  rootMargin = '0px 0px -24px 0px',
  resetKey,
  syncWithSection = true,
  className = '',
  role,
  'aria-label': ariaLabel,
}: AnimatedStaggerGridProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const sectionCtx = useAnimatedSectionContext();
  const activeColumns = useResponsiveColumnCount(columns);

  const gridInView = useIntersectionReveal(gridRef, {
    threshold: 0.01,
    rootMargin: '0px 0px -16px 0px',
    triggerOnce: once,
  });

  const containerRevealed = Boolean(prefersReducedMotion)
    ? true
    : syncWithSection && sectionCtx
      ? sectionCtx.isRevealed && gridInView
      : gridInView;

  const [isInitialWave, setIsInitialWave] = useState(true);

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsInitialWave(false);
      return;
    }
    if (!containerRevealed) {
      setIsInitialWave(true);
      return;
    }

    setIsInitialWave(true);
    const timer = window.setTimeout(() => {
      setIsInitialWave(false);
    }, 450);

    return () => window.clearTimeout(timer);
  }, [containerRevealed, resetKey, prefersReducedMotion]);

  const resolvedStaggerDelay = staggerDelay ?? sectionCtx?.staggerChildren ?? 0.075;
  const resolvedDelayChildren = delayChildren ?? sectionCtx?.delayChildren ?? 0.04;
  const resolvedVariant = variant ?? sectionCtx?.staggerVariant ?? 'fade-up';
  const resolvedDuration = duration ?? sectionCtx?.staggerDuration ?? 0.48;
  const resolvedDistance = distance ?? sectionCtx?.staggerDistance ?? 24;
  const resolvedScale = scale ?? sectionCtx?.staggerScale ?? 0.975;
  const resolvedEasing = easing ?? sectionCtx?.staggerEasing ?? 'snappy';

  const contextValue = useMemo<AnimatedStaggerGridContextValue>(
    () => ({
      containerRevealed,
      isInitialWave,
      activeColumns,
      staggerDelay: resolvedStaggerDelay,
      rowStaggerDelay,
      delayChildren: resolvedDelayChildren,
      maxDelay,
      variant: resolvedVariant,
      duration: resolvedDuration,
      distance: resolvedDistance,
      scale: resolvedScale,
      easing: resolvedEasing,
      once,
      threshold,
      rootMargin,
    }),
    [
      containerRevealed,
      isInitialWave,
      activeColumns,
      resolvedStaggerDelay,
      rowStaggerDelay,
      resolvedDelayChildren,
      maxDelay,
      resolvedVariant,
      resolvedDuration,
      resolvedDistance,
      resolvedScale,
      resolvedEasing,
      once,
      threshold,
      rootMargin,
    ]
  );

  return (
    <AnimatedStaggerGridContext.Provider value={contextValue}>
      <div
        ref={gridRef}
        role={role}
        aria-label={ariaLabel}
        data-stagger-grid="true"
        data-revealed={containerRevealed ? 'true' : 'false'}
        data-columns={activeColumns}
        className={className}
      >
        {children}
      </div>
    </AnimatedStaggerGridContext.Provider>
  );
}

export function AnimatedStaggerItem({
  children,
  index,
  variant,
  delay,
  duration,
  distance,
  scale,
  easing,
  once,
  threshold,
  rootMargin,
  className = '',
}: AnimatedStaggerItemProps) {
  const itemRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const gridCtx = useContext(AnimatedStaggerGridContext);
  const sectionCtx = useAnimatedSectionContext();

  const resolvedOnce = once ?? gridCtx?.once ?? true;
  const resolvedThreshold = threshold ?? gridCtx?.threshold ?? 0.04;
  const resolvedRootMargin = rootMargin ?? gridCtx?.rootMargin ?? '0px 0px -20px 0px';

  const itemInView = useIntersectionReveal(itemRef, {
    threshold: resolvedThreshold,
    rootMargin: resolvedRootMargin,
    triggerOnce: resolvedOnce,
  });

  const parentRevealed = gridCtx
    ? gridCtx.containerRevealed
    : sectionCtx
      ? sectionCtx.isRevealed
      : true;

  const shouldReveal = Boolean(prefersReducedMotion) || (parentRevealed && itemInView);
  const [hasCompleted, setHasCompleted] = useState(() => Boolean(prefersReducedMotion));

  const resolvedVariant = variant ?? gridCtx?.variant ?? sectionCtx?.staggerVariant ?? 'fade-up';
  const resolvedDuration = duration ?? gridCtx?.duration ?? sectionCtx?.staggerDuration ?? 0.48;
  const resolvedDistance = distance ?? gridCtx?.distance ?? sectionCtx?.staggerDistance ?? 24;
  const resolvedScale = scale ?? gridCtx?.scale ?? sectionCtx?.staggerScale ?? 0.975;
  const resolvedEasing = easing ?? gridCtx?.easing ?? sectionCtx?.staggerEasing ?? 'snappy';

  const computedDelay = useMemo(() => {
    if (delay !== undefined) return Math.max(0, delay);

    if (gridCtx) {
      const cols = Math.max(1, gridCtx.activeColumns);
      const colIndex = index % cols;
      const rowIndex = Math.floor(index / cols);

      if (gridCtx.isInitialWave) {
        if (cols === 1) {
          const mobileWave = Math.min(index, 3) * (gridCtx.staggerDelay * 0.65);
          return Math.min(gridCtx.maxDelay, gridCtx.delayChildren + mobileWave);
        }
        const colWave = colIndex * gridCtx.staggerDelay;
        const rowWave = Math.min(rowIndex, 2) * gridCtx.rowStaggerDelay;
        return Math.min(gridCtx.maxDelay, gridCtx.delayChildren + colWave + rowWave);
      }

      // Subsequent rows scrolled into view later stagger briskly across visible columns
      return cols === 1 ? 0 : Math.min(gridCtx.maxDelay, colIndex * gridCtx.staggerDelay);
    }

    const baseStep = sectionCtx?.staggerChildren ?? 0.07;
    const baseDelay = sectionCtx?.delayChildren ?? 0;
    return Math.min(0.42, baseDelay + Math.min(index, 5) * baseStep);
  }, [delay, gridCtx, index, sectionCtx?.delayChildren, sectionCtx?.staggerChildren]);

  const variantStates = useMemo(() => {
    // Keep grid items strictly GPU-composited (opacity + transform only)
    const safeVariant: RevealVariant =
      resolvedVariant === 'blur-in' || resolvedVariant === 'clip-reveal'
        ? 'fade-up'
        : resolvedVariant;
    return getVariantStates(safeVariant, resolvedDistance, resolvedScale, true);
  }, [resolvedVariant, resolvedDistance, resolvedScale]);

  useEffect(() => {
    if (!shouldReveal) {
      setHasCompleted(false);
    }
  }, [shouldReveal]);

  if (prefersReducedMotion) {
    return (
      <div className={className} data-stagger-index={index} data-revealed="true">
        {children}
      </div>
    );
  }

  const transition: Transition =
    resolvedEasing === 'spring'
      ? {
          type: 'spring',
          stiffness: 170,
          damping: 22,
          mass: 0.85,
          delay: shouldReveal ? computedDelay : 0,
        }
      : {
          duration: resolvedDuration,
          delay: shouldReveal ? computedDelay : 0,
          ease: EASING_CURVES[resolvedEasing],
        };

  return (
    <motion.div
      ref={itemRef}
      initial={variantStates.hidden}
      animate={shouldReveal ? variantStates.visible : variantStates.hidden}
      transition={transition}
      onAnimationComplete={() => {
        if (shouldReveal) {
          setHasCompleted(true);
        }
      }}
      data-stagger-index={index}
      data-revealed={shouldReveal ? 'true' : 'false'}
      className={`${className} ${
        hasCompleted ? '' : 'will-change-transform'
      } print:opacity-100! print:transform-none!`.trim()}
    >
      {children}
    </motion.div>
  );
}
