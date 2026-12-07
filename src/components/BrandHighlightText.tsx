import { Fragment } from 'react';

interface BrandHighlightTextProps {
  text: string;
  className?: string;
}

const BRAND_PATTERN = /(Mahi Group|MAHI GROUP|माही ग्रुप|مجموعة ماهي)/g;
const BRAND_MATCH_EXACT = /^(Mahi Group|MAHI GROUP|माही ग्रुप|مجموعة ماهي)$/;

export function BrandHighlightText({ text, className = '' }: BrandHighlightTextProps) {
  const parts = text.split(BRAND_PATTERN);
  return (
    <>
      {parts.map((part, idx) =>
        BRAND_MATCH_EXACT.test(part) ? (
          <span
            key={`${part}-${idx}`}
            className={`dark-gold-brand transition-colors duration-200 ${className}`.trim()}
          >
            {part}
          </span>
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        ),
      )}
    </>
  );
}
