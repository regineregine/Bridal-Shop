import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TapeMeasure, Spinner, EmptyState } from '../components/ui/Feedback';
import ProductImage from '../components/ui/ProductImage';
import FavoriteButton from '../components/product/FavoriteButton';
import AddToLookDialog from '../components/product/AddToLookDialog';
import { STYLE_LABELS, displayName, formatPrice } from '../lib/format';
import useStepFocus from '../lib/useStepFocus';

const NECKLINE_ART = {
  'Off-Shoulder': 'M4 14 Q20 22 36 14 M4 14 L4 34 M36 14 L36 34',
  Sweetheart: 'M6 12 Q13 6 20 16 Q27 6 34 12 M6 12 L6 34 M34 12 L34 34',
  'V-Neck': 'M10 6 L20 24 L30 6 M10 6 L6 34 M30 6 L34 34',
  'High Neck': 'M14 4 Q20 7 26 4 L26 10 Q20 12 14 10 Z M14 10 L6 34 M26 10 L34 34',
};

const STEPS = [
  {
    key: 'wedding_date',
    label: 'Date',
    question: 'When is the wedding?',
    help: 'Optional. It helps us plan fittings, and it starts your countdown if you save your answers.',
    type: 'date',
  },
  {
    key: 'venue',
    label: 'Venue',
    question: 'Where will you say your vows?',
    options: [
      ['church', 'Church', 'Aisles, altars and a long walk'],
      ['ballroom', 'Hotel or ballroom', 'Chandeliers and a grand entrance'],
      ['garden', 'Garden', 'Grass underfoot, flowers all around'],
      ['beach', 'Beach', 'Sand, sea air and warm light'],
      ['civil', 'Civil ceremony', 'Intimate and simply elegant'],
      ['destination', 'Destination', 'Travel, then celebrate somewhere new'],
    ],
  },
  {
    key: 'theme',
    label: 'Theme',
    question: 'Which theme is closest to your day?',
    options: [
      ['fairytale', 'Fairytale', 'Volume, sparkle, a little drama'],
      ['garden', 'Romantic garden', 'Florals, lace and softness'],
      ['modern', 'Modern', 'Clean lines and restraint'],
      ['vintage', 'Vintage', 'Heirloom details and old-world grace'],
      ['tropical', 'Tropical', 'Light fabrics for warm weather'],
    ],
  },
  {
    key: 'personal_style',
    label: 'Style',
    question: 'Which bride sounds most like you?',
    options: [
      ['romantic', STYLE_LABELS.romantic, 'Soft, dreamy, unashamedly sentimental', 'pp-7.jpg'],
      ['minimalist', STYLE_LABELS.minimalist, 'Less, but better', 'p-5.webp'],
      ['classic', STYLE_LABELS.classic, 'Elegant in any decade', 'p-2.jpg'],
      ['royal', STYLE_LABELS.royal, 'Made for a grand entrance', 'd4.jpg'],
      ['bohemian', STYLE_LABELS.bohemian, 'Free-spirited and light', 'pp-3.jpg'],
    ],
  },
  {
    key: 'silhouette',
    label: 'Silhouette',
    question: 'Which silhouette do you picture?',
    options: [
      ['Ball Gown', 'Ball gown', 'Fitted bodice, full skirt', 'p-1.webp'],
      ['A-Line', 'A-line', 'Gently flared from the waist', 'pp-7.jpg'],
      ['Mermaid', 'Mermaid', 'Fitted to the knee, then flared', 'p-3.webp'],
      ['Flowing', 'Soft and flowing', 'Light layers that move', 'pp-4.jpg'],
      ['any', 'Not sure yet', 'Show me every shape'],
    ],
  },
  {
    key: 'neckline',
    label: 'Neckline',
    question: 'And the neckline?',
    options: [
      ['Off-Shoulder', 'Off-shoulder', 'Sits below the shoulders'],
      ['Sweetheart', 'Sweetheart', 'A softly curved heart shape'],
      ['V-Neck', 'V-neck', 'Lengthens the neckline'],
      ['High Neck', 'High neck', 'Covered or illusion to the collar'],
      ['any', 'No preference', 'Surprise me'],
    ],
  },
  {
    key: 'fabrics',
    label: 'Fabric',
    question: 'Which fabrics do you love?',
    help: 'Choose as many as you like.',
    multi: true,
    options: [
      ['Satin', 'Satin', 'Smooth, with a soft sheen'],
      ['Lace', 'Lace', 'Textured, romantic, timeless'],
      ['Tulle', 'Tulle', 'Airy layers, sometimes with sparkle'],
      ['Chiffon', 'Chiffon', 'Weightless and fluid'],
    ],
  },
  {
    key: 'coverage',
    label: 'Coverage',
    question: 'How much coverage feels right?',
    options: [
      ['minimal', 'Minimal', 'Strapless or fine straps'],
      ['moderate', 'Moderate', 'Off-shoulder or cold-shoulder sleeves'],
      ['full', 'Full', 'Long sleeves or a high neck'],
      ['any', 'No preference', 'Open to anything'],
    ],
  },
  {
    key: 'budget',
    label: 'Budget',
    question: 'What is your budget for the gown?',
    options: [
      ['under_50k', 'Under ₱50,000', ''],
      ['50k_80k', '₱50,000 to ₱80,000', ''],
      ['80k_100k', '₱80,000 to ₱100,000', ''],
      ['over_100k', 'Over ₱100,000', ''],
      ['no_limit', 'Flexible', 'Show me everything'],
    ],
  },
];

const STORAGE = 'promise_quiz';
const today = new Date().toISOString().slice(0, 10);

function OptionTile({ option, selected, onSelect, multi, stepKey }) {
  const [value, title, desc, image] = option;
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={() => onSelect(value)}
      className={`group relative flex h-full flex-col border text-left transition-colors ${selected ? 'border-espresso bg-white' : 'border-line bg-white/50 hover:border-espresso'}`}
    >
      {image && <ProductImage product={{ image }} sizes="(min-width: 1024px) 18vw, 45vw" alt="" className="aspect-[4/5] w-full" />}
      {stepKey === 'neckline' && NECKLINE_ART[value] && (
        <svg viewBox="0 0 40 36" className="mx-auto mt-6 h-16 w-16 text-espresso" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <path d={NECKLINE_ART[value]} />
        </svg>
      )}
      <span className="flex flex-1 flex-col p-4">
        <span className="font-display text-2xl leading-tight">{title}</span>
        {desc && <span className="mt-1 text-sm text-mute">{desc}</span>}
      </span>
      <span className={`absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full border ${selected ? 'border-espresso bg-espresso' : 'border-line bg-ivory'}`} aria-hidden="true">
        {selected && <span className="h-2 w-2 rounded-full bg-ivory" />}
      </span>
    </button>
  );
}

function Results({ result, answers, onEdit, onRestart, saved }) {
  const [lookFor, setLookFor] = useState(null);
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const summary = STEPS.map((s, i) => {
    const v = answers[s.key];
    if (!v || (Array.isArray(v) && !v.length)) return null;
    const text = s.type === 'date' ? new Date(`${v}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : [].concat(v).map((x) => s.options.find((o) => o[0] === x)?.[1] ?? x).join(', ');
    return { i, label: s.label, text };
  }).filter(Boolean);

  const card = ({ product, reasons, within_budget: within }, big) => (
    <article key={product.id} className={`grid gap-6 border-t hairline pt-8 ${big ? 'md:grid-cols-2' : 'sm:grid-cols-[12rem_1fr]'}`}>
      <Link to={`/product/${product.id}`} className="block">
        <ProductImage product={product} sizes={big ? '(min-width: 768px) 40vw, 100vw' : '12rem'} className="aspect-[3/4]" />
      </Link>
      <div className="flex flex-col">
        <h3 className="text-4xl">{displayName(product.name)}</h3>
        <p className="mt-2">{formatPrice(product.price)}{!within && <span className="ml-2 text-sm text-gold-ink">above your budget</span>}</p>
        <h4 className="mt-6 font-sans text-sm font-medium">Why it suits you</h4>
        <ul className="mt-2 space-y-1.5 text-sm text-espresso-soft">
          {reasons.length ? reasons.map((r) => (
            <li key={r} className="flex gap-2"><span className="mt-2 h-1 w-3 shrink-0 bg-gold" aria-hidden="true" />{r}</li>
          )) : <li>A close alternative from the atelier rail.</li>}
        </ul>
        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          <Link to={`/product/${product.id}`} className="btn btn-primary btn-sm">View gown</Link>
          <FavoriteButton product={product} withLabel className="btn btn-outline btn-sm" />
          <button type="button" className="btn btn-outline btn-sm" onClick={() => (isLoggedIn ? setLookFor(product) : navigate('/login', { state: { from: '/find-my-gown' } }))}>Add to a look</button>
          <Link to={`/appointments?product=${product.id}`} className="btn btn-ghost btn-sm">Book a fitting</Link>
        </div>
      </div>
    </article>
  );

  return (
    <div className="container-atelier pb-10">
      <div className="grid gap-10 border-b hairline pb-10 pt-10 md:pt-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-5xl md:text-7xl">{result.matches.length ? 'Your gown shortlist' : 'No exact match yet'}</h1>
          <p className="mt-4 max-w-xl text-lg text-mute">
            {result.matches.length
              ? `We compared your answers with all ${result.considered} gowns available now. Each gown earns points for every answer it matches, and the reasons are listed beside it.`
              : `None of the ${result.considered} gowns available now matches enough of your answers within your budget. The closest gowns are below, or change an answer to widen the search.`}
          </p>
          {saved && <p className="mt-3 text-sm text-olive-ink">Your answers are saved to your account.</p>}
          {!isLoggedIn && <p className="mt-3 text-sm text-mute"><Link to="/register" className="link-underline">Create an account</Link> to keep these answers and start your bridal journey.</p>}
        </div>
        <div className="lg:col-span-5">
          <h2 className="font-sans text-sm font-medium">Your answers</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {summary.map((s) => (
              <li key={s.label}>
                <button type="button" onClick={() => onEdit(s.i)} className="chip text-xs" aria-label={`Change ${s.label}: ${s.text}`}>
                  <span className="mr-1 text-mute">{s.label}:</span> {s.text}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={onRestart} className="link-underline mt-4 text-sm">Start again</button>
        </div>
      </div>

      <div className="mt-10 space-y-12">
        {result.matches.map((m, i) => card(m, i === 0))}
      </div>

      {result.alternatives.length > 0 && (
        <section className="mt-16">
          <h2 className="text-4xl">{result.matches.length ? 'Also worth a look' : 'The closest gowns'}</h2>
          <div className="mt-6 space-y-10">{result.alternatives.map((m) => card(m, false))}</div>
        </section>
      )}

      {!result.matches.length && !result.alternatives.length && (
        <EmptyState title="No gowns are available right now" action="Talk to the atelier" to="/contact" className="mt-10">
          Every gown is currently reserved. Send us a message and we will let you know when new gowns arrive.
        </EmptyState>
      )}
      <AddToLookDialog open={!!lookFor} onClose={() => setLookFor(null)} products={lookFor ? [lookFor] : []} />
    </div>
  );
}

export default function FindMyGown() {
  const { isLoggedIn } = useAuth();
  const [answers, setAnswers] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE) || '{}');
    } catch {
      return {};
    }
  });
  const [step, setStep] = useState(0);
  useStepFocus(step, 'question');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  // Signed-in customers pick up where they left off.
  useEffect(() => {
    if (!isLoggedIn) return;
    api.get('/style-profile').then((r) => {
      if (r.data.answers && !Object.keys(answers).length) setAnswers(r.data.answers);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  useEffect(() => sessionStorage.setItem(STORAGE, JSON.stringify(answers)), [answers]);

  const current = STEPS[step];
  const value = answers[current?.key];

  const select = (v) => {
    if (current.multi) {
      const list = answers[current.key] || [];
      setAnswers({ ...answers, [current.key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] });
    } else {
      setAnswers({ ...answers, [current.key]: v });
      if (step < STEPS.length - 1) setTimeout(() => setStep((s) => s + 1), 260);
    }
  };

  const finish = async () => {
    setBusy(true);
    const clean = Object.fromEntries(Object.entries(answers).filter(([, v]) => v && (!Array.isArray(v) || v.length)));
    try {
      const { data } = await api.post('/recommendations', clean);
      setResult(data);
      setSaved(false);
      if (isLoggedIn) {
        await api.put('/style-profile', clean);
        setSaved(true);
      }
      window.scrollTo(0, 0);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <Results
        result={result}
        answers={answers}
        saved={saved}
        onEdit={(i) => {
          setResult(null);
          setStep(i);
        }}
        onRestart={() => {
          setAnswers({});
          setResult(null);
          setStep(0);
        }}
      />
    );
  }

  const last = step === STEPS.length - 1;

  return (
    <div className="container-atelier pb-10 pt-8 md:pt-12">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between">
          <p className="font-display text-2xl italic text-gold-ink">Find my dream gown</p>
          <p className="text-sm text-mute">Question {step + 1} of {STEPS.length}</p>
        </div>
        <TapeMeasure className="mt-6" steps={STEPS.map((s) => s.label)} current={step} onStep={setStep} />

        <section className="mt-12 md:mt-16" aria-labelledby="question">
          <h1 id="question" className="text-4xl md:text-6xl" key={step}>{current.question}</h1>
          {current.help && <p className="mt-3 text-mute">{current.help}</p>}

          <div className="mt-10">
            {current.type === 'date' ? (
              <div className="max-w-sm">
                <label htmlFor="wedding-date" className="field-label">Wedding date</label>
                <input id="wedding-date" type="date" min={today} className="field-input" value={value || ''} onChange={(e) => setAnswers({ ...answers, wedding_date: e.target.value })} />
              </div>
            ) : (
              <div
                role={current.multi ? 'group' : 'radiogroup'}
                aria-labelledby="question"
                className={`grid gap-4 ${current.options.some((o) => o[3]) ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}
              >
                {current.options.map((o) => (
                  <OptionTile key={o[0]} option={o} stepKey={current.key} multi={current.multi} selected={current.multi ? (value || []).includes(o[0]) : value === o[0]} onSelect={select} />
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t hairline pt-6">
          <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>Back</button>
          <div className="flex gap-3">
            {!last && (
              <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s + 1)}>
                {value && (!Array.isArray(value) || value.length) ? 'Next' : 'Skip'}
              </button>
            )}
            {last ? (
              <button type="button" className="btn btn-primary" onClick={finish} disabled={busy}>
                {busy ? <Spinner label="Finding your gowns" /> : null} See my gowns
              </button>
            ) : (
              <button type="button" className="btn btn-outline" onClick={finish} disabled={busy || !Object.keys(answers).length}>
                See results now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
