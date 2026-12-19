import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CirclePlus,
  Code2,
  Layers,
  UsersRound,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import {
  Avatar,
  Card,
  EmptyState,
  FilterChip,
  LoadingSkeleton,
  ProgressBar,
  RoleSlot,
  SkillChip,
  StatusBadge,
} from '../components/ui/Display';
import type { SkillCategory } from '../components/ui/Display';
import { Input, SearchField, Select, Textarea } from '../components/ui/Fields';
import { ConfirmationDialog, Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';

const skills: { name: string; category: SkillCategory }[] = [
  { name: 'React', category: 'frontend' },
  { name: 'Node.js', category: 'backend' },
  { name: 'Figma', category: 'design' },
  { name: 'PostgreSQL', category: 'database' },
  { name: 'Communication', category: 'other' },
];
const filters = [
  { name: 'All skills', value: 'all' },
  { name: 'Frontend', value: 'frontend' },
  { name: 'Backend', value: 'backend' },
  { name: 'Design', value: 'design' },
];
const initialRoles = [
  { name: 'Frontend developer', skill: 'React', filled: true },
  { name: 'Backend developer', skill: 'Node.js', filled: false },
  { name: 'UI/UX designer', skill: 'Figma', filled: false },
  { name: 'Database developer', skill: 'PostgreSQL', filled: true },
];

export function ComponentPreview() {
  const notify = useToast();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filled, setFilled] = useState(false);
  const loadingTimer = useRef<number | undefined>(undefined);
  const matchingSkills = skills.filter(
    (skill) =>
      (filter === 'all' || skill.category === filter) &&
      skill.name.toLowerCase().includes(search.toLowerCase()),
  );

  useEffect(() => () => window.clearTimeout(loadingTimer.current), []);

  function openModal() {
    setName('');
    setRole('');
    setDescription('');
    setError(false);
    setModal(true);
  }
  function saveExample(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !role) {
      setError(true);
      return;
    }
    setModal(false);
    notify({
      title: 'Preview form submitted',
      description: `${name.trim()} · ${role}`,
    });
  }
  function previewLoading() {
    setLoading(true);
    loadingTimer.current = window.setTimeout(() => {
      setLoading(false);
      notify({ title: 'Loading complete' });
    }, 1000);
  }
  function resetPreview() {
    setSearch('');
    setFilter('all');
    setFilled(false);
    setConfirm(false);
    notify({ title: 'Preview reset' });
  }

  return (
    <div className="preview-page">
      <header className="page-intro">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-line" /> DESIGN SYSTEM
          </p>
          <h1>
            Made for better teams<span className="heading-period">.</span>
          </h1>
          <p>
            Explore SquadForge's shared components, styles and interactions.
          </p>
        </div>
        <Button
          variant="secondary"
          icon={<SlidersHorizontal size={17} />}
          onClick={() => setConfirm(true)}
        >
          Reset preview
        </Button>
      </header>
      <div className="preview-grid">
        <Card className="example-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">COMPOSITION</span>
              <h2>Team card</h2>
            </div>
            <span className="card-icon">
              <UsersRound size={21} strokeWidth={1.8} />
            </span>
          </div>
          <div className="team-example">
            <div className="team-top">
              <div className="team-emblem">
                <Code2 size={25} strokeWidth={1.9} />
              </div>
              <div className="team-title">
                <h3>Neural Nomads</h3>
                <p>Demo hackathon · RSET</p>
              </div>
              <StatusBadge status="open" />
            </div>
            <p className="team-description">
              Building a smarter campus experience through interdisciplinary
              collaboration.
            </p>
            <div className="chip-row">
              <SkillChip category="frontend">React</SkillChip>
              <SkillChip category="backend">Node.js</SkillChip>
              <SkillChip category="design">Figma</SkillChip>
            </div>
            <div className="team-bottom">
              <div className="members">
                <div className="avatar-stack">
                  <Avatar name="Maya Thomas" />
                  <Avatar name="Arjun Joseph" tone="teal" />
                  {filled && <Avatar name="Diya Paul" tone="rose" />}
                </div>
                <span>{filled ? '3' : '2'} of 4 members</span>
              </div>
              <Button icon={<ArrowUpRight size={16} />} onClick={openModal}>
                Preview form
              </Button>
            </div>
          </div>
          <div className="demo-note">
            <Layers size={15} />
            <span>
              Sample content to demonstrate how shared components fit together.
            </span>
          </div>
        </Card>
        <Card className="role-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">TEAM AVAILABILITY</span>
              <h2>Role slots &amp; progress</h2>
            </div>
            <span className="card-icon">
              <Zap size={21} strokeWidth={1.8} />
            </span>
          </div>
          <ProgressBar
            value={filled ? 3 : 2}
            max={4}
            label={`${filled ? 3 : 2} of 4 positions filled`}
          />
          <div className="roles-list">
            {initialRoles.map((item, index) => (
              <RoleSlot
                key={item.name}
                {...item}
                filled={item.filled || (index === 1 && filled)}
              />
            ))}
          </div>
          <Button
            variant="secondary"
            icon={
              filled ? (
                <SlidersHorizontal size={16} />
              ) : (
                <CirclePlus size={16} />
              )
            }
            className="w-full"
            onClick={() => {
              setFilled(!filled);
              notify({
                title: filled ? 'Example role reopened' : 'Example role filled',
              });
            }}
          >
            {filled ? 'Reopen example role' : 'Fill example role'}
          </Button>
        </Card>
        <Card className="skills-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">DISCOVERY</span>
              <h2>Search &amp; filters</h2>
            </div>
          </div>
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search skills..."
            label="Search example skills"
          />
          <div className="filter-row">
            {filters.map(({ name: label, value }) => (
              <FilterChip
                key={value}
                active={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </FilterChip>
            ))}
          </div>
          <div className="skill-results">
            {matchingSkills.length ? (
              <div className="chip-row">
                {matchingSkills.map((skill) => (
                  <SkillChip key={skill.name} category={skill.category}>
                    {skill.name}
                  </SkillChip>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No matching skills"
                description="Try a different search or filter."
                action={
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setSearch('');
                      setFilter('all');
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            )}
          </div>
        </Card>
        <Card className="actions-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">INTERACTION</span>
              <h2>Buttons &amp; statuses</h2>
            </div>
          </div>
          <div className="button-examples">
            <Button icon={<CirclePlus size={17} />} onClick={openModal}>
              Primary
            </Button>
            <Button
              variant="secondary"
              onClick={() => notify({ title: 'Secondary action' })}
            >
              Secondary
            </Button>
            <Button
              variant="ghost"
              icon={<ChevronRight size={16} />}
              onClick={() => notify({ title: 'Details action' })}
            >
              Details
            </Button>
          </div>
          <div className="button-examples">
            <Button variant="danger" onClick={() => setConfirm(true)}>
              Confirm action
            </Button>
            <Button
              variant="secondary"
              loading={loading}
              onClick={previewLoading}
            >
              Loading state
            </Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="status-row">
            <StatusBadge status="open" />
            <StatusBadge status="filled" />
            <StatusBadge status="pending" />
            <StatusBadge status="closed" />
            <StatusBadge status="online" />
          </div>
        </Card>
        <Card className="states-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">FEEDBACK</span>
              <h2>Empty &amp; loading states</h2>
            </div>
          </div>
          <div className="states-inner">
            <div className="state-example">
              <EmptyState
                title="Nothing here yet"
                description="New results will appear here."
              />
            </div>
            <div className="state-example loading-example">
              <LoadingSkeleton />
              <span className="field-hint">Loading preview</span>
            </div>
          </div>
        </Card>
        <Card className="tokens-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">FOUNDATIONS</span>
              <h2>Colors &amp; typography</h2>
            </div>
          </div>
          <div className="swatches">
            {[
              { color: '#5146d8', name: 'Indigo' },
              { color: '#172033', name: 'Ink' },
              { color: '#687386', name: 'Muted' },
              { color: '#e6e8ef', name: 'Border' },
              { color: '#f8f9fc', name: 'Canvas' },
            ].map(({ color, name: label }) => (
              <div className="swatch" key={color}>
                <span style={{ background: color }} />
                <small>{label}</small>
                <code>{color}</code>
              </div>
            ))}
          </div>
          <div className="type-example">
            <strong>Aa</strong>
            <div>
              <h3>Inter</h3>
              <p>Clear, readable and consistent.</p>
            </div>
          </div>
        </Card>
      </div>
      <footer className="preview-footer">
        <span>
          <Check size={15} /> Shared UI library · Phase 1
        </span>
        <span>SquadForge · RSET</span>
      </footer>
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Preview form"
        description="Try the shared input, select and dialog components."
      >
        <form className="example-form" noValidate onSubmit={saveExample}>
          <Input
            required
            label="Name"
            placeholder="Enter a name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={error && !name.trim() ? 'Please enter a name.' : undefined}
          />
          <Select
            required
            label="Preferred role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            error={error && !role ? 'Choose a role.' : undefined}
          >
            <option value="">Select a role</option>
            <option>Frontend developer</option>
            <option>Backend developer</option>
            <option>UI/UX designer</option>
            <option>Database developer</option>
          </Select>
          <Textarea
            label="Notes"
            placeholder="Add an optional note..."
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit preview</Button>
          </div>
        </form>
      </Modal>
      <ConfirmationDialog
        open={confirm}
        title="Reset the component preview?"
        description="This will restore the default search, filters and role slots."
        confirmLabel="Reset preview"
        onClose={() => setConfirm(false)}
        onConfirm={resetPreview}
      />
    </div>
  );
}
