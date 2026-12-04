import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { useCompare, COMPARE_LIMIT } from '../context/CompareContext';
import ProductImage from '../components/ui/ProductImage';
import FavoriteButton from '../components/product/FavoriteButton';
import Icon from '../components/ui/Icon';
import { EmptyState } from '../components/ui/Feedback';
import { STYLE_LABELS, displayName, formatPrice } from '../lib/format';

const ROWS = [
  ['Price', (p) => formatPrice(p.price)],
  ['Silhouette', (p) => p.silhouette],
  ['Neckline', (p) => p.neckline],
  ['Fabric', (p) => p.fabric],
  ['Coverage', (p) => p.coverage && p.coverage[0].toUpperCase() + p.coverage.slice(1)],
  ['Style', (p) => STYLE_LABELS[p.style]],
  ['Sizes', (p) => (p.sizes?.length > 1 ? `${p.sizes[0]} to ${p.sizes[p.sizes.length - 1]}` : 'One size')],
  ['Availability', (p) => (p.in_stock ? (p.stock <= 5 ? `Only ${p.stock} left` : 'Available') : 'Sold out')],
  ['Materials', (p) => p.material],
  ['Description', (p) => p.description],
];

export default function Compare() {
  const { items, remove } = useCompare();
  const [fresh, setFresh] = useState(null);
  const live = items.map((p) => fresh?.find((x) => x.id === p.id) ?? p);

  // Refresh with current data (prices and stock may have changed since the gowns were picked).
  useEffect(() => {
    if (!items.length) return;
    api
      .get('/products', { params: { ids: items.map((p) => p.id).join(',') } })
      .then((r) => setFresh(r.data))
      .catch(() => {});
  }, [items]);

  return (
    <div className="container-atelier pb-10">
      <header className="border-b hairline pb-8 pt-10 md:pt-14">
        <h1 className="text-5xl md:text-7xl">Compare gowns</h1>
        <p className="mt-3 max-w-xl text-mute">Up to {COMPARE_LIMIT} gowns side by side. Only details written for each gown are shown; a dash means the detail isn&apos;t listed.</p>
      </header>

      {!live.length ? (
        <EmptyState title="No gowns to compare yet" action="Browse wedding gowns" to="/collections?category=dresses" className="mt-10">
          Use the compare button on any gown to add it here.
        </EmptyState>
      ) : (
        <div className="-mx-5 mt-8 overflow-x-auto px-5 md:mx-0 md:px-0">
          <table className="w-full min-w-[40rem] table-fixed border-collapse text-left">
            <caption className="sr-only">Comparison of {live.length} gowns</caption>
            <colgroup>
              <col className="w-28 md:w-40" />
              {live.map((p) => <col key={p.id} />)}
            </colgroup>
            <thead>
              <tr>
                <td />
                {live.map((p) => (
                  <th key={p.id} scope="col" className="px-3 pb-6 align-top font-normal">
                    <div className="relative">
                      <Link to={`/product/${p.id}`}><ProductImage product={p} sizes="(min-width: 768px) 25vw, 40vw" className="aspect-[3/4]" /></Link>
                      <button type="button" onClick={() => remove(p.id)} className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center bg-ivory/90" aria-label={`Remove ${displayName(p.name)} from comparison`}>
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                    <Link to={`/product/${p.id}`} className="mt-4 block font-display text-2xl leading-tight hover:underline">{displayName(p.name)}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([label, get]) => (
                <tr key={label} className="border-t hairline">
                  <th scope="row" className="py-4 pr-3 align-top text-sm font-medium text-mute">{label}</th>
                  {live.map((p) => (
                    <td key={p.id} className={`px-3 py-4 align-top ${label === 'Description' || label === 'Materials' ? 'text-sm leading-relaxed text-espresso-soft' : ''}`}>
                      {get(p) || <span className="text-mute" aria-label="Not listed">–</span>}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t hairline">
                <th scope="row" className="py-4 pr-3 text-sm font-medium text-mute">Actions</th>
                {live.map((p) => (
                  <td key={p.id} className="px-3 py-4 align-top">
                    <div className="flex flex-col gap-2">
                      <Link to={`/product/${p.id}`} className="btn btn-primary btn-sm">View details</Link>
                      <FavoriteButton product={p} withLabel className="btn btn-outline btn-sm" />
                      <Link to={`/appointments?product=${p.id}`} className="btn btn-ghost btn-sm">Request a fitting</Link>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
