import type {
  DemoState,
  Student,
  Team,
  TeamRole,
} from '../../types/recruitment';
import { ideaInterestTopics } from '../../types/recruitment';
import {
  applicationBlockReason,
  isRecruiting,
  openRoles,
  studentApplication,
  studentById,
  teamMembers,
  teamRoles,
} from './recruitment';

const normalize = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, ' ');

function distinct(values: string[]) {
  return [
    ...new Map(values.map((value) => [normalize(value), value])).values(),
  ];
}

function overlap(values: string[], other: string[]) {
  const keys = new Set(other.map(normalize));
  return distinct(values).filter((value) => keys.has(normalize(value)));
}

export function teamSkillCoverage(state: DemoState, teamId: string) {
  const members = teamMembers(state, teamId).map((member) =>
    studentById(state, member.userId),
  );
  const roles = teamRoles(state, teamId);
  const skills = distinct(roles.flatMap((role) => role.skills));
  return skills.map((skill) => ({
    skill,
    members: members.filter(
      (student) => overlap([skill], student.skills).length > 0,
    ),
    roles: roles.filter((role) => overlap([skill], role.skills).length > 0),
  }));
}

const days = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];
const periods = ['morning', 'afternoon', 'evening'];

function availabilitySlots(value: string) {
  const slots = new Set<string>();
  if (/\b(not|never|unavailable|cannot|can't|no|except)\b/.test(value))
    return slots;
  for (const part of value.split(/\s+(?:and|or)\s+|[,;\/]/)) {
    let selectedDays = days.filter((day) => part.includes(day));
    if (part.includes('weekday') || part.includes('after class'))
      selectedDays = [...selectedDays, ...days.slice(0, 5)];
    if (part.includes('weekend'))
      selectedDays = [...selectedDays, ...days.slice(5)];
    if (/\b(daily|every day|any day|anytime|flexible)\b/.test(part))
      selectedDays = [...days];
    let selectedPeriods = periods.filter((period) => part.includes(period));
    if (part.includes('after class'))
      selectedPeriods = ['afternoon', 'evening'];
    // A stated time of day without a day leaves the day flexible.
    if (!selectedDays.length && selectedPeriods.length)
      selectedDays = [...days];
    if (selectedDays.length && !selectedPeriods.length)
      selectedPeriods = [...periods];
    for (const day of selectedDays)
      for (const period of selectedPeriods) slots.add(`${day}:${period}`);
  }
  return slots;
}

function modePreference(value: string) {
  if (/\b(not|never|unavailable|cannot|can't|no|except)\b/.test(value))
    return undefined;
  const online = /\b(online|remote|virtual)\b/.test(value);
  const offline = /\b(offline|in[- ]person|on[- ]campus)\b/.test(value);
  if (/\bhybrid\b/.test(value) || (online && offline)) return 'Hybrid';
  if (online) return 'Online';
  if (offline) return 'Offline';
  return undefined;
}

function availabilityEvidence(
  student: Student,
  leader: Student,
  team: Team,
): string | undefined {
  const candidate = normalize(student.availability);
  const lead = normalize(leader.availability);
  const requested = modePreference(candidate);
  const leaderMode = modePreference(lead);
  const incompatible = (mode: ReturnType<typeof modePreference>) =>
    mode && mode !== 'Hybrid' && mode !== team.mode;
  if (incompatible(requested) || incompatible(leaderMode)) return undefined;
  const candidateSlots = availabilitySlots(candidate);
  const leaderSlots = availabilitySlots(lead);
  if (candidateSlots.size && leaderSlots.size) {
    if ([...candidateSlots].some((slot) => leaderSlots.has(slot)))
      return `Listed availability overlaps with ${leader.name}'s schedule.`;
    return undefined;
  }
  if (requested && (requested === team.mode || requested === 'Hybrid'))
    return `Listed participation preference supports ${team.mode.toLowerCase()} collaboration.`;
  return undefined;
}

function teamInterests(state: DemoState, team: Team, leader: Student) {
  const idea = state.ideas.find((item) => item.id === team.ideaId);
  const opportunity = state.opportunities.find(
    (item) => item.id === team.opportunityId,
  );
  const eventText = normalize(
    `${team.eventTitle} ${opportunity?.description ?? ''}`,
  );
  const mentionedTopics = ideaInterestTopics.filter((topic) =>
    ` ${eventText.replace(/[^a-z0-9]+/g, ' ')} `.includes(
      ` ${normalize(topic)} `,
    ),
  );
  return distinct([
    ...leader.interests,
    ...(idea?.interests ?? []),
    ...mentionedTopics,
  ]);
}

export interface RoleMatch {
  team: Team;
  role: TeamRole;
  student: Student;
  score: number;
  skillPoints: number;
  rolePoints: number;
  interestPoints: number;
  availabilityPoints: number;
  matchedSkills: string[];
  missingSkillsFilled: string[];
  sharedInterests: string[];
  availabilityReason?: string;
}

export function scoreOpenRole(
  state: DemoState,
  team: Team,
  role: TeamRole,
  student: Student,
): RoleMatch {
  const leader = studentById(state, team.leaderId);
  const required = distinct(role.skills);
  const matchedSkills = overlap(required, student.skills);
  const gaps = teamSkillCoverage(state, team.id)
    .filter((item) => !item.members.length)
    .map((item) => item.skill);
  const interests = teamInterests(state, team, leader);
  const sharedInterests = overlap(interests, student.interests);
  const availabilityReason = availabilityEvidence(student, leader, team);
  const skillPoints = required.length
    ? Math.round((60 * matchedSkills.length) / required.length)
    : 0;
  const rolePoints = overlap([role.name], student.preferredRoles).length
    ? 20
    : 0;
  const interestPoints = interests.length
    ? Math.round((10 * sharedInterests.length) / interests.length)
    : 0;
  const availabilityPoints = availabilityReason ? 10 : 0;
  return {
    team,
    role,
    student,
    matchedSkills,
    sharedInterests,
    availabilityReason,
    missingSkillsFilled: overlap(gaps, student.skills),
    skillPoints,
    rolePoints,
    interestPoints,
    availabilityPoints,
    score: skillPoints + rolePoints + interestPoints + availabilityPoints,
  };
}

function compareMatches(a: RoleMatch, b: RoleMatch) {
  return (
    b.score - a.score ||
    b.missingSkillsFilled.length - a.missingSkillsFilled.length ||
    b.skillPoints - a.skillPoints ||
    a.team.name.localeCompare(b.team.name) ||
    a.student.name.localeCompare(b.student.name) ||
    a.team.id.localeCompare(b.team.id) ||
    a.student.id.localeCompare(b.student.id) ||
    a.role.id.localeCompare(b.role.id)
  );
}

function bestRole(
  state: DemoState,
  team: Team,
  student: Student,
  roles: TeamRole[],
) {
  return roles
    .map((role) => scoreOpenRole(state, team, role, student))
    .filter((match) => match.matchedSkills.length || match.rolePoints)
    .sort(compareMatches)[0];
}

export function recommendTeams(
  state: DemoState,
  studentId: string,
  teams = state.teams,
  roleFilter: (role: TeamRole) => boolean = () => true,
) {
  const student = studentById(state, studentId);
  return teams
    .flatMap((team) => {
      if (applicationBlockReason(state, team, studentId)) return [];
      const match = bestRole(
        state,
        team,
        student,
        openRoles(state, team.id).filter(roleFilter),
      );
      return match ? [match] : [];
    })
    .sort(compareMatches);
}

export function recommendStudents(state: DemoState, team: Team) {
  if (state.activeStudentId !== team.leaderId || !isRecruiting(state, team))
    return [];
  const roles = openRoles(state, team.id);
  const members = new Set(
    teamMembers(state, team.id).map((member) => member.userId),
  );
  return state.students
    .flatMap((student) => {
      if (members.has(student.id)) return [];
      const application = studentApplication(state, team.id, student.id);
      if (application && application.status !== 'pending') return [];
      // Pending applicants are only recommended for the position they actually requested.
      const available = application
        ? roles.filter((role) => role.id === application.roleId)
        : roles;
      const match = bestRole(state, team, student, available);
      return match ? [match] : [];
    })
    .sort(compareMatches);
}
