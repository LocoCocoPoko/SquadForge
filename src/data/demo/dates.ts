import type { DemoOpportunity } from '../../types/recruitment';

export function localDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetDate(reference: Date, days: number) {
  const date = new Date(reference);
  date.setDate(date.getDate() + days);
  return localDate(date);
}

export function daysRemaining(value: string, today = localDate()) {
  return Math.round((Date.parse(value) - Date.parse(today)) / 86_400_000);
}

export function isOpportunityClosed(
  opportunity: Pick<DemoOpportunity, 'deadline' | 'eventDate'>,
  today = localDate(),
) {
  return Boolean(
    (opportunity.deadline && opportunity.deadline < today) ||
      (opportunity.eventDate && opportunity.eventDate < today),
  );
}
