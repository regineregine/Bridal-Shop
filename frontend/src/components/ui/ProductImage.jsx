import { useState } from 'react';
import { displayName, productImage, productSrcSet } from '../../lib/format';

/** Catalogue photo with responsive sources, lazy loading and a quiet fade-in. */
export default function ProductImage({ product, sizes = '(min-width: 1024px) 25vw, 50vw', className = '', imgClassName = '', eager = false, alt }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = failed ? '/img/p-1.webp' : productImage(product);
  return (
    <div className={`img-frame ${className}`}>
      <img
        src={src}
        srcSet={failed ? undefined : productSrcSet(product)}
        sizes={sizes}
        alt={alt ?? (product ? `${displayName(product.name)}` : '')}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-700 ${loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
      />
    </div>
  );
}
