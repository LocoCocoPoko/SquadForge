import { ProfileLink } from '../profiles/ProfileLink';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Code2,
  Compass,
  Cpu,
  Globe2,
  MapPin,
  UsersRound,
  Zap,
} from 'lucide-react';
import {
  Avatar,
  Card,
  RoleSlot,
  SkillChip,
  StatusBadge,
} from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Select, Textarea } from '../../components/ui/Fields';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import {
  applicationBlockReason,
  formatDeadline,
  isRecruiting,
  openRoles,
  studentApplication,
  studentById,
  teamMembers,
  teamRoles,
} from '../../data/demo/recruitment';
import { skillCategory } from '../../data/recruitmentCatalog';
import type {
  ApplicationStatus,
  DemoState,
  Student,
  Team,
} from '../../types/recruitment';

export function ApplicationBadge({ status }: { status: ApplicationStatus }) {
  const labels = {
    pending: 'Pending',
    accepted: 'Accepted',
    rejected: 'Rejected',
    removed: 'Removed',
  };
  return (
    <span className={`application-badge application-badge--${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {labels[status]}
    </span>
  );
}

export function TeamStatus({ state, team }: { state: DemoState; team: Team }) {
  const count = openRoles(state, team.id).length;
  if (!count)
    return (
      <span className="application-badge application-badge--accepted">
        <span className="status-dot" />
        Team full
      </span>
    );
  if (!isRecruiting(state, team)) return <StatusBadge status="closed" />;
  return (
    <span className="team-open-badge">
      <span className="status-dot" />
      {count} {count === 1 ? 'opening' : 'openings'}
    </span>
  );
}

export function TeamEmblem({ team }: { team: Team }) {
  const Icon =
    team.eventType === 'Hackathon'
      ? Code2
      : team.eventType === 'Competition'
        ? Zap
        : team.eventType === 'Project'
          ? Cpu
          : Compass;
  return (
    <span
      className={`team-list-emblem team-list-emblem--${team.eventType.toLowerCase()}`}
    >
      <Icon size={23} aria-hidden="true" />
    </span>
  );
}

export function TeamMetadata({ team }: { team: Team }) {
  return (
    <div className="team-metadata">
      <span>
        {team.mode === 'Online' ? <Globe2 size={14} /> : <MapPin size={14} />}
        {team.mode}
      </span>
      <span>
        <UsersRound size={14} />
        {team.preferredDepartment === 'Any department'
          ? 'All departments'
          : `Prefers ${team.preferredDepartment}`}
      </span>
      {team.deadline && (
        <span>
          <CalendarDays size={14} />
          {formatDeadline(team.deadline)}
        </span>
      )}
    </div>
  );
}

export function TeamCard({
  team,
  onApply,
}: {
  team: Team;
  onApply: (team: Team) => void;
}) {
  const { state } = useDemo();
  const leader = studentById(state, team.leaderId);
  const members = teamMembers(state, team.id);
  const roles = teamRoles(state, team.id);
  const occupied = new Set(members.map((member) => member.roleId));
  const neededSkills = [...new Set(roles.flatMap((role) => role.skills))];
  const application = studentApplication(state, team.id, state.activeStudentId);
  const own = team.leaderId === state.activeStudentId;
  const joined = members.some(
    (member) => member.userId === state.activeStudentId,
  );
  const reason = applicationBlockReason(state, team, state.activeStudentId);
  const pending = state.applications.filter(
    (item) => item.teamId === team.id && item.status === 'pending',
  ).length;

  return (
    <Card className="recruit-team-card" data-team-id={team.id}>
      <div className="recruit-card-top">
        <TeamEmblem team={team} />
        <div className="recruit-card-name">
          <Link to={`/teams/${team.id}`}>
            <h2>{team.name}</h2>
          </Link>
          <p>{team.eventTitle}</p>
        </div>
        <TeamStatus state={state} team={team} />
      </div>
      <div className="recruit-organiser">
        <span>{team.eventType}</span>
        {team.ideaId && <span>From Idea-to-Team</span>}
        {team.organiser && <span>{team.organiser}</span>}
      </div>
      <p className="recruit-card-description">{team.description}</p>
      <TeamMetadata team={team} />
      <div className="recruit-card-roles">
        <div className="recruit-role-heading">
          <h3>Team roles</h3>
          <span>
            {members.length}/{team.maximumSize} filled
          </span>
        </div>
        <div className="recruit-role-list">
          {roles.map((role) => (
            <RoleSlot
              key={role.id}
              name={role.name}
              filled={occupied.has(role.id)}
            />
          ))}
        </div>
      </div>
      <div className="chip-row recruit-skills">
        {neededSkills.map((skill) => (
          <SkillChip key={skill} category={skillCategory(skill)}>
            {skill}
          </SkillChip>
        ))}
      </div>
      <div className="recruit-card-footer">
        <div className="recruit-leader">
          <Avatar name={leader.name} className="recruit-leader-avatar" />
          <div>
            <strong>
              <ProfileLink student={leader} />
            </strong>
            <span>{leader.department} · Team leader</span>
          </div>
        </div>
        <div className="recruit-card-actions">
          {application && <ApplicationBadge status={application.status} />}
          {own ? (
            <Link className="button button--primary" to={`/teams/${team.id}`}>
              Manage team
              {pending > 0 && <span className="pending-count">{pending}</span>}
            </Link>
          ) : (
            <>
              <Link
                className="button button--secondary"
                to={`/teams/${team.id}`}
              >
                View team <ArrowRight size={14} />
              </Link>
              {!application && !joined && (
                <Button
                  disabled={!!reason}
                  onClick={() => onApply(team)}
                  title={reason}
                >
                  {reason
                    ? openRoles(state, team.id).length
                      ? reason === 'Recruitment has ended.'
                        ? 'Closed'
                        : 'Not eligible'
                      : 'Team full'
                    : 'Apply'}
                </Button>
              )}
              {joined && !application && (
                <span className="application-badge application-badge--accepted">
                  Team member
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

export function ApplyModal({
  team,
  initialRoleId,
  onClose,
}: {
  team: Team;
  initialRoleId?: string;
  onClose: () => void;
}) {
  const { state, apply } = useDemo();
  const notify = useToast();
  const [roleId, setRoleId] = useState(initialRoleId ?? '');
  const [introduction, setIntroduction] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const roles = openRoles(state, team.id);
  const role = roles.find((item) => item.id === roleId);
  const reason = applicationBlockReason(state, team, state.activeStudentId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (saving || !role || reason) return;
    setSaving(true);
    setError('');
    try {
      await apply(team.id, role.id, introduction);
      notify({
        title: 'Application submitted',
        description: `Your application to ${team.name} is pending review.`,
      });
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to submit application.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={`Apply to ${team.name}`}
      description={team.eventTitle}
      onClose={saving ? () => {} : onClose}
      className="recruitment-modal"
    >
      <form className="recruitment-form" noValidate onSubmit={submit}>
        <Select
          required
          label="Choose an open role"
          value={roleId}
          onChange={(event) => setRoleId(event.target.value)}
          error={attempted && !role ? 'Select an available role.' : undefined}
          disabled={!!reason}
        >
          <option value="">Select a role</option>
          {roles.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
        {role && (
          <div className="apply-role-summary">
            <strong>Skills needed</strong>
            <div className="chip-row">
              {role.skills.map((skill) => (
                <SkillChip key={skill} category={skillCategory(skill)}>
                  {skill}
                </SkillChip>
              ))}
            </div>
          </div>
        )}
        <Textarea
          label="Introduce yourself (optional)"
          rows={4}
          maxLength={500}
          value={introduction}
          onChange={(event) => setIntroduction(event.target.value)}
          placeholder="Share why you're interested and what you can contribute."
          hint={`${introduction.length}/500 characters`}
        />
        {(error || reason) && (
          <p className="recruitment-error" role="alert">
            {error || reason}
          </p>
        )}
        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving} disabled={!!reason}>
            Submit application
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function StudentProfileModal({
  student,
  onClose,
}: {
  student: Student;
  onClose: () => void;
}) {
  const { mode } = useDemo();
  return (
    <Modal
      open
      title="Student profile"
      description={
        mode === 'demo' ? 'Fictional demo student' : 'Verified email account'
      }
      onClose={onClose}
    >
      <div className="applicant-profile">
        <div className="applicant-profile-header">
          <Avatar name={student.name} className="applicant-profile-avatar" />
          <div>
            <h3>{student.name}</h3>
            <p>
              {student.department} · Year {student.year}
            </p>
          </div>
        </div>
        <p>{student.bio}</p>
        <div>
          <h4>Skills</h4>
          <div className="chip-row">
            {student.skills.map((skill) => (
              <SkillChip key={skill} category={skillCategory(skill)}>
                {skill}
              </SkillChip>
            ))}
          </div>
        </div>
        <div>
          <h4>Preferred roles</h4>
          <p>{student.preferredRoles.join(', ') || 'Not specified'}</p>
        </div>
        <div>
          <h4>Interests</h4>
          <p>{student.interests.join(', ') || 'Not specified'}</p>
        </div>
        <div>
          <h4>Availability</h4>
          <p>{student.availability}</p>
        </div>
        <div className="modal-actions">
          <Link
            className="button button--primary"
            to={`/profile/${student.id}`}
            onClick={onClose}
          >
            View full profile
          </Link>
          <Button variant="secondary" onClick={onClose}>
            Close profile
          </Button>
        </div>
      </div>
    </Modal>
  );
}
