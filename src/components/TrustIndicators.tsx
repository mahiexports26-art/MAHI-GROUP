import { Award, Building2, Car, Clock, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { TRUST_INDICATORS, TrustIconKey, TrustIndicator } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

interface TrustIndicatorsProps {
  onSelectIndicator: (indicator: TrustIndicator) => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

function IndicatorIcon({ iconKey }: { iconKey: TrustIconKey }) {
  const iconClass = 'w-4 h-4 text-[#9A5B13] shrink-0 transition-transform duration-150 group-hover:scale-105';
  switch (iconKey) {
    case 'shield':
      return <ShieldCheck className={iconClass} strokeWidth={1.75} aria-hidden="true" />;
    case 'award':
      return <Award className={iconClass} strokeWidth={1.75} aria-hidden="true" />;
    case 'building':
      return <Building2 className={iconClass} strokeWidth={1.75} aria-hidden="true" />;
    case 'car':
      return <Car className={iconClass} strokeWidth={1.75} aria-hidden="true" />;
    case 'clock':
      return <Clock className={iconClass} strokeWidth={1.75} aria-hidden="true" />;
  }
}

export function TrustIndicators({ onSelectIndicator }: TrustIndicatorsProps) {
  const prefersReducedMotion = useReducedMotion();
  const { t } = useLanguage();

  return (
    <section
      aria-label="Operational credentials and compliance standards"
      className="bg-[#F2F1EC] dark:bg-[#121417] border-t border-[#E3E2DC] dark:border-[#2A2E35]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:gap-px lg:gap-0 lg:divide-x divide-[#DFDDD5] dark:divide-[#2A2E35]">
          {TRUST_INDICATORS.map((item, idx) => {
            const localized = t.trust.items[item.id] ?? { label: item.label, detail: item.detail };
            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => onSelectIndicator(item)}
                initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.45, delay: idx * 0.05, ease: EASE_OUT_EXPO }
                }
                className="group text-left py-4 sm:py-5 lg:px-5 first:lg:pl-0 last:lg:pr-0 min-h-[44px] flex items-start gap-3 hover:bg-[#EAE8E1]/60 dark:hover:bg-[#1A1E24] lg:hover:bg-transparent transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13]"
              >
                <div className="mt-0.5 p-2 rounded-md bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] group-hover:border-[#9A5B13]/50 dark:group-hover:border-[#D69E56]/70 transition-colors duration-150 shrink-0">
                  <IndicatorIcon iconKey={item.iconKey} />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-[13px] font-semibold text-[#121417] dark:text-[#F7F7F4] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors duration-150 whitespace-nowrap truncate">
                    {localized.label}
                  </div>
                  <p className="text-xs text-[#525866] dark:text-[#C4CBD6] leading-snug mt-0.5">{localized.detail}</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
