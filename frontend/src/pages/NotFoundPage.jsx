import { Link } from 'react-router-dom';
export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-20 text-center animate-fade-in">
      <p className="tabular text-6xl font-bold text-brand">404</p>
      <h1 className="mt-2 font-display text-xl font-semibold">This page isn’t here.</h1>
      <p className="mt-2 text-sm text-muted">The link may be broken or the page may have moved.</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">
        Back home
      </Link>
    </div>
  );
}
