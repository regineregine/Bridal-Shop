import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api, { errorMessage, fieldErrors } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Input, PasswordInput } from '../../components/ui/Field';
import { Spinner } from '../../components/ui/Feedback';
import AuthShell from './AuthShell';

export default function Login() {
  const { login, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/account';
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isLoggedIn && !busy) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    try {
      const { data } = await api.post('/login', form);
      login(data.access_token, data.user);
      navigate(data.user.is_admin && from === '/account' ? '/admin' : from, { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" intro="Sign in to see your bridal journey, saved looks, orders and appointments.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Input label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} required />
        <PasswordInput autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} required />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="link-underline text-sm">Forgot your password?</Link>
        </div>
        {error && !Object.keys(errors).length && <p className="bg-danger-soft p-3 text-sm text-danger" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner label="Signing in" />} Sign in</button>
      </form>
      <p className="mt-8 border-t hairline pt-6 text-sm text-mute">
        New to Promise? <Link to="/register" state={location.state} className="link-underline text-espresso">Create an account</Link>
      </p>
    </AuthShell>
  );
}
