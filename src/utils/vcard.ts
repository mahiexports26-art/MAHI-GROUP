export interface VCardContactInput {
  /** Executive full name (displayed as FN and parsed into structured N). */
  fullName: string;
  /** ASCII/Latin fallback slug name for generating clean `.vcf` filenames. */
  slugSource?: string;
  /** Job title / role. */
  title: string;
  /** Organization / company & department (`ORG:Company;Department`). */
  organization: string;
  department?: string;
  /** Primary work telephone number (`+971...` or `+91...`). */
  phone?: string;
  /** Work email address. */
  email?: string;
  /** Official company website URL. */
  website?: string;
  /** Street/formatted work address components. */
  street?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
  /** Optional profile links. */
  linkedinUrl?: string;
  whatsappUrl?: string;
  /** Optional notes (e.g. division coverage, languages spoken, jurisdiction). */
  note?: string;
}

/**
 * Escapes special characters per RFC 2426 (vCard 3.0) so iOS Contacts,
 * Android / Google Contacts, macOS Contacts, and Outlook parse fields reliably.
 */
function escapeVCardText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .trim();
}

function normalizePhone(raw?: string): string {
  if (!raw) return '';
  const stripped = raw.replace(/^tel:/i, '').trim();
  const hasPlus = stripped.startsWith('+');
  const digits = stripped.replace(/[^\d]/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

function splitNameParts(fullName: string): {
  family: string;
  given: string;
  middle: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { family: '', given: '', middle: '' };
  if (parts.length === 1) return { family: '', given: parts[0], middle: '' };
  if (parts.length === 2) return { family: parts[1], given: parts[0], middle: '' };
  return {
    given: parts[0],
    middle: parts.slice(1, -1).join(' '),
    family: parts[parts.length - 1],
  };
}

/**
 * Builds a UTF-8 vCard 3.0 payload with CRLF (`\r\n`) line endings.
 */
export function buildVCardText(contact: VCardContactInput): string {
  const cleanName = contact.fullName.trim();
  const { family, given, middle } = splitNameParts(cleanName);
  const phone = normalizePhone(contact.phone);

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N;CHARSET=UTF-8:${escapeVCardText(family)};${escapeVCardText(given)};${escapeVCardText(middle)};;`,
    `FN;CHARSET=UTF-8:${escapeVCardText(cleanName)}`,
    contact.department
      ? `ORG;CHARSET=UTF-8:${escapeVCardText(contact.organization)};${escapeVCardText(contact.department)}`
      : `ORG;CHARSET=UTF-8:${escapeVCardText(contact.organization)}`,
    `TITLE;CHARSET=UTF-8:${escapeVCardText(contact.title)}`,
  ];

  if (phone) {
    lines.push(`TEL;TYPE=WORK,VOICE,CELL:${phone}`);
  }

  if (contact.email?.trim()) {
    lines.push(`EMAIL;TYPE=PREF,INTERNET,WORK:${contact.email.trim()}`);
  }

  if (contact.website?.trim()) {
    const normalizedUrl = /^https?:\/\//i.test(contact.website.trim())
      ? contact.website.trim()
      : `https://${contact.website.trim()}`;
    lines.push(`URL:${normalizedUrl}`);
  }

  if (contact.street || contact.city || contact.region || contact.postalCode || contact.country) {
    lines.push(
      `ADR;TYPE=WORK;CHARSET=UTF-8:;;${escapeVCardText(contact.street ?? '')};${escapeVCardText(contact.city ?? '')};${escapeVCardText(contact.region ?? '')};${escapeVCardText(contact.postalCode ?? '')};${escapeVCardText(contact.country ?? '')}`
    );
  }

  if (contact.linkedinUrl?.trim()) {
    lines.push(`X-SOCIALPROFILE;TYPE=linkedin:${contact.linkedinUrl.trim()}`);
  }

  if (contact.whatsappUrl?.trim()) {
    lines.push(`X-SOCIALPROFILE;TYPE=whatsapp:${contact.whatsappUrl.trim()}`);
  }

  if (contact.note?.trim()) {
    lines.push(`NOTE;CHARSET=UTF-8:${escapeVCardText(contact.note)}`);
  }

  lines.push(`REV:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`);
  lines.push('END:VCARD');

  return `${lines.join('\r\n')}\r\n`;
}

export function buildVCardFilename(nameOrSlug: string, prefix = 'Mahi-Group'): string {
  const safeSlug = nameOrSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${prefix}-${safeSlug || 'contact'}.vcf`;
}

/**
 * Generates and downloads a `.vcf` contact card directly in the browser.
 * Returns the downloaded filename.
 */
export function downloadContactVCard(contact: VCardContactInput): string {
  const payload = buildVCardText(contact);
  const filename = buildVCardFilename(contact.slugSource ?? contact.fullName);
  const blob = new Blob([payload], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Defer revocation slightly so mobile Safari / Android WebViews complete saving
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);

  return filename;
}
