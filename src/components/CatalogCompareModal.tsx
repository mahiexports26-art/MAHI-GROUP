import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, Scale, Trash2, X, Zap } from 'lucide-react';
import { CatalogItem } from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { formatEstimateRange } from '../utils/currency';
import { CurrencyToggle } from './CurrencyToggle';
import { ResilientImage } from './ResilientImage';

interface CatalogCompareModalProps {
  items: CatalogItem[];
  maxItems?: number;
  isOpen: boolean;
  onClose: () => void;
  onRemoveItem: (itemId: string) => void;
  onClearAll: () => void;
  onInspectItem: (item: CatalogItem) => void;
  onInquireItem: (item: CatalogItem) => void;
}

export function CatalogCompareModal({
  items,
  maxItems = 4,
  isOpen,
  onClose,
  onRemoveItem,
  onClearAll,
  onInspectItem,
  onInquireItem,
}: CatalogCompareModalProps) {
  const { t, language } = useLanguage();
  const { currency } = useCurrency();
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const allSpecLabels = useMemo(() => {
    const labels: string[] = [];
    for (const item of items) {
      for (const spec of item.specs) {
        if (!labels.includes(spec.label)) {
          labels.push(spec.label);
        }
      }
    }
    return labels;
  }, [items]);

  const visibleSpecLabels = useMemo(() => {
    if (!onlyDifferences || items.length < 2) return allSpecLabels;
    return allSpecLabels.filter((label) => {
      const vals = items.map(
        (item) => item.specs.find((s) => s.label === label)?.value ?? '—'
      );
      return new Set(vals).size > 1;
    });
  }, [allSpecLabels, items, onlyDifferences]);

  if (!isOpen || items.length === 0) {
    return null;
  }

  const compareCopy = t.catalog.compare;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      dir={dir}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-[2px] print:hidden"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl max-w-6xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F5] dark:bg-[#121519]">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] mb-0.5">
              <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {compareCopy.trayTitle} ({items.length}/{maxItems})
              </span>
            </div>
            <h3
              id="compare-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight"
            >
              {compareCopy.modalTitle}
            </h3>
            <p className="text-xs text-[#525866] dark:text-[#CBD1DB] mt-0.5">
              {compareCopy.modalSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <CurrencyToggle layoutId="compare-modal-currency" compact />

            {items.length >= 2 && (
              <button
                type="button"
                role="switch"
                aria-checked={onlyDifferences}
                onClick={() => setOnlyDifferences((prev) => !prev)}
                className={`px-3 py-2 min-h-[38px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  onlyDifferences
                    ? 'bg-[#FAF7F0] dark:bg-[#242932] text-[#9A5B13] dark:text-[#F2B766] border-[#9A5B13] dark:border-[#D69E56]'
                    : 'bg-white dark:bg-[#1E2228] text-[#525866] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13]'
                }`}
              >
                {compareCopy.highlightDiffs}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClearAll();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{compareCopy.clearAll}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.catalog.close}
              className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Side-by-Side Comparison Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full min-w-[680px] border-collapse text-start text-xs">
            <thead className="sticky top-0 z-10 bg-white dark:bg-[#16191D] border-b border-[#E3E2DC] dark:border-[#2A2E35] shadow-xs">
              <tr>
                <th className="w-44 sm:w-52 p-4 text-start align-top font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]">
                  {compareCopy.rowAsset}
                </th>
                {items.map((item) => (
                  <th
                    key={item.id}
                    className="p-4 text-start align-top min-w-[210px] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="text-[11px] font-mono text-[#9A5B13] dark:text-[#F2B766] font-semibold tabular-nums">
                        {item.referenceCode} · {item.divisionLabel}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`${compareCopy.removeAria} — ${item.title}`}
                        className="w-6 h-6 inline-flex items-center justify-center rounded text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="w-full aspect-[16/10] rounded-md overflow-hidden bg-[#EBEAE4] dark:bg-[#1E2228] mb-2.5 border border-[#E3E2DC] dark:border-[#2A2E35]">
                      <ResilientImage
                        src={item.image}
                        alt={item.imageAlt}
                        division={item.division}
                        fallbackLabel={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                      {item.title}
                    </div>
                    <div className="text-[11px] font-normal text-[#525866] dark:text-[#B4BCC8] mt-0.5 line-clamp-1">
                      {item.subtitle}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E3E2DC] dark:divide-[#2A2E35]">
              {/* Section: Pricing & Commercial Terms */}
              <tr className="bg-[#F2F1EC] dark:bg-[#101318]">
                <th
                  colSpan={items.length + 1}
                  className="px-4 py-2 text-start text-[11px] font-semibold tracking-wide text-[#9A5B13] dark:text-[#F2B766]"
                >
                  {compareCopy.sectionPricing}
                </th>
              </tr>

              {/* Indicative Valuation / Price Row */}
              <tr className="bg-[#FAF7F0]/60 dark:bg-[#1A1813]">
                <th className="p-3.5 px-4 text-start font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]">
                  {compareCopy.rowEstimate}
                </th>
                {items.map((item) => (
                  <td
                    key={`${item.id}-est`}
                    className="p-3.5 px-4 border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35] align-top"
                  >
                    {item.estimateRangeInr ? (
                      <div>
                        <div
                          dir="ltr"
                          className="font-mono text-sm font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums"
                        >
                          {formatEstimateRange(item.estimateRangeInr, currency)}
                        </div>
                        <div className="text-[11px] text-[#525866] dark:text-[#B4BCC8] mt-0.5">
                          {t.currency.units[item.estimateRangeInr.unitKey]}
                        </div>
                      </div>
                    ) : (
                      <span className="text-[#6B7280]">—</span>
                    )}
                  </td>
                ))}
              </tr>

              {/* Rental / Lease Row (when any item has rentalEstimateInr) */}
              {items.some((item) => Boolean(item.rentalEstimateInr)) && (
                <tr>
                  <th className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]">
                    {compareCopy.rowRental}
                  </th>
                  {items.map((item) => (
                    <td
                      key={`${item.id}-rent`}
                      className="p-3.5 px-4 border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35] align-top"
                    >
                      {item.rentalEstimateInr ? (
                        <div>
                          <div
                            dir="ltr"
                            className="font-mono font-semibold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
                          >
                            {formatEstimateRange(item.rentalEstimateInr, currency)}
                          </div>
                          <div className="text-[11px] text-[#525866] dark:text-[#B4BCC8] mt-0.5">
                            {t.currency.units[item.rentalEstimateInr.unitKey]}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#6B7280]">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              )}

              {/* Commercial Basis */}
              <tr>
                <th className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]">
                  {compareCopy.rowBasis}
                </th>
                {items.map((item) => (
                  <td
                    key={`${item.id}-basis`}
                    className="p-3.5 px-4 font-medium text-[#121417] dark:text-[#F7F7F4] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35] tabular-nums"
                  >
                    {item.priceOrRate}
                  </td>
                ))}
              </tr>

              {/* Scope / Location */}
              <tr>
                <th className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]">
                  {compareCopy.rowLocation}
                </th>
                {items.map((item) => (
                  <td
                    key={`${item.id}-loc`}
                    className="p-3.5 px-4 text-[#121417] dark:text-[#E2E5EA] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                  >
                    {item.locationOrScope}
                  </td>
                ))}
              </tr>

              {/* Availability */}
              <tr>
                <th className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]">
                  {compareCopy.rowAvailability}
                </th>
                {items.map((item) => (
                  <td
                    key={`${item.id}-avail`}
                    className="p-3.5 px-4 text-[#1E6B43] dark:text-[#5BD68D] font-medium border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                  >
                    {item.availability}
                  </td>
                ))}
              </tr>

              {/* Section: Verified Specifications */}
              <tr className="bg-[#F2F1EC] dark:bg-[#101318]">
                <th
                  colSpan={items.length + 1}
                  className="px-4 py-2 text-start text-[11px] font-semibold tracking-wide text-[#9A5B13] dark:text-[#F2B766]"
                >
                  {compareCopy.sectionSpecs}
                </th>
              </tr>

              {/* Dynamic Verified Specifications Rows */}
              {visibleSpecLabels.length > 0 ? (
                visibleSpecLabels.map((specLabel) => (
                  <tr key={specLabel}>
                    <th className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]">
                      {specLabel}
                    </th>
                    {items.map((item) => {
                      const matched = item.specs.find((s) => s.label === specLabel);
                      return (
                        <td
                          key={`${item.id}-${specLabel}`}
                          className="p-3.5 px-4 text-[#121417] dark:text-[#F7F7F4] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35] tabular-nums"
                        >
                          {matched ? matched.value : <span className="text-[#8E95A2]">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={items.length + 1}
                    className="px-4 py-4 text-center text-xs text-[#525866] dark:text-[#B4BCC8]"
                  >
                    {compareCopy.noDifferencesNote}
                  </td>
                </tr>
              )}

              {/* Key Features & Highlights */}
              <tr>
                <th className="p-3.5 px-4 text-start font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35] align-top">
                  {compareCopy.rowHighlights}
                </th>
                {items.map((item) => (
                  <td
                    key={`${item.id}-highlights`}
                    className="p-3.5 px-4 border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35] align-top"
                  >
                    <ul className="space-y-1.5">
                      {item.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="flex items-start gap-1.5 text-[11px] text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed"
                        >
                          <Check
                            className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>

              {/* Row Actions */}
              <tr className="bg-[#FAF9F5] dark:bg-[#121519]">
                <th className="p-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] border-e border-[#E3E2DC] dark:border-[#2A2E35]">
                  {compareCopy.rowActions}
                </th>
                {items.map((item) => (
                  <td
                    key={`${item.id}-actions`}
                    className="p-4 border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectItem(item);
                        }}
                        className="px-3 py-2 min-h-[36px] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {t.catalog.inspectSpecs}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInquireItem(item);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-[11px] font-semibold text-white bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{t.catalog.quickQuote}</span>
                        <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
