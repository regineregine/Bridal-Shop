import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../../lib/api';
import { Input } from '../../components/ui/Field';
import { Spinner } from '../../components/ui/Feedback';
import AuthShell from './AuthShell';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setState('sending');
    try {
      const { data } = await api.post('/forgot-password', { email });
      setMessage(data.message);
      setState('sent');
    } catch (err) {
      setMessage(errorMessage(err));
      setState('error');
    }
  };

  return (
    <AuthShell title="Reset your password" intro="Enter the email on your account and we will send you a link to choose a new password.">
      {state === 'sent' ? (
        <div className="border border-olive bg-olive-soft p-5 text-sm text-olive-ink" role="status">{message}</div>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          <Input label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={state === 'error' ? message : undefined} />
          <button type="submit" className="btn btn-primary w-full" disabled={state === 'sending' || !email}>{state === 'sending' && <Spinner />} Send reset link</button>
        </form>
      )}
      <p className="mt-8 text-sm"><Link to="/login" className="link-underline">Back to sign in</Link></p>
    </AuthShell>
  );
}
