import Icon from '../ui/Icon';
import { useFavorites } from '../../context/FavoritesContext';
import { displayName } from '../../lib/format';

export default function FavoriteButton({ product, className = '', withLabel = false }) {
  const { ids, toggle } = useFavorites();
  const saved = ids.has(product.id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(product);
      }}
      aria-pressed={saved}
      aria-label={withLabel ? undefined : saved ? `Remove ${displayName(product.name)} from saved` : `Save ${displayName(product.name)}`}
      className={className || 'flex h-11 w-11 items-center justify-center bg-ivory/90 text-espresso transition hover:bg-ivory'}
    >
      <Icon name="heart" size={20} className={`transition-transform duration-300 ${saved ? 'scale-110 fill-espresso' : ''}`} />
      {withLabel && <span>{saved ? 'Saved to your studio' : 'Save to Bridal Studio'}</span>}
    </button>
  );
}
