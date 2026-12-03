import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Input } from '../components/ui/Field';

// The atelier's size chart (inches), unchanged from the original size guide.
const CHART = [
  ['2', 32.5, 25.5, 35.75],
  ['4', 33.5, 26.5, 36.75],
  ['6', 34.5, 27.5, 37.75],
  ['8', 35.5, 28.5, 38.75],
  ['10', 36.5, 29.5, 39.75],
  ['12', 38, 31, 41.25],
  ['14', 39.5, 32.5, 42.75],
  ['16', 41, 34, 44.25],
];
const CM = 2.54;
const MEASURES = [
  ['bust', 'Bust', 'Around the fullest part of your bust, tape level across your back. Wear the bra you plan to wear on the day.'],
  ['waist', 'Waist', 'Around your natural waist, the narrowest part of your torso, usually just above the navel.'],
  ['hips', 'Hips', 'Around the fullest part of your hips and seat, feet together.'],
];

function Figure({ active }) {
  const line = (key, y, w) => (
    <g key={key} className={`transition-opacity duration-300 ${!active || active === key ? 'opacity-100' : 'opacity-25'}`}>
      <ellipse cx="100" cy={y} rx={w} ry="7" fill="none" stroke="var(--color-gold-ink)" strokeWidth="1.4" strokeDasharray="4 3" />
      <text x={100 + w + 10} y={y + 4} className="fill-espresso font-sans" fontSize="11">{key[0].toUpperCase() + key.slice(1)}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 220 360" className="mx-auto h-auto w-full max-w-[16rem]" role="img" aria-label="Where to measure bust, waist and hips">
      <path d="M100 18 a16 16 0 1 1 0.1 0 M84 52 Q100 60 116 52 L138 74 Q130 100 126 110 Q122 125 120 140 Q118 150 130 182 Q138 205 128 230 L120 340 M80 340 L72 230 Q62 205 70 182 Q82 150 80 140 Q78 125 74 110 Q70 100 62 74 Z" fill="var(--color-champagne-soft)" stroke="var(--color-espresso)" strokeWidth="1" strokeLinejoin="round" />
      {line('bust', 104, 30)}
      {line('waist', 142, 22)}
      {line('hips', 188, 33)}
    </svg>
  );
}

export default function SizeGuide() {
  const [unit, setUnit] = useState('in');
  const [m, setM] = useState({ bust: '', waist: '', hips: '' });
  const [focus, setFocus] = useState(null);
  const f = (v) => (unit === 'in' ? v : Math.round(v * CM * 10) / 10);

  const result = useMemo(() => {
    const vals = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, parseFloat(v) / (unit === 'in' ? 1 : CM)]));
    if (Object.values(vals).some((v) => !v || Number.isNaN(v))) return null;
    // Use the size that fits your largest measurement; a gown can be taken in, not let out.
    const idx = (col, v) => CHART.findIndex((row) => row[col] >= v);
    const picks = [idx(1, vals.bust), idx(2, vals.waist), idx(3, vals.hips)];
    if (picks.includes(-1)) return { over: true };
    const size = CHART[Math.max(...picks)][0];
    const spread = Math.max(...picks) - Math.min(...picks);
    return { size, spread };
  }, [m, unit]);

  return (
    <div className="container-atelier pb-10">
      <header className="grid gap-6 border-b hairline pb-10 pt-10 md:pt-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-5xl md:text-7xl">Size guide</h1>
          <p className="mt-4 max-w-xl text-lg text-mute">Bridal sizes run smaller than everyday sizes, so go by your measurements rather than the size you usually buy.</p>
        </div>
        <div className="flex items-end lg:col-span-5 lg:justify-end">
          <div role="radiogroup" aria-label="Units" className="inline-flex border hairline">
            {[['in', 'Inches'], ['cm', 'Centimetres']].map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={unit === k} onClick={() => { setUnit(k); setM({ bust: '', waist: '', hips: '' }); }} className={`min-h-11 px-5 text-sm ${unit === k ? 'bg-espresso text-ivory' : ''}`}>{l}</button>
            ))}
          </div>
        </div>
      </header>

      <section aria-labelledby="measure-title" className="grid gap-12 py-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Figure active={focus} />
        </div>
        <div className="lg:col-span-8">
          <h2 id="measure-title" className="text-4xl">How to measure</h2>
          <p className="mt-2 text-sm text-mute">Use a soft tape, keep it snug but not tight, and ask someone to help if you can.</p>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {MEASURES.map(([k, label, text], i) => (
              <li key={k} className="border-t border-espresso pt-4" onMouseEnter={() => setFocus(k)} onMouseLeave={() => setFocus(null)}>
                <span className="font-display text-3xl text-gold-ink">{i + 1}</span>
                <h3 className="mt-1 text-2xl">{label}</h3>
                <p className="mt-2 text-sm text-espresso-soft">{text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-12 border hairline bg-white p-6 md:p-8">
            <h2 className="text-3xl">Find your size</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {MEASURES.map(([k, label]) => (
                <Input
                  key={k}
                  label={`${label} (${unit})`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.25"
                  value={m[k]}
                  onFocus={() => setFocus(k)}
                  onBlur={() => setFocus(null)}
                  onChange={(e) => setM({ ...m, [k]: e.target.value })}
                />
              ))}
            </div>
            <div className="mt-6 min-h-16" aria-live="polite">
              {result?.size && (
                <p className="text-lg">
                  Estimated size <span className="font-display text-4xl">{result.size}</span>
                  {result.spread >= 2 && <span className="mt-1 block text-sm text-mute">Your measurements fall across several sizes. Expect alterations, and a fitting is a good idea.</span>}
                </p>
              )}
              {result?.over && <p className="text-sm">Your measurements are beyond our standard chart. Book a fitting and the atelier will advise on made-to-measure options.</p>}
            </div>
            <p className="mt-2 text-xs text-mute">This is an estimate based on the chart below. Fabric, cut and the gown&apos;s structure all affect fit, so a professional fitting may still be needed.</p>
            <Link to="/appointments" className="btn btn-outline btn-sm mt-5">Book a fitting</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="chart-title" className="border-t hairline pt-12">
        <h2 id="chart-title" className="text-4xl">Size chart</h2>
        <p className="mt-2 text-sm text-mute">Body measurements in {unit === 'in' ? 'inches' : 'centimetres'}. Applies to gowns and robes.</p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-left">
            <thead>
              <tr className="border-b border-espresso text-sm">
                <th scope="col" className="py-3 font-medium">Size</th>
                <th scope="col" className="py-3 font-medium">Bust</th>
                <th scope="col" className="py-3 font-medium">Waist</th>
                <th scope="col" className="py-3 font-medium">Hips</th>
              </tr>
            </thead>
            <tbody>
              {CHART.map(([size, b, w, h]) => (
                <tr key={size} className={`border-b hairline ${result?.size === size ? 'bg-champagne-soft' : ''}`}>
                  <th scope="row" className="py-3 font-display text-2xl font-normal">{size}</th>
                  <td className="py-3">{f(b)}</td>
                  <td className="py-3">{f(w)}</td>
                  <td className="py-3">{f(h)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
