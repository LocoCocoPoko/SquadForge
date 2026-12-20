import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CalendarDays,
  Clock3,
  Code2,
  ExternalLink,
  FolderKanban,
  Globe2,
  MapPin,
  Trophy,
  UsersRound,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, SkillChip } from '../../components/ui/Display';
import { useToast } from '../../components/ui/Toast';
import { useOpportunityAccess } from './PublicOpportunities';
import { bookmarkSignIn, opportunitySignIn } from './opportunityNavigation';
import { isOpportunityClosed } from '../../data/demo/dates';
import {
  formatDeadline,
  opportunityEligibilityReason,
  studentById,
} from '../../data/demo/recruitment';
import {
  deadlineLabel,
  isOpportunitySaved,
  recruitingTeamsForOpportunity,
} from '../../data/demo/opportunities';
import { skillCategory } from '../../data/recruitmentCatalog';
import type { DemoOpportunity, EventType } from '../../types/recruitment';

export const categoryIcons = {
  Hackathon: Code2,
  Competition: Trophy,
  Workshop: BookOpen,
  Project: FolderKanban,
  Other: CalendarDays,
};

export const categoryLabels: Record<EventType, string> = {
  Hackathon: 'Hackathons',
  Competition: 'Competitions',
  Workshop: 'Workshops',
  Project: 'Projects',
  Other: 'Other events',
};

export function OpportunityEmblem({
  opportunity,
}: {
  opportunity: DemoOpportunity;
}) {
  const Icon = categoryIcons[opportunity.eventType];
  return (
    <span
      className={`opportunity-emblem opportunity-emblem--${opportunity.eventType.toLowerCase()}`}
    >
      <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
}

export function BookmarkButton({
  opportunity,
}: {
  opportunity: DemoOpportunity;
}) {
  const { workspace } = useOpportunityAccess();
  const navigate = useNavigate();
  const notify = useToast();
  const [saving, setSaving] = useState(false);
  const saved = Boolean(workspace && isOpportunitySaved(workspace.state, opportunity.id));

  async function toggle() {
    if (saving) return;
    if (!workspace) {
      navigate(bookmarkSignIn(opportunity.id));
      return;
    }
    setSaving(true);
    try {
      await workspace.saveOpportunity(opportunity.id, !saved);
      notify({
        title: saved ? 'Bookmark removed' : 'Opportunity saved',
        description: opportunity.title,
      });
    } catch (cause) {
      notify({
        title: 'Unable to update bookmark',
        description: cause instanceof Error ? cause.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Button
      variant="secondary"
      className={`opportunity-bookmark ${saved ? 'opportunity-bookmark--saved' : ''}`}
      loading={saving}
      aria-pressed={saved}
      aria-label={`${saved ? 'Remove bookmark for' : 'Save'} ${opportunity.title}`}
      icon={
        <Bookmark
          size={17}
          fill={saved ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      }
      onClick={toggle}
    >
      {saved ? 'Saved' : 'Save'}
    </Button>
  );
}

export function DeadlineBadge({
  opportunity,
}: {
  opportunity: DemoOpportunity;
}) {
  const { text, tone } = deadlineLabel(opportunity);
  return (
    <span
      className={`opportunity-deadline-badge opportunity-deadline-badge--${tone}`}
    >
      <Clock3 size={13} aria-hidden="true" />
      {text}
    </span>
  );
}

export function RecruitingLink({
  opportunity,
}: {
  opportunity: DemoOpportunity;
}) {
  const { workspace } = useOpportunityAccess();
  const count = workspace ? recruitingTeamsForOpportunity(workspace.state, opportunity.id).length : null;
  return (
    <Link
      className="opportunity-recruiting-link"
      to={`/open-slots?opportunity=${encodeURIComponent(opportunity.id)}`}
    >
      <UsersRound size={15} aria-hidden="true" />
      {count === null ? 'Sign in to view teams' : <><strong>{count}</strong>{' '}{count === 1 ? 'team recruiting' : 'teams recruiting'}{' '}</>}
      <ArrowRight size={13} aria-hidden="true" />
    </Link>
  );
}

export function RegistrationAction({
  opportunity,
}: {
  opportunity: DemoOpportunity;
}) {
  if (!opportunity.registrationUrl)
    return (
      <span className="registration-unavailable">
        {opportunity.isSample
          ? 'Sample event · Registration unavailable'
          : 'Registration link unavailable'}
      </span>
    );
  return (
    <a
      className="opportunity-registration-link"
      href={opportunity.registrationUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      Official registration <ExternalLink size={14} aria-hidden="true" />
    </a>
  );
}

export function OpportunityMeta({
  opportunity,
}: {
  opportunity: DemoOpportunity;
}) {
  return (
    <div className="opportunity-meta">
      <span>
        <UsersRound size={15} aria-hidden="true" />
        {opportunity.minSize === opportunity.maxSize
          ? opportunity.minSize
          : `${opportunity.minSize}–${opportunity.maxSize}`}{' '}
        students
      </span>
      <span>
        {opportunity.mode === 'Online' ? (
          <Globe2 size={15} aria-hidden="true" />
        ) : (
          <MapPin size={15} aria-hidden="true" />
        )}
        {opportunity.mode}
        {opportunity.location ? ` · ${opportunity.location}` : ''}
      </span>
      <span>
        <CalendarDays size={15} aria-hidden="true" />
        {opportunity.eventDate
          ? formatDeadline(opportunity.eventDate)
          : 'Ongoing project'}
      </span>
    </div>
  );
}

export function OpportunitySkills({
  opportunity,
}: {
  opportunity: DemoOpportunity;
}) {
  return (
    <div className="chip-row opportunity-skills">
      {opportunity.skills.map((skill) => (
        <SkillChip key={skill} category={skillCategory(skill)}>
          {skill}
        </SkillChip>
      ))}
    </div>
  );
}

export function FormTeamButton({
  opportunity,
  onForm,
}: {
  opportunity: DemoOpportunity;
  onForm: () => void;
}) {
  const closed = isOpportunityClosed(opportunity);
  const { workspace } = useOpportunityAccess();
  const navigate = useNavigate();
  const eligibility = workspace ? opportunityEligibilityReason(
    opportunity,
    studentById(workspace.state, workspace.state.activeStudentId),
  ) : undefined;
  return (
    <Button
      className="opportunity-form-button"
      icon={<UsersRound size={17} aria-hidden="true" />}
      disabled={closed || Boolean(eligibility)}
      title={
        closed ? 'Registration for this opportunity has closed.' : eligibility
      }
      onClick={() => {
        if (workspace) onForm();
        else navigate(opportunitySignIn(`/opportunities/${opportunity.id}?intent=form-team`));
      }}
    >
      {closed
        ? 'Registration closed'
        : eligibility
          ? 'Not eligible'
          : 'Form a Team for This'}
    </Button>
  );
}

export function OpportunityCard({
  opportunity,
  onForm,
}: {
  opportunity: DemoOpportunity;
  onForm: (opportunity: DemoOpportunity) => void;
}) {
  return (
    <Card className="opportunity-card" data-opportunity-id={opportunity.id}>
      <header className="opportunity-card-header">
        <OpportunityEmblem opportunity={opportunity} />
        <div className="opportunity-card-title">
          <Link to={`/opportunities/${opportunity.id}`}>
            <h2>{opportunity.title}</h2>
          </Link>
          <p>{opportunity.organiser}</p>
        </div>
        <BookmarkButton opportunity={opportunity} />
      </header>
      <div className="opportunity-card-category">
        <span className="opportunity-category-badge">
          {opportunity.eventType}
        </span>
        <span className="opportunity-eligibility">
          {opportunity.eligibility.length && opportunity.eligibility.length < 6
            ? opportunity.eligibility.join(', ')
            : 'All departments'}
        </span>
      </div>
      <p className="opportunity-description">{opportunity.description}</p>
      <OpportunityMeta opportunity={opportunity} />
      <OpportunitySkills opportunity={opportunity} />
      <div className="opportunity-card-footer">
        <div className="opportunity-card-deadline">
          <span>
            {opportunity.deadline
              ? `Deadline: ${formatDeadline(opportunity.deadline)}`
              : 'Registration deadline: flexible'}
          </span>
          <DeadlineBadge opportunity={opportunity} />
        </div>
        <RecruitingLink opportunity={opportunity} />
      </div>
      <div className="opportunity-card-actions">
        <RegistrationAction opportunity={opportunity} />
        <div>
          <Link
            className="button button--secondary"
            to={`/opportunities/${opportunity.id}`}
          >
            View details <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <FormTeamButton
            opportunity={opportunity}
            onForm={() => onForm(opportunity)}
          />
        </div>
      </div>
    </Card>
  );
}
