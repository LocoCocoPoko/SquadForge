import { useId } from 'react';
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  ReactNode,
} from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
}

function Field({
  label,
  id,
  hint,
  error,
  required,
  children,
}: FieldProps & { id: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span className="required-marker"> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-description`} className="field-error" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-description`} className="field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function Input({
  label,
  error,
  hint,
  id: suppliedId,
  className = '',
  ...props
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  return (
    <Field {...{ label, error, hint, id, required: props.required }}>
      <input
        {...props}
        id={id}
        className={`control ${className}`}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-description` : undefined}
      />
    </Field>
  );
}

export function Textarea({
  label,
  error,
  hint,
  id: suppliedId,
  className = '',
  ...props
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  return (
    <Field {...{ label, error, hint, id, required: props.required }}>
      <textarea
        {...props}
        id={id}
        className={`control textarea ${className}`}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-description` : undefined}
      />
    </Field>
  );
}

export function Select({
  label,
  error,
  hint,
  id: suppliedId,
  children,
  className = '',
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  return (
    <Field {...{ label, error, hint, id, required: props.required }}>
      <div className="select-wrap">
        <select
          {...props}
          id={id}
          className={`control select ${className}`}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-description` : undefined}
        >
          {children}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
    </Field>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Search...',
  label = 'Search',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}) {
  return (
    <div className="search-field">
      <Search size={18} aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button
          type="button"
          className="icon-button"
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
