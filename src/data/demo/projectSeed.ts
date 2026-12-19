import type { StudentProject } from '../../types/recruitment';

export function createDemoProjects(reference = new Date()): StudentProject[] {
  const date = (days: number) =>
    new Date(reference.getTime() - days * 86_400_000).toISOString();
  return [
    {
      id: 'maya-campus-organiser',
      userId: 'maya',
      title: 'Campus Organiser',
      description:
        'A responsive prototype that helps students organise club activities, class resources and upcoming events.',
      technologies: ['React', 'TypeScript', 'Figma'],
      createdAt: date(28),
      updatedAt: date(16),
      isSample: true,
    },
    {
      id: 'maya-study-interface',
      userId: 'maya',
      title: 'Study Session Planner',
      description:
        'A small learning project exploring an accessible study planner with reusable interface components.',
      technologies: ['HTML & CSS', 'JavaScript'],
      createdAt: date(48),
      updatedAt: date(32),
      isSample: true,
    },
    {
      id: 'arjun-sensor-prototype',
      userId: 'arjun',
      title: 'Sensor Monitoring Prototype',
      description:
        'A student lab prototype that collects readings from simple sensors and displays the output for analysis.',
      technologies: ['Arduino', 'Embedded Systems', 'C/C++'],
      createdAt: date(22),
      updatedAt: date(12),
      isSample: true,
    },
    {
      id: 'diya-interface-redesign',
      userId: 'diya',
      title: 'Accessible Campus Interface',
      description:
        'A design exploration of a more readable and accessible campus information experience.',
      technologies: ['Figma', 'UI/UX Design', 'Research'],
      createdAt: date(30),
      updatedAt: date(18),
      isSample: true,
    },
    {
      id: 'neha-resource-api',
      userId: 'neha',
      title: 'Resource Directory API',
      description:
        'A learning project for modelling campus resources and creating a small searchable REST API.',
      technologies: ['Node.js', 'PostgreSQL', 'SQL'],
      createdAt: date(35),
      updatedAt: date(14),
      isSample: true,
    },
  ];
}
