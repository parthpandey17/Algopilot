import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api, ApiError } from '../lib/apiClient.js';
import { Card, CardBody } from '../components/ui/Card.jsx';
import Field, { Input } from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const dest = loc.state?.from || '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null); setBusy(true);
    try { await login(email, password); nav(dest, { replace: true }); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Could not sign in. Try again.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-sm py-10 animate-fade-in">
      <h1 className="font-display text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted">Access your connected profiles and analytics.</p>
      <Card className="mt-6">
        <CardBody>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Email" id="email">
              <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label="Password" id="password">
              <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            {error && <p className="text-sm text-weak" role="alert">{error}</p>}
            <Button type="submit" className="w-full" loading={busy}>Sign in</Button>
          </form>
          <div className="my-4 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
          </div>
          <a href={`${api.base}/auth/google`} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line text-sm font-semibold hover:bg-subtle">
            Continue with Google
          </a>
        </CardBody>
      </Card>
      <p className="mt-4 text-center text-sm text-muted">
        New here? <Link to="/register" className="font-medium text-brand">Create an account</Link>
      </p>
    </div>
  );
}
