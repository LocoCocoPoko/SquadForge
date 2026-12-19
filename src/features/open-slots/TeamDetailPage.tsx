import { ProfileLink } from '../profiles/ProfileLink';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ClipboardList,
  UserMinus,
  UsersRound,
  X,
} from 'lucide-react';
import {
  Avatar,
  Card,
  EmptyState,
  ProgressBar,
  RoleSlot,
  SkillChip,
} from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import {
  applicationBlockReason,
  openRoles,
  roleById,
  studentApplication,
  studentById,
  teamMembers,
  teamRoles,
} from '../../data/demo/recruitment';
import { skillCategory } from '../../data/recruitmentCatalog';
import type { Application, Student } from '../../types/recruitment';
import {
  ApplicationBadge,
  ApplyModal,
  StudentProfileModal,
  TeamEmblem,
  TeamMetadata,
  TeamStatus,
} from './RecruitmentParts';
import './open-slots.css';
import {
  ApplicantMatch,
  RecommendedStudents,
  TeamSkillDashboard,
  YourTeamMatch,
} from '../matching/MatchingPanels';

export function TeamDetailPage() {
  const { teamId } = useParams();
  const { state, decide, removeMember } = useDemo();
  const notify = useToast();
  const [applyRoleId, setApplyRoleId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Student | null>(null);
  const [decision, setDecision] = useState<{
    application: Application;
    status: 'accepted' | 'rejected';
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [decisionError, setDecisionError] = useState('');
  const [removal, setRemoval] = useState<Student | null>(null);
  const [removalError, setRemovalError] = useState('');
  const team = state.teams.find((item) => item.id === teamId);

  if (!team)
    return (
      <Card className="team-not-found">
        <EmptyState
          title="Team not found"
          description="This team is unavailable in the current workspace."
          action={
            <Link to="/open-slots" className="button button--primary">
              Browse teams
            </Link>
          }
        />
      </Card>
    );

  const leader = studentById(state, team.leaderId);
  const roles = teamRoles(state, team.id);
  const members = teamMembers(state, team.id);
  const availableRoles = openRoles(state, team.id);
  const isLeader = team.leaderId === state.activeStudentId;
  const isMember = members.some(
    (member) => member.userId === state.activeStudentId,
  );
  const myApplication = studentApplication(
    state,
    team.id,
    state.activeStudentId,
  );
  const blockReason = applicationBlockReason(
    state,
    team,
    state.activeStudentId,
  );
  const leaderApplications = isLeader
    ? state.applications.filter((application) => application.teamId === team.id)
    : [];
  const pending = leaderApplications.filter(
    (application) => application.status === 'pending',
  );
  const resolved = leaderApplications.filter(
    (application) => application.status !== 'pending',
  );

  async function confirmDecision() {
    if (!decision || saving) return;
    setSaving(true);
    setDecisionError('');
    try {
      await decide(decision.application.id, decision.status);
      notify({
        title:
          decision.status === 'accepted'
            ? 'Application accepted'
            : 'Application rejected',
        description:
          decision.status === 'accepted'
            ? 'Team membership and role availability have been updated.'
            : 'The applicant can see their updated status.',
      });
      setDecision(null);
    } catch (cause) {
      setDecisionError(
        cause instanceof Error
          ? cause.message
          : 'Unable to update the application.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmRemoval() {
    if (!removal || saving) return;
    setSaving(true);
    setRemovalError('');
    try {
      await removeMember(team!.id, removal.id);
      setRemoval(null);
      notify({
        title: 'Team member removed',
        description: 'The role is vacant and skill coverage has been updated.',
      });
    } catch (cause) {
      setRemovalError(
        cause instanceof Error ? cause.message : 'Unable to remove the member.',
      );
    } finally {
      setSaving(false);
    }
  }

  function applicationRow(application: Application) {
    const student = studentById(state, application.applicantId);
    const role = roleById(state, application.roleId);
    return (
      <article
        key={application.id}
        className="leader-application"
        data-application-id={application.id}
      >
        <div className="leader-application-header">
          <Avatar name={student.name} />
          <div className="application-person">
            <strong>
              <ProfileLink student={student} />
            </strong>
            <span>
              {student.department} · Year {student.year}
            </span>
          </div>
          <ApplicationBadge status={application.status} />
        </div>
        <p className="application-role">
          Applying for <strong>{role.name}</strong>
        </p>
        {application.introduction && (
          <p className="application-intro">{application.introduction}</p>
        )}
        {application.resolution && (
          <p className="application-resolution">{application.resolution}</p>
        )}
        {application.status === 'pending' && (
          <ApplicantMatch
            team={team!}
            studentId={student.id}
            roleId={role.id}
          />
        )}
        <div className="application-actions">
          <Button variant="secondary" onClick={() => setProfile(student)}>
            View profile
          </Button>
          {application.status === 'pending' && (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setDecisionError('');
                  setDecision({ application, status: 'rejected' });
                }}
                icon={<X size={15} />}
              >
                Reject
              </Button>
              <Button
                onClick={() => {
                  setDecisionError('');
                  setDecision({ application, status: 'accepted' });
                }}
                icon={<Check size={15} />}
              >
                Accept
              </Button>
            </>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="team-detail-page">
      <Link to="/open-slots" className="recruit-back">
        <ArrowLeft size={17} /> Back to Open Slot
      </Link>
      <header className="team-detail-heading">
        <div className="team-detail-title">
          <TeamEmblem team={team} />
          <div>
            <h1>{team.name}</h1>
            <p>
              {team.ideaId ? (
                <Link className="team-event-link" to={`/ideas/${team.ideaId}`}>
                  {team.eventTitle}
                </Link>
              ) : team.opportunityId ? (
                <Link
                  className="team-event-link"
                  to={`/opportunities/${team.opportunityId}`}
                >
                  {team.eventTitle}
                </Link>
              ) : (
                team.eventTitle
              )}{' '}
              · {team.eventType}
            </p>
          </div>
        </div>
        <div className="team-detail-heading-actions">
          <TeamStatus state={state} team={team} />
          {!blockReason && (
            <Button onClick={() => setApplyRoleId('')}>Apply to team</Button>
          )}
          {isLeader && <span className="leader-label">Your team</span>}
        </div>
      </header>
      <div className="team-detail-grid">
        <div className="detail-main">
          <Card className="detail-overview">
            <h2>About the team</h2>
            <p>{team.description}</p>
            {team.organiser && (
              <p className="detail-organiser">
                <strong>Organiser</strong> {team.organiser}
              </p>
            )}
            <TeamMetadata team={team} />
            <div className="detail-leader">
              <Avatar name={leader.name} />
              <div>
                <strong>
                  <ProfileLink student={leader} />
                </strong>
                <p>
                  {leader.department} · Year {leader.year} · Team leader
                </p>
              </div>
              <Button variant="ghost" onClick={() => setProfile(leader)}>
                View profile
              </Button>
            </div>
          </Card>
          <TeamSkillDashboard team={team} />
          <YourTeamMatch team={team} onApply={setApplyRoleId} />
          {myApplication && (
            <Card className="my-application-card">
              <div className="detail-section-heading">
                <h2>Your application</h2>
                <ApplicationBadge status={myApplication.status} />
              </div>
              <p>
                Role:{' '}
                <strong>{roleById(state, myApplication.roleId).name}</strong>
              </p>
              <p>
                {myApplication.status === 'pending'
                  ? 'Your application is waiting for the team leader to review.'
                  : myApplication.status === 'accepted'
                    ? 'You have been accepted and are now a member of this team.'
                    : (myApplication.resolution ??
                      'The team leader declined your application.')}
              </p>
              {myApplication.introduction && (
                <p className="application-intro">
                  {myApplication.introduction}
                </p>
              )}
            </Card>
          )}
          {isMember && !isLeader && !myApplication && (
            <Card className="my-application-card">
              <h2>You’re on the team</h2>
              <p>
                Your role is{' '}
                <strong>
                  {
                    roleById(
                      state,
                      members.find(
                        (member) => member.userId === state.activeStudentId,
                      )!.roleId,
                    ).name
                  }
                </strong>
                .
              </p>
            </Card>
          )}
          {isLeader && (
            <Card className="leader-applications-card" id="team-applications">
              <div className="detail-section-heading">
                <div>
                  <h2>Applications</h2>
                  <p>Review students who want to join your team.</p>
                </div>
                <span className="team-open-badge">
                  <span className="status-dot" />
                  {pending.length} pending
                </span>
              </div>
              {pending.length > 0 ? (
                <div className="leader-application-list">
                  {pending.map(applicationRow)}
                </div>
              ) : (
                <EmptyState
                  icon={<ClipboardList size={24} />}
                  title="No pending applications"
                  description="New applications will appear here for your review."
                />
              )}
              {resolved.length > 0 && (
                <div className="resolved-applications">
                  <h3>Application history</h3>
                  <div className="leader-application-list">
                    {resolved.map(applicationRow)}
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>
        <div className="detail-sidebar">
          <Card className="detail-composition">
            <div className="detail-section-heading">
              <div>
                <h2>Team composition</h2>
                <p>See which positions are filled.</p>
              </div>
              <UsersRound size={22} className="detail-heading-icon" />
            </div>
            <div className="composition-stats">
              <div>
                <strong>{team.maximumSize}</strong>
                <span>Total positions</span>
              </div>
              <div>
                <strong>{members.length}</strong>
                <span>Filled</span>
              </div>
              <div>
                <strong>{availableRoles.length}</strong>
                <span>Open</span>
              </div>
            </div>
            <ProgressBar
              value={members.length}
              max={team.maximumSize}
              label={`${members.length} of ${team.maximumSize} positions filled`}
            />
            <div className="detail-roles">
              {roles.map((role) => {
                const member = members.find((item) => item.roleId === role.id);
                return (
                  <div
                    className="detail-role"
                    key={role.id}
                    data-role-id={role.id}
                  >
                    <RoleSlot name={role.name} filled={!!member} />
                    <div className="chip-row detail-role-skills">
                      {role.skills.map((skill) => (
                        <SkillChip key={skill} category={skillCategory(skill)}>
                          {skill}
                        </SkillChip>
                      ))}
                    </div>
                    {member ? (
                      <p className="role-assigned">
                        Assigned to {studentById(state, member.userId).name}
                      </p>
                    ) : (
                      !blockReason && (
                        <Button
                          variant="secondary"
                          className="role-apply-button"
                          onClick={() => setApplyRoleId(role.id)}
                        >
                          Apply for this role
                        </Button>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
          <Card className="detail-members">
            <div className="detail-section-heading">
              <h2>Team members</h2>
              <span>
                {members.length}/{team.maximumSize}
              </span>
            </div>
            <div className="member-list">
              {members.map((member) => {
                const person = studentById(state, member.userId);
                return (
                  <div className="member-row" key={member.userId}>
                    <Avatar name={person.name} />
                    <div>
                      <strong>
                        <ProfileLink student={person} />
                      </strong>
                      <span>{roleById(state, member.roleId).name}</span>
                    </div>
                    {member.userId === team.leaderId && (
                      <span className="member-leader-label">Leader</span>
                    )}
                    {isLeader && member.userId !== team.leaderId && (
                      <button
                        type="button"
                        className="member-remove-button"
                        aria-label={`Remove ${person.name} from team`}
                        title="Remove member"
                        onClick={() => {
                          setRemovalError('');
                          setRemoval(person);
                        }}
                      >
                        <UserMinus size={16} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
          {isLeader && <RecommendedStudents team={team} />}
        </div>
      </div>
      {applyRoleId !== null && (
        <ApplyModal
          team={team}
          initialRoleId={applyRoleId || undefined}
          onClose={() => setApplyRoleId(null)}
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
            decision.status === 'accepted'
              ? 'Accept application?'
              : 'Reject application?'
          }
          description={
            decision.status === 'accepted'
              ? `Accept ${studentById(state, decision.application.applicantId).name} for ${roleById(state, decision.application.roleId).name}? This will fill that role and resolve other pending applications for it.`
              : `Decline ${studentById(state, decision.application.applicantId).name}'s application? The position will remain open.`
          }
          onClose={saving ? () => {} : () => setDecision(null)}
        >
          {decisionError && (
            <p className="recruitment-error" role="alert">
              {decisionError}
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
            <Button
              variant={decision.status === 'accepted' ? 'primary' : 'danger'}
              loading={saving}
              onClick={confirmDecision}
            >
              {decision.status === 'accepted'
                ? 'Accept applicant'
                : 'Reject applicant'}
            </Button>
          </div>
        </Modal>
      )}
      {removal && isLeader && (
        <Modal
          open
          title="Remove team member?"
          description={`Remove ${removal.name} from ${team.name}? Their position will become vacant and the skill coverage and linked team records will be updated.`}
          onClose={saving ? () => {} : () => setRemoval(null)}
        >
          {removalError && (
            <p className="recruitment-error" role="alert">
              {removalError}
            </p>
          )}
          <div className="modal-actions">
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => setRemoval(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" loading={saving} onClick={confirmRemoval}>
              Remove member
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
