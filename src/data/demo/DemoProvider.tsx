import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import type {
  DemoState,
  Idea,
  IdeaDraft,
  IdeaTeamDraft,
  ProjectDraft,
  Student,
  StudentProfileDraft,
  Team,
  TeamDraft,
} from '../../types/recruitment';
import { createDemoState } from './seed';
import {
  createTeam,
  decideApplication,
  migrateDemoState,
  removeTeamMember,
  setOpportunitySaved,
  studentById,
  submitApplication,
  validateDemoState,
} from './recruitment';
import {
  createIdea,
  editIdea,
  setIdeaStatus,
  expressIdeaInterest,
  withdrawIdeaInterest,
  declineIdeaInterest,
  formTeamFromIdea,
} from './ideas';
import {
  createProfile,
  updateProfile,
  addProject,
  editProject,
  removeProject,
} from './profiles';

const storageKey = 'squadforge.demo.recruitment.v1';

function readStoredState(): DemoState | null {
  const raw = localStorage.getItem(storageKey);
  return raw === null ? null : migrateDemoState(JSON.parse(raw));
}

function loadInitialState() {
  try {
    return { state: readStoredState() ?? createDemoState(), issue: '' };
  } catch {
    return {
      state: createDemoState(),
      issue:
        'Demo storage could not be loaded. Reset demo data to restore the sample workspace before making changes.',
    };
  }
}

export interface DemoContextValue {
  mode: 'demo' | 'live';
  state: DemoState;
  storageIssue: string;
  switchStudent: (id: string) => Promise<void>;
  resetDemo: () => Promise<void>;
  createTeam: (draft: TeamDraft) => Promise<Team>;
  apply: (
    teamId: string,
    roleId: string,
    introduction: string,
  ) => Promise<void>;
  decide: (
    applicationId: string,
    decision: 'accepted' | 'rejected',
  ) => Promise<void>;
  removeMember: (teamId: string, studentId: string) => Promise<void>;
  saveOpportunity: (opportunityId: string, saved: boolean) => Promise<void>;
  createIdea: (draft: IdeaDraft) => Promise<Idea>;
  editIdea: (ideaId: string, draft: IdeaDraft) => Promise<void>;
  setIdeaStatus: (ideaId: string, status: 'open' | 'closed') => Promise<void>;
  expressInterest: (ideaId: string) => Promise<void>;
  withdrawInterest: (ideaId: string) => Promise<void>;
  declineInterest: (ideaId: string, interestId: string) => Promise<void>;
  formIdeaTeam: (ideaId: string, draft: IdeaTeamDraft) => Promise<Team>;
  createProfile: (draft: StudentProfileDraft) => Promise<Student>;
  updateProfile: (
    studentId: string,
    draft: StudentProfileDraft,
  ) => Promise<void>;
  addProject: (draft: ProjectDraft) => Promise<void>;
  editProject: (projectId: string, draft: ProjectDraft) => Promise<void>;
  removeProject: (projectId: string) => Promise<void>;
}

export const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState(loadInitialState);
  const snapshot = useRef(view.state);

  const updateView = useCallback((state: DemoState, issue = '') => {
    snapshot.current = state;
    setView({ state, issue });
  }, []);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== storageKey && event.key !== null) return;
      const next = loadInitialState();
      updateView(next.state, next.issue);
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [updateView]);

  const transact = useCallback(
    async <Result,>(
      change: (state: DemoState) => { state: DemoState; result: Result },
      reset = false,
    ): Promise<Result> => {
      function commit() {
        let latest: DemoState;
        try {
          latest = reset
            ? createDemoState()
            : (readStoredState() ?? snapshot.current);
        } catch {
          throw new Error(
            'Demo storage could not be loaded. Reset demo data to restore it.',
          );
        }
        const next = change(latest);
        validateDemoState(next.state);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next.state));
        } catch {
          throw new Error(
            'Demo data could not be saved. Check browser storage and try again.',
          );
        }
        updateView(next.state);
        return next.result;
      }
      // Web Locks serializes simultaneous writes across browser tabs when supported.
      // Each transaction also reads the latest persisted state before validating the mutation.
      return navigator.locks
        ? navigator.locks.request(storageKey, commit)
        : commit();
    },
    [updateView],
  );

  useEffect(() => {
    // Persist the initial sample calendar or upgrade an earlier demo snapshot in place.
    // The transaction re-reads the latest record while holding the same write lock.
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw === null || [1, 2, 3].includes(JSON.parse(raw)?.version)) {
        void transact((state) => ({ state, result: undefined })).catch(() => {
          updateView(
            snapshot.current,
            'Demo storage could not be saved. Check browser storage or reset demo data to recover.',
          );
        });
      }
    } catch {
      /* The initial load already exposes invalid or unavailable storage. */
    }
  }, [transact, updateView]);

  const actorId = view.state.activeStudentId;
  const context: DemoContextValue = {
    mode: 'demo',
    state: view.state,
    storageIssue: view.issue,
    switchStudent: (id) =>
      transact((state) => {
        studentById(state, id);
        return { state: { ...state, activeStudentId: id }, result: undefined };
      }),
    resetDemo: () => transact((state) => ({ state, result: undefined }), true),
    createTeam: (draft) =>
      transact((state) => createTeam(state, actorId, draft)),
    apply: (teamId, roleId, introduction) =>
      transact((state) => ({
        state: submitApplication(state, actorId, teamId, roleId, introduction),
        result: undefined,
      })),
    decide: (applicationId, decision) =>
      transact((state) => ({
        state: decideApplication(state, actorId, applicationId, decision),
        result: undefined,
      })),
    removeMember: (teamId, studentId) =>
      transact((state) => ({
        state: removeTeamMember(state, actorId, teamId, studentId),
        result: undefined,
      })),
    saveOpportunity: (opportunityId, saved) =>
      transact((state) => ({
        state: setOpportunitySaved(state, actorId, opportunityId, saved),
        result: undefined,
      })),
    createIdea: (draft) =>
      transact((state) => createIdea(state, actorId, draft)),
    editIdea: (ideaId, draft) =>
      transact((state) => ({
        state: editIdea(state, actorId, ideaId, draft),
        result: undefined,
      })),
    setIdeaStatus: (ideaId, status) =>
      transact((state) => ({
        state: setIdeaStatus(state, actorId, ideaId, status),
        result: undefined,
      })),
    expressInterest: (ideaId) =>
      transact((state) => ({
        state: expressIdeaInterest(state, actorId, ideaId),
        result: undefined,
      })),
    withdrawInterest: (ideaId) =>
      transact((state) => ({
        state: withdrawIdeaInterest(state, actorId, ideaId),
        result: undefined,
      })),
    declineInterest: (ideaId, interestId) =>
      transact((state) => ({
        state: declineIdeaInterest(state, actorId, ideaId, interestId),
        result: undefined,
      })),
    formIdeaTeam: (ideaId, draft) =>
      transact((state) => formTeamFromIdea(state, actorId, ideaId, draft)),
    createProfile: (draft) =>
      transact((state) => createProfile(state, actorId, draft)),
    updateProfile: (studentId, draft) =>
      transact((state) => ({
        state: updateProfile(state, actorId, studentId, draft),
        result: undefined,
      })),
    addProject: (draft) =>
      transact((state) => ({
        state: addProject(state, actorId, draft),
        result: undefined,
      })),
    editProject: (projectId, draft) =>
      transact((state) => ({
        state: editProject(state, actorId, projectId, draft),
        result: undefined,
      })),
    removeProject: (projectId) =>
      transact((state) => ({
        state: removeProject(state, actorId, projectId),
        result: undefined,
      })),
  };

  return (
    <DemoContext.Provider value={context}>{children}</DemoContext.Provider>
  );
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error('DemoProvider is required.');
  return context;
}
