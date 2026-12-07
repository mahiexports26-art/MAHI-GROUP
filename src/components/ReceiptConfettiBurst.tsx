import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from '../theme/ThemeContext';

interface ReceiptConfettiBurstProps {
  /** Changing this key replays the localized burst (e.g. submitted receipt referenceId). */
  triggerKey: string;
}

type ParticleShape = 'ribbon' | 'diamond' | 'dot';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  rotation: number;
  rotationSpeed: number;
  tiltAngle: number;
  tiltSpeed: number;
  swayPhase: number;
  swayFreq: number;
  swayAmp: number;
  color: string;
  shape: ParticleShape;
  alpha: number;
  life: number;
  maxLife: number;
  metallic: boolean;
}

const LIGHT_MODE_PALETTE = [
  '#9A5B13', // Mahi bronze-gold
  '#D69E56', // Antique gold
  '#C48636', // Burnished gold
  '#E8C07D', // Warm champagne foil
  '#1E6B43', // Confirmation emerald
  '#2F855A', // Forest emerald
  '#121417', // Obsidian accent
];

const DARK_MODE_PALETTE = [
  '#D69E56', // Antique gold
  '#F2C98A', // Champagne highlight
  '#E5B06B', // Warm gold foil
  '#9A5B13', // Deep bronze
  '#5BD68D', // Emerald confirmation
  '#38A169', // Rich emerald
  '#F7F7F4', // Warm ivory glint
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Localized, canvas-based metallic confetti burst confined strictly inside its
 * nearest `relative overflow-hidden` container (the ConsultationDesk receipt card).
 * Uses Mahi Group's antique gold, champagne, and emerald palette and skips all
 * animation when `prefers-reduced-motion` is enabled.
 */
export function ReceiptConfettiBurst({ triggerKey }: ReceiptConfettiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { isDark } = useTheme();
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = Math.max(240, parent.clientWidth);
    let height = Math.max(240, parent.clientHeight);

    const resize = () => {
      if (!parent || !canvas) return;
      width = Math.max(240, parent.clientWidth);
      height = Math.max(240, parent.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const palette = isDarkRef.current ? DARK_MODE_PALETTE : LIGHT_MODE_PALETTE;
    const shapes: readonly ParticleShape[] = ['ribbon', 'ribbon', 'ribbon', 'diamond', 'dot'];

    const createWave = (count: number, originXRatio: number, originYRatio: number, spreadBias: number) => {
      const originX = width * originXRatio;
      const originY = height * originYRatio;
      const items: ConfettiParticle[] = [];

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + spreadBias + (Math.random() - 0.5) * 1.45;
        const speed = 2.8 + Math.random() * 5.8;
        const shape = pick(shapes);
        const color = pick(palette);
        const metallic =
          color === '#D69E56' ||
          color === '#F2C98A' ||
          color === '#E8C07D' ||
          color === '#E5B06B';

        items.push({
          x: originX + (Math.random() - 0.5) * 28,
          y: originY + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed * (width / 560 < 0.75 ? 0.78 : 1),
          vy: Math.sin(angle) * speed - Math.random() * 1.6,
          width: shape === 'dot' ? 3.5 + Math.random() * 2 : 5 + Math.random() * 5.5,
          height: shape === 'ribbon' ? 2.6 + Math.random() * 2.8 : 4.5 + Math.random() * 2.5,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.16,
          tiltAngle: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.12,
          swayPhase: Math.random() * Math.PI * 2,
          swayFreq: 0.04 + Math.random() * 0.05,
          swayAmp: 0.25 + Math.random() * 0.55,
          color,
          shape,
          alpha: 1,
          life: 0,
          maxLife: 115 + Math.random() * 65,
          metallic,
        });
      }

      return items;
    };

    // Twin executive side bursts + focused confirmation badge pop
    const particles: ConfettiParticle[] = [
      ...createWave(26, 0.16, 0.22, 0.42),
      ...createWave(26, 0.84, 0.22, -0.42),
      ...createWave(20, 0.5, 0.16, 0),
    ];

    let secondWaveFired = false;
    const secondWaveTimer = window.setTimeout(() => {
      secondWaveFired = true;
      particles.push(
        ...createWave(12, 0.3, 0.12, 0.22),
        ...createWave(12, 0.7, 0.12, -0.22)
      );
    }, 190);

    let frameId = 0;
    let lastTime = performance.now();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(parent);

    const step = (now: number) => {
      const dt = Math.min(2, (now - lastTime) / 16.667);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      let aliveCount = 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y > height + 24) continue;

        aliveCount++;

        // Physics: gentle air drag, gravity, and subtle horizontal ribbon flutter
        const drag = Math.pow(0.985, dt);
        p.vx *= drag;
        p.vy = p.vy * Math.pow(0.992, dt) + 0.145 * dt;
        p.swayPhase += p.swayFreq * dt;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rotation += p.rotationSpeed * dt;
        p.tiltAngle += p.tiltSpeed * dt;

        // Smooth fade-out over the final 34% of particle life
        const fadeStart = p.maxLife * 0.66;
        p.alpha =
          p.life > fadeStart
            ? Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart))
            : Math.min(1, p.life / 5);

        const tiltScaleY = Math.cos(p.tiltAngle);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.alpha * 0.92;
        ctx.fillStyle = p.color;

        if (p.shape === 'ribbon') {
          ctx.scale(1, Math.abs(tiltScaleY) < 0.2 ? 0.2 : tiltScaleY);
          ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
          if (p.metallic && Math.abs(tiltScaleY) > 0.72) {
            ctx.fillStyle = 'rgba(255,255,255,0.42)';
            ctx.fillRect(-p.width / 2, -p.height / 2, p.width * 0.45, p.height);
          }
        } else if (p.shape === 'diamond') {
          ctx.scale(1, Math.max(0.28, Math.abs(tiltScaleY)));
          ctx.beginPath();
          ctx.moveTo(0, -p.height * 0.7);
          ctx.lineTo(p.width * 0.52, 0);
          ctx.lineTo(0, p.height * 0.7);
          ctx.lineTo(-p.width * 0.52, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.width * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (aliveCount > 0 || !secondWaveFired) {
        frameId = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    frameId = requestAnimationFrame(step);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      window.clearTimeout(secondWaveTimer);
      resizeObserver?.disconnect();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [triggerKey, prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  );
}
