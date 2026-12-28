import i18n from '@/i18n';

export function toIsoDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function isIsoDateString(value: string): boolean {
  return isoDateToDate(value) !== undefined;
}

export function formatPrintDate(isoDate: string): string {
  const date = isoDateToDate(isoDate) ?? new Date();

  return new Intl.DateTimeFormat(i18n.language, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatShowPrintTitle(showName: string): string {
  return (showName.trim() || i18n.t('app.defaultShowName')).toUpperCase();
}

export function formatShowDisplayName(showName: string): string {
  return showName.trim() || i18n.t('app.defaultShowName');
}

/** Local midnight on a real calendar date, or undefined. */
export function isoDateToDate(isoDate: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return undefined;

  const [year = 0, month = 0, day = 0] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  const isRealDate =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;

  return isRealDate ? date : undefined;
}

/** 24-hour HH:mm, or empty when unset. */
export function isShowTimeString(value: string): boolean {
  return value === '' || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function formatPrintTime(time: string): string {
  if (!isShowTimeString(time) || time === '') return '';

  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);

  return new Intl.DateTimeFormat(i18n.language, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShowDateTime(showDate: string, showTime: string): string {
  const date = formatPrintDate(showDate);
  const time = formatPrintTime(showTime);

  return time ? `${date} · ${time}` : date;
}
