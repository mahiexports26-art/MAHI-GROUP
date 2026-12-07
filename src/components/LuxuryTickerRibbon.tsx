import { useLanguage } from '../i18n/LanguageContext';
import { BrandHighlightText } from './BrandHighlightText';

export function LuxuryTickerRibbon() {
  const { t } = useLanguage();

  const items = [
    `${t.nav.brand.toUpperCase()} · MAHI ENTERPRISES`,
    'ISO 9001:2015 QUALITY CERTIFIED',
    t.divisions.items.manpower.name.toUpperCase(),
    t.divisions.items['real-estate'].name.toUpperCase(),
    t.divisions.items['premium-cars'].name.toUpperCase(),
    t.divisions.items.exports.name.toUpperCase(),
    'INDIA · DUBAI (UAE) · LONDON (UK)',
    'NAJMAT GROUP LLC · BANGALORE & DUBAI',
  ];

  const renderSegment = (prefix: string) => (
    <div className="flex items-center gap-8 shrink-0 pe-8">
      {items.map((label, idx) => (
        <span
          key={`${prefix}-${idx}`}
          className="inline-flex items-center gap-8 text-[11px] font-mono uppercase tracking-[0.18em] text-[#F7F7F4] whitespace-nowrap"
        >
          <span>
            <BrandHighlightText text={label} />
          </span>
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rotate-45 bg-[#D69E56] shrink-0"
          />
        </span>
      ))}
    </div>
  );

  return (
    <div
      dir="ltr"
      aria-label="Mahi Group luxury enterprise highlights"
      className="relative z-10 bg-[#0B0D10] dark-keep-bg border-y border-[#9A5B13]/55 py-3 overflow-hidden select-none print:hidden group"
    >
      {/* Edge Luxury Vignettes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 bg-gradient-to-r from-[#0B0D10] to-transparent z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 bg-gradient-to-l from-[#0B0D10] to-transparent z-10"
      />

      <div className="flex w-max animate-luxury-marquee group-hover:[animation-play-state:paused]">
        {renderSegment('a')}
        {renderSegment('b')}
      </div>
    </div>
  );
}
