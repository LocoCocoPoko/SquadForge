import {
  ArrowRight,
  CalendarCheck,
  Check,
  CircleHelp,
  Layers3,
  Target,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar, Card, EmptyState } from '../../components/ui/Display';
import { useDemo } from '../../data/demo/DemoProvider';
import {
  recommendStudents,
  recommendTeams,
  scoreOpenRole,
  teamSkillCoverage,
} from '../../data/demo/matching';
import type { RoleMatch } from '../../data/demo/matching';
import {
  applicationBlockReason,
  openRoles,
  studentApplication,
  studentById,
} from '../../data/demo/recruitment';
import type { Team } from '../../types/recruitment';
import { ProfileLink } from '../profiles/ProfileLink';
import './matching.css';

function ScoreBadge({ match }: { match: RoleMatch }) {
  return (
    <span
      className="match-score"
      aria-label={`Match score ${match.score} out of 100`}
    >
      <strong>{match.score}</strong>
      <span>/100</span>
      <span className="match-score-meter" aria-hidden="true">
        <span style={{ width: `${match.score}%` }} />
      </span>
    </span>
  );
}

function MatchExplanation({ match }: { match: RoleMatch }) {
  const sameSkills =
    match.matchedSkills.length > 0 &&
    match.matchedSkills.length === match.missingSkillsFilled.length &&
    match.matchedSkills.every((skill) =>
      match.missingSkillsFilled.includes(skill),
    );
  const factors = [
    ['Required skills', match.skillPoints, 60],
    ['Preferred role', match.rolePoints, 20],
    ['Shared interests', match.interestPoints, 10],
    ['Availability', match.availabilityPoints, 10],
  ] as const;
  return (
    <div className="match-explanation">
      {match.score === 0 && !match.missingSkillsFilled.length && (
        <p className="match-more">
          No matching signals were found in the current profiles.
        </p>
      )}
      <ul className="match-reasons">
        {match.matchedSkills.length > 0 && (
          <li>
            <Check size={15} />
            <span>
              Matches {match.matchedSkills.join(', ')}
              {sameSkills ? ', filling missing team skills' : ''}.
            </span>
          </li>
        )}
        {match.missingSkillsFilled.length > 0 && !sameSkills && (
          <li>
            <Layers3 size={15} />
            <span>
              Adds missing skills: {match.missingSkillsFilled.join(', ')}.
            </span>
          </li>
        )}
        {match.rolePoints > 0 && (
          <li>
            <UserRound size={15} />
            <span>{match.role.name} is a preferred role.</span>
          </li>
        )}
        {match.sharedInterests.length > 0 && (
          <li>
            <Check size={15} />
            <span>Shared interests: {match.sharedInterests.join(', ')}.</span>
          </li>
        )}
        {match.availabilityReason && (
          <li>
            <CalendarCheck size={15} />
            <span>{match.availabilityReason}</span>
          </li>
        )}
      </ul>
      <details className="match-breakdown">
        <summary>
          <CircleHelp size={14} /> How this score is calculated
        </summary>
        <div className="match-factor-list">
          {factors.map(([label, value, max]) => (
            <div key={label}>
              <span>{label}</span>
              <span>
                <strong>{value}</strong>/{max}
              </span>
            </div>
          ))}
        </div>
        <p>
          Rule-based points from the current profiles and open role. Missing or
          incompatible details earn zero for that factor. Availability is an
          approximate comparison of listed schedules and participation
          preferences.
        </p>
        <p>
          Student availability: {match.student.availability || 'Not specified'}.
        </p>
        {match.role.skills.length === 0 && (
          <p>
            This role has no specified skills, so its skill factor contributes
            zero.
          </p>
        )}
      </details>
    </div>
  );
}

export function TeamRecommendations({ matches }: { matches: RoleMatch[] }) {
  return (
    <Card
      className="matching-panel team-recommendations"
      id="team-recommendations"
    >
      <div className="matching-panel-heading">
        <div className="matching-heading-icon">
          <Target size={23} />
        </div>
        <div>
          <h2>Recommended for you</h2>
          <p>
            Open roles that match your skills and collaboration preferences.
          </p>
        </div>
        <Link className="match-profile-link" to="/profile">
          Edit your profile <ArrowRight size={15} />
        </Link>
      </div>
      {matches.length ? (
        <div className="team-match-grid">
          {matches.slice(0, 3).map((match) => (
            <article
              className="team-match-card"
              key={match.team.id}
              data-match-team-id={match.team.id}
            >
              <div className="match-card-heading">
                <div>
                  <Link to={`/teams/${match.team.id}`}>
                    <h3>{match.team.name}</h3>
                  </Link>
                  <p>{match.role.name}</p>
                </div>
                <ScoreBadge match={match} />
              </div>
              <MatchExplanation match={match} />
              <Link
                className="match-action-link"
                to={`/teams/${match.team.id}`}
              >
                View matching role <ArrowRight size={15} />
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="match-empty">
          <Target size={23} />
          <div>
            <strong>No matching open roles yet</strong>
            <p>
              Try clearing your team filters or add skills and preferred roles
              to your profile.
            </p>
          </div>
        </div>
      )}
      {matches.length > 3 && (
        <p className="match-more">
          Showing your top 3 of {matches.length} matching teams. Select Best
          match in the team sort to explore the rest.
        </p>
      )}
    </Card>
  );
}

export function TeamSkillDashboard({ team }: { team: Team }) {
  const { state } = useDemo();
  const coverage = teamSkillCoverage(state, team.id);
  const covered = coverage.filter((item) => item.members.length);
  const missing = coverage.filter((item) => !item.members.length);
  const percent = coverage.length
    ? Math.round((100 * covered.length) / coverage.length)
    : 0;
  return (
    <Card className="matching-panel skill-dashboard" data-team-skill-dashboard>
      <div className="matching-panel-heading">
        <div className="matching-heading-icon">
          <Layers3 size={22} />
        </div>
        <div>
          <h2>Team skill coverage</h2>
          <p>Required role skills compared with current members’ profiles.</p>
        </div>
      </div>
      <div className="skill-dashboard-summary">
        <div>
          <strong>
            {covered.length}
            <span>/{coverage.length}</span>
          </strong>
          <span>Skills covered</span>
        </div>
        <div>
          <strong className="skill-gap-number">{missing.length}</strong>
          <span>Missing skills</span>
        </div>
        <div>
          <strong>{percent}%</strong>
          <span>Skill coverage</span>
        </div>
      </div>
      {coverage.length ? (
        <>
          <div
            className="skill-coverage-bar"
            role="meter"
            aria-label="Required skill coverage"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <span style={{ width: `${percent}%` }} />
          </div>
          <div className="skill-coverage-legend">
            <span>
              <i className="coverage-dot coverage-dot--covered" /> Covered by
              members
            </span>
            <span>
              <i className="coverage-dot coverage-dot--missing" /> Missing from
              member profiles
            </span>
          </div>
          <div className="skill-coverage-list">
            {[...missing, ...covered].map(({ skill, members, roles }) => (
              <div
                className={`skill-coverage-row ${members.length ? 'skill-coverage-row--covered' : 'skill-coverage-row--missing'}`}
                key={skill}
                data-required-skill={skill}
                data-covered={members.length > 0}
              >
                <span className="skill-coverage-status">
                  {members.length ? (
                    <Check size={15} />
                  ) : (
                    <span aria-hidden="true">!</span>
                  )}
                </span>
                <div className="skill-coverage-text">
                  <strong>{skill}</strong>
                  <span>
                    Required for {roles.map((role) => role.name).join(', ')}
                  </span>
                </div>
                <div className="skill-coverage-people">
                  {members.length ? (
                    members.map((member) => (
                      <ProfileLink key={member.id} student={member} />
                    ))
                  ) : (
                    <span className="missing-skill-label">Missing</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="match-more">
          This team has no specified role skills yet.
        </p>
      )}
    </Card>
  );
}

export function RecommendedStudents({ team }: { team: Team }) {
  const { state } = useDemo();
  const matches = recommendStudents(state, team);
  return (
    <Card
      className="matching-panel student-recommendations"
      id="recommended-teammates"
    >
      <div className="matching-panel-heading">
        <div className="matching-heading-icon">
          <UsersRound size={23} />
        </div>
        <div>
          <h2>Recommended teammates</h2>
          <p>Students whose profiles fit an available position.</p>
        </div>
        <span className="matching-count">
          {matches.length} {matches.length === 1 ? 'match' : 'matches'}
        </span>
      </div>
      {matches.length ? (
        <div className="student-match-list">
          {matches.map((match) => {
            const pending =
              studentApplication(state, team.id, match.student.id)?.status ===
              'pending';
            return (
              <article
                className="student-match-card"
                key={match.student.id}
                data-match-student-id={match.student.id}
              >
                <div className="match-card-heading">
                  <Avatar name={match.student.name} />
                  <div className="match-person">
                    <h3>
                      <ProfileLink student={match.student} />
                    </h3>
                    <p>
                      {match.student.department} · Year {match.student.year}
                    </p>
                  </div>
                  <ScoreBadge match={match} />
                </div>
                <div className="match-role-line">
                  <strong>{match.role.name}</strong>
                  {pending && (
                    <span className="match-pending">Application pending</span>
                  )}
                </div>
                <MatchExplanation match={match} />
                <div className="student-match-actions">
                  <Link
                    className="button button--secondary"
                    to={`/profile/${match.student.id}`}
                  >
                    View student profile <ArrowRight size={14} />
                  </Link>
                  {pending && (
                    <a className="match-action-link" href="#team-applications">
                      Review application
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<UsersRound size={24} />}
          title={
            openRoles(state, team.id).length
              ? 'No eligible recommendations'
              : 'All positions are filled'
          }
          description={
            openRoles(state, team.id).length
              ? 'Suggestions appear when a student matches a vacant role and can participate in recruitment.'
              : 'The team is fully staffed. Suggestions update when a position becomes vacant.'
          }
        />
      )}
    </Card>
  );
}

export function YourTeamMatch({
  team,
  onApply,
}: {
  team: Team;
  onApply: (roleId: string) => void;
}) {
  const { state } = useDemo();
  if (applicationBlockReason(state, team, state.activeStudentId)) return null;
  const match = recommendTeams(state, state.activeStudentId, [team])[0];
  if (!match) return null;
  return (
    <Card className="matching-panel your-team-match">
      <div className="matching-panel-heading">
        <div className="matching-heading-icon">
          <Target size={22} />
        </div>
        <div>
          <h2>Your best matching role</h2>
          <p>{match.role.name}</p>
        </div>
        <ScoreBadge match={match} />
      </div>
      <MatchExplanation match={match} />
      <button
        type="button"
        className="button button--primary"
        onClick={() => onApply(match.role.id)}
      >
        Apply for matching role <ArrowRight size={15} />
      </button>
    </Card>
  );
}

export function ApplicantMatch({
  team,
  studentId,
  roleId,
}: {
  team: Team;
  studentId: string;
  roleId: string;
}) {
  const { state } = useDemo();
  const role = openRoles(state, team.id).find((item) => item.id === roleId);
  if (!role) return null;
  const match = scoreOpenRole(state, team, role, studentById(state, studentId));
  return (
    <div className="applicant-match">
      <div className="applicant-match-title">
        <strong>Role match</strong>
        <ScoreBadge match={match} />
      </div>
      <MatchExplanation match={match} />
    </div>
  );
}
