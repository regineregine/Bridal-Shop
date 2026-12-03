import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import Dialog from '../ui/Dialog';
import { Input } from '../ui/Field';
import { Spinner } from '../ui/Feedback';
import api, { errorMessage } from '../../lib/api';
import { displayName } from '../../lib/format';

/** Choose a bridal look (or start a new one) for one or more products. */
export default function AddToLookDialog({ open, onClose, products = [] }) {
  const [looks, setLooks] = useState(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLooks(null);
    api.get('/looks').then((r) => setLooks(r.data)).catch(() => setLooks([]));
  }, [open]);

  const ids = products.map((p) => p.id);
  const label = products.length === 1 ? displayName(products[0].name) : `${products.length} pieces`;

  const addTo = async (look) => {
    setBusy(true);
    try {
      for (const id of ids) {
        await api.post(`/looks/${look.id}/items`, { product_id: id });
      }
      toast.success(`Added ${label} to ${look.name}`);
      onClose(true);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post('/looks', { name: name.trim(), product_ids: ids });
      toast.success(`Created ${data.name}`);
      setName('');
      onClose(true);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => onClose(false)} title="Add to a bridal look">
      <div className="space-y-6 px-6 py-5">
        <p className="text-sm text-mute">Choose where {label} should go in your Bridal Studio.</p>
        {looks === null ? (
          <Spinner label="Loading your looks" />
        ) : looks.length > 0 ? (
          <ul className="divide-y divide-line border-y hairline">
            {looks.map((look) => (
              <li key={look.id}>
                <button type="button" disabled={busy} onClick={() => addTo(look)} className="flex w-full items-center justify-between gap-4 py-3 text-left hover:bg-white/60 disabled:opacity-50">
                  <span className="font-display text-xl">{look.name}</span>
                  <span className="text-xs text-mute">{look.products.length} piece{look.products.length === 1 ? '' : 's'}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <form onSubmit={create} className="flex items-end gap-3">
          <Input label="Start a new look" placeholder="For example, Ceremony look" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="flex-1" />
          <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>Create</button>
        </form>
        <Link to="/studio" className="link-underline text-sm" onClick={() => onClose(false)}>Open your Bridal Studio</Link>
      </div>
    </Dialog>
  );
}
