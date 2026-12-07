import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowUpRight, Check, Copy, Download, QrCode, X, Zap } from 'lucide-react';
import { CatalogItem, WEBSITE_URL } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useCurrency } from '../currency/CurrencyContext';
import { formatEstimateRange } from '../utils/currency';

interface CatalogItemQrModalProps {
  item: CatalogItem | null;
  onClose: () => void;
  onQuickQuote: (item: CatalogItem) => void;
}

export function buildCatalogItemUrl(itemId: string): string {
  if (typeof window !== 'undefined' && window.location) {
    const url = new URL(window.location.href);
    url.searchParams.set('item', itemId);
    url.hash = 'portfolio';
    return url.toString();
  }
  return `${WEBSITE_URL}/?item=${encodeURIComponent(itemId)}#portfolio`;
}

export function CatalogItemQrModal({
  item,
  onClose,
  onQuickQuote,
}: CatalogItemQrModalProps) {
  const { t } = useLanguage();
  const { currency } = useCurrency();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  const itemUrl = useMemo(() => (item ? buildCatalogItemUrl(item.id) : ''), [item]);

  const qrMatrix = useMemo(() => {
    if (!itemUrl) return null;
    const generated = QRCode.create(itemUrl, { errorCorrectionLevel: 'M' });
    const size = generated.modules.size;
    const rects: { x: number; y: number }[] = [];
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (generated.modules.get(x, y)) {
          rects.push({ x, y });
        }
      }
    }
    return { size, rects };
  }, [itemUrl]);

  if (!item || !qrMatrix) return null;

  const isCopied = copiedId === item.id;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(itemUrl);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 2400);
    } catch {
      // Fallback ignored in restricted frames
    }
  };

  const handleDownloadSvg = () => {
    const rectsMarkup = qrMatrix.rects
      .map((cell) => `<rect x="${cell.x}" y="${cell.y}" width="1" height="1" fill="#121417"/>`)
      .join('');
    const svgContent = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${qrMatrix.size + 4} ${qrMatrix.size + 4}" shape-rendering="crispEdges">`,
      `<rect x="-2" y="-2" width="${qrMatrix.size + 4}" height="${qrMatrix.size + 4}" fill="#FFFFFF"/>`,
      rectsMarkup,
      '</svg>',
    ].join('');

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Mahi-Group-${item.referenceCode}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-qr-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 print:hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl max-w-md w-full overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FCFBF8] dark:bg-[#121519]">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766]">
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.catalog.qrModal.kicker}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.catalog.qrModal.closeAria}
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Unboxed Item Header */}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#B4BCC8]">
              <span className="font-semibold text-[#9A5B13] dark:text-[#F2B766]">{item.divisionLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums dark:text-[#E2E5EA]">{item.referenceCode}</span>
            </div>
            <h3
              id="catalog-qr-modal-title"
              className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug"
            >
              {item.title}
            </h3>
            <p className="text-xs text-[#525866] dark:text-[#CBD1DB]">{item.subtitle}</p>
          </div>

          {/* Crisp High-Contrast QR Code Stage (always black modules on white quiet zone) */}
          <div className="flex flex-col items-center text-center gap-3 p-5 rounded-lg bg-[#F7F7F4] dark:bg-[#121519] border border-[#E3E2DC] dark:border-[#2A2E35]">
            <div
              className="dark-keep-bg p-3 bg-white border border-[#D9D8D0] rounded-lg shadow-xs"
              role="img"
              aria-label={`${t.catalog.qrModal.kicker} — ${item.title}`}
            >
              <svg
                width={176}
                height={176}
                viewBox={`0 0 ${qrMatrix.size} ${qrMatrix.size}`}
                shapeRendering="crispEdges"
                className="block w-[176px] h-[176px]"
                aria-hidden="true"
              >
                <rect x={0} y={0} width={qrMatrix.size} height={qrMatrix.size} fill="#FFFFFF" />
                {qrMatrix.rects.map((cell) => (
                  <rect
                    key={`${cell.x}-${cell.y}`}
                    x={cell.x}
                    y={cell.y}
                    width={1}
                    height={1}
                    fill="#121417"
                  />
                ))}
              </svg>
            </div>
            <p className="text-xs text-[#4B515C] dark:text-[#DCE0E8] max-w-xs leading-relaxed">
              {t.catalog.qrModal.scanHint}
            </p>
          </div>

          {/* Key Price & Scope Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-[#EBEAE4] dark:border-[#2A2E35]">
            <span className="text-[#525866] dark:text-[#CBD1DB]">{item.locationOrScope}</span>
            <span dir="ltr" className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
              {item.estimateRangeInr
                ? formatEstimateRange(item.estimateRangeInr, currency)
                : item.priceOrRate}
            </span>
          </div>

          {/* Utility + Primary Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isCopied ? (
                  <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                )}
                <span>
                  {isCopied ? t.catalog.qrModal.linkCopied : t.catalog.qrModal.copyLink}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadSvg}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>{t.catalog.qrModal.downloadSvg}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickQuote(item);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#D69E56] dark:text-[#121417]" aria-hidden="true" />
              <span>{t.catalog.qrModal.quickQuoteCta}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
