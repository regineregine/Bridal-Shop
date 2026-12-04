import { Link } from 'react-router-dom';
import useApi from '../lib/useApi';
import ProductImage from '../components/ui/ProductImage';
import { EmptyState, Skeleton, StatusBadge } from '../components/ui/Feedback';
import { ORDER_STATUS, formatDate, formatPrice } from '../lib/format';

export function OrderList({ compact = false }) {
  const { data: orders, loading, error, reload } = useApi('/orders');
  if (loading) return <Skeleton className="h-40" />;
  if (error) return <EmptyState title="Your orders didn't load" action="Try again" onAction={reload}>Check your connection and try again.</EmptyState>;
  if (!orders?.length) {
    return (
      <EmptyState title="No orders yet" action="Discover the collection" to="/collections">
        When you place an order it will appear here with its status.
      </EmptyState>
    );
  }
  return (
    <ul className="divide-y divide-line border-y hairline">
      {(compact ? orders.slice(0, 3) : orders).map((o) => {
        const status = ORDER_STATUS[o.status] || { label: o.status, tone: 'muted' };
        const count = o.items.reduce((n, i) => n + i.quantity, 0);
        return (
          <li key={o.id}>
            <Link to={`/orders/${o.id}`} className="grid gap-4 py-6 transition-colors hover:bg-white/60 md:grid-cols-[1fr_auto] md:items-center md:px-3">
              <div className="flex gap-4">
                <div className="flex -space-x-6">
                  {o.items.slice(0, 3).map((i) => (
                    <ProductImage key={i.id} product={i.product || { image: '' }} sizes="64px" alt="" className="h-20 w-16 border-2 border-ivory" />
                  ))}
                </div>
                <div>
                  <p className="font-display text-2xl">Order {o.order_number || `#${o.id}`}</p>
                  <p className="text-sm text-mute">Placed {formatDate(o.created_at)}, {count} {count === 1 ? 'piece' : 'pieces'}</p>
                  <p className="mt-1 text-sm text-mute">{o.items.map((i) => i.product_name || i.product?.name).filter(Boolean).slice(0, 2).join(', ')}{o.items.length > 2 ? ` and ${o.items.length - 2} more` : ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-5 md:flex-col md:items-end md:gap-2">
                <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                <span className="font-display text-2xl">{formatPrice(o.total_price)}</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Orders() {
  return (
    <div className="container-atelier pb-10">
      <header className="flex items-end justify-between border-b hairline pb-8 pt-10 md:pt-14">
        <h1 className="text-5xl md:text-7xl">Your orders</h1>
        <Link to="/account" className="link-underline text-sm">Your account</Link>
      </header>
      <div className="mt-8"><OrderList /></div>
    </div>
  );
}
