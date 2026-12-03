import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../lib/api';
import useApi from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoritesContext';
import ProductImage from '../components/ui/ProductImage';
import ProductCard from '../components/product/ProductCard';
import AddToLookDialog from '../components/product/AddToLookDialog';
import Dialog from '../components/ui/Dialog';
import Icon from '../components/ui/Icon';
import { Input } from '../components/ui/Field';
import { EmptyState, Skeleton } from '../components/ui/Feedback';
import { CATEGORY_SINGULAR, displayName, formatPrice } from '../lib/format';

const ORDER = { dresses: 0, veils: 1, accessories: 2, robes: 3 };

function BagDialog({ look, onClose }) {
  const { addItem } = useCart();
  const available = look ? look.products.filter((p) => p.in_stock) : [];
  const [sizes, setSizes] = useState({});
  if (!look) return null;
  const needs = available.filter((p) => (p.sizes || []).length > 1);
  const add = () => {
    const missing = needs.find((p) => !sizes[p.id]);
    if (missing) {
      toast.error(`Choose a size for ${displayName(missing.name)}.`);
      return;
    }
    available.forEach((p) => addItem(p, sizes[p.id] || p.sizes?.[0] || 'One Size'));
    toast.success(`Added ${available.length} piece${available.length === 1 ? '' : 's'} to your bag`);
    onClose();
  };
  const unavailable = look.products.length - available.length;
  return (
    <Dialog open onClose={onClose} title={`Add ${look.name} to bag`}>
      <div className="space-y-5 px-6 py-5">
        {unavailable > 0 && <p className="text-sm text-gold-ink">{unavailable} piece{unavailable === 1 ? ' is' : 's are'} sold out and won&apos;t be added.</p>}
        <ul className="divide-y divide-line border-y hairline">
          {available.map((p) => (
            <li key={p.id} className="flex items-center gap-4 py-3">
              <ProductImage product={p} sizes="56px" className="h-16 w-12 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg">{displayName(p.name)}</p>
                <p className="text-xs text-mute">{formatPrice(p.price)}</p>
              </div>
              {(p.sizes || []).length > 1 ? (
                <select aria-label={`Size for ${displayName(p.name)}`} className="field-input min-h-10 w-28 py-1.5 text-sm" value={sizes[p.id] || ''} onChange={(e) => setSizes({ ...sizes, [p.id]: e.target.value })}>
                  <option value="">Size</option>
                  {p.sizes.map((s) => <option key={s}>{s}</option>)}
                </select>
              ) : (
                <span className="text-xs text-mute">One size</span>
              )}
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-primary w-full" onClick={add} disabled={!available.length}>Add to bag</button>
      </div>
    </Dialog>
  );
}

function SwapDialog({ target, look, favorites, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  if (!target) return null;
  const options = favorites.filter((p) => p.category === target.category && p.id !== target.id && !look.products.some((x) => x.id === p.id));
  const swap = async (p) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/looks/${look.id}/items`, { product_id: p.id, replace_product_id: target.id });
      onDone(data);
      toast.success(`Swapped in ${displayName(p.name)}`);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} title={`Replace ${displayName(target.name)}`}>
      <div className="px-6 py-5">
        {options.length ? (
          <ul className="grid grid-cols-2 gap-4">
            {options.map((p) => (
              <li key={p.id}>
                <button type="button" disabled={busy} onClick={() => swap(p)} className="block w-full text-left hover:opacity-80">
                  <ProductImage product={p} sizes="200px" className="aspect-[3/4]" />
                  <span className="mt-2 block font-display text-lg">{displayName(p.name)}</span>
                  <span className="text-xs text-mute">{formatPrice(p.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mute">
            Save another {CATEGORY_SINGULAR[target.category].toLowerCase()} first, then you can swap it in here.{' '}
            <Link to={`/collections?category=${target.category}`} className="link-underline">Browse {CATEGORY_SINGULAR[target.category].toLowerCase()}s</Link>
          </p>
        )}
      </div>
    </Dialog>
  );
}

function LookBoard({ look, onChange, onDelete, favorites }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(look.name);
  const [swap, setSwap] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const pieces = [...look.products].sort((a, b) => ORDER[a.category] - ORDER[b.category]);
  const [lead, ...rest] = pieces;
  const total = pieces.reduce((s, p) => s + Number(p.price), 0);

  const rename = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/looks/${look.id}`, { name });
      onChange(data);
      setEditing(false);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const remove = async (p) => {
    try {
      const { data } = await api.delete(`/looks/${look.id}/items/${p.id}`);
      onChange(data);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const tile = (p, cls, sizes) => (
    <figure key={p.id} className={`group relative ${cls}`}>
      <Link to={`/product/${p.id}`} className="block h-full">
        <ProductImage product={p} sizes={sizes} className="h-full w-full" />
      </Link>
      <figcaption className="mt-2 flex items-start justify-between gap-2">
        <span>
          <span className="block font-display text-lg leading-tight">{displayName(p.name)}</span>
          <span className="text-xs text-mute">{formatPrice(p.price)}{!p.in_stock && ', sold out'}</span>
        </span>
        <span className="flex shrink-0">
          <button type="button" onClick={() => setSwap(p)} className="flex h-9 w-9 items-center justify-center text-mute hover:text-espresso" aria-label={`Replace ${displayName(p.name)}`}><Icon name="swap" size={17} /></button>
          <button type="button" onClick={() => remove(p)} className="flex h-9 w-9 items-center justify-center text-mute hover:text-danger" aria-label={`Remove ${displayName(p.name)} from ${look.name}`}><Icon name="close" size={16} /></button>
        </span>
      </figcaption>
    </figure>
  );

  return (
    <article className="border hairline bg-white p-5 md:p-8" aria-label={look.name}>
      <header className="flex flex-col gap-4 border-b hairline pb-5 md:flex-row md:items-center md:justify-between">
        {editing ? (
          <form onSubmit={rename} className="flex items-end gap-2">
            <Input label="Look name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus />
            <button type="submit" className="btn btn-primary btn-sm">Save</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Cancel</button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <h3 className="text-4xl">{look.name}</h3>
            <button type="button" onClick={() => setEditing(true)} className="flex h-9 w-9 items-center justify-center text-mute hover:text-espresso" aria-label={`Rename ${look.name}`}><Icon name="edit" size={17} /></button>
          </div>
        )}
        <p className="text-sm text-mute">
          {pieces.length} piece{pieces.length === 1 ? '' : 's'}, estimated <span className="font-display text-2xl text-espresso">{formatPrice(total)}</span>
        </p>
      </header>

      {pieces.length === 0 ? (
        <p className="py-10 text-center text-mute">
          This look is empty. Add a gown from <Link to="/collections?category=dresses" className="link-underline">the collections</Link> or from your saved pieces below.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {tile(lead, 'col-span-2 row-span-2 aspect-[3/4]', '(min-width: 768px) 40vw, 90vw')}
          {rest.map((p) => tile(p, 'aspect-[3/4]', '(min-width: 768px) 20vw, 45vw'))}
        </div>
      )}

      <footer className="mt-8 flex flex-wrap gap-2 border-t hairline pt-5">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setBagOpen(true)} disabled={!pieces.some((p) => p.in_stock)}>Add available pieces to bag</button>
        <Link to={`/appointments?look=${look.id}`} className="btn btn-outline btn-sm">Book a fitting with this look</Link>
        <button type="button" className="btn btn-ghost btn-sm ml-auto text-danger" onClick={() => onDelete(look)}>Delete look</button>
      </footer>

      {swap && <SwapDialog target={swap} look={look} favorites={favorites} onClose={() => setSwap(null)} onDone={onChange} />}
      {bagOpen && <BagDialog look={look} onClose={() => setBagOpen(false)} />}
    </article>
  );
}

export default function BridalStudio() {
  const { isLoggedIn, loading: authLoading } = useAuth();
  const { products: favorites, loaded } = useFavorites();
  const { data: looks, setData, loading } = useApi(isLoggedIn ? '/looks' : null);
  const [newName, setNewName] = useState('');
  const [addFor, setAddFor] = useState(null);

  if (!authLoading && !isLoggedIn) {
    return (
      <div className="container-atelier grid items-center gap-12 py-12 lg:grid-cols-2 lg:py-20">
        <div>
          <h1 className="text-5xl md:text-7xl">My Bridal Studio</h1>
          <p className="mt-5 max-w-md text-lg text-mute">
            A private mood board for your wedding attire. Save gowns, build looks with veils, accessories and robes, see what each look costs, and bring a look to your fitting.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" state={{ from: '/studio' }} className="btn btn-primary">Sign in to your studio</Link>
            <Link to="/register" className="btn btn-outline">Create an account</Link>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <ProductImage product={{ image: 'p-2.jpg' }} alt="" sizes="30vw" className="col-span-2 row-span-2 aspect-[3/4]" />
          <ProductImage product={{ image: 'v7.jpg' }} alt="" sizes="15vw" className="aspect-[3/4]" />
          <ProductImage product={{ image: 'a7.jpg' }} alt="" sizes="15vw" className="aspect-[3/4]" />
        </div>
      </div>
    );
  }

  const update = (look) => setData((list) => list.map((l) => (l.id === look.id ? look : l)));
  const create = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/looks', { name: newName.trim() });
      setData((list) => [data, ...(list || [])]);
      setNewName('');
      toast.success(`Created ${data.name}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const remove = async (look) => {
    if (!window.confirm(`Delete "${look.name}"? The pieces stay saved; only the look is removed.`)) return;
    try {
      await api.delete(`/looks/${look.id}`);
      setData((list) => list.filter((l) => l.id !== look.id));
      toast.success(`Deleted ${look.name}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="container-atelier pb-10">
      <header className="grid gap-8 border-b hairline pb-10 pt-10 md:pt-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-5xl md:text-7xl">My Bridal Studio</h1>
          <p className="mt-4 max-w-xl text-lg text-mute">Build each look you are considering: one for the ceremony, one for the reception, one just to dream about.</p>
        </div>
        <form onSubmit={create} className="flex items-end gap-3 self-end lg:col-span-5">
          <Input label="New look" placeholder="For example, Ceremony look" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} className="flex-1" />
          <button type="submit" className="btn btn-primary" disabled={!newName.trim()}>Create look</button>
        </form>
      </header>

      <section aria-labelledby="looks-title" className="py-12">
        <h2 id="looks-title" className="sr-only">Your looks</h2>
        {loading && <Skeleton className="h-96" />}
        {!loading && looks?.length === 0 && (
          <EmptyState title="Your first look starts with a gown">
            Name a look above, then add pieces from any product page with &ldquo;Add to a look&rdquo;. Or let <Link to="/find-my-gown" className="link-underline">the questionnaire</Link> suggest a gown.
          </EmptyState>
        )}
        <div className="space-y-10">
          {looks?.map((look) => <LookBoard key={look.id} look={look} onChange={update} onDelete={remove} favorites={favorites} />)}
        </div>
      </section>

      <section id="saved" aria-labelledby="saved-title" className="scroll-mt-32 border-t hairline pt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="saved-title" className="text-4xl md:text-5xl">Saved pieces</h2>
          {favorites.length > 0 && <span className="text-sm text-mute">{favorites.length} saved</span>}
        </div>
        {loaded && favorites.length === 0 && (
          <EmptyState title="Nothing saved yet" action="Browse the collections" to="/collections" className="mt-8">
            Tap the heart on any piece to keep it here.
          </EmptyState>
        )}
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
          {favorites.map((p) => (
            <div key={p.id}>
              <ProductCard product={p} sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw" />
              <button type="button" className="btn btn-outline btn-sm mt-3 w-full" onClick={() => setAddFor(p)}>Add to a look</button>
            </div>
          ))}
        </div>
      </section>
      <AddToLookDialog
        open={!!addFor}
        products={addFor ? [addFor] : []}
        onClose={(changed) => {
          setAddFor(null);
          if (changed) api.get('/looks').then((r) => setData(r.data));
        }}
      />
    </div>
  );
}
