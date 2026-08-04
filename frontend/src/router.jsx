import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ErrorState from './components/states/ErrorState.jsx';

// Heavy or authed pages are code-split so the initial bundle stays lean and the
// Recharts-heavy analytics views load only when a dashboard is opened.
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const PlatformPage = lazy(() => import('./pages/PlatformPage.jsx'));
const ExplorePage = lazy(() => import('./pages/ExplorePage.jsx'));

const RouteError = () => (
  <AppLayout>
    <div className="py-10"><ErrorState error={{ message: 'This page failed to load.' }} onRetry={() => window.location.reload()} /></div>
  </AppLayout>
);

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/auth/callback', element: <AuthCallbackPage /> },
      { path: '/explore', element: <ExplorePage /> },
      { path: '/explore/:platform', element: <PlatformPage mode="demo" /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/platforms/:platform', element: <PlatformPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
export default router;
