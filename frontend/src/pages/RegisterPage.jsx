import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ApiError } from '../lib/apiClient.js';
import { Card, CardBody } from '../components/ui/Card.jsx';
import Field, { Input } from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';

// Client-side hints mirror the backend rules (≥8 chars, a letter + a digit) so people
// fix issues before submitting; the server stays the source of truth.
export default function RegisterPage() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const pwOk = form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /[0-9]/.test(form.password);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!pwOk) { setError('Password needs at least 8 characters, including a letter and a number.'); return; }
    setBusy(true);
    try { await register(form.name, form.email, form.password); nav('/dashboard', { replace: true }); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Could not create the account. Try again.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-sm py-10 animate-fade-in">
      <h1 className="font-display text-2xl font-semibold">Create your account</h1>
      <p className="mt-1 text-sm text-muted">Start analyzing your competitive-programming profiles.</p>
      <Card className="mt-6">
        <CardBody>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Field label="Name" id="name">
              <Input id="name" value={form.name} onChange={set('name')} autoComplete="name" required />
            </Field>
            <Field label="Email" id="email">
              <Input id="email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
            </Field>
            <Field label="Password" id="password" hint="At least 8 characters, with a letter and a number.">
              <Input id="password" type="password" value={form.password} onChange={set('password')} autoComplete="new-password" required />
            </Field>
            {error && <p className="text-sm text-weak" role="alert">{error}</p>}
            <Button type="submit" className="w-full" loading={busy}>Create account</Button>
          </form>
        </CardBody>
      </Card>
      <p className="mt-4 text-center text-sm text-muted">
        Already have an account? <Link to="/login" className="font-medium text-brand">Sign in</Link>
      </p>
    </div>
  );
}
