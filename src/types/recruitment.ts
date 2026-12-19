export const departments = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE'] as const;
export type Department = (typeof departments)[number];
export type DepartmentPreference = Department | 'Any department';

export const eventTypes = [
  'Hackathon',
  'Competition',
  'Project',
  'Workshop',
  'Other',
] as const;
export type EventType = (typeof eventTypes)[number];
export const participationModes = ['Online', 'Offline', 'Hybrid'] as const;
export type ParticipationMode = (typeof participationModes)[number];

export interface StudentProfileDraft {
  name: string;
  department: Department;
  year: number;
  bio: string;
  skills: string[];
  preferredRoles: string[];
  interests: string[];
  availability: string;
  githubUsername?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
}

export interface Student extends StudentProfileDraft {
  id: string;
}

export interface ProjectDraft {
  title: string;
  description: string;
  technologies: string[];
  repositoryUrl?: string;
  projectUrl?: string;
}

export interface StudentProject extends ProjectDraft {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  isSample: boolean;
}

export interface DemoOpportunity {
  id: string;
  title: string;
  organiser: string;
  eventType: EventType;
  mode: ParticipationMode;
  minSize: number;
  maxSize: number;
  deadline?: string;
  description: string;
  location?: string;
  eligibility: Department[];
  skills: string[];
  eventDate?: string;
  createdAt: string;
  isSample: boolean;
  registrationUrl?: string;
}

export interface SavedOpportunity {
  userId: string;
  opportunityId: string;
  savedAt: string;
}

export interface Team {
  id: string;
  name: string;
  description: string;
  leaderId: string;
  opportunityId?: string;
  ideaId?: string;
  eventTitle: string;
  organiser: string;
  eventType: EventType;
  mode: ParticipationMode;
  preferredDepartment: DepartmentPreference;
  maximumSize: number;
  deadline?: string;
  createdAt: string;
}

export interface TeamRole {
  id: string;
  teamId: string;
  name: string;
  skills: string[];
}

export interface TeamMember {
  teamId: string;
  userId: string;
  roleId: string;
  joinedAt: string;
}

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'removed';
export interface Application {
  id: string;
  teamId: string;
  applicantId: string;
  roleId: string;
  introduction: string;
  status: ApplicationStatus;
  resolution?: string;
  createdAt: string;
}

export interface DemoState {
  version: 4;
  activeStudentId: string;
  students: Student[];
  opportunities: DemoOpportunity[];
  teams: Team[];
  roles: TeamRole[];
  members: TeamMember[];
  applications: Application[];
  savedOpportunities: SavedOpportunity[];
  ideas: Idea[];
  ideaInterests: IdeaInterest[];
  ideaInterestCounts?: Record<string, number>;
  projects: StudentProject[];
}

export const ideaCategories = [
  'Web & Apps',
  'AI & Data',
  'Hardware & IoT',
  'Design',
  'Sustainability',
  'Campus & Community',
  'Research',
  'Other',
] as const;
export type IdeaCategory = (typeof ideaCategories)[number];
export const ideaKinds = ['Project', 'Hackathon'] as const;
export type IdeaKind = (typeof ideaKinds)[number];
export const ideaInterestTopics = [
  'Accessibility',
  'Campus innovation',
  'Data',
  'Design',
  'Education',
  'Energy',
  'Embedded systems',
  'Entrepreneurship',
  'IoT',
  'Open source',
  'Prototyping',
  'Research',
  'Sustainability',
  'Web development',
] as const;

export interface IdeaDraft {
  title: string;
  description: string;
  category: IdeaCategory;
  kind: IdeaKind;
  mode: ParticipationMode;
  skills: string[];
  interests: string[];
  collaborators: string;
  desiredTeamSize: number;
}

export type IdeaStatus = 'open' | 'closed' | 'formed';

export interface Idea extends IdeaDraft {
  id: string;
  creatorId: string;
  status: IdeaStatus;
  createdAt: string;
  updatedAt: string;
}

export type IdeaInterestStatus =
  | 'interested'
  | 'accepted'
  | 'declined'
  | 'withdrawn'
  | 'removed';
export interface IdeaInterest {
  id: string;
  ideaId: string;
  userId: string;
  status: IdeaInterestStatus;
  createdAt: string;
  updatedAt: string;
  resolution?: string;
}

export interface RoleDraft {
  name: string;
  skills: string[];
}

export interface IdeaPositionDraft extends RoleDraft {
  studentId?: string;
}

export interface IdeaTeamDraft {
  name: string;
  description: string;
  preferredDepartment: DepartmentPreference;
  deadline?: string;
  roles: IdeaPositionDraft[];
}

export interface TeamDraft {
  name: string;
  description: string;
  opportunityId?: string;
  eventTitle: string;
  organiser: string;
  eventType: EventType;
  mode: ParticipationMode;
  preferredDepartment: DepartmentPreference;
  maximumSize: number;
  deadline?: string;
  roles: RoleDraft[];
}
