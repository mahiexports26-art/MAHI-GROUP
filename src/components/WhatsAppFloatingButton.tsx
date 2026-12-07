import { DIRECTOR_CONTACT, DivisionId, EXPORTS_LEGAL_ADVISOR_CONTACT } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

interface WhatsAppFloatingButtonProps {
  activeDivision?: DivisionId | 'all';
  isLiveChatOpen?: boolean;
}

export function WhatsAppFloatingButton({
  activeDivision = 'all',
  isLiveChatOpen = false,
}: WhatsAppFloatingButtonProps) {
  const { t } = useLanguage();

  if (isLiveChatOpen) {
    return null;
  }

  const targetHref =
    activeDivision === 'exports'
      ? EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref
      : DIRECTOR_CONTACT.phoneHref;
  const phoneDigits = targetHref.replace(/\D/g, '');
  const divisionFocus =
    activeDivision === 'all'
      ? t.whatsapp.generalFocus
      : t.divisions.items[activeDivision].name;

  const prefilledMessage = t.whatsapp.messageTemplate.replace('{division}', divisionFocus);
  const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(prefilledMessage)}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.whatsapp.ariaLabel}
      title={t.whatsapp.ariaLabel}
      className="dark-keep-bg fixed bottom-[8.25rem] lg:bottom-20 end-3 sm:end-6 z-40 print:hidden inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-full bg-[#126032] hover:bg-[#0D4A26] text-white border border-[#22A058]/60 shadow-lg transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#15803D]"
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="w-4 h-4 shrink-0 text-white"
      >
        <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.91c0 2.1.55 4.15 1.59 5.96L0 24l6.3-1.65a11.89 11.89 0 0 0 5.75 1.47h.01c6.57 0 11.92-5.34 11.92-11.91 0-3.18-1.24-6.17-3.46-8.43Zm-8.46 18.33h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.28c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.45-4.44 9.9-9.88 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.65-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
      </svg>
      <span className="text-xs font-semibold tracking-tight text-white">
        {t.whatsapp.buttonLabel}
      </span>
    </a>
  );
}
