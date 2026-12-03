import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage, fieldErrors } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Input, Textarea } from '../components/ui/Field';
import { Spinner } from '../components/ui/Feedback';
import Icon from '../components/ui/Icon';

// Answers describe how this site actually works.
const FAQ = [
  ['How do appointments work?', 'Choose an appointment type, date and time, and the pieces you would like to try. Your request holds that time while the atelier reviews it, and the team confirms it with you. You can see each request and its status in your account.'],
  ['When do I pay for an order?', 'No card details are taken on the website. When you place an order it is recorded as pending; the atelier confirms it and contacts you to arrange payment.'],
  ['Can I cancel an order?', 'Yes, while it is still pending you can cancel it from the order page in your account. Once the atelier has started preparing it, send us a message instead.'],
  ['How do I choose my size?', 'Measure your bust, waist and hips and compare them with the size guide. Bridal sizes run smaller than everyday sizes, and a fitting appointment is the surest way to get it right.'],
  ['What is the Bridal Studio?', 'A private space in your account where you save pieces and put together looks: a gown with a veil, accessories and a robe. You can bring a saved look to an appointment.'],
  ['How are gowns recommended?', 'The Find my gown questionnaire scores each available gown against your answers, such as silhouette, neckline, fabric, style and budget, and lists the reasons for every match. It uses the details written for each gown and nothing else.'],
];

export default function Contact() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle');
  const [serverError, setServerError] = useState('');
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter an email address like name@example.com.';
    if (form.message.trim().length < 10) er.message = 'Write a little more so we can help (at least 10 characters).';
    setErrors(er);
    if (Object.keys(er).length) return;
    setState('sending');
    setServerError('');
    try {
      await api.post('/contact', form);
      setState('sent');
    } catch (err) {
      setErrors(fieldErrors(err));
      setServerError(errorMessage(err));
      setState('idle');
    }
  };

  return (
    <div className="container-atelier pb-10">
      <header className="border-b hairline pb-10 pt-10 md:pt-14">
        <h1 className="text-5xl md:text-7xl">Contact the atelier</h1>
        <p className="mt-4 max-w-xl text-lg text-mute">Questions about a gown, an order or an appointment. Send a message and the team will reply by email.</p>
      </header>

      <div className="grid gap-14 pt-12 lg:grid-cols-12">
        <section aria-labelledby="form-title" className="lg:col-span-7">
          <h2 id="form-title" className="text-4xl">Send a message</h2>
          {state === 'sent' ? (
            <div className="mt-8 border border-olive bg-olive-soft p-6" role="status">
              <p className="font-display text-3xl">Message sent</p>
              <p className="mt-2 text-sm text-olive-ink">Thank you, {form.name.split(' ')[0]}. The atelier will reply to {form.email}.</p>
              <button type="button" className="link-underline mt-4 text-sm" onClick={() => { setForm((f) => ({ ...f, subject: '', message: '' })); setState('idle'); }}>Send another message</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-8 grid gap-5 sm:grid-cols-2">
              <Input label="Name" value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" />
              <Input label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" />
              <Input label="Subject" optional value={form.subject} onChange={set('subject')} error={errors.subject} className="sm:col-span-2" />
              <Textarea label="Message" rows={6} value={form.message} onChange={set('message')} error={errors.message} maxLength={5000} className="sm:col-span-2" />
              {serverError && <p className="field-error sm:col-span-2" role="alert">{serverError}</p>}
              <div className="sm:col-span-2">
                <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' && <Spinner label="Sending" />} Send message</button>
              </div>
            </form>
          )}
        </section>

        <aside className="space-y-6 lg:col-span-5">
          <div className="bg-espresso p-8 text-ivory">
            <Icon name="calendar" size={28} className="text-gold" />
            <p className="mt-4 font-display text-3xl">Prefer to talk in person?</p>
            <p className="mt-2 text-sm text-champagne">Book a private appointment to try gowns, accessories or alterations.</p>
            <Link to="/appointments" className="btn btn-light btn-sm mt-6">Book an appointment</Link>
          </div>
          <div className="border hairline bg-white p-8">
            <Icon name="ruler" size={26} className="text-gold-ink" />
            <p className="mt-4 font-display text-2xl">Not sure of your size?</p>
            <Link to="/size-guide" className="link-underline mt-2 inline-block text-sm">Read the size guide</Link>
          </div>
        </aside>
      </div>

      <section aria-labelledby="faq-title" className="mt-20 border-t hairline pt-12">
        <h2 id="faq-title" className="text-4xl md:text-5xl">Questions brides ask</h2>
        <div className="mt-8 divide-y divide-line border-y hairline">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-2xl [&::-webkit-details-marker]:hidden">
                {q}
                <Icon name="plus" size={18} className="shrink-0 transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="max-w-3xl pb-5 text-espresso-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
