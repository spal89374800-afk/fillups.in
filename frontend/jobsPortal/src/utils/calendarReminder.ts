import { LanguageType, PortalItem } from '../types';

function toIcsDate(dateStr: string): string {
  return dateStr.replace(/-/g, '');
}

function addOneDay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function canAddCalendarReminder(item: PortalItem): boolean {
  return (
    item.deadlineType === 'fixed' &&
    Boolean(item.lastDate && /^\d{4}-\d{2}-\d{2}$/.test(item.lastDate)) &&
    item.lifecycleStatus !== 'closed'
  );
}

export function downloadCalendarReminder(item: PortalItem, lang: LanguageType): boolean {
  if (!canAddCalendarReminder(item) || !item.lastDate) return false;

  const title = lang === 'en' ? item.title.en : item.title.hi;
  const org = lang === 'en' ? item.organization.en : item.organization.hi;
  const summary =
    lang === 'en' ? `Last Date: ${title}` : `अंतिम तिथि: ${title}`;
  const description = [
    lang === 'en' ? `Authority: ${org}` : `विभाग: ${org}`,
    lang === 'en' ? `Fee: ${item.fee}` : `शुल्क: ${item.fee}`,
    lang === 'en'
      ? `Official Link: ${item.applyUrl}`
      : `आधिकारिक लिंक: ${item.applyUrl}`,
    `Portal: https://fillupo.in`
  ].join('\n');

  const dtStart = toIcsDate(item.lastDate);
  const dtEnd = addOneDay(item.lastDate);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const uid = `${item.id}@fillupo.in`;

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Fillupo.in//Last Date Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${item.applyUrl}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${item.slug}-last-date.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function getGoogleCalendarUrl(item: PortalItem, lang: LanguageType): string | null {
  if (!canAddCalendarReminder(item) || !item.lastDate) return null;
  const title = lang === 'en' ? `Last Date: ${item.title.en}` : `अंतिम तिथि: ${item.title.hi}`;
  const org = lang === 'en' ? item.organization.en : item.organization.hi;
  const details = `${lang === 'en' ? 'Authority' : 'विभाग'}: ${org}\n${lang === 'en' ? 'Fee' : 'शुल्क'}: ${item.fee}\n${lang === 'en' ? 'Official Link' : 'आधिकारिक लिंक'}: ${item.applyUrl}`;
  const dtStart = toIcsDate(item.lastDate);
  const dtEnd = addOneDay(item.lastDate);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${dtStart}/${dtEnd}`,
    details
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
