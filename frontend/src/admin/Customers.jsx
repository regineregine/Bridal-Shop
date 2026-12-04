import { useState } from 'react';
import useApi from '../lib/useApi';
import { Skeleton } from '../components/ui/Feedback';
import { formatDate } from '../lib/format';

export default function Customers() {
  const [q, setQ] = useState('');
  const { data, loading } = useApi('/admin/customers', { q: q || undefined });
  return (
    <div>
      <h1 className="text-5xl">Customers</h1>
      <input aria-label="Search customers" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} className="field-input mt-6 max-w-sm" />
      {loading ? (
        <Skeleton className="mt-6 h-96" />
      ) : (
        <div className="mt-6 overflow-x-auto border hairline bg-white">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b hairline text-xs text-mute">
              <tr>
                <th className="p-3 font-medium">Name</th>
                <th className="p-3 font-medium">Contact</th>
                <th className="p-3 font-medium">Wedding date</th>
                <th className="p-3 font-medium">Orders</th>
                <th className="p-3 font-medium">Appointments</th>
                <th className="p-3 font-medium">Looks</th>
                <th className="p-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.map((c) => (
                <tr key={c.id}>
                  <td className="p-3">{c.name}</td>
                  <td className="p-3">{c.email}<br /><span className="text-mute">{c.contact_number}</span></td>
                  <td className="p-3">{c.wedding_date ? formatDate(c.wedding_date) : '–'}</td>
                  <td className="p-3">{c.orders_count}</td>
                  <td className="p-3">{c.reservations_count}</td>
                  <td className="p-3">{c.bridal_looks_count}</td>
                  <td className="p-3">{formatDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
