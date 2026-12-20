import { createContext, useContext, useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Brand } from '../../components/layout/Brand';
import { Button } from '../../components/ui/Button';
import { Card, LoadingSkeleton } from '../../components/ui/Display';
import { DemoContext } from '../../data/demo/DemoProvider';
import { supabase } from '../../data/supabase/client';
import type { DemoOpportunity } from '../../types/recruitment';
import { opportunitySignIn } from './opportunityNavigation';
import './opportunities.css';

const PublicCatalog = createContext<DemoOpportunity[] | null>(null);

export function useOpportunityAccess() {
  const workspace = useContext(DemoContext);
  const catalog = useContext(PublicCatalog);
  if (workspace) return { workspace, opportunities: workspace.state.opportunities };
  if (catalog) return { workspace: null, opportunities: catalog };
  throw new Error('Opportunity catalog is unavailable.');
}

export function PublicOpportunities() {
  const location = useLocation();
  const [catalog, setCatalog] = useState<DemoOpportunity[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!supabase) throw new Error('Supabase is unavailable.');
        const { data, error } = await supabase.rpc('squadforge_public_opportunities');
        if (error || !Array.isArray(data)) throw new Error('Invalid catalog response.');
        if (active) setCatalog(data as DemoOpportunity[]);
      } catch {
        if (active) setError(true);
      }
    }
    void load();
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="public-opportunities-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="auth-header public-opportunity-header">
        <Brand />
        <Link
          className="button button--primary"
          to={opportunitySignIn(location.pathname + location.search)}
        >
          Sign in
        </Link>
      </header>
      <main id="main-content" className="page-content" tabIndex={-1}>
        {catalog ? (
          <PublicCatalog.Provider value={catalog}>
            <Outlet />
          </PublicCatalog.Provider>
        ) : (
          <Card className="opportunity-not-found">
            {error ? (
              <>
                <h1>Unable to load opportunities</h1>
                <p role="alert">The public catalog could not be loaded. Please try again.</p>
                <Button onClick={() => { setError(false); setAttempt((value) => value + 1); }}>Retry</Button>
              </>
            ) : (
              <LoadingSkeleton label="Loading opportunities" />
            )}
          </Card>
        )}
      </main>
    </div>
  );
}
