import { Link } from 'react-router-dom';

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function Spinner({ className = '', label = 'Loading' }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 ${className}`}>
      <span className="h-4 w-4 animate-spin rounded-full border border-current border-r-transparent" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Empty or error state: says what happened and offers the next step. */
export function EmptyState({ title, children, action, to, onAction, className = '' }) {
  return (
    <div className={`border hairline bg-white/60 px-6 py-14 text-center md:py-20 ${className}`}>
      <h3 className="text-3xl">{title}</h3>
      {children && <div className="mx-auto mt-3 max-w-md text-mute">{children}</div>}
      {action && to && (
        <Link to={to} className="btn btn-outline mt-7">{action}</Link>
      )}
      {action && onAction && (
        <button type="button" onClick={onAction} className="btn btn-outline mt-7">{action}</button>
      )}
    </div>
  );
}

const TONES = {
  gold: 'bg-champagne-soft text-gold-ink border-gold/60',
  olive: 'bg-olive-soft text-olive-ink border-olive/50',
  dark: 'bg-espresso text-ivory border-espresso',
  muted: 'bg-transparent text-mute border-line',
  danger: 'bg-danger-soft text-danger border-danger/40',
};

export function StatusBadge({ tone = 'gold', children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-2xs font-medium ${TONES[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}

/**
 * The tape measure: Promise's signature progress device. A hairline with a tick per step,
 * numbered because the steps are a real sequence.
 */
export function TapeMeasure({ steps, current, onStep, className = '' }) {
  // Long sequences only have room for names on wide screens.
  const roomy = steps.length > 6 ? 'lg' : 'sm';
  const pct = steps.length > 1 ? (Math.min(current, steps.length - 1) / (steps.length - 1)) * 100 : 100;
  return (
    <nav aria-label="Progress" className={className}>
      <div className="relative h-8">
        <div className="absolute left-0 right-0 top-3 border-t border-line" />
        <div className="absolute left-0 top-3 border-t-2 border-espresso transition-[width] duration-500" style={{ width: `${pct}%` }} />
        <div className="absolute inset-x-0 top-3 flex justify-between" aria-hidden="true">
          {Array.from({ length: (steps.length - 1) * 4 + 1 }).map((_, i) => (
            <span key={i} className={`block w-px ${i % 4 === 0 ? 'h-3 bg-espresso' : 'h-1.5 bg-gold'}`} />
          ))}
        </div>
      </div>
      {/* Each label sits under its major tick. */}
      <ol className={`relative mt-1 h-6 ${roomy === 'lg' ? 'lg:h-11' : 'sm:h-11'}`}>
        {steps.map((label, i) => {
          const state = i < current ? 'done' : i === current ? 'current' : 'todo';
          const content = (
            <>
              <span className="font-display text-lg leading-none">{i + 1}</span>
              <span className={`hidden text-2xs ${roomy === 'lg' ? 'lg:block' : 'sm:block'}`}>{label}</span>
            </>
          );
          return (
            <li
              key={label}
              className={`absolute top-0 whitespace-nowrap ${i === 0 ? 'text-left' : i === steps.length - 1 ? '-translate-x-full text-right' : '-translate-x-1/2 text-center'}`}
              style={{ left: `${steps.length > 1 ? (i / (steps.length - 1)) * 100 : 0}%` }}
            >
              {onStep && i < current ? (
                <button type="button" onClick={() => onStep(i)} className="inline-flex flex-col gap-1 text-mute hover:text-espresso" aria-label={`Back to step ${i + 1}: ${label}`}>
                  {content}
                </button>
              ) : (
                <span className={`inline-flex flex-col gap-1 ${state === 'current' ? 'text-espresso' : 'text-mute'}`} aria-current={state === 'current' ? 'step' : undefined}>
                  {content}
                  <span className="sr-only">{state === 'done' ? '(done)' : state === 'current' ? '(current step)' : ''}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Small page heading block shared by inner pages. */
export function PageIntro({ title, children, aside, className = '' }) {
  return (
    <header className={`container-atelier pb-10 pt-10 md:pb-14 md:pt-16 ${className}`}>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-5xl md:text-6xl">{title}</h1>
          {children && <div className="mt-4 max-w-xl text-lg text-mute">{children}</div>}
        </div>
        {aside}
      </div>
    </header>
  );
}
