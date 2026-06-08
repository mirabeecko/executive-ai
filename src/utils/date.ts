import { format, addDays, startOfDay, isBefore, isAfter, isToday, isTomorrow, differenceInDays } from 'date-fns';
import { cs } from 'date-fns/locale';

export function formatCzechDate(date: Date | string): string {
  return format(new Date(date), 'd. MMMM yyyy', { locale: cs });
}

export function formatCzechDateTime(date: Date | string): string {
  return format(new Date(date), 'd. M. yyyy HH:mm', { locale: cs });
}

export function relativeDay(date: Date | string): string {
  const d = new Date(date);
  if (isToday(d)) return 'dnes';
  if (isTomorrow(d)) return 'zítra';
  const diff = differenceInDays(d, new Date());
  if (diff < 0) return `před ${Math.abs(diff)} dny`;
  if (diff <= 7) return `za ${diff} dny`;
  return formatCzechDate(d);
}

export function isOverdue(date: Date | string): boolean {
  return isBefore(new Date(date), startOfDay(new Date()));
}

export function daysUntil(date: Date | string): number {
  return differenceInDays(new Date(date), new Date());
}

export function getUpcomingDate(days: number): Date {
  return addDays(new Date(), days);
}
