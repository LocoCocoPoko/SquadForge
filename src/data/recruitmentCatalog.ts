import type { SkillCategory } from '../components/ui/Display';

export const skills: ReadonlyArray<{ name: string; category: SkillCategory }> =
  [
    { name: 'React', category: 'frontend' },
    { name: 'TypeScript', category: 'frontend' },
    { name: 'JavaScript', category: 'frontend' },
    { name: 'HTML & CSS', category: 'frontend' },
    { name: 'Node.js', category: 'backend' },
    { name: 'Python', category: 'backend' },
    { name: 'Java', category: 'backend' },
    { name: 'C/C++', category: 'other' },
    { name: 'Git', category: 'other' },
    { name: 'Figma', category: 'design' },
    { name: 'UI/UX Design', category: 'design' },
    { name: 'Illustration', category: 'design' },
    { name: 'PostgreSQL', category: 'database' },
    { name: 'SQL', category: 'database' },
    { name: 'Supabase', category: 'database' },
    { name: 'Arduino', category: 'other' },
    { name: 'Embedded Systems', category: 'other' },
    { name: 'Circuit Design', category: 'other' },
    { name: 'CAD', category: 'other' },
    { name: 'Data Analysis', category: 'other' },
    { name: 'Machine Learning', category: 'other' },
    { name: 'Research', category: 'other' },
    { name: 'Project Management', category: 'other' },
    { name: 'Communication', category: 'other' },
    { name: 'Presentation', category: 'other' },
    { name: 'Teamwork', category: 'other' },
    { name: 'Problem solving', category: 'other' },
    { name: 'Leadership', category: 'other' },
    { name: 'Writing', category: 'other' },
  ];

export const roleNames = [
  'Frontend developer',
  'Backend developer',
  'UI/UX designer',
  'Database developer',
  'Hardware engineer',
  'Data analyst',
  'Researcher',
  'Product designer',
  'Project coordinator',
  'Presenter',
];

export function skillCategory(name: string): SkillCategory {
  return skills.find((skill) => skill.name === name)?.category ?? 'other';
}

export const nonTechnicalSkills = [
  'Research',
  'Project Management',
  'Communication',
  'Presentation',
  'Teamwork',
  'Problem solving',
  'Leadership',
  'Writing',
];
