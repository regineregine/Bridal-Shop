import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon';
import Dialog from '../ui/Dialog';
import Wordmark from './Wordmark';
import SearchDialog from './SearchDialog';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import { CATEGORY_LABELS } from '../../lib/format';

const COLLECTIONS = [
  { to: '/collections', label: 'All pieces' },
  ...Object.entries(CATEGORY_LABELS).map(([key, label]) => ({ to: `/collections?category=${key}`, label })),
];

const navClass = ({ isActive }) =>
  `relative py-2 text-sm transition-colors hover:text-espresso ${isActive ? 'text-espresso after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-espresso' : 'text-espresso-soft'}`;

function CollectionsMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  const active = location.pathname.startsWith('/collections') || location.pathname.startsWith('/product');

  const [seenKey, setSeenKey] = useState(location.key);
  if (seenKey !== location.key) {
    setSeenKey(location.key);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative" onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className={navClass({ isActive: active }) + ' inline-flex items-center gap-1'}
        aria-expanded={open}
        aria-controls="collections-menu"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
      >
        Collections <Icon name="chevronDown" size={14} />
      </button>
      <div
        id="collections-menu"
        className={`absolute left-0 top-full z-50 pt-3 transition-all duration-200 ${open ? 'visible opacity-100' : 'invisible -translate-y-1 opacity-0'}`}
      >
        <ul className="w-56 border hairline bg-ivory py-2 shadow-[0_18px_40px_-24px_rgb(41_38_34/0.5)]">
          {COLLECTIONS.map((c) => (
            <li key={c.to}>
              <Link to={c.to} className="block px-5 py-2.5 font-display text-lg hover:bg-champagne-soft" tabIndex={open ? 0 : -1}>
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function IconLink({ to, label, icon, count, onClick }) {
  const inner = (
    <>
      <Icon name={icon} size={21} />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso px-1 text-[0.625rem] font-medium leading-none text-ivory" key={count} style={{ animation: 'rise 400ms both' }}>
          {count}
        </span>
      )}
    </>
  );
  const cls = 'relative flex h-11 w-11 items-center justify-center text-espresso transition-colors hover:bg-champagne-soft';
  const aria = count > 0 ? `${label}, ${count} item${count === 1 ? '' : 's'}` : label;
  return onClick ? (
    <button type="button" onClick={onClick} className={cls} aria-label={aria}>{inner}</button>
  ) : (
    <Link to={to} className={cls} aria-label={aria}>{inner}</Link>
  );
}

export default function Navbar() {
  const { isLoggedIn, isAdmin, user, logout } = useAuth();
  const { count } = useCart();
  const { ids } = useFavorites();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const [seenKey, setSeenKey] = useState(location.key);
  if (seenKey !== location.key) {
    setSeenKey(location.key);
    setMenuOpen(false);
  }
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className={`sticky top-0 z-40 bg-ivory/95 backdrop-blur transition-shadow ${scrolled ? 'shadow-[0_1px_0_0_var(--color-line)]' : ''}`}>
      <div className="hidden border-b hairline md:block">
        <div className="container-atelier flex h-9 items-center justify-between text-xs text-mute">
          <p>Private fittings by appointment</p>
          <nav aria-label="Customer care" className="flex items-center gap-6">
            <NavLink to="/size-guide" className="hover:text-espresso">Size guide</NavLink>
            <NavLink to="/contact" className="hover:text-espresso">Contact</NavLink>
            {isAdmin && <NavLink to="/admin" className="hover:text-espresso">Atelier admin</NavLink>}
          </nav>
        </div>
      </div>

      <div className="container-atelier grid h-[4.5rem] grid-cols-[1fr_auto_1fr] items-center md:h-20">
        <div className="flex items-center gap-1">
          <button type="button" className="-ml-2 flex h-11 w-11 items-center justify-center lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}>
            <Icon name="menu" size={22} />
          </button>
          <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
            <CollectionsMenu />
            <NavLink to="/find-my-gown" className={navClass}>Find my gown</NavLink>
            <NavLink to="/studio" className={navClass}>Bridal Studio</NavLink>
          </nav>
        </div>

        <Wordmark />

        <div className="flex items-center justify-end gap-0.5">
          <NavLink to="/appointments" className={(s) => `${navClass(s)} mr-4 hidden lg:block`}>Book an appointment</NavLink>
          <IconLink icon="search" label="Search" onClick={() => setSearchOpen(true)} />
          <span className="hidden sm:block"><IconLink to="/studio#saved" icon="heart" label="Saved pieces" count={ids.size} /></span>
          <IconLink to="/bag" icon="bag" label="Shopping bag" count={count} />
          <span className="hidden sm:block">
            <IconLink to={isLoggedIn ? '/account' : '/login'} icon="user" label={isLoggedIn ? `Your account, ${user?.name ?? ''}` : 'Sign in'} />
          </span>
        </div>
      </div>

      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" variant="left">
        <nav aria-label="Mobile" className="flex flex-col px-6 py-4">
          <NavLink to="/" end className="py-3 font-display text-3xl">Home</NavLink>
          <p className="mt-4 text-xs text-mute">Collections</p>
          {COLLECTIONS.map((c) => (
            <Link key={c.to} to={c.to} className="py-2 font-display text-2xl">{c.label}</Link>
          ))}
          <div className="my-4 border-t hairline" />
          <NavLink to="/find-my-gown" className="py-2 font-display text-2xl">Find my gown</NavLink>
          <NavLink to="/studio" className="py-2 font-display text-2xl">Bridal Studio</NavLink>
          <NavLink to="/compare" className="py-2 font-display text-2xl">Compare gowns</NavLink>
          <NavLink to="/appointments" className="py-2 font-display text-2xl">Book an appointment</NavLink>
          <div className="my-4 border-t hairline" />
          <NavLink to="/size-guide" className="py-2">Size guide</NavLink>
          <NavLink to="/contact" className="py-2">Contact</NavLink>
          {isLoggedIn ? (
            <>
              <NavLink to="/account" className="py-2">Your account</NavLink>
              {isAdmin && <NavLink to="/admin" className="py-2">Atelier admin</NavLink>}
              <button type="button" onClick={logout} className="py-2 text-left">Sign out</button>
            </>
          ) : (
            <NavLink to="/login" className="btn btn-primary mt-4">Sign in or create an account</NavLink>
          )}
        </nav>
      </Dialog>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
