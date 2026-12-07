import { useId } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';

interface ThemeToggleProps {
  showFullLabel?: boolean;
}

const SUN_RAYS: { x1: number; y1: number; x2: number; y2: number }[] = [
  { x1: 12, y1: 1.75, x2: 12, y2: 3.75 },
  { x1: 12, y1: 20.25, x2: 12, y2: 22.25 },
  { x1: 4.75, y1: 4.75, x2: 6.16, y2: 6.16 },
  { x1: 17.84, y1: 17.84, x2: 19.25, y2: 19.25 },
  { x1: 1.75, y1: 12, x2: 3.75, y2: 12 },
  { x1: 20.25, y1: 12, x2: 22.25, y2: 12 },
  { x1: 4.75, y1: 19.25, x2: 6.16, y2: 17.84 },
  { x1: 17.84, y1: 6.16, x2: 19.25, y2: 4.75 },
];

export function ThemeToggle({ showFullLabel = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const { language, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const rawId = useId();
  const maskId = `sun-moon-mask-${rawId.replace(/:/g, '')}`;
  const isRtl = language === 'ar';

  const ariaLabel = isDark ? t.nav.switchToLight : t.nav.switchToDark;
  const activeChip = isDark ? t.nav.themeDarkChip : t.nav.themeLightChip;

  const morphTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 260, damping: 20, mass: 0.7 };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      aria-label={`${ariaLabel} (Alt+T)`}
      title={`${ariaLabel} (Alt+T)`}
      className={`dark-keep-bg dark-keep-text group inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 min-h-[38px] rounded-lg border-2 font-semibold transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] ${
        isDark
          ? 'bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] border-[#FFD166] shadow-[0_0_16px_rgba(214,158,86,0.35)]'
          : 'bg-[#121417] hover:bg-[#1E222A] text-[#F7F7F4] border-[#9A5B13] shadow-md'
      } ${showFullLabel ? 'w-full justify-between px-4 py-2.5' : ''}`}
    >
      <span className="inline-flex items-center gap-1.5 sm:gap-2">
        {/* Morphing Sun-to-Moon SVG using GPU-composited transforms */}
        <motion.svg
          viewBox="0 0 24 24"
          width={18}
          height={18}
          fill="none"
          aria-hidden="true"
          initial={false}
          animate={{ rotate: isDark ? -28 : 45 }}
          whileHover={prefersReducedMotion ? undefined : { rotate: isDark ? -14 : 80 }}
          transition={morphTransition}
          className={`shrink-0 ${isDark ? 'text-[#121417] dark:text-[#121417] dark-keep-text' : 'text-[#F2B766]'}`}
        >
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width="24" height="24" fill="white" />
              <motion.circle
                cx={12}
                cy={12}
                r={7}
                initial={false}
                animate={
                  isDark
                    ? { x: 4.5, y: -4.2, scale: 1 }
                    : { x: 16, y: -16, scale: 0.05 }
                }
                transition={morphTransition}
                style={{ transformOrigin: '12px 12px' }}
                fill="black"
              />
            </mask>
          </defs>

          {/* Subtle Celestial Halo Ring during transition */}
          <motion.circle
            cx={12}
            cy={12}
            r={9.5}
            initial={false}
            animate={{
              scale: isDark ? 1.04 : 0.72,
              opacity: isDark ? 0.28 : 0.2,
            }}
            transition={morphTransition}
            style={{ transformOrigin: '12px 12px' }}
            stroke="currentColor"
            strokeWidth={1.1}
          />

          {/* Core Disc (morphs smoothly between Sun core and Moon crescent via mask) */}
          <motion.circle
            cx={12}
            cy={12}
            r={8}
            initial={false}
            animate={{ scale: isDark ? 1 : 0.58 }}
            transition={morphTransition}
            style={{ transformOrigin: '12px 12px' }}
            fill="currentColor"
            mask={`url(#${maskId})`}
          />

          {/* Radial Sun Rays */}
          <motion.g
            initial={false}
            animate={{
              opacity: isDark ? 0 : 1,
              scale: isDark ? 0.35 : 1,
              rotate: isDark ? -45 : 0,
            }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
            }
            style={{ transformOrigin: '12px 12px' }}
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
          >
            {SUN_RAYS.map((ray, idx) => (
              <line key={idx} x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} />
            ))}
          </motion.g>
        </motion.svg>

        <span className="relative overflow-hidden text-xs font-bold tracking-tight whitespace-nowrap">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isDark ? 'dark' : 'light'}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.14 }}
              className="inline-block"
            >
              {showFullLabel ? ariaLabel : activeChip}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>

      {/* High-Visibility Animated Switch Track Indicator */}
      <span
        aria-hidden="true"
        className={`relative items-center w-8 h-4 rounded-full p-0.5 transition-colors duration-200 ${
          showFullLabel ? 'inline-flex' : 'hidden sm:inline-flex'
        } ${isDark ? 'bg-[#121417]/25 border border-[#121417]/35' : 'bg-white/20 border border-[#F2B766]/50'}`}
      >
        <motion.span
          initial={false}
          animate={{
            x: isDark ? (isRtl ? -14 : 14) : 0,
          }}
          transition={morphTransition}
          className={`w-3 h-3 rounded-full shadow-xs ${
            isDark ? 'bg-[#121417]' : 'bg-[#F2B766]'
          }`}
        />
      </span>
    </button>
  );
}
