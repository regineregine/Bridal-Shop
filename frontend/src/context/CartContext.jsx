import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * The shopping bag lives in the browser until checkout, like most boutiques' bags.
 * It only holds a snapshot for display: prices and stock are re-read from the server
 * on the bag page, and the order total is calculated by the server.
 */
const CartContext = createContext(null);
const KEY = 'promise_bag';
const LATER_KEY = 'promise_saved_for_later';

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};

const read = (key) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v.filter((i) => i && i.id) : [];
  } catch {
    return [];
  }
};

const snapshot = (p) => ({ id: p.id, name: p.name, price: Number(p.price), image: p.image, image_url: p.image_url, category: p.category, stock: p.stock, sizes: p.sizes });
const same = (a, id, size) => a.id === id && (a.size || null) === (size || null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => read(KEY).length ? read(KEY) : read('cart').map((i) => ({ ...i, size: i.size === 'N/A' ? 'One Size' : i.size })));
  const [later, setLater] = useState(() => read(LATER_KEY));
  const [lastAdded, setLastAdded] = useState(null);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
    localStorage.removeItem('cart');
  }, [items]);
  useEffect(() => localStorage.setItem(LATER_KEY, JSON.stringify(later)), [later]);

  const addItem = useCallback((product, size, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => same(i, product.id, size));
      const max = Math.max(0, product.stock ?? 99);
      if (existing) {
        return prev.map((i) => (same(i, product.id, size) ? { ...i, ...snapshot(product), quantity: Math.min(max, i.quantity + quantity) } : i));
      }
      return [...prev, { ...snapshot(product), size, quantity: Math.min(max, quantity) }];
    });
    setLastAdded({ id: product.id, name: product.name, at: Date.now() });
  }, []);

  const updateQuantity = useCallback((id, size, quantity) => {
    if (quantity < 1) return;
    setItems((prev) => prev.map((i) => (same(i, id, size) ? { ...i, quantity } : i)));
  }, []);

  const removeItem = useCallback((id, size) => setItems((prev) => prev.filter((i) => !same(i, id, size))), []);

  const saveForLater = useCallback((id, size) => {
    setItems((prev) => {
      const item = prev.find((i) => same(i, id, size));
      if (item) setLater((l) => [...l.filter((x) => !same(x, id, size)), item]);
      return prev.filter((i) => !same(i, id, size));
    });
  }, []);

  const moveToBag = useCallback((id, size) => {
    setLater((prev) => {
      const item = prev.find((i) => same(i, id, size));
      if (item) setItems((b) => (b.some((x) => same(x, id, size)) ? b : [...b, item]));
      return prev.filter((i) => !same(i, id, size));
    });
  }, []);

  const removeLater = useCallback((id, size) => setLater((prev) => prev.filter((i) => !same(i, id, size))), []);

  /** Refresh snapshots with live product data from the API. */
  const syncProducts = useCallback((products) => {
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));
    const update = (list) => list.filter((i) => byId[i.id]).map((i) => ({ ...i, ...snapshot(byId[i.id]) }));
    setItems(update);
    setLater(update);
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
    return { items, later, count, subtotal, lastAdded, addItem, updateQuantity, removeItem, saveForLater, moveToBag, removeLater, syncProducts, clear };
  }, [items, later, lastAdded, addItem, updateQuantity, removeItem, saveForLater, moveToBag, removeLater, syncProducts, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
