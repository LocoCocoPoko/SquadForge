import type {
  DemoState,
  Team,
  TeamRole,
  TeamMember,
  Application,
} from '../../types/recruitment';
import { createDemoOpportunities } from './opportunitySeed';
import { createDemoIdeas } from './ideaSeed';
import { createDemoProjects } from './projectSeed';
export { localDate } from './dates';

export function createDemoState(): DemoState {
  const now = Date.now();
  const timestamp = (days: number) =>
    new Date(now - days * 86_400_000).toISOString();

  const students: DemoState['students'] = [
    {
      id: 'maya',
      name: 'Maya Thomas',
      department: 'CSE',
      year: 2,
      bio: 'Frontend developer interested in building accessible tools for campus life.',
      skills: ['React', 'TypeScript', 'HTML & CSS'],
      preferredRoles: ['Frontend developer'],
      interests: ['Web development', 'Campus innovation'],
      availability: 'Weekday evenings and weekends',
    },
    {
      id: 'arjun',
      name: 'Arjun Joseph',
      department: 'ECE',
      year: 3,
      bio: 'Enjoys prototyping hardware and connecting devices to useful software.',
      skills: ['Arduino', 'Embedded Systems', 'Circuit Design'],
      preferredRoles: ['Hardware engineer'],
      interests: ['IoT', 'Embedded systems'],
      availability: 'Weekends',
    },
    {
      id: 'diya',
      name: 'Diya Paul',
      department: 'IT',
      year: 2,
      bio: 'Designs thoughtful interfaces and enjoys turning research into practical experiences.',
      skills: ['Figma', 'UI/UX Design', 'Research'],
      preferredRoles: ['UI/UX designer', 'Product designer'],
      interests: ['Design', 'Accessibility'],
      availability: 'Weekday evenings',
    },
    {
      id: 'neha',
      name: 'Neha Varghese',
      department: 'CSE',
      year: 3,
      bio: 'Backend developer who enjoys building reliable APIs and working with data.',
      skills: ['Node.js', 'Python', 'PostgreSQL', 'SQL'],
      preferredRoles: ['Backend developer', 'Database developer'],
      interests: ['Web development', 'Data'],
      availability: 'Weekday evenings and weekends',
    },
    {
      id: 'nikhil',
      name: 'Nikhil Mathew',
      department: 'ME',
      year: 2,
      bio: 'Curious about sustainable engineering, prototype design and community projects.',
      skills: ['CAD', 'Data Analysis', 'Project Management'],
      preferredRoles: ['Product designer', 'Project coordinator'],
      interests: ['Sustainability', 'Prototyping'],
      availability: 'Weekends',
    },
    {
      id: 'riya',
      name: 'Riya Menon',
      department: 'EEE',
      year: 1,
      bio: 'Interested in electronics, storytelling and collaborating on first-year projects.',
      skills: ['Circuit Design', 'Communication', 'Presentation'],
      preferredRoles: ['Hardware engineer', 'Presenter'],
      interests: ['Energy', 'Campus innovation'],
      availability: 'After classes',
    },
  ];

  const opportunities = createDemoOpportunities(new Date(now));

  const teams: Team[] = [];
  const roles: TeamRole[] = [];
  const members: TeamMember[] = [];

  function addTeam(
    id: string,
    name: string,
    description: string,
    leaderId: string,
    opportunityId: string,
    preferredDepartment: Team['preferredDepartment'],
    positions: { name: string; skills: string[]; userId?: string }[],
    age: number,
  ) {
    const event = opportunities.find((item) => item.id === opportunityId)!;
    teams.push({
      id,
      name,
      description,
      leaderId,
      opportunityId,
      eventTitle: event.title,
      organiser: event.organiser,
      eventType: event.eventType,
      mode: event.mode,
      preferredDepartment,
      maximumSize: positions.length,
      deadline: event.deadline,
      createdAt: timestamp(age),
    });
    positions.forEach((position, index) => {
      const roleId = `${id}-role-${index + 1}`;
      roles.push({
        id: roleId,
        teamId: id,
        name: position.name,
        skills: position.skills,
      });
      if (position.userId)
        members.push({
          teamId: id,
          userId: position.userId,
          roleId,
          joinedAt: timestamp(age),
        });
    });
  }

  addTeam(
    'neural-nomads',
    'Neural Nomads',
    'Building a smarter campus experience with a web app that connects students to resources and campus activities.',
    'maya',
    'campus-build',
    'Any department',
    [
      {
        name: 'Frontend developer',
        skills: ['React', 'TypeScript'],
        userId: 'maya',
      },
      { name: 'Backend developer', skills: ['Node.js', 'Python'] },
      { name: 'UI/UX designer', skills: ['Figma', 'UI/UX Design'] },
      { name: 'Database developer', skills: ['PostgreSQL'], userId: 'neha' },
    ],
    1,
  );
  addTeam(
    'circuit-collective',
    'Circuit Collective',
    'Prototyping a low-cost IoT system for smarter energy monitoring. Looking for teammates who can bridge hardware and software.',
    'arjun',
    'iot-lab',
    'CSE',
    [
      {
        name: 'Hardware engineer',
        skills: ['Arduino', 'Embedded Systems'],
        userId: 'arjun',
      },
      { name: 'Frontend developer', skills: ['React', 'TypeScript'] },
      { name: 'Backend developer', skills: ['Python', 'Node.js'] },
      { name: 'Presenter', skills: ['Presentation'], userId: 'riya' },
    ],
    2,
  );
  addTeam(
    'pixel-pioneers',
    'Pixel Pioneers',
    'Redesigning an everyday student experience through research, strong visuals and rapid prototyping.',
    'diya',
    'design-sprint',
    'Any department',
    [
      {
        name: 'UI/UX designer',
        skills: ['Figma', 'UI/UX Design'],
        userId: 'diya',
      },
      { name: 'Frontend developer', skills: ['HTML & CSS', 'React'] },
      { name: 'Researcher', skills: ['Research', 'Communication'] },
    ],
    3,
  );
  addTeam(
    'eco-innovators',
    'Eco Innovators',
    'Creating a practical waste and energy tracking prototype for a more sustainable campus. Open to interdisciplinary ideas.',
    'nikhil',
    'green-campus',
    'ECE',
    [
      { name: 'Product designer', skills: ['CAD'], userId: 'nikhil' },
      { name: 'Hardware engineer', skills: ['Circuit Design', 'Arduino'] },
      { name: 'Data analyst', skills: ['Data Analysis', 'Python'] },
      {
        name: 'Project coordinator',
        skills: ['Project Management'],
        userId: 'riya',
      },
    ],
    4,
  );
  addTeam(
    'data-spark',
    'Data Spark',
    'Exploring campus trends through visual dashboards and student-led data analysis.',
    'neha',
    'data-lab',
    'IT',
    [
      { name: 'Backend developer', skills: ['Python', 'SQL'], userId: 'neha' },
      { name: 'Data analyst', skills: ['Data Analysis', 'Machine Learning'] },
      { name: 'Frontend developer', skills: ['React'] },
    ],
    5,
  );
  addTeam(
    'design-lab',
    'Design Lab',
    'A complete interdisciplinary team preparing a prototype for the design sprint.',
    'diya',
    'design-sprint',
    'Any department',
    [
      { name: 'UI/UX designer', skills: ['Figma'], userId: 'diya' },
      { name: 'Frontend developer', skills: ['React'], userId: 'maya' },
      { name: 'Researcher', skills: ['Research'], userId: 'nikhil' },
    ],
    7,
  );

  const applications: Application[] = [
    {
      id: 'seed-app-1',
      teamId: 'neural-nomads',
      applicantId: 'diya',
      roleId: 'neural-nomads-role-3',
      introduction:
        'I would love to design the student experience. I have worked with Figma and enjoy doing user research.',
      status: 'pending',
      createdAt: timestamp(0),
    },
    {
      id: 'seed-app-2',
      teamId: 'neural-nomads',
      applicantId: 'riya',
      roleId: 'neural-nomads-role-3',
      introduction:
        'I am interested in learning interface design and can help with research and presentation.',
      status: 'pending',
      createdAt: timestamp(0),
    },
    {
      id: 'seed-app-3',
      teamId: 'circuit-collective',
      applicantId: 'neha',
      roleId: 'circuit-collective-role-3',
      introduction:
        'I can help build the API and connect device readings to a database.',
      status: 'pending',
      createdAt: timestamp(1),
    },
  ];

  return {
    version: 4,
    activeStudentId: 'maya',
    students,
    opportunities,
    teams,
    roles,
    members,
    applications,
    savedOpportunities: [],
    ...createDemoIdeas(new Date(now)),
    projects: createDemoProjects(new Date(now)),
  };
}
