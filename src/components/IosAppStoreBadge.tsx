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
import { MAHI_APP_LOGO_SRC } from './PlayStoreAppBadge';

const APP_STORE_SEARCH_URL = 'https://apps.apple.com/search?term=Mahi+Group';

interface IosStoreCopy {
  downloadOn: string;
  appStore: string;
  appName: string;
  iosTag: string;
  publisher: string;
  badgeAria: string;
  showcaseKicker: string;
  showcaseSubtitle: string;
  openStoreCta: string;
  downloadIconCta: string;
  iconDownloaded: string;
  copyLinkCta: string;
  copiedLink: string;
  closeAria: string;
  scanToOpen: string;
  ratingLabel: string;
  categoryLabel: string;
  deviceLabel: string;
  sizeLabel: string;
  featuresTitle: string;
  features: string[];
  bundleLabel: string;
  iconSpecNote: string;
  safariTip: string;
}

const COPY_BY_LANGUAGE: Record<'en' | 'hi' | 'ar', IosStoreCopy> = {
  en: {
    downloadOn: 'DOWNLOAD ON THE',
    appStore: 'App Store',
    appName: 'Mahi Group',
    iosTag: 'iOS App',
    publisher: 'Mahi Enterprises · Official iOS App',
    badgeAria: 'Download Mahi Group iOS app on the App Store — open app logo and details',
    showcaseKicker: 'Official iOS App · Apple App Store',
    showcaseSubtitle:
      'Download the Mahi Group app for iPhone and iPad to browse real estate, 360° luxury cars, manpower ROI tools, saved wishlists, and direct division desks.',
    openStoreCta: 'Download Mahi Group (iOS)',
    downloadIconCta: 'Download 1024×1024 Icon',
    iconDownloaded: 'iOS Icon PNG Downloaded',
    copyLinkCta: 'Copy iOS Link',
    copiedLink: 'Link Copied',
    closeAria: 'Close Apple App Store preview',
    scanToOpen: 'Scan with iPhone camera to open Mahi Group iOS portal',
    ratingLabel: 'Corporate Rating',
    categoryLabel: 'Business',
    deviceLabel: 'iPhone · iPad',
    sizeLabel: '4 Divisions',
    featuresTitle: 'Included inside Mahi Group for iOS',
    features: [
      '360° interactive car camera videos & real estate virtual walkthroughs',
      'Live multi-currency pricing, side-by-side comparison & saved wishlist PDF export',
      'One-tap FaceTime Audio / phone call, WhatsApp & live chat with Bangalore & Dubai desks',
      'Offline-ready corporate brochure, ISO 9001:2015 certificates & export credentials',
    ],
    bundleLabel: 'Bundle ID',
    iconSpecNote: 'App Store Connect ready 1024×1024 px opaque PNG with official Mahi Group emblem',
    safariTip: 'Quick install on iPhone: open in Safari, tap Share, then choose Add to Home Screen.',
  },
  hi: {
    downloadOn: 'DOWNLOAD ON THE',
    appStore: 'App Store',
    appName: 'Mahi Group',
    iosTag: 'iOS ऐप',
    publisher: 'माही एंटरप्राइजेज · आधिकारिक iOS ऐप',
    badgeAria: 'App Store पर Mahi Group iOS ऐप डाउनलोड करें — ऐप लोगो और विवरण खोलें',
    showcaseKicker: 'आधिकारिक iOS ऐप · Apple App Store',
    showcaseSubtitle:
      'iPhone और iPad पर Mahi Group ऐप से रियल एस्टेट, 360° लग्ज़री कार्स, मैनपावर ROI, सेव्ड विशलिस्ट और डायरेक्ट डिवीजन डेस्क एक्सेस करें।',
    openStoreCta: 'Mahi Group डाउनलोड करें (iOS)',
    downloadIconCta: '1024×1024 आइकन डाउनलोड करें',
    iconDownloaded: 'iOS आइकन PNG डाउनलोड हुआ',
    copyLinkCta: 'iOS लिंक कॉपी करें',
    copiedLink: 'लिंक कॉपी हुआ',
    closeAria: 'Apple App Store प्रीव्यू बंद करें',
    scanToOpen: 'Mahi Group iOS पोर्टल खोलने के लिए iPhone कैमरे से स्कैन करें',
    ratingLabel: 'कॉर्पोरेट रेटिंग',
    categoryLabel: 'व्यवसाय',
    deviceLabel: 'iPhone · iPad',
    sizeLabel: '4 डिवीजन',
    featuresTitle: 'Mahi Group iOS ऐप की मुख्य सुविधाएँ',
    features: [
      '360° इंटरैक्टिव कार कैमरा वीडियो और रियल एस्टेट वर्चुअल वॉकथ्रू',
      'लाइव मल्टी-करेंसी मूल्य, विनिर्देश तुलना और विशलिस्ट PDF निर्यात',
      'बेंगलुरु और दुबई डेस्क से वन-टैप कॉल, व्हाट्सएप और लाइव चैट',
      'कॉर्पोरेट ब्रोशर, ISO 9001:2015 प्रमाणपत्र और निर्यात दस्तावेज़',
    ],
    bundleLabel: 'बंडल ID',
    iconSpecNote: 'आधिकारिक Mahi Group लोगो के साथ App Store Connect 1024×1024 px PNG',
    safariTip: 'iPhone पर तुरंत इंस्टॉल: Safari में खोलें, Share टैप करें, फिर Add to Home Screen चुनें।',
  },
  ar: {
    downloadOn: 'DOWNLOAD ON THE',
    appStore: 'App Store',
    appName: 'Mahi Group',
    iosTag: 'تطبيق iOS',
    publisher: 'ماهي إنتربرايزز · تطبيق iOS الرسمي',
    badgeAria: 'تحميل تطبيق Mahi Group لنظام iOS من App Store — عرض الشعار والتفاصيل',
    showcaseKicker: 'تطبيق iOS الرسمي · Apple App Store',
    showcaseSubtitle:
      'حمّل تطبيق Mahi Group لأجهزة iPhone و iPad لتصفح العقارات وفيديو السيارات 360° وحاسبة العائد وقائمة المفضلة والتواصل المباشر مع الأقسام.',
    openStoreCta: 'تحميل Mahi Group (iOS)',
    downloadIconCta: 'تحميل أيقونة 1024×1024',
    iconDownloaded: 'تم تحميل أيقونة iOS PNG',
    copyLinkCta: 'نسخ رابط iOS',
    copiedLink: 'تم نسخ الرابط',
    closeAria: 'إغلاق معاينة Apple App Store',
    scanToOpen: 'امسح الرمز بكاميرا iPhone لفتح بوابة Mahi Group',
    ratingLabel: 'التقييم المؤسسي',
    categoryLabel: 'أعمال',
    deviceLabel: 'iPhone · iPad',
    sizeLabel: '4 قطاعات',
    featuresTitle: 'مزايا تطبيق Mahi Group لنظام iOS',
    features: [
      'فيديو كاميرا 360° تفاعلي للسيارات وجولات افتراضية للعقارات',
      'أسعار حية متعددة العملات ومقارنة المواصفات وتصدير المفضلة PDF',
      'اتصال فوري وواتساب ومحادثة مباشرة مع مكاتب بنغالورو ودبي',
      'الكتيب المؤسسي وشهادات ISO 9001:2015 واعتمادات التصدير',
    ],
    bundleLabel: 'معرّف الحزمة',
    iconSpecNote: 'أيقونة 1024×1024 بكسل بصيغة PNG جاهزة لـ App Store Connect بشعار Mahi Group الرسمي',
    safariTip: 'تثبيت سريع على iPhone: افتح الرابط في Safari واضغط مشاركة ثم إضافة إلى الشاشة الرئيسية.',
  },
};

export function AppleLogoIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M16.365 12.692c-.022-2.203 1.797-3.26 1.878-3.312-1.023-1.497-2.616-1.696-3.182-1.72-1.353-.137-2.642.797-3.329.797-.688 0-1.751-.777-2.878-.756-1.48.022-2.845.861-3.606 2.186-1.539 2.669-.393 6.622 1.106 8.788.733 1.06 1.606 2.251 2.753 2.208 1.105-.044 1.523-.714 2.86-.714 1.336 0 1.712.714 2.879.692 1.189-.022 1.943-1.08 2.671-2.144.841-1.23 1.188-2.42 1.209-2.482-.026-.012-2.319-.89-2.361-3.543Zm-2.183-6.462c.609-.737 1.02-1.762.908-2.783-.878.035-1.94.585-2.57 1.322-.564.651-1.058 1.695-.925 2.696.979.076 1.978-.498 2.587-1.235Z" />
    </svg>
  );
}

/**
 * Apple iOS continuous rounded squircle app icon showcasing the official Mahi Group emblem.
 */
export function MahiIosAppIcon({
  sizeClass = 'w-11 h-11',
  radiusClass = 'rounded-[22.5%]',
  showApplePip = false,
}: {
  sizeClass?: string;
  radiusClass?: string;
  showApplePip?: boolean;
}) {
  return (
    <span className={`relative inline-flex shrink-0 ${sizeClass}`}>
      <span
        className={`w-full h-full ${radiusClass} overflow-hidden bg-[#050708] border border-[#D69E56]/80 shadow-[0_6px_18px_-6px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-white/20 inline-flex items-center justify-center mahi-logo-animated`}
      >
        <img
          src={MAHI_APP_LOGO_SRC}
          alt="Mahi Group iOS app logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-[50%_45%] scale-[1.12] mahi-logo-img-animated"
        />
      </span>
      {showApplePip && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -end-1 w-5 h-5 rounded-full bg-[#121417] border border-[#D69E56]/80 shadow-md inline-flex items-center justify-center p-0.5 text-white"
        >
          <AppleLogoIcon className="w-3 h-3" />
        </span>
      )}
    </span>
  );
}

async function downloadIosAppIconPng(): Promise<void> {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Opaque obsidian radial gradient per Apple App Store Connect 1024x1024 spec (no alpha)
  const bg = ctx.createRadialGradient(size / 2, size / 2, 90, size / 2, size / 2, size * 0.74);
  bg.addColorStop(0, '#12171D');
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
      const pad = 84;
      const drawSize = size - pad * 2;
      ctx.drawImage(img, 0, 0, srcW, srcH, pad, pad - 8, drawSize, drawSize);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = MAHI_APP_LOGO_SRC;
  });

  // Refined metallic gold inner frame
  ctx.strokeStyle = 'rgba(214, 158, 86, 0.6)';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = 'Mahi-Group-iOS-AppStore-Icon-1024x1024.png';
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

interface IosAppStoreBadgeProps {
  variant?: 'compact' | 'footer' | 'showcase';
  className?: string;
}

export function IosAppStoreBadge({
  variant = 'compact',
  className = '',
}: IosAppStoreBadgeProps) {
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
    await downloadIosAppIconPng();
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
            aria-labelledby="mahi-appstore-modal-title"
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
                  <AppleLogoIcon className="w-4 h-4 shrink-0 text-[#121417] dark:text-white" />
                  <span>{copy.appStore}</span>
                  <span aria-hidden="true" className="text-[#8E95A2]">
                    ·
                  </span>
                  <span className="text-[#9A5B13] dark:text-[#F2B766]">
                    {copy.appName} {copy.iosTag}
                  </span>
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

              {/* Authentic Apple App Store Listing Header */}
              <div className="p-6 space-y-5">
                <div className="flex items-center gap-4">
                  <MahiIosAppIcon
                    sizeClass="w-20 h-20 sm:w-24 sm:h-24"
                    radiusClass="rounded-[22.5%]"
                    showApplePip
                  />
                  <div className="min-w-0 space-y-1">
                    <h3
                      id="mahi-appstore-modal-title"
                      className="font-display text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight leading-tight"
                    >
                      {copy.appName}
                    </h3>
                    <p className="text-xs font-medium text-[#0A66C2] dark:text-[#6EB2FF] inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.publisher}</span>
                    </p>
                    <div className="font-mono text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                      {copy.bundleLabel}:{' '}
                      <span dir="ltr" className="text-[#121417] dark:text-[#E2E5EA]">
                        com.mahigroup.ios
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
                      {copy.deviceLabel}
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                      {copy.sizeLabel}
                    </div>
                    <div className="text-[11px] text-[#525866] dark:text-[#B4BCC8] mt-0.5">
                      iOS 16+
                    </div>
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={APP_STORE_SEARCH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dark-keep-bg dark-keep-text flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md bg-[#0071E3] hover:bg-[#005BB8] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <AppleLogoIcon className="w-4 h-4 shrink-0" />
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

                <div className="space-y-1 text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                  <p>{copy.iconSpecNote}</p>
                  <p className="text-[#9A5B13] dark:text-[#F2B766] font-medium">{copy.safariTip}</p>
                </div>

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
          className={`rounded-xl border border-[#D9D8D0] dark:border-[#2F3540] bg-[#12151B] dark-keep-bg dark-keep-text text-[#F7F7F4] p-5 sm:p-6 shadow-lg ${className}`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <MahiIosAppIcon
                sizeClass="w-16 h-16 sm:w-[74px] sm:h-[74px]"
                radiusClass="rounded-[22.5%]"
                showApplePip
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
                    com.mahigroup.ios · iOS 16+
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
                className="mahi-store-badge-ios inline-flex items-center gap-2.5 px-3.5 py-2 min-h-[46px] rounded-lg bg-[#050708] hover:bg-[#1B2028] border border-white/25 hover:border-[#D69E56] text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
              >
                <AppleLogoIcon className="w-6 h-6 shrink-0 text-white" />
                <span className="text-left leading-tight">
                  <span className="block text-[9px] font-medium uppercase tracking-[0.07em] text-[#CBD1DB]">
                    {copy.downloadOn}
                  </span>
                  <span className="block font-display text-sm font-bold text-white tracking-tight">
                    {copy.appStore}
                  </span>
                </span>
              </button>

              <a
                href={APP_STORE_SEARCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[46px] rounded-lg bg-[#0071E3] hover:bg-[#005BB8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <AppleLogoIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.openStoreCta}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>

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
            className="mahi-store-badge-ios dark-keep-bg dark-keep-text group w-full inline-flex items-center gap-3 ps-2 pe-4 py-2 rounded-lg bg-[#0B0D10] hover:bg-[#181C22] text-white border border-white/20 hover:border-[#D69E56] shadow-md transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
          >
            <MahiIosAppIcon sizeClass="w-10 h-10" radiusClass="rounded-[22.5%]" />
            <span className="h-7 w-px bg-white/15 shrink-0" aria-hidden="true" />
            <AppleLogoIcon className="w-5 h-5 shrink-0 text-white transition-transform duration-150 group-hover:scale-105" />
            <span className="text-left leading-tight">
              <span className="block text-[9px] font-medium uppercase tracking-[0.07em] text-[#CBD1DB]">
                {copy.downloadOn} {copy.appStore} · iOS
              </span>
              <span className="block font-display text-sm font-bold text-[#F7F7F4] group-hover:text-[#F2B766] transition-colors">
                {copy.appName}
              </span>
            </span>
          </button>
          <a
            href={APP_STORE_SEARCH_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 ps-1 text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:underline whitespace-nowrap"
          >
            <span>{copy.openStoreCta}</span>
            <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
        {modalNode}
      </>
    );
  }

  // Default: compact pill-free App Store app logo button (stacked cleanly below Play Store in Hero)
  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label={copy.badgeAria}
        dir="ltr"
        className={`mahi-store-badge-ios dark-keep-bg dark-keep-text group inline-flex items-center gap-2.5 ps-1.5 pe-3.5 py-1.5 min-h-[44px] rounded-lg bg-[#0B0D10] hover:bg-[#191D24] text-white border border-white/25 hover:border-[#D69E56] shadow-sm transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${className}`}
      >
        <MahiIosAppIcon sizeClass="w-8 h-8" radiusClass="rounded-[22.5%]" />
        <span className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />
        <AppleLogoIcon className="w-4 h-4 shrink-0 text-white transition-transform duration-150 group-hover:scale-105" />
        <span className="text-left leading-tight">
          <span className="block text-[8.5px] font-medium uppercase tracking-[0.07em] text-[#CBD1DB]">
            {copy.downloadOn} {copy.appStore} · iOS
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
