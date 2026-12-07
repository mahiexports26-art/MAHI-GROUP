import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  ShieldCheck,
  Smartphone,
  Star,
  X,
} from 'lucide-react';
import { WEBSITE_URL } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

export const MAHI_APP_LOGO_SRC =
  '/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg';

const PLAY_STORE_SEARCH_URL =
  'https://play.google.com/store/search?q=Mahi%20Group&c=apps';

interface PlayStoreCopy {
  getItOn: string;
  googlePlay: string;
  appName: string;
  publisher: string;
  badgeAria: string;
  showcaseKicker: string;
  showcaseSubtitle: string;
  previewCta: string;
  openStoreCta: string;
  downloadIconCta: string;
  iconDownloaded: string;
  copyLinkCta: string;
  copiedLink: string;
  closeAria: string;
  scanToOpen: string;
  ratingLabel: string;
  categoryLabel: string;
  sizeLabel: string;
  featuresTitle: string;
  features: string[];
  packageLabel: string;
  iconSpecNote: string;
}

const COPY_BY_LANGUAGE: Record<'en' | 'hi' | 'ar', PlayStoreCopy> = {
  en: {
    getItOn: 'GET IT ON',
    googlePlay: 'Google Play',
    appName: 'Mahi Group',
    publisher: 'Mahi Enterprises · Official Corporate App',
    badgeAria: 'Mahi Group app on Google Play — open app logo and download details',
    showcaseKicker: 'Official Android App · Google Play',
    showcaseSubtitle:
      'Access Mahi Group catalog, live currency pricing, manpower ROI calculator, and direct division desks from your Android device.',
    previewCta: 'Preview App & Icon',
    openStoreCta: 'Open Google Play',
    downloadIconCta: 'Download 512×512 Icon',
    iconDownloaded: 'Icon PNG Downloaded',
    copyLinkCta: 'Copy App Link',
    copiedLink: 'Link Copied',
    closeAria: 'Close Google Play app preview',
    scanToOpen: 'Scan with Android camera to open Mahi Group mobile portal',
    ratingLabel: 'Corporate Rating',
    categoryLabel: 'Business',
    sizeLabel: '4 Divisions',
    featuresTitle: 'Included inside the Mahi Group App',
    features: [
      'Real Estate Advisory, Premium Cars, Manpower & Global Exports catalog',
      'Live multi-currency pricing & side-by-side specification comparison',
      'One-tap WhatsApp, phone, and live chat with Bangalore & Dubai desks',
      'Instant saved wishlist, ISO certificates & brochure PDF downloads',
    ],
    packageLabel: 'App ID',
    iconSpecNote: 'Play Console ready 512×512 px PNG with official Mahi Group emblem',
  },
  hi: {
    getItOn: 'GET IT ON',
    googlePlay: 'Google Play',
    appName: 'Mahi Group',
    publisher: 'माही एंटरप्राइजेज · आधिकारिक कॉर्पोरेट ऐप',
    badgeAria: 'Google Play पर Mahi Group ऐप — ऐप लोगो और डाउनलोड विवरण खोलें',
    showcaseKicker: 'आधिकारिक एंड्रॉइड ऐप · Google Play',
    showcaseSubtitle:
      'अपने एंड्रॉइड फ़ोन से माही ग्रुप कैटलॉग, लाइव मुद्रा मूल्य, मैनपावर ROI कैलकुलेटर और डायरेक्ट डिवीजन डेस्क एक्सेस करें।',
    previewCta: 'ऐप व लोगो देखें',
    openStoreCta: 'Google Play खोलें',
    downloadIconCta: '512×512 आइकन डाउनलोड करें',
    iconDownloaded: 'आइकन PNG डाउनलोड हुआ',
    copyLinkCta: 'ऐप लिंक कॉपी करें',
    copiedLink: 'लिंक कॉपी हुआ',
    closeAria: 'Google Play ऐप प्रीव्यू बंद करें',
    scanToOpen: 'माही ग्रुप मोबाइल पोर्टल खोलने के लिए स्कैन करें',
    ratingLabel: 'कॉर्पोरेट रेटिंग',
    categoryLabel: 'व्यवसाय',
    sizeLabel: '4 डिवीजन',
    featuresTitle: 'Mahi Group ऐप की मुख्य सुविधाएँ',
    features: [
      'रियल एस्टेट, प्रीमियम कार्स, मैनपावर और ग्लोबल एक्सपोर्ट्स कैटलॉग',
      'लाइव मल्टी-करेंसी मूल्य और साथ-साथ विनिर्देश तुलना',
      'बेंगलुरु और दुबई डेस्क के साथ वन-टैप व्हाट्सएप, कॉल और लाइव चैट',
      'सेव्ड विशलिस्ट, ISO प्रमाणपत्र और ब्रोशर PDF डाउनलोड',
    ],
    packageLabel: 'ऐप ID',
    iconSpecNote: 'आधिकारिक Mahi Group लोगो के साथ Play Console 512×512 px PNG',
  },
  ar: {
    getItOn: 'GET IT ON',
    googlePlay: 'Google Play',
    appName: 'Mahi Group',
    publisher: 'ماهي إنتربرايزز · التطبيق المؤسسي الرسمي',
    badgeAria: 'تطبيق Mahi Group على Google Play — عرض شعار التطبيق وتفاصيل التحميل',
    showcaseKicker: 'تطبيق أندرويد الرسمي · Google Play',
    showcaseSubtitle:
      'تصفح كتالوج مجموعة ماهي والأسعار الحية بالعملة المحلية وحاسبة العائد وتواصل مباشرة مع مكاتب الأقسام من هاتفك.',
    previewCta: 'معاينة التطبيق والشعار',
    openStoreCta: 'فتح Google Play',
    downloadIconCta: 'تحميل أيقونة 512×512',
    iconDownloaded: 'تم تحميل الأيقونة PNG',
    copyLinkCta: 'نسخ رابط التطبيق',
    copiedLink: 'تم نسخ الرابط',
    closeAria: 'إغلاق معاينة تطبيق Google Play',
    scanToOpen: 'امسح الرمز بكاميرا أندرويد لفتح بوابة Mahi Group',
    ratingLabel: 'التقييم المؤسسي',
    categoryLabel: 'أعمال',
    sizeLabel: '4 قطاعات',
    featuresTitle: 'مزايا تطبيق Mahi Group',
    features: [
      'كتالوج العقارات والسيارات الفاخرة والقوى العاملة والتصدير العالمي',
      'أسعار حية متعددة العملات ومقارنة المواصفات جنباً إلى جنب',
      'تواصل فوري عبر واتساب والهاتف والمحادثة المباشرة مع بنغالور ودبي',
      'قائمة المفضلة المحفوظة وشهادات ISO وتحميل الكتيب التعريفي PDF',
    ],
    packageLabel: 'معرّف التطبيق',
    iconSpecNote: 'أيقونة 512×512 بكسل بصيغة PNG جاهزة لمتجر Play بشعار Mahi Group الرسمي',
  },
};

export function GooglePlayPrismIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <path
        d="M4.1 2.0L14.1 12.0L4.1 22.0C3.65 21.62 3.4 21.05 3.4 20.32V3.68C3.4 2.95 3.65 2.38 4.1 2.0Z"
        fill="#32BBFF"
      />
      <path
        d="M4.1 2.0C4.55 1.62 5.22 1.56 5.9 1.96L16.65 9.43L14.1 12.0L4.1 2.0Z"
        fill="#32D768"
      />
      <path
        d="M14.1 12.0L16.65 14.57L5.9 22.04C5.22 22.44 4.55 22.38 4.1 22.0L14.1 12.0Z"
        fill="#F44336"
      />
      <path
        d="M16.65 9.43L20.42 11.42C21.26 11.86 21.26 12.14 20.42 12.58L16.65 14.57L14.1 12.0L16.65 9.43Z"
        fill="#FFC107"
      />
    </svg>
  );
}

/**
 * Play Store rounded squircle app icon showcasing the official Mahi Group emblem.
 */
export function MahiPlayStoreAppIcon({
  sizeClass = 'w-11 h-11',
  radiusClass = 'rounded-[22%]',
  showPlayPip = false,
}: {
  sizeClass?: string;
  radiusClass?: string;
  showPlayPip?: boolean;
}) {
  return (
    <span className={`relative inline-flex shrink-0 ${sizeClass}`}>
      <span
        className={`w-full h-full ${radiusClass} overflow-hidden bg-[#050708] border border-[#D69E56]/80 shadow-[0_6px_18px_-6px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-[#32D768]/25 inline-flex items-center justify-center mahi-logo-animated`}
      >
        <img
          src={MAHI_APP_LOGO_SRC}
          alt="Mahi Group app logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-[50%_45%] scale-[1.12] mahi-logo-img-animated"
        />
      </span>
      {showPlayPip && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -end-1 w-5 h-5 rounded-full bg-[#121417] border border-[#D69E56]/80 shadow-md inline-flex items-center justify-center p-0.5"
        >
          <GooglePlayPrismIcon className="w-3 h-3" />
        </span>
      )}
    </span>
  );
}

async function downloadPlayStoreIconPng(): Promise<void> {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Obsidian backdrop required by Google Play 512x512 hi-res app icon spec
  const bg = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size * 0.72);
  bg.addColorStop(0, '#0C1410');
  bg.addColorStop(1, '#050708');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  await new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Crop out tiny bottom white text edge from the source emblem image
      const srcW = img.naturalWidth;
      const srcH = Math.floor(img.naturalHeight * 0.94);
      const pad = 42;
      const drawSize = size - pad * 2;
      ctx.drawImage(img, 0, 0, srcW, srcH, pad, pad - 4, drawSize, drawSize);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = MAHI_APP_LOGO_SRC;
  });

  // Subtle metallic gold frame border
  ctx.strokeStyle = 'rgba(214, 158, 86, 0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = 'Mahi-Group-PlayStore-Icon-512x512.png';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function buildQrSvgData(url: string) {
  const generated = QRCode.create(url, { errorCorrectionLevel: 'M' });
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
}

interface PlayStoreAppBadgeProps {
  variant?: 'compact' | 'footer' | 'showcase';
  className?: string;
}

export function PlayStoreAppBadge({
  variant = 'compact',
  className = '',
}: PlayStoreAppBadgeProps) {
  const { language } = useLanguage();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const copy = COPY_BY_LANGUAGE[language] ?? COPY_BY_LANGUAGE.en;

  const [modalOpen, setModalOpen] = useState(false);
  const [downloadedIcon, setDownloadedIcon] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const mobilePortalUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location) {
      const { origin, hostname } = window.location;
      if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
        return origin.replace(/\/$/, '');
      }
    }
    return WEBSITE_URL.replace(/\/$/, '');
  }, []);

  const qrMatrix = useMemo(
    () => (modalOpen || variant === 'showcase' ? buildQrSvgData(mobilePortalUrl) : null),
    [modalOpen, variant, mobilePortalUrl]
  );

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const handleDownloadIcon = async () => {
    await downloadPlayStoreIconPng();
    setDownloadedIcon(true);
    window.setTimeout(() => setDownloadedIcon(false), 2600);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(mobilePortalUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Ignore clipboard failures inside restricted iframes
    }
  };

  const modalNode =
    modalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mahi-playstore-modal-title"
            dir={dir}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px] print:hidden"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              {/* Modal Top Bar */}
              <div className="px-6 py-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#121519] flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  <GooglePlayPrismIcon className="w-4 h-4 shrink-0" />
                  <span>{copy.googlePlay}</span>
                  <span aria-hidden="true" className="text-[#8E95A2]">
                    ·
                  </span>
                  <span className="text-[#9A5B13] dark:text-[#F2B766]">{copy.appName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label={copy.closeAria}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Authentic Google Play Listing Header */}
              <div className="p-6 space-y-5">
                <div className="flex items-center gap-4">
                  <MahiPlayStoreAppIcon
                    sizeClass="w-20 h-20 sm:w-24 sm:h-24"
                    radiusClass="rounded-[22%]"
                    showPlayPip
                  />
                  <div className="min-w-0 space-y-1">
                    <h3
                      id="mahi-playstore-modal-title"
                      className="font-display text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight leading-tight"
                    >
                      {copy.appName}
                    </h3>
                    <p className="text-xs font-medium text-[#1E6B43] dark:text-[#5BD68D] inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.publisher}</span>
                    </p>
                    <div className="font-mono text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                      {copy.packageLabel}:{' '}
                      <span dir="ltr" className="text-[#121417] dark:text-[#E2E5EA]">
                        com.mahigroup.enterprise
                      </span>
                    </div>
                  </div>
                </div>

                {/* App Metadata Strip */}
                <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-[#E3E2DC] dark:divide-[#2A2E35] rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#121519] py-3 text-center">
                  <div className="px-2">
                    <div className="inline-flex items-center justify-center gap-1 font-mono text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                      <span>4.9</span>
                      <Star
                        className="w-3.5 h-3.5 fill-[#D69E56] text-[#D69E56]"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="text-[11px] text-[#525866] dark:text-[#B4BCC8] mt-0.5">
                      {copy.ratingLabel}
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.categoryLabel}
                    </div>
                    <div className="text-[11px] text-[#525866] dark:text-[#B4BCC8] mt-0.5">
                      Android · Web
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                      {copy.sizeLabel}
                    </div>
                    <div className="text-[11px] text-[#525866] dark:text-[#B4BCC8] mt-0.5">
                      ISO 9001:2015
                    </div>
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={PLAY_STORE_SEARCH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dark-keep-bg dark-keep-text flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md bg-[#01875F] hover:bg-[#016E4D] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <GooglePlayPrismIcon className="w-4 h-4 shrink-0" />
                    <span>{copy.openStoreCta}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      void handleDownloadIcon();
                    }}
                    className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-md bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {downloadedIcon ? (
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{downloadedIcon ? copy.iconDownloaded : copy.downloadIconCta}</span>
                  </button>
                </div>

                <p className="text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                  {copy.iconSpecNote}
                </p>

                {/* Features + Scannable QR */}
                <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-8 space-y-2">
                    <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.featuresTitle}
                    </div>
                    <ul className="space-y-1.5">
                      {copy.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2 text-xs text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed"
                        >
                          <Check
                            className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {qrMatrix && (
                    <div className="sm:col-span-4 flex flex-col items-center text-center gap-2 p-3 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#121519]">
                      <div className="p-2 rounded bg-white border border-[#E3E2DC]">
                        <svg
                          viewBox={`0 0 ${qrMatrix.size} ${qrMatrix.size}`}
                          className="w-24 h-24 block"
                          shapeRendering="crispEdges"
                          role="img"
                          aria-label={copy.scanToOpen}
                        >
                          <rect width={qrMatrix.size} height={qrMatrix.size} fill="#FFFFFF" />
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
                      <button
                        type="button"
                        onClick={() => {
                          void handleCopyLink();
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:underline cursor-pointer"
                      >
                        {copiedLink ? (
                          <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>{copiedLink ? copy.copiedLink : copy.copyLinkCta}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (variant === 'showcase') {
    return (
      <>
        <div
          dir={dir}
          className={`rounded-xl border border-[#9A5B13]/40 dark:border-[#D69E56]/45 bg-[#0B0D10] dark-keep-bg dark-keep-text text-[#F7F7F4] p-5 sm:p-6 shadow-lg ${className}`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <MahiPlayStoreAppIcon
                sizeClass="w-16 h-16 sm:w-[74px] sm:h-[74px]"
                radiusClass="rounded-[22%]"
                showPlayPip
              />
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F2B766] tracking-wide">
                  <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.showcaseKicker}</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
                    {copy.appName}
                  </h3>
                  <span className="font-mono text-[11px] text-[#A8AFB9]" dir="ltr">
                    com.mahigroup.enterprise
                  </span>
                </div>
                <p className="text-xs text-[#CBD1DB] leading-relaxed max-w-xl">
                  {copy.showcaseSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                aria-label={copy.badgeAria}
                dir="ltr"
                className="mahi-store-badge-play inline-flex items-center gap-2.5 px-3.5 py-2 min-h-[46px] rounded-lg bg-[#16191D] hover:bg-[#1F242B] border border-white/25 hover:border-[#D69E56] text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
              >
                <GooglePlayPrismIcon className="w-6 h-6 shrink-0" />
                <span className="text-left leading-tight">
                  <span className="block text-[9px] font-medium uppercase tracking-[0.09em] text-[#CBD1DB]">
                    {copy.getItOn}
                  </span>
                  <span className="block font-display text-sm font-bold text-white tracking-tight">
                    {copy.googlePlay}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleDownloadIcon();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[46px] rounded-lg bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {downloadedIcon ? (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{downloadedIcon ? copy.iconDownloaded : copy.downloadIconCta}</span>
              </button>
            </div>
          </div>
        </div>
        {modalNode}
      </>
    );
  }

  if (variant === 'footer') {
    return (
      <>
        <div className={`inline-flex flex-col items-start gap-1.5 ${className}`}>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            aria-label={copy.badgeAria}
            dir="ltr"
            className="mahi-store-badge-play dark-keep-bg dark-keep-text group w-full inline-flex items-center gap-3 ps-2 pe-4 py-2 rounded-lg bg-[#0B0D10] hover:bg-[#181C22] text-white border border-[#9A5B13]/65 hover:border-[#D69E56] shadow-md transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
          >
            <MahiPlayStoreAppIcon sizeClass="w-10 h-10" radiusClass="rounded-[22%]" />
            <span className="h-7 w-px bg-white/15 shrink-0" aria-hidden="true" />
            <GooglePlayPrismIcon className="w-5 h-5 shrink-0 transition-transform duration-150 group-hover:scale-105" />
            <span className="text-left leading-tight">
              <span className="block text-[9px] font-medium uppercase tracking-[0.09em] text-[#CBD1DB]">
                {copy.getItOn} {copy.googlePlay}
              </span>
              <span className="block font-display text-sm font-bold text-[#F7F7F4] group-hover:text-[#F2B766] transition-colors">
                {copy.appName}
              </span>
            </span>
          </button>
        </div>
        {modalNode}
      </>
    );
  }

  // Default: compact pill-free Play Store app logo button (ideal for Hero)
  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label={copy.badgeAria}
        dir="ltr"
        className={`mahi-store-badge-play dark-keep-bg dark-keep-text group inline-flex items-center gap-2.5 ps-1.5 pe-3.5 py-1.5 min-h-[44px] rounded-lg bg-[#0B0D10] hover:bg-[#191D24] text-white border border-[#9A5B13]/65 hover:border-[#D69E56] shadow-sm transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${className}`}
      >
        <MahiPlayStoreAppIcon sizeClass="w-8 h-8" radiusClass="rounded-[22%]" />
        <span className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />
        <GooglePlayPrismIcon className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
        <span className="text-left leading-tight">
          <span className="block text-[8.5px] font-medium uppercase tracking-[0.08em] text-[#CBD1DB]">
            {copy.getItOn} {copy.googlePlay}
          </span>
          <span className="block font-display text-xs font-bold text-white group-hover:text-[#F2B766] transition-colors">
            {copy.appName}
          </span>
        </span>
      </button>
      {modalNode}
    </>
  );
}
