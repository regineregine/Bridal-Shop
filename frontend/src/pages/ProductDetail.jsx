import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useApi from '../lib/useApi';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import ProductCard from '../components/product/ProductCard';
import FavoriteButton from '../components/product/FavoriteButton';
import CompleteTheLook from '../components/product/CompleteTheLook';
import AddToLookDialog from '../components/product/AddToLookDialog';
import Dialog from '../components/ui/Dialog';
import Icon from '../components/ui/Icon';
import { EmptyState, Skeleton } from '../components/ui/Feedback';
import { CATEGORY_LABELS, CATEGORY_SINGULAR, STYLE_LABELS, displayName, formatPrice, productImage, productSrcSet } from '../lib/format';

function Gallery({ product }) {
  const images = [product, ...(product.gallery || []).map((g) => ({ image: g.includes('/') ? undefined : g, image_url: g.includes('/') ? g : undefined }))];
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(null);
  const [full, setFull] = useState(false);
  const current = images[index];
  const name = displayName(product.name);

  return (
    <div className="lg:sticky lg:top-28">
      <div
        className="group relative aspect-[3/4] cursor-zoom-in overflow-hidden bg-champagne-soft"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
        onClick={() => setFull(true)}
      >
        <img
          src={productImage(current)}
          srcSet={productSrcSet(current) ? `${productSrcSet(current)}, ${productImage(current)} 1600w` : undefined}
          sizes="(min-width: 1024px) 55vw, 100vw"
          alt={index === 0 ? name : `${name}, view ${index + 1}`}
          fetchPriority="high"
          className="h-full w-full object-cover transition-transform duration-300 ease-out"
          style={zoom ? { transform: 'scale(1.9)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setFull(true);
          }}
          className="absolute bottom-4 right-4 flex h-11 items-center gap-2 bg-ivory/90 px-3 text-xs"
          aria-label={`Enlarge photo of ${name}`}
        >
          <Icon name="zoom" size={18} /> <span className="hidden sm:inline">Enlarge</span>
        </button>
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3" role="list" aria-label="Photos">
          {images.map((img, i) => (
            <button key={i} type="button" onClick={() => setIndex(i)} aria-current={i === index} aria-label={`Show photo ${i + 1}`} className={`h-24 w-[4.5rem] overflow-hidden border ${i === index ? 'border-espresso' : 'border-transparent'}`}>
              <img src={productImage(img)} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <Dialog open={full} onClose={() => setFull(false)} title={name} className="!max-w-4xl">
        <img src={productImage(current)} alt={name} className="max-h-[78vh] w-full object-contain" />
      </Dialog>
    </div>
  );
}

function Detail({ label, children }) {
  if (!children) return null;
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-4 py-2.5 text-sm">
      <dt className="text-mute">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: product, loading, error } = useApi(`/products/${id}`);
  const { data: related } = useApi(`/products/${id}/related`);
  const { addItem, items } = useCart();
  const { isLoggedIn } = useAuth();
  const compare = useCompare();
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState('');
  const [lookOpen, setLookOpen] = useState(false);

  // Moving to another product starts the choices afresh.
  const [shownId, setShownId] = useState(id);
  if (shownId !== id) {
    setShownId(id);
    setSize('');
    setQty(1);
    setSizeError('');
  }

  useEffect(() => {
    if (product) document.title = `${displayName(product.name)} | Promise`;
    return () => {
      document.title = 'Promise, a bridal atelier';
    };
  }, [product]);

  if (loading) {
    return (
      <div className="container-atelier grid gap-10 py-10 lg:grid-cols-12">
        <Skeleton className="aspect-[3/4] lg:col-span-7" />
        <div className="space-y-4 lg:col-span-4 lg:col-start-9">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }
  if (error || !product) {
    return (
      <div className="container-atelier py-20">
        <EmptyState title="This piece isn't available" action="Browse the collections" to="/collections">
          It may have been removed from the atelier, or the link is incomplete.
        </EmptyState>
      </div>
    );
  }

  const name = displayName(product.name);
  const sizes = product.sizes?.length ? product.sizes : ['One Size'];
  const sized = sizes.length > 1;
  const inBag = items.filter((i) => i.id === product.id).reduce((n, i) => n + i.quantity, 0);
  const available = Math.max(0, product.stock - inBag);
  const soldOut = !product.in_stock;
  const isGown = product.category === 'dresses';

  const add = () => {
    if (soldOut) return;
    if (sized && !size) {
      setSizeError('Choose a size to add this to your bag.');
      document.getElementById('size-options')?.focus();
      return;
    }
    if (qty > available) {
      toast.error(available > 0 ? `Only ${available} more available.` : 'You already have every available piece in your bag.');
      return;
    }
    addItem(product, sized ? size : sizes[0], qty);
    toast.success(`${name} added to your bag`);
  };

  return (
    <>
      <div className="container-atelier pt-6">
        <nav aria-label="Breadcrumb" className="text-xs text-mute">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-espresso">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link to={`/collections?category=${product.category}`} className="hover:text-espresso">{CATEGORY_LABELS[product.category]}</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-espresso">{name}</li>
          </ol>
        </nav>
      </div>

      <div className="container-atelier grid gap-10 pb-20 pt-6 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <Gallery product={product} />
        </div>

        <div className="lg:col-span-5 xl:col-span-4 xl:col-start-9">
          <div className="lg:sticky lg:top-28">
            <p className="tag-caption">{product.style ? STYLE_LABELS[product.style] : CATEGORY_SINGULAR[product.category]}</p>
            <h1 className="mt-2 text-5xl leading-[1.02] md:text-[3.5rem]">{name}</h1>
            <p className="mt-4 text-xl">{formatPrice(product.price)}</p>
            <p className={`mt-2 text-sm ${soldOut ? 'text-danger' : product.stock <= 5 ? 'text-gold-ink' : 'text-olive-ink'}`}>
              {soldOut ? 'Sold out' : product.stock <= 5 ? `Only ${product.stock} left` : 'Available to order'}
            </p>

            {product.description && <p className="mt-6 leading-relaxed text-espresso-soft">{product.description}</p>}

            {!soldOut && (
              <div className="mt-8">
                {sized ? (
                  <fieldset>
                    <div className="flex items-baseline justify-between">
                      <legend className="text-sm font-medium">Size</legend>
                      <Link to="/size-guide" className="link-underline text-xs">Size guide</Link>
                    </div>
                    <div id="size-options" tabIndex={-1} className="mt-3 grid grid-cols-4 gap-2 focus:outline-none" role="radiogroup" aria-label="Size" aria-describedby={sizeError ? 'size-error' : undefined}>
                      {sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          role="radio"
                          aria-checked={size === s}
                          className="chip"
                          onClick={() => {
                            setSize(s);
                            setSizeError('');
                          }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    {sizeError && <p id="size-error" className="field-error" role="alert">{sizeError}</p>}
                  </fieldset>
                ) : (
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium" id="qty-label">Quantity</span>
                    <div className="flex items-center border hairline" role="group" aria-labelledby="qty-label">
                      <button type="button" className="flex h-11 w-11 items-center justify-center disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity"><Icon name="minus" size={16} /></button>
                      <span className="w-10 text-center" aria-live="polite">{qty}</span>
                      <button type="button" className="flex h-11 w-11 items-center justify-center disabled:opacity-30" onClick={() => setQty((q) => Math.min(available || 1, q + 1))} disabled={qty >= available} aria-label="Increase quantity"><Icon name="plus" size={16} /></button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-8 grid gap-3">
              <button type="button" onClick={add} className="btn btn-primary w-full" disabled={soldOut}>
                {soldOut ? 'Sold out' : 'Add to bag'}
              </button>
              <div className="grid grid-cols-2 gap-3">
                <FavoriteButton product={product} withLabel className="btn btn-outline btn-sm w-full" />
                <button
                  type="button"
                  className="btn btn-outline btn-sm w-full"
                  onClick={() => (isLoggedIn ? setLookOpen(true) : navigate('/login', { state: { from: `/product/${product.id}` } }))}
                >
                  Add to a look
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Link to={`/appointments?product=${product.id}`} className="btn btn-ghost btn-sm border hairline">
                  <Icon name="calendar" size={16} /> Book a fitting
                </Link>
                {isGown ? (
                  <button type="button" onClick={() => compare.toggle(product)} aria-pressed={compare.has(product.id)} className="btn btn-ghost btn-sm border hairline">
                    <Icon name="compare" size={16} /> {compare.has(product.id) ? 'In comparison' : 'Compare gown'}
                  </button>
                ) : (
                  <Link to="/size-guide" className="btn btn-ghost btn-sm border hairline"><Icon name="ruler" size={16} /> Size guide</Link>
                )}
              </div>
            </div>

            <dl className="mt-10 divide-y divide-line border-y hairline">
              <Detail label="Fabric">{product.fabric}</Detail>
              <Detail label="Silhouette">{product.silhouette}</Detail>
              <Detail label="Neckline">{product.neckline}</Detail>
              <Detail label="Coverage">{product.coverage && product.coverage[0].toUpperCase() + product.coverage.slice(1)}</Detail>
              <Detail label="Materials">{product.material}</Detail>
              <Detail label="Sizes">{sized ? `${sizes[0]} to ${sizes[sizes.length - 1]}` : 'One size'}</Detail>
            </dl>
            {sized && (
              <p className="mt-4 text-xs text-mute">
                Unsure of your size? <Link to="/size-guide" className="link-underline">Measure yourself</Link> or book a fitting and the atelier will measure you.
              </p>
            )}
          </div>
        </div>
      </div>

      {isGown && <CompleteTheLook key={product.id} gown={product} gownSize={size} />}

      {related?.length > 0 && (
        <section aria-labelledby="related-title" className="container-atelier pt-16 md:pt-24">
          <h2 id="related-title" className="text-4xl md:text-5xl">You may also love</h2>
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} sizes="(min-width: 1024px) 22vw, 50vw" />)}
          </div>
        </section>
      )}

      <AddToLookDialog open={lookOpen} onClose={() => setLookOpen(false)} products={[product]} />
    </>
  );
}
