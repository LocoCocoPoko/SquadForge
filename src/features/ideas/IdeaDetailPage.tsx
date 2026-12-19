import { ProfileLink } from '../profiles/ProfileLink';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Pencil,
  UsersRound,
  X,
} from 'lucide-react';
import {
  Avatar,
  Card,
  EmptyState,
  ProgressBar,
  SkillChip,
} from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import { recommendTeams, teamSkillCoverage } from '../../data/demo/matching';
import {
  ideaInterestCount,
  interestsForIdea,
  studentIdeaInterest,
  teamForIdea,
} from '../../data/demo/ideas';
import {
  studentById,
  teamMembers,
  openRoles,
  isRecruiting,
} from '../../data/demo/recruitment';
import { skillCategory } from '../../data/recruitmentCatalog';
import type { IdeaInterest, Student } from '../../types/recruitment';
import { CreateTeamModal } from '../open-slots/CreateTeamModal';
import { StudentProfileModal } from '../open-slots/RecruitmentParts';
import {
  IdeaEmblem,
  IdeaSkills,
  IdeaStatusBadge,
  IdeaTopics,
  InterestAction,
  InterestBadge,
} from './IdeaParts';
import { IdeaEditorModal } from './IdeaEditorModal';
import './ideas.css';

export function IdeaDetailPage() {
  const { ideaId } = useParams();
  const { state, setIdeaStatus, declineInterest } = useDemo();
  const notify = useToast();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [forming, setForming] = useState(false);
  const [profile, setProfile] = useState<Student | null>(null);
  const [decision, setDecision] = useState<
    { type: 'close' } | { type: 'decline'; interest: IdeaInterest } | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const idea = state.ideas.find((item) => item.id === ideaId);
  if (!idea)
    return (
      <Card className="idea-not-found">
        <EmptyState
          title="Idea not found"
          description="This idea is unavailable in the current workspace."
          action={
            <Link to="/ideas" className="button button--primary">
              Browse ideas
            </Link>
          }
        />
      </Card>
    );

  const creator = studentById(state, idea.creatorId);
  const own = idea.creatorId === state.activeStudentId;
  const team = teamForIdea(state, idea.id);
  const teamCoverage = team ? teamSkillCoverage(state, team.id) : [];
  const teamMatch = team
    ? recommendTeams(state, state.activeStudentId, [team])[0]
    : undefined;
  const ownInterest = studentIdeaInterest(
    state,
    idea.id,
    state.activeStudentId,
  );
  const interests = own ? interestsForIdea(state, idea.id) : [];
  const pending = interests.filter((item) => item.status === 'interested');
  const history = interests.filter((item) => item.status !== 'interested');

  async function confirmDecision() {
    if (!idea || !decision || saving) return;
    setSaving(true);
    setError('');
    try {
      if (decision.type === 'close') {
        await setIdeaStatus(idea.id, 'closed');
        notify({
          title: 'Idea closed',
          description: 'New expressions of interest are paused.',
        });
      } else {
        await declineInterest(idea.id, decision.interest.id);
        notify({
          title: 'Interest declined',
          description: 'The student can see their updated status.',
        });
      }
      setDecision(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to update the idea.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function reopen() {
    if (!idea || saving) return;
    setSaving(true);
    try {
      await setIdeaStatus(idea.id, 'open');
      notify({
        title: 'Idea reopened',
        description: 'Students can express interest again.',
      });
    } catch (cause) {
      notify({
        title: 'Unable to reopen idea',
        description: cause instanceof Error ? cause.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  function interestRow(interest: IdeaInterest) {
    const student = studentById(state, interest.userId);
    return (
      <article
        className="idea-interest-row"
        key={interest.id}
        data-interest-id={interest.id}
      >
        <div className="idea-interest-row-header">
          <Avatar name={student.name} />
          <div>
            <strong>
              <ProfileLink student={student} />
            </strong>
            <span>
              {student.department} · Year {student.year}
            </span>
          </div>
          <InterestBadge status={interest.status} />
        </div>
        <p>{student.bio}</p>
        <div className="chip-row idea-student-skills">
          {student.skills.map((skill) => (
            <SkillChip key={skill} category={skillCategory(skill)}>
              {skill}
            </SkillChip>
          ))}
        </div>
        {interest.resolution && (
          <p className="idea-interest-resolution">{interest.resolution}</p>
        )}
        <div className="idea-interest-row-actions">
          <Button variant="secondary" onClick={() => setProfile(student)}>
            View profile
          </Button>
          {interest.status === 'interested' && (
            <Button
              variant="secondary"
              icon={<X size={14} />}
              onClick={() => {
                setError('');
                setDecision({ type: 'decline', interest });
              }}
            >
              Decline interest
            </Button>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="idea-detail-page">
      <Link className="idea-back" to="/ideas">
        <ArrowLeft size={17} /> Back to ideas
      </Link>
      <header className="idea-detail-heading">
        <div className="idea-detail-title">
          <IdeaEmblem idea={idea} />
          <div>
            <div className="idea-detail-badges">
              <span className="idea-category-badge">{idea.category}</span>
              <span className="idea-category-badge">{idea.kind}</span>
              <IdeaStatusBadge idea={idea} />
            </div>
            <h1>{idea.title}</h1>
            <p>
              Posted by {creator.name} · {creator.department}
            </p>
          </div>
        </div>
        <div className="idea-detail-actions">
          {own ? (
            <>
              {idea.status !== 'formed' && (
                <Button
                  variant="secondary"
                  icon={<Pencil size={16} />}
                  onClick={() => setEditing(true)}
                >
                  Edit idea
                </Button>
              )}
              {idea.status === 'open' && (
                <>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setError('');
                      setDecision({ type: 'close' });
                    }}
                  >
                    Close idea
                  </Button>
                  <Button
                    icon={<UsersRound size={17} />}
                    onClick={() => setForming(true)}
                  >
                    Form a Team
                  </Button>
                </>
              )}
              {idea.status === 'closed' && (
                <Button loading={saving} onClick={reopen}>
                  Reopen idea
                </Button>
              )}
            </>
          ) : (
            <InterestAction idea={idea} />
          )}
          {team && (
            <Link className="button button--primary" to={`/teams/${team.id}`}>
              View linked team <ArrowRight size={15} />
            </Link>
          )}
        </div>
      </header>
      <div className="idea-detail-grid">
        <div className="idea-detail-main">
          <Card className="idea-about">
            <h2>About the idea</h2>
            <p>{idea.description}</p>
            <div className="idea-about-section">
              <h3>Looking for collaborators</h3>
              <p>{idea.collaborators}</p>
            </div>
            <div className="idea-about-section">
              <h3>Required skills</h3>
              <IdeaSkills idea={idea} />
            </div>
            <div className="idea-about-section">
              <h3>Interests</h3>
              <IdeaTopics idea={idea} />
            </div>
          </Card>
          {own && (
            <Card className="idea-interested-card">
              <div className="idea-section-header">
                <div>
                  <h2>Interested students</h2>
                  <p>
                    Review profiles and select collaborators when you form your
                    team.
                  </p>
                </div>
                <span className="idea-pending-count">
                  {pending.length} pending
                </span>
              </div>
              {pending.length ? (
                <div className="idea-interest-list">
                  {pending.map(interestRow)}
                </div>
              ) : (
                <EmptyState
                  icon={<UsersRound size={24} />}
                  title="No pending interest"
                  description={
                    idea.status === 'formed'
                      ? 'All expressions of interest have been resolved.'
                      : 'When students express interest, their profiles will appear here.'
                  }
                />
              )}
              {history.length > 0 && (
                <div className="idea-interest-history">
                  <h3>Interest history</h3>
                  <div className="idea-interest-list">
                    {history.map(interestRow)}
                  </div>
                </div>
              )}
            </Card>
          )}
          {!own && ownInterest && (
            <Card className="idea-own-interest">
              <div className="idea-section-header">
                <h2>Your interest</h2>
                <InterestBadge status={ownInterest.status} />
              </div>
              <p>
                {ownInterest.status === 'interested'
                  ? 'The creator can review your profile and select collaborators when forming a team.'
                  : ownInterest.status === 'accepted'
                    ? 'You have joined the linked team.'
                    : (ownInterest.resolution ??
                      'Your expression of interest has been updated.')}
              </p>
              {(ownInterest.status === 'declined' ||
                ownInterest.status === 'removed') &&
                team &&
                isRecruiting(state, team) && (
                  <Link
                    className="button button--secondary"
                    to={`/teams/${team.id}`}
                  >
                    Explore remaining roles <ArrowRight size={15} />
                  </Link>
                )}
            </Card>
          )}
        </div>
        <aside className="idea-detail-side">
          <Card className="idea-overview">
            <h2>Idea overview</h2>
            <div className="idea-overview-stats">
              <div>
                <strong>{ideaInterestCount(state, idea.id)}</strong>
                <span>
                  {idea.status === 'formed'
                    ? 'Selected collaborators'
                    : 'Interested students'}
                </span>
              </div>
              <div>
                <strong>{idea.desiredTeamSize}</strong>
                <span>Desired team size</span>
              </div>
            </div>
            <p className="idea-mode-line">{idea.mode} collaboration</p>
            {!own && !ownInterest && idea.status === 'open' && (
              <p className="idea-mode-line">
                Express interest to let the creator consider your profile when
                forming a team.
              </p>
            )}
            <div className="idea-overview-creator">
              <h3>Idea creator</h3>
              <div>
                <Avatar name={creator.name} />
                <div>
                  <strong>
                    <ProfileLink student={creator} />
                  </strong>
                  <p>
                    {creator.department} · Year {creator.year}
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => setProfile(creator)}
              >
                View profile
              </Button>
            </div>
          </Card>
          {team && (
            <Card className="idea-linked-team">
              <div className="idea-section-header">
                <div>
                  <h2>Linked team</h2>
                  <p>{team.name}</p>
                </div>
                <span className="idea-linked-icon">
                  <Check size={20} />
                </span>
              </div>
              <ProgressBar
                value={teamMembers(state, team.id).length}
                max={team.maximumSize}
                label={`${teamMembers(state, team.id).length} of ${team.maximumSize} positions filled`}
              />
              <p className="linked-skill-coverage">
                {teamCoverage.filter((item) => item.members.length).length}/
                {teamCoverage.length} required skills covered
              </p>
              {teamMatch && (
                <p className="linked-skill-coverage">
                  {teamMatch.score}/100 match for {teamMatch.role.name}
                </p>
              )}
              <p>
                {isRecruiting(state, team)
                  ? `${openRoles(state, team.id).length} ${openRoles(state, team.id).length === 1 ? 'position' : 'positions'} available in Open Slot.`
                  : openRoles(state, team.id).length === 0
                    ? 'All team positions are filled.'
                    : 'Team recruitment is closed.'}
              </p>
              <Link
                className="button button--primary w-full"
                to={`/teams/${team.id}`}
              >
                View team <ArrowRight size={15} />
              </Link>
            </Card>
          )}
        </aside>
      </div>
      {editing && (
        <IdeaEditorModal
          idea={idea}
          onClose={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      )}
      {forming && (
        <CreateTeamModal
          initialIdeaId={idea.id}
          onClose={() => setForming(false)}
          onCreated={(created) => {
            setForming(false);
            navigate(`/teams/${created.id}`);
          }}
        />
      )}
      {profile && (
        <StudentProfileModal
          student={profile}
          onClose={() => setProfile(null)}
        />
      )}
      {decision && (
        <Modal
          open
          title={
            decision.type === 'close'
              ? 'Close this idea?'
              : 'Decline this interest?'
          }
          description={
            decision.type === 'close'
              ? 'New students will no longer be able to express interest. You can reopen the idea later.'
              : `Decline interest from ${studentById(state, decision.interest.userId).name}? Their profile will remain in the interest history.`
          }
          onClose={() => {
            if (!saving) setDecision(null);
          }}
        >
          {error && (
            <p className="idea-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => setDecision(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" loading={saving} onClick={confirmDecision}>
              {decision.type === 'close' ? 'Close idea' : 'Decline interest'}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
