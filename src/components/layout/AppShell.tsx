import { useEffect, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  Compass,
  UsersRound,
  Lightbulb,
  UserRound,
  LogOut,
  Menu,
  ChevronRight,
  LayoutGrid,
} from 'lucide-react';
import { Brand } from './Brand';
import { Avatar } from '../ui/Display';
import { ConfirmationDialog, Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { DemoAccountControl } from './DemoAccountControl';
import { useDemo } from '../../data/demo/DemoProvider';
import { studentById } from '../../data/demo/recruitment';
import { useWorkspaceAuth } from '../../data/supabase/WorkspaceAuth';
import { useToast } from '../ui/Toast';

export const destinations = [
  { path: '/opportunities', label: 'Opportunities', icon: Compass, phase: 4 },
  { path: '/open-slots', label: 'Open Slot', icon: UsersRound, phase: 3 },
  { path: '/ideas', label: 'Ideas', icon: Lightbulb, phase: 5 },
  { path: '/profile', label: 'My Profile', icon: UserRound, phase: 6 },
];

function SidebarContent({
  onNavigate,
  onSignOut,
}: {
  onNavigate?: () => void;
  onSignOut: () => void;
}) {
  const location = useLocation();
  const { state, mode } = useDemo();
  const auth = useWorkspaceAuth();
  const navigate = useNavigate();
  const student = studentById(state, state.activeStudentId);
  return (
    <div className="sidebar-content">
      <div className="sidebar-brand">
        <Brand onClick={onNavigate} />
      </div>
      <div className="workspace">
        <span className="workspace-mark">R</span>
        <div>
          <strong>RSET Campus</strong>
          <span>Student workspace</span>
        </div>
      </div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        <div className="nav-label">WORKSPACE</div>
        {destinations.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/profile'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `nav-link ${isActive || (path === '/open-slots' && location.pathname.startsWith('/teams/')) ? 'nav-link--active' : ''}`
            }
          >
            <Icon size={19} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
        {mode === 'demo' && (
          <>
            <div className="nav-divider" />
            <div className="nav-label">DEVELOPMENT</div>
            <NavLink
              end
              to="/component-preview"
              onClick={onNavigate}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link--active' : ''}`
              }
            >
              <LayoutGrid size={19} strokeWidth={1.8} />
              <span>Component preview</span>
            </NavLink>
          </>
        )}
        {auth.configured && (
          <>
            <div className="nav-divider" />
            <button
              type="button"
              className="nav-link workspace-mode-link"
              onClick={() => {
                onNavigate?.();
                if (mode === 'demo') navigate('/auth');
                else {
                  auth.selectMode('demo');
                  navigate('/open-slots');
                }
              }}
            >
              <UserRound size={19} />
              <span>
                {mode === 'demo'
                  ? 'Sign in to live workspace'
                  : 'Explore demo workspace'}
              </span>
            </button>
          </>
        )}
      </nav>
      <div className="sidebar-footer">
        <div className="preview-note">
          <span className="preview-indicator" />{' '}
          {mode === 'demo' ? 'Demo mode' : 'Live workspace'}{' '}
          <span className="preview-phase">
            {mode === 'demo' ? 'Fictional data' : 'Verified account'}
          </span>
        </div>
        <div className="account">
          <Avatar name={student.name} />
          <div>
            <strong>{student.name}</strong>
            <span>
              {student.department} · Year {student.year}
            </span>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label={mode === 'demo' ? 'Sign out of demo' : 'Sign out'}
            onClick={onSignOut}
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppShell() {
  const location = useLocation();
  const { storageIssue, mode, state } = useDemo();
  const { signOut: signOutLive } = useWorkspaceAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const student = studentById(state, state.activeStudentId);
  const [drawer, setDrawer] = useState(false);
  const [signOut, setSignOut] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const title =
    location.pathname === '/profile/new'
      ? 'Create profile'
      : location.pathname.startsWith('/profile/')
        ? 'Student profile'
        : location.pathname.startsWith('/teams/')
          ? 'Team details'
          : (destinations.find((destination) =>
              location.pathname.startsWith(destination.path),
            )?.label ?? 'Component preview');

  useEffect(() => {
    setDrawer(false);
  }, [location.pathname]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 900px)');
    function onResize(event: MediaQueryListEvent) {
      if (event.matches) setDrawer(false);
    }
    desktop.addEventListener('change', onResize);
    return () => desktop.removeEventListener('change', onResize);
  }, []);

  function requestSignOut() {
    setDrawer(false);
    setSignOut(true);
  }

  if (signedOut)
    return (
      <main className="signed-out">
        <Brand />
        <div className="card signed-out-card">
          <h1>Demo session ended</h1>
          <p>Return to the demo workspace to continue exploring SquadForge.</p>
          <Button onClick={() => setSignedOut(false)}>Return to demo</Button>
        </div>
      </main>
    );

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar">
        <SidebarContent onSignOut={requestSignOut} />
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="mobile-brand">
            <button
              type="button"
              className="icon-button mobile-menu"
              onClick={() => setDrawer(true)}
              aria-label="Open navigation"
              aria-expanded={drawer}
            >
              <Menu size={23} />
            </button>
            <Brand />
          </div>
          <div className="breadcrumb">
            <Link to={mode === 'demo' ? '/component-preview' : '/open-slots'}>
              Workspace
            </Link>
            <ChevronRight size={15} aria-hidden="true" />
            <span>{title}</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-campus">
              Rajagiri School of Engineering & Technology
            </span>
            {mode === 'demo' ? (
              <DemoAccountControl />
            ) : (
              <Link
                className="demo-account-trigger"
                to="/profile"
                aria-label="My student profile"
              >
                <Avatar name={student.name} className="demo-account-avatar" />
                <span>
                  <strong>{student.name}</strong>
                  <small>Verified account</small>
                </span>
              </Link>
            )}
          </div>
        </header>
        <main id="main-content" className="page-content" tabIndex={-1}>
          {storageIssue && (
            <p className="demo-storage-warning" role="alert">
              {storageIssue}
            </p>
          )}
          <Outlet />
        </main>
      </div>
      <Modal
        open={drawer}
        onClose={() => setDrawer(false)}
        title="Navigation"
        className="drawer"
      >
        <SidebarContent
          onNavigate={() => setDrawer(false)}
          onSignOut={requestSignOut}
        />
      </Modal>
      <ConfirmationDialog
        open={signOut}
        title={mode === 'demo' ? 'Leave the demo?' : 'Sign out?'}
        description={
          mode === 'demo'
            ? 'Your saved demo teams and applications will remain available.'
            : 'Your live workspace will remain saved in SquadForge.'
        }
        confirmLabel="Sign out"
        onClose={() => setSignOut(false)}
        onConfirm={async () => {
          setSignOut(false);
          if (mode === 'demo') setSignedOut(true);
          else
            try {
              await signOutLive();
              navigate('/auth', { replace: true });
            } catch (error) {
              notify({
                title: 'Unable to sign out',
                description: error instanceof Error ? error.message : undefined,
                variant: 'error',
              });
            }
        }}
      />
    </div>
  );
}
