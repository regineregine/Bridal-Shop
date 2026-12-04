import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import ProductImage from '../ui/ProductImage';
import Icon from '../ui/Icon';
import { Skeleton } from '../ui/Feedback';
import AddToLookDialog from './AddToLookDialog';
import { CATEGORY_SINGULAR, displayName, formatPrice } from '../../lib/format';

/**
 * Complete the Look: veils, accessories and robes chosen for this gown by shared style
 * and shared details (pearl, lace, crystal...). Only in-stock pieces are offered.
 */
export default function CompleteTheLook({ gown, gownSize }) {
  const [groups, setGroups] = useState(null);
  const [selected, setSelected] = useState({});
  const [robeSizes, setRobeSizes] = useState({});
  const [lookOpen, setLookOpen] = useState(false);
  const { isLoggedIn } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/products/${gown.id}/complete-the-look`)
      .then((r) => !cancelled && setGroups(r.data))
      .catch(() => !cancelled && setGroups({}));
    return () => {
      cancelled = true;
    };
  }, [gown.id]);

  const pieces = useMemo(() => (groups ? Object.values(groups).flat() : []), [groups]);
  const chosen = pieces.filter((r) => selected[r.product.id]).map((r) => r.product);
  const includeGown = selected.gown !== false;
  const total = chosen.reduce((s, p) => s + Number(p.price), 0) + (includeGown ? Number(gown.price) : 0);

  if (groups && pieces.length === 0) return null;

  const toggle = (id) => setSelected((s) => ({ ...s, [id]: !s[id] }));

  const addSelected = () => {
    const missingRobe = chosen.find((p) => p.category === 'robes' && !robeSizes[p.id]);
    if (missingRobe) {
      toast.error(`Choose a size for ${displayName(missingRobe.name)}.`);
      return;
    }
    if (includeGown && gown.in_stock) {
      if (!gownSize && (gown.sizes || []).length > 1) {
        toast.error('Choose your gown size above first, or untick the gown.');
        return;
      }
      addItem(gown, gownSize || gown.sizes?.[0] || 'One Size');
    }
    chosen.forEach((p) => addItem(p, p.category === 'robes' ? robeSizes[p.id] : p.sizes?.[0] || 'One Size'));
    toast.success('Added your look to the bag');
  };

  const saveLook = () => {
    if (!isLoggedIn) {
      navigate('/login', { state: { from: `/product/${gown.id}` } });
      return;
    }
    setLookOpen(true);
  };

  return (
    <section aria-labelledby="ctl-title" className="border-t hairline bg-white/50 py-16 md:py-24">
      <div className="container-atelier">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="ctl-title" className="text-4xl md:text-5xl">Complete the look</h2>
            <p className="mt-4 max-w-sm text-mute">
              Pieces chosen to sit with {displayName(gown.name)}: the same style, or the same details named in both descriptions. Tick what you like to see the full look and its price.
            </p>
            <div className="mt-8 border hairline bg-ivory p-5">
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" checked={includeGown} onChange={() => setSelected((s) => ({ ...s, gown: !includeGown }))} className="h-5 w-5 accent-espresso" />
                Include the gown ({formatPrice(gown.price)})
              </label>
              <p className="mt-4 flex items-baseline justify-between border-t hairline pt-4">
                <span className="text-sm text-mute">{chosen.length + (includeGown ? 1 : 0)} pieces</span>
                <span className="font-display text-3xl">{formatPrice(total)}</span>
              </p>
              <div className="mt-5 grid gap-2">
                <button type="button" onClick={addSelected} className="btn btn-primary" disabled={!chosen.length && !includeGown}>
                  Add look to bag
                </button>
                <button type="button" onClick={saveLook} className="btn btn-outline">
                  Save look to Bridal Studio
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-10 lg:col-span-8">
            {!groups &&
              [0, 1].map((i) => (
                <div key={i} className="grid grid-cols-2 gap-5">
                  <Skeleton className="aspect-[4/5]" />
                  <Skeleton className="aspect-[4/5]" />
                </div>
              ))}
            {groups &&
              Object.entries(groups)
                .filter(([, rows]) => rows.length)
                .map(([category, rows]) => (
                  <div key={category}>
                    <h3 className="mb-4 font-sans text-sm font-medium text-mute">{CATEGORY_SINGULAR[category]}s</h3>
                    <ul className="grid grid-cols-2 gap-5">
                      {rows.map(({ product, reasons }) => {
                        const on = !!selected[product.id];
                        return (
                          <li key={product.id} className={`relative border transition-colors ${on ? 'border-espresso' : 'border-transparent'}`}>
                            <button type="button" onClick={() => toggle(product.id)} aria-pressed={on} className="block w-full text-left" aria-label={`${on ? 'Remove' : 'Add'} ${displayName(product.name)} ${on ? 'from' : 'to'} this look`}>
                              <ProductImage product={product} sizes="(min-width: 1024px) 30vw, 50vw" className="aspect-[4/5]" />
                              <span className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center border ${on ? 'border-espresso bg-espresso text-ivory' : 'border-line bg-ivory'}`}>
                                <Icon name={on ? 'check' : 'plus'} size={16} />
                              </span>
                            </button>
                            <div className="p-3">
                              <Link to={`/product/${product.id}`} className="font-display text-xl hover:underline">{displayName(product.name)}</Link>
                              <p className="mt-0.5 text-sm">{formatPrice(product.price)}</p>
                              {reasons[0] && <p className="mt-1 text-xs text-olive-ink">{reasons.join('. ')}</p>}
                              {on && product.category === 'robes' && (
                                <label className="mt-3 block text-xs">
                                  <span className="sr-only">Size for {displayName(product.name)}</span>
                                  <select className="field-input min-h-10 py-1.5 text-sm" value={robeSizes[product.id] || ''} onChange={(e) => setRobeSizes((s) => ({ ...s, [product.id]: e.target.value }))}>
                                    <option value="">Choose size</option>
                                    {(product.sizes || []).map((s) => <option key={s} value={s}>{s}</option>)}
                                  </select>
                                </label>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
          </div>
        </div>
      </div>
      <AddToLookDialog open={lookOpen} onClose={() => setLookOpen(false)} products={[...(includeGown ? [gown] : []), ...chosen]} />
    </section>
  );
}
