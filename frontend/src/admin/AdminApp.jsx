import { NavLink, Route, Routes, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/ui/Icon';
import Dashboard from './Dashboard';
import Products from './Products';
import Orders from './Orders';
import Appointments from './Appointments';
import Customers from './Customers';
import Messages from './Messages';

const NAV = [
  ['', 'Overview', 'grid'],
  ['products', 'Products and stock', 'bag'],
  ['orders', 'Orders', 'check'],
  ['appointments', 'Appointments', 'calendar'],
  ['customers', 'Customers', 'user'],
  ['messages', 'Messages', 'mail'],
];

export default function AdminApp() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-ivory lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b hairline bg-espresso text-champagne lg:sticky lg:top-0 lg:h-screen lg:border-b-0">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <Link to="/admin" className="block">
            <span className="font-display text-2xl tracking-[0.25em] text-ivory">PROMISE</span>
            <span className="block font-display text-sm italic text-gold">atelier admin</span>
          </Link>
          <Link to="/" className="text-xs underline lg:hidden">View shop</Link>
        </div>
        <nav aria-label="Admin" className="overflow-x-auto px-3 pb-3 scrollbar-none lg:pb-0">
          <ul className="flex gap-1 lg:flex-col">
            {NAV.map(([to, label, icon]) => (
              <li key={to}>
                <NavLink end={to === ''} to={`/admin/${to}`} className={({ isActive }) => `flex items-center gap-3 whitespace-nowrap px-3 py-2.5 text-sm ${isActive ? 'bg-ivory/10 text-ivory' : 'hover:text-ivory'}`}>
                  <Icon name={icon} size={17} /> {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden px-5 pt-8 text-xs lg:block">
          <p className="text-champagne/70">Signed in as {user?.name}</p>
          <div className="mt-3 flex gap-4">
            <Link to="/" className="underline">View shop</Link>
            <button type="button" onClick={logout} className="underline">Sign out</button>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-5 py-8 md:px-10">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="orders" element={<Orders />} />
          <Route path="appointments" element={<Appointments />} />
          <Route path="customers" element={<Customers />} />
          <Route path="messages" element={<Messages />} />
        </Routes>
      </main>
    </div>
  );
}
