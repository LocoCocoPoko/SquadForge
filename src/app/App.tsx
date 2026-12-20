import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  Link,
  useLocation,
} from 'react-router-dom';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { AppShell, destinations } from '../components/layout/AppShell';
import { ToastProvider } from '../components/ui/Toast';
import { Card } from '../components/ui/Display';
import { ComponentPreview } from './ComponentPreview';
import { ArrowLeft } from 'lucide-react';
import { LandingPage } from '../features/landing/LandingPage';
import { DemoProvider } from '../data/demo/DemoProvider';
import {
  WorkspaceAuth,
  useWorkspaceAuth,
} from '../data/supabase/WorkspaceAuth';
import { LiveProvider } from '../data/supabase/LiveProvider';
import { AuthPage } from '../features/auth/AuthPage';
import { OpenSlotsPage } from '../features/open-slots/OpenSlotsPage';
import { TeamDetailPage } from '../features/open-slots/TeamDetailPage';
import { OpportunitiesPage } from '../features/opportunities/OpportunitiesPage';
import { OpportunityDetailPage } from '../features/opportunities/OpportunityDetailPage';
import { PublicOpportunities } from '../features/opportunities/PublicOpportunities';
import { isOpportunityPath } from '../features/opportunities/opportunityNavigation';
import { IdeasPage } from '../features/ideas/IdeasPage';
import { IdeaDetailPage } from '../features/ideas/IdeaDetailPage';
import {
  CreateProfilePage,
  ProfilePage,
} from '../features/profiles/ProfilePage';

function RouteScroll() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);

  return null;
}

function WorkspaceGate() {
  const { mode, session, loading } = useWorkspaceAuth();
  const location = useLocation();
  if (mode === 'demo')
    return (
      <DemoProvider>
        <AppShell />
      </DemoProvider>
    );
  if (loading)
    return (
      <main className="auth-shell">
        <Card className="auth-card">
          <h1>Restoring session…</h1>
        </Card>
      </main>
    );
  if (!session?.user.email_confirmed_at) {
    if (isOpportunityPath(location.pathname)) return <PublicOpportunities />;
    return (
      <Navigate
        to="/auth"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }
  if (location.pathname === '/component-preview')
    return <Navigate to="/open-slots" replace />;
  return (
    <LiveProvider key={session.user.id} userId={session.user.id}>
      <AppShell />
    </LiveProvider>
  );
}

function WorkspaceNotifications({ children }: { children: ReactNode }) {
  const { mode, session } = useWorkspaceAuth();
  return (
    <ToastProvider
      key={
        mode === 'demo' ? 'demo' : `live-${session?.user.id ?? 'signed-out'}`
      }
    >
      {children}
    </ToastProvider>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <RouteScroll />
      <WorkspaceAuth>
        <WorkspaceNotifications>
          <Routes>
            <Route index element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route element={<WorkspaceGate />}>
              <Route path="/component-preview" element={<ComponentPreview />} />
              <Route path="/open-slots" element={<OpenSlotsPage />} />
              <Route path="/teams/:teamId" element={<TeamDetailPage />} />
              <Route path="/opportunities" element={<OpportunitiesPage />} />
              <Route
                path="/opportunities/:opportunityId"
                element={<OpportunityDetailPage />}
              />
              <Route path="/ideas" element={<IdeasPage />} />
              <Route path="/ideas/:ideaId" element={<IdeaDetailPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/profile/new" element={<CreateProfilePage />} />
              <Route path="/profile/:userId" element={<ProfilePage />} />
              {destinations
                .filter(
                  ({ path }) =>
                    path !== '/open-slots' &&
                    path !== '/opportunities' &&
                    path !== '/ideas' &&
                    path !== '/profile',
                )
                .map(({ path, label, icon: Icon, phase }) => (
                  <Route
                    key={path}
                    path={path}
                    element={
                      <Card className="planned-page">
                        <span className="empty-icon">
                          <Icon size={25} />
                        </span>
                        <h1>{label}</h1>
                        <p>
                          Scheduled for Phase {phase} of SquadForge development.
                        </p>
                        <Link
                          to="/component-preview"
                          className="button button--secondary"
                        >
                          <ArrowLeft size={16} /> Component preview
                        </Link>
                      </Card>
                    }
                  />
                ))}
            </Route>
            <Route path="*" element={<Navigate replace to="/" />} />
          </Routes>
        </WorkspaceNotifications>
      </WorkspaceAuth>
    </BrowserRouter>
  );
}
