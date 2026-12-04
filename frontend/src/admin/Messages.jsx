import toast from 'react-hot-toast';
import api, { errorMessage } from '../lib/api';
import useApi from '../lib/useApi';
import { Skeleton, StatusBadge } from '../components/ui/Feedback';
import { formatDate } from '../lib/format';

const TONE = { new: 'gold', read: 'muted', replied: 'olive' };
const LABEL = { new: 'New', read: 'Read', replied: 'Replied' };

export default function Messages() {
  const { data, loading, setData } = useApi('/admin/messages');
  const mark = async (m, status) => {
    try {
      const { data: updated } = await api.patch(`/admin/messages/${m.id}`, { status });
      setData((list) => list.map((x) => (x.id === m.id ? updated : x)));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <div>
      <h1 className="text-5xl">Messages</h1>
      {loading ? (
        <Skeleton className="mt-6 h-96" />
      ) : data?.length === 0 ? (
        <p className="mt-8 text-mute">No messages yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {data?.map((m) => (
            <li key={m.id} className="border hairline bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-2xl">{m.subject || 'No subject'}</p>
                  <p className="text-sm text-mute">{m.name}, <a className="underline" href={`mailto:${m.email}`}>{m.email}</a>, {formatDate(m.created_at)}</p>
                </div>
                <StatusBadge tone={TONE[m.status]}>{LABEL[m.status] ?? m.status}</StatusBadge>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>
              <div className="mt-4 flex gap-2 border-t hairline pt-4">
                {m.status !== 'read' && <button type="button" className="btn btn-outline btn-sm" onClick={() => mark(m, 'read')}>Mark read</button>}
                {m.status !== 'replied' && <button type="button" className="btn btn-outline btn-sm" onClick={() => mark(m, 'replied')}>Mark replied</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
