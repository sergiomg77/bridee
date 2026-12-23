import { t } from '../i18n';

export function formatDate(date: string, locale: string): string {
  try {
    return new Date(date).toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return date;
  }
}

export function formatTime(time: string): string {
  try {
    const [hours, minutes] = time.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return time;
  }
}

export function formatRelativeTime(date: string): string {
  try {
    const diffMs = Date.now() - new Date(date).getTime();
    const diffSeconds = Math.floor(diffMs / 1000);

    if (diffSeconds < 60) return t('time_ago.now');

    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return t('time_ago.minutes').replace('{{n}}', String(diffMinutes));

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return t('time_ago.hours').replace('{{n}}', String(diffHours));

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return t('time_ago.days').replace('{{n}}', String(diffDays));

    const diffWeeks = Math.floor(diffDays / 7);
    if (diffWeeks < 4) return t('time_ago.weeks').replace('{{n}}', String(diffWeeks));

    const diffMonths = Math.floor(diffDays / 30);
    return t('time_ago.months').replace('{{n}}', String(diffMonths));
  } catch {
    return date;
  }
}
