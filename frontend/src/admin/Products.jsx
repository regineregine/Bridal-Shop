import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage, fieldErrors } from '../lib/api';
import useApi from '../lib/useApi';
import Dialog from '../components/ui/Dialog';
import { Input, Select, Textarea } from '../components/ui/Field';
import ProductImage from '../components/ui/ProductImage';
import { Skeleton, Spinner, StatusBadge } from '../components/ui/Feedback';
import { CATEGORY_LABELS, STYLE_LABELS, displayName, formatPrice } from '../lib/format';

const EMPTY = { name: '', description: '', price: '', material: '', category: 'dresses', stock: 0, silhouette: '', neckline: '', fabric: '', style: '', coverage: '', sizes: '2,4,6,8,10,12,14,16', is_active: true };
const FIELDS = ['name', 'description', 'price', 'material', 'category', 'stock', 'silhouette', 'neckline', 'fabric', 'style', 'coverage', 'sizes'];

function Editor({ product, onClose, onSaved }) {
  const creating = !product.id;
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    ...product,
    sizes: (product.sizes || EMPTY.sizes.split(',')).join(','),
    description: product.description || '',
    material: product.material || '',
  }));
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = new FormData();
    FIELDS.forEach((k) => body.append(k, form[k] ?? ''));
    body.append('is_active', form.is_active ? '1' : '0');
    if (file) body.append('image_file', file);
    try {
      const { data } = creating ? await api.post('/admin/products', body) : await api.post(`/admin/products/${product.id}`, body);
      toast.success(creating ? 'Product added' : 'Product saved');
      onSaved(data);
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} title={creating ? 'Add a product' : `Edit ${displayName(product.name)}`} variant="right" className="!max-w-xl">
      <form onSubmit={save} className="grid gap-4 px-6 py-5 sm:grid-cols-2" noValidate>
        <Input label="Name" value={form.name} onChange={set('name')} error={errors.name} className="sm:col-span-2" />
        <Select label="Category" value={form.category} onChange={set('category')} error={errors.category}>
          {Object.entries(CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </Select>
        <Input label="Price (₱)" type="number" min="0" step="0.01" value={form.price} onChange={set('price')} error={errors.price} />
        <Input label="Stock" type="number" min="0" value={form.stock} onChange={set('stock')} error={errors.stock} />
        <Input label="Sizes" value={form.sizes} onChange={set('sizes')} error={errors.sizes} hint="Comma-separated, or One Size" />
        <Textarea label="Description" value={form.description} onChange={set('description')} error={errors.description} className="sm:col-span-2" />
        <Input label="Materials" optional value={form.material} onChange={set('material')} error={errors.material} className="sm:col-span-2" />
        <Input label="Silhouette" optional value={form.silhouette || ''} onChange={set('silhouette')} placeholder="Ball Gown, A-Line, Mermaid, Flowing" />
        <Input label="Neckline" optional value={form.neckline || ''} onChange={set('neckline')} placeholder="Off-Shoulder, Sweetheart…" />
        <Input label="Main fabric" optional value={form.fabric || ''} onChange={set('fabric')} placeholder="Satin, Lace, Tulle, Chiffon" />
        <Select label="Bridal style" optional value={form.style || ''} onChange={set('style')} error={errors.style}>
          <option value="">Not set</option>
          {Object.entries(STYLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </Select>
        <Select label="Coverage" optional value={form.coverage || ''} onChange={set('coverage')} error={errors.coverage}>
          <option value="">Not set</option>
          <option value="minimal">Minimal</option>
          <option value="moderate">Moderate</option>
          <option value="full">Full</option>
        </Select>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="product-image">Photo {creating ? '' : '(leave empty to keep the current one)'}</label>
          <input id="product-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-sm" />
          {errors.image_file && <p className="field-error">{errors.image_file}</p>}
          <p className="field-hint">JPG, PNG or WebP, up to 4 MB. Use real photographs of the piece.</p>
        </div>
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" checked={!!form.is_active} onChange={set('is_active')} className="h-5 w-5 accent-espresso" /> Show in the shop
        </label>
        <div className="flex gap-3 sm:col-span-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy && <Spinner />} {creating ? 'Add product' : 'Save changes'}</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Dialog>
  );
}

export default function Products() {
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const { data, loading, setData } = useApi('/admin/products', { category: category || undefined, q: q || undefined });
  const [editing, setEditing] = useState(null);

  const adjust = async (p, delta) => {
    const stock = Math.max(0, p.stock + delta);
    setData((list) => list.map((x) => (x.id === p.id ? { ...x, stock } : x)));
    try {
      await api.patch(`/admin/products/${p.id}`, { stock });
    } catch (e) {
      toast.error(errorMessage(e));
      setData((list) => list.map((x) => (x.id === p.id ? p : x)));
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Remove ${displayName(p.name)}? If it has been ordered before it will be hidden instead of deleted.`)) return;
    try {
      const res = await api.delete(`/admin/products/${p.id}`);
      if (res.status === 204) {
        setData((list) => list.filter((x) => x.id !== p.id));
        toast.success('Product removed');
      } else {
        toast(res.data.message);
        setData((list) => list.map((x) => (x.id === p.id ? { ...x, is_active: false } : x)));
      }
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl">Products and stock</h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>Add a product</button>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <input aria-label="Search products" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} className="field-input max-w-xs" />
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="field-input max-w-xs">
          <option value="">All categories</option>
          {Object.entries(CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {loading ? (
        <Skeleton className="mt-6 h-96" />
      ) : (
        <div className="mt-6 overflow-x-auto border hairline bg-white">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="border-b hairline text-xs text-mute">
              <tr>
                <th className="p-3 font-medium">Product</th>
                <th className="p-3 font-medium">Category</th>
                <th className="p-3 font-medium">Price</th>
                <th className="p-3 font-medium">Stock</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data?.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <ProductImage product={p} sizes="40px" className="h-12 w-9 shrink-0" />
                      <span>{displayName(p.name)}</span>
                    </div>
                  </td>
                  <td className="p-3">{CATEGORY_LABELS[p.category]}</td>
                  <td className="p-3">{formatPrice(p.price)}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => adjust(p, -1)} disabled={p.stock <= 0} className="h-9 w-9 border hairline disabled:opacity-30" aria-label={`Decrease stock of ${displayName(p.name)}`}>−</button>
                      <span className={`w-10 text-center ${p.stock <= 0 ? 'text-danger' : p.stock <= 5 ? 'text-gold-ink' : ''}`}>{p.stock}</span>
                      <button type="button" onClick={() => adjust(p, 1)} className="h-9 w-9 border hairline" aria-label={`Increase stock of ${displayName(p.name)}`}>+</button>
                    </div>
                  </td>
                  <td className="p-3">{p.is_active ? <StatusBadge tone="olive">In shop</StatusBadge> : <StatusBadge tone="muted">Hidden</StatusBadge>}</td>
                  <td className="whitespace-nowrap p-3 text-right">
                    <button type="button" className="link-underline mr-4" onClick={() => setEditing(p)}>Edit</button>
                    <button type="button" className="link-underline text-danger" onClick={() => remove(p)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <Editor
          product={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setData((list) => (list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list]));
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
