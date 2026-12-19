import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Code2,
  ExternalLink,
  FolderKanban,
  GitBranch,
  Plus,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, SkillChip } from '../../components/ui/Display';
import { Input, Textarea } from '../../components/ui/Fields';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import { projectsForStudent } from '../../data/demo/profiles';
import { skillCategory } from '../../data/recruitmentCatalog';
import { normalizeWebUrl } from '../../lib/profileValidation';
import type { StudentProject } from '../../types/recruitment';

function ProjectEditor({
  project,
  onClose,
}: {
  project?: StudentProject;
  onClose: () => void;
}) {
  const { addProject, editProject } = useDemo();
  const notify = useToast();
  const [title, setTitle] = useState(project?.title ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [technologies, setTechnologies] = useState(
    project?.technologies.join(', ') ?? '',
  );
  const [repositoryUrl, setRepositoryUrl] = useState(
    project?.repositoryUrl ?? '',
  );
  const [projectUrl, setProjectUrl] = useState(project?.projectUrl ?? '');
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [linkErrors, setLinkErrors] = useState<{
    repository?: string;
    project?: string;
  }>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setAttempted(true);
    setError('');
    const errors: typeof linkErrors = {};
    try {
      normalizeWebUrl(repositoryUrl, 'repository link');
    } catch (cause) {
      errors.repository = (cause as Error).message;
    }
    try {
      normalizeWebUrl(projectUrl, 'project link');
    } catch (cause) {
      errors.project = (cause as Error).message;
    }
    setLinkErrors(errors);
    if (!title.trim() || errors.repository || errors.project) return;
    setSaving(true);
    try {
      const draft = {
        title,
        description,
        technologies: technologies.split(','),
        repositoryUrl,
        projectUrl,
      };
      if (project) await editProject(project.id, draft);
      else await addProject(draft);
      notify({
        title: project ? 'Project updated' : 'Project added',
        description: title,
      });
      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to save project.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={project ? 'Edit project' : 'Add a project'}
      description="Showcase something you have built, designed or learned from."
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      <form className="profile-project-form" noValidate onSubmit={submit}>
        <Input
          label="Project name"
          required
          maxLength={80}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Campus Resource Finder"
          error={
            attempted && !title.trim() ? 'Enter a project name.' : undefined
          }
        />
        <Textarea
          label="Project description (optional)"
          rows={4}
          maxLength={500}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What was the project about?"
        />
        <Input
          label="Technologies (optional)"
          value={technologies}
          onChange={(event) => setTechnologies(event.target.value)}
          placeholder="React, Python, Figma"
          hint="Separate technologies with commas."
        />
        <Input
          label="Repository URL (optional)"
          value={repositoryUrl}
          onChange={(event) => {
            setRepositoryUrl(event.target.value);
            setLinkErrors((previous) => ({ ...previous, repository: '' }));
          }}
          placeholder="https://github.com/..."
          error={linkErrors.repository}
        />
        <Input
          label="Project link (optional)"
          value={projectUrl}
          onChange={(event) => {
            setProjectUrl(event.target.value);
            setLinkErrors((previous) => ({ ...previous, project: '' }));
          }}
          placeholder="https://your-project.example"
          error={linkErrors.project}
        />
        {error && (
          <p className="profile-form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {project ? 'Save project' : 'Add project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function ProjectSection({
  studentId,
  canEdit,
}: {
  studentId: string;
  canEdit: boolean;
}) {
  const { state, removeProject } = useDemo();
  const notify = useToast();
  const projects = projectsForStudent(state, studentId);
  const [editor, setEditor] = useState<StudentProject | 'new' | null>(null);
  const [deleting, setDeleting] = useState<StudentProject | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    if (!deleting || saving) return;
    setSaving(true);
    setError('');
    try {
      await removeProject(deleting.id);
      notify({ title: 'Project removed' });
      setDeleting(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to remove project.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="profile-project-section">
      <div className="profile-section-heading">
        <div>
          <h2>
            Projects{' '}
            <span className="profile-section-count">{projects.length}</span>
          </h2>
          <p>Personal, academic and collaborative work.</p>
        </div>
        {canEdit && (
          <Button
            variant="secondary"
            icon={<Plus size={16} />}
            onClick={() => setEditor('new')}
          >
            Add project
          </Button>
        )}
      </div>
      {projects.length ? (
        <div className="profile-project-list">
          {projects.map((project) => (
            <article
              className="profile-project-card"
              data-project-id={project.id}
              key={project.id}
            >
              <div className="profile-project-header">
                <span className="profile-project-icon">
                  <Code2 size={22} />
                </span>
                <div>
                  <h3>{project.title}</h3>
                  {project.isSample && (
                    <span className="profile-project-sample">Demo project</span>
                  )}
                </div>
                {canEdit && (
                  <div className="profile-project-actions">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Edit project ${project.title}`}
                      onClick={() => setEditor(project)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button profile-delete-project"
                      aria-label={`Delete project ${project.title}`}
                      onClick={() => {
                        setError('');
                        setDeleting(project);
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
              {project.description && <p>{project.description}</p>}
              {project.technologies.length > 0 && (
                <div className="chip-row">
                  {project.technologies.map((technology) => (
                    <SkillChip
                      key={technology}
                      category={skillCategory(technology)}
                    >
                      {technology}
                    </SkillChip>
                  ))}
                </div>
              )}
              {(project.repositoryUrl || project.projectUrl) && (
                <div className="profile-project-links">
                  {project.repositoryUrl && (
                    <a
                      href={project.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <GitBranch size={15} /> Repository{' '}
                      <ExternalLink size={13} />
                    </a>
                  )}
                  {project.projectUrl && (
                    <a
                      href={project.projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Project link <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FolderKanban size={25} />}
          title="No projects yet."
          description="Your journey starts somewhere!"
        />
      )}
      {editor && (
        <ProjectEditor
          project={editor === 'new' ? undefined : editor}
          onClose={() => setEditor(null)}
        />
      )}
      {deleting && (
        <Modal
          open
          title="Remove this project?"
          description={`“${deleting.title}” will be removed from your profile.`}
          onClose={() => {
            if (!saving) setDeleting(null);
          }}
        >
          {error && (
            <p className="profile-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" loading={saving} onClick={remove}>
              Remove project
            </Button>
          </div>
        </Modal>
      )}
    </Card>
  );
}
