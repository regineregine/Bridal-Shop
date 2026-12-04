import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage, fieldErrors } from '../lib/api';
import useApi from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Input, Textarea } from '../components/ui/Field';
import { Spinner } from '../components/ui/Feedback';
import ProductImage from '../components/ui/ProductImage';
import { displayName, formatPrice } from '../lib/format';

const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const { data: options } = useApi('/checkout/options');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  // One key per checkout visit: a double click or a retry after a timeout returns the same order.
  const idempotencyKey = useRef(newKey());
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', street: '', barangay: '', city: '', province: '', zip: '', notes: '' });

  // Prefill once from the account (fields the bride already typed are kept).
  const [prefilledFor, setPrefilledFor] = useState(null);
  if (user && prefilledFor !== user.id) {
    setPrefilledFor(user.id);
    const [first, ...rest] = (user.name || '').trim().split(' ');
    setForm((f) => ({
      ...f,
      first_name: f.first_name || first || '',
      last_name: f.last_name || rest.join(' '),
      email: f.email || user.email || '',
      phone: f.phone || user.contact_number || '',
      street: f.street || user.address || '',
      barangay: f.barangay || user.barangay || '',
      city: f.city || user.city || '',
      province: f.province || user.province || '',
      zip: f.zip || user.zip || '',
    }));
  }

  if (!items.length && !submitting) return <Navigate to="/bag" replace />;

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [`shipping_address.${k}`]: undefined }));
  };
  const err = (k) => errors[`shipping_address.${k}`];
  const shipping = options?.shipping_fee ?? 0;
  const method = options?.payment_methods?.[0];

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrors({});
    const { notes, ...address } = form;
    try {
      const { data } = await api.post(
        '/orders',
        {
          items: items.map((i) => ({ product_id: i.id, quantity: i.quantity, size: i.size })),
          shipping_address: address,
          payment_method: method?.key || 'pay_on_confirmation',
          notes: notes || null,
        },
        { headers: { 'Idempotency-Key': idempotencyKey.current } },
      );
      clear();
      navigate(`/orders/${data.id}`, { replace: true, state: { placed: true } });
    } catch (e2) {
      setErrors(fieldErrors(e2));
      toast.error(errorMessage(e2, 'Your order wasn’t placed. Try again.'));
      setSubmitting(false);
      if (e2.response?.status === 422) idempotencyKey.current = newKey();
    }
  };

  const itemErrors = Object.entries(errors).filter(([k]) => k.startsWith('items')).map(([, v]) => v);

  return (
    <div className="container-atelier pb-10">
      <header className="border-b hairline pb-8 pt-10 md:pt-14">
        <h1 className="text-5xl md:text-7xl">Checkout</h1>
      </header>
      <form onSubmit={submit} noValidate className="grid gap-12 pt-10 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-7">
          <fieldset>
            <legend className="font-display text-3xl">Contact</legend>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Input label="First name" value={form.first_name} onChange={set('first_name')} error={err('first_name')} autoComplete="given-name" required />
              <Input label="Last name" value={form.last_name} onChange={set('last_name')} error={err('last_name')} autoComplete="family-name" required />
              <Input label="Email" type="email" value={form.email} onChange={set('email')} error={err('email')} autoComplete="email" required />
              <Input label="Mobile number" type="tel" value={form.phone} onChange={set('phone')} error={err('phone')} autoComplete="tel" placeholder="09XX XXX XXXX" required />
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-display text-3xl">Delivery address</legend>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Input label="House number and street" value={form.street} onChange={set('street')} error={err('street')} autoComplete="address-line1" className="sm:col-span-2" required />
              <Input label="Barangay" optional value={form.barangay} onChange={set('barangay')} error={err('barangay')} autoComplete="address-line2" />
              <Input label="City or municipality" value={form.city} onChange={set('city')} error={err('city')} autoComplete="address-level2" required />
              <Input label="Province" value={form.province} onChange={set('province')} error={err('province')} autoComplete="address-level1" required />
              <Input label="ZIP code" value={form.zip} onChange={set('zip')} error={err('zip')} autoComplete="postal-code" inputMode="numeric" required />
            </div>
            <p className="mt-3 text-xs text-mute">Deliveries are within the Philippines. <Link to="/account?tab=address" className="link-underline">Save this address</Link> to your account for next time.</p>
          </fieldset>
          <fieldset>
            <legend className="font-display text-3xl">Payment</legend>
            {method && (
              <div className="mt-6 border border-espresso bg-white p-5">
                <p className="font-medium">{method.label}</p>
                <p className="mt-1 text-sm text-mute">{method.description}</p>
              </div>
            )}
          </fieldset>
          <Textarea label="Notes for the atelier" optional value={form.notes} onChange={set('notes')} maxLength={1000} placeholder="Delivery instructions or your wedding date" />
        </div>

        <aside className="lg:col-span-5" aria-label="Order summary">
          <div className="border hairline bg-white p-6 lg:sticky lg:top-28">
            <h2 className="text-3xl">Your order</h2>
            <ul className="mt-5 divide-y divide-line">
              {items.map((i) => (
                <li key={`${i.id}-${i.size}`} className="flex items-center gap-4 py-3">
                  <ProductImage product={i} sizes="56px" className="h-16 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg">{displayName(i.name)}</p>
                    <p className="text-xs text-mute">{i.size === 'One Size' ? 'One size' : `Size ${i.size}`}, quantity {i.quantity}</p>
                  </div>
                  <p className="text-sm">{formatPrice(i.price * i.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t hairline pt-4 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Delivery</dt><dd>{shipping ? formatPrice(shipping) : 'Arranged with the atelier'}</dd></div>
              <div className="flex items-baseline justify-between border-t hairline pt-3 font-medium"><dt>Total</dt><dd className="font-display text-3xl font-normal">{formatPrice(subtotal + shipping)}</dd></div>
            </dl>
            {itemErrors.length > 0 && (
              <div className="mt-4 bg-danger-soft p-3 text-sm text-danger" role="alert">
                {itemErrors.map((m) => <p key={m}>{m}</p>)}
                <Link to="/bag" className="link-underline mt-1 inline-block">Review your bag</Link>
              </div>
            )}
            <button type="submit" className="btn btn-primary mt-6 w-full" disabled={submitting}>
              {submitting && <Spinner label="Placing order" />} {submitting ? 'Placing order' : 'Place order'}
            </button>
            <p className="mt-3 text-xs text-mute">Totals are calculated by the atelier from current prices. Your order stays pending until the atelier confirms it and arranges payment with you.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
