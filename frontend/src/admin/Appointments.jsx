import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../lib/api';
import useApi from '../lib/useApi';
import { Skeleton, StatusBadge } from '../components/ui/Feedback';
import { RESERVATION_STATUS, displayName, formatDate } from '../lib/format';

export default function Appointments() {
  const [status, setStatus] = useState('');
  const [upcoming, setUpcoming] = useState(true);
  const { data, loading, setData } = useApi('/admin/reservations', { status: status || undefined, upcoming: upcoming ? 1 : undefined });

  const update = async (r, patch) => {
    try {
      const { data: updated } = await api.patch(`/admin/reservations/${r.id}`, patch);
      setData((list) => list.map((x) => (x.id === r.id ? { ...x, ...updated } : x)));
      toast.success('Appointment updated');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div>
      <h1 className="text-5xl">Appointments</h1>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button type="button" className="chip" aria-pressed={!status} onClick={() => setStatus('')}>All</button>
        {Object.entries(RESERVATION_STATUS).map(([k, v]) => (
          <button key={k} type="button" className="chip" aria-pressed={status === k} onClick={() => setStatus(k)}>{v.short}</button>
        ))}
        <label className="ml-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={upcoming} onChange={(e) => setUpcoming(e.target.checked)} className="h-5 w-5 accent-espresso" /> Upcoming only
        </label>
      </div>
      {loading ? (
        <Skeleton className="mt-6 h-96" />
      ) : data?.length === 0 ? (
        <p className="mt-8 text-mute">No appointments here.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {data?.map((r) => (
            <li key={r.id} className="border hairline bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display text-2xl">{r.name}, {r.type}</p>
                  <p className="text-sm">{formatDate(r.appointment_date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} at {r.appointment_time}, {r.guests} {r.guests === 1 ? 'person' : 'people'}</p>
                  <p className="text-sm text-mute">{r.email}, {r.phone}{r.user_id ? '' : ' (guest)'}</p>
                  {r.products?.length > 0 && <p className="mt-1 text-sm">To try: {r.products.map((p) => displayName(p.name)).join(', ')}</p>}
                  {r.bridal_look && <p className="text-sm">Saved look: {r.bridal_look.name}</p>}
                  {r.notes && <p className="mt-1 text-sm italic text-mute">“{r.notes}”</p>}
                </div>
                <StatusBadge tone={RESERVATION_STATUS[r.status]?.tone}>{RESERVATION_STATUS[r.status]?.short}</StatusBadge>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t hairline pt-4">
                {r.status === 'pending' && <button type="button" className="btn btn-primary btn-sm" onClick={() => update(r, { status: 'confirmed' })}>Confirm</button>}
                {r.status === 'confirmed' && <button type="button" className="btn btn-primary btn-sm" onClick={() => update(r, { status: 'completed' })}>Mark attended</button>}
                {['pending', 'confirmed'].includes(r.status) && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => window.confirm('Cancel this appointment?') && update(r, { status: 'cancelled' })}>Cancel</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
