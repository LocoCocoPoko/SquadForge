import { useState } from 'react';
import { Check, ChevronDown, RotateCcw, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Display';
import { Modal, ConfirmationDialog } from '../ui/Modal';
import { useToast } from '../ui/Toast';
import { useDemo } from '../../data/demo/DemoProvider';
import { studentById } from '../../data/demo/recruitment';
import './demo-account.css';

export function DemoAccountControl() {
  const { state, switchStudent, resetDemo } = useDemo();
  const notify = useToast();
  const navigate = useNavigate();
  const student = studentById(state, state.activeStudentId);
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);

  async function switchAccount(id: string) {
    if (saving) return;
    setSaving(true);
    try {
      await switchStudent(id);
      setOpen(false);
      notify({
        title: 'Demo account switched',
        description: `You are now viewing as ${studentById(state, id).name}.`,
      });
    } catch (cause) {
      notify({
        title: 'Unable to switch account',
        description: cause instanceof Error ? cause.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (saving) return;
    setSaving(true);
    try {
      await resetDemo();
      setConfirm(false);
      navigate('/open-slots');
      notify({
        title: 'Demo workspace reset',
        description: 'The fictional sample records have been restored.',
      });
    } catch (cause) {
      setConfirm(false);
      notify({
        title: 'Unable to reset demo',
        description: cause instanceof Error ? cause.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="demo-account-trigger"
        aria-label="Switch demo account"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Avatar name={student.name} className="demo-account-avatar" />
        <span>
          <strong>{student.name}</strong>
          <small>Demo account</small>
        </span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      <Modal
        open={open}
        title="Switch demo account"
        description="Choose a fictional RSET student to experience recruitment from their perspective."
        onClose={() => {
          if (!saving) setOpen(false);
        }}
      >
        <div className="demo-account-list">
          {state.students.map((person) => (
            <button
              key={person.id}
              className={`demo-account-option ${person.id === student.id ? 'demo-account-option--active' : ''}`}
              type="button"
              disabled={saving}
              aria-pressed={person.id === student.id}
              onClick={() => switchAccount(person.id)}
            >
              <Avatar name={person.name} />
              <span>
                <strong>{person.name}</strong>
                <small>
                  {person.department} · Year {person.year}
                  {person.preferredRoles[0]
                    ? ` · ${person.preferredRoles[0]}`
                    : ''}
                </small>
              </span>
              {person.id === student.id && (
                <Check
                  size={19}
                  className="demo-active-check"
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </div>
        <Button
          className="w-full demo-create-profile"
          variant="secondary"
          icon={<UserPlus size={17} />}
          disabled={saving}
          onClick={() => {
            setOpen(false);
            navigate('/profile/new');
          }}
        >
          Create demo profile
        </Button>
        <div className="demo-account-reset">
          <p>Restore the original fictional workspace.</p>
          <Button
            variant="secondary"
            icon={<RotateCcw size={16} />}
            onClick={() => {
              setOpen(false);
              setConfirm(true);
            }}
            disabled={saving}
          >
            Reset demo data
          </Button>
        </div>
      </Modal>
      <ConfirmationDialog
        open={confirm}
        title="Reset demo data?"
        description="Demo-created profiles, projects, teams, ideas, applications and bookmarks will be replaced with the original fictional sample records."
        confirmLabel="Reset demo data"
        onClose={() => {
          if (!saving) setConfirm(false);
        }}
        onConfirm={reset}
      />
    </>
  );
}
