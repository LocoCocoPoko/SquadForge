import { useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SkillChip } from '../../components/ui/Display';
import { Input, Select, Textarea } from '../../components/ui/Fields';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import { skillCategory, skills } from '../../data/recruitmentCatalog';
import {
  ideaCategories,
  ideaInterestTopics,
  ideaKinds,
  participationModes,
} from '../../types/recruitment';
import type { Idea, IdeaDraft } from '../../types/recruitment';

const emptyIdea: IdeaDraft = {
  title: '',
  description: '',
  category: 'Web & Apps',
  kind: 'Project',
  mode: 'Hybrid',
  skills: [],
  interests: [],
  collaborators: '',
  desiredTeamSize: 4,
};

function IdeaTagPicker({
  label,
  values,
  options,
  onChange,
  skillTags = false,
  error,
}: {
  label: string;
  values: string[];
  options: readonly string[];
  onChange: (values: string[]) => void;
  skillTags?: boolean;
  error?: string;
}) {
  return (
    <div className="idea-tag-picker">
      <Select
        label={label}
        value=""
        onChange={(event) => {
          if (event.target.value) onChange([...values, event.target.value]);
        }}
        error={error}
      >
        <option value="">
          {skillTags ? 'Add a skill' : 'Add an interest'}
        </option>
        {options
          .filter((item) => !values.includes(item))
          .map((item) => (
            <option key={item}>{item}</option>
          ))}
      </Select>
      <div className="idea-edit-tags">
        {values.map((value) => (
          <span className="idea-edit-tag" key={value}>
            {skillTags ? (
              <SkillChip category={skillCategory(value)}>{value}</SkillChip>
            ) : (
              <span className="idea-topic-tag">{value}</span>
            )}
            <button
              type="button"
              className="idea-remove-tag"
              aria-label={`Remove ${value}`}
              onClick={() => onChange(values.filter((item) => item !== value))}
            >
              <X size={14} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

export function IdeaEditorModal({
  idea,
  onClose,
  onSaved,
}: {
  idea?: Idea;
  onClose: () => void;
  onSaved: (ideaId: string) => void;
}) {
  const { createIdea, editIdea } = useDemo();
  const notify = useToast();
  const [draft, setDraft] = useState<IdeaDraft>(() =>
    idea
      ? {
          title: idea.title,
          description: idea.description,
          category: idea.category,
          kind: idea.kind,
          mode: idea.mode,
          skills: [...idea.skills],
          interests: [...idea.interests],
          collaborators: idea.collaborators,
          desiredTeamSize: idea.desiredTeamSize,
        }
      : { ...emptyIdea },
  );
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function update<K extends keyof IdeaDraft>(field: K, value: IdeaDraft[K]) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setAttempted(true);
    setError('');
    if (
      !draft.title.trim() ||
      !draft.description.trim() ||
      !draft.collaborators.trim() ||
      !draft.skills.length ||
      !draft.interests.length
    )
      return;
    setSaving(true);
    try {
      if (idea) {
        await editIdea(idea.id, draft);
        notify({ title: 'Idea updated', description: draft.title });
        onSaved(idea.id);
      } else {
        const created = await createIdea(draft);
        notify({
          title: 'Idea published',
          description: 'Students can now express interest in your idea.',
        });
        onSaved(created.id);
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to save your idea.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={idea ? 'Edit your idea' : 'Post an idea'}
      description="Describe your project or hackathon idea and the people you want to build it with."
      onClose={saving ? () => {} : onClose}
      className="idea-editor-modal"
    >
      <form className="idea-editor-form" noValidate onSubmit={submit}>
        <Input
          label="Idea title"
          required
          maxLength={80}
          value={draft.title}
          onChange={(event) => update('title', event.target.value)}
          placeholder="e.g. Campus Study Buddy"
          error={
            attempted && !draft.title.trim()
              ? 'Enter an idea title.'
              : undefined
          }
        />
        <Textarea
          label="Describe your idea"
          required
          maxLength={500}
          rows={4}
          value={draft.description}
          onChange={(event) => update('description', event.target.value)}
          placeholder="What problem are you solving? What do you want to build?"
          error={
            attempted && !draft.description.trim()
              ? 'Enter a description.'
              : undefined
          }
          hint={`${draft.description.length}/500 characters`}
        />
        <div className="idea-form-grid">
          <Select
            label="Idea type"
            value={draft.kind}
            onChange={(event) =>
              update('kind', event.target.value as IdeaDraft['kind'])
            }
          >
            {ideaKinds.map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </Select>
          <Select
            label="Category"
            value={draft.category}
            onChange={(event) =>
              update('category', event.target.value as IdeaDraft['category'])
            }
          >
            {ideaCategories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </Select>
          <Select
            label="Desired team size"
            value={draft.desiredTeamSize}
            onChange={(event) =>
              update('desiredTeamSize', Number(event.target.value))
            }
          >
            {[2, 3, 4, 5, 6, 7, 8].map((size) => (
              <option key={size} value={size}>
                {size} students
              </option>
            ))}
          </Select>
          <Select
            label="Participation mode"
            value={draft.mode}
            onChange={(event) =>
              update('mode', event.target.value as IdeaDraft['mode'])
            }
          >
            {participationModes.map((mode) => (
              <option key={mode}>{mode}</option>
            ))}
          </Select>
        </div>
        <Textarea
          label="What collaborators are you looking for?"
          required
          rows={2}
          maxLength={200}
          value={draft.collaborators}
          onChange={(event) => update('collaborators', event.target.value)}
          placeholder="e.g. Backend developer, designer and researcher"
          error={
            attempted && !draft.collaborators.trim()
              ? 'Describe the collaborators you need.'
              : undefined
          }
        />
        <IdeaTagPicker
          label="Required skills"
          skillTags
          values={draft.skills}
          options={skills.map((skill) => skill.name)}
          onChange={(values) => update('skills', values)}
          error={
            attempted && !draft.skills.length
              ? 'Add at least one required skill.'
              : undefined
          }
        />
        <IdeaTagPicker
          label="Interests"
          values={draft.interests}
          options={ideaInterestTopics}
          onChange={(values) => update('interests', values)}
          error={
            attempted && !draft.interests.length
              ? 'Add at least one interest.'
              : undefined
          }
        />
        {error && (
          <p className="idea-form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={saving}
            icon={idea ? undefined : <Plus size={17} />}
          >
            {idea ? 'Save changes' : 'Publish idea'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
