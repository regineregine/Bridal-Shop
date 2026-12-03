import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal surface. variant "center" is a dialog; "right"/"left" are drawers.
 * Traps focus, closes on Escape and backdrop click, restores focus on close, locks page scroll.
 */
export default function Dialog({ open, onClose, title, children, variant = 'center', className = '', hideTitle = false }) {
  const panel = useRef(null);
  const lastFocus = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    lastFocus.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => {
      const first = panel.current?.querySelector('[data-autofocus]') || panel.current?.querySelector(FOCUSABLE);
      (first || panel.current)?.focus();
    }, 20);

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll(FOCUSABLE)];
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      lastFocus.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const position = {
    center: 'items-center justify-center p-4',
    right: 'justify-end',
    left: 'justify-start',
  }[variant];
  const panelClass = {
    center: 'w-full max-w-lg max-h-[90vh] overflow-y-auto animate-rise',
    right: 'h-full w-full max-w-md overflow-y-auto drawer-right',
    left: 'h-full w-full max-w-sm overflow-y-auto drawer-left',
  }[variant];

  return createPortal(
    <div className={`fixed inset-0 z-[80] flex ${position}`}>
      <div className="absolute inset-0 bg-espresso/45 animate-fade" onClick={onClose} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        tabIndex={-1}
        className={`relative bg-ivory text-espresso shadow-[0_20px_60px_-20px_rgb(41_38_34/0.45)] focus:outline-none ${panelClass} ${className}`}
      >
        <div className={`flex items-center justify-between gap-4 border-b hairline px-6 py-4 ${hideTitle ? 'sr-only' : ''}`}>
          <h2 id="dialog-title" className="text-2xl">{title}</h2>
          <button type="button" onClick={onClose} className="-mr-2 flex h-11 w-11 items-center justify-center hover:bg-champagne-soft" aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
