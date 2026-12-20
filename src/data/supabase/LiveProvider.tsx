import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RefreshCw, UserRound } from 'lucide-react';
import { Brand } from '../../components/layout/Brand';
import { Card, LoadingSkeleton } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { ProfileEditor } from '../../features/profiles/ProfileEditor';
import type { DemoState } from '../../types/recruitment';
import { DemoContext } from '../demo/DemoProvider';
import type { DemoContextValue } from '../demo/DemoProvider';
import { normalizeProfile, normalizeProject } from '../demo/profiles';
import { supabase } from './client';
import { useWorkspaceAuth } from './WorkspaceAuth';
import { isOpportunityPath } from '../../features/opportunities/opportunityNavigation';

function workspaceResult(value: unknown, id: string): DemoState {
  if (typeof value !== 'object' || value === null)
    throw new Error('The workspace returned an invalid response.');
  const data = value as DemoState;
  if (
    data.version !== 4 ||
    data.activeStudentId !== id ||
    ![
      data.students,
      data.teams,
      data.roles,
      data.members,
      data.applications,
      data.opportunities,
      data.savedOpportunities,
      data.ideas,
      data.ideaInterests,
      data.projects,
    ].every(Array.isArray)
  )
    throw new Error('The workspace returned an invalid response.');
  return data;
}

export function LiveProvider({
  userId,
  children,
}: {
  userId: string;
  children: ReactNode;
}) {
  const { signOut } = useWorkspaceAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useToast();
  const [state, setState] = useState<DemoState | null>(null);
  const [issue, setIssue] = useState('');
  const [busy, setBusy] = useState(true);
  const generation = useRef(0);
  const mounted = useRef(false);
  const mutation = useRef(false);

  const refresh = useCallback(async () => {
    if (!supabase) throw new Error('Supabase is unavailable.');
    const request = ++generation.current;
    const { data, error } = await supabase.rpc('squadforge_snapshot');
    if (error) throw new Error(error.message);
    const next = workspaceResult(data, userId);
    if (mounted.current && request === generation.current) {
      setState(next);
      setIssue('');
      setBusy(false);
    }
    return next;
  }, [userId]);

  const retry = useCallback(async () => {
    try {
      await refresh();
    } catch (error) {
      if (mounted.current) {
        setIssue(
          error instanceof Error
            ? error.message
            : 'Unable to load your workspace.',
        );
        setBusy(false);
      }
    }
  }, [refresh]);

  useEffect(() => {
    mounted.current = true;
    void retry();
    function backgroundRefresh() {
      if (!mutation.current && document.visibilityState === 'visible')
        void retry();
    }
    const interval = window.setInterval(backgroundRefresh, 20000);
    window.addEventListener('focus', backgroundRefresh);
    return () => {
      mounted.current = false;
      generation.current++;
      window.clearInterval(interval);
      window.removeEventListener('focus', backgroundRefresh);
    };
  }, [retry]);

  async function command(action: string, payload: Record<string, unknown>) {
    if (!supabase) throw new Error('Supabase is unavailable.');
    if (mutation.current)
      throw new Error(
        'Another workspace change is being saved. Please try again.',
      );
    mutation.current = true;
    generation.current++;
    try {
      const { data: id, error } = await supabase.rpc('squadforge_mutate', {
        action,
        payload,
      });
      if (error) throw new Error(error.message);
      try {
        const next = await refresh();
        return { id, state: next };
      } catch {
        setState(null);
        setIssue(
          'Your change was saved, but the workspace could not refresh. Retry to load the latest records.',
        );
        throw new Error('Your change was saved. Please refresh the workspace.');
      }
    } finally {
      mutation.current = false;
    }
  }

  const blocked = async () => {
    throw new Error(
      'Demo account actions are unavailable in the authenticated workspace.',
    );
  };
  async function leaveWorkspace() {
    try {
      await signOut();
      navigate('/auth', { replace: true });
    } catch (error) {
      notify({
        title: 'Unable to sign out',
        description:
          error instanceof Error ? error.message : 'Please try again.',
        variant: 'error',
      });
    }
  }
  if (!state)
    return (
      <main className="auth-shell">
        <Brand />
        <Card className="auth-card">
          <h1>{busy ? 'Loading workspace' : 'Unable to load workspace'}</h1>
          {busy ? (
            <LoadingSkeleton label="Loading your campus records" />
          ) : (
            <>
              <p role="alert">{issue}</p>
              <Button
                icon={<RefreshCw size={16} />}
                onClick={() => {
                  setBusy(true);
                  void retry();
                }}
              >
                Retry connection
              </Button>
              <Button variant="secondary" onClick={leaveWorkspace}>
                Sign out
              </Button>
            </>
          )}
        </Card>
      </main>
    );

  const context: DemoContextValue = {
    mode: 'live',
    state,
    storageIssue: issue,
    switchStudent: blocked,
    resetDemo: blocked,
    createTeam: async (draft) => {
      const result = await command('create_team', { draft });
      return result.state.teams.find((t) => t.id === result.id)!;
    },
    apply: async (teamId, roleId, introduction) => {
      await command('apply', { teamId, roleId, introduction });
    },
    decide: async (applicationId, decision) => {
      await command('decide', { applicationId, decision });
    },
    removeMember: async (teamId, studentId) => {
      await command('remove_member', { teamId, studentId });
    },
    saveOpportunity: async (opportunityId, saved) => {
      await command('save_opportunity', { opportunityId, saved });
    },
    createIdea: async (draft) => {
      const result = await command('create_idea', { draft });
      return result.state.ideas.find((i) => i.id === result.id)!;
    },
    editIdea: async (ideaId, draft) => {
      await command('edit_idea', { ideaId, draft });
    },
    setIdeaStatus: async (ideaId, status) => {
      await command('set_idea_status', { ideaId, status });
    },
    expressInterest: async (ideaId) => {
      await command('express_interest', { ideaId });
    },
    withdrawInterest: async (ideaId) => {
      await command('withdraw_interest', { ideaId });
    },
    declineInterest: async (ideaId, interestId) => {
      await command('decline_interest', { ideaId, interestId });
    },
    formIdeaTeam: async (ideaId, draft) => {
      const result = await command('form_idea_team', { ideaId, draft });
      return result.state.teams.find((t) => t.id === result.id)!;
    },
    createProfile: async (draft) => {
      const result = await command('save_profile', {
        draft: normalizeProfile(draft),
      });
      return result.state.students.find((s) => s.id === userId)!;
    },
    updateProfile: async (studentId, draft) => {
      if (studentId !== userId)
        throw new Error('You can only edit your own profile.');
      await command('save_profile', { draft: normalizeProfile(draft) });
    },
    addProject: async (draft) => {
      await command('add_project', { draft: normalizeProject(draft) });
    },
    editProject: async (projectId, draft) => {
      await command('edit_project', {
        projectId,
        draft: normalizeProject(draft),
      });
    },
    removeProject: async (projectId) => {
      await command('remove_project', { projectId });
    },
  };
  const ownProfile = state.students.find((s) => s.id === userId);
  return (
    <DemoContext.Provider value={context}>
      {ownProfile ? (
        children
      ) : (
        <main className="auth-shell onboarding-shell">
          <Brand />
          <Card className="auth-card onboarding-card">
            <div className="auth-icon">
              <UserRound size={24} />
            </div>
            <h1>Create your student profile</h1>
            <p>
              Complete your academic details to join the verified student
              workspace. Projects and profile links are optional.
            </p>
            <ProfileEditor
              onCancel={leaveWorkspace}
              onSaved={() => {
                if (!isOpportunityPath(location.pathname)) navigate('/profile');
              }}
            />
          </Card>
        </main>
      )}
    </DemoContext.Provider>
  );
}
