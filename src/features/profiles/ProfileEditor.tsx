import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SkillChip } from '../../components/ui/Display';
import { Input, Select, Textarea } from '../../components/ui/Fields';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import {
  nonTechnicalSkills,
  roleNames,
  skillCategory,
  skills,
} from '../../data/recruitmentCatalog';
import { departments, ideaInterestTopics } from '../../types/recruitment';
import type { Student, StudentProfileDraft } from '../../types/recruitment';
import {
  normalizeGitHubUsername,
  normalizeLinkedInUrl,
  normalizeWebUrl,
} from '../../lib/profileValidation';

const emptyProfile: StudentProfileDraft = {
  name: '',
  department: 'CSE',
  year: 1,
  bio: '',
  availability: '',
  skills: [],
  preferredRoles: [],
  interests: [],
  githubUsername: '',
  linkedinUrl: '',
  portfolioUrl: '',
};
const allSkills = skills.map((skill) => skill.name);
const technicalSkills = allSkills.filter(
  (skill) => !nonTechnicalSkills.includes(skill),
);

function ProfileTagPicker({
  label,
  options,
  values,
  onChange,
  skillTags = false,
}: {
  label: string;
  options: readonly string[];
  values: string[];
  onChange: (items: string[]) => void;
  skillTags?: boolean;
}) {
  return (
    <div className="profile-tag-picker">
      <Select
        label={label}
        value=""
        onChange={(event) => {
          if (event.target.value) onChange([...values, event.target.value]);
        }}
      >
        <option value="">Add {skillTags ? 'a skill' : 'an option'}</option>
        {options
          .filter((item) => !values.includes(item))
          .map((item) => (
            <option key={item}>{item}</option>
          ))}
      </Select>
      <div className="profile-selected-tags">
        {values.map((value) => (
          <span className="profile-edit-tag" key={value}>
            {skillTags ? (
              <SkillChip category={skillCategory(value)}>{value}</SkillChip>
            ) : (
              <span className="profile-topic-tag">{value}</span>
            )}
            <button
              type="button"
              className="profile-remove-tag"
              aria-label={`Remove ${value} from ${label}`}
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

export function ProfileEditor({
  student,
  onCancel,
  onSaved,
  onPending,
}: {
  student?: Student;
  onCancel: () => void;
  onSaved: () => void;
  onPending?: (saving: boolean) => void;
}) {
  const { createProfile, updateProfile, mode } = useDemo();
  const notify = useToast();
  const [draft, setDraft] = useState<StudentProfileDraft>(() =>
    student
      ? {
          ...student,
          skills: [...student.skills],
          preferredRoles: [...student.preferredRoles],
          interests: [...student.interests],
          githubUsername: student.githubUsername ?? '',
          linkedinUrl: student.linkedinUrl ?? '',
          portfolioUrl: student.portfolioUrl ?? '',
        }
      : { ...emptyProfile },
  );
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const technical = draft.skills.filter(
    (skill) => !nonTechnicalSkills.includes(skill),
  );
  const nonTechnical = draft.skills.filter((skill) =>
    nonTechnicalSkills.includes(skill),
  );

  function setField<K extends keyof StudentProfileDraft>(
    field: K,
    value: StudentProfileDraft[K],
  ) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: '' }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setAttempted(true);
    setError('');
    const fieldErrors: Record<string, string> = {};
    for (const [key, validate] of [
      [
        'githubUsername',
        () => normalizeGitHubUsername(draft.githubUsername ?? ''),
      ],
      ['linkedinUrl', () => normalizeLinkedInUrl(draft.linkedinUrl ?? '')],
      [
        'portfolioUrl',
        () => normalizeWebUrl(draft.portfolioUrl ?? '', 'portfolio link'),
      ],
    ] as const) {
      try {
        validate();
      } catch (cause) {
        fieldErrors[key] = (cause as Error).message;
      }
    }
    setErrors(fieldErrors);
    if (!draft.name.trim() || Object.keys(fieldErrors).length) return;
    setSaving(true);
    onPending?.(true);
    try {
      if (student) {
        await updateProfile(student.id, draft);
        notify({
          title: 'Profile updated',
          description:
            'Your latest details are visible in the campus workspace.',
        });
      } else {
        await createProfile(draft);
        notify({
          title:
            mode === 'demo'
              ? 'Demo profile created'
              : 'Student profile created',
          description:
            mode === 'demo'
              ? 'You can switch between fictional students at any time.'
              : 'Your profile is visible to verified workspace members.',
        });
      }
      onSaved();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to save profile.',
      );
    } finally {
      setSaving(false);
      onPending?.(false);
    }
  }

  return (
    <form className="student-profile-form" noValidate onSubmit={submit}>
      <div className="profile-form-section">
        <h3>Student information</h3>
        <Input
          label="Full name"
          required
          maxLength={80}
          value={draft.name}
          onChange={(event) => setField('name', event.target.value)}
          placeholder="Enter your name"
          error={
            attempted && !draft.name.trim()
              ? 'Enter a student name.'
              : undefined
          }
        />
        <div className="profile-form-grid">
          <Select
            label="Department"
            required
            value={draft.department}
            onChange={(event) =>
              setField(
                'department',
                event.target.value as StudentProfileDraft['department'],
              )
            }
          >
            {departments.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <Select
            label="Academic year"
            required
            value={draft.year}
            onChange={(event) => setField('year', Number(event.target.value))}
          >
            {[1, 2, 3, 4].map((year) => (
              <option key={year} value={year}>
                Year {year}
              </option>
            ))}
          </Select>
        </div>
        <Textarea
          label="Bio (optional)"
          rows={3}
          maxLength={500}
          value={draft.bio}
          onChange={(event) => setField('bio', event.target.value)}
          placeholder="Tell potential teammates what you enjoy building or learning."
          hint={`${draft.bio.length}/500 characters`}
        />
      </div>
      <div className="profile-form-section">
        <h3>Skills and collaboration</h3>
        <div className="profile-form-grid">
          <ProfileTagPicker
            label="Technical skills"
            skillTags
            options={technicalSkills}
            values={technical}
            onChange={(values) =>
              setField('skills', [...values, ...nonTechnical])
            }
          />
          <ProfileTagPicker
            label="Non-technical skills"
            skillTags
            options={nonTechnicalSkills}
            values={nonTechnical}
            onChange={(values) => setField('skills', [...technical, ...values])}
          />
          <ProfileTagPicker
            label="Preferred roles"
            options={roleNames}
            values={draft.preferredRoles}
            onChange={(values) => setField('preferredRoles', values)}
          />
          <ProfileTagPicker
            label="Areas of interest"
            options={ideaInterestTopics}
            values={draft.interests}
            onChange={(values) => setField('interests', values)}
          />
        </div>
        <Input
          label="Availability (optional)"
          maxLength={100}
          value={draft.availability}
          onChange={(event) => setField('availability', event.target.value)}
          placeholder="e.g. Weekday evenings or weekends"
          hint="Include your usual days and times to help match compatible schedules."
        />
      </div>
      <div className="profile-form-section">
        <h3>Profile links (optional)</h3>
        <Input
          label="GitHub username"
          maxLength={40}
          value={draft.githubUsername ?? ''}
          onChange={(event) => setField('githubUsername', event.target.value)}
          placeholder="e.g. your-username"
          error={errors.githubUsername}
          hint="Used to display public repositories when requested."
        />
        <Input
          label="LinkedIn profile URL"
          value={draft.linkedinUrl ?? ''}
          onChange={(event) => setField('linkedinUrl', event.target.value)}
          placeholder="https://www.linkedin.com/in/your-name"
          error={errors.linkedinUrl}
        />
        <Input
          label="Portfolio URL"
          value={draft.portfolioUrl ?? ''}
          onChange={(event) => setField('portfolioUrl', event.target.value)}
          placeholder="https://your-portfolio.example"
          error={errors.portfolioUrl}
        />
      </div>
      {error && (
        <p className="profile-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving} icon={<Check size={17} />}>
          {student
            ? 'Save profile'
            : mode === 'demo'
              ? 'Create demo profile'
              : 'Create profile'}
        </Button>
      </div>
    </form>
  );
}

export function ProfileEditorModal({
  student,
  onClose,
}: {
  student: Student;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <Modal
      open
      title="Edit your profile"
      description="Share your skills and interests with potential campus collaborators."
      onClose={() => {
        if (!saving) onClose();
      }}
      className="profile-editor-modal"
    >
      <ProfileEditor
        student={student}
        onCancel={onClose}
        onSaved={onClose}
        onPending={setSaving}
      />
    </Modal>
  );
}
