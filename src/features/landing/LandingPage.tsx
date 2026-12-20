import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Code2,
  Compass,
  Lightbulb,
  Menu,
  Search,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { Brand } from '../../components/layout/Brand';
import {
  Avatar,
  Card,
  ProgressBar,
  RoleSlot,
  SkillChip,
  StatusBadge,
} from '../../components/ui/Display';
import { Modal } from '../../components/ui/Modal';
import { useWorkspaceAuth } from '../../data/supabase/WorkspaceAuth';
import './landing.css';

const mainLinks = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Opportunities', href: '/opportunities' },
];

const steps = [
  {
    icon: Compass,
    title: 'Find your next challenge',
    description:
      'Discover hackathons, competitions and student-led projects that spark your interest.',
  },
  {
    icon: UsersRound,
    title: 'Connect with your team',
    description:
      'Find an open role that fits your skills, or recruit students with complementary strengths.',
  },
  {
    icon: BookOpenCheck,
    title: 'Build something together',
    description:
      'Bring your team together, fill the missing roles and take your idea forward.',
  },
];

const features = [
  {
    icon: UsersRound,
    name: 'Open Slot',
    description:
      'Find roles that match your skills, or recruit for the ones your team needs.',
    action: 'Find a team',
    href: '/open-slots',
  },
  {
    icon: Compass,
    name: 'Opportunities',
    description:
      'Discover campus events and start forming a team for your next challenge.',
    action: 'Explore opportunities',
    href: '/opportunities',
  },
  {
    icon: Lightbulb,
    name: 'Idea-to-Team',
    description:
      'Share a project idea and find people who want to help make it happen.',
    action: 'Discover ideas',
    href: '/ideas',
  },
  {
    icon: UserRound,
    name: 'Student profiles',
    description:
      'Showcase your skills, interests and projects so teammates can discover you.',
    action: 'View profiles',
    href: '/profile',
  },
];

function MainLinks({ onClick }: { onClick?: () => void }) {
  return mainLinks.map(({ label, href }) =>
    href.startsWith('#') ? (
      <a key={href} href={href} onClick={onClick}>
        {label}
      </a>
    ) : (
      <Link key={href} to={href} onClick={onClick}>
        {label}
      </Link>
    ),
  );
}

function LandingHeader() {
  const { configured } = useWorkspaceAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 761px)');
    function onResize(event: MediaQueryListEvent) {
      if (event.matches) setMenuOpen(false);
    }
    desktop.addEventListener('change', onResize);
    return () => desktop.removeEventListener('change', onResize);
  }, []);

  return (
    <header className="landing-header">
      <div className="landing-container landing-header-inner">
        <Brand />
        <nav className="landing-desktop-nav" aria-label="Main navigation">
          <MainLinks />
          {configured && <Link to="/auth">Sign in</Link>}
        </nav>
        <Link
          className="button button--primary landing-header-cta"
          to="/open-slots"
        >
          Find Your Team <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <button
          type="button"
          className="icon-button landing-menu-toggle"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <Menu size={24} aria-hidden="true" />
        </button>
      </div>
      <Modal
        open={menuOpen}
        title="Explore SquadForge"
        onClose={() => setMenuOpen(false)}
      >
        <nav className="landing-mobile-nav" aria-label="Main navigation">
          <MainLinks onClick={() => setMenuOpen(false)} />
          {configured && (
            <Link to="/auth" onClick={() => setMenuOpen(false)}>
              Sign in
            </Link>
          )}
          <Link
            className="button button--primary"
            to="/open-slots"
            onClick={() => setMenuOpen(false)}
          >
            Find Your Team <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </nav>
      </Modal>
    </header>
  );
}

function WorkspacePreview() {
  return (
    <figure
      className="landing-preview"
      aria-label="Example SquadForge workspace showing a recruiting student team and its available roles"
    >
      <div className="landing-preview-window">
        <div className="preview-window-header">
          <div className="preview-window-identity">
            <span className="preview-window-mark">
              <UsersRound size={17} aria-hidden="true" />
            </span>
            <div>
              <strong>Open Slot</strong>
              <span>Find your team</span>
            </div>
          </div>
          <span className="preview-window-caption">
            <span aria-hidden="true" /> Sample workspace
          </span>
        </div>

        <Card className="landing-team-preview">
          <div className="landing-team-header">
            <span className="landing-team-emblem">
              <Code2 size={25} aria-hidden="true" />
            </span>
            <div className="landing-team-name">
              <h2>Neural Nomads</h2>
              <p>Campus build challenge</p>
            </div>
            <StatusBadge status="open" />
          </div>
          <p className="landing-team-description">
            Build a campus event tracker. Looking for a backend developer and
            UI/UX designer.
          </p>
          <div className="chip-row">
            <SkillChip category="frontend">React</SkillChip>
            <SkillChip category="backend">Node.js</SkillChip>
            <SkillChip category="design">Figma</SkillChip>
            <SkillChip category="database">PostgreSQL</SkillChip>
          </div>
          <div className="landing-team-progress">
            <div className="landing-team-members">
              <div className="avatar-stack">
                <Avatar name="Maya Thomas" />
                <Avatar name="Arjun Joseph" tone="teal" />
              </div>
              <span>Maya Thomas · Arjun Joseph</span>
            </div>
            <ProgressBar value={2} max={4} label="Team completion" />
          </div>
          <div className="landing-role-preview">
            <h3>Team roles</h3>
            <RoleSlot name="Frontend developer" filled />
            <RoleSlot name="Backend developer" filled={false} />
            <RoleSlot name="UI/UX designer" filled={false} />
            <RoleSlot name="Database developer" filled />
          </div>
          <Link
            className="button button--primary landing-preview-action"
            to="/open-slots"
          >
            Explore Open Slot <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </Card>
      </div>
    </figure>
  );
}

export function LandingPage() {
  return (
    <div className="landing-page">
      <a href="#landing-main" className="skip-link">
        Skip to content
      </a>
      <LandingHeader />
      <main id="landing-main" tabIndex={-1}>
        <section className="landing-hero" aria-labelledby="landing-headline">
          <div className="landing-container landing-hero-inner">
            <div className="landing-hero-copy">
              <h1 id="landing-headline">
                RSET Hackathon Roster
              </h1>
              <p className="landing-hero-description">
                Find builders for your next sprint. Browse campus hackathons,
                recruit for open roles, and connect with students who have the
                skills your team needs.
              </p>
              <div className="landing-hero-actions">
                <Link
                  to="/open-slots"
                  className="button button--primary landing-cta"
                >
                  Find Your Team <ArrowRight size={19} aria-hidden="true" />
                </Link>
                <Link
                  to="/opportunities"
                  className="button button--secondary landing-cta"
                >
                  <Search size={19} aria-hidden="true" /> Explore Opportunities
                </Link>
              </div>
              <div className="landing-hero-note">
                <p>
                  Open to RSET students across departments and academic years.
                </p>
              </div>
            </div>
            <WorkspacePreview />
          </div>
        </section>

        <section
          id="how-it-works"
          className="landing-section landing-how"
          aria-labelledby="how-heading"
        >
          <div className="landing-container">
            <div className="landing-section-heading">
              <h2 id="how-heading">From challenge to roster</h2>
            </div>
            <ol className="landing-steps">
              {steps.map(({ icon: Icon, title, description }) => (
                <li key={title} className="landing-step">
                  <div className="landing-step-top">
                    <span className="landing-step-icon">
                      <Icon size={24} strokeWidth={1.85} aria-hidden="true" />
                    </span>
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="features"
          className="landing-section landing-features"
          aria-labelledby="features-heading"
        >
          <div className="landing-container">
            <div className="landing-section-heading">
              <h2 id="features-heading">Explore the workspace</h2>
            </div>
            <div className="landing-feature-grid">
              {features.map(
                ({ icon: Icon, name, description, action, href }) => (
                  <Card key={name} className="landing-feature-card">
                    <span
                      className="landing-feature-icon"
                    >
                      <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <h3>{name}</h3>
                    <p>{description}</p>
                    <Link to={href} className="landing-feature-link">
                      {action} <ArrowRight size={17} aria-hidden="true" />
                    </Link>
                  </Card>
                ),
              )}
            </div>
          </div>
        </section>

        <section className="landing-bottom" aria-labelledby="bottom-heading">
          <div className="landing-container">
            <div className="landing-bottom-inner">
              <div>
                <h2 id="bottom-heading">Ready to fill your roster?</h2>
                <p>
                  Find open positions or publish the roles your team needs.
                </p>
              </div>
              <Link
                to="/open-slots"
                className="button button--primary landing-cta"
              >
                Find Your Team <ArrowRight size={19} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container">
          <div className="landing-footer-main">
            <div className="landing-footer-brand">
              <Brand onClick={() => window.scrollTo(0, 0)} />
              <p>
                Team formation and collaboration for students of Rajagiri School
                of Engineering &amp; Technology.
              </p>
            </div>
            <nav aria-label="Platform links" className="landing-footer-nav">
              <h2>Explore</h2>
              <Link to="/open-slots">Open Slot</Link>
              <Link to="/opportunities">Opportunities</Link>
              <Link to="/ideas">Ideas</Link>
              <Link to="/profile">Student profiles</Link>
            </nav>
            <nav aria-label="About SquadForge" className="landing-footer-nav">
              <h2>Learn more</h2>
              <a href="#how-it-works">How it works</a>
              <a href="#features">Features</a>
            </nav>
          </div>
          <div className="landing-footer-bottom">
            <span>© {new Date().getFullYear()} SquadForge</span>
            <span>Built for the RSET student community.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
