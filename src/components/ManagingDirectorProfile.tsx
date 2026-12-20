import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
} from 'lucide-react';
import {
  DIRECTOR_CONTACT,
  MANAGING_DIRECTOR_PROFILE,
  OFFICE_LOCATION,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { downloadDirectorProfilePdf } from '../utils/directorProfilePdf';
import { ReadingTimeBadge } from './ReadingTimeBadge';

interface ManagingDirectorProfileProps {
  onScheduleConsultation: () => void;
  onOpenLiveChat: () => void;
}

export function ManagingDirectorProfile({
  onScheduleConsultation,
  onOpenLiveChat,
}: ManagingDirectorProfileProps) {
  const { t } = useLanguage();
  const [isDownloading, setIsDownloading] = useState(false);
  const [justDownloaded, setJustDownloaded] = useState(false);

  const handleDownloadProfile = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadDirectorProfilePdf();
      setJustDownloaded(true);
      window.setTimeout(() => setJustDownloaded(false), 2600);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <section
      id="leadership"
      className="py-8 sm:py-10 lg:py-12 bg-[#F7F7F4] border-b border-[#E3E2DC]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="bg-white border border-[#E3E2DC] border-t-2 border-t-[#9A5B13]/75 rounded-lg shadow-sm p-5 sm:p-7 lg:p-9 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <p className="text-xs font-medium text-[#9A5B13] tracking-wide">
                    {t.leadership.kicker}
                  </p>
                  <ReadingTimeBadge
                    sectionId="leadership"
                    seedText={[t.leadership.headline, ...t.leadership.paragraphs].join(' ')}
                  />
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#121417] text-balance leading-[1.18]">
                  {t.leadership.headline}
                </h2>
              </div>

              <div className="space-y-3 text-sm sm:text-[15px] text-[#4B515C] leading-[1.65] max-w-[74ch]">
                {t.leadership.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E3E2DC] space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="font-display text-lg font-bold text-[#121417]">
                    {MANAGING_DIRECTOR_PROFILE.name}
                  </div>
                  <div className="text-xs text-[#525866]">
                    {t.leadership.roleSuffix} · GSTIN{' '}
                    <span className="font-mono text-[#121417]">{OFFICE_LOCATION.gstNumber}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                  <a
                    href={`mailto:${DIRECTOR_CONTACT.exportsEmail}`}
                    className="inline-flex items-center gap-1.5 font-mono text-[#525866] hover:text-[#121417] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                    <span>{DIRECTOR_CONTACT.exportsEmail}</span>
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onScheduleConsultation}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] animate-cta-pulse"
                >
                  <span>{t.leadership.connectCta}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleDownloadProfile}
                  disabled={isDownloading}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF7F0] dark:bg-[#1E2228] border border-[#9A5B13]/45 dark:border-[#D69E56]/55 hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:bg-[#FAF4E8] dark:hover:bg-[#242932] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-65 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  {isDownloading ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] animate-spin" aria-hidden="true" />
                  ) : justDownloaded ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  )}
                  <span>
                    {isDownloading
                      ? t.leadership.generatingProfileCta
                      : justDownloaded
                        ? t.leadership.profileDownloadedLabel
                        : t.leadership.downloadProfileCta}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenLiveChat}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-[#121417] bg-[#F7F7F4] border border-[#D9D8D0] hover:border-[#121417] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                  <span>{t.leadership.liveChatCta}</span>
                </button>

                <a
                  href={DIRECTOR_CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="dark-keep-bg dark-keep-text inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#126032] hover:bg-[#0D4A26] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126032]"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.teamDirectory.whatsappAction}</span>
                </a>
              </div>
            </div>
          </div>
      </div>
    </section>
  );
}
