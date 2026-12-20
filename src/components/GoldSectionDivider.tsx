import { motion, useReducedMotion } from 'motion/react';

interface GoldSectionDividerProps {
  revealed?: boolean;
  delay?: number;
  className?: string;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function GoldSectionDivider({
  revealed = true,
  delay = 0,
  className = '',
}: GoldSectionDividerProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-hidden="true"
      className={`relative py-1.5 bg-[#F7F7F4] dark:bg-[#0B0D10] overflow-hidden print:hidden ${className}`}
    >
      {/* Subtle Ambient Gold Focus Aura Behind Divider */}
      <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-64 sm:w-[420px] h-10 rounded-full bg-[#D69E56]/12 dark:bg-[#F2B766]/16 blur-2xl opacity-65 group-hover/section:opacity-100 group-focus-within/section:opacity-100 transition-opacity duration-500" />

      <motion.div
        initial={prefersReducedMotion ? { scaleX: 1, opacity: 1 } : { scaleX: 0.25, opacity: 0 }}
        animate={
          prefersReducedMotion || revealed
            ? { scaleX: 1, opacity: 1 }
            : { scaleX: 0.25, opacity: 0 }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.72, delay, ease: EASE_OUT_EXPO }
        }
        className="relative max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 flex items-center gap-3 origin-center"
      >
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#9A5B13]/40 dark:via-[#D69E56]/45 to-[#9A5B13]/85 dark:to-[#F2B766]/85" />

        <div className="flex items-center gap-2 shrink-0">
          <span className="w-6 sm:w-10 h-[1.5px] bg-gradient-to-r from-[#9A5B13]/35 to-[#9A5B13] dark:from-[#D69E56]/40 dark:to-[#F2B766]" />
          <span className="w-2.5 h-2.5 rotate-45 border border-[#9A5B13] dark:border-[#F2B766] bg-[#FAF7F0] dark:bg-[#16191D] shadow-[0_0_12px_rgba(214,158,86,0.38)]" />
          <span className="w-6 sm:w-10 h-[1.5px] bg-gradient-to-l from-[#9A5B13]/35 to-[#9A5B13] dark:from-[#D69E56]/40 dark:to-[#F2B766]" />
        </div>

        <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#9A5B13]/40 dark:via-[#D69E56]/45 to-[#9A5B13]/85 dark:to-[#F2B766]/85" />
      </motion.div>
    </div>
  );
}
