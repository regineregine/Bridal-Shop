import { Link, useLocation, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../lib/api';
import useApi from '../lib/useApi';
import ProductImage from '../components/ui/ProductImage';
import { EmptyState, Skeleton, StatusBadge } from '../components/ui/Feedback';
import { ORDER_STATUS, displayName, formatDate, formatPrice, shippingAddressOf } from '../lib/format';

const PAYMENT_LABELS = { pending: 'Not yet paid', paid: 'Paid', refunded: 'Refunded' };

export default function OrderDetail() {
  const { id } = useParams();
  const { state } = useLocation();
  const { data: order, loading, error, setData } = useApi(`/orders/${id}`);

  if (loading) return <div className="container-atelier py-14"><Skeleton className="h-96" /></div>;
  if (error || !order) {
    return (
      <div className="container-atelier py-14">
        <EmptyState title="Order not found" action="See your orders" to="/orders">This order isn&apos;t on your account.</EmptyState>
      </div>
    );
  }

  const status = ORDER_STATUS[order.status] || { label: order.status, tone: 'muted' };
  const a = shippingAddressOf(order);
  const addressLines = [a.street || a.address, a.barangay, [a.city, a.province].filter(Boolean).join(', '), a.zip].filter(Boolean);
  const name = [a.first_name || a.firstName, a.last_name || a.lastName].filter(Boolean).join(' ');
  const subtotal = order.subtotal ?? order.items.reduce((s, i) => s + Number(i.price) * i.quantity, 0);

  const cancel = async () => {
    if (!window.confirm('Cancel this order? The pieces will be released.')) return;
    try {
      const { data } = await api.post(`/orders/${order.id}/cancel`);
      setData(data);
      toast.success('Order cancelled');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="container-atelier pb-10">
      {state?.placed && (
        <div className="mt-8 border border-olive bg-olive-soft p-5 md:p-6" role="status">
          <p className="font-display text-3xl">Thank you. Your order is placed.</p>
          <p className="mt-1 text-sm text-olive-ink">It is waiting for the atelier to confirm it. We will contact you at {a.email} to arrange payment. No payment has been taken.</p>
        </div>
      )}
      <header className="flex flex-col gap-4 border-b hairline pb-8 pt-10 md:flex-row md:items-end md:justify-between md:pt-14">
        <div>
          <Link to="/orders" className="link-underline text-sm">All orders</Link>
          <h1 className="mt-3 text-4xl sm:text-5xl md:text-6xl">Order <span className="whitespace-nowrap">{order.order_number || `#${order.id}`}</span></h1>
          <p className="mt-2 text-mute">Placed {formatDate(order.created_at, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </header>

      <div className="grid gap-12 pt-10 lg:grid-cols-12">
        <ul className="divide-y divide-line lg:col-span-7">
          {order.items.map((i) => (
            <li key={i.id} className="flex gap-5 py-5">
              <ProductImage product={i.product || { image: '' }} sizes="96px" className="h-32 w-24 shrink-0" />
              <div className="flex-1">
                {i.product ? (
                  <Link to={`/product/${i.product_id}`} className="font-display text-2xl hover:underline">{displayName(i.product_name || i.product.name)}</Link>
                ) : (
                  <p className="font-display text-2xl">{displayName(i.product_name || 'Item')}</p>
                )}
                <p className="text-sm text-mute">{!i.size || i.size === 'One Size' || i.size === 'N/A' ? 'One size' : `Size ${i.size}`}, quantity {i.quantity}</p>
                <p className="mt-1 text-sm">{formatPrice(i.price)} each</p>
              </div>
              <p>{formatPrice(Number(i.price) * i.quantity)}</p>
            </li>
          ))}
        </ul>
        <aside className="space-y-8 lg:col-span-5">
          <dl className="space-y-2 border hairline bg-white p-6 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{Number(order.shipping_fee) ? formatPrice(order.shipping_fee) : 'Arranged with the atelier'}</dd></div>
            <div className="flex items-baseline justify-between border-t hairline pt-3 font-medium"><dt>Total</dt><dd className="font-display text-3xl font-normal">{formatPrice(order.total_price)}</dd></div>
            <div className="flex justify-between pt-3"><dt className="text-mute">Payment</dt><dd>{PAYMENT_LABELS[order.payment_status] || order.payment_status}</dd></div>
          </dl>
          {(name || addressLines.length > 0) && (
            <div>
              <h2 className="text-2xl">Delivery to</h2>
              <address className="mt-2 text-sm not-italic leading-relaxed text-espresso-soft">
                {name && <>{name}<br /></>}
                {addressLines.map((l) => <span key={l}>{l}<br /></span>)}
                {a.phone}
              </address>
            </div>
          )}
          {order.notes && (
            <div>
              <h2 className="text-2xl">Your notes</h2>
              <p className="mt-2 text-sm text-espresso-soft">{order.notes}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            {order.status === 'pending' && <button type="button" onClick={cancel} className="btn btn-outline btn-sm">Cancel order</button>}
            <Link to="/contact" className="btn btn-ghost btn-sm">Ask about this order</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
