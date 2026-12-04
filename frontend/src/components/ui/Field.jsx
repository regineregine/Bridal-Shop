import { useId, useState } from 'react';
import Icon from './Icon';

function Wrap({ id, label, error, hint, optional, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
          {optional && <span className="ml-1 font-normal text-mute">(optional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error" role="alert">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">{hint}</p>
      ) : null}
    </div>
  );
}

const describedBy = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function Input({ label, error, hint, optional, className, id: idProp, ...props }) {
  const auto = useId();
  const id = idProp || auto;
  return (
    <Wrap id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <input id={id} className="field-input" aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy(id, error, hint)} {...props} />
    </Wrap>
  );
}

export function PasswordInput({ label = 'Password', error, hint, className, id: idProp, ...props }) {
  const auto = useId();
  const id = idProp || auto;
  const [show, setShow] = useState(false);
  return (
    <Wrap id={id} label={label} error={error} hint={hint} className={className}>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} className="field-input pr-12" aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy(id, error, hint)} {...props} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-mute hover:text-espresso"
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          <Icon name={show ? 'eyeOff' : 'eye'} size={19} />
        </button>
      </div>
    </Wrap>
  );
}

export function Select({ label, error, hint, optional, className, id: idProp, children, ...props }) {
  const auto = useId();
  const id = idProp || auto;
  return (
    <Wrap id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <div className="relative">
        <select id={id} className="field-input appearance-none pr-10" aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy(id, error, hint)} {...props}>
          {children}
        </select>
        <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-mute" />
      </div>
    </Wrap>
  );
}

export function Textarea({ label, error, hint, optional, className, id: idProp, rows = 4, ...props }) {
  const auto = useId();
  const id = idProp || auto;
  return (
    <Wrap id={id} label={label} error={error} hint={hint} optional={optional} className={className}>
      <textarea id={id} rows={rows} className="field-input resize-y" aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy(id, error, hint)} {...props} />
    </Wrap>
  );
}
