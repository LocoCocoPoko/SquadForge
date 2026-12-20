import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Fields';
import { SkillChip } from '../../components/ui/Display';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import {
  opportunityEligibilityReason,
  studentById,
} from '../../data/demo/recruitment';
import { isOpportunityClosed, localDate } from '../../data/demo/dates';
import {
  roleNames,
  skillCategory,
  skills,
} from '../../data/recruitmentCatalog';
import {
  departments,
  eventTypes,
  participationModes,
} from '../../types/recruitment';
import type {
  DepartmentPreference,
  EventType,
  ParticipationMode,
  IdeaPositionDraft,
  Team,
} from '../../types/recruitment';
import { interestedStudents } from '../../data/demo/ideas';

const customRoleOption = 'custom-role';

function PositionRoleField({
  index,
  name,
  error,
  onChange,
}: {
  index: number;
  name: string;
  error?: string;
  onChange: (name: string) => void;
}) {
  const [customSelected, setCustomSelected] = useState(false);
  const isCustom = customSelected || (!!name && !roleNames.includes(name));

  return (
    <div className="position-role-field">
      <Select
        label={`Role ${index + 1}`}
        required
        value={isCustom ? customRoleOption : name}
        error={isCustom ? undefined : error}
        onChange={(event) => {
          const next = event.target.value;
          const custom = next === customRoleOption;
          setCustomSelected(custom);
          onChange(custom ? '' : next);
        }}
      >
        <option value="">Choose a role</option>
        {roleNames.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
        <option value={customRoleOption}>
          {isCustom && name ? name : 'Custom role…'}
        </option>
      </Select>
      {isCustom && (
        <Input
          label={`Custom role ${index + 1} name`}
          required
          maxLength={60}
          value={name}
          placeholder="Enter a role name"
          onChange={(event) => onChange(event.target.value)}
          error={error}
        />
      )}
    </div>
  );
}

export function CreateTeamModal({
  onClose,
  onCreated,
  initialOpportunityId,
  initialIdeaId,
}: {
  onClose: () => void;
  onCreated: (team: Team) => void;
  initialOpportunityId?: string;
  initialIdeaId?: string;
}) {
  const { state, createTeam, formIdeaTeam } = useDemo();
  const notify = useToast();
  const student = studentById(state, state.activeStudentId);
  const initialOpportunity = state.opportunities.find(
    (item) => item.id === initialOpportunityId,
  );
  const idea = state.ideas.find((item) => item.id === initialIdeaId);
  const interested = idea ? interestedStudents(state, idea.id) : [];
  const [name, setName] = useState(idea?.title.slice(0, 70) ?? '');
  const [description, setDescription] = useState(idea?.description ?? '');
  const [eventId, setEventId] = useState(
    idea ? 'idea' : (initialOpportunity?.id ?? ''),
  );
  const [eventTitle, setEventTitle] = useState('');
  const [organiser, setOrganiser] = useState('');
  const [eventType, setEventType] = useState<EventType>('Project');
  const [mode, setMode] = useState<ParticipationMode>('Offline');
  const [department, setDepartment] =
    useState<DepartmentPreference>('Any department');
  const [size, setSize] = useState(
    () =>
      idea?.desiredTeamSize ??
      Math.max(
        initialOpportunity?.minSize ?? 2,
        Math.min(3, initialOpportunity?.maxSize ?? 8),
      ),
  );
  const [deadline, setDeadline] = useState(initialOpportunity?.deadline ?? '');
  const [positions, setPositions] = useState<IdeaPositionDraft[]>(() =>
    Array.from({ length: 8 }, (_, index) => ({
      name: index === 0 ? (student.preferredRoles[0] ?? '') : '',
      skills: index === 0 ? student.skills.slice(0, 1) : [],
    })),
  );
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const event = state.opportunities.find((item) => item.id === eventId);
  const minSize = idea?.desiredTeamSize ?? event?.minSize ?? 2;
  const maxSize = idea?.desiredTeamSize ?? event?.maxSize ?? 8;
  const selectedCount = positions
    .slice(1, size)
    .filter((position) => position.studentId).length;

  function changeEvent(id: string) {
    setEventId(id);
    const next = state.opportunities.find((item) => item.id === id);
    setSize((previous) =>
      Math.max(next?.minSize ?? 2, Math.min(previous, next?.maxSize ?? 8)),
    );
    setDeadline(next?.deadline ?? '');
  }

  function editPosition(index: number, update: Partial<IdeaPositionDraft>) {
    setPositions((previous) =>
      previous.map((position, i) =>
        i === index ? { ...position, ...update } : position,
      ),
    );
  }

  function assignStudent(index: number, studentId: string) {
    const position = positions[index];
    const person = state.students.find((item) => item.id === studentId);
    const relevant =
      person?.skills.filter((skill) => idea?.skills.includes(skill)) ?? [];
    editPosition(index, {
      studentId: studentId || undefined,
      name: position.name || person?.preferredRoles[0] || '',
      skills: position.skills.length
        ? position.skills
        : relevant.length
          ? relevant
          : (person?.skills.slice(0, 2) ?? []),
    });
  }

  async function submit(submission: FormEvent<HTMLFormElement>) {
    submission.preventDefault();
    if (saving) return;
    setAttempted(true);
    setError('');
    if (
      !name.trim() ||
      !description.trim() ||
      !eventId ||
      (eventId === 'custom' && !eventTitle.trim()) ||
      positions
        .slice(0, size)
        .some((position) => !position.name.trim() || !position.skills.length)
    )
      return;
    setSaving(true);
    try {
      const team = idea
        ? await formIdeaTeam(idea.id, {
            name,
            description,
            preferredDepartment: department,
            deadline: deadline || undefined,
            roles: positions.slice(0, size),
          })
        : await createTeam({
            name,
            description,
            opportunityId: event?.id,
            eventTitle,
            organiser,
            eventType,
            mode,
            preferredDepartment: department,
            maximumSize: size,
            deadline: deadline || undefined,
            roles: positions.slice(0, size),
          });
      notify({
        title: 'Team published',
        description: `${team.name} is now on the Open Slot board.`,
      });
      onCreated(team);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not publish team. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={idea ? 'Form a team from your idea' : 'Create a team'}
      description={
        idea
          ? 'Assign interested students to positions and recruit for any remaining roles.'
          : "Tell students what you're building and which positions you need to fill."
      }
      onClose={saving ? () => {} : onClose}
      className="recruitment-modal create-team-modal"
    >
      <form className="recruitment-form" noValidate onSubmit={submit}>
        <div className="form-section">
          <h3>Team information</h3>
          <Input
            label="Team name"
            required
            maxLength={70}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Circuit Makers"
            error={attempted && !name.trim() ? 'Enter a team name.' : undefined}
          />
          <Textarea
            label="What are you building?"
            required
            maxLength={500}
            rows={3}
            placeholder="Describe your idea and the teammates you're looking for."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={
              attempted && !description.trim()
                ? 'Enter a description.'
                : undefined
            }
          />
          <Select
            label="Event or project"
            required
            value={eventId}
            disabled={Boolean(initialOpportunityId || initialIdeaId)}
            onChange={(e) => changeEvent(e.target.value)}
            error={
              attempted && !eventId ? 'Choose an event or project.' : undefined
            }
          >
            <option value="">Select an event or project</option>
            {idea && <option value="idea">{idea.title} (idea)</option>}
            {state.opportunities.map((item) => (
              <option
                key={item.id}
                value={item.id}
                disabled={
                  isOpportunityClosed(item) ||
                  Boolean(opportunityEligibilityReason(item, student))
                }
              >
                {item.title}
                {item.isSample ? ' (demo)' : ''}
                {isOpportunityClosed(item) ? ' — Closed' : ''}
                {opportunityEligibilityReason(item, student)
                  ? ' — Not eligible'
                  : ''}
              </option>
            ))}
            <option value="custom">Custom event or project</option>
          </Select>
          {idea && (
            <div className="event-summary">
              <strong>{idea.title}</strong>
              <p>
                {idea.kind} idea · {idea.mode} · {idea.desiredTeamSize} students
              </p>
              <div className="chip-row idea-form-skills">
                {idea.skills.map((skill) => (
                  <SkillChip key={skill} category={skillCategory(skill)}>
                    {skill}
                  </SkillChip>
                ))}
              </div>
            </div>
          )}
          {event && (
            <div className="event-summary">
              <strong>{event.title}</strong>
              <p>
                {event.organiser} · {event.eventType} · {event.mode} ·{' '}
                {event.minSize}–{event.maxSize} students
              </p>
            </div>
          )}
          {eventId === 'custom' && (
            <div className="form-grid">
              <Input
                label="Event or project name"
                required
                maxLength={100}
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                error={
                  attempted && !eventTitle.trim()
                    ? 'Enter the event or project name.'
                    : undefined
                }
              />
              <Input
                label="Organiser (optional)"
                maxLength={100}
                value={organiser}
                onChange={(e) => setOrganiser(e.target.value)}
              />
              <Select
                label="Event type"
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
              >
                {eventTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </Select>
              <Select
                label="Participation mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as ParticipationMode)}
              >
                {participationModes.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </Select>
            </div>
          )}
          <div className="form-grid">
            <Select
              label="Maximum team size"
              value={size}
              disabled={Boolean(idea)}
              onChange={(e) => setSize(Number(e.target.value))}
            >
              {Array.from(
                { length: maxSize - minSize + 1 },
                (_, i) => i + minSize,
              ).map((quantity) => (
                <option key={quantity} value={quantity}>
                  {quantity} students
                </option>
              ))}
            </Select>
            <Select
              label="Preferred department"
              value={department}
              onChange={(e) =>
                setDepartment(e.target.value as DepartmentPreference)
              }
            >
              <option>Any department</option>
              {departments.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </Select>
            <Input
              label="Recruitment deadline (optional)"
              type="date"
              value={deadline}
              min={localDate()}
              max={event?.deadline}
              onChange={(e) => setDeadline(e.target.value)}
              hint={
                event?.deadline
                  ? `Choose a date on or before the ${event.isSample ? 'sample ' : ''}event deadline.`
                  : undefined
              }
            />
          </div>
        </div>
        <div className="form-section">
          <div className="form-section-title">
            <h3>Team positions</h3>
            <span>
              {size} positions · {size - 1 - selectedCount} open
            </span>
          </div>
          <p className="field-hint">
            Your first position is filled by you. Choose a role and at least one
            skill for every position.
          </p>
          {idea && (
            <div className="idea-formation-summary">
              <strong>
                {selectedCount} collaborator{selectedCount === 1 ? '' : 's'}{' '}
                selected · {size - 1 - selectedCount} open position
                {size - 1 - selectedCount === 1 ? '' : 's'}
              </strong>
              <p>
                Selected students will join your team. Unassigned positions will
                be published on Open Slot. Other interested students can apply
                for remaining roles.
              </p>
            </div>
          )}
          {positions.slice(0, size).map((position, index) => (
            <div className="position-editor" key={index}>
              <div className="position-editor-heading">
                <strong>Position {index + 1}</strong>
                <span
                  className={
                    index === 0 || position.studentId
                      ? 'position-owner'
                      : 'position-open'
                  }
                >
                  {index === 0 ? (
                    <>
                      <Check size={13} /> Your role
                    </>
                  ) : position.studentId ? (
                    <>
                      <Check size={13} /> Selected collaborator
                    </>
                  ) : (
                    'Open position'
                  )}
                </span>
              </div>
              {idea && index > 0 && (
                <Select
                  label={`Assign interested student to role ${index + 1}`}
                  value={position.studentId ?? ''}
                  onChange={(event) => assignStudent(index, event.target.value)}
                >
                  <option value="">Leave open for recruitment</option>
                  {interested.map((interest) => {
                    const person = studentById(state, interest.userId);
                    const alreadyAssigned = positions
                      .slice(0, size)
                      .some(
                        (slot, slotIndex) =>
                          slotIndex !== index && slot.studentId === person.id,
                      );
                    return (
                      <option
                        key={person.id}
                        value={person.id}
                        disabled={alreadyAssigned}
                      >
                        {person.name} · {person.department} ·{' '}
                        {person.preferredRoles[0]}
                      </option>
                    );
                  })}
                </Select>
              )}
              <div className="form-grid">
                <PositionRoleField
                  index={index}
                  name={position.name}
                  onChange={(name) => editPosition(index, { name })}
                  error={
                    attempted && !position.name.trim()
                      ? 'Enter a role name.'
                      : undefined
                  }
                />
                <Select
                  label={`Add skill to role ${index + 1}`}
                  value=""
                  onChange={(e) => {
                    if (e.target.value)
                      editPosition(index, {
                        skills: [...position.skills, e.target.value],
                      });
                  }}
                  error={
                    attempted && !position.skills.length
                      ? 'Choose at least one skill.'
                      : undefined
                  }
                >
                  <option value="">Choose a skill</option>
                  {skills
                    .filter((skill) => !position.skills.includes(skill.name))
                    .map((skill) => (
                      <option key={skill.name}>{skill.name}</option>
                    ))}
                </Select>
              </div>
              <div className="position-skills">
                {position.skills.map((skill) => (
                  <span key={skill} className="editable-skill">
                    <SkillChip category={skillCategory(skill)}>
                      {skill}
                    </SkillChip>
                    <button
                      type="button"
                      className="remove-skill"
                      aria-label={`Remove ${skill} from role ${index + 1}`}
                      onClick={() =>
                        editPosition(index, {
                          skills: position.skills.filter(
                            (item) => item !== skill,
                          ),
                        })
                      }
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        {error && (
          <p className="recruitment-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving} icon={<Plus size={17} />}>
            Publish team
          </Button>
        </div>
      </form>
    </Modal>
  );
}
