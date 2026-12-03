import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api, { errorMessage, fieldErrors } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Input, PasswordInput } from '../../components/ui/Field';
import { Spinner } from '../../components/ui/Feedback';
import AuthShell from './AuthShell';

export default function Register() {
  const { login, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/account';
  const [form, setForm] = useState({ name: '', email: '', contact_number: '', password: '', password_confirmation: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isLoggedIn && !busy) return <Navigate to={from} replace />;
  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Enter your name.';
    if (form.password.length < 8) er.password = 'Use at least 8 characters.';
    if (form.password !== form.password_confirmation) er.password_confirmation = 'The passwords don’t match.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/register', form);
      login(data.access_token, data.user);
      navigate(from, { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" intro="Save gowns, build looks in your Bridal Studio and follow your journey to the aisle." image="pp-4.jpg">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Input label="Full name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <Input label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Input label="Mobile number" optional type="tel" autoComplete="tel" value={form.contact_number} onChange={set('contact_number')} error={errors.contact_number} />
        <PasswordInput label="Password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="At least 8 characters." />
        <PasswordInput label="Confirm password" autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} error={errors.password_confirmation} />
        {error && !Object.keys(errors).some((k) => errors[k]) && <p className="bg-danger-soft p-3 text-sm text-danger" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner label="Creating account" />} Create account</button>
      </form>
      <p className="mt-8 border-t hairline pt-6 text-sm text-mute">
        Already have an account? <Link to="/login" state={location.state} className="link-underline text-espresso">Sign in</Link>
      </p>
    </AuthShell>
  );
}
