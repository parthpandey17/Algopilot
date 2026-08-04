import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import TopNav from './TopNav.jsx';
import ErrorBoundary from '../ErrorBoundary.jsx';
import Loading from '../states/Loading.jsx';

// Shared shell. A skip link + <main id> aid keyboard users; the Suspense boundary covers
// lazily-loaded pages; the ErrorBoundary keeps a page crash from taking down the app.
export default function AppLayout() {
  return (
    <div className="flex min-h-full flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3 focus:py-1.5 focus:text-sm focus:text-white">
        Skip to content
      </a>
      <TopNav />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <ErrorBoundary>
          <Suspense fallback={<div className="py-6"><Loading /></div>}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        Public data only · analytics are per-platform and never mixed
      </footer>
    </div>
  );
}
