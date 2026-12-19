import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, SlidersHorizontal, UsersRound } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState } from '../../components/ui/Display';
import { SearchField, Select } from '../../components/ui/Fields';
import { useDemo } from '../../data/demo/DemoProvider';
import {
  isRecruiting,
  opportunityEligibilityReason,
  openRoles,
  studentApplication,
  studentById,
  teamMembers,
  teamRoles,
} from '../../data/demo/recruitment';
import { skills } from '../../data/recruitmentCatalog';
import { isOpportunityClosed } from '../../data/demo/dates';
import {
  departments,
  eventTypes,
  participationModes,
} from '../../types/recruitment';
import type { Team } from '../../types/recruitment';
import { CreateTeamModal } from './CreateTeamModal';
import { ApplyModal, TeamCard } from './RecruitmentParts';
import { recommendTeams } from '../../data/demo/matching';
import { TeamRecommendations } from '../matching/MatchingPanels';
import './open-slots.css';

type View = 'all' | 'my-teams' | 'applications';
const initialFilters = {
  skill: '',
  department: '',
  eventType: '',
  mode: '',
  availability: '',
  role: '',
  sort: 'newest',
};

export function OpenSlotsPage() {
  const { state, mode } = useDemo();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedOpportunity = state.opportunities.find(
    (opportunity) => opportunity.id === searchParams.get('opportunity'),
  );
  const [view, setView] = useState<View>('all');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [applyingTo, setApplyingTo] = useState<Team | null>(null);
  const myTeams = state.teams.filter((team) =>
    teamMembers(state, team.id).some(
      (member) => member.userId === state.activeStudentId,
    ),
  );
  const applications = state.teams.filter((team) =>
    studentApplication(state, team.id, state.activeStudentId),
  );
  const recruiting = state.teams.filter((team) => isRecruiting(state, team));
  const totalOpenRoles = recruiting.reduce(
    (total, team) => total + openRoles(state, team.id).length,
    0,
  );
  const allRoleNames = [
    ...new Set(state.roles.map((role) => role.name)),
  ].sort();
  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => key !== 'sort' && value,
  ).length;
  const source =
    view === 'my-teams'
      ? myTeams
      : view === 'applications'
        ? applications
        : state.teams;
  const query = search.trim().toLowerCase();
  const matches = recommendTeams(
    state,
    state.activeStudentId,
    source,
    (role) =>
      (!filters.skill || role.skills.includes(filters.skill)) &&
      (!filters.role || role.name === filters.role),
  );
  const matchRanks = new Map(
    matches.map((match, index) => [match.team.id, index]),
  );
  const visible = source
    .filter((team) => {
      const roles = teamRoles(state, team.id);
      const availableRoles = openRoles(state, team.id);
      const leader = studentById(state, team.leaderId);
      const haystack = [
        team.name,
        team.description,
        team.eventTitle,
        team.organiser,
        team.eventType,
        leader.name,
        leader.department,
        ...roles.flatMap((role) => [role.name, ...role.skills]),
      ]
        .join(' ')
        .toLowerCase();
      return (
        (!linkedOpportunity ||
          (team.opportunityId === linkedOpportunity.id &&
            isRecruiting(state, team))) &&
        (!query || haystack.includes(query)) &&
        ((!filters.skill && !filters.role) ||
          availableRoles.some(
            (role) =>
              (!filters.skill || role.skills.includes(filters.skill)) &&
              (!filters.role || role.name === filters.role),
          )) &&
        (!filters.department ||
          team.preferredDepartment === filters.department ||
          leader.department === filters.department) &&
        (!filters.eventType || team.eventType === filters.eventType) &&
        (!filters.mode || team.mode === filters.mode) &&
        (!filters.availability ||
          (filters.availability === 'recruiting'
            ? isRecruiting(state, team)
            : filters.availability === 'full'
              ? availableRoles.length === 0
              : !isRecruiting(state, team) && availableRoles.length > 0))
      );
    })
    .sort((a, b) => {
      if (filters.sort === 'match') {
        const rankDifference =
          (matchRanks.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
          (matchRanks.get(b.id) ?? Number.MAX_SAFE_INTEGER);
        if (rankDifference) return rankDifference;
      }
      if (filters.sort === 'deadline')
        return (
          (a.deadline ?? '9999-12-31').localeCompare(
            b.deadline ?? '9999-12-31',
          ) || b.createdAt.localeCompare(a.createdAt)
        );
      if (filters.sort === 'open')
        return (
          openRoles(state, b.id).length - openRoles(state, a.id).length ||
          b.createdAt.localeCompare(a.createdAt)
        );
      return b.createdAt.localeCompare(a.createdAt);
    });

  function setFilter(key: keyof typeof initialFilters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }

  function clearFilters() {
    setSearch('');
    setFilters(initialFilters);
  }

  function clearOpportunityFilter() {
    const next = new URLSearchParams(searchParams);
    next.delete('opportunity');
    setSearchParams(next);
  }

  const tabs: { id: View; label: string; count: number }[] = [
    { id: 'all', label: 'All teams', count: state.teams.length },
    { id: 'my-teams', label: 'My teams', count: myTeams.length },
    {
      id: 'applications',
      label: 'My applications',
      count: applications.length,
    },
  ];

  return (
    <div className="open-slot-page">
      <header className="recruit-page-heading">
        <div>
          <p className="recruit-eyebrow">
            <UsersRound size={15} /> OPEN SLOT
          </p>
          <h1>
            Find your team<span>.</span>
          </h1>
          <p>
            Discover open roles, bring your skills to a team, or recruit for
            your own idea.
          </p>
        </div>
        <Button
          className="create-team-button"
          icon={<Plus size={19} />}
          onClick={() => setCreateOpen(true)}
        >
          Create Team
        </Button>
      </header>
      <div className="recruit-board-summary">
        <span>
          <span className="summary-dot" /> <strong>{recruiting.length}</strong>{' '}
          recruiting teams
        </span>
        <span className="summary-divider" />
        <span>
          <strong>{totalOpenRoles}</strong> open positions
        </span>
        {mode === 'demo' && (
          <span className="recruit-demo-label">Demo data</span>
        )}
      </div>
      {linkedOpportunity && (
        <div className="recruit-opportunity-filter">
          <div>
            <span>Recruiting teams for</span>
            <Link to={`/opportunities/${linkedOpportunity.id}`}>
              {linkedOpportunity.title}
            </Link>
          </div>
          <Button variant="secondary" onClick={clearOpportunityFilter}>
            Clear opportunity filter
          </Button>
        </div>
      )}
      <Card className="recruit-filter-card">
        <div className="filter-search-row">
          <SearchField
            label="Search teams"
            value={search}
            onChange={setSearch}
            placeholder="Search teams, events, roles or skills..."
          />
          <Button
            className="mobile-filter-toggle"
            variant="secondary"
            icon={<SlidersHorizontal size={17} />}
            aria-expanded={filtersExpanded}
            aria-controls="team-filters"
            onClick={() => setFiltersExpanded(!filtersExpanded)}
          >
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Button>
        </div>
        <div
          id="team-filters"
          className={`recruit-filters ${filtersExpanded ? 'recruit-filters--expanded' : ''}`}
        >
          <Select
            label="Required skill"
            value={filters.skill}
            onChange={(event) => setFilter('skill', event.target.value)}
          >
            <option value="">Any skill</option>
            {skills.map((skill) => (
              <option key={skill.name}>{skill.name}</option>
            ))}
          </Select>
          <Select
            label="Department"
            value={filters.department}
            onChange={(event) => setFilter('department', event.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </Select>
          <Select
            label="Event type"
            value={filters.eventType}
            onChange={(event) => setFilter('eventType', event.target.value)}
          >
            <option value="">All events</option>
            {eventTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </Select>
          <Select
            label="Participation mode"
            value={filters.mode}
            onChange={(event) => setFilter('mode', event.target.value)}
          >
            <option value="">Any mode</option>
            {participationModes.map((mode) => (
              <option key={mode}>{mode}</option>
            ))}
          </Select>
          <Select
            label="Availability"
            value={filters.availability}
            onChange={(event) => setFilter('availability', event.target.value)}
          >
            <option value="">All teams</option>
            <option value="recruiting">Recruiting</option>
            <option value="full">Team full</option>
            <option value="closed">Recruitment closed</option>
          </Select>
          <Select
            label="Open role"
            value={filters.role}
            onChange={(event) => setFilter('role', event.target.value)}
          >
            <option value="">Any role</option>
            {allRoleNames.map((role) => (
              <option key={role}>{role}</option>
            ))}
          </Select>
        </div>
        {(activeFilterCount > 0 || search || filters.sort !== 'newest') && (
          <div className="filter-footer">
            <span>
              {activeFilterCount > 0
                ? `${activeFilterCount} active ${activeFilterCount === 1 ? 'filter' : 'filters'}`
                : 'Search or sort applied'}
            </span>
            <Button variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}
      </Card>
      <div className="recruit-board-controls">
        <div className="recruit-tabs" aria-label="Team views">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={view === tab.id}
              className={`recruit-tab ${view === tab.id ? 'recruit-tab--active' : ''}`}
              onClick={() => setView(tab.id)}
            >
              {tab.label}
              <span>{tab.count}</span>
            </button>
          ))}
        </div>
        <Select
          label="Sort by"
          value={filters.sort}
          onChange={(event) => setFilter('sort', event.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="deadline">Closing soon</option>
          <option value="open">Most open roles</option>
          <option value="match">Best match</option>
        </Select>
      </div>
      {view === 'all' && (
        <TeamRecommendations
          matches={matches.filter((match) =>
            visible.some((team) => team.id === match.team.id),
          )}
        />
      )}
      <p className="recruit-results" aria-live="polite">
        Showing {visible.length} {visible.length === 1 ? 'team' : 'teams'}
      </p>
      {visible.length ? (
        <div className="recruit-team-grid">
          {visible.map((team) => (
            <TeamCard key={team.id} team={team} onApply={setApplyingTo} />
          ))}
        </div>
      ) : (
        <Card className="recruit-empty">
          <EmptyState
            title={
              view === 'applications' && applications.length === 0
                ? 'No applications yet'
                : 'No teams found'
            }
            description={
              linkedOpportunity
                ? 'No recruiting teams match your current filters. Clear the opportunity filter to browse all teams.'
                : view === 'applications' && applications.length === 0
                  ? 'Browse open positions and apply to a team that interests you.'
                  : 'Try a different search or reset your filters.'
            }
            action={
              view === 'applications' && applications.length === 0 ? (
                <Button
                  onClick={() => {
                    setView('all');
                    clearFilters();
                  }}
                >
                  Browse teams
                </Button>
              ) : linkedOpportunity ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    clearFilters();
                    clearOpportunityFilter();
                  }}
                >
                  Browse all teams
                </Button>
              ) : (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              )
            }
          />
        </Card>
      )}
      {createOpen && (
        <CreateTeamModal
          initialOpportunityId={
            linkedOpportunity &&
            !isOpportunityClosed(linkedOpportunity) &&
            !opportunityEligibilityReason(
              linkedOpportunity,
              studentById(state, state.activeStudentId),
            )
              ? linkedOpportunity.id
              : undefined
          }
          onClose={() => setCreateOpen(false)}
          onCreated={(team) => {
            setCreateOpen(false);
            navigate(`/teams/${team.id}`);
          }}
        />
      )}
      {applyingTo && (
        <ApplyModal team={applyingTo} onClose={() => setApplyingTo(null)} />
      )}
    </div>
  );
}
