import {
  departments,
  eventTypes,
  ideaCategories,
  ideaInterestTopics,
  ideaKinds,
  participationModes,
} from '../../types/recruitment';
import type {
  Application,
  DemoOpportunity,
  DemoState,
  IdeaInterest,
  Team,
  TeamDraft,
  TeamMember,
  TeamRole,
  Student,
} from '../../types/recruitment';
import { skills } from '../recruitmentCatalog';
import { isOpportunityClosed, localDate } from './dates';
import { createDemoOpportunities } from './opportunitySeed';
import { createDemoIdeas } from './ideaSeed';
import { createDemoProjects } from './projectSeed';
import {
  normalizeGitHubUsername,
  normalizeLinkedInUrl,
  normalizeWebUrl,
} from '../../lib/profileValidation';

export function teamRoles(state: DemoState, teamId: string) {
  return state.roles.filter((role) => role.teamId === teamId);
}

export function teamMembers(state: DemoState, teamId: string) {
  return state.members.filter((member) => member.teamId === teamId);
}

export function openRoles(state: DemoState, teamId: string) {
  const occupied = new Set(
    teamMembers(state, teamId).map((member) => member.roleId),
  );
  return teamRoles(state, teamId).filter((role) => !occupied.has(role.id));
}

export function isRecruiting(state: DemoState, team: Team) {
  return (
    !recruitmentEnded(state, team) &&
    openRoles(state, team.id).length > 0 &&
    teamMembers(state, team.id).length < team.maximumSize
  );
}

function recruitmentEnded(state: DemoState, team: Team) {
  const opportunity = state.opportunities.find(
    (item) => item.id === team.opportunityId,
  );
  return Boolean(
    (team.deadline && team.deadline < localDate()) ||
      (opportunity && isOpportunityClosed(opportunity)),
  );
}

export function studentApplication(
  state: DemoState,
  teamId: string,
  studentId: string,
) {
  return state.applications.find(
    (application) =>
      application.teamId === teamId && application.applicantId === studentId,
  );
}

export function opportunityEligibilityReason(
  opportunity: DemoOpportunity,
  student: Student,
) {
  return !opportunity.isSample &&
    opportunity.eligibility.length > 0 &&
    !opportunity.eligibility.includes(student.department)
    ? 'Your department is not eligible for this opportunity.'
    : undefined;
}

export function applicationBlockReason(
  state: DemoState,
  team: Team,
  studentId: string,
): string | undefined {
  if (team.leaderId === studentId) return 'You lead this team.';
  if (studentApplication(state, team.id, studentId))
    return 'You have already applied to this team.';
  if (teamMembers(state, team.id).some((member) => member.userId === studentId))
    return 'You are already a team member.';
  const opportunity = state.opportunities.find(
    (item) => item.id === team.opportunityId,
  );
  if (opportunity) {
    const reason = opportunityEligibilityReason(
      opportunity,
      studentById(state, studentId),
    );
    if (reason) return reason;
  }
  if (!isRecruiting(state, team))
    return recruitmentEnded(state, team)
      ? 'Recruitment has ended.'
      : 'This team has no open roles.';
  return undefined;
}

export function studentById(state: DemoState, id: string) {
  const student = state.students.find((item) => item.id === id);
  if (!student) throw new Error('Student record was not found.');
  return student;
}

export function teamById(state: DemoState, id: string) {
  const team = state.teams.find((item) => item.id === id);
  if (!team) throw new Error('Team was not found.');
  return team;
}

export function roleById(state: DemoState, id: string) {
  const role = state.roles.find((item) => item.id === id);
  if (!role) throw new Error('Role was not found.');
  return role;
}

export function formatDeadline(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00`));
}

export function requireActor(state: DemoState, actorId: string) {
  if (state.activeStudentId !== actorId)
    throw new Error('The active demo account changed. Please try again.');
  studentById(state, actorId);
}

export function createTeam(
  state: DemoState,
  actorId: string,
  draft: TeamDraft,
): { state: DemoState; result: Team } {
  requireActor(state, actorId);
  const name = draft.name.trim();
  const description = draft.description.trim();
  if (!name || name.length > 70)
    throw new Error('Enter a team name of up to 70 characters.');
  if (!description || description.length > 500)
    throw new Error('Enter a description of up to 500 characters.');
  const opportunity = draft.opportunityId
    ? state.opportunities.find((item) => item.id === draft.opportunityId)
    : undefined;
  if (draft.opportunityId && !opportunity)
    throw new Error('Choose an available event or project.');
  if (opportunity && isOpportunityClosed(opportunity))
    throw new Error(
      'This opportunity has closed. Choose an upcoming event or active project.',
    );
  const eventTitle = opportunity?.title ?? draft.eventTitle.trim();
  if (!eventTitle || eventTitle.length > 100)
    throw new Error('Enter an event or project name of up to 100 characters.');
  const mode = opportunity?.mode ?? draft.mode;
  const eventType = opportunity?.eventType ?? draft.eventType;
  if (!participationModes.includes(mode) || !eventTypes.includes(eventType))
    throw new Error('Choose a valid event type and participation mode.');
  if (
    draft.preferredDepartment !== 'Any department' &&
    !departments.includes(draft.preferredDepartment)
  )
    throw new Error('Choose a department preference.');
  const min = opportunity?.minSize ?? 2;
  const max = opportunity?.maxSize ?? 8;
  if (
    !Number.isInteger(draft.maximumSize) ||
    draft.maximumSize < min ||
    draft.maximumSize > max
  )
    throw new Error(`Team size must be between ${min} and ${max}.`);
  if (draft.roles.length !== draft.maximumSize)
    throw new Error('Set one role for each team position.');
  const deadline = draft.deadline || opportunity?.deadline;
  if (deadline && (!isDate(deadline) || deadline < localDate()))
    throw new Error('Choose a deadline today or later.');
  if (deadline && opportunity?.deadline && deadline > opportunity.deadline)
    throw new Error('Recruitment must end by the event deadline.');
  const validSkills = new Set(skills.map((skill) => skill.name));
  for (const role of draft.roles) {
    if (!role.name.trim() || role.name.trim().length > 60)
      throw new Error('Enter a name for every role.');
    if (
      !role.skills.length ||
      role.skills.some((skill) => !validSkills.has(skill))
    )
      throw new Error('Choose at least one valid skill for each role.');
  }
  const createdAt = new Date().toISOString();
  const teamId = crypto.randomUUID();
  const team: Team = {
    id: teamId,
    name,
    description,
    leaderId: actorId,
    opportunityId: opportunity?.id,
    eventTitle,
    organiser: opportunity?.organiser ?? draft.organiser.trim(),
    eventType,
    mode,
    preferredDepartment: draft.preferredDepartment,
    maximumSize: draft.maximumSize,
    deadline,
    createdAt,
  };
  const roles: TeamRole[] = draft.roles.map((role) => ({
    id: crypto.randomUUID(),
    teamId,
    name: role.name.trim(),
    skills: [...new Set(role.skills)],
  }));
  const leader: TeamMember = {
    teamId,
    userId: actorId,
    roleId: roles[0].id,
    joinedAt: createdAt,
  };
  return {
    state: {
      ...state,
      teams: [team, ...state.teams],
      roles: [...state.roles, ...roles],
      members: [...state.members, leader],
    },
    result: team,
  };
}

export function submitApplication(
  state: DemoState,
  actorId: string,
  teamId: string,
  roleId: string,
  introduction: string,
): DemoState {
  requireActor(state, actorId);
  const team = teamById(state, teamId);
  const reason = applicationBlockReason(state, team, actorId);
  if (reason) throw new Error(reason);
  if (!openRoles(state, teamId).some((role) => role.id === roleId))
    throw new Error(
      'That role is no longer available. Choose another open role.',
    );
  if (introduction.trim().length > 500)
    throw new Error('Keep your introduction within 500 characters.');
  const application: Application = {
    id: crypto.randomUUID(),
    teamId,
    roleId,
    applicantId: actorId,
    introduction: introduction.trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  return { ...state, applications: [application, ...state.applications] };
}

export function decideApplication(
  state: DemoState,
  actorId: string,
  applicationId: string,
  decision: 'accepted' | 'rejected',
): DemoState {
  requireActor(state, actorId);
  const application = state.applications.find(
    (item) => item.id === applicationId,
  );
  if (!application) throw new Error('Application was not found.');
  const team = teamById(state, application.teamId);
  if (team.leaderId !== actorId)
    throw new Error('Only the team leader can manage applications.');
  if (application.status !== 'pending')
    throw new Error('This application has already been resolved.');
  if (decision === 'rejected') {
    return {
      ...state,
      applications: state.applications.map((item) =>
        item.id === applicationId
          ? {
              ...item,
              status: 'rejected',
              resolution: 'Declined by team leader',
            }
          : item,
      ),
    };
  }
  // Existing pending applications can be resolved after the recruitment deadline.
  // An expired deadline prevents new applications, but does not discard existing ones.
  if (
    teamMembers(state, team.id).length >= team.maximumSize ||
    !openRoles(state, team.id).some((role) => role.id === application.roleId)
  )
    throw new Error('That role has already been filled.');
  if (
    teamMembers(state, team.id).some(
      (member) => member.userId === application.applicantId,
    )
  )
    throw new Error('This student is already on the team.');
  const membership: TeamMember = {
    teamId: team.id,
    userId: application.applicantId,
    roleId: application.roleId,
    joinedAt: new Date().toISOString(),
  };
  const applications = state.applications.map((item): Application => {
    if (item.id === applicationId) return { ...item, status: 'accepted' };
    if (
      item.teamId === team.id &&
      item.roleId === application.roleId &&
      item.status === 'pending'
    )
      return {
        ...item,
        status: 'rejected',
        resolution: 'Role filled by another applicant',
      };
    return item;
  });
  const ideaInterests = state.ideaInterests.map(
    (interest): IdeaInterest =>
      team.ideaId &&
      interest.ideaId === team.ideaId &&
      interest.userId === application.applicantId
        ? {
            ...interest,
            status: 'accepted',
            resolution: 'Joined through Open Slot',
            updatedAt: membership.joinedAt,
          }
        : interest,
  );
  return {
    ...state,
    members: [...state.members, membership],
    applications,
    ideaInterests,
  };
}

export function removeTeamMember(
  state: DemoState,
  actorId: string,
  teamId: string,
  studentId: string,
): DemoState {
  requireActor(state, actorId);
  const team = teamById(state, teamId);
  if (team.leaderId !== actorId)
    throw new Error('Only the team leader can remove a member.');
  if (studentId === team.leaderId)
    throw new Error('The team leader must remain on the team.');
  if (!teamMembers(state, teamId).some((member) => member.userId === studentId))
    throw new Error('This student is no longer a member of the team.');

  const resolution = 'Removed from the team by the team leader';
  const updatedAt = new Date().toISOString();
  return {
    ...state,
    members: state.members.filter(
      (member) => member.teamId !== teamId || member.userId !== studentId,
    ),
    applications: state.applications.map((application) =>
      application.teamId === teamId &&
      application.applicantId === studentId &&
      application.status === 'accepted'
        ? { ...application, status: 'removed', resolution }
        : application,
    ),
    ideaInterests: state.ideaInterests.map((interest) =>
      interest.ideaId === team.ideaId &&
      interest.userId === studentId &&
      interest.status === 'accepted'
        ? { ...interest, status: 'removed', resolution, updatedAt }
        : interest,
    ),
  };
}

export function setOpportunitySaved(
  state: DemoState,
  actorId: string,
  opportunityId: string,
  saved: boolean,
): DemoState {
  requireActor(state, actorId);
  if (!state.opportunities.some((item) => item.id === opportunityId))
    throw new Error('Opportunity was not found.');
  const exists = state.savedOpportunities.some(
    (item) => item.userId === actorId && item.opportunityId === opportunityId,
  );
  if (exists === saved) return state;
  return {
    ...state,
    savedOpportunities: saved
      ? [
          ...state.savedOpportunities,
          { userId: actorId, opportunityId, savedAt: new Date().toISOString() },
        ]
      : state.savedOpportunities.filter(
          (item) =>
            item.userId !== actorId || item.opportunityId !== opportunityId,
        ),
  };
}

function isDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    localDate(new Date(`${value}T12:00:00`)) === value
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}

function hasStrings(record: unknown, keys: string[]): boolean {
  return (
    isRecord(record) && keys.every((key) => typeof record[key] === 'string')
  );
}

function validRegistrationUrl(value: unknown) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function migrateDemoState(value: unknown): DemoState {
  if (!isRecord(value)) return validateDemoState(value);
  if (value.version === 3) {
    if (!Array.isArray(value.students) || !value.students.every(isRecord))
      throw new Error('Stored demo students are invalid.');
    const studentIds = new Set(value.students.map((student) => student.id));
    const projects = createDemoProjects().filter((project) =>
      studentIds.has(project.userId),
    );
    return validateDemoState({ ...value, version: 4, projects });
  }
  if (value.version === 2) {
    if (!Array.isArray(value.students) || !value.students.every(isRecord))
      throw new Error('Stored demo students are invalid.');
    const studentIds = new Set(value.students.map((student) => student.id));
    const sample = createDemoIdeas();
    const ideas = sample.ideas.filter((idea) => studentIds.has(idea.creatorId));
    const ideaInterests = sample.ideaInterests.filter(
      (interest) =>
        studentIds.has(interest.userId) &&
        ideas.some((idea) => idea.id === interest.ideaId),
    );
    return migrateDemoState({ ...value, version: 3, ideas, ideaInterests });
  }
  if (value.version !== 1) return validateDemoState(value);
  if (
    !Array.isArray(value.opportunities) ||
    !value.opportunities.every(isRecord)
  )
    throw new Error('Stored demo opportunities are invalid.');
  const legacy = value.opportunities as Record<string, unknown>[];
  // Preserve the original sample timetable for existing Phase 3 records.
  const anchor = legacy.find((item) => item.id === 'campus-build')?.deadline;
  const reference =
    typeof anchor === 'string' && isDate(anchor)
      ? new Date(`${anchor}T12:00:00`)
      : new Date();
  if (typeof anchor === 'string' && isDate(anchor))
    reference.setDate(reference.getDate() - 18);
  const originalMetadata = createDemoOpportunities(reference);
  const additional = createDemoOpportunities().filter(
    (item) => !legacy.some((old) => old.id === item.id),
  );
  const upgraded = legacy.map((item) => {
    const metadata = originalMetadata.find(
      (opportunity) => opportunity.id === item.id,
    );
    return {
      description:
        metadata?.description ?? 'Fictional demonstration opportunity.',
      location: metadata?.location,
      eligibility: metadata?.eligibility ?? [],
      skills: metadata?.skills ?? [],
      eventDate: metadata?.eventDate,
      createdAt: metadata?.createdAt ?? reference.toISOString(),
      isSample: true,
      ...item,
    };
  });
  return migrateDemoState({
    ...value,
    version: 2,
    opportunities: [...upgraded, ...additional],
    savedOpportunities: [],
  });
}

function validOptionalProfileValue(
  value: unknown,
  normalize: (value: string) => string | undefined,
) {
  if (value === undefined) return true;
  if (typeof value !== 'string') return false;
  try {
    return normalize(value) === value;
  } catch {
    return false;
  }
}

export function validateDemoState(value: unknown): DemoState {
  const invalid = () => {
    throw new Error(
      'Stored demo data is invalid or incompatible. Reset demo data to restore the sample workspace.',
    );
  };
  if (
    !isRecord(value) ||
    value.version !== 4 ||
    typeof value.activeStudentId !== 'string'
  )
    return invalid();
  const data = value as unknown as DemoState;
  const arrays = [
    data.students,
    data.opportunities,
    data.teams,
    data.roles,
    data.members,
    data.applications,
    data.savedOpportunities,
    data.ideas,
    data.ideaInterests,
    data.projects,
  ];
  if (!arrays.every(Array.isArray)) return invalid();
  if (
    !data.students.every(
      (s) =>
        hasStrings(s, ['id', 'name', 'department', 'bio', 'availability']) &&
        departments.includes(s.department) &&
        Number.isInteger(s.year) &&
        isStringArray(s.skills) &&
        isStringArray(s.preferredRoles) &&
        isStringArray(s.interests) &&
        validOptionalProfileValue(s.githubUsername, normalizeGitHubUsername) &&
        validOptionalProfileValue(s.linkedinUrl, normalizeLinkedInUrl) &&
        validOptionalProfileValue(s.portfolioUrl, (value) =>
          normalizeWebUrl(value, 'portfolio link'),
        ),
    )
  )
    return invalid();
  const validSkills = new Set(skills.map((skill) => skill.name));
  const validTopics = new Set<string>(ideaInterestTopics);
  if (
    !data.ideas.every(
      (idea) =>
        hasStrings(idea, [
          'id',
          'creatorId',
          'title',
          'description',
          'category',
          'kind',
          'mode',
          'collaborators',
          'status',
          'createdAt',
          'updatedAt',
        ]) &&
        idea.title.trim().length > 0 &&
        idea.title.length <= 80 &&
        idea.description.trim().length > 0 &&
        idea.description.length <= 500 &&
        idea.collaborators.trim().length > 0 &&
        idea.collaborators.length <= 200 &&
        ideaCategories.includes(idea.category) &&
        ideaKinds.includes(idea.kind) &&
        participationModes.includes(idea.mode) &&
        ['open', 'closed', 'formed'].includes(idea.status) &&
        isStringArray(idea.skills) &&
        idea.skills.length > 0 &&
        idea.skills.every((skill) => validSkills.has(skill)) &&
        new Set(idea.skills).size === idea.skills.length &&
        isStringArray(idea.interests) &&
        idea.interests.length > 0 &&
        idea.interests.every((topic) => validTopics.has(topic)) &&
        new Set(idea.interests).size === idea.interests.length &&
        Number.isInteger(idea.desiredTeamSize) &&
        idea.desiredTeamSize >= 2 &&
        idea.desiredTeamSize <= 8 &&
        !Number.isNaN(Date.parse(idea.createdAt)) &&
        !Number.isNaN(Date.parse(idea.updatedAt)),
    )
  )
    return invalid();
  if (
    !data.ideaInterests.every(
      (interest) =>
        hasStrings(interest, [
          'id',
          'ideaId',
          'userId',
          'status',
          'createdAt',
          'updatedAt',
        ]) &&
        ['interested', 'accepted', 'declined', 'withdrawn', 'removed'].includes(
          interest.status,
        ) &&
        !Number.isNaN(Date.parse(interest.createdAt)) &&
        !Number.isNaN(Date.parse(interest.updatedAt)) &&
        (interest.resolution === undefined ||
          typeof interest.resolution === 'string'),
    )
  )
    return invalid();
  if (
    !data.opportunities.every(
      (o) =>
        hasStrings(o, [
          'id',
          'title',
          'organiser',
          'eventType',
          'mode',
          'description',
          'createdAt',
        ]) &&
        eventTypes.includes(o.eventType) &&
        participationModes.includes(o.mode) &&
        Number.isInteger(o.minSize) &&
        Number.isInteger(o.maxSize) &&
        o.minSize >= 2 &&
        o.maxSize >= o.minSize &&
        o.maxSize <= 8 &&
        (o.deadline === undefined ||
          (typeof o.deadline === 'string' && isDate(o.deadline))) &&
        (o.eventDate === undefined ||
          (typeof o.eventDate === 'string' && isDate(o.eventDate))) &&
        (o.location === undefined || typeof o.location === 'string') &&
        isStringArray(o.eligibility) &&
        o.eligibility.every((department) => departments.includes(department)) &&
        isStringArray(o.skills) &&
        typeof o.isSample === 'boolean' &&
        !Number.isNaN(Date.parse(o.createdAt)) &&
        (o.registrationUrl === undefined ||
          validRegistrationUrl(o.registrationUrl)),
    )
  )
    return invalid();
  if (
    !data.teams.every(
      (t) =>
        hasStrings(t, [
          'id',
          'name',
          'description',
          'leaderId',
          'eventTitle',
          'organiser',
          'eventType',
          'mode',
          'preferredDepartment',
          'createdAt',
        ]) &&
        eventTypes.includes(t.eventType) &&
        participationModes.includes(t.mode) &&
        (t.preferredDepartment === 'Any department' ||
          departments.includes(t.preferredDepartment)) &&
        Number.isInteger(t.maximumSize) &&
        t.maximumSize >= 2 &&
        t.maximumSize <= 8 &&
        (!t.deadline ||
          (typeof t.deadline === 'string' && isDate(t.deadline))) &&
        (!t.opportunityId ||
          data.opportunities.some((o) => o.id === t.opportunityId)) &&
        (t.ideaId === undefined ||
          (typeof t.ideaId === 'string' &&
            data.ideas.some((idea) => idea.id === t.ideaId))),
    )
  )
    return invalid();
  if (
    !data.roles.every(
      (r) =>
        hasStrings(r, ['id', 'teamId', 'name']) &&
        isStringArray(r.skills) &&
        r.skills.length > 0,
    )
  )
    return invalid();
  if (
    !data.members.every((m) =>
      hasStrings(m, ['teamId', 'userId', 'roleId', 'joinedAt']),
    )
  )
    return invalid();
  if (
    !data.applications.every(
      (a) =>
        hasStrings(a, [
          'id',
          'teamId',
          'applicantId',
          'roleId',
          'introduction',
          'status',
          'createdAt',
        ]) &&
        ['pending', 'accepted', 'rejected', 'removed'].includes(a.status) &&
        (a.resolution === undefined || typeof a.resolution === 'string'),
    )
  )
    return invalid();
  const unique = (keys: string[]) => new Set(keys).size === keys.length;
  const studentIds = new Set(data.students.map((s) => s.id));
  if (
    !data.projects.every(
      (project) =>
        hasStrings(project, [
          'id',
          'userId',
          'title',
          'description',
          'createdAt',
          'updatedAt',
        ]) &&
        studentIds.has(project.userId) &&
        project.title.trim().length > 0 &&
        project.title.length <= 80 &&
        project.description.length <= 500 &&
        isStringArray(project.technologies) &&
        project.technologies.length <= 12 &&
        project.technologies.every(
          (item) => item.trim().length > 0 && item.length <= 40,
        ) &&
        !Number.isNaN(Date.parse(project.createdAt)) &&
        !Number.isNaN(Date.parse(project.updatedAt)) &&
        typeof project.isSample === 'boolean' &&
        validOptionalProfileValue(project.repositoryUrl, (value) =>
          normalizeWebUrl(value, 'repository link'),
        ) &&
        validOptionalProfileValue(project.projectUrl, (value) =>
          normalizeWebUrl(value, 'project link'),
        ),
    ) ||
    !unique(data.projects.map((project) => project.id))
  )
    return invalid();
  const opportunityIds = new Set(data.opportunities.map((o) => o.id));
  const teamIds = new Set(data.teams.map((t) => t.id));
  const roleMap = new Map(data.roles.map((r) => [r.id, r.teamId]));
  if (
    !studentIds.has(data.activeStudentId) ||
    !unique(data.students.map((s) => s.id)) ||
    !unique(data.opportunities.map((o) => o.id)) ||
    !unique(data.teams.map((t) => t.id)) ||
    !unique(data.roles.map((r) => r.id)) ||
    !unique(data.members.map((m) => m.roleId)) ||
    !unique(data.members.map((m) => `${m.teamId}:${m.userId}`)) ||
    !unique(data.applications.map((a) => a.id)) ||
    !unique(data.applications.map((a) => `${a.teamId}:${a.applicantId}`)) ||
    !unique(data.ideas.map((idea) => idea.id)) ||
    !unique(data.ideaInterests.map((interest) => interest.id)) ||
    !unique(
      data.ideaInterests.map(
        (interest) => `${interest.ideaId}:${interest.userId}`,
      ),
    ) ||
    !unique(
      data.teams.flatMap((team) =>
        team.ideaId === undefined ? [] : [team.ideaId],
      ),
    )
  )
    return invalid();
  if (!data.roles.every((r) => teamIds.has(r.teamId))) return invalid();
  if (
    !data.savedOpportunities.every(
      (item) =>
        hasStrings(item, ['userId', 'opportunityId', 'savedAt']) &&
        studentIds.has(item.userId) &&
        opportunityIds.has(item.opportunityId) &&
        !Number.isNaN(Date.parse(item.savedAt)),
    ) ||
    !unique(
      data.savedOpportunities.map(
        (item) => `${item.userId}:${item.opportunityId}`,
      ),
    )
  )
    return invalid();
  if (
    !data.members.every(
      (m) =>
        studentIds.has(m.userId) &&
        teamIds.has(m.teamId) &&
        roleMap.get(m.roleId) === m.teamId,
    )
  )
    return invalid();
  if (
    !data.teams.every(
      (t) =>
        studentIds.has(t.leaderId) &&
        teamRoles(data, t.id).length === t.maximumSize &&
        teamMembers(data, t.id).some((m) => m.userId === t.leaderId),
    )
  )
    return invalid();
  if (
    !data.ideas.every((idea) => {
      const team = data.teams.find((item) => item.ideaId === idea.id);
      return (
        studentIds.has(idea.creatorId) &&
        (idea.status === 'formed'
          ? Boolean(
              team &&
                team.leaderId === idea.creatorId &&
                team.maximumSize === idea.desiredTeamSize &&
                team.eventTitle === idea.title &&
                team.eventType === idea.kind &&
                team.mode === idea.mode,
            )
          : !team)
      );
    })
  )
    return invalid();
  if (
    !data.ideaInterests.every((interest) => {
      const idea = data.ideas.find((item) => item.id === interest.ideaId);
      if (
        !idea ||
        idea.creatorId === interest.userId ||
        !studentIds.has(interest.userId)
      )
        return false;
      if (interest.status === 'interested') return idea.status !== 'formed';
      if (interest.status === 'accepted') {
        const team = data.teams.find((item) => item.ideaId === idea.id);
        return Boolean(
          team &&
            data.members.some(
              (member) =>
                member.teamId === team.id && member.userId === interest.userId,
            ),
        );
      }
      if (interest.status === 'removed') {
        const team = data.teams.find((item) => item.ideaId === idea.id);
        return Boolean(
          team &&
            !data.members.some(
              (member) =>
                member.teamId === team.id && member.userId === interest.userId,
            ),
        );
      }
      return true;
    })
  )
    return invalid();
  if (
    !data.applications.every((a) => {
      const team = data.teams.find((t) => t.id === a.teamId);
      if (
        !team ||
        a.applicantId === team.leaderId ||
        !studentIds.has(a.applicantId) ||
        roleMap.get(a.roleId) !== a.teamId
      )
        return false;
      const membership = data.members.find(
        (m) => m.teamId === a.teamId && m.userId === a.applicantId,
      );
      if (a.status === 'accepted') return membership?.roleId === a.roleId;
      if (a.status === 'removed') return !membership;
      if (a.status === 'pending')
        return !membership && !data.members.some((m) => m.roleId === a.roleId);
      return true;
    })
  )
    return invalid();
  return data;
}
