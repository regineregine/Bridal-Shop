import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage, fieldErrors } from '../lib/api';
import useApi from '../lib/useApi';
import useStepFocus from '../lib/useStepFocus';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { TapeMeasure, Spinner, StatusBadge, Skeleton } from '../components/ui/Feedback';
import { Input, Textarea, Select } from '../components/ui/Field';
import ProductImage from '../components/ui/ProductImage';
import Icon from '../components/ui/Icon';
import { RESERVATION_STATUS, displayName, formatDate, formatPrice } from '../lib/format';

const STEPS = ['Appointment', 'Date and time', 'Pieces to try', 'Your details', 'Review'];
const TYPE_NOTES = {
  'Bridal Consultation': 'Try gowns and talk through your vision with a stylist.',
  'Bridesmaids Consultation': 'Dress your bridal party in a coordinated way.',
  'Accessories Styling': 'Veils, jewellery and hairpieces to finish a look.',
  Alterations: 'Adjust the fit of a gown you have already chosen.',
};
const MAX_PIECES = 5;
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Calendar({ options, value, onChange }) {
  const first = new Date(`${options.first_date}T00:00:00`);
  const [month, setMonth] = useState(() => (value ? new Date(`${value.slice(0, 7)}-01T00:00:00`) : new Date(first.getFullYear(), first.getMonth(), 1)));
  const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  const { data, loading } = useApi('/reservations/availability', { month: key });
  const lastDate = new Date(`${options.last_date}T00:00:00`);
  const canPrev = month > new Date(first.getFullYear(), first.getMonth(), 1);
  const canNext = new Date(month.getFullYear(), month.getMonth() + 1, 1) <= lastDate;

  const days = useMemo(() => {
    const start = new Date(month);
    const offset = (start.getDay() + 6) % 7; // Monday first
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  }, [month]);

  return (
    <div className="border hairline bg-white p-4 md:p-6">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} disabled={!canPrev} className="flex h-11 w-11 items-center justify-center disabled:opacity-25" aria-label="Previous month"><Icon name="chevronLeft" /></button>
        <h3 className="text-2xl" aria-live="polite">{month.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}</h3>
        <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} disabled={!canNext} className="flex h-11 w-11 items-center justify-center disabled:opacity-25" aria-label="Next month"><Icon name="chevronRight" /></button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-2xs text-mute" aria-hidden="true">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1" role="grid" aria-label="Choose a date">
        {days.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const k = ymd(d);
          const slots = data?.days?.[k];
          const open = slots ? Object.values(slots).reduce((a, b) => a + b, 0) : 0;
          const disabled = loading || !open;
          const selected = value === k;
          return (
            <button
              key={k}
              type="button"
              disabled={disabled}
              onClick={() => onChange(k)}
              aria-pressed={selected}
              aria-label={`${d.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}${disabled && !loading ? ', unavailable' : `, ${open} times open`}`}
              className={`flex aspect-square min-h-10 flex-col items-center justify-center text-sm transition-colors ${selected ? 'bg-espresso text-ivory' : disabled ? 'text-mute/40' : 'hover:bg-champagne-soft'}`}
            >
              {d.getDate()}
              {!disabled && !selected && <span className="mt-0.5 h-1 w-1 rounded-full bg-gold" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {loading && <p className="mt-3 text-xs text-mute">Checking availability…</p>}
    </div>
  );
}

function Slots({ date, value, onChange, options }) {
  const { data, loading } = useApi(date ? '/reservations/availability' : null, date ? { month: date.slice(0, 7) } : undefined);
  if (!date) return <p className="text-sm text-mute">Choose a date to see the open times.</p>;
  if (loading) return <Skeleton className="h-24" />;
  const slots = data?.days?.[date] || {};
  return (
    <fieldset>
      <legend className="text-sm font-medium">Times on {formatDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}</legend>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup">
        {options.time_slots.map((t) => (
          <button key={t} type="button" role="radio" aria-checked={value === t} className="chip" disabled={!slots[t]} onClick={() => onChange(t)}>
            {t}
            {!slots[t] && <span className="sr-only"> (booked)</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function History() {
  const { data, setData, loading } = useApi('/my/reservations');
  const cancel = async (r) => {
    if (!window.confirm(`Cancel your ${r.type} on ${formatDate(r.appointment_date)}?`)) return;
    try {
      const { data: updated } = await api.post(`/my/reservations/${r.id}/cancel`);
      setData((list) => list.map((x) => (x.id === r.id ? { ...x, ...updated } : x)));
      toast.success('Appointment cancelled');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  if (loading) return <Skeleton className="h-24" />;
  if (!data?.length) return <p className="text-sm text-mute">You haven&apos;t requested an appointment yet.</p>;
  return (
    <ul className="divide-y divide-line border-y hairline">
      {data.map((r) => (
        <li key={r.id} className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-2xl">{r.type}</p>
            <p className="text-sm text-mute">{formatDate(r.appointment_date, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })} at {r.appointment_time}, {r.guests} {r.guests === 1 ? 'person' : 'people'}</p>
            {r.products?.length > 0 && <p className="mt-1 text-xs text-mute">To try: {r.products.map((p) => displayName(p.name)).join(', ')}</p>}
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge tone={RESERVATION_STATUS[r.status]?.tone}>{RESERVATION_STATUS[r.status]?.label ?? r.status}</StatusBadge>
            {['pending', 'confirmed'].includes(r.status) && (
              <button type="button" onClick={() => cancel(r)} className="link-underline text-xs">Cancel</button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export { History as AppointmentHistory };

export default function Appointments() {
  const [params] = useSearchParams();
  const { user, isLoggedIn } = useAuth();
  const { products: favorites } = useFavorites();
  const { data: options, error: optionsError } = useApi('/reservations/options');
  const { data: looks } = useApi(isLoggedIn ? '/looks' : null);
  const [step, setStep] = useState(0);
  useStepFocus(step, 'step-title');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [pieces, setPieces] = useState([]);
  const [form, setForm] = useState({ type: '', appointment_date: '', appointment_time: '', guests: 1, notes: '', name: '', email: '', phone: '', bridal_look_id: null });

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name || '', email: f.email || user.email || '', phone: f.phone || user.contact_number || '' }));
  }, [user]);

  // Pre-fill from "Book a fitting" links.
  useEffect(() => {
    const productId = params.get('product');
    if (productId) {
      api.get(`/products/${productId}`).then((r) => setPieces((p) => (p.some((x) => x.id === r.data.id) ? p : [r.data, ...p].slice(0, MAX_PIECES)))).catch(() => {});
      setForm((f) => ({ ...f, type: f.type || 'Bridal Consultation' }));
    }
  }, [params]);
  useEffect(() => {
    const lookId = Number(params.get('look'));
    const look = looks?.find((l) => l.id === lookId);
    if (look) {
      setPieces(look.products.slice(0, MAX_PIECES));
      setForm((f) => ({ ...f, bridal_look_id: look.id, type: f.type || 'Bridal Consultation' }));
    }
  }, [params, looks]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const togglePiece = (p) => {
    setPieces((list) => {
      if (list.some((x) => x.id === p.id)) return list.filter((x) => x.id !== p.id);
      if (list.length >= MAX_PIECES) {
        toast(`You can bring up to ${MAX_PIECES} pieces to one appointment.`);
        return list;
      }
      return [...list, p];
    });
  };
  const chooseLook = (look) => {
    if (form.bridal_look_id === look.id) {
      set('bridal_look_id', null);
      return;
    }
    set('bridal_look_id', look.id);
    setPieces(look.products.slice(0, MAX_PIECES));
  };

  const validate = (s) => {
    const e = {};
    if (s === 0 && !form.type) e.type = 'Choose the kind of appointment.';
    if (s === 1 && !form.appointment_date) e.appointment_date = 'Choose a date.';
    if (s === 1 && form.appointment_date && !form.appointment_time) e.appointment_time = 'Choose a time.';
    if (s === 3) {
      if (!form.name.trim()) e.name = 'Enter your name.';
      if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter an email address like name@example.com.';
      if (form.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a phone number the atelier can reach you on.';
    }
    setErrors(e);
    return !Object.keys(e).length;
  };
  const next = () => validate(step) && setStep((s) => s + 1);

  const submit = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/reservations', { ...form, guests: Number(form.guests), product_ids: pieces.map((p) => p.id), bridal_look_id: form.bridal_look_id || undefined });
      setDone(data);
      window.scrollTo(0, 0);
    } catch (e) {
      const fe = fieldErrors(e);
      setErrors(fe);
      toast.error(errorMessage(e));
      if (fe.appointment_time || fe.appointment_date) setStep(1);
      else if (fe.name || fe.email || fe.phone) setStep(3);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="container-atelier py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="tag-caption">Request received</p>
          <h1 className="mt-3 text-5xl md:text-6xl">Your appointment request is in</h1>
          <p className="mt-5 text-lg text-mute">
            {done.type} on {formatDate(done.appointment_date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} at {done.appointment_time}. This time is held for you while the atelier reviews it; we will confirm by email or phone at {done.email}.
          </p>
          <div className="mt-6"><StatusBadge tone="gold">{RESERVATION_STATUS.pending.label}</StatusBadge></div>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            {isLoggedIn ? <Link to="/account?tab=appointments" className="btn btn-primary">See your appointments</Link> : <Link to="/register" className="btn btn-primary">Create an account to track it</Link>}
            <Link to="/collections" className="btn btn-outline">Keep browsing</Link>
          </div>
        </div>
      </div>
    );
  }

  const choices = [...favorites, ...(looks || []).flatMap((l) => l.products)].filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i);

  return (
    <div className="container-atelier pb-10">
      <div className="grid gap-12 pt-10 md:pt-14 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <h1 className="text-5xl md:text-7xl">Book an appointment</h1>
          <p className="mt-4 max-w-xl text-lg text-mute">A private appointment at the atelier. Requests are held while we review them, then confirmed by the team.</p>
          <TapeMeasure className="mt-10" steps={STEPS} current={step} onStep={setStep} />

          {optionsError && <p className="mt-10 text-danger">Appointment booking isn&apos;t available right now. Try again shortly.</p>}
          {!options && !optionsError && <Skeleton className="mt-10 h-64" />}

          {options && (
            <section className="mt-12" aria-labelledby="step-title">
              <h2 id="step-title" className="text-4xl">{['What would you like to book?', 'Choose a date and time', 'Which pieces would you like to try?', 'Your details', 'Check and send your request'][step]}</h2>

              {step === 0 && (
                <div className="mt-8 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Appointment type">
                  {options.types.map((t) => (
                    <button key={t} type="button" role="radio" aria-checked={form.type === t} onClick={() => set('type', t)} className={`border p-5 text-left transition-colors ${form.type === t ? 'border-espresso bg-white' : 'border-line hover:border-espresso'}`}>
                      <span className="block font-display text-2xl">{t}</span>
                      <span className="mt-1 block text-sm text-mute">{TYPE_NOTES[t]}</span>
                    </button>
                  ))}
                  {errors.type && <p className="field-error sm:col-span-2" role="alert">{errors.type}</p>}
                </div>
              )}

              {step === 1 && (
                <div className="mt-8 grid gap-8 md:grid-cols-2">
                  <div>
                    <Calendar options={options} value={form.appointment_date} onChange={(d) => { set('appointment_date', d); set('appointment_time', ''); }} />
                    {errors.appointment_date && <p className="field-error" role="alert">{errors.appointment_date}</p>}
                  </div>
                  <div>
                    <Slots date={form.appointment_date} value={form.appointment_time} onChange={(t) => set('appointment_time', t)} options={options} />
                    {errors.appointment_time && <p className="field-error" role="alert">{errors.appointment_time}</p>}
                    <p className="mt-6 text-xs text-mute">Dates from {formatDate(options.first_date)} to {formatDate(options.last_date)} can be requested.</p>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="mt-8 space-y-8">
                  <p className="text-sm text-mute">Optional. Choose up to {MAX_PIECES} pieces so the atelier can have them ready. {pieces.length} selected.</p>
                  {isLoggedIn && looks?.length > 0 && (
                    <div>
                      <h3 className="font-sans text-sm font-medium">Bring a saved look</h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {looks.map((l) => (
                          <button key={l.id} type="button" className="chip" aria-pressed={form.bridal_look_id === l.id} onClick={() => chooseLook(l)}>{l.name} ({l.products.length})</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {choices.length > 0 ? (
                    <div>
                      <h3 className="font-sans text-sm font-medium">{isLoggedIn ? 'Your saved pieces' : 'Pieces you chose'}</h3>
                      <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                        {[...pieces.filter((p) => !choices.some((c) => c.id === p.id)), ...choices].map((p) => {
                          const on = pieces.some((x) => x.id === p.id);
                          return (
                            <li key={p.id}>
                              <button type="button" onClick={() => togglePiece(p)} aria-pressed={on} className={`relative block w-full border text-left ${on ? 'border-espresso' : 'border-transparent'}`}>
                                <ProductImage product={p} sizes="140px" className="aspect-[3/4]" />
                                <span className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center border ${on ? 'border-espresso bg-espresso text-ivory' : 'border-line bg-ivory'}`}><Icon name={on ? 'check' : 'plus'} size={14} /></span>
                                <span className="block truncate p-2 text-xs">{displayName(p.name)}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : (
                    <p className="border hairline bg-white/60 p-5 text-sm text-mute">
                      {isLoggedIn ? 'Save pieces with the heart button and they will appear here.' : 'Sign in to choose from your saved pieces, or use "Book a fitting" on any product page.'}{' '}
                      You can also skip this step and decide at the appointment.
                    </p>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Input label="Full name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} autoComplete="name" className="sm:col-span-2" />
                  <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} autoComplete="email" />
                  <Input label="Phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} autoComplete="tel" placeholder="09XX XXX XXXX" />
                  <Select label="People attending, including you" value={form.guests} onChange={(e) => set('guests', e.target.value)} error={errors.guests}>
                    {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                  </Select>
                  <Textarea label="Notes for the atelier" optional value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={1000} placeholder="Your wedding date, venue, or anything we should prepare" className="sm:col-span-2" />
                </div>
              )}

              {step === 4 && (
                <dl className="mt-8 divide-y divide-line border-y hairline">
                  {[
                    ['Appointment', form.type, 0],
                    ['When', `${formatDate(form.appointment_date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} at ${form.appointment_time}`, 1],
                    ['Pieces', pieces.length ? pieces.map((p) => displayName(p.name)).join(', ') : 'None chosen, decide at the appointment', 2],
                    ['Contact', `${form.name}, ${form.email}, ${form.phone}`, 3],
                    ['People', form.guests, 3],
                    ['Notes', form.notes || 'None', 3],
                  ].map(([k, v, s]) => (
                    <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] gap-3 py-4 text-sm sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:gap-4">
                      <dt className="text-mute">{k}</dt>
                      <dd className="[overflow-wrap:anywhere]">{v}</dd>
                      <dd><button type="button" onClick={() => setStep(s)} className="link-underline text-xs">Change</button></dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-10 flex items-center justify-between border-t hairline pt-6">
                <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>Back</button>
                {step < 4 ? (
                  <button type="button" className="btn btn-primary" onClick={next}>Continue</button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={submit} disabled={submitting}>
                    {submitting && <Spinner label="Sending" />} Send request
                  </button>
                )}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4" aria-label="Appointment summary">
          <div className="border hairline bg-white p-6 lg:sticky lg:top-28">
            <h2 className="text-3xl">Your appointment</h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div><dt className="text-mute">Type</dt><dd>{form.type || 'Not chosen yet'}</dd></div>
              <div><dt className="text-mute">Date and time</dt><dd>{form.appointment_date ? `${formatDate(form.appointment_date)}${form.appointment_time ? `, ${form.appointment_time}` : ''}` : 'Not chosen yet'}</dd></div>
            </dl>
            {pieces.length > 0 && (
              <>
                <h3 className="mt-6 font-sans text-sm text-mute">Pieces to try</h3>
                <ul className="mt-3 space-y-3">
                  {pieces.map((p) => (
                    <li key={p.id} className="flex items-center gap-3">
                      <ProductImage product={p} sizes="48px" className="h-14 w-11 shrink-0" />
                      <span className="min-w-0 flex-1 truncate text-sm">{displayName(p.name)}</span>
                      <span className="text-xs text-mute">{formatPrice(p.price)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-6 border-t hairline pt-4 text-xs text-mute">A request holds your time until the atelier confirms or declines it.</p>
          </div>
        </aside>
      </div>

      {isLoggedIn && (
        <section aria-labelledby="history-title" className="mt-20 border-t hairline pt-12">
          <h2 id="history-title" className="text-4xl">Your appointment requests</h2>
          <div className="mt-6"><History /></div>
        </section>
      )}
    </div>
  );
}
