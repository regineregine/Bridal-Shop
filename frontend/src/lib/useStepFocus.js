import { useEffect, useRef } from 'react';

/** When a multi-step flow changes step, move focus to the step heading and bring it into view. */
export default function useStepFocus(step, headingId) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = document.getElementById(headingId);
    if (!el) return;
    el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    if (el.getBoundingClientRect().top < 80) el.scrollIntoView({ block: 'start' });
  }, [step, headingId]);
}
