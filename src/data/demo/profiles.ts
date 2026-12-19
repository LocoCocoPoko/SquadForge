import { departments, ideaInterestTopics } from '../../types/recruitment';
import type {
  DemoState,
  ProjectDraft,
  Student,
  StudentProfileDraft,
  StudentProject,
} from '../../types/recruitment';
import { roleNames, skills } from '../recruitmentCatalog';
import {
  normalizeGitHubUsername,
  normalizeLinkedInUrl,
  normalizeWebUrl,
} from '../../lib/profileValidation';
import { requireActor, studentById } from './recruitment';

export function normalizeProfile(
  draft: StudentProfileDraft,
): StudentProfileDraft {
  const name = draft.name.trim();
  const bio = draft.bio.trim();
  const availability = draft.availability.trim();
  if (!name || name.length > 80)
    throw new Error('Enter a student name of up to 80 characters.');
  if (!departments.includes(draft.department))
    throw new Error('Choose a department.');
  if (!Number.isInteger(draft.year) || draft.year < 1 || draft.year > 4)
    throw new Error('Choose an academic year from 1 through 4.');
  if (bio.length > 500 || availability.length > 100)
    throw new Error(
      'Keep the bio within 500 characters and availability within 100 characters.',
    );
  const validSkills = new Set(skills.map((skill) => skill.name));
  const validRoles = new Set(roleNames);
  const validInterests = new Set<string>(ideaInterestTopics);
  if (
    draft.skills.some((skill) => !validSkills.has(skill)) ||
    draft.preferredRoles.some((role) => !validRoles.has(role)) ||
    draft.interests.some((interest) => !validInterests.has(interest))
  )
    throw new Error('Choose valid skills, preferred roles and interests.');
  return {
    name,
    department: draft.department,
    year: draft.year,
    bio,
    availability,
    skills: [...new Set(draft.skills)],
    preferredRoles: [...new Set(draft.preferredRoles)],
    interests: [...new Set(draft.interests)],
    githubUsername: normalizeGitHubUsername(draft.githubUsername ?? ''),
    linkedinUrl: normalizeLinkedInUrl(draft.linkedinUrl ?? ''),
    portfolioUrl: normalizeWebUrl(draft.portfolioUrl ?? '', 'portfolio link'),
  };
}

export function createProfile(
  state: DemoState,
  actorId: string,
  draft: StudentProfileDraft,
): { state: DemoState; result: Student } {
  requireActor(state, actorId);
  const student = { ...normalizeProfile(draft), id: crypto.randomUUID() };
  return {
    state: {
      ...state,
      students: [...state.students, student],
      activeStudentId: student.id,
    },
    result: student,
  };
}

export function updateProfile(
  state: DemoState,
  actorId: string,
  studentId: string,
  draft: StudentProfileDraft,
): DemoState {
  requireActor(state, actorId);
  if (actorId !== studentId)
    throw new Error('You can only edit your own profile.');
  const student = studentById(state, studentId);
  const updated = { ...student, ...normalizeProfile(draft) };
  return {
    ...state,
    students: state.students.map((item) =>
      item.id === studentId ? updated : item,
    ),
  };
}

export function normalizeProject(draft: ProjectDraft): ProjectDraft {
  const title = draft.title.trim();
  const description = draft.description.trim();
  const technologies = [
    ...new Set(draft.technologies.map((item) => item.trim()).filter(Boolean)),
  ];
  if (!title || title.length > 80)
    throw new Error('Enter a project name of up to 80 characters.');
  if (description.length > 500)
    throw new Error('Keep the project description within 500 characters.');
  if (technologies.length > 12 || technologies.some((item) => item.length > 40))
    throw new Error(
      'Use up to 12 technology labels, each within 40 characters.',
    );
  return {
    title,
    description,
    technologies,
    repositoryUrl: normalizeWebUrl(
      draft.repositoryUrl ?? '',
      'repository link',
    ),
    projectUrl: normalizeWebUrl(draft.projectUrl ?? '', 'project link'),
  };
}

export function projectsForStudent(state: DemoState, studentId: string) {
  return state.projects
    .filter((project) => project.userId === studentId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function addProject(
  state: DemoState,
  actorId: string,
  draft: ProjectDraft,
): DemoState {
  requireActor(state, actorId);
  const now = new Date().toISOString();
  const project: StudentProject = {
    ...normalizeProject(draft),
    id: crypto.randomUUID(),
    userId: actorId,
    isSample: false,
    createdAt: now,
    updatedAt: now,
  };
  return { ...state, projects: [project, ...state.projects] };
}

function ownProject(state: DemoState, actorId: string, projectId: string) {
  requireActor(state, actorId);
  const project = state.projects.find((item) => item.id === projectId);
  if (!project || project.userId !== actorId)
    throw new Error('Only the project owner can manage this project.');
  return project;
}

export function editProject(
  state: DemoState,
  actorId: string,
  projectId: string,
  draft: ProjectDraft,
): DemoState {
  const project = ownProject(state, actorId, projectId);
  const updated = {
    ...project,
    ...normalizeProject(draft),
    updatedAt: new Date().toISOString(),
  };
  return {
    ...state,
    projects: state.projects.map((item) =>
      item.id === projectId ? updated : item,
    ),
  };
}

export function removeProject(
  state: DemoState,
  actorId: string,
  projectId: string,
): DemoState {
  ownProject(state, actorId, projectId);
  return {
    ...state,
    projects: state.projects.filter((item) => item.id !== projectId),
  };
}
