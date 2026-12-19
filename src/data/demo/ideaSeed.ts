import type { Idea, IdeaInterest } from '../../types/recruitment';

export function createDemoIdeas(reference = new Date()) {
  const timestamp = (days: number) =>
    new Date(reference.getTime() - days * 86_400_000).toISOString();
  const ideas: Idea[] = [
    {
      id: 'campus-companion',
      creatorId: 'maya',
      title: 'Campus Companion',
      description:
        'A student-friendly campus app that brings club events, resources and notices together in one accessible space. I want to build something students across departments can actually use.',
      category: 'Web & Apps',
      kind: 'Project',
      mode: 'Hybrid',
      skills: ['React', 'Node.js', 'Figma'],
      interests: ['Campus innovation', 'Accessibility', 'Web development'],
      collaborators:
        'Backend developer, UI/UX designer and a student interested in campus research.',
      desiredTeamSize: 4,
      status: 'open',
      createdAt: timestamp(0),
      updatedAt: timestamp(0),
    },
    {
      id: 'smart-energy-monitor',
      creatorId: 'arjun',
      title: 'Smart Energy Monitor',
      description:
        'A low-cost sensor system that tracks power consumption across campus spaces, with a dashboard to help students understand energy usage patterns.',
      category: 'Hardware & IoT',
      kind: 'Hackathon',
      mode: 'Offline',
      skills: ['Arduino', 'Python', 'Circuit Design'],
      interests: ['IoT', 'Energy', 'Embedded systems'],
      collaborators:
        'Software developer, electronics enthusiast and someone who enjoys presenting prototypes.',
      desiredTeamSize: 4,
      status: 'open',
      createdAt: timestamp(1),
      updatedAt: timestamp(1),
    },
    {
      id: 'accessible-study-planner',
      creatorId: 'diya',
      title: 'Accessible Study Planner',
      description:
        'Design and prototype a simple study planning tool that supports different learning preferences, with readable interfaces and flexible study routines.',
      category: 'Design',
      kind: 'Project',
      mode: 'Online',
      skills: ['Figma', 'HTML & CSS', 'UI/UX Design'],
      interests: ['Accessibility', 'Education', 'Design'],
      collaborators:
        'Frontend developer and students who enjoy user research and accessible design.',
      desiredTeamSize: 3,
      status: 'open',
      createdAt: timestamp(2),
      updatedAt: timestamp(2),
    },
    {
      id: 'waste-to-insight',
      creatorId: 'nikhil',
      title: 'Waste to Insight',
      description:
        'Explore a prototype that tracks and visualises campus waste patterns. Together we can test practical ideas for reducing waste and improving sustainability.',
      category: 'Sustainability',
      kind: 'Project',
      mode: 'Offline',
      skills: ['CAD', 'Data Analysis', 'Research'],
      interests: ['Sustainability', 'Prototyping', 'Data'],
      collaborators:
        'Mechanical, electronics or computing students who enjoy practical sustainability projects.',
      desiredTeamSize: 4,
      status: 'open',
      createdAt: timestamp(3),
      updatedAt: timestamp(3),
    },
    {
      id: 'campus-data-explorer',
      creatorId: 'neha',
      title: 'Campus Data Explorer',
      description:
        'A hackathon idea for turning fictional campus datasets into meaningful visualisations and exploring how data could improve student services.',
      category: 'AI & Data',
      kind: 'Hackathon',
      mode: 'Online',
      skills: ['Python', 'SQL', 'React', 'Data Analysis'],
      interests: ['Data', 'Campus innovation', 'Web development'],
      collaborators:
        'Data analyst, frontend developer and a student who can help frame the research questions.',
      desiredTeamSize: 4,
      status: 'open',
      createdAt: timestamp(4),
      updatedAt: timestamp(4),
    },
    {
      id: 'first-year-resource-map',
      creatorId: 'riya',
      title: 'First-Year Resource Map',
      description:
        'An interactive guide to campus facilities, clubs and helpful resources, created from the perspective of new students.',
      category: 'Campus & Community',
      kind: 'Project',
      mode: 'Hybrid',
      skills: ['Research', 'Communication', 'UI/UX Design'],
      interests: ['Education', 'Campus innovation'],
      collaborators:
        'Students from different departments who can contribute research and design ideas.',
      desiredTeamSize: 3,
      status: 'closed',
      createdAt: timestamp(6),
      updatedAt: timestamp(1),
    },
  ];
  const ideaInterests: IdeaInterest[] = [
    {
      id: 'idea-interest-1',
      ideaId: 'campus-companion',
      userId: 'diya',
      status: 'interested',
      createdAt: timestamp(0),
      updatedAt: timestamp(0),
    },
    {
      id: 'idea-interest-2',
      ideaId: 'campus-companion',
      userId: 'neha',
      status: 'interested',
      createdAt: timestamp(0),
      updatedAt: timestamp(0),
    },
    {
      id: 'idea-interest-3',
      ideaId: 'smart-energy-monitor',
      userId: 'riya',
      status: 'interested',
      createdAt: timestamp(0),
      updatedAt: timestamp(0),
    },
    {
      id: 'idea-interest-4',
      ideaId: 'accessible-study-planner',
      userId: 'maya',
      status: 'interested',
      createdAt: timestamp(1),
      updatedAt: timestamp(1),
    },
  ];
  return { ideas, ideaInterests };
}
