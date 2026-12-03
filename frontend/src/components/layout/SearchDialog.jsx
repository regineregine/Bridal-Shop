import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Dialog from '../ui/Dialog';
import Icon from '../ui/Icon';
import ProductImage from '../ui/ProductImage';
import api from '../../lib/api';
import { CATEGORY_SINGULAR, displayName, formatPrice } from '../../lib/format';

const SUGGESTIONS = ['Lace', 'Ball gown', 'Pearl', 'Cathedral veil', 'Satin', 'Feather robe'];

export default function SearchDialog({ open, onClose }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState({ term: '', items: [], status: 'idle' });
  const term = q.trim();
  const state = term.length < 2 ? 'idle' : found.term === term ? found.status : 'loading';
  const results = state === 'done' ? found.items : [];
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    if (term.length < 2) return undefined;
    const t = setTimeout(() => {
      api
        .get('/products', { params: { q: term } })
        .then((r) => setFound({ term, items: r.data, status: 'done' }))
        .catch(() => setFound({ term, items: [], status: 'error' }));
    }, 250);
    return () => clearTimeout(t);
  }, [term, open]);

  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    onClose();
    navigate(`/collections?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <Dialog open={open} onClose={onClose} title="Search the atelier" className="md:max-w-2xl">
      <form onSubmit={submit} className="px-6 pt-5" role="search">
        <label htmlFor="site-search" className="sr-only">Search gowns, veils, robes and accessories</label>
        <div className="flex items-center gap-3 border-b border-espresso pb-2">
          <Icon name="search" size={22} />
          <input
            id="site-search"
            data-autofocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, fabric or detail"
            className="w-full bg-transparent py-2 font-display text-2xl placeholder:text-mute/70 focus:outline-none"
            autoComplete="off"
          />
        </div>
      </form>
      <div className="px-6 pb-6 pt-4" aria-live="polite">
        {state === 'idle' && (
          <div>
            <p className="text-xs text-mute">Try</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="chip" onClick={() => setQ(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
        {state === 'loading' && <p className="text-sm text-mute">Searching…</p>}
        {state === 'error' && <p className="text-sm text-danger">Search isn&apos;t available right now. Try again shortly.</p>}
        {state === 'done' && results.length === 0 && (
          <p className="text-sm text-mute">Nothing matches &ldquo;{q}&rdquo;. Try a fabric such as lace or satin, or browse the collections.</p>
        )}
        {state === 'done' && results.length > 0 && (
          <>
            <ul className="divide-y divide-line">
              {results.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link to={`/product/${p.id}`} onClick={onClose} className="flex items-center gap-4 py-3 hover:bg-white/70">
                    <ProductImage product={p} sizes="64px" className="h-20 w-16 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-2xs text-mute">{CATEGORY_SINGULAR[p.category]}</span>
                      <span className="block truncate font-display text-xl">{displayName(p.name)}</span>
                    </span>
                    <span className="text-sm">{formatPrice(p.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <button type="button" onClick={submit} className="btn btn-outline btn-sm mt-4 w-full">
              See all {results.length} results
            </button>
          </>
        )}
      </div>
    </Dialog>
  );
}
