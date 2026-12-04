import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useApi from '../lib/useApi';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard';
import Dialog from '../components/ui/Dialog';
import Icon from '../components/ui/Icon';
import { EmptyState } from '../components/ui/Feedback';
import { CATEGORY_LABELS, STYLE_LABELS, formatPrice } from '../lib/format';

const PRICE_BANDS = [
  { key: '0-10000', label: 'Under ₱10,000', min: '', max: '10000' },
  { key: '10000-50000', label: '₱10,000 to ₱50,000', min: '10000', max: '50000' },
  { key: '50000-80000', label: '₱50,000 to ₱80,000', min: '50000', max: '80000' },
  { key: '80000-', label: 'Over ₱80,000', min: '80000', max: '' },
];

const SORTS = [
  ['featured', 'Atelier order'],
  ['price_asc', 'Price, low to high'],
  ['price_desc', 'Price, high to low'],
  ['name', 'Name, A to Z'],
];

const MULTI = ['silhouette', 'neckline', 'fabric', 'style'];
const LABELS = { silhouette: 'Silhouette', neckline: 'Neckline', fabric: 'Fabric', style: 'Bridal style' };

function FilterGroup({ title, children }) {
  return (
    <fieldset className="border-b hairline py-5">
      <legend className="float-left mb-3 w-full text-sm font-medium">{title}</legend>
      <div className="clear-both flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Filters({ params, facets, set, toggleMulti }) {
  const category = params.get('category') || '';
  const values = (k) => (params.get(k) || '').split(',').filter(Boolean);
  const band = PRICE_BANDS.find((b) => b.min === (params.get('min_price') || '') && b.max === (params.get('max_price') || ''));

  return (
    <div>
      <FilterGroup title="Category">
        <button type="button" className="chip" aria-pressed={!category} onClick={() => set({ category: null })}>All</button>
        {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
          <button key={k} type="button" className="chip" aria-pressed={category === k} onClick={() => set({ category: category === k ? null : k })}>
            {label}
          </button>
        ))}
      </FilterGroup>

      {MULTI.map((key) => {
        const options = facets?.[`${key}s`] || [];
        if (!options.length) return null;
        return (
          <FilterGroup key={key} title={LABELS[key]}>
            {options.map((o) => (
              <button key={o} type="button" className="chip" aria-pressed={values(key).includes(o)} onClick={() => toggleMulti(key, o)}>
                {key === 'style' ? STYLE_LABELS[o]?.replace('The ', '') ?? o : o}
              </button>
            ))}
          </FilterGroup>
        );
      })}

      {facets?.sizes?.length > 1 && (
        <FilterGroup title="Size">
          {facets.sizes.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={params.get('size') === s} onClick={() => set({ size: params.get('size') === s ? null : s })}>
              {s}
            </button>
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Price">
        {PRICE_BANDS.map((b) => (
          <button key={b.key} type="button" className="chip" aria-pressed={band?.key === b.key} onClick={() => (band?.key === b.key ? set({ min_price: null, max_price: null }) : set({ min_price: b.min || null, max_price: b.max || null }))}>
            {b.label}
          </button>
        ))}
      </FilterGroup>

      <div className="py-5">
        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-espresso" checked={params.get('in_stock') === '1'} onChange={(e) => set({ in_stock: e.target.checked ? '1' : null })} />
          Available now only
        </label>
      </div>
    </div>
  );
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [drawer, setDrawer] = useState(false);
  const [qDraft, setQDraft] = useState(params.get('q') || '');
  const category = params.get('category') || '';

  const query = useMemo(() => Object.fromEntries([...params.entries()].filter(([, v]) => v)), [params]);
  const { data: products, loading, error, reload } = useApi('/products', query);
  const { data: facets } = useApi('/products/facets', category ? { category } : undefined);

  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v == null || v === '' ? next.delete(k) : next.set(k, v)));
    // Attribute filters only make sense for gowns; drop them when leaving the gown category.
    if ('category' in patch && patch.category && patch.category !== 'dresses') ['silhouette', 'neckline', 'fabric', 'size'].forEach((k) => next.delete(k));
    setParams(next, { replace: true });
  };
  const toggleMulti = (key, value) => {
    const cur = (params.get(key) || '').split(',').filter(Boolean);
    const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
    set({ [key]: next.join(',') || null });
  };

  const active = [];
  if (params.get('q')) active.push({ label: `“${params.get('q')}”`, clear: () => { setQDraft(''); set({ q: null }); } });
  if (category) active.push({ label: CATEGORY_LABELS[category], clear: () => set({ category: null }) });
  MULTI.forEach((k) => (params.get(k) || '').split(',').filter(Boolean).forEach((v) => active.push({ label: k === 'style' ? STYLE_LABELS[v] ?? v : v, clear: () => toggleMulti(k, v) })));
  if (params.get('size')) active.push({ label: `Size ${params.get('size')}`, clear: () => set({ size: null }) });
  if (params.get('min_price') || params.get('max_price')) {
    const min = params.get('min_price');
    const max = params.get('max_price');
    active.push({ label: min && max ? `${formatPrice(min)} to ${formatPrice(max)}` : min ? `Over ${formatPrice(min)}` : `Under ${formatPrice(max)}`, clear: () => set({ min_price: null, max_price: null }) });
  }
  if (params.get('in_stock')) active.push({ label: 'Available now', clear: () => set({ in_stock: null }) });

  const clearAll = () => {
    setQDraft('');
    setParams({}, { replace: true });
  };

  const title = category ? CATEGORY_LABELS[category] : params.get('q') ? 'Search results' : 'The collections';
  const list = products || [];

  return (
    <div className="container-atelier pb-10">
      <header className="flex flex-col gap-6 border-b hairline pb-8 pt-10 md:flex-row md:items-end md:justify-between md:pt-14">
        <div>
          <h1 className="text-5xl md:text-7xl">{title}</h1>
          <p className="mt-3 text-mute" aria-live="polite">
            {loading ? 'Finding pieces…' : `${list.length} ${list.length === 1 ? 'piece' : 'pieces'}`}
          </p>
        </div>
        <form
          role="search"
          className="flex w-full items-center gap-2 border-b border-espresso md:w-80"
          onSubmit={(e) => {
            e.preventDefault();
            set({ q: qDraft.trim() || null });
          }}
        >
          <label htmlFor="shop-search" className="sr-only">Search the collections</label>
          <input id="shop-search" value={qDraft} onChange={(e) => setQDraft(e.target.value)} placeholder="Search lace, pearl, satin…" className="w-full bg-transparent py-2.5 focus:outline-none" />
          <button type="submit" className="flex h-11 w-11 items-center justify-center" aria-label="Search">
            <Icon name="search" />
          </button>
        </form>
      </header>

      <div className="flex items-center justify-between gap-4 py-4">
        <button type="button" onClick={() => setDrawer(true)} className="btn btn-outline btn-sm lg:hidden">
          <Icon name="filter" size={16} /> Filters{active.length ? ` (${active.length})` : ''}
        </button>
        <div className="hidden flex-wrap items-center gap-2 lg:flex" aria-label="Active filters">
          {active.map((a) => (
            <button key={a.label} type="button" onClick={a.clear} className="inline-flex min-h-9 items-center gap-1.5 border border-espresso px-3 text-xs" aria-label={`Remove filter ${a.label}`}>
              {a.label} <Icon name="close" size={12} />
            </button>
          ))}
          {active.length > 0 && (
            <button type="button" onClick={clearAll} className="link-underline ml-2 text-xs">Clear all</button>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="hidden text-mute sm:inline">Sort</span>
          <select value={params.get('sort') || 'featured'} onChange={(e) => set({ sort: e.target.value === 'featured' ? null : e.target.value })} className="min-h-10 border-b border-espresso bg-transparent pr-2 focus:outline-none">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      <div className="grid gap-10 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto pr-2 scrollbar-none">
            <Filters params={params} facets={facets} set={set} toggleMulti={toggleMulti} />
          </div>
        </aside>

        <section aria-label="Products">
          {error && (
            <EmptyState title="The collection didn't load" action="Try again" onAction={reload}>
              We couldn&apos;t reach the atelier. Check your connection and try again.
            </EmptyState>
          )}
          {!error && !loading && list.length === 0 && (
            <EmptyState title="Nothing matches these filters" action="Clear all filters" onAction={clearAll}>
              Try removing a filter or two. Our filters use the details written for each piece, so not every gown has every detail listed.
            </EmptyState>
          )}
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 xl:grid-cols-3">
            {loading && Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            {!loading &&
              list.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  eager={i < 3}
                  sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 35vw, 50vw"
                  caption={p.category === 'dresses' ? [p.silhouette, p.fabric].filter(Boolean).join(', ') : undefined}
                />
              ))}
          </div>
        </section>
      </div>

      <Dialog open={drawer} onClose={() => setDrawer(false)} title="Filters" variant="right">
        <div className="px-6 pb-28">
          <Filters params={params} facets={facets} set={set} toggleMulti={toggleMulti} />
        </div>
        <div className="fixed bottom-0 right-0 flex w-full max-w-md gap-3 border-t hairline bg-ivory p-4">
          <button type="button" className="btn btn-outline flex-1" onClick={clearAll}>Clear all</button>
          <button type="button" className="btn btn-primary flex-1" onClick={() => setDrawer(false)}>
            Show {list.length} {list.length === 1 ? 'piece' : 'pieces'}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
