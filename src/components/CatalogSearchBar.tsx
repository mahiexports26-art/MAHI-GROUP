import { ReactNode, useRef } from 'react';
import { MapPin, Search, Tag, Type, X } from 'lucide-react';
import { Language } from '../i18n/LanguageContext';

export type CatalogSearchScope = 'all' | 'title' | 'category' | 'location';

interface ScopeCopy {
  placeholderByScope: Record<CatalogSearchScope, string>;
  scopes: Record<CatalogSearchScope, string>;
  scopeAriaLabel: string;
  tryLabel: string;
  clearLabel: string;
  matchSingle: string;
  matchPlural: string;
  noMatch: string;
  inAllDivisions: string;
}

const COPY: Record<Language, ScopeCopy> = {
  en: {
    placeholderByScope: {
      all: 'Search catalog by title, category, location, or ref code…',
      title: 'Filter by listing title or model name (e.g., Maybach, Villa, MEP)…',
      category: 'Filter by category (e.g., Manpower, Real Estate, Premium Cars, Exports)…',
      location: 'Filter by location or corridor (e.g., Bangalore, Dubai, Mumbai, NH-44)…',
    },
    scopes: {
      all: 'All',
      title: 'Title',
      category: 'Category',
      location: 'Location',
    },
    scopeAriaLabel: 'Search field scope',
    tryLabel: 'Popular:',
    clearLabel: 'Clear search query',
    matchSingle: 'match',
    matchPlural: 'matches',
    noMatch: '0 matches',
    inAllDivisions: 'in all divisions',
  },
  hi: {
    placeholderByScope: {
      all: 'शीर्षक, श्रेणी, स्थान या संदर्भ कोड से तुरंत खोजें…',
      title: 'शीर्षक या मॉडल से फ़िल्टर करें (जैसे Maybach, Villa, MEP)…',
      category: 'श्रेणी से फ़िल्टर करें (जैसे मैनपावर, रियल एस्टेट, प्रीमियम कार्स, निर्यात)…',
      location: 'स्थान या कॉरिडोर से फ़िल्टर करें (जैसे Bangalore, Dubai, Mumbai)…',
    },
    scopes: {
      all: 'सभी',
      title: 'शीर्षक',
      category: 'श्रेणी',
      location: 'स्थान',
    },
    scopeAriaLabel: 'खोज फ़ील्ड दायरा',
    tryLabel: 'लोकप्रिय:',
    clearLabel: 'खोज साफ़ करें',
    matchSingle: 'परिणाम',
    matchPlural: 'परिणाम',
    noMatch: '0 परिणाम',
    inAllDivisions: 'सभी विभागों में',
  },
  ar: {
    placeholderByScope: {
      all: 'ابحث فورًا حسب العنوان أو الفئة أو الموقع أو رمز المرجع…',
      title: 'تصفية حسب اسم القائمة أو الطراز (مثل Maybach أو Villa)…',
      category: 'تصفية حسب الفئة (مثل القوى العاملة، العقارات، السيارات، الصادرات)…',
      location: 'تصفية حسب الموقع أو الممر (مثل Dubai، Bangalore، Mumbai)…',
    },
    scopes: {
      all: 'الكل',
      title: 'العنوان',
      category: 'الفئة',
      location: 'الموقع',
    },
    scopeAriaLabel: 'نطاق البحث',
    tryLabel: 'شائع:',
    clearLabel: 'مسح البحث',
    matchSingle: 'نتيجة',
    matchPlural: 'نتائج',
    noMatch: '0 نتائج',
    inAllDivisions: 'في جميع الأقسام',
  },
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely splits text into React nodes highlighting matched query tokens
 * without ever using dangerouslySetInnerHTML.
 */
export function highlightSearchTerms(text: string, query: string): ReactNode {
  const trimmed = query.trim();
  if (!trimmed || !text) return text;
  const tokens = Array.from(
    new Set(
      trimmed
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  );
  if (tokens.length === 0) return text;

  // Match longer tokens first so partial prefixes don't break longer matches
  tokens.sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(regex);
  if (parts.length <= 1) return text;

  const lowerSet = new Set(tokens.map((t) => t.toLowerCase()));
  return parts.map((part, idx) =>
    lowerSet.has(part.toLowerCase()) ? (
      <mark
        key={`${idx}-${part}`}
        className="bg-[#FDE68A]/80 dark:bg-[#D69E56]/35 text-[#121417] dark:text-[#FFFBEB] ring-1 ring-[#D97706]/30 dark:ring-[#F2B766]/40 rounded-[3px] px-0.5 font-semibold"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

interface QuickSuggestion {
  label: string;
  query: string;
  scope?: CatalogSearchScope;
}

interface CatalogSearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  scope: CatalogSearchScope;
  onScopeChange: (scope: CatalogSearchScope) => void;
  matchCount: number;
  allDivisionMatchCount: number;
  isDivisionFiltered: boolean;
  onSearchAllDivisions: () => void;
  suggestions: QuickSuggestion[];
  language: Language;
}

export function CatalogSearchBar({
  query,
  onQueryChange,
  scope,
  onScopeChange,
  matchCount,
  allDivisionMatchCount,
  isDivisionFiltered,
  onSearchAllDivisions,
  suggestions,
  language,
}: CatalogSearchBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const copy = COPY[language] ?? COPY.en;
  const hasQuery = query.trim().length > 0;

  const handleClear = () => {
    onQueryChange('');
    inputRef.current?.focus();
  };

  const scopeButtons: Array<{
    id: CatalogSearchScope;
    label: string;
    Icon?: typeof Type;
  }> = [
    { id: 'all', label: copy.scopes.all },
    { id: 'title', label: copy.scopes.title, Icon: Type },
    { id: 'category', label: copy.scopes.category, Icon: Tag },
    { id: 'location', label: copy.scopes.location, Icon: MapPin },
  ];

  const matchBadgeText =
    matchCount === 0
      ? copy.noMatch
      : `${matchCount} ${matchCount === 1 ? copy.matchSingle : copy.matchPlural}`;

  return (
    <div className="mb-5 space-y-2 print:hidden">
      <div className="flex flex-col md:flex-row md:items-stretch rounded-lg bg-white dark:bg-[#14181D] border border-[#D9D8D0] dark:border-[#323842] shadow-[0_1px_2px_rgba(18,20,23,0.03)] focus-within:border-[#9A5B13] dark:focus-within:border-[#D69E56] focus-within:ring-1 focus-within:ring-[#9A5B13] dark:focus-within:ring-[#D69E56] transition-colors overflow-hidden">
        {/* Main Real-Time Input */}
        <div className="relative flex-1 min-w-0 flex items-center">
          <Search
            className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none shrink-0"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="portfolio-catalog-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                onQueryChange('');
              }
            }}
            placeholder={copy.placeholderByScope[scope]}
            aria-label={copy.placeholderByScope[scope]}
            autoComplete="off"
            spellCheck={false}
            className="w-full ps-10 pe-28 sm:pe-32 py-2.5 min-h-[44px] text-sm bg-transparent text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7A808C] dark:placeholder:text-[#9CA3AF] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />

          {/* Live match indicator + clear button */}
          <div className="absolute end-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {hasQuery && (
              <span
                role="status"
                aria-live="polite"
                className={`font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap px-1.5 py-0.5 rounded ${
                  matchCount === 0
                    ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                    : 'text-[#1E6B43] dark:text-[#5BD68D]'
                }`}
              >
                {matchBadgeText}
              </span>
            )}
            {query && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={copy.clearLabel}
                title={copy.clearLabel}
                className="w-7 h-7 inline-flex items-center justify-center rounded text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Field Scope Selector: All | Title | Category | Location */}
        <div
          role="group"
          aria-label={copy.scopeAriaLabel}
          className="flex items-center gap-0.5 px-2 py-1.5 md:py-1 border-t md:border-t-0 md:border-s border-[#E6E4DC] dark:border-[#2A2E35] bg-[#FAFAF8] dark:bg-[#101317] overflow-x-auto shrink-0"
        >
          {scopeButtons.map(({ id, label, Icon }) => {
            const active = scope === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onScopeChange(id);
                  inputRef.current?.focus();
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[30px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                  active
                    ? 'bg-[#121417] text-white dark:bg-[#D69E56] dark:text-[#121417]'
                    : 'text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-[#F7F7F4] hover:bg-[#EBEAE4]/70 dark:hover:bg-[#1E2228]'
                }`}
              >
                {Icon && (
                  <Icon
                    className={`w-3 h-3 shrink-0 ${
                      active ? 'text-[#D69E56] dark:text-[#121417]' : 'text-[#9A5B13] dark:text-[#F2B766]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtle Quick-Filter Keyword Links + Cross-Division Hint */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-[#525866] dark:text-[#9CA3AF] px-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-[#6B7280] dark:text-[#8E95A2]">
            {copy.tryLabel}
          </span>
          {suggestions.map((item, idx) => {
            const isSelected = query.trim().toLowerCase() === item.query.toLowerCase();
            return (
              <span key={`${item.query}-${idx}`} className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange(isSelected ? '' : item.query);
                    if (!isSelected && item.scope) {
                      onScopeChange(item.scope);
                    }
                    inputRef.current?.focus();
                  }}
                  className={`transition-colors cursor-pointer underline-offset-4 hover:underline ${
                    isSelected
                      ? 'font-semibold text-[#9A5B13] dark:text-[#F2B766] underline'
                      : 'text-[#4B515C] dark:text-[#CBD1DB] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
                  }`}
                >
                  {item.label}
                </button>
                {idx < suggestions.length - 1 && (
                  <span aria-hidden="true" className="text-[#C8C6BE] dark:text-[#3A414D]">
                    ·
                  </span>
                )}
              </span>
            );
          })}
        </div>

        {hasQuery && isDivisionFiltered && allDivisionMatchCount > matchCount && (
          <button
            type="button"
            onClick={onSearchAllDivisions}
            className="font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            {allDivisionMatchCount} {copy.inAllDivisions} →
          </button>
        )}
      </div>
    </div>
  );
}
