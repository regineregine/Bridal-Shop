import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import useApi from '../lib/useApi';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import ProductImage from '../components/ui/ProductImage';
import Icon from '../components/ui/Icon';
import { EmptyState } from '../components/ui/Feedback';
import { CATEGORY_SINGULAR, displayName, formatPrice } from '../lib/format';

function Line({ item, onQty, onRemove, onLater, issue }) {
  const name = displayName(item.name);
  return (
    <li className="grid grid-cols-[6.5rem_1fr] gap-5 py-6 sm:grid-cols-[8rem_1fr]">
      <Link to={`/product/${item.id}`}><ProductImage product={item} sizes="128px" className="aspect-[3/4]" /></Link>
      <div className="flex flex-col">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-2xs text-mute">{CATEGORY_SINGULAR[item.category]}</p>
            <Link to={`/product/${item.id}`} className="font-display text-2xl leading-tight hover:underline">{name}</Link>
            <p className="mt-1 text-sm text-mute">{item.size === 'One Size' ? 'One size' : `Size ${item.size}`}</p>
          </div>
          <p className="shrink-0">{formatPrice(item.price * item.quantity)}</p>
        </div>
        {issue && <p className="mt-2 text-sm text-danger" role="alert">{issue}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-4">
          <div className="flex items-center border hairline" role="group" aria-label={`Quantity of ${name}`}>
            <button type="button" className="flex h-10 w-10 items-center justify-center disabled:opacity-30" onClick={() => onQty(item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity"><Icon name="minus" size={15} /></button>
            <span className="w-8 text-center text-sm" aria-live="polite">{item.quantity}</span>
            <button type="button" className="flex h-10 w-10 items-center justify-center disabled:opacity-30" onClick={() => onQty(item.quantity + 1)} disabled={item.quantity >= item.stock} aria-label="Increase quantity"><Icon name="plus" size={15} /></button>
          </div>
          <button type="button" onClick={onLater} className="link-underline text-xs">Save for later</button>
          <button type="button" onClick={onRemove} className="link-underline text-xs">Remove</button>
        </div>
      </div>
    </li>
  );
}

export default function Bag() {
  const { items, later, subtotal, updateQuantity, removeItem, saveForLater, moveToBag, removeLater, syncProducts } = useCart();
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [synced, setSynced] = useState(false);
  const { data: checkout } = useApi('/checkout/options');

  // Re-read prices and stock from the atelier.
  const idKey = [...items, ...later].map((i) => i.id).sort().join(',');
  useEffect(() => {
    if (!idKey) return;
    api.get('/products', { params: { ids: idKey } }).then((r) => syncProducts(r.data)).finally(() => setSynced(true));
  }, [idKey, syncProducts]);
  const checked = !idKey || synced;

  const issues = {};
  const totals = {};
  items.forEach((i) => (totals[i.id] = (totals[i.id] || 0) + i.quantity));
  items.forEach((i) => {
    if (i.stock <= 0) issues[`${i.id}-${i.size}`] = 'Sold out. Remove it or save it for later to continue.';
    else if (totals[i.id] > i.stock) issues[`${i.id}-${i.size}`] = `Only ${i.stock} available. Lower the quantity to continue.`;
  });
  const blocked = Object.keys(issues).length > 0;
  const shipping = checkout?.shipping_fee ?? 0;

  return (
    <div className="container-atelier pb-10">
      <header className="border-b hairline pb-8 pt-10 md:pt-14">
        <h1 className="text-5xl md:text-7xl">Shopping bag</h1>
      </header>

      {items.length === 0 ? (
        <EmptyState title="Your bag is empty" action="Discover the collection" to="/collections" className="mt-10">
          Pieces you add will wait here while you browse.
        </EmptyState>
      ) : (
        <div className="grid gap-12 pt-4 lg:grid-cols-12">
          <ul className="divide-y divide-line lg:col-span-8" aria-label="Items in your bag">
            {items.map((item) => (
              <Line
                key={`${item.id}-${item.size}`}
                item={item}
                issue={issues[`${item.id}-${item.size}`]}
                onQty={(q) => updateQuantity(item.id, item.size, q)}
                onRemove={() => removeItem(item.id, item.size)}
                onLater={() => saveForLater(item.id, item.size)}
              />
            ))}
          </ul>
          <aside className="lg:col-span-4" aria-label="Order summary">
            <div className="border hairline bg-white p-6 lg:sticky lg:top-28">
              <h2 className="text-3xl">Summary</h2>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
                <div className="flex justify-between"><dt>Delivery</dt><dd>{shipping ? formatPrice(shipping) : 'Arranged with the atelier'}</dd></div>
                <div className="flex justify-between border-t hairline pt-4 text-base font-medium"><dt>Estimated total</dt><dd className="font-display text-3xl font-normal">{formatPrice(subtotal + shipping)}</dd></div>
              </dl>
              <button
                type="button"
                className="btn btn-primary mt-6 w-full"
                disabled={blocked || !checked}
                onClick={() => (isLoggedIn ? navigate('/checkout') : navigate('/login', { state: { from: '/checkout' } }))}
              >
                {isLoggedIn ? 'Proceed to checkout' : 'Sign in to check out'}
              </button>
              {blocked && <p className="mt-3 text-xs text-danger">Resolve the items marked above to continue.</p>}
              <Link to="/collections" className="btn btn-ghost mt-2 w-full">Continue shopping</Link>
              <p className="mt-4 text-xs text-mute">Final prices and availability are confirmed when you place your order.</p>
            </div>
          </aside>
        </div>
      )}

      {later.length > 0 && (
        <section aria-labelledby="later-title" className="mt-16 border-t hairline pt-10">
          <h2 id="later-title" className="text-4xl">Saved for later</h2>
          <ul className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">
            {later.map((item) => (
              <li key={`${item.id}-${item.size}`}>
                <Link to={`/product/${item.id}`}><ProductImage product={item} sizes="25vw" className="aspect-[3/4]" /></Link>
                <p className="mt-2 font-display text-xl leading-tight">{displayName(item.name)}</p>
                <p className="text-xs text-mute">{formatPrice(item.price)}{item.stock <= 0 && ', sold out'}</p>
                <div className="mt-2 flex gap-4">
                  <button type="button" className="link-underline text-xs disabled:opacity-40" disabled={item.stock <= 0} onClick={() => moveToBag(item.id, item.size)}>Move to bag</button>
                  <button type="button" className="link-underline text-xs" onClick={() => removeLater(item.id, item.size)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
