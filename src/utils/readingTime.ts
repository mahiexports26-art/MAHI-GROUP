export const AVERAGE_READING_WPM = 200;

export function estimateMinutesFromText(rawText: string): number {
  const normalized = rawText.replace(/\s+/g, ' ').trim();
  if (!normalized) return 1;
  const wordCount = normalized.split(' ').length;
  return Math.max(1, Math.ceil(wordCount / AVERAGE_READING_WPM));
}

export function estimateMinutesFromParts(
  parts: ReadonlyArray<string | undefined | null>,
): number {
  return estimateMinutesFromText(parts.filter(Boolean).join(' '));
}

export function estimateSectionReadMinutes(element: HTMLElement): number {
  return estimateMinutesFromText(element.textContent ?? '');
}
