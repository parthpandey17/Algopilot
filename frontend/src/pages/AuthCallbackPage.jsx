import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setAccessToken } from '../lib/authToken.js';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from '../components/states/Loading.jsx';
import ErrorState from '../components/states/ErrorState.jsx';

// Landing after Google OAuth: the backend redirects here with the access token in the
// URL hash (#access_token=...). We store it, load the user, and clean the URL.
export default function AuthCallbackPage() {
  const nav = useNavigate();
  const { loadMe } = useAuth();
  const [failed, setFailed] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = params.get('access_token');
    if (!token) { setFailed(true); return; }
    setAccessToken(token);
    window.history.replaceState(null, '', '/auth/callback'); // strip token from URL
    loadMe().then(() => nav('/dashboard', { replace: true })).catch(() => setFailed(true));
  }, [loadMe, nav]);

  if (failed) return <div className="py-10"><ErrorState error={{ message: 'Sign-in didn’t complete. Please try again.' }} onRetry={() => nav('/login')} /></div>;
  return <div className="py-16"><Loading rows={1} /></div>;
}
