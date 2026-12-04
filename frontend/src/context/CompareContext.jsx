import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

/** Up to three gowns picked for side-by-side comparison (kept for this browser session only). */
const CompareContext = createContext(null);
const KEY = 'promise_compare';
export const COMPARE_LIMIT = 3;

// eslint-disable-next-line react-refresh/only-export-components
export const useCompare = () => {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used within CompareProvider');
  return ctx;
};

export function CompareProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || '[]');
    } catch {
      return [];
    }
  });
  useEffect(() => sessionStorage.setItem(KEY, JSON.stringify(items)), [items]);

  const has = useCallback((id) => items.some((p) => p.id === id), [items]);

  const toggle = useCallback(
    (product) => {
      if (items.some((p) => p.id === product.id)) {
        setItems((prev) => prev.filter((p) => p.id !== product.id));
        return;
      }
      if (product.category !== 'dresses') {
        toast('Comparison is for wedding gowns.');
        return;
      }
      if (items.length >= COMPARE_LIMIT) {
        toast(`You can compare up to ${COMPARE_LIMIT} gowns. Remove one first.`);
        return;
      }
      setItems((prev) => [...prev, product]);
    },
    [items],
  );

  const remove = useCallback((id) => setItems((prev) => prev.filter((p) => p.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => ({ items, has, toggle, remove, clear }), [items, has, toggle, remove, clear]);
  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}
