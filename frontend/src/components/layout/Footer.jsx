import { Link } from 'react-router-dom';
import Wordmark from './Wordmark';
import { CATEGORY_LABELS } from '../../lib/format';

export default function Footer() {
  return (
    <footer className="mt-24 bg-espresso text-champagne md:mt-32">
      <div className="container-atelier grid gap-12 py-16 md:grid-cols-12 md:py-20">
        <div className="md:col-span-4">
          <Wordmark light className="!items-start" />
          <p className="mt-6 max-w-xs font-display text-2xl italic leading-snug text-ivory">Your love story, beautifully dressed.</p>
        </div>
        <nav aria-label="Collections" className="md:col-span-2">
          <h2 className="font-sans text-xs font-medium text-gold">Collections</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <li key={key}><Link to={`/collections?category=${key}`} className="hover:text-ivory">{label}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="The atelier" className="md:col-span-3">
          <h2 className="font-sans text-xs font-medium text-gold">The atelier</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/find-my-gown" className="hover:text-ivory">Find my gown</Link></li>
            <li><Link to="/studio" className="hover:text-ivory">Bridal Studio</Link></li>
            <li><Link to="/compare" className="hover:text-ivory">Compare gowns</Link></li>
            <li><Link to="/appointments" className="hover:text-ivory">Book an appointment</Link></li>
          </ul>
        </nav>
        <nav aria-label="Customer care" className="md:col-span-3">
          <h2 className="font-sans text-xs font-medium text-gold">Customer care</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/size-guide" className="hover:text-ivory">Size guide</Link></li>
            <li><Link to="/contact" className="hover:text-ivory">Contact and questions</Link></li>
            <li><Link to="/orders" className="hover:text-ivory">Your orders</Link></li>
            <li><Link to="/account" className="hover:text-ivory">Your account</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="container-atelier flex flex-col gap-2 py-6 text-xs text-champagne/80 md:flex-row md:justify-between">
          <p>&copy; {new Date().getFullYear()} Promise Bridal Atelier. All rights reserved.</p>
          <p>Prices in Philippine pesos. Orders and appointments are confirmed by the atelier.</p>
        </div>
      </div>
    </footer>
  );
}
