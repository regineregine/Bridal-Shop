import { Link, useLocation } from 'react-router-dom';
import { useCompare, COMPARE_LIMIT } from '../../context/CompareContext';
import ProductImage from '../ui/ProductImage';
import Icon from '../ui/Icon';
import { displayName } from '../../lib/format';

export default function CompareTray() {
  const { items, remove, clear } = useCompare();
  const { pathname } = useLocation();
  if (!items.length || pathname === '/compare' || pathname.startsWith('/admin') || pathname === '/checkout') return null;

  return (
    <aside aria-label="Gowns to compare" className="fixed inset-x-0 bottom-0 z-30 border-t hairline bg-ivory/97 backdrop-blur animate-rise">
      <div className="container-atelier flex items-center gap-4 py-3">
        <ul className="flex flex-1 items-center gap-3 overflow-x-auto scrollbar-none">
          {items.map((p) => (
            <li key={p.id} className="flex shrink-0 items-center gap-2 border hairline bg-white py-1 pl-1 pr-2">
              <ProductImage product={p} sizes="40px" className="h-12 w-9" />
              <span className="max-w-[9rem] truncate text-xs">{displayName(p.name)}</span>
              <button type="button" onClick={() => remove(p.id)} className="flex h-8 w-8 items-center justify-center text-mute hover:text-espresso" aria-label={`Remove ${displayName(p.name)} from comparison`}>
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
          {Array.from({ length: COMPARE_LIMIT - items.length }).map((_, i) => (
            <li key={`empty-${i}`} className="hidden h-14 w-36 shrink-0 border border-dashed border-line sm:block" aria-hidden="true" />
          ))}
        </ul>
        <button type="button" onClick={clear} className="hidden text-xs text-mute hover:text-espresso sm:block">Clear</button>
        <Link to="/compare" className="btn btn-primary btn-sm shrink-0">
          Compare {items.length}
        </Link>
      </div>
    </aside>
  );
}
