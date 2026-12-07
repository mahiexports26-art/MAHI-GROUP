import { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowUpRight, Check, Copy, Download, Globe, QrCode } from 'lucide-react';
import { WEBSITE_DOMAIN, WEBSITE_URL } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

function resolveWebsiteQrUrl(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { origin, hostname } = window.location;
    if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return origin;
    }
  }
  return WEBSITE_URL;
}

export function WebsiteQrCard() {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const websiteUrl = useMemo(() => resolveWebsiteQrUrl(), []);

  const qrMatrix = useMemo(() => {
    const generated = QRCode.create(websiteUrl, { errorCorrectionLevel: 'M' });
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
  }, [websiteUrl]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(websiteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard API may be unavailable in restricted sandboxes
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
    link.download = 'Mahi-Group-Website-QR.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pt-4 border-t border-[#EBEAE4] dark:border-[#2A2E35]">
      <div className="bg-[#F7F7F4] dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766]">
            <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.consultation.websiteQr.kicker}</span>
          </div>
          <span className="text-[11px] text-[#525866] dark:text-[#CBD1DB]">
            {t.consultation.websiteQr.scanHint}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* High-contrast scannable SVG QR matrix (always black modules on crisp white quiet zone) */}
          <div
            className="dark-keep-bg shrink-0 p-2.5 bg-white border border-[#D9D8D0] rounded-md shadow-xs"
            role="img"
            aria-label={t.consultation.websiteQr.qrAria}
          >
            <svg
              width={108}
              height={108}
              viewBox={`0 0 ${qrMatrix.size} ${qrMatrix.size}`}
              shapeRendering="crispEdges"
              className="block w-[108px] h-[108px]"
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

          <div className="min-w-0 flex-1 space-y-2 text-xs">
            <div>
              <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                {t.consultation.websiteQr.title}
              </div>
              <p className="text-[11px] text-[#525866] dark:text-[#CBD1DB] leading-relaxed mt-0.5">
                {t.consultation.websiteQr.subtitle}
              </p>
            </div>

            <div>
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="official-website-blink inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold underline underline-offset-2 text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-[#FFD166] transition-colors max-w-full"
              >
                <Globe className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                <span className="truncate">{websiteUrl === WEBSITE_URL ? WEBSITE_DOMAIN : websiteUrl}</span>
                <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            </div>

            <div className="pt-0.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1E2228] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {copied ? t.consultation.websiteQr.copiedLink : t.consultation.websiteQr.copyLink}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadSvg}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1E2228] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <Download className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                <span>{t.consultation.websiteQr.downloadQr}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
