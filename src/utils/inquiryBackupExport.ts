import type { StoredInquiryRecord } from '../components/InquiryHistoryPanel';
import { INQUIRY_HISTORY_STORAGE_KEY } from '../components/InquiryHistoryPanel';

export interface InquiryBackupPayload {
  schemaVersion: '1.0';
  source: 'Mahi Group Consultation Desk';
  storageKey: string;
  exportedAtIso: string;
  totalCount: number;
  inquiries: StoredInquiryRecord[];
}

export function buildInquiryBackupPayload(
  records: StoredInquiryRecord[]
): InquiryBackupPayload {
  return {
    schemaVersion: '1.0',
    source: 'Mahi Group Consultation Desk',
    storageKey: INQUIRY_HISTORY_STORAGE_KEY,
    exportedAtIso: new Date().toISOString(),
    totalCount: records.length,
    inquiries: records,
  };
}

export function downloadInquiryHistoryJsonBackup(
  records: StoredInquiryRecord[]
): { filename: string; count: number } {
  const payload = buildInquiryBackupPayload(records);
  const dateStamp = payload.exportedAtIso.slice(0, 10);
  const filename = `mahi-group-inquiries-backup-${dateStamp}.json`;

  const jsonContent = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  return { filename, count: records.length };
}
