import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  MapPin,
  UsersRound,
} from 'lucide-react';
import { Card, EmptyState } from '../../components/ui/Display';
import { useDemo } from '../../data/demo/DemoProvider';
import { isOpportunityClosed } from '../../data/demo/dates';
import {
  formatDeadline,
  openRoles,
  studentById,
} from '../../data/demo/recruitment';
import { ProfileLink } from '../profiles/ProfileLink';
import { recruitingTeamsForOpportunity } from '../../data/demo/opportunities';
import { recommendTeams, teamSkillCoverage } from '../../data/demo/matching';
import { departments } from '../../types/recruitment';
import {
  BookmarkButton,
  DeadlineBadge,
  FormTeamButton,
  OpportunityEmblem,
  OpportunityMeta,
  OpportunitySkills,
  RegistrationAction,
  RecruitingLink,
} from './OpportunityParts';
import { CreateTeamModal } from '../open-slots/CreateTeamModal';
import './opportunities.css';

export function OpportunityDetailPage() {
  const { opportunityId } = useParams();
  const { state } = useDemo();
  const navigate = useNavigate();
  const [forming, setForming] = useState(false);
  const opportunity = state.opportunities.find(
    (item) => item.id === opportunityId,
  );
  if (!opportunity)
    return (
      <Card className="opportunity-not-found">
        <EmptyState
          title="Opportunity not found"
          description="This listing is unavailable in the current workspace."
          action={
            <Link className="button button--primary" to="/opportunities">
              Browse opportunities
            </Link>
          }
        />
      </Card>
    );
  const teams = recruitingTeamsForOpportunity(state, opportunity.id);
  const matches = new Map(
    recommendTeams(state, state.activeStudentId, teams).map((match) => [
      match.team.id,
      match,
    ]),
  );
  const eligibility =
    opportunity.eligibility.length &&
    opportunity.eligibility.length < departments.length
      ? opportunity.eligibility.join(', ')
      : 'All RSET departments';

  return (
    <div className="opportunity-detail-page">
      <Link to="/opportunities" className="opportunity-back">
        <ArrowLeft size={17} /> Back to opportunities
      </Link>
      <header className="opportunity-detail-heading">
        <div className="opportunity-detail-title">
          <OpportunityEmblem opportunity={opportunity} />
          <div>
            <div className="opportunity-detail-badges">
              <span className="opportunity-category-badge">
                {opportunity.eventType}
              </span>
              {opportunity.isSample && (
                <span className="opportunity-demo-label">
                  Sample opportunity
                </span>
              )}
            </div>
            <h1>{opportunity.title}</h1>
            <p>{opportunity.organiser}</p>
          </div>
        </div>
        <div className="opportunity-detail-actions">
          <BookmarkButton opportunity={opportunity} />
          <FormTeamButton
            opportunity={opportunity}
            onForm={() => setForming(true)}
          />
        </div>
      </header>
      <div className="opportunity-detail-grid">
        <div className="opportunity-detail-main">
          <Card className="opportunity-about">
            <h2>About the opportunity</h2>
            <p>{opportunity.description}</p>
            <OpportunityMeta opportunity={opportunity} />
            <div className="opportunity-detail-skills">
              <h3>Relevant skills</h3>
              <OpportunitySkills opportunity={opportunity} />
            </div>
          </Card>
          <Card className="opportunity-teams-card">
            <div className="opportunity-section-header">
              <div>
                <h2>Teams recruiting for this opportunity</h2>
                <p>Join an existing team or create your own.</p>
              </div>
              <span className="opportunity-team-count">
                {teams.length} recruiting
              </span>
            </div>
            {teams.length ? (
              <div className="opportunity-teams-list">
                {teams.map((team) => {
                  const match = matches.get(team.id);
                  const coverage = teamSkillCoverage(state, team.id);
                  return (
                    <div key={team.id} className="opportunity-team-row">
                      <span className="opportunity-team-icon">
                        <UsersRound size={21} />
                      </span>
                      <div>
                        <strong>
                          <Link to={`/teams/${team.id}`}>{team.name}</Link>
                        </strong>
                        <p>{team.description}</p>
                        <p>
                          Led by{' '}
                          <ProfileLink
                            student={studentById(state, team.leaderId)}
                          />
                        </p>
                        <p className="linked-skill-coverage">
                          {
                            coverage.filter((item) => item.members.length)
                              .length
                          }
                          /{coverage.length} required skills covered
                          {match && (
                            <span>
                              {' '}
                              · {match.score}/100 match for {match.role.name}
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="opportunity-open-count">
                        {openRoles(state, team.id).length} open
                      </span>
                      <Link
                        to={`/teams/${team.id}`}
                        aria-label={`View ${team.name}`}
                      >
                        <ArrowRight size={17} aria-hidden="true" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={<UsersRound size={24} />}
                title="No teams recruiting yet"
                description={
                  isOpportunityClosed(opportunity)
                    ? `Registration for this ${opportunity.isSample ? 'sample ' : ''}opportunity has ended.`
                    : 'Be the first to form a team for this opportunity.'
                }
                action={
                  !isOpportunityClosed(opportunity) ? (
                    <FormTeamButton
                      opportunity={opportunity}
                      onForm={() => setForming(true)}
                    />
                  ) : undefined
                }
              />
            )}
            <div className="opportunity-teams-footer">
              <RecruitingLink opportunity={opportunity} />
            </div>
          </Card>
        </div>
        <div className="opportunity-detail-side">
          <Card className="opportunity-facts">
            <h2>Event information</h2>
            <div className="opportunity-fact">
              <CalendarDays size={19} aria-hidden="true" />
              <div>
                <span>Event date</span>
                <strong>
                  {opportunity.eventDate
                    ? formatDeadline(opportunity.eventDate)
                    : 'No scheduled date'}
                </strong>
              </div>
            </div>
            <div className="opportunity-fact">
              <Clock3 size={19} aria-hidden="true" />
              <div>
                <span>Registration deadline</span>
                <strong>
                  {opportunity.deadline
                    ? formatDeadline(opportunity.deadline)
                    : 'No fixed deadline'}
                </strong>
                <DeadlineBadge opportunity={opportunity} />
              </div>
            </div>
            <div className="opportunity-fact">
              <UsersRound size={19} aria-hidden="true" />
              <div>
                <span>Team size</span>
                <strong>
                  {opportunity.minSize}–{opportunity.maxSize} students
                </strong>
              </div>
            </div>
            <div className="opportunity-fact">
              <MapPin size={19} aria-hidden="true" />
              <div>
                <span>Participation mode</span>
                <strong>{opportunity.mode}</strong>
                {opportunity.location && <p>{opportunity.location}</p>}
              </div>
            </div>
            <div className="opportunity-fact">
              <UsersRound size={19} aria-hidden="true" />
              <div>
                <span>Eligibility</span>
                <strong>{eligibility}</strong>
              </div>
            </div>
            <div className="opportunity-registration">
              <h3>Registration</h3>
              <RegistrationAction opportunity={opportunity} />
              {opportunity.isSample && (
                <p>
                  This demonstration listing has fictional dates and organiser
                  information.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
      {forming && (
        <CreateTeamModal
          initialOpportunityId={opportunity.id}
          onClose={() => setForming(false)}
          onCreated={(team) => {
            setForming(false);
            navigate(`/teams/${team.id}`);
          }}
        />
      )}
    </div>
  );
}
