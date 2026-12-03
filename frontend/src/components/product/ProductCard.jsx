import { Link } from 'react-router-dom';
import ProductImage from '../ui/ProductImage';
import Icon from '../ui/Icon';
import FavoriteButton from './FavoriteButton';
import { useCompare } from '../../context/CompareContext';
import { displayName, formatPrice } from '../../lib/format';

/**
 * Catalogue card. The image carries the card: no box, no shadow, just the photograph,
 * the name in the display face and the price.
 */
export default function ProductCard({ product, sizes, aspect = 'aspect-[3/4]', showCompare = true, eager = false, caption }) {
  const compare = useCompare();
  const inCompare = compare.has(product.id);
  const soldOut = !product.in_stock && product.stock <= 0;

  return (
    <article className="group relative">
      <Link to={`/product/${product.id}`} className="block focus-visible:outline-offset-4">
        <div className={`relative overflow-hidden ${aspect}`}>
          <ProductImage
            product={product}
            sizes={sizes}
            eager={eager}
            className="h-full w-full"
            imgClassName="transition-transform duration-[1200ms] ease-[var(--ease-atelier)] group-hover:scale-[1.035]"
          />
          {soldOut && (
            <span className="absolute left-3 top-3 bg-ivory px-2.5 py-1 text-2xs font-medium">Sold out</span>
          )}
          {!soldOut && product.stock > 0 && product.stock <= 5 && (
            <span className="absolute left-3 top-3 bg-ivory px-2.5 py-1 text-2xs font-medium">Only {product.stock} left</span>
          )}
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-[1.45rem] leading-tight">{displayName(product.name)}</h3>
            {caption && <p className="mt-1 text-xs text-mute">{caption}</p>}
          </div>
          <p className="shrink-0 pt-1 text-sm">{formatPrice(product.price)}</p>
        </div>
      </Link>
      <div className="absolute right-3 top-3 flex flex-col gap-2">
        <FavoriteButton product={product} />
        {showCompare && product.category === 'dresses' && (
          <button
            type="button"
            onClick={() => compare.toggle(product)}
            aria-pressed={inCompare}
            aria-label={inCompare ? `Remove ${displayName(product.name)} from comparison` : `Compare ${displayName(product.name)}`}
            className={`flex h-11 w-11 items-center justify-center transition ${inCompare ? 'bg-espresso text-ivory' : 'bg-ivory/90 text-espresso opacity-100 hover:bg-ivory md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100'}`}
          >
            <Icon name="compare" size={18} />
          </button>
        )}
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ aspect = 'aspect-[3/4]' }) {
  return (
    <div aria-hidden="true">
      <div className={`skeleton ${aspect}`} />
      <div className="skeleton mt-4 h-6 w-3/4" />
      <div className="skeleton mt-2 h-4 w-1/4" />
    </div>
  );
}
