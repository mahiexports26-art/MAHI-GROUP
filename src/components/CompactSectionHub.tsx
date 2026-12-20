import { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface CompactHubTab<T extends string> {
  id: T;
  label: string;
  anchorIds: string[];
  Icon: LucideIcon;
  badgeText?: string;
}

interface CompactSectionHubProps<T extends string> {
  kicker: string;
  title: string;
  tabs: CompactHubTab<T>[];
  activeTab: T;
  onSelectTab: (tabId: T) => void;
  layoutId: string;
  tone?: 'stone' | 'white' | 'obsidian';
  children: ReactNode;
}

export function CompactSectionHub<T extends string>({
  kicker,
  title,
  tabs,
  activeTab,
  onSelectTab,
  layoutId,
  tone = 'stone',
  children,
}: CompactSectionHubProps<T>) {
  const prefersReducedMotion = useReducedMotion();

  const inactiveAnchors = tabs
    .filter((tab) => tab.id !== activeTab)
    .flatMap((tab) => tab.anchorIds);

  const isObsidian = tone === 'obsidian';

  return (
    <div
      data-section-hub="true"
      className={`border-b ${
        isObsidian
          ? 'bg-[#121417] border-[#2A2E35] text-[#F7F7F4]'
          : tone === 'white'
            ? 'bg-white dark:bg-[#111418] border-[#E3E2DC] dark:border-[#2A2E35]'
            : 'bg-[#F2F1EC] dark:bg-[#0D1014] border-[#E3E2DC] dark:border-[#2A2E35]'
      }`}
    >
      {/* Hidden anchor hooks for inactive tabs so hash/DOM queries always resolve */}
      {inactiveAnchors.map((anchorId) => (
        <span
          key={anchorId}
          id={anchorId}
          aria-hidden="true"
          className="block h-0 w-0 overflow-hidden pointer-events-none"
        />
      ))}

      <div
        className={`border-b ${
          isObsidian
            ? 'bg-[#171A1F] border-[#2A2E35]'
            : 'bg-[#FAF9F5] dark:bg-[#14171C] border-[#E3E2DC] dark:border-[#2A2E35]'
        }`}
      >
        <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 py-4 lg:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 lg:gap-6">
          <div className="min-w-0">
            <div
              className={`text-[11px] font-mono uppercase tracking-[0.14em] ${
                isObsidian ? 'text-[#F2B766]' : 'text-[#9A5B13] dark:text-[#F2B766]'
              }`}
            >
              {kicker}
            </div>
            <h2
              className={`font-display text-base sm:text-xl font-bold tracking-tight leading-snug text-balance sm:truncate ${
                isObsidian ? 'text-white' : 'text-[#121417] dark:text-[#F7F7F4]'
              }`}
            >
              {title}
            </h2>
          </div>

          {tabs.find((tab) => tab.id === activeTab) && (
            <div className="hidden print:inline-block font-mono text-xs font-semibold text-[#9A5B13]">
              {tabs.find((tab) => tab.id === activeTab)?.label}
            </div>
          )}

          <div
            role="tablist"
            aria-label={title}
            className={`print:hidden flex sm:inline-flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 rounded-lg border overflow-x-auto w-full sm:w-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              isObsidian
                ? 'bg-[#0E1014] border-[#2A2E35]'
                : 'bg-[#EBEAE4] dark:bg-[#1A1E24] border-[#D9D8D0]/70 dark:border-[#2E343D]'
            }`}
          >
            {tabs.map((tab) => {
              const isSelected = tab.id === activeTab;
              const Icon = tab.Icon;

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] sm:min-h-[36px] text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    isSelected
                      ? isObsidian
                        ? 'text-[#121417]'
                        : 'text-[#121417] dark:text-[#F7F7F4]'
                      : isObsidian
                        ? 'text-[#C4CBD6] hover:text-white'
                        : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId={layoutId}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className={`absolute inset-0 rounded-md shadow-xs border-b-2 ${
                        isObsidian
                          ? 'bg-[#D69E56] border-[#F2B766]'
                          : 'bg-white dark:bg-[#242932] border-[#9A5B13] dark:border-[#D69E56]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                      isSelected
                        ? isObsidian
                          ? 'text-[#121417]'
                          : 'text-[#9A5B13] dark:text-[#F2B766]'
                        : isObsidian
                          ? 'text-[#F2B766]'
                          : 'text-[#9A5B13] dark:text-[#F2B766]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="relative z-10">{tab.label}</span>
                  {tab.badgeText && (
                    <span
                      className={`relative z-10 font-mono text-[10px] tabular-nums opacity-80 ${
                        isSelected && isObsidian ? 'text-[#121417]' : ''
                      }`}
                    >
                      {tab.badgeText}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
          }
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
