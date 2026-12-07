import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { estimateMinutesFromText, estimateSectionReadMinutes } from '../utils/readingTime';

interface ReadingTimeBadgeProps {
  sectionId: string;
  seedText?: string;
  variant?: 'default' | 'onDark';
  className?: string;
}

export function ReadingTimeBadge({
  sectionId,
  seedText = '',
  variant = 'default',
  className = '',
}: ReadingTimeBadgeProps) {
  const { language, t } = useLanguage();
  const [minutes, setMinutes] = useState<number>(() =>
    seedText ? estimateMinutesFromText(seedText) : 1,
  );

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      const sectionEl = document.getElementById(sectionId);
      if (sectionEl) {
        setMinutes(estimateSectionReadMinutes(sectionEl));
      } else if (seedText) {
        setMinutes(estimateMinutesFromText(seedText));
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [sectionId, language, seedText]);

  const label = `${minutes} ${t.readingProgress.minReadSuffix}`;

  const variantClasses =
    variant === 'onDark'
      ? 'bg-[#1A1D21] border-[#2E3440] text-[#DCE0E8]'
      : 'bg-[#FAF9F5] dark:bg-[#16191D] border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#CBD1DB]';

  const iconClasses =
    variant === 'onDark'
      ? 'text-[#F2B766]'
      : 'text-[#9A5B13] dark:text-[#F2B766]';

  return (
    <span
      aria-label={`${t.readingProgress.readingTimeAriaPrefix} ${label}`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-mono font-medium tabular-nums whitespace-nowrap shrink-0 ${variantClasses} ${className}`}
    >
      <Clock className={`w-3 h-3 shrink-0 ${iconClasses}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
