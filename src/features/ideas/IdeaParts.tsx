import { ProfileLink } from '../profiles/ProfileLink';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Code2,
  Cpu,
  Database,
  Feather,
  FlaskConical,
  Globe2,
  Leaf,
  Lightbulb,
  MapPin,
  UsersRound,
} from 'lucide-react';
import { Avatar, Card, SkillChip } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import {
  ideaInterestCount,
  studentIdeaInterest,
  teamForIdea,
} from '../../data/demo/ideas';
import { studentById } from '../../data/demo/recruitment';
import { skillCategory } from '../../data/recruitmentCatalog';
import type {
  Idea,
  IdeaCategory,
  IdeaInterestStatus,
} from '../../types/recruitment';

const categoryIcons: Record<IdeaCategory, typeof Lightbulb> = {
  'Web & Apps': Code2,
  'AI & Data': Database,
  'Hardware & IoT': Cpu,
  Design: Feather,
  Sustainability: Leaf,
  'Campus & Community': UsersRound,
  Research: FlaskConical,
  Other: Lightbulb,
};

export function IdeaEmblem({ idea }: { idea: Idea }) {
  const Icon = categoryIcons[idea.category];
  const tone =
    idea.category === 'Sustainability'
      ? 'green'
      : idea.category === 'Design'
        ? 'rose'
        : idea.category === 'Hardware & IoT'
          ? 'blue'
          : idea.category === 'AI & Data'
            ? 'amber'
            : 'indigo';
  return (
    <span className={`idea-emblem idea-emblem--${tone}`}>
      <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
}

export function IdeaStatusBadge({ idea }: { idea: Idea }) {
  const text =
    idea.status === 'open'
      ? 'Open for collaborators'
      : idea.status === 'closed'
        ? 'Closed'
        : 'Team formed';
  return (
    <span className={`idea-status idea-status--${idea.status}`}>
      <span className="status-dot" aria-hidden="true" />
      {text}
    </span>
  );
}

export function InterestBadge({ status }: { status: IdeaInterestStatus }) {
  const labels = {
    interested: 'Interested',
    accepted: 'Selected',
    declined: 'Not selected',
    withdrawn: 'Withdrawn',
    removed: 'Removed from team',
  };
  return (
    <span className={`idea-interest-badge idea-interest-badge--${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {labels[status]}
    </span>
  );
}

export function IdeaSkills({ idea }: { idea: Idea }) {
  return (
    <div className="chip-row idea-skills">
      {idea.skills.map((skill) => (
        <SkillChip key={skill} category={skillCategory(skill)}>
          {skill}
        </SkillChip>
      ))}
    </div>
  );
}

export function IdeaTopics({ idea }: { idea: Idea }) {
  return (
    <div className="idea-topics">
      {idea.interests.map((topic) => (
        <span key={topic} className="idea-topic-tag">
          {topic}
        </span>
      ))}
    </div>
  );
}

export function IdeaCounts({ idea }: { idea: Idea }) {
  const { state } = useDemo();
  const count = ideaInterestCount(state, idea.id);
  return (
    <div className="idea-counts">
      <span>
        <UsersRound size={15} aria-hidden="true" />
        <strong>{count}</strong>{' '}
        {idea.status === 'formed' ? 'selected' : 'interested'}
      </span>
      <span>
        <UsersRound size={15} aria-hidden="true" />
        <strong>{idea.desiredTeamSize}</strong> team size
      </span>
      <span>
        {idea.mode === 'Online' ? (
          <Globe2 size={15} aria-hidden="true" />
        ) : (
          <MapPin size={15} aria-hidden="true" />
        )}
        {idea.mode}
      </span>
    </div>
  );
}

export function InterestAction({ idea }: { idea: Idea }) {
  const { state, expressInterest, withdrawInterest } = useDemo();
  const notify = useToast();
  const [saving, setSaving] = useState(false);
  const interest = studentIdeaInterest(state, idea.id, state.activeStudentId);

  async function register(withdraw: boolean) {
    if (saving) return;
    setSaving(true);
    try {
      if (withdraw) await withdrawInterest(idea.id);
      else await expressInterest(idea.id);
      notify({
        title: withdraw ? 'Interest withdrawn' : 'Interest registered',
        description: withdraw
          ? idea.title
          : 'The idea creator can review your profile.',
      });
    } catch (cause) {
      notify({
        title: 'Unable to update interest',
        description: cause instanceof Error ? cause.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  if (idea.creatorId === state.activeStudentId) return null;
  if (interest?.status === 'interested')
    return (
      <>
        <InterestBadge status="interested" />
        <Button
          variant="secondary"
          loading={saving}
          onClick={() => register(true)}
        >
          Withdraw interest
        </Button>
      </>
    );
  if (interest?.status === 'accepted' || interest?.status === 'declined')
    return <InterestBadge status={interest.status} />;
  if (idea.status !== 'open')
    return interest ? <InterestBadge status={interest.status} /> : null;
  return (
    <Button
      className="idea-interest-action"
      icon={<Check size={16} aria-hidden="true" />}
      loading={saving}
      onClick={() => register(false)}
    >
      I'm Interested
    </Button>
  );
}

export function IdeaCard({ idea }: { idea: Idea }) {
  const { state } = useDemo();
  const creator = studentById(state, idea.creatorId);
  const own = idea.creatorId === state.activeStudentId;
  const team = teamForIdea(state, idea.id);
  return (
    <Card className="idea-card" data-idea-id={idea.id}>
      <div className="idea-card-top">
        <IdeaEmblem idea={idea} />
        <div>
          <Link to={`/ideas/${idea.id}`}>
            <h2>{idea.title}</h2>
          </Link>
          <p>
            {idea.category} · {idea.kind}
          </p>
        </div>
        <IdeaStatusBadge idea={idea} />
      </div>
      <p className="idea-card-description">{idea.description}</p>
      <div className="idea-card-skills">
        <h3>Skills needed</h3>
        <IdeaSkills idea={idea} />
      </div>
      <div className="idea-card-collaborators">
        <h3>Looking for</h3>
        <p>{idea.collaborators}</p>
      </div>
      <IdeaTopics idea={idea} />
      <IdeaCounts idea={idea} />
      <div className="idea-card-footer">
        <div className="idea-creator">
          <Avatar name={creator.name} />
          <div>
            <strong>
              <ProfileLink student={creator} />
            </strong>
            <span>
              {creator.department} · Year {creator.year}
            </span>
          </div>
        </div>
        <div className="idea-card-actions">
          {team && (
            <Link className="button button--secondary" to={`/teams/${team.id}`}>
              View team <ArrowRight size={14} />
            </Link>
          )}
          {own ? (
            <Link className="button button--primary" to={`/ideas/${idea.id}`}>
              Manage idea <ArrowRight size={14} />
            </Link>
          ) : (
            <>
              <Link
                className="button button--secondary"
                to={`/ideas/${idea.id}`}
              >
                View idea <ArrowRight size={14} />
              </Link>
              <InterestAction idea={idea} />
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
