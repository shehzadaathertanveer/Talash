import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { getApiError } from '../services/api.js';

const Login = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  if (user) return <Navigate to={location.state?.from ?? '/dashboard'} replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(location.state?.from ?? '/dashboard', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Unable to log in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card border-t-[3px] border-t-vermilion p-6 sm:p-8">
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Log in to TALASH
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Add places, import nearby shops and write reviews for your neighbourhood.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-vermilion/30 bg-vermilion/10 px-4 py-3 text-sm text-vermilion-dark"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={form.email}
            onChange={update('email')}
          />
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="input"
            placeholder="••••••••"
            value={form.password}
            onChange={update('password')}
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-accent w-full">
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        New to TALASH?{' '}
        <Link
          to="/register"
          state={location.state}
          className="font-semibold text-vermilion-dark underline decoration-vermilion/40 decoration-2 underline-offset-2 transition hover:text-ink"
        >
          Create an account
        </Link>
      </p>

      <p className="mt-4 rounded-lg border border-dashed border-ink/25 bg-paper px-3 py-2 text-center text-xs text-ink-soft">
        Try the demo account:{' '}
        <button
          type="button"
          onClick={() => setForm({ email: 'demo@talash.app', password: 'talash1234' })}
          className="cursor-pointer font-mono text-[11px] font-medium text-vermilion-dark underline underline-offset-2 hover:text-ink"
        >
          demo@talash.app / talash1234
        </button>
      </p>
    </div>
  );
};

export default Login;
