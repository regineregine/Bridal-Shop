import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { API_ORIGIN, errorMessage, fieldErrors } from '../lib/api';
import useApi from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import { Input, PasswordInput, Select } from '../components/ui/Field';
import { Skeleton, Spinner, StatusBadge } from '../components/ui/Feedback';
import Icon from '../components/ui/Icon';
import { OrderList } from './Orders';
import { AppointmentHistory } from './Appointments';
import { RESERVATION_STATUS, formatDate } from '../lib/format';

const TABS = [
  ['journey', 'Bridal journey'],
  ['appointments', 'Appointments'],
  ['orders', 'Orders'],
  ['details', 'Account details'],
  ['address', 'Address'],
  ['password', 'Password'],
];

function Journey() {
  const { data, setData, loading } = useApi('/journey');
  const [busy, setBusy] = useState(false);
  if (loading || !data) return <Skeleton className="h-96" />;
  const pct = Math.round((data.completed / data.total) * 100);

  const toggle = async (key) => {
    setBusy(true);
    try {
      const { data: d } = await api.post(`/journey/${key}/toggle`);
      setData(d);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-10 xl:grid-cols-12">
      <div className="xl:col-span-7">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-4xl">My bridal journey</h2>
            <p className="mt-1 text-sm text-mute">{data.completed} of {data.total} steps complete. Steps complete themselves as you go.</p>
          </div>
          <p className="font-display text-5xl text-gold-ink">{pct}%</p>
        </div>
        <div className="mt-4 h-px bg-line" aria-hidden="true"><div className="h-px bg-espresso transition-all duration-700" style={{ width: `${pct}%` }} /></div>

        <ol className="mt-8">
          {data.milestones.map((m, i) => (
            <li key={m.key} className="relative grid grid-cols-[2.5rem_1fr] gap-4 pb-6 last:pb-0">
              {i < data.milestones.length - 1 && <span className={`absolute left-[1.2rem] top-9 bottom-0 w-px ${m.done ? 'bg-espresso' : 'bg-line'}`} aria-hidden="true" />}
              <span className={`flex h-10 w-10 items-center justify-center rounded-full border font-display text-lg ${m.done ? 'border-espresso bg-espresso text-ivory' : 'border-line bg-white'}`}>
                {m.done ? <Icon name="check" size={16} /> : i + 1}
              </span>
              <div className="pt-1.5">
                <p className={`text-lg ${m.done ? 'text-mute line-through decoration-gold' : ''}`}>{m.title}<span className="sr-only">{m.done ? ' (done)' : ' (to do)'}</span></p>
                {m.hint && !m.done && <p className="text-xs text-mute">{m.hint}</p>}
                <div className="mt-1 flex gap-4">
                  {!m.done && m.action && <Link to={m.action} className="link-underline text-xs">Do this now</Link>}
                  {m.manual && (
                    <button type="button" disabled={busy} onClick={() => toggle(m.key)} className="link-underline text-xs">
                      {m.done ? 'Mark as not done' : 'Mark as done'}
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-6 xl:col-span-5">
        <div className="bg-espresso p-6 text-ivory md:p-8">
          {data.days_to_go != null ? (
            <>
              <p className="font-display text-7xl font-light leading-none">{data.days_to_go}</p>
              <p className="mt-2 text-champagne">{data.days_to_go === 1 ? 'day' : 'days'} until {formatDate(data.wedding_date)}</p>
            </>
          ) : data.wedding_date ? (
            <p className="font-display text-3xl">Your wedding date, {formatDate(data.wedding_date)}, has passed. Congratulations.</p>
          ) : (
            <>
              <p className="font-display text-3xl">Add your wedding date to start a countdown.</p>
              <Link to="/account?tab=details" className="btn btn-light btn-sm mt-5">Add wedding date</Link>
            </>
          )}
        </div>
        {data.next && (
          <div className="border hairline bg-white p-6">
            <p className="text-sm text-mute">Recommended next step</p>
            <p className="mt-1 font-display text-3xl">{data.next.title}</p>
            {data.next.action && <Link to={data.next.action} className="btn btn-primary btn-sm mt-4">Continue</Link>}
            {data.next.hint && <p className="mt-2 text-xs text-mute">{data.next.hint}</p>}
          </div>
        )}
        <div className="border hairline bg-white p-6">
          <p className="text-sm text-mute">Upcoming appointments</p>
          {data.upcoming_appointments.length ? (
            <ul className="mt-3 space-y-3">
              {data.upcoming_appointments.map((r) => (
                <li key={r.id}>
                  <p className="font-display text-xl">{r.type}</p>
                  <p className="text-sm">{formatDate(r.appointment_date, { weekday: 'short', month: 'long', day: 'numeric' })} at {r.appointment_time}</p>
                  <div className="mt-1"><StatusBadge tone={RESERVATION_STATUS[r.status]?.tone}>{RESERVATION_STATUS[r.status]?.short}</StatusBadge></div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm">None booked. <Link to="/appointments" className="link-underline">Book an appointment</Link></p>
          )}
        </div>
        <div className="flex gap-3">
          <Link to="/studio" className="btn btn-outline btn-sm flex-1">Bridal Studio</Link>
          <Link to="/find-my-gown" className="btn btn-outline btn-sm flex-1">Gown questionnaire</Link>
        </div>
      </div>
    </div>
  );
}

function Details() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', contact_number: '', gender: '', date_of_birth: '', wedding_date: '', wedding_venue: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user) setForm({ name: user.name || '', email: user.email || '', contact_number: user.contact_number || '', gender: user.gender || '', date_of_birth: user.date_of_birth || '', wedding_date: user.wedding_date || '', wedding_venue: user.wedding_venue || '' });
  }, [user]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const body = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]));
      const { data } = await api.post('/user/profile', body);
      setUser(data.user);
      toast.success('Details saved');
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Choose a photo under 2 MB.');
      return;
    }
    const body = new FormData();
    body.append('name', user.name);
    body.append('email', user.email);
    if (user.contact_number) body.append('contact_number', user.contact_number);
    body.append('profile_img', file);
    try {
      const { data } = await api.post('/user/profile', body);
      setUser(data.user);
      toast.success('Photo updated');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <form onSubmit={save} className="max-w-2xl" noValidate>
      <h2 className="text-4xl">Account details</h2>
      <div className="mt-8 flex items-center gap-5">
        <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-champagne font-display text-3xl">
          {user?.profile_img ? <img src={`${API_ORIGIN}/storage/${user.profile_img}`} alt="" className="h-full w-full object-cover" /> : user?.name?.[0]}
        </span>
        <label className="btn btn-outline btn-sm cursor-pointer">
          {user?.profile_img ? 'Change photo' : 'Add a photo'}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={uploadPhoto} />
        </label>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Input label="Full name" value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" className="sm:col-span-2" />
        <Input label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" />
        <Input label="Mobile number" optional type="tel" value={form.contact_number} onChange={set('contact_number')} error={errors.contact_number} autoComplete="tel" />
        <Select label="Gender" optional value={form.gender} onChange={set('gender')} error={errors.gender}>
          <option value="">Prefer not to say</option>
          <option>Female</option><option>Male</option><option>Other</option>
        </Select>
        <Input label="Date of birth" optional type="date" value={form.date_of_birth} onChange={set('date_of_birth')} error={errors.date_of_birth} />
      </div>
      <h3 className="mt-12 text-3xl">Your wedding</h3>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Input label="Wedding date" optional type="date" value={form.wedding_date} onChange={set('wedding_date')} error={errors.wedding_date} hint="Starts your countdown." />
        <Input label="Venue" optional value={form.wedding_venue} onChange={set('wedding_venue')} error={errors.wedding_venue} placeholder="Church, garden, city…" />
      </div>
      <button type="submit" className="btn btn-primary mt-8" disabled={busy}>{busy && <Spinner />} Save details</button>
    </form>
  );
}

function Address() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ address: '', barangay: '', city: '', province: '', zip: '' });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user) setForm({ address: user.address || '', barangay: user.barangay || '', city: user.city || '', province: user.province || '', zip: user.zip || '' });
  }, [user]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/user/address', form);
      setUser(data.user);
      toast.success('Address saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={save} className="max-w-2xl">
      <h2 className="text-4xl">Saved address</h2>
      <p className="mt-2 text-sm text-mute">Used to fill in checkout for you.</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Input label="House number and street" value={form.address} onChange={set('address')} autoComplete="address-line1" className="sm:col-span-2" />
        <Input label="Barangay" value={form.barangay} onChange={set('barangay')} autoComplete="address-line2" />
        <Input label="City or municipality" value={form.city} onChange={set('city')} autoComplete="address-level2" />
        <Input label="Province" value={form.province} onChange={set('province')} autoComplete="address-level1" />
        <Input label="ZIP code" value={form.zip} onChange={set('zip')} autoComplete="postal-code" inputMode="numeric" />
      </div>
      <button type="submit" className="btn btn-primary mt-8" disabled={busy}>{busy && <Spinner />} Save address</button>
    </form>
  );
}

function Password() {
  const [form, setForm] = useState({ current_password: '', new_password: '', new_password_confirmation: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.new_password_confirmation) {
      setErrors({ new_password_confirmation: 'The new passwords don’t match.' });
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await api.post('/user/password', form);
      setForm({ current_password: '', new_password: '', new_password_confirmation: '' });
      toast.success('Password changed. Other devices have been signed out.');
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={save} className="max-w-md" noValidate>
      <h2 className="text-4xl">Change password</h2>
      <div className="mt-8 space-y-5">
        <PasswordInput label="Current password" value={form.current_password} onChange={set('current_password')} error={errors.current_password} autoComplete="current-password" />
        <PasswordInput label="New password" value={form.new_password} onChange={set('new_password')} error={errors.new_password} autoComplete="new-password" hint="At least 8 characters." />
        <PasswordInput label="Confirm new password" value={form.new_password_confirmation} onChange={set('new_password_confirmation')} error={errors.new_password_confirmation} autoComplete="new-password" />
      </div>
      <button type="submit" className="btn btn-primary mt-8" disabled={busy}>{busy && <Spinner />} Change password</button>
    </form>
  );
}

export default function Account() {
  const [params, setParams] = useSearchParams();
  const { user, logout } = useAuth();
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'journey';

  return (
    <div className="container-atelier pb-10">
      <header className="flex flex-col gap-4 border-b hairline pb-8 pt-10 md:flex-row md:items-end md:justify-between md:pt-14">
        <div>
          <p className="tag-caption">Welcome back</p>
          <h1 className="mt-1 text-5xl md:text-7xl">{user?.name?.split(' ')[0]}</h1>
        </div>
        <button type="button" onClick={logout} className="btn btn-ghost btn-sm self-start md:self-auto"><Icon name="logout" size={17} /> Sign out</button>
      </header>

      <div className="grid gap-10 pt-8 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Account sections" className="-mx-5 overflow-x-auto px-5 scrollbar-none lg:mx-0 lg:px-0">
          <ul className="flex gap-1 lg:flex-col">
            {TABS.map(([key, label]) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => setParams({ tab: key })}
                  aria-current={tab === key ? 'page' : undefined}
                  className={`whitespace-nowrap px-3 py-2.5 text-left text-sm transition-colors lg:w-full ${tab === key ? 'bg-espresso text-ivory' : 'hover:bg-champagne-soft'}`}
                >
                  {label}
                </button>
              </li>
            ))}
            <li><Link to="/studio" className="block whitespace-nowrap px-3 py-2.5 text-sm hover:bg-champagne-soft">Saved pieces and looks</Link></li>
          </ul>
        </nav>
        <section aria-label={TABS.find(([k]) => k === tab)[1]}>
          {tab === 'journey' && <Journey />}
          {tab === 'appointments' && (
            <>
              <div className="mb-6 flex items-end justify-between"><h2 className="text-4xl">Appointments</h2><Link to="/appointments" className="btn btn-outline btn-sm">Book an appointment</Link></div>
              <AppointmentHistory />
            </>
          )}
          {tab === 'orders' && (<><h2 className="mb-6 text-4xl">Orders</h2><OrderList /></>)}
          {tab === 'details' && <Details />}
          {tab === 'address' && <Address />}
          {tab === 'password' && <Password />}
        </section>
      </div>
    </div>
  );
}
