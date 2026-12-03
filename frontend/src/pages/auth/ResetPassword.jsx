import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { errorMessage, fieldErrors } from '../../lib/api';
import { PasswordInput } from '../../components/ui/Field';
import { Spinner } from '../../components/ui/Feedback';
import AuthShell from './AuthShell';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const email = params.get('email');
  const [form, setForm] = useState({ password: '', password_confirmation: '' });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.password_confirmation) {
      setErrors({ password_confirmation: 'The passwords don’t match.' });
      return;
    }
    setState('sending');
    try {
      const { data } = await api.post('/reset-password', { token, email, ...form });
      setMessage(data.message);
      setState('done');
    } catch (err) {
      setErrors(fieldErrors(err));
      setMessage(errorMessage(err));
      setState('error');
    }
  };

  if (!token || !email) {
    return (
      <AuthShell title="This link is incomplete">
        <p className="text-mute">Open the link from your email again, or <Link to="/forgot-password" className="link-underline">request a new one</Link>.</p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" intro={`For ${email}`}>
      {state === 'done' ? (
        <div className="space-y-6">
          <p className="border border-olive bg-olive-soft p-5 text-sm text-olive-ink" role="status">{message}</p>
          <Link to="/login" className="btn btn-primary w-full">Sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          <PasswordInput label="New password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} hint="At least 8 characters." />
          <PasswordInput label="Confirm new password" autoComplete="new-password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} error={errors.password_confirmation} />
          {state === 'error' && !errors.password && <p className="bg-danger-soft p-3 text-sm text-danger" role="alert">{message}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={state === 'sending'}>{state === 'sending' && <Spinner />} Save new password</button>
        </form>
      )}
    </AuthShell>
  );
}
