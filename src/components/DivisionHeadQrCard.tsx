import { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Download, Mail, Phone, QrCode } from 'lucide-react';
import {
  DEPARTMENT_LEADERS,
  DIRECTOR_CONTACT,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_CONTACT,
  WEBSITE_URL,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import type { InquiryDivision } from './ConsultationDesk';

interface DivisionHeadQrCardProps {
  division: InquiryDivision;
}

interface ResolvedDivisionHead {
  id: string;
  name: string;
  role: string;
  organization: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  address: string;
}

function buildVCardPayload(contact: ResolvedDivisionHead): string {
  const parts = contact.name.trim().split(/\s+/);
  const lastName = parts.length > 1 ? parts[parts.length - 1] : '';
  const firstName = parts.length > 1 ? parts.slice(0, -1).join(' ') : contact.name;

  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${lastName};${firstName};;;`,
    `FN:${contact.name}`,
    `ORG:${contact.organization}`,
    `TITLE:${contact.role}`,
    `TEL;TYPE=WORK,VOICE:${contact.phoneDisplay.replace(/\s+/g, '')}`,
    `EMAIL;TYPE=WORK:${contact.email}`,
    `ADR;TYPE=WORK:;;${contact.address}`,
    `URL:${WEBSITE_URL}`,
    'END:VCARD',
  ].join('\n');
}

export function DivisionHeadQrCard({ division }: DivisionHeadQrCardProps) {
  const { t } = useLanguage();
  const [downloadedForId, setDownloadedForId] = useState<string | null>(null);

  const head = useMemo<ResolvedDivisionHead>(() => {
    if (division === 'multi-division') {
      return {
        id: 'mohammed-imran',
        name: DIRECTOR_CONTACT.name,
        role: DIRECTOR_CONTACT.role,
        organization: 'Mahi Group (Mahi Enterprises)',
        phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
        phoneHref: DIRECTOR_CONTACT.phoneHref,
        email: DIRECTOR_CONTACT.email,
        address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
      };
    }

    if (division === 'real-estate') {
      const leader = DEPARTMENT_LEADERS.find((l) => l.division === 'real-estate');
      const localized = leader ? t.departmentLeadership.items[leader.id] : undefined;
      return {
        id: 'chetan-kumar',
        name: localized?.name ?? REAL_ESTATE_CONTACT.name,
        role: localized?.role ?? REAL_ESTATE_CONTACT.role,
        organization: 'Mahi Enterprises — Real Estate Advisory',
        phoneDisplay: REAL_ESTATE_CONTACT.phoneDisplay,
        phoneHref: REAL_ESTATE_CONTACT.phoneHref,
        email: REAL_ESTATE_CONTACT.email,
        address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
      };
    }

    if (division === 'premium-cars') {
      const leader = DEPARTMENT_LEADERS.find((l) => l.division === 'premium-cars');
      const localized = leader ? t.departmentLeadership.items[leader.id] : undefined;
      return {
        id: 'shahid-pasha',
        name: localized?.name ?? PREMIUM_CARS_CONTACT.name,
        role: localized?.role ?? PREMIUM_CARS_CONTACT.role,
        organization: 'Mahi Enterprises — Premium Cars',
        phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
        phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
        email: PREMIUM_CARS_CONTACT.email,
        address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
      };
    }

    if (division === 'exports') {
      const leader = DEPARTMENT_LEADERS.find((l) => l.division === 'exports');
      const localized = leader ? t.departmentLeadership.items[leader.id] : undefined;
      return {
        id: 'mohammed-noor',
        name: localized?.name ?? DUBAI_OFFICE_CONTACT.contactName,
        role: localized?.role ?? DUBAI_OFFICE_CONTACT.deskRole,
        organization: `${DUBAI_OFFICE_CONTACT.company} · Mahi Exports`,
        phoneDisplay: DUBAI_OFFICE_CONTACT.phoneDisplay,
        phoneHref: DUBAI_OFFICE_CONTACT.phoneHref,
        email: EXPORTS_CONTACT.email,
        address: `${DUBAI_OFFICE_CONTACT.addressLine}, ${DUBAI_OFFICE_CONTACT.cityCountry}`,
      };
    }

    // Manpower or Careers maps to Noor Ur Rahaman
    const mappedDivision: DivisionId = 'manpower';
    const leader = DEPARTMENT_LEADERS.find((l) => l.division === mappedDivision);
    const localized = leader ? t.departmentLeadership.items[leader.id] : undefined;
    return {
      id: division === 'careers' ? 'careers-desk' : 'noor-ur-rahaman',
      name: localized?.name ?? leader?.name ?? 'Noor Ur Rahaman',
      role:
        division === 'careers'
          ? `${localized?.role ?? leader?.role ?? 'Head · Industrial Manpower'} · Careers`
          : localized?.role ?? leader?.role ?? 'Head · Industrial Manpower & Trade Testing',
      organization: 'Mahi Enterprises — Manpower & Talent',
      phoneDisplay: DIRECTOR_CONTACT.secondaryPhoneDisplay,
      phoneHref: DIRECTOR_CONTACT.secondaryPhoneHref,
      email: division === 'careers' ? 'info@mahi-group.com' : DIRECTOR_CONTACT.email,
      address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
    };
  }, [division, t]);

  const vCardText = useMemo(() => buildVCardPayload(head), [head]);

  const qrMatrix = useMemo(() => {
    const generated = QRCode.create(vCardText, { errorCorrectionLevel: 'M' });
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
  }, [vCardText]);

  const handleDownloadVcf = () => {
    const blob = new Blob([vCardText], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeSlug = head.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.href = url;
    link.download = `Mahi-Group-${safeSlug}.vcf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedForId(head.id);
  };

  const isSaved = downloadedForId === head.id;

  return (
    <div className="pt-4 border-t border-[#EBEAE4]">
      <div className="bg-[#F7F7F4] border border-[#E3E2DC] rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B13]">
            <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.consultation.qrCard.kicker}</span>
          </div>
          <span className="text-[11px] text-[#525866]">{t.consultation.qrCard.scanHint}</span>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* High-contrast scannable SVG QR matrix (always crisp dark on white quiet zone) */}
          <div
            className="dark-keep-bg shrink-0 p-2.5 bg-white border border-[#D9D8D0] rounded-md shadow-xs"
            role="img"
            aria-label={`${t.consultation.qrCard.qrAriaPrefix} ${head.name}`}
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

          <div className="min-w-0 flex-1 space-y-1.5 text-xs">
            <div>
              <div className="font-display text-sm font-bold text-[#121417] truncate">
                {head.name}
              </div>
              <div className="text-[11px] text-[#525866] leading-snug">{head.role}</div>
            </div>

            <div className="space-y-1 pt-0.5">
              <div>
                <a
                  href={head.phoneHref}
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
                >
                  <Phone className="w-3 h-3 text-[#9A5B13] shrink-0" aria-hidden="true" />
                  <span dir="ltr">{head.phoneDisplay}</span>
                </a>
              </div>
              <div>
                <a
                  href={`mailto:${head.email}`}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#525866] hover:text-[#121417] transition-colors break-all"
                >
                  <Mail className="w-3 h-3 text-[#9A5B13] shrink-0" aria-hidden="true" />
                  <span>{head.email}</span>
                </a>
              </div>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#6B7280]">{t.consultation.qrCard.subtitle}</span>
              <button
                type="button"
                onClick={handleDownloadVcf}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#D9D8D0] bg-white text-[11px] font-semibold text-[#121417] hover:border-[#9A5B13] hover:text-[#9A5B13] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {isSaved ? (
                  <Check className="w-3 h-3 text-[#1E6B43]" aria-hidden="true" />
                ) : (
                  <Download className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
                )}
                <span>
                  {isSaved ? t.consultation.qrCard.vcardSaved : t.consultation.qrCard.saveVcard}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
