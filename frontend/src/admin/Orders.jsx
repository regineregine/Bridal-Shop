import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../lib/api';
import useApi from '../lib/useApi';
import { Skeleton, StatusBadge } from '../components/ui/Feedback';
import { ORDER_STATUS, displayName, formatDate, formatPrice, shippingAddressOf } from '../lib/format';

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const { data, loading, setData } = useApi('/admin/orders', { status: status || undefined });

  const update = async (order, patch) => {
    if (patch.status === 'cancelled' && !window.confirm('Cancel this order? Its stock will be returned to the shop.')) return;
    try {
      const { data: updated } = await api.patch(`/admin/orders/${order.id}`, patch);
      setData((list) => list.map((o) => (o.id === order.id ? updated : o)));
      toast.success('Order updated');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div>
      <h1 className="text-5xl">Orders</h1>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" className="chip" aria-pressed={!status} onClick={() => setParams({})}>All</button>
        {Object.entries(ORDER_STATUS).map(([k, v]) => (
          <button key={k} type="button" className="chip" aria-pressed={status === k} onClick={() => setParams({ status: k })}>{v.label}</button>
        ))}
      </div>
      {loading ? (
        <Skeleton className="mt-6 h-96" />
      ) : data?.length === 0 ? (
        <p className="mt-8 text-mute">No orders here.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {data?.map((o) => {
            const a = shippingAddressOf(o);
            return (
              <li key={o.id} className="border hairline bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-2xl">{o.order_number || `#${o.id}`}</p>
                    <p className="text-sm text-mute">{o.user?.name} ({o.user?.email}), {formatDate(o.created_at)}</p>
                    <p className="mt-1 text-sm text-mute">{[a.phone, a.street || a.address, a.barangay, a.city, a.province, a.zip].filter(Boolean).join(', ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl">{formatPrice(o.total_price)}</p>
                    <StatusBadge tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label ?? o.status}</StatusBadge>
                  </div>
                </div>
                <ul className="mt-3 text-sm">
                  {o.items.map((i) => (
                    <li key={i.id}>{i.quantity} × {displayName(i.product_name || i.product?.name || 'Item')} ({i.size}), {formatPrice(i.price)}</li>
                  ))}
                </ul>
                {o.notes && <p className="mt-2 text-sm italic text-mute">“{o.notes}”</p>}
                <div className="mt-4 flex flex-wrap items-center gap-4 border-t hairline pt-4 text-sm">
                  <label className="flex items-center gap-2">
                    Status
                    <select value={o.status} disabled={o.status === 'cancelled'} onChange={(e) => update(o, { status: e.target.value })} className="field-input min-h-10 w-auto py-1">
                      {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </label>
                  <label className="flex items-center gap-2">
                    Payment
                    <select value={o.payment_status} onChange={(e) => update(o, { payment_status: e.target.value })} className="field-input min-h-10 w-auto py-1">
                      <option value="pending">Not yet paid</option>
                      <option value="paid">Paid</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
