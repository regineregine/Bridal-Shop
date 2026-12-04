import { Link } from 'react-router-dom';
import useApi from '../lib/useApi';
import { Skeleton, StatusBadge } from '../components/ui/Feedback';
import { ORDER_STATUS, RESERVATION_STATUS, displayName, formatDate, formatPrice } from '../lib/format';

function Stat({ label, value, to, note }) {
  return (
    <Link to={to} className="block border hairline bg-white p-5 hover:border-espresso">
      <p className="text-xs text-mute">{label}</p>
      <p className="mt-2 font-display text-4xl">{value}</p>
      {note && <p className="mt-1 text-xs text-mute">{note}</p>}
    </Link>
  );
}

export default function Dashboard() {
  const { data, loading, error } = useApi('/admin/dashboard');
  if (loading) return <Skeleton className="h-96" />;
  if (error) return <p className="text-danger">The dashboard didn&apos;t load. Refresh to try again.</p>;
  return (
    <div>
      <h1 className="text-5xl">Overview</h1>
      <div className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Orders awaiting confirmation" value={data.orders.pending} to="/admin/orders?status=pending" note={`${formatPrice(data.orders.value_pending)} pending`} />
        <Stat label="Appointment requests" value={data.appointments.pending} to="/admin/appointments" note={`${data.appointments.upcoming_confirmed} confirmed upcoming`} />
        <Stat label="Confirmed order value" value={formatPrice(data.orders.revenue_confirmed)} to="/admin/orders" note={`${data.orders.total} orders in total`} />
        <Stat label="New messages" value={data.messages_new} to="/admin/messages" note={`${data.customers} customers`} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-4">
        <Stat label="Products" value={data.products.total} to="/admin/products" />
        <Stat label="Low stock (5 or fewer)" value={data.products.low_stock} to="/admin/products" />
        <Stat label="Out of stock" value={data.products.out_of_stock} to="/admin/products" />
      </div>

      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <section className="border hairline bg-white p-6">
          <h2 className="text-3xl">Recent orders</h2>
          <ul className="mt-4 divide-y divide-line">
            {data.recent_orders.length === 0 && <li className="py-3 text-sm text-mute">No orders yet.</li>}
            {data.recent_orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div><p className="font-medium">{o.order_number || `#${o.id}`}</p><p className="text-xs text-mute">{o.user?.name}, {formatDate(o.created_at)}</p></div>
                <StatusBadge tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label ?? o.status}</StatusBadge>
                <span>{formatPrice(o.total_price)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="border hairline bg-white p-6">
          <h2 className="text-3xl">Next appointments</h2>
          <ul className="mt-4 divide-y divide-line">
            {data.next_appointments.length === 0 && <li className="py-3 text-sm text-mute">Nothing booked.</li>}
            {data.next_appointments.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div><p className="font-medium">{r.name}</p><p className="text-xs text-mute">{r.type}, {formatDate(r.appointment_date)} {r.appointment_time}</p></div>
                <StatusBadge tone={RESERVATION_STATUS[r.status]?.tone}>{RESERVATION_STATUS[r.status]?.short}</StatusBadge>
              </li>
            ))}
          </ul>
        </section>
        <section className="border hairline bg-white p-6 xl:col-span-2">
          <h2 className="text-3xl">Stock to watch</h2>
          <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
            {data.low_stock_products.length === 0 && <li className="py-3 text-sm text-mute">Every product has more than 5 in stock.</li>}
            {data.low_stock_products.map((p) => (
              <li key={p.id} className="flex justify-between border-b hairline py-2.5 text-sm"><span>{displayName(p.name)}</span><span className={p.stock <= 0 ? 'text-danger' : 'text-gold-ink'}>{p.stock <= 0 ? 'Out of stock' : `${p.stock} left`}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
