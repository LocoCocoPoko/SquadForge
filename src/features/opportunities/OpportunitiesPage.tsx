import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CalendarClock,
  Compass,
  SlidersHorizontal,
} from 'lucide-react';
import { Card, EmptyState, FilterChip } from '../../components/ui/Display';
import { SearchField, Select } from '../../components/ui/Fields';
import { Button } from '../../components/ui/Button';
import { useOpportunityAccess } from './PublicOpportunities';
import { opportunitySignIn } from './opportunityNavigation';
import { isOpportunityClosed, localDate } from '../../data/demo/dates';
import {
  compareClosingSoon,
  deadlineLabel,
  isOpportunitySaved,
  matchesDateFilter,
  matchesDeadlineFilter,
} from '../../data/demo/opportunities';
import { formatDeadline } from '../../data/demo/recruitment';
import { departments, participationModes } from '../../types/recruitment';
import type { DemoOpportunity, EventType } from '../../types/recruitment';
import { CreateTeamModal } from '../open-slots/CreateTeamModal';
import {
  categoryIcons,
  categoryLabels,
  OpportunityCard,
} from './OpportunityParts';
import './opportunities.css';

const categories: EventType[] = [
  'Hackathon',
  'Competition',
  'Workshop',
  'Project',
  'Other',
];
const initialFilters = {
  mode: '',
  size: '',
  department: '',
  date: '',
  deadline: '',
  sort: 'newest',
};

export function OpportunitiesPage() {
  const { workspace, opportunities } = useOpportunityAccess();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<EventType | ''>('');
  const [savedOnly, setSavedOnly] = useState(() => Boolean(workspace && params.get('view') === 'saved'));
  const [filters, setFilters] = useState(initialFilters);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [forming, setForming] = useState<DemoOpportunity | null>(null);
  const today = localDate();
  const saved = workspace ? opportunities.filter((opportunity) =>
    isOpportunitySaved(workspace.state, opportunity.id),
  ) : [];
  const source = savedOnly ? saved : opportunities;
  const query = search.trim().toLowerCase();
  const activeFilters = Object.entries(filters).filter(
    ([key, value]) => key !== 'sort' && value,
  ).length;
  const visible = source
    .filter((opportunity) => {
      const haystack = [
        opportunity.title,
        opportunity.organiser,
        opportunity.description,
        opportunity.eventType,
        categoryLabels[opportunity.eventType],
        opportunity.location ?? '',
        ...opportunity.skills,
        ...opportunity.eligibility,
      ]
        .join(' ')
        .toLowerCase();
      const size = Number(filters.size);
      return (
        (!query || haystack.includes(query)) &&
        (!category || opportunity.eventType === category) &&
        (!filters.mode || opportunity.mode === filters.mode) &&
        (!size ||
          (opportunity.minSize <= size && size <= opportunity.maxSize)) &&
        (!filters.department ||
          !opportunity.eligibility.length ||
          opportunity.eligibility.some(
            (department) => department === filters.department,
          )) &&
        matchesDateFilter(opportunity, filters.date, today) &&
        matchesDeadlineFilter(opportunity, filters.deadline, today)
      );
    })
    .sort((a, b) => {
      if (filters.sort === 'closing') return compareClosingSoon(a, b, today);
      if (filters.sort === 'event')
        return (
          (a.eventDate ?? '9999-12-31').localeCompare(
            b.eventDate ?? '9999-12-31',
          ) || b.createdAt.localeCompare(a.createdAt)
        );
      return b.createdAt.localeCompare(a.createdAt);
    });
  const upcoming = opportunities
    .filter((item) => item.deadline && !isOpportunityClosed(item, today))
    .sort((a, b) => compareClosingSoon(a, b, today))
    .slice(0, 3);
  const openCount = opportunities.filter(
    (item) => !isOpportunityClosed(item, today),
  ).length;

  function setFilter(key: keyof typeof initialFilters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }
  function clearFilters() {
    setSearch('');
    setCategory('');
    setFilters(initialFilters);
  }

  return (
    <div className="opportunities-page">
      <header className="opportunity-page-heading">
        <div>
          <p className="opportunity-eyebrow">
            <Compass size={15} aria-hidden="true" /> OPPORTUNITIES HUB
          </p>
          <h1>
            Discover opportunities<span>.</span>
          </h1>
          <p>
            Find your next challenge, explore campus projects, and bring a team
            together.
          </p>
        </div>
        <Button
          variant={savedOnly ? 'primary' : 'secondary'}
          className="saved-toggle"
          icon={
            <Bookmark
              size={18}
              fill={savedOnly ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          }
          aria-pressed={savedOnly}
          onClick={() => {
            if (!workspace) {
              navigate(opportunitySignIn('/opportunities?view=saved'));
              return;
            }
            setSavedOnly(!savedOnly);
            clearFilters();
          }}
        >
          {savedOnly ? 'Saved opportunities' : 'Saved'}{' '}
          {workspace && <span>{saved.length}</span>}
        </Button>
      </header>
      <div className="opportunity-board-summary">
        <span>
          <span className="opportunity-summary-dot" />
          <strong>{openCount}</strong> active opportunities
        </span>
        {workspace?.mode === 'demo' && (
          <span className="opportunity-demo-label">
            Sample events &amp; dates
          </span>
        )}
      </div>
      <nav
        className="opportunity-categories"
        aria-label="Opportunity categories"
      >
        <FilterChip active={category === ''} onClick={() => setCategory('')}>
          <Compass size={15} aria-hidden="true" /> All opportunities
        </FilterChip>
        {categories.map((item) => {
          const Icon = categoryIcons[item];
          return (
            <FilterChip
              key={item}
              active={category === item}
              onClick={() => setCategory(item)}
            >
              <Icon size={15} aria-hidden="true" />
              {categoryLabels[item]}
            </FilterChip>
          );
        })}
      </nav>
      <Card className="opportunity-filter-card">
        <div className="opportunity-search-row">
          <SearchField
            label="Search opportunities"
            value={search}
            onChange={setSearch}
            placeholder="Search events, organisers, locations or skills..."
          />
          <Button
            className="opportunity-mobile-filters"
            variant="secondary"
            icon={<SlidersHorizontal size={17} />}
            aria-expanded={filtersExpanded}
            aria-controls="opportunity-filters"
            onClick={() => setFiltersExpanded(!filtersExpanded)}
          >
            Filters{activeFilters ? ` (${activeFilters})` : ''}
          </Button>
        </div>
        <div
          id="opportunity-filters"
          className={`opportunity-filters ${filtersExpanded ? 'opportunity-filters--expanded' : ''}`}
        >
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
            label="Team size"
            value={filters.size}
            onChange={(event) => setFilter('size', event.target.value)}
          >
            <option value="">Any team size</option>
            {[2, 3, 4, 5, 6, 7, 8].map((size) => (
              <option key={size} value={size}>
                {size} students
              </option>
            ))}
          </Select>
          <Select
            label="Eligibility"
            value={filters.department}
            onChange={(event) => setFilter('department', event.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((department) => (
              <option key={department}>{department}</option>
            ))}
          </Select>
          <Select
            label="Event date"
            value={filters.date}
            onChange={(event) => setFilter('date', event.target.value)}
          >
            <option value="">Any date</option>
            <option value="7">Next 7 days</option>
            <option value="30">Next 30 days</option>
            <option value="upcoming">Upcoming events</option>
            <option value="past">Past events</option>
            <option value="unscheduled">No scheduled date</option>
          </Select>
          <Select
            label="Registration deadline"
            value={filters.deadline}
            onChange={(event) => setFilter('deadline', event.target.value)}
          >
            <option value="">Any deadline</option>
            <option value="open">Open registration</option>
            <option value="7">Within 7 days</option>
            <option value="30">Within 30 days</option>
            <option value="closed">Closed registration</option>
            <option value="none">No fixed deadline</option>
          </Select>
        </div>
        {(search ||
          category ||
          activeFilters > 0 ||
          filters.sort !== 'newest') && (
          <div className="opportunity-filter-footer">
            <span>
              {activeFilters
                ? `${activeFilters} active ${activeFilters === 1 ? 'filter' : 'filters'}`
                : 'Search or category applied'}
            </span>
            <Button variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}
      </Card>
      <div className="opportunity-results-bar">
        <p aria-live="polite">
          {savedOnly ? 'Saved opportunities · ' : ''}Showing {visible.length}{' '}
          {visible.length === 1 ? 'opportunity' : 'opportunities'}
        </p>
        <Select
          label="Sort by"
          value={filters.sort}
          onChange={(event) => setFilter('sort', event.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="closing">Closing soon</option>
          <option value="event">Event date</option>
        </Select>
      </div>
      <div className="opportunity-content">
        <div className="opportunity-list">
          {visible.length > 0 ? (
            visible.map((opportunity) => (
              <OpportunityCard
                key={opportunity.id}
                opportunity={opportunity}
                onForm={setForming}
              />
            ))
          ) : (
            <Card>
              <EmptyState
                icon={
                  savedOnly && !saved.length ? (
                    <Bookmark size={24} />
                  ) : undefined
                }
                title={
                  savedOnly && !saved.length
                    ? 'No saved opportunities yet'
                    : 'No opportunities found'
                }
                description={
                  savedOnly && !saved.length
                    ? 'Bookmark events you are interested in and they will appear here.'
                    : 'Try a different search or change your discovery filters.'
                }
                action={
                  savedOnly && !saved.length ? (
                    <Button
                      onClick={() => {
                        setSavedOnly(false);
                        clearFilters();
                      }}
                    >
                      Browse opportunities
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
        </div>
        <aside className="opportunity-side">
          <Card className="deadline-panel">
            <div className="deadline-panel-heading">
              <span>
                <CalendarClock size={21} aria-hidden="true" />
              </span>
              <div>
                <h2>Closing soon</h2>
                <p>Upcoming registration deadlines</p>
              </div>
            </div>
            {upcoming.length > 0 ? (
              <div className="deadline-panel-list">
                {upcoming.map((opportunity) => (
                  <Link
                    key={opportunity.id}
                    to={`/opportunities/${opportunity.id}`}
                  >
                    <div>
                      <strong>{opportunity.title}</strong>
                      <p>{formatDeadline(opportunity.deadline!)}</p>
                      <span
                        className={`deadline-panel-status deadline-panel-status--${deadlineLabel(opportunity).tone}`}
                      >
                        {deadlineLabel(opportunity).text}
                      </span>
                    </div>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="deadline-panel-empty">No upcoming deadlines.</p>
            )}
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                setSavedOnly(false);
                clearFilters();
                setFilters({
                  ...initialFilters,
                  deadline: 'open',
                  sort: 'closing',
                });
              }}
            >
              View closing soon
            </Button>
          </Card>
        </aside>
      </div>
      {forming && (
        <CreateTeamModal
          initialOpportunityId={forming.id}
          onClose={() => setForming(null)}
          onCreated={(team) => {
            setForming(null);
            navigate(`/teams/${team.id}`);
          }}
        />
      )}
    </div>
  );
}
