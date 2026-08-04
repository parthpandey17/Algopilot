import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/apiClient.js';
import { setAccessToken, clearAccessToken, getAccessToken } from '../lib/authToken.js';

// Auth state for the whole app. On mount it silently re-establishes a session from the
// httpOnly refresh cookie (survives reloads without storing tokens in JS-readable state).
// status: 'loading' -> 'authed' | 'guest'.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');

  const loadMe = useCallback(async () => {
    const me = await api.get('/me');
    setUser(me);
    setStatus('authed');
    return me;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        // If we already hold a token (e.g. after OAuth callback), use it; else refresh.
        if (getAccessToken() || (await api.refresh())) { await loadMe(); return; }
      } catch { /* fall through to guest */ }
      setStatus('guest');
    })();
  }, [loadMe]);

  const login = useCallback(async (email, password) => {
    const { user: u, accessToken } = await api.post('/auth/login', { email, password });
    setAccessToken(accessToken);
    setUser(u); setStatus('authed');
    return u;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { user: u, accessToken } = await api.post('/auth/register', { name, email, password });
    setAccessToken(accessToken);
    setUser(u); setStatus('authed');
    return u;
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    clearAccessToken();
    setUser(null); setStatus('guest');
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, isAuthed: status === 'authed', login, register, logout, loadMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
