import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container-atelier flex min-h-[60vh] flex-col items-start justify-center py-20">
      <p className="tag-caption">Page not found</p>
      <h1 className="mt-3 max-w-2xl text-5xl md:text-7xl">This page has slipped off the rail.</h1>
      <p className="mt-4 text-mute">The link may be old or mistyped.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className="btn btn-primary">Go to the home page</Link>
        <Link to="/collections" className="btn btn-outline">Browse the collections</Link>
      </div>
    </div>
  );
}
