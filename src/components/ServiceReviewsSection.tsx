import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Star } from 'lucide-react';
import { DivisionId, SERVICE_REVIEWS } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

type ReviewFilter = 'all' | DivisionId;

const FILTER_TABS: { id: ReviewFilter; label: string }[] = [
  { id: 'all', label: `All Services (${SERVICE_REVIEWS.length})` },
  { id: 'exports', label: 'Exports & Imports' },
  { id: 'premium-cars', label: 'Premium Cars' },
  { id: 'manpower', label: 'Manpower' },
  { id: 'real-estate', label: 'Real Estate' },
];

function FiveStarRow() {
  return (
    <div className="inline-flex items-center gap-1" aria-label="Rated 5 out of 5 stars">
      {[0, 1, 2, 3, 4].map((index) => (
        <Star
          key={index}
          className="w-3.5 h-3.5 fill-[#9A5B13] text-[#9A5B13]"
          aria-hidden="true"
        />
      ))}
      <span className="ml-1 font-mono text-xs font-semibold text-[#121417] tabular-nums">
        5.0 / 5
      </span>
    </div>
  );
}

export function ServiceReviewsSection() {
  const [activeFilter, setActiveFilter] = useState<ReviewFilter>('all');
  const [showAll, setShowAll] = useState(false);
  const { t } = useLanguage();

  const getTabLabel = (id: ReviewFilter): string => {
    if (id === 'all') return `${t.reviews.allServices} (${SERVICE_REVIEWS.length})`;
    return t.catalog.filters[id];
  };

  const filteredReviews = useMemo(() => {
    if (activeFilter === 'all') return SERVICE_REVIEWS;
    return SERVICE_REVIEWS.filter((review) => review.division === activeFilter);
  }, [activeFilter]);

  const visibleReviews =
    activeFilter === 'all' && !showAll ? filteredReviews.slice(0, 6) : filteredReviews;

  return (
    <section
      id="reviews"
      className="py-7 sm:py-9 lg:py-12 bg-white border-b border-[#E3E2DC]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#9A5B13] tracking-wide mb-2">
              {t.reviews.kicker}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] text-balance mb-3">
              {t.reviews.headline}
            </h2>
            <p className="text-sm sm:text-base text-[#4B515C] leading-relaxed">
              {t.reviews.subtext}
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div className="inline-flex items-center gap-2 text-xs text-[#121417]">
              <FiveStarRow />
              <span aria-hidden="true">·</span>
              <span className="font-mono font-medium text-[#525866] tabular-nums">
                {SERVICE_REVIEWS.length} {t.reviews.verifiedBadge}
              </span>
            </div>
            <div
              role="tablist"
              aria-label="Filter client reviews by service division"
              className="flex sm:inline-flex items-center gap-1 p-1 bg-[#EBEAE4] rounded-lg overflow-x-auto w-full sm:w-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`px-3 py-2 min-h-[40px] sm:min-h-[36px] text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isActive
                        ? 'bg-white text-[#121417] shadow-xs'
                        : 'text-[#525866] hover:text-[#121417]'
                    }`}
                  >
                    {getTabLabel(tab.id)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Count Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#525866] pb-4 mb-6 border-b border-[#E3E2DC]">
          <span className="tabular-nums">
            {t.reviews.showingPrefix} {visibleReviews.length} {t.reviews.ofWord}{' '}
            {filteredReviews.length} {t.reviews.fiveStarWord}
            {activeFilter === 'all' ? ` (${SERVICE_REVIEWS.length})` : ''}
          </span>
          {activeFilter === 'all' && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {showAll
                  ? t.reviews.showFeatured
                  : `${t.reviews.viewAll} ${SERVICE_REVIEWS.length} ${t.reviews.fiveStarWord}`}
              </span>
              {showAll ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
          {visibleReviews.map((review) => (
            <article
              key={review.id}
              className="bg-[#FCFBF8] border border-[#E3E2DC] rounded-lg p-4 sm:p-6 flex flex-col justify-between transition-colors duration-150 hover:border-[#B9B7AE]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EBEAE4]">
                  <FiveStarRow />
                  <span className="font-mono text-xs text-[#525866] tabular-nums">
                    #{review.reviewNumber}
                  </span>
                </div>

                <div className="pt-3.5 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866]">
                    <span className="font-medium text-[#9A5B13]">{review.divisionLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{review.serviceTitle}</span>
                  </div>

                  <p className="text-sm text-[#121417] leading-relaxed">“{review.comment}”</p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#EBEAE4] text-xs space-y-0.5">
                <div className="font-display font-semibold text-[#121417]">
                  {review.reviewerName}
                </div>
                <div className="text-[#4B515C]">
                  {review.reviewerRole}, {review.organization}
                </div>
                <div className="text-[#525866] font-mono text-[11px]">
                  {review.location} · {review.dateLabel}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Bottom Expand / Collapse Button when viewing All */}
        {activeFilter === 'all' && (
          <div className="mt-8 pt-6 border-t border-[#E3E2DC] flex justify-center print:hidden">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] text-xs font-semibold text-[#121417] bg-white border border-[#D9D8D0] hover:border-[#121417] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <span>
                {showAll
                  ? t.reviews.collapse
                  : `${t.reviews.showAll} ${SERVICE_REVIEWS.length} ${t.reviews.fiveStarWord}`}
              </span>
              {showAll ? (
                <ChevronUp className="w-4 h-4 text-[#9A5B13]" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#9A5B13]" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
