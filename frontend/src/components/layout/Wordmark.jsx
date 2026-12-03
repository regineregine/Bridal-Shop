import { Link } from 'react-router-dom';

export default function Wordmark({ className = '', light = false }) {
  return (
    <Link to="/" className={`group inline-flex flex-col items-center leading-none ${className}`} aria-label="Promise, home">
      <span className={`font-display text-[1.9rem] font-light tracking-[0.28em] md:text-[2.15rem] ${light ? 'text-ivory' : 'text-espresso'}`}>PROMISE</span>
      <span className={`mt-1 font-display text-[0.8rem] italic tracking-wide ${light ? 'text-champagne' : 'text-gold-ink'}`}>a bridal atelier</span>
    </Link>
  );
}
