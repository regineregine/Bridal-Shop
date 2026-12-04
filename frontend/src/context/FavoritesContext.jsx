import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useLocation } from 'react-router-dom';
import api, { errorMessage } from '../lib/api';
import { useAuth } from './AuthContext';
import { displayName } from '../lib/format';

/** Saved gowns, stored in the database for signed-in customers. */
const FavoritesContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useFavorites = () => {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used within FavoritesProvider');
  return ctx;
};

export function FavoritesProvider({ children }) {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!isLoggedIn) {
      setProducts([]);
      setLoaded(true);
      return;
    }
    try {
      const { data } = await api.get('/favorites');
      setProducts(data);
    } finally {
      setLoaded(true);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const ids = useMemo(() => new Set(products.map((p) => p.id)), [products]);

  const toggle = useCallback(
    async (product) => {
      if (!isLoggedIn) {
        toast('Sign in to save pieces to your Bridal Studio.');
        navigate('/login', { state: { from: location.pathname + location.search } });
        return;
      }
      const saved = ids.has(product.id);
      setProducts((prev) => (saved ? prev.filter((p) => p.id !== product.id) : [product, ...prev]));
      try {
        if (saved) await api.delete(`/favorites/${product.id}`);
        else await api.post('/favorites', { product_id: product.id });
        toast.success(saved ? `Removed ${displayName(product.name)} from saved` : `Saved ${displayName(product.name)}`);
      } catch (e) {
        setProducts((prev) => (saved ? [product, ...prev] : prev.filter((p) => p.id !== product.id)));
        toast.error(errorMessage(e));
      }
    },
    [ids, isLoggedIn, navigate, location],
  );

  const value = useMemo(() => ({ products, ids, loaded, toggle, refresh }), [products, ids, loaded, toggle, refresh]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
