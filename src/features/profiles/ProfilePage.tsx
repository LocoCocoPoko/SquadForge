import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ExternalLink,
  Github,
  GraduationCap,
  Link2,
  Linkedin,
  Pencil,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import {
  Avatar,
  Card,
  EmptyState,
  SkillChip,
} from '../../components/ui/Display';
import { useDemo } from '../../data/demo/DemoProvider';
import { recommendTeams } from '../../data/demo/matching';
import {
  nonTechnicalSkills,
  skillCategory,
} from '../../data/recruitmentCatalog';
import type { Student } from '../../types/recruitment';
import { ProfileEditor, ProfileEditorModal } from './ProfileEditor';
import { ProjectSection } from './ProjectSection';
import { GitHubPanel } from './GitHubPanel';
import './profiles.css';

function SocialLinks({ student }: { student: Student }) {
  if (!student.githubUsername && !student.linkedinUrl && !student.portfolioUrl)
    return <p className="profile-muted">No profile links added.</p>;
  return (
    <div className="profile-social-links">
      {student.githubUsername && (
        <a
          href={`https://github.com/${encodeURIComponent(student.githubUsername)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Github size={19} />
          <div>
            <strong>GitHub</strong>
            <span>@{student.githubUsername}</span>
          </div>
          <ExternalLink size={14} />
        </a>
      )}
      {student.linkedinUrl && (
        <a href={student.linkedinUrl} target="_blank" rel="noopener noreferrer">
          <Linkedin size={19} />
          <div>
            <strong>LinkedIn</strong>
            <span>View profile</span>
          </div>
          <ExternalLink size={14} />
        </a>
      )}
      {student.portfolioUrl && (
        <a
          href={student.portfolioUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Link2 size={19} />
          <div>
            <strong>Portfolio</strong>
            <span>View website</span>
          </div>
          <ExternalLink size={14} />
        </a>
      )}
    </div>
  );
}

function ProfileSkills({ student }: { student: Student }) {
  const technical = student.skills.filter(
    (skill) => !nonTechnicalSkills.includes(skill),
  );
  const soft = student.skills.filter((skill) =>
    nonTechnicalSkills.includes(skill),
  );
  return (
    <Card className="profile-skills-card">
      <div className="profile-section-heading">
        <div>
          <h2>Skills</h2>
          <p>What this student can bring to a team.</p>
        </div>
      </div>
      <div className="profile-skill-group">
        <h3>Technical skills</h3>
        {technical.length ? (
          <div className="chip-row">
            {technical.map((skill) => (
              <SkillChip key={skill} category={skillCategory(skill)}>
                {skill}
              </SkillChip>
            ))}
          </div>
        ) : (
          <p className="profile-muted">No technical skills added yet.</p>
        )}
      </div>
      <div className="profile-skill-group">
        <h3>Non-technical skills</h3>
        {soft.length ? (
          <div className="chip-row">
            {soft.map((skill) => (
              <SkillChip key={skill} category={skillCategory(skill)}>
                {skill}
              </SkillChip>
            ))}
          </div>
        ) : (
          <p className="profile-muted">No non-technical skills added yet.</p>
        )}
      </div>
    </Card>
  );
}

function ProfileView({
  student,
  canEdit,
}: {
  student: Student;
  canEdit: boolean;
}) {
  const { state, mode } = useDemo();
  const matchingTeams = canEdit ? recommendTeams(state, student.id) : [];
  const [tab, setTab] = useState<'overview' | 'github'>('overview');
  const [editing, setEditing] = useState(false);
  return (
    <div className="student-profile-page">
      {!canEdit && (
        <Link to="/profile" className="profile-back">
          <ArrowLeft size={17} /> My Profile
        </Link>
      )}
      <header className="profile-page-heading">
        <p>
          <UserRound size={15} /> {canEdit ? 'MY PROFILE' : 'STUDENT PROFILE'}
        </p>
        <h1>
          {canEdit ? 'Your campus profile' : 'Student profile'}
          <span>.</span>
        </h1>
      </header>
      <Card className="profile-hero">
        <div className="profile-hero-accent" aria-hidden="true" />
        <div className="profile-hero-content">
          <Avatar name={student.name} className="profile-hero-avatar" />
          <div className="profile-hero-info">
            <div className="profile-hero-name">
              <h2>{student.name}</h2>
              <span className="profile-demo-label">
                {mode === 'demo' ? 'Demo student' : 'Verified email'}
              </span>
            </div>
            <div className="profile-hero-meta">
              <span>
                <GraduationCap size={16} /> {student.department}
              </span>
              <span>
                <BookOpen size={16} /> Year {student.year}
              </span>
            </div>
            <p>{student.bio || 'No bio added yet.'}</p>
          </div>
          <div className="profile-hero-actions">
            {canEdit && (
              <>
                <Button
                  icon={<Pencil size={17} />}
                  onClick={() => setEditing(true)}
                >
                  Edit profile
                </Button>
                <Link
                  className="button button--secondary"
                  to={`/profile/${student.id}`}
                >
                  View public profile <ArrowUpRight size={15} />
                </Link>
              </>
            )}
          </div>
        </div>
      </Card>
      <nav className="profile-tabs" aria-label="Profile sections">
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`profile-tab ${tab === 'overview' ? 'profile-tab--active' : ''}`}
          aria-pressed={tab === 'overview'}
        >
          <UserRound size={17} /> Overview
        </button>
        <button
          type="button"
          onClick={() => setTab('github')}
          className={`profile-tab ${tab === 'github' ? 'profile-tab--active' : ''}`}
          aria-pressed={tab === 'github'}
        >
          <Github size={17} /> GitHub repositories
        </button>
      </nav>
      {tab === 'overview' ? (
        <div className="profile-overview-grid">
          <div className="profile-overview-main">
            <ProfileSkills student={student} />
            <ProjectSection studentId={student.id} canEdit={canEdit} />
          </div>
          <aside className="profile-overview-side">
            <Card className="profile-preferences">
              <div className="profile-section-heading">
                <h2>Collaboration preferences</h2>
                <UsersRound size={20} className="profile-section-icon" />
              </div>
              <div className="profile-preference-group">
                <h3>Preferred roles</h3>
                {student.preferredRoles.length ? (
                  <div className="profile-topic-list">
                    {student.preferredRoles.map((role) => (
                      <span key={role} className="profile-role-tag">
                        {role}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="profile-muted">No preferred roles added.</p>
                )}
              </div>
              <div className="profile-preference-group">
                <h3>Areas of interest</h3>
                {student.interests.length ? (
                  <div className="profile-topic-list">
                    {student.interests.map((interest) => (
                      <span className="profile-topic-tag" key={interest}>
                        {interest}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="profile-muted">No interests added.</p>
                )}
              </div>
              <div className="profile-preference-group">
                <h3>Availability</h3>
                <p className="profile-availability">
                  <CalendarDays size={16} />
                  {student.availability || 'Not specified'}
                </p>
              </div>
            </Card>
            <Card className="profile-links-card">
              <div className="profile-section-heading">
                <h2>Profile links</h2>
                <Link2 size={20} className="profile-section-icon" />
              </div>
              <SocialLinks student={student} />
            </Card>
            {canEdit && (
              <Card className="match-profile-cta">
                <div className="profile-section-heading">
                  <h2>Team matches</h2>
                  <UsersRound size={20} className="profile-section-icon" />
                </div>
                <p>
                  {matchingTeams.length
                    ? `${matchingTeams.length} recruiting ${matchingTeams.length === 1 ? 'team matches' : 'teams match'} your current skills or preferred roles.`
                    : 'Add skills and preferred roles to discover compatible open positions.'}
                </p>
                <Link
                  className="button button--secondary"
                  to="/open-slots#team-recommendations"
                >
                  Explore team matches <ArrowUpRight size={15} />
                </Link>
              </Card>
            )}
          </aside>
        </div>
      ) : (
        <GitHubPanel
          key={student.githubUsername ?? 'none'}
          username={student.githubUsername}
          canEdit={canEdit}
          onEdit={() => setEditing(true)}
        />
      )}
      {editing && canEdit && (
        <ProfileEditorModal
          student={student}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}

export function ProfilePage() {
  const { userId } = useParams();
  const { state } = useDemo();
  const student = state.students.find(
    (item) => item.id === (userId ?? state.activeStudentId),
  );
  if (!student)
    return (
      <Card className="profile-not-found">
        <EmptyState
          icon={<UserRound size={25} />}
          title="Student profile not found"
          description="This profile is unavailable in the current workspace."
          action={
            <Link className="button button--primary" to="/profile">
              My Profile
            </Link>
          }
        />
      </Card>
    );
  return (
    <ProfileView
      key={`${student.id}-${userId ? 'public' : 'own'}`}
      student={student}
      canEdit={!userId}
    />
  );
}

export function CreateProfilePage() {
  const navigate = useNavigate();
  const { mode } = useDemo();
  if (mode === 'live') return <ProfilePage />;
  return (
    <div className="student-profile-page create-profile-page">
      <Link to="/profile" className="profile-back">
        <ArrowLeft size={17} /> Back to My Profile
      </Link>
      <header className="profile-page-heading">
        <p>
          <UserRound size={15} /> NEW DEMO PROFILE
        </p>
        <h1>
          Create your student profile<span>.</span>
        </h1>
        <p>
          Add your academic details and interests. Projects and external profile
          links are optional.
        </p>
      </header>
      <Card className="create-profile-card">
        <p className="profile-create-note">
          Create a fictional student identity for the local demo. You can switch
          back to the existing accounts at any time.
        </p>
        <ProfileEditor
          onCancel={() => navigate('/profile')}
          onSaved={() => navigate('/profile')}
        />
      </Card>
    </div>
  );
}
