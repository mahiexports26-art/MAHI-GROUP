import { PointerEvent, ReactNode, useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

interface CatalogCardTiltProps {
  children: ReactNode;
  className?: string;
  /** Maximum tilt rotation in degrees along X and Y axes. Defaults to 4.2°. */
  maxTiltDeg?: number;
  /** Hover scale expansion multiplier. Defaults to 1.024. */
  hoverScale?: number;
  /** Upward lift on hover in pixels. Defaults to 4px. */
  hoverLiftPx?: number;
}

const TILT_SPRING = { stiffness: 300, damping: 24, mass: 0.55 };
const LIFT_SPRING = { stiffness: 340, damping: 26, mass: 0.5 };

/**
 * Zero-re-render, compositor-only 3D tilt & subtle card expansion wrapper for
 * PortfolioCatalog cards. Adds a refined pointer-tracked champagne sheen on
 * hover and automatically disables itself on touch pointers, active pointer
 * drags, or when `prefers-reduced-motion` is enabled.
 */
export function CatalogCardTilt({
  children,
  className = '',
  maxTiltDeg = 4.2,
  hoverScale = 1.024,
  hoverLiftPx = 4,
}: CatalogCardTiltProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  // Normalized pointer coordinates: -0.5 .. +0.5 relative to card center
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);
  const scaleRaw = useMotionValue(1);
  const liftRaw = useMotionValue(0);
  const sheenOpacityRaw = useMotionValue(0);

  const rotateX = useSpring(
    useTransform(normY, [-0.5, 0.5], [maxTiltDeg, -maxTiltDeg]),
    TILT_SPRING
  );
  const rotateY = useSpring(
    useTransform(normX, [-0.5, 0.5], [-maxTiltDeg, maxTiltDeg]),
    TILT_SPRING
  );
  const scale = useSpring(scaleRaw, LIFT_SPRING);
  const y = useSpring(liftRaw, LIFT_SPRING);
  const sheenOpacity = useSpring(sheenOpacityRaw, { stiffness: 260, damping: 28 });

  const sheenX = useTransform(normX, [-0.5, 0.5], ['12%', '88%']);
  const sheenY = useTransform(normY, [-0.5, 0.5], ['10%', '90%']);
  const sheenBackground = useMotionTemplate`radial-gradient(circle 280px at ${sheenX} ${sheenY}, rgba(214, 158, 86, 0.16), rgba(214, 158, 86, 0.04) 45%, transparent 72%)`;

  const resetTilt = () => {
    normX.set(0);
    normY.set(0);
    scaleRaw.set(1);
    liftRaw.set(0);
    sheenOpacityRaw.set(0);
  };

  const handlePointerEnter = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse' || e.buttons !== 0) return;
    scaleRaw.set(hoverScale);
    liftRaw.set(-hoverLiftPx);
    sheenOpacityRaw.set(1);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return;
    // Stay flat while the user is actively dragging a horizontal slider
    if (e.buttons !== 0) {
      resetTilt();
      return;
    }
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = Math.min(0.5, Math.max(-0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const py = Math.min(0.5, Math.max(-0.5, (e.clientY - rect.top) / rect.height - 0.5));
    normX.set(px);
    normY.set(py);
    scaleRaw.set(hoverScale);
    liftRaw.set(-hoverLiftPx);
    sheenOpacityRaw.set(1);
  };

  const handlePointerLeave = () => {
    resetTilt();
  };

  if (prefersReducedMotion) {
    return <div className={`w-full h-full flex ${className}`}>{children}</div>;
  }

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      className={`group/tilt relative w-full h-full flex hover:z-10 focus-within:z-10 [perspective:950px] ${className}`}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          scale,
          y,
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full flex rounded-lg will-change-transform transition-[box-shadow] duration-200 group-hover/tilt:shadow-[0_18px_38px_-14px_rgba(18,20,23,0.28)] dark:group-hover/tilt:shadow-[0_20px_42px_-12px_rgba(0,0,0,0.65)]"
      >
        {children}
        {/* Subtle pointer-tracking antique-gold specular sheen */}
        <motion.div
          aria-hidden="true"
          style={{
            opacity: sheenOpacity,
            background: sheenBackground,
          }}
          className="pointer-events-none absolute inset-0 rounded-lg z-20 ring-1 ring-inset ring-[#9A5B13]/0 group-hover/tilt:ring-[#9A5B13]/35 dark:group-hover/tilt:ring-[#D69E56]/40 transition-[box-shadow,border-color] duration-200"
        />
      </motion.div>
    </div>
  );
}
