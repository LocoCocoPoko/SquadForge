import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lightbulb, Plus, SlidersHorizontal } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState } from '../../components/ui/Display';
import { SearchField, Select } from '../../components/ui/Fields';
import { useDemo } from '../../data/demo/DemoProvider';
import { ideaInterestCount, studentIdeaInterest } from '../../data/demo/ideas';
import { studentById } from '../../data/demo/recruitment';
import { skills } from '../../data/recruitmentCatalog';
import {
  ideaCategories,
  ideaInterestTopics,
  ideaKinds,
} from '../../types/recruitment';
import { IdeaEditorModal } from './IdeaEditorModal';
import { IdeaCard } from './IdeaParts';
import './ideas.css';

type View = 'all' | 'mine' | 'interests';
const initialFilters = {
  category: '',
  skill: '',
  interest: '',
  kind: '',
  status: '',
  sort: 'newest',
};

export function IdeasPage() {
  const { state, mode } = useDemo();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [view, setView] = useState<View>('all');
  const [filters, setFilters] = useState(initialFilters);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [creating, setCreating] = useState(false);
  const mine = state.ideas.filter(
    (idea) => idea.creatorId === state.activeStudentId,
  );
  const myInterests = state.ideas.filter((idea) =>
    studentIdeaInterest(state, idea.id, state.activeStudentId),
  );
  const openCount = state.ideas.filter((idea) => idea.status === 'open').length;
  const interestCount = state.ideaInterests.filter(
    (interest) =>
      interest.status === 'interested' &&
      state.ideas.some(
        (idea) => idea.id === interest.ideaId && idea.status === 'open',
      ),
  ).length;
  const source =
    view === 'mine' ? mine : view === 'interests' ? myInterests : state.ideas;
  const query = search.trim().toLowerCase();
  const activeFilters = Object.entries(filters).filter(
    ([key, value]) => key !== 'sort' && value,
  ).length;
  const visible = source
    .filter((idea) => {
      const creator = studentById(state, idea.creatorId);
      const haystack = [
        idea.title,
        idea.description,
        idea.category,
        idea.kind,
        idea.collaborators,
        creator.name,
        creator.department,
        ...idea.skills,
        ...idea.interests,
      ]
        .join(' ')
        .toLowerCase();
      return (
        (!query || haystack.includes(query)) &&
        (!filters.category || idea.category === filters.category) &&
        (!filters.skill || idea.skills.includes(filters.skill)) &&
        (!filters.interest || idea.interests.includes(filters.interest)) &&
        (!filters.kind || idea.kind === filters.kind) &&
        (!filters.status || idea.status === filters.status)
      );
    })
    .sort((a, b) =>
      filters.sort === 'interested'
        ? ideaInterestCount(state, b.id) - ideaInterestCount(state, a.id) ||
          b.createdAt.localeCompare(a.createdAt)
        : b.createdAt.localeCompare(a.createdAt),
    );

  function updateFilter(key: keyof typeof initialFilters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }
  function clearFilters() {
    setSearch('');
    setFilters(initialFilters);
  }
  const tabs: { id: View; label: string; count: number }[] = [
    { id: 'all', label: 'All ideas', count: state.ideas.length },
    { id: 'mine', label: 'My ideas', count: mine.length },
    { id: 'interests', label: 'My interests', count: myInterests.length },
  ];

  return (
    <div className="ideas-page">
      <header className="ideas-page-heading">
        <div>
          <p className="ideas-eyebrow">
            <Lightbulb size={16} aria-hidden="true" /> IDEA-TO-TEAM
          </p>
          <h1>
            Bring ideas to life<span>.</span>
          </h1>
          <p>
            Discover student-led projects, share what you want to build, and
            find collaborators.
          </p>
        </div>
        <Button
          className="idea-post-button"
          icon={<Plus size={19} />}
          onClick={() => setCreating(true)}
        >
          Post an Idea
        </Button>
      </header>
      <div className="ideas-summary">
        <span>
          <span className="ideas-summary-dot" />
          <strong>{openCount}</strong> ideas open for collaboration
        </span>
        <span className="ideas-summary-divider" />
        <span>
          <strong>{interestCount}</strong> expressions of interest
        </span>
        {mode === 'demo' && <span className="ideas-demo-label">Demo data</span>}
      </div>
      <Card className="ideas-filter-card">
        <div className="ideas-search-row">
          <SearchField
            label="Search ideas"
            value={search}
            onChange={setSearch}
            placeholder="Search ideas, creators, skills or interests..."
          />
          <Button
            className="ideas-mobile-filters"
            variant="secondary"
            icon={<SlidersHorizontal size={16} />}
            aria-expanded={filtersExpanded}
            aria-controls="ideas-filters"
            onClick={() => setFiltersExpanded(!filtersExpanded)}
          >
            Filters{activeFilters ? ` (${activeFilters})` : ''}
          </Button>
        </div>
        <div
          id="ideas-filters"
          className={`ideas-filters ${filtersExpanded ? 'ideas-filters--expanded' : ''}`}
        >
          <Select
            label="Category"
            value={filters.category}
            onChange={(event) => updateFilter('category', event.target.value)}
          >
            <option value="">All categories</option>
            {ideaCategories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <Select
            label="Required skill"
            value={filters.skill}
            onChange={(event) => updateFilter('skill', event.target.value)}
          >
            <option value="">Any skill</option>
            {skills.map((skill) => (
              <option key={skill.name}>{skill.name}</option>
            ))}
          </Select>
          <Select
            label="Interest"
            value={filters.interest}
            onChange={(event) => updateFilter('interest', event.target.value)}
          >
            <option value="">Any interest</option>
            {ideaInterestTopics.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <Select
            label="Idea type"
            value={filters.kind}
            onChange={(event) => updateFilter('kind', event.target.value)}
          >
            <option value="">All ideas</option>
            {ideaKinds.map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </Select>
          <Select
            label="Availability"
            value={filters.status}
            onChange={(event) => updateFilter('status', event.target.value)}
          >
            <option value="">Any status</option>
            <option value="open">Open for collaborators</option>
            <option value="closed">Closed</option>
            <option value="formed">Team formed</option>
          </Select>
        </div>
        {(search || activeFilters > 0 || filters.sort !== 'newest') && (
          <div className="ideas-filter-footer">
            <span>
              {activeFilters
                ? `${activeFilters} active ${activeFilters === 1 ? 'filter' : 'filters'}`
                : 'Search or sort applied'}
            </span>
            <Button variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}
      </Card>
      <div className="ideas-board-controls">
        <div className="ideas-tabs" aria-label="Idea views">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`ideas-tab ${view === tab.id ? 'ideas-tab--active' : ''}`}
              aria-pressed={view === tab.id}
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
          onChange={(event) => updateFilter('sort', event.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="interested">Most interested</option>
        </Select>
      </div>
      <p className="ideas-results" aria-live="polite">
        Showing {visible.length} {visible.length === 1 ? 'idea' : 'ideas'}
      </p>
      {visible.length ? (
        <div className="ideas-grid">
          {visible.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Lightbulb size={25} />}
            title={
              view === 'mine' && !mine.length
                ? 'No ideas posted yet'
                : view === 'interests' && !myInterests.length
                  ? 'No expressions of interest yet'
                  : 'No ideas found'
            }
            description={
              view === 'mine' && !mine.length
                ? 'Share a project you want to build and invite other students to collaborate.'
                : view === 'interests' && !myInterests.length
                  ? 'Browse ideas and express interest in something you want to build.'
                  : 'Try a different search or change your filters.'
            }
            action={
              view === 'mine' && !mine.length ? (
                <Button onClick={() => setCreating(true)}>Post an Idea</Button>
              ) : view === 'interests' && !myInterests.length ? (
                <Button
                  onClick={() => {
                    setView('all');
                    clearFilters();
                  }}
                >
                  Browse ideas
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
      {creating && (
        <IdeaEditorModal
          onClose={() => setCreating(false)}
          onSaved={(id) => {
            setCreating(false);
            navigate(`/ideas/${id}`);
          }}
        />
      )}
    </div>
  );
}
