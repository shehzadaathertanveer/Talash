import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { getApiError } from '../services/api.js';

const Register = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  if (user) return <Navigate to={location.state?.from ?? '/dashboard'} replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate(location.state?.from ?? '/dashboard', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Unable to create your account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card border-t-[3px] border-t-vermilion p-6 sm:p-8">
      <p className="eyebrow">Join free</p>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Put your area on the map
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Create a free account to add places, import nearby shops and review what you try.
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
          <label className="label" htmlFor="name">
            Full name
          </label>
          <input
            id="name"
            autoComplete="name"
            className="input"
            placeholder="Ather Khan"
            value={form.name}
            onChange={update('name')}
          />
        </div>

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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              className="input"
              placeholder="Min. 8 characters"
              value={form.password}
              onChange={update('password')}
            />
          </div>
          <div>
            <label className="label" htmlFor="confirmPassword">
              Confirm
            </label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              className="input"
              placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={update('confirmPassword')}
            />
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-accent w-full">
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        Already have an account?{' '}
        <Link
          to="/login"
          state={location.state}
          className="font-semibold text-vermilion-dark underline decoration-vermilion/40 decoration-2 underline-offset-2 transition hover:text-ink"
        >
          Log in
        </Link>
      </p>
    </div>
  );
};

export default Register;
