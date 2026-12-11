import type { MouseEvent, PointerEvent, ReactNode } from 'react';
import { useCallback, useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

type CardElementTag = 'button' | 'article' | 'div';

interface DivisionTiltCardProps {
  as?: CardElementTag;
  type?: 'button' | 'submit' | 'reset';
  dir?: 'ltr' | 'rtl';
  tabIndex?: number;
  maxTilt?: number;
  hoverScale?: number;
  hoverLiftY?: number;
  sheenOpacity?: number;
  ariaPressed?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  className?: string;
  children: ReactNode;
}

export function DivisionTiltCard({
  as = 'article',
  type = 'button',
  dir,
  tabIndex,
  maxTilt = 5.2,
  hoverScale = 1.024,
  hoverLiftY = -4,
  sheenOpacity = 0.16,
  ariaPressed,
  onClick,
  className = '',
  children,
}: DivisionTiltCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const targetRef = useRef({
    rx: 0,
    ry: 0,
    sheenX: 50,
    sheenY: 50,
  });

  const clearPendingRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const applyRestState = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    clearPendingRaf();
    rectRef.current = null;
    el.dataset.tiltHovered = 'false';
    el.dataset.tiltActive = 'false';
    el.style.setProperty('--tilt-rx', '0deg');
    el.style.setProperty('--tilt-ry', '0deg');
    el.style.setProperty('--tilt-y', '0px');
    el.style.setProperty('--tilt-scale', '1');
    el.style.setProperty('--sheen-x', '50%');
    el.style.setProperty('--sheen-y', '50%');
  }, [clearPendingRaf]);

  useEffect(() => {
    if (prefersReducedMotion) {
      applyRestState();
    }
    return clearPendingRaf;
  }, [prefersReducedMotion, applyRestState, clearPendingRaf]);

  const flushTiltFrame = useCallback(() => {
    rafRef.current = null;
    const el = cardRef.current;
    if (!el || prefersReducedMotion) return;

    const { rx, ry, sheenX, sheenY } = targetRef.current;
    el.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${hoverLiftY}px`);
    el.style.setProperty('--tilt-scale', `${hoverScale}`);
    el.style.setProperty('--sheen-alpha', `${sheenOpacity}`);
    el.style.setProperty('--sheen-x', `${sheenX.toFixed(1)}%`);
    el.style.setProperty('--sheen-y', `${sheenY.toFixed(1)}%`);
  }, [hoverLiftY, hoverScale, prefersReducedMotion, sheenOpacity]);

  const queueTiltUpdate = useCallback(
    (clientX: number, clientY: number) => {
      const el = cardRef.current;
      if (!el || prefersReducedMotion) return;
      const rect = rectRef.current ?? el.getBoundingClientRect();
      rectRef.current = rect;
      if (rect.width <= 0 || rect.height <= 0) return;

      const relX = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
      const relY = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 1);

      targetRef.current = {
        rx: (0.5 - relY) * (maxTilt * 2),
        ry: (relX - 0.5) * (maxTilt * 2),
        sheenX: relX * 100,
        sheenY: relY * 100,
      };

      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(flushTiltFrame);
      }
    },
    [flushTiltFrame, maxTilt, prefersReducedMotion]
  );

  const handlePointerEnter = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (prefersReducedMotion || event.pointerType !== 'mouse') return;
      const el = cardRef.current;
      if (!el) return;
      rectRef.current = el.getBoundingClientRect();
      el.dataset.tiltHovered = 'true';
      el.dataset.tiltActive = 'true';
      queueTiltUpdate(event.clientX, event.clientY);
    },
    [prefersReducedMotion, queueTiltUpdate]
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (prefersReducedMotion || event.pointerType !== 'mouse') return;
      const el = cardRef.current;
      if (!el) return;
      if (el.dataset.tiltHovered !== 'true') {
        rectRef.current = el.getBoundingClientRect();
        el.dataset.tiltHovered = 'true';
        el.dataset.tiltActive = 'true';
      }
      queueTiltUpdate(event.clientX, event.clientY);
    },
    [prefersReducedMotion, queueTiltUpdate]
  );

  const handlePointerLeave = useCallback(() => {
    applyRestState();
  }, [applyRestState]);

  const setButtonRef = useCallback((node: HTMLButtonElement | null) => {
    cardRef.current = node;
  }, []);

  const setArticleRef = useCallback((node: HTMLElement | null) => {
    cardRef.current = node;
  }, []);

  const setDivRef = useCallback((node: HTMLDivElement | null) => {
    cardRef.current = node;
  }, []);

  const mergedClassName = `mahi-division-tilt-card ${className}`.trim();

  const sheenOverlay = !prefersReducedMotion && (
    <span aria-hidden="true" className="mahi-division-tilt-clip">
      <span className="mahi-division-tilt-sheen" />
    </span>
  );

  if (as === 'button') {
    return (
      <button
        ref={setButtonRef}
        type={type}
        dir={dir}
        tabIndex={tabIndex}
        aria-pressed={ariaPressed}
        onClick={onClick}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        className={mergedClassName}
      >
        {sheenOverlay}
        {children}
      </button>
    );
  }

  if (as === 'div') {
    return (
      <div
        ref={setDivRef}
        dir={dir}
        tabIndex={tabIndex}
        onClick={onClick}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        className={mergedClassName}
      >
        {sheenOverlay}
        {children}
      </div>
    );
  }

  return (
    <article
      ref={setArticleRef}
      dir={dir}
      tabIndex={tabIndex}
      onClick={onClick}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      className={mergedClassName}
    >
      {sheenOverlay}
      {children}
    </article>
  );
}
