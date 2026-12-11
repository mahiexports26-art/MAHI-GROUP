import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface PriceDropAlertButtonBadgeProps {
  count: number;
}

export function PriceDropAlertButtonBadge({ count }: PriceDropAlertButtonBadgeProps) {
  const shouldReduceMotion = useReducedMotion();
  const isVisible = count > 0;
  const displayCount = count > 9 ? '9+' : String(count);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.span
          key="price-drop-badge-root"
          aria-hidden="true"
          initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.35, opacity: 0, y: 3 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { scale: 0.35, opacity: 0, y: 3 }}
          transition={
            shouldReduceMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 460, damping: 20, mass: 0.65 }
          }
          className="pointer-events-none absolute -top-2 -end-2 inline-flex items-center justify-center"
        >
          {/* Soft glowing crimson aura */}
          <motion.span
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    scale: [1, 1.75, 1],
                    opacity: [0.7, 0.22, 0.7],
                  }
            }
            transition={
              shouldReduceMotion
                ? undefined
                : {
                    duration: 2.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            className="absolute inset-0 rounded-full bg-[#DC2626]/70 dark:bg-[#F87171]/75 blur-[4.5px]"
          />

          {/* Smooth expanding pulse ring */}
          {!shouldReduceMotion && (
            <motion.span
              animate={{
                scale: [0.92, 1.95],
                opacity: [0.75, 0],
              }}
              transition={{
                duration: 1.9,
                repeat: Infinity,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute inset-0 rounded-full border border-[#DC2626]/85 dark:border-[#FCA5A5]/90"
            />
          )}

          {/* Spring-animated badge core */}
          <motion.span
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    scale: [1, 1.09, 1],
                  }
            }
            transition={
              shouldReduceMotion
                ? undefined
                : {
                    duration: 2.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            className="relative inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-br from-[#EF4444] via-[#DC2626] to-[#B91C1C] text-white text-[9px] font-mono font-bold leading-none tabular-nums shadow-[0_0_12px_rgba(220,38,38,0.68)] dark:shadow-[0_0_14px_rgba(248,113,113,0.75)] ring-2 ring-white dark:ring-[#16191D]"
          >
            <motion.span
              key={displayCount}
              initial={shouldReduceMotion ? false : { scale: 0.65, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 520, damping: 18 }
              }
            >
              {displayCount}
            </motion.span>
          </motion.span>
        </motion.span>
      )}
    </AnimatePresence>
  );
}
