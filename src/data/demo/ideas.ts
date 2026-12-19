import {
  ideaCategories,
  ideaInterestTopics,
  ideaKinds,
  participationModes,
} from '../../types/recruitment';
import type {
  DemoState,
  Idea,
  IdeaDraft,
  IdeaInterest,
  IdeaTeamDraft,
  Team,
  TeamMember,
} from '../../types/recruitment';
import { skills } from '../recruitmentCatalog';
import { createTeam, requireActor, teamRoles } from './recruitment';

export function ideaById(state: DemoState, id: string) {
  const idea = state.ideas.find((item) => item.id === id);
  if (!idea) throw new Error('Idea was not found.');
  return idea;
}

export function interestsForIdea(state: DemoState, ideaId: string) {
  return state.ideaInterests.filter((item) => item.ideaId === ideaId);
}

export function interestedStudents(state: DemoState, ideaId: string) {
  return interestsForIdea(state, ideaId).filter(
    (item) => item.status === 'interested',
  );
}

export function ideaInterestCount(state: DemoState, ideaId: string) {
  if (state.ideaInterestCounts) return state.ideaInterestCounts[ideaId] ?? 0;
  return interestsForIdea(state, ideaId).filter(
    (item) => item.status === 'interested' || item.status === 'accepted',
  ).length;
}

export function studentIdeaInterest(
  state: DemoState,
  ideaId: string,
  userId: string,
) {
  return state.ideaInterests.find(
    (item) => item.ideaId === ideaId && item.userId === userId,
  );
}

export function teamForIdea(state: DemoState, ideaId: string) {
  return state.teams.find((team) => team.ideaId === ideaId);
}

function requireCreator(state: DemoState, actorId: string, ideaId: string) {
  requireActor(state, actorId);
  const idea = ideaById(state, ideaId);
  if (idea.creatorId !== actorId)
    throw new Error('Only the idea creator can manage this idea.');
  return idea;
}

function validateIdeaDraft(draft: IdeaDraft): IdeaDraft {
  const title = draft.title.trim();
  const description = draft.description.trim();
  const collaborators = draft.collaborators.trim();
  if (!title || title.length > 80)
    throw new Error('Enter an idea title of up to 80 characters.');
  if (!description || description.length > 500)
    throw new Error('Enter a description of up to 500 characters.');
  if (!collaborators || collaborators.length > 200)
    throw new Error(
      'Describe the collaborators you need in up to 200 characters.',
    );
  if (
    !ideaCategories.includes(draft.category) ||
    !ideaKinds.includes(draft.kind) ||
    !participationModes.includes(draft.mode)
  )
    throw new Error(
      'Choose a valid category, idea type and participation mode.',
    );
  if (
    !Number.isInteger(draft.desiredTeamSize) ||
    draft.desiredTeamSize < 2 ||
    draft.desiredTeamSize > 8
  )
    throw new Error('Desired team size must be between 2 and 8 students.');
  const validSkills = new Set(skills.map((skill) => skill.name));
  const validTopics = new Set<string>(ideaInterestTopics);
  if (
    !draft.skills.length ||
    draft.skills.some((skill) => !validSkills.has(skill))
  )
    throw new Error('Choose at least one valid required skill.');
  if (
    !draft.interests.length ||
    draft.interests.some((interest) => !validTopics.has(interest))
  )
    throw new Error('Choose at least one valid interest.');
  return {
    ...draft,
    title,
    description,
    collaborators,
    skills: [...new Set(draft.skills)],
    interests: [...new Set(draft.interests)],
  };
}

export function createIdea(
  state: DemoState,
  actorId: string,
  draft: IdeaDraft,
): { state: DemoState; result: Idea } {
  requireActor(state, actorId);
  const now = new Date().toISOString();
  const idea: Idea = {
    ...validateIdeaDraft(draft),
    id: crypto.randomUUID(),
    creatorId: actorId,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };
  return { state: { ...state, ideas: [idea, ...state.ideas] }, result: idea };
}

export function editIdea(
  state: DemoState,
  actorId: string,
  ideaId: string,
  draft: IdeaDraft,
): DemoState {
  const idea = requireCreator(state, actorId, ideaId);
  if (idea.status === 'formed')
    throw new Error('This idea already has a linked team.');
  const updated = {
    ...idea,
    ...validateIdeaDraft(draft),
    updatedAt: new Date().toISOString(),
  };
  return {
    ...state,
    ideas: state.ideas.map((item) => (item.id === ideaId ? updated : item)),
  };
}

export function setIdeaStatus(
  state: DemoState,
  actorId: string,
  ideaId: string,
  status: 'open' | 'closed',
): DemoState {
  const idea = requireCreator(state, actorId, ideaId);
  if (idea.status === 'formed')
    throw new Error('A team has already been formed for this idea.');
  if (idea.status === status) return state;
  return {
    ...state,
    ideas: state.ideas.map((item) =>
      item.id === ideaId
        ? { ...item, status, updatedAt: new Date().toISOString() }
        : item,
    ),
  };
}

export function expressIdeaInterest(
  state: DemoState,
  actorId: string,
  ideaId: string,
): DemoState {
  requireActor(state, actorId);
  const idea = ideaById(state, ideaId);
  if (idea.creatorId === actorId) throw new Error('You created this idea.');
  if (idea.status !== 'open')
    throw new Error('This idea is no longer accepting interest.');
  const existing = studentIdeaInterest(state, ideaId, actorId);
  if (existing && existing.status !== 'withdrawn')
    throw new Error('You have already expressed interest in this idea.');
  const now = new Date().toISOString();
  const interest: IdeaInterest = existing
    ? {
        ...existing,
        status: 'interested',
        updatedAt: now,
        resolution: undefined,
      }
    : {
        id: crypto.randomUUID(),
        ideaId,
        userId: actorId,
        status: 'interested',
        createdAt: now,
        updatedAt: now,
      };
  return {
    ...state,
    ideaInterests: existing
      ? state.ideaInterests.map((item) =>
          item.id === existing.id ? interest : item,
        )
      : [interest, ...state.ideaInterests],
  };
}

export function withdrawIdeaInterest(
  state: DemoState,
  actorId: string,
  ideaId: string,
): DemoState {
  requireActor(state, actorId);
  const interest = studentIdeaInterest(state, ideaId, actorId);
  if (!interest || interest.status !== 'interested')
    throw new Error('There is no active interest to withdraw.');
  return {
    ...state,
    ideaInterests: state.ideaInterests.map((item) =>
      item.id === interest.id
        ? {
            ...item,
            status: 'withdrawn',
            resolution: 'Withdrawn by student',
            updatedAt: new Date().toISOString(),
          }
        : item,
    ),
  };
}

export function declineIdeaInterest(
  state: DemoState,
  actorId: string,
  ideaId: string,
  interestId: string,
): DemoState {
  requireCreator(state, actorId, ideaId);
  const interest = state.ideaInterests.find(
    (item) => item.id === interestId && item.ideaId === ideaId,
  );
  if (!interest || interest.status !== 'interested')
    throw new Error('That interest has already been resolved.');
  return {
    ...state,
    ideaInterests: state.ideaInterests.map((item) =>
      item.id === interestId
        ? {
            ...item,
            status: 'declined',
            resolution: 'Declined by idea creator',
            updatedAt: new Date().toISOString(),
          }
        : item,
    ),
  };
}

export function formTeamFromIdea(
  state: DemoState,
  actorId: string,
  ideaId: string,
  draft: IdeaTeamDraft,
): { state: DemoState; result: Team } {
  const idea = requireCreator(state, actorId, ideaId);
  if (idea.status !== 'open' || teamForIdea(state, ideaId))
    throw new Error('This idea must be open and have no existing team.');
  if (draft.roles.length !== idea.desiredTeamSize)
    throw new Error('Configure one role for every desired team position.');
  if (draft.roles[0].studentId && draft.roles[0].studentId !== actorId)
    throw new Error('The first position is reserved for the idea creator.');
  const assignees = draft.roles
    .slice(1)
    .map((role) => role.studentId)
    .filter((id): id is string => Boolean(id));
  if (new Set(assignees).size !== assignees.length)
    throw new Error('Assign each interested student to only one position.');
  const eligible = new Set(
    interestedStudents(state, ideaId).map((interest) => interest.userId),
  );
  if (assignees.some((id) => !eligible.has(id) || id === actorId))
    throw new Error(
      'Only students with active interest in this idea can be selected.',
    );
  const created = createTeam(state, actorId, {
    name: draft.name,
    description: draft.description,
    eventTitle: idea.title,
    organiser: '',
    eventType: idea.kind,
    mode: idea.mode,
    preferredDepartment: draft.preferredDepartment,
    maximumSize: idea.desiredTeamSize,
    deadline: draft.deadline,
    roles: draft.roles,
  });
  const team: Team = { ...created.result, ideaId };
  const roles = teamRoles(created.state, team.id);
  const now = new Date().toISOString();
  const memberships: TeamMember[] = draft.roles.flatMap((draftRole, index) =>
    index > 0 && draftRole.studentId
      ? [
          {
            teamId: team.id,
            userId: draftRole.studentId,
            roleId: roles[index].id,
            joinedAt: now,
          },
        ]
      : [],
  );
  const selected = new Set(assignees);
  const remaining = idea.desiredTeamSize - 1 - memberships.length;
  const ideaInterests = created.state.ideaInterests.map(
    (interest): IdeaInterest => {
      if (interest.ideaId !== ideaId || interest.status !== 'interested')
        return interest;
      return selected.has(interest.userId)
        ? {
            ...interest,
            status: 'accepted',
            updatedAt: now,
            resolution: 'Selected for the team',
          }
        : {
            ...interest,
            status: 'declined',
            updatedAt: now,
            resolution: remaining
              ? 'Team formed. See Open Slot for remaining positions.'
              : 'Team formed and all positions filled.',
          };
    },
  );
  return {
    state: {
      ...created.state,
      teams: created.state.teams.map((item) =>
        item.id === team.id ? team : item,
      ),
      members: [...created.state.members, ...memberships],
      ideas: created.state.ideas.map((item) =>
        item.id === ideaId
          ? { ...item, status: 'formed', updatedAt: now }
          : item,
      ),
      ideaInterests,
    },
    result: team,
  };
}
