import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from './states/Loading.jsx';

// Gate for authed routes. While the session bootstraps we show a skeleton (avoids a
// flash of the login page on reload). Guests are redirected to /login, remembering
// where they were headed.
export default function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <div className="py-10"><Loading /></div>;
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
