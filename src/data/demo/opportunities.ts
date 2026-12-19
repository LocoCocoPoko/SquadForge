import type { DemoOpportunity, DemoState } from '../../types/recruitment';
import { daysRemaining, isOpportunityClosed, localDate } from './dates';
import { isRecruiting } from './recruitment';

export function recruitingTeamsForOpportunity(
  state: DemoState,
  opportunityId: string,
) {
  return state.teams.filter(
    (team) => team.opportunityId === opportunityId && isRecruiting(state, team),
  );
}

export function isOpportunitySaved(state: DemoState, opportunityId: string) {
  return state.savedOpportunities.some(
    (item) =>
      item.opportunityId === opportunityId &&
      item.userId === state.activeStudentId,
  );
}

export function deadlineLabel(
  opportunity: DemoOpportunity,
  today = localDate(),
) {
  if (isOpportunityClosed(opportunity, today))
    return { text: 'Registration closed', tone: 'closed' };
  if (!opportunity.deadline)
    return { text: 'No fixed deadline', tone: 'neutral' };
  const days = daysRemaining(opportunity.deadline, today);
  return {
    text:
      days === 0
        ? 'Closes today'
        : `${days} ${days === 1 ? 'day' : 'days'} left`,
    tone: days <= 7 ? 'urgent' : 'open',
  };
}

export function matchesDateFilter(
  opportunity: DemoOpportunity,
  filter: string,
  today = localDate(),
) {
  if (!filter) return true;
  if (filter === 'unscheduled') return !opportunity.eventDate;
  if (!opportunity.eventDate) return false;
  const days = daysRemaining(opportunity.eventDate, today);
  if (filter === 'past') return days < 0;
  if (filter === 'upcoming') return days >= 0;
  return days >= 0 && days <= Number(filter);
}

export function matchesDeadlineFilter(
  opportunity: DemoOpportunity,
  filter: string,
  today = localDate(),
) {
  if (!filter) return true;
  const closed = isOpportunityClosed(opportunity, today);
  if (filter === 'closed') return closed;
  if (filter === 'open') return !closed;
  if (filter === 'none') return !opportunity.deadline && !closed;
  if (!opportunity.deadline || closed) return false;
  const days = daysRemaining(opportunity.deadline, today);
  return days >= 0 && days <= Number(filter);
}

export function compareClosingSoon(
  a: DemoOpportunity,
  b: DemoOpportunity,
  today = localDate(),
) {
  const closedA = isOpportunityClosed(a, today);
  const closedB = isOpportunityClosed(b, today);
  if (closedA !== closedB) return closedA ? 1 : -1;
  return (
    (a.deadline ?? '9999-12-31').localeCompare(b.deadline ?? '9999-12-31') ||
    b.createdAt.localeCompare(a.createdAt)
  );
}
