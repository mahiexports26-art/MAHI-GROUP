import type { MouseEvent } from 'react';
import { ArrowUp, ArrowUpRight, Check, Download, Lock, MessageCircle, MessageSquare, PhoneCall } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  CAREERS_CONTACT,
  DIRECTOR_CONTACT,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  SERVICE_REVIEWS,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { downloadPremiumBrochurePdf } from '../utils/brochurePdf';
import { LazyImage } from '../utils/useLazyImage';
import { BrandHighlightText } from './BrandHighlightText';
import { ContactDetailsMarquee } from './ContactDetailsMarquee';
import { GlobalTimeZonesWidget } from './GlobalTimeZonesWidget';
import { PlayStoreAppBadge } from './PlayStoreAppBadge';
import { IosAppStoreBadge } from './IosAppStoreBadge';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  onJumpToDivisionCatalog: (division: DivisionId) => void;
  onOpenLiveChat: (division?: DivisionId) => void;
  onCareers?: () => void;
  onApplyForJobs?: () => void;
  onRequestCallback?: () => void;
  isCallbackActive?: boolean;
  onOpenClientPortal?: () => void;
}

const SOCIAL_SITES = [
  {
    id: 'instagram',
    name: 'Instagram',
    handle: '@mahigroup.official',
    href: 'https://www.instagram.com/mahigroup.official',
    imageSrc: '/assets/social/instagram.svg',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    handle: 'Mahi Enterprises',
    href: 'https://www.linkedin.com/company/mahi-enterprises-group',
    imageSrc: '/assets/social/linkedin.svg',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    handle: 'Mahi Group India',
    href: 'https://www.facebook.com/mahigroup.official',
    imageSrc: '/assets/social/facebook.svg',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    handle: '@mahigroup',
    href: 'https://www.youtube.com/@mahigroup',
    imageSrc: '/assets/social/youtube.svg',
  },
  {
    id: 'x',
    name: 'X',
    handle: '@mahigroup',
    href: 'https://x.com/mahigroup',
    imageSrc: '/assets/social/x.svg',
  },
];

export function Footer({
  onJumpToDivisionCatalog,
  onOpenLiveChat,
  onCareers,
  onApplyForJobs,
  onRequestCallback,
  isCallbackActive = false,
  onOpenClientPortal,
}: FooterProps) {
  const { t, language } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const backToTopLabel = t.nav.scrollTopLabel;

  const handleScrollToTop = (event?: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    event?.preventDefault();
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
    const heroEl = document.getElementById('top');
    if (heroEl) {
      heroEl.scrollIntoView({ behavior, block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
  };

  const callbackLabel = isCallbackActive
    ? language === 'hi'
      ? 'तत्काल कॉलबैक सक्रिय'
      : language === 'ar'
        ? 'طلب الاتصال العاجل نشط'
        : 'Callback Ready · Open Desk'
    : language === 'hi'
      ? 'कॉलबैक का अनुरोध करें'
      : language === 'ar'
        ? 'طلب معاودة اتصال'
        : 'Request Callback';

  const callbackSubline = isCallbackActive
    ? language === 'hi'
      ? 'परामर्श फ़ॉर्म में विवरण पूरा करें'
      : language === 'ar'
        ? 'أكمل رقمك في مكتب الاستشارات'
        : 'Priority flagged in Consultation Desk'
    : language === 'hi'
      ? 'तत्काल संपर्क · 2 कार्य घंटों में लक्ष्य'
      : language === 'ar'
        ? 'تواصل عاجل · خلال ساعتين عمل'
        : 'Urgent contact · Same-day priority call';

  const renderSocialLink = (
    site: (typeof SOCIAL_SITES)[number],
    key: string,
    isPrimary: boolean,
  ) => (
    <a
      key={key}
      href={site.href}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={isPrimary ? undefined : -1}
      aria-hidden={isPrimary ? undefined : true}
      aria-label={isPrimary ? `${t.footer.followUs} — ${site.name} (${site.handle})` : undefined}
      className="group/social shrink-0 inline-flex items-center gap-2.5 px-3.5 py-2 bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2A2E35] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
    >
      <LazyImage
        src={site.imageSrc}
        alt={isPrimary ? site.name : ''}
        className="w-7 h-7 rounded-md shrink-0 object-contain"
      />
      <div className="leading-tight whitespace-nowrap">
        <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] group-hover/social:text-[#9A5B13] dark:group-hover/social:text-[#F2B766] transition-colors flex items-center gap-1">
          <span>{site.name}</span>
          <ArrowUpRight className="w-3 h-3 opacity-65 shrink-0" aria-hidden="true" />
        </div>
        <div className="font-mono text-[10px] text-[#525866] dark:text-[#CBD1DB]">{site.handle}</div>
      </div>
    </a>
  );
  return (
    <footer className="bg-[#F7F7F4] py-12 lg:py-16">
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-[#E3E2DC]">
          <div className="sm:col-span-2 lg:col-span-4">
            <a
              href="#top"
              onClick={handleScrollToTop}
              className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#121417]"
            >
              <span className="w-7 h-7 rounded-full overflow-hidden bg-black border-2 border-[#D69E56] shrink-0 mahi-logo-animated">
                <LazyImage
                  src="/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg"
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-cover scale-110 mahi-logo-img-animated"
                />
              </span>
              <span className="mahi-logo-text-animated transition-colors duration-200">{t.nav.brand}</span>
            </a>
            <p className="mt-3 text-sm text-[#525866] max-w-sm leading-relaxed">
              <BrandHighlightText text={t.footer.description} />
            </p>
            <div className="mt-4 flex sm:inline-flex flex-col items-stretch gap-2.5 w-full sm:w-auto max-w-sm print:hidden">
              {onRequestCallback && (
                <button
                  type="button"
                  onClick={onRequestCallback}
                  aria-pressed={isCallbackActive}
                  className={`group w-full inline-flex items-center gap-3 ps-2.5 pe-4 py-2.5 min-h-[48px] rounded-lg border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] ${
                    isCallbackActive
                      ? 'bg-[#126032] hover:bg-[#0E4D28] text-white border-[#126032] dark-keep-bg dark-keep-text'
                      : 'bg-[#9A5B13] hover:bg-[#7F4A0F] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] border-[#9A5B13] dark:border-[#D69E56] shadow-sm'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-md inline-flex items-center justify-center shrink-0 ${
                      isCallbackActive
                        ? 'bg-white/15 text-white'
                        : 'bg-black/15 dark:bg-[#121417]/15 text-white dark:text-[#121417]'
                    }`}
                  >
                    {isCallbackActive ? (
                      <Check className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <PhoneCall className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="text-start leading-tight min-w-0 flex-1">
                    <span className="block font-display text-xs sm:text-sm font-bold tracking-tight truncate">
                      {callbackLabel}
                    </span>
                    <span
                      className={`block text-[10.5px] truncate mt-0.5 ${
                        isCallbackActive
                          ? 'text-white/85'
                          : 'text-white/85 dark:text-[#121417]/80'
                      }`}
                    >
                      {callbackSubline}
                    </span>
                  </span>
                </button>
              )}
              <PlayStoreAppBadge variant="footer" className="w-full" />
              <IosAppStoreBadge variant="footer" className="w-full" />
              <PWAInstallButton variant="footer" className="w-full" />
            </div>
            <div className="mt-4 pt-4 border-t border-[#E3E2DC] text-xs text-[#525866] space-y-1 max-w-sm">
              <div>
                <span className="font-semibold text-[#121417]">{DIRECTOR_CONTACT.name}</span>
                <span aria-hidden="true"> · </span>
                <span>{DIRECTOR_CONTACT.role}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <a
                  href={DIRECTOR_CONTACT.phoneHref}
                  className="font-mono font-medium text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
                >
                  {DIRECTOR_CONTACT.phoneDisplay}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={DIRECTOR_CONTACT.secondaryPhoneHref}
                  className="font-mono font-medium text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
                >
                  {DIRECTOR_CONTACT.secondaryPhoneDisplay}
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <a
                  href={DIRECTOR_CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#126032] dark:text-[#6EE7A8] hover:underline underline-offset-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.teamDirectory.whatsappAction}</span>
                </a>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenLiveChat()}
                  className="inline-flex items-center gap-1.5 font-medium text-[#9A5B13] hover:text-[#121417] hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.footer.liveChat}</span>
                </button>
                <span aria-hidden="true">·</span>
                <a
                  href={`mailto:${DIRECTOR_CONTACT.exportsEmail}`}
                  className="font-mono text-[#525866] hover:text-[#121417] transition-colors"
                >
                  {DIRECTOR_CONTACT.exportsEmail}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={`mailto:${DIRECTOR_CONTACT.email}`}
                  className="font-mono text-[#525866] hover:text-[#121417] transition-colors"
                >
                  {DIRECTOR_CONTACT.email}
                </a>
              </div>
              <div className="text-[#525866] pt-1.5 border-t border-[#E3E2DC] space-y-0.5">
                <div>
                  <span className="font-medium text-[#121417]">
                    Dubai Head Office ({DUBAI_OFFICE_CONTACT.company}):
                  </span>{' '}
                  {DUBAI_OFFICE_CONTACT.poBox}, {DUBAI_OFFICE_CONTACT.addressLine},{' '}
                  {DUBAI_OFFICE_CONTACT.cityCountry}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-medium text-[#121417]">
                    {DUBAI_OFFICE_CONTACT.contactName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={DUBAI_OFFICE_CONTACT.phoneHref}
                    className="font-mono font-medium text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
                  >
                    {DUBAI_OFFICE_CONTACT.phoneDisplay}
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`mailto:${DUBAI_OFFICE_CONTACT.email}`}
                    className="font-mono text-[#525866] hover:text-[#121417] transition-colors"
                  >
                    {DUBAI_OFFICE_CONTACT.email}
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={DUBAI_OFFICE_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#126032] dark:text-[#6EE7A8] hover:underline underline-offset-2 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{t.teamDirectory.whatsappAction}</span>
                  </a>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenLiveChat('exports')}
                    className="inline-flex items-center gap-1 font-medium text-[#9A5B13] hover:text-[#121417] hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{t.footer.liveChat}</span>
                  </button>
                </div>
              </div>
              <div className="text-[#525866] pt-1 space-y-0.5">
                <div>
                  <span className="font-medium text-[#121417]">{t.footer.indiaOfficeLabel}</span>{' '}
                  {OFFICE_LOCATION.line1}, {OFFICE_LOCATION.line2}
                </div>
                <div>
                  <span className="font-medium text-[#121417]">GSTIN:</span>{' '}
                  <span className="font-mono text-[#121417] tabular-nums">
                    {OFFICE_LOCATION.gstNumber}
                  </span>
                </div>
              </div>
              <div className="text-[#525866] pt-1.5 border-t border-[#E3E2DC] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-medium text-[#121417]">
                  {PREMIUM_CARS_CONTACT.name} (Cars):
                </span>
                <a
                  href={`mailto:${PREMIUM_CARS_CONTACT.email}`}
                  className="font-mono text-[#525866] hover:text-[#121417] transition-colors"
                >
                  {PREMIUM_CARS_CONTACT.email}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={PREMIUM_CARS_CONTACT.phoneHref}
                  className="font-mono font-medium text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
                >
                  {PREMIUM_CARS_CONTACT.phoneDisplay}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={PREMIUM_CARS_CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#126032] dark:text-[#6EE7A8] hover:underline underline-offset-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t.teamDirectory.whatsappAction}</span>
                </a>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenLiveChat('premium-cars')}
                  className="inline-flex items-center gap-1 font-medium text-[#9A5B13] hover:text-[#121417] hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t.footer.liveChat}</span>
                </button>
              </div>
              <div className="text-[#525866] pt-1.5 border-t border-[#E3E2DC] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-medium text-[#121417]">{t.nav.careers}:</span>
                <a
                  href={`mailto:${CAREERS_CONTACT.email}`}
                  className="font-mono font-medium text-[#9A5B13] hover:text-[#121417] hover:underline underline-offset-2 transition-colors"
                >
                  {CAREERS_CONTACT.email}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={CAREERS_CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#126032] dark:text-[#6EE7A8] hover:underline underline-offset-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t.teamDirectory.whatsappAction}</span>
                </a>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenLiveChat('manpower')}
                  className="inline-flex items-center gap-1 font-medium text-[#9A5B13] hover:text-[#121417] hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t.footer.liveChat}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#121417]">
              {t.footer.divisionsHeading}
            </div>
            <ul className="space-y-2 text-sm text-[#525866]">
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToDivisionCatalog('manpower')}
                  className="text-start hover:text-[#121417] transition-colors cursor-pointer"
                >
                  {t.divisions.items.manpower.name}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToDivisionCatalog('real-estate')}
                  className="text-start hover:text-[#121417] transition-colors cursor-pointer"
                >
                  {t.divisions.items['real-estate'].name}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToDivisionCatalog('premium-cars')}
                  className="text-start hover:text-[#121417] transition-colors cursor-pointer"
                >
                  {t.divisions.items['premium-cars'].name}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToDivisionCatalog('exports')}
                  className="text-start hover:text-[#121417] transition-colors cursor-pointer"
                >
                  {t.divisions.items.exports.name}
                </button>
              </li>
            </ul>
          </div>

          {/* Dedicated Quick Links Column */}
          <div className="lg:col-span-3 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5B13]">
              {t.footer.quickLinksHeading}
            </div>
            <ul className="space-y-2 text-sm text-[#525866]">
              <li>
                <a
                  href="#manpower-roi-calculator"
                  className="font-medium text-[#121417] hover:text-[#9A5B13] hover:underline underline-offset-4 transition-colors"
                >
                  {t.footer.quickLinks.roiCalculator}
                </a>
              </li>
              <li>
                <a
                  href="#careers"
                  onClick={(e) => {
                    if (onCareers) {
                      e.preventDefault();
                      onCareers();
                    }
                  }}
                  className="font-medium text-[#121417] hover:text-[#9A5B13] hover:underline underline-offset-4 transition-colors"
                >
                  {t.footer.quickLinks.careers}
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  className="font-medium text-[#121417] hover:text-[#9A5B13] hover:underline underline-offset-4 transition-colors"
                >
                  {t.footer.quickLinks.consultationDesk}
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => {
                    if (onApplyForJobs) {
                      e.preventDefault();
                      onApplyForJobs();
                    }
                  }}
                  className="font-medium text-[#9A5B13] hover:text-[#121417] hover:underline underline-offset-4 transition-colors"
                >
                  {t.footer.quickLinks.applyJobs}
                </a>
              </li>
              <li>
                <a
                  href="#brochure"
                  className="hover:text-[#121417] transition-colors"
                >
                  {t.footer.quickLinks.brochureSection}
                </a>
              </li>
              <li>
                <a
                  href="#iso-certificate"
                  className="hover:text-[#121417] transition-colors"
                >
                  {t.footer.quickLinks.certifications}
                </a>
              </li>
              {onOpenClientPortal && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenClientPortal}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'hi'
                        ? 'क्लाइंट पोर्टल लॉगिन'
                        : language === 'ar'
                          ? 'دخول بوابة العملاء'
                          : 'Client Portal Login'}
                    </span>
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    void downloadPremiumBrochurePdf();
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-[#9A5B13] hover:text-[#121417] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.footer.downloadBrochure}</span>
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#121417]">
              {t.footer.navigationHeading}
            </div>
            <ul className="space-y-2 text-sm text-[#525866]">
              <li>
                <a href="#team-directory" className="hover:text-[#121417] transition-colors">
                  Department Leads Directory
                </a>
              </li>
              <li>
                <a href="#divisions" className="hover:text-[#121417] transition-colors">
                  Operating Verticals
                </a>
              </li>
              <li>
                <a href="#portfolio" className="hover:text-[#121417] transition-colors">
                  Mahi Group Catalog
                </a>
              </li>
              <li>
                <a href="#media" className="hover:text-[#121417] transition-colors">
                  Video Gallery
                </a>
              </li>
              <li>
                <a href="#iso-certificate" className="hover:text-[#121417] transition-colors">
                  ISO & Quality Approved Certificates
                </a>
              </li>
              <li>
                <a
                  href="#appreciation-certificate"
                  className="hover:text-[#121417] transition-colors"
                >
                  Certificate of Appreciation
                </a>
              </li>
              <li>
                <a
                  href="#quality-award-certificate"
                  className="hover:text-[#121417] transition-colors"
                >
                  Quality Award Certificate
                </a>
              </li>
              <li>
                <a href="#mahi-exports-iso" className="hover:text-[#121417] transition-colors">
                  Mahi Exports ISO 9001:2015
                </a>
              </li>
              <li>
                <a href="#export-certifications" className="hover:text-[#121417] transition-colors">
                  Vegetable Export Awards
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-[#121417] transition-colors">
                  Client Reviews ({SERVICE_REVIEWS.length})
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@mahi-group.com"
                  className="font-mono text-xs text-[#525866] hover:text-[#121417] transition-colors"
                >
                  info@mahi-group.com
                </a>
              </li>
              <li>
                <a
                  href="https://www.mahi-group.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="official-website-blink inline-flex items-center font-mono text-xs font-semibold underline underline-offset-2 text-[#9A5B13] dark:text-[#F2B766] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-xs"
                >
                  www.mahi-group.com
                </a>
              </li>
              <li className="pt-1 print:hidden">
                <a
                  href="#top"
                  onClick={handleScrollToTop}
                  className="group/top inline-flex items-center gap-1.5 font-medium text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-[#F7F7F4] hover:underline underline-offset-4 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-xs"
                >
                  <ArrowUp
                    className="w-3.5 h-3.5 shrink-0 transition-transform duration-150 ease-out group-hover/top:-translate-y-0.5 motion-reduce:transform-none"
                    aria-hidden="true"
                  />
                  <span>{backToTopLabel}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Global Operational Time Zones Bar */}
        <GlobalTimeZonesWidget />

        {/* Continuously Moving Direct Contact Details Bar */}
        <div className="py-7 border-b border-[#E3E2DC] dark:border-[#2A2E35] print:hidden">
          <ContactDetailsMarquee onOpenLiveChat={onOpenLiveChat} variant="surface" />
        </div>

        {/* Follow Us & Social Sites Bar (Continuously Moving) */}
        <div className="py-7 border-b border-[#E3E2DC] dark:border-[#2A2E35] flex flex-col lg:flex-row lg:items-center justify-between gap-5 print:hidden">
          <div className="lg:w-72 shrink-0">
            <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
              {t.footer.followUs}
            </div>
            <p className="text-xs text-[#525866] dark:text-[#CBD1DB] mt-0.5">{t.footer.followUsSubtext}</p>
          </div>

          {prefersReducedMotion ? (
            <div className="flex flex-wrap items-center gap-3">
              {SOCIAL_SITES.map((site) => renderSocialLink(site, `static-${site.id}`, true))}
            </div>
          ) : (
            <div
              dir="ltr"
              className="relative min-w-0 flex-1 overflow-hidden group select-none"
              aria-label={t.footer.followUs}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-12 bg-gradient-to-r from-[#F7F7F4] dark:from-[#0B0D10] to-transparent z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-12 bg-gradient-to-l from-[#F7F7F4] dark:from-[#0B0D10] to-transparent z-10"
              />

              <div className="flex w-max animate-social-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
                {[0, 1].map((halfIdx) => (
                  <div key={halfIdx} className="flex items-center gap-3 shrink-0 pr-3">
                    {[0, 1].map((repeatIdx) =>
                      SOCIAL_SITES.map((site) =>
                        renderSocialLink(
                          site,
                          `${halfIdx}-${repeatIdx}-${site.id}`,
                          halfIdx === 0 && repeatIdx === 0,
                        ),
                      ),
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#525866] dark:text-[#A5ACB8]">
          <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-3 min-w-0">
            <span>
              <BrandHighlightText text={t.footer.copyright} />
            </span>
            <span aria-hidden="true" className="hidden md:inline text-[#C5C3BA] dark:text-[#3A404B]">
              ·
            </span>
            <span>{t.footer.tagline}</span>
          </div>

          <button
            type="button"
            onClick={handleScrollToTop}
            aria-label={backToTopLabel}
            className="group/scrolltop print:hidden inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-md bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2A2E35] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F7F4] dark:focus-visible:ring-offset-[#0B0D10] focus-visible:ring-[#9A5B13]"
          >
            <span>{backToTopLabel}</span>
            <ArrowUp
              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 transition-transform duration-150 ease-out group-hover/scrolltop:-translate-y-0.5 motion-reduce:transform-none"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </footer>
  );
}
