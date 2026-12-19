import type { HTMLAttributes, ReactNode } from 'react';
import { Check, CircleDashed, SearchX } from 'lucide-react';

export function Card({
  className = '',
  ...props
}: HTMLAttributes<HTMLElement>) {
  return <section {...props} className={`card ${className}`} />;
}

export type SkillCategory =
  | 'frontend'
  | 'backend'
  | 'design'
  | 'database'
  | 'other';

export function SkillChip({
  children,
  category = 'other',
}: {
  children: ReactNode;
  category?: SkillCategory;
}) {
  return (
    <span className={`skill-chip skill-chip--${category}`}>
      <span className="skill-dot" aria-hidden="true" />
      {children}
    </span>
  );
}

export function FilterChip({
  children,
  active,
  onClick,
}: {
  children: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`filter-chip ${active ? 'filter-chip--active' : ''}`}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export type Status = 'open' | 'filled' | 'pending' | 'closed' | 'online';
const statusLabels: Record<Status, string> = {
  open: 'Open',
  filled: 'Filled',
  pending: 'Pending',
  closed: 'Closed',
  online: 'Online',
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`status-badge status-badge--${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {statusLabels[status]}
    </span>
  );
}

export function Avatar({
  name,
  tone = 'indigo',
  className = '',
}: {
  name: string;
  tone?: 'indigo' | 'rose' | 'teal' | 'amber';
  className?: string;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return (
    <span
      className={`avatar avatar--${tone} ${className}`}
      role="img"
      aria-label={name}
    >
      {initials || '?'}
    </span>
  );
}

export function RoleSlot({
  name,
  skill,
  filled,
}: {
  name: string;
  skill?: string;
  filled: boolean;
}) {
  return (
    <div className="role-slot">
      <span className={`role-icon ${filled ? 'role-icon--filled' : ''}`}>
        {filled ? <Check size={16} /> : <CircleDashed size={17} />}
      </span>
      <div className="min-w-0">
        <span className="role-name">{name}</span>
        {skill && <p className="role-skill">{skill}</p>}
      </div>
      <StatusBadge status={filled ? 'filled' : 'open'} />
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  label = 'Team completion',
}: {
  value: number;
  max: number;
  label?: string;
}) {
  const percent =
    max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return (
    <div className="progress">
      <div className="progress-label">
        <span>{label}</span>
        <strong>{percent}%</strong>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon = <SearchX size={24} />,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon}</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function LoadingSkeleton({
  label = 'Loading content',
}: {
  label?: string;
}) {
  return (
    <div className="skeleton-group" role="status" aria-label={label}>
      <div className="skeleton skeleton-heading" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-short" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
