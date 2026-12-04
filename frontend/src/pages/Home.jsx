import { useState } from 'react';
import { Link } from 'react-router-dom';
import useApi from '../lib/useApi';
import ProductImage from '../components/ui/ProductImage';
import ProductCard, { ProductCardSkeleton } from '../components/product/ProductCard';
import { CATEGORY_LABELS, STYLE_LABELS, displayName, formatPrice } from '../lib/format';

const STYLE_STORIES = {
  romantic: { image: 'pp-7.jpg', line: 'Lace that floats, soft shoulders, a skirt you can dance in.' },
  minimalist: { image: 'p-5.webp', line: 'Clean satin, sculpted lines, one confident detail.' },
  classic: { image: 'p-2.jpg', line: 'High necks, long sleeves and lace that has outlived trends.' },
  royal: { image: 'd4.jpg', line: 'Ballgown volume, crystal and a cathedral-length entrance.' },
  bohemian: { image: 'pp-3.jpg', line: 'Light layers, flutter sleeves, made for gardens and open air.' },
};

const CATEGORY_IMAGES = { dresses: 'pp-7.jpg', veils: 'v2.jpg', accessories: 'a6.jpg', robes: 'r1.jpg' };

const EXPERIENCE = [
  ['Discover your style', 'Answer a few questions about your day and what you love.'],
  ['Explore your recommendations', 'See gowns matched to your answers, with the reasons spelled out.'],
  ['Create your bridal look', 'Pair a gown with a veil, accessories and a robe in your studio.'],
  ['Schedule a fitting', 'Bring your saved pieces to a private appointment.'],
  ['Finalise your attire', 'Order with confidence once the fit is right.'],
];

const img = (name) => ({ image: name });

function TapeRule({ vertical = false, className = '' }) {
  const ticks = Array.from({ length: 41 });
  return (
    <div className={`pointer-events-none ${className}`} aria-hidden="true">
      <div className={`flex ${vertical ? 'h-full flex-col justify-between' : 'w-full justify-between'}`}>
        {ticks.map((_, i) => (
          <span
            key={i}
            className={vertical
              ? `block h-px ${i % 10 === 0 ? 'w-4 bg-espresso' : i % 5 === 0 ? 'w-2.5 bg-gold-ink' : 'w-1.5 bg-gold'}`
              : `block w-px ${i % 10 === 0 ? 'h-4 bg-espresso' : i % 5 === 0 ? 'h-2.5 bg-gold-ink' : 'h-1.5 bg-gold'}`}
          />
        ))}
      </div>
    </div>
  );
}

function Hero({ heroProduct }) {
  return (
    <section className="relative overflow-hidden">
      <div className="container-atelier grid items-center gap-10 pb-16 pt-8 md:pb-24 md:pt-10 lg:grid-cols-12 lg:gap-6">
        <div className="relative z-10 lg:col-span-6 lg:pr-6">
          <h1 className="animate-rise font-display text-[3.1rem] font-light leading-[0.98] sm:text-6xl lg:text-[5.4rem] xl:text-[6.1rem]">
            Your love story begins with the perfect dress.
          </h1>
          <p className="mt-7 max-w-md text-lg leading-relaxed text-espresso-soft animate-rise [animation-delay:150ms]">
            Promise is a bridal atelier for gowns, veils, robes and the finishing pieces. Tell us about your day and we will help you find a dress that feels like yours.
          </p>
          <div className="mt-9 flex flex-wrap gap-3 animate-rise [animation-delay:280ms]">
            <Link to="/collections" className="btn btn-primary">Discover the collection</Link>
            <Link to="/find-my-gown" className="btn btn-outline">Find my dream gown</Link>
          </div>
          <div className="mt-14 hidden max-w-md lg:block animate-fade [animation-delay:600ms]">
            <TapeRule />
            {heroProduct && (
              <p className="mt-3 text-sm text-mute">
                Pictured:{' '}
                <Link to={`/product/${heroProduct.id}`} className="link-underline text-espresso">
                  {displayName(heroProduct.name)}
                </Link>
                , {formatPrice(heroProduct.price)}
              </p>
            )}
          </div>
        </div>

        <div className="relative lg:col-span-6">
          <div className="relative ml-auto w-[88%] sm:w-[78%] lg:w-[86%]">
            <div className="aspect-[2/3] overflow-hidden bg-champagne-soft animate-unveil">
              <img
                src="/img/w/p-1-960.webp"
                srcSet="/img/w/p-1-480.webp 480w, /img/w/p-1-960.webp 960w, /img/p-1.webp 1800w"
                sizes="(min-width: 1024px) 42vw, 80vw"
                alt="A bride in an off-shoulder lace ballgown with long sheer sleeves, standing in a garden at golden hour"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
            <TapeRule vertical className="absolute -left-7 bottom-0 top-0 hidden md:block" />
          </div>
          <div className="absolute -bottom-8 left-0 w-[38%] border-[6px] border-ivory sm:w-[32%] lg:-left-10 lg:bottom-16 animate-rise [animation-delay:500ms]">
            <ProductImage product={img('v1.jpg')} sizes="20vw" className="aspect-[3/4]" alt="Lace-edged veil scattered with faux pearls" eager />
          </div>
        </div>
      </div>
    </section>
  );
}

function CollectionsSection({ facets }) {
  const counts = facets?.categories || {};
  const tile = (key, cls, aspect, sizes) => (
    <Link to={`/collections?category=${key}`} className={`group block ${cls}`}>
      <div className={`relative overflow-hidden ${aspect}`}>
        <ProductImage product={img(CATEGORY_IMAGES[key])} sizes={sizes} alt="" className="h-full w-full" imgClassName="transition-transform duration-[1400ms] group-hover:scale-[1.04]" />
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4 border-b hairline pb-3">
        <h3 className="text-3xl md:text-4xl">{CATEGORY_LABELS[key]}</h3>
        {counts[key] != null && <span className="text-sm text-mute">{counts[key]} pieces</span>}
      </div>
    </Link>
  );
  return (
    <section aria-labelledby="collections-title" className="container-atelier py-16 md:py-28">
      <div className="grid gap-x-8 gap-y-14 md:grid-cols-12">
        <div className="md:col-span-5 md:pt-10">
          <h2 id="collections-title" className="text-5xl md:text-6xl">Explore the collections</h2>
          <p className="mt-5 max-w-sm text-mute">Four rooms of the atelier. Start with the gown, or begin with the piece you already know you want.</p>
          {tile('veils', 'mt-12 md:mt-16 md:w-[82%]', 'aspect-[4/5]', '(min-width: 768px) 32vw, 100vw')}
        </div>
        <div className="md:col-span-7">
          {tile('dresses', '', 'aspect-[4/5]', '(min-width: 768px) 55vw, 100vw')}
        </div>
        <div className="md:col-span-4 md:col-start-2 md:mt-24">
          {tile('accessories', '', 'aspect-square', '(min-width: 768px) 30vw, 100vw')}
        </div>
        <div className="md:col-span-5 md:col-start-7">
          {tile('robes', '', 'aspect-[3/4]', '(min-width: 768px) 38vw, 100vw')}
        </div>
      </div>
    </section>
  );
}

function StyleSection() {
  const [active, setActive] = useState('romantic');
  const story = STYLE_STORIES[active];
  return (
    <section aria-labelledby="style-title" className="grain border-y hairline bg-champagne-soft/60 py-16 md:py-28">
      <div className="container-atelier grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 id="style-title" className="text-5xl md:text-6xl">Discover your bridal style</h2>
          <p className="mt-5 max-w-md text-mute">Five ways brides tend to describe themselves. Choose the one that sounds like you to see the gowns that share it.</p>
          <ul className="mt-10 border-t border-espresso/20" role="list">
            {Object.entries(STYLE_LABELS).map(([key, label]) => (
              <li key={key} className="border-b border-espresso/20">
                <Link
                  to={`/collections?category=dresses&style=${key}`}
                  onMouseEnter={() => setActive(key)}
                  onFocus={() => setActive(key)}
                  className="group flex items-baseline justify-between gap-6 py-5"
                >
                  <span className={`font-display text-3xl transition-all duration-300 md:text-[2.75rem] ${active === key ? 'translate-x-2 text-espresso' : 'text-espresso/55'}`}>
                    {label}
                  </span>
                  <span className={`hidden max-w-[16rem] text-right text-sm transition-opacity md:block ${active === key ? 'opacity-100' : 'opacity-0'}`}>{STYLE_STORIES[key].line}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm">
            Not sure yet? <Link to="/find-my-gown" className="link-underline">Take the gown questionnaire</Link> and we will suggest one.
          </p>
        </div>
        <div className="hidden lg:col-span-4 lg:col-start-9 lg:block">
          <div className="sticky top-32">
            <ProductImage key={active} product={img(story.image)} sizes="30vw" alt={`A gown in the ${STYLE_LABELS[active]} style`} className="aspect-[3/4] animate-fade" />
            <p className="tag-caption mt-3">{STYLE_LABELS[active]}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturedSection() {
  const { data, loading, error } = useApi('/products', { category: 'dresses', sort: 'price_desc' });
  const gowns = (data || []).filter((p) => p.in_stock).slice(0, 4);
  return (
    <section aria-labelledby="featured-title" className="container-atelier py-16 md:py-28">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <h2 id="featured-title" className="max-w-xl text-5xl md:text-6xl">Featured gowns</h2>
        <Link to="/collections?category=dresses" className="link-underline text-sm">See every gown</Link>
      </div>
      {error && <p className="mt-10 text-mute">The gowns couldn&apos;t load just now. Refresh the page to try again.</p>}
      <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
        {loading && [0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)}
        {gowns.map((p, i) => (
          <div key={p.id} className={i % 2 === 1 ? 'lg:mt-20' : ''}>
            <ProductCard product={p} sizes="(min-width: 1024px) 22vw, 50vw" caption={[p.silhouette, p.neckline].filter(Boolean).join(', ')} />
          </div>
        ))}
      </div>
    </section>
  );
}

function QuizBand() {
  return (
    <section aria-labelledby="quiz-title" className="bg-espresso text-ivory">
      <div className="container-atelier grid items-center gap-12 py-16 md:py-24 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h2 id="quiz-title" className="text-5xl text-ivory md:text-6xl">Find my dream gown</h2>
          <p className="mt-5 max-w-md text-lg text-champagne">
            Nine short questions about your venue, theme, silhouette, fabric, coverage and budget. You get a shortlist of real gowns from our rail, each with the reasons it suits you.
          </p>
          <Link to="/find-my-gown" className="btn btn-light mt-9">Start the questionnaire</Link>
        </div>
        <ol className="grid grid-cols-3 gap-px bg-white/15 lg:col-span-6" aria-label="What we ask about">
          {['Wedding date', 'Venue', 'Theme', 'Silhouette', 'Neckline', 'Fabric', 'Personal style', 'Coverage', 'Budget'].map((q, i) => (
            <li key={q} className="bg-espresso p-4 md:p-6">
              <span className="font-display text-2xl text-gold">{i + 1}</span>
              <span className="mt-2 block text-sm text-champagne">{q}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function LookSection() {
  const { data: gowns } = useApi('/products', { category: 'dresses', style: 'classic', in_stock: 1 });
  const gown = gowns?.[0];
  const { data: look } = useApi(gown ? `/products/${gown.id}/complete-the-look` : null);
  const pieces = look ? ['veils', 'accessories', 'robes'].map((k) => look[k]?.[0]?.product).filter(Boolean) : [];
  const total = gown ? pieces.reduce((s, p) => s + Number(p.price), Number(gown.price)) : 0;
  if (!gown || !pieces.length) return null;

  return (
    <section aria-labelledby="look-title" className="container-atelier py-16 md:py-28">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="look-title" className="text-5xl md:text-6xl">Complete your bridal look</h2>
          <p className="mt-5 text-mute">One look from the atelier: a gown, then the veil, jewellery and robe chosen to sit with it. Every gown page builds a look like this for you.</p>
          <dl className="mt-8 space-y-3 border-t hairline pt-6 text-sm">
            {[gown, ...pieces].map((p) => (
              <div key={p.id} className="flex justify-between gap-4">
                <dt><Link to={`/product/${p.id}`} className="link-underline">{displayName(p.name)}</Link></dt>
                <dd>{formatPrice(p.price)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 border-t hairline pt-3 font-medium">
              <dt>The full look</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>
          <Link to={`/product/${gown.id}`} className="btn btn-outline mt-8">Build this look</Link>
        </div>
        <div className="grid grid-cols-6 grid-rows-[auto_auto] gap-4 lg:col-span-8">
          <Link to={`/product/${gown.id}`} className="col-span-4 row-span-2">
            <ProductImage product={gown} sizes="(min-width: 1024px) 40vw, 66vw" className="aspect-[3/4] h-full" />
          </Link>
          {pieces.slice(0, 2).map((p) => (
            <Link key={p.id} to={`/product/${p.id}`} className="col-span-2">
              <ProductImage product={p} sizes="(min-width: 1024px) 18vw, 33vw" className="aspect-[3/4]" />
            </Link>
          ))}
          {pieces[2] && (
            <Link to={`/product/${pieces[2].id}`} className="col-span-3 col-start-3 -mt-2 lg:col-span-2 lg:col-start-5">
              <ProductImage product={pieces[2]} sizes="(min-width: 1024px) 18vw, 50vw" className="aspect-square" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function ExperienceSection() {
  return (
    <section aria-labelledby="experience-title" className="border-y hairline bg-white py-16 md:py-24">
      <div className="container-atelier">
        <h2 id="experience-title" className="max-w-2xl text-5xl md:text-6xl">The Promise experience</h2>
        <ol className="relative mt-14 grid gap-10 md:grid-cols-5 md:gap-6">
          <div className="absolute left-0 right-0 top-3 hidden border-t border-gold md:block" aria-hidden="true" />
          {EXPERIENCE.map(([title, text], i) => (
            <li key={title} className="relative border-l border-gold pl-6 md:border-l-0 md:pl-0 md:pt-10">
              <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-espresso md:left-0 md:top-2" aria-hidden="true" />
              <span className="font-display text-4xl text-gold-ink">{i + 1}</span>
              <h3 className="mt-2 text-2xl">{title}</h3>
              <p className="mt-2 text-sm text-mute">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ConsultationSection() {
  const { data: options } = useApi('/reservations/options');
  return (
    <section aria-labelledby="consult-title" className="container-atelier py-16 md:py-28">
      <div className="grid items-center gap-12 lg:grid-cols-12">
        <div className="relative lg:col-span-6">
          <ProductImage product={img('r3.jpg')} sizes="(min-width: 1024px) 45vw, 100vw" alt="A bridal robe with a cathedral-length train of fabric rosettes" className="aspect-[4/5] w-[85%]" />
          <ProductImage product={img('v6.jpg')} sizes="25vw" alt="A cathedral veil with a scalloped lace border" className="absolute -bottom-10 right-0 aspect-[3/4] w-[42%] border-[6px] border-ivory" />
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <h2 id="consult-title" className="text-5xl md:text-6xl">A private bridal consultation</h2>
          <p className="mt-5 text-lg text-mute">Choose a time, tell us which pieces you would like to try, and bring up to five guests. Every request is reviewed and confirmed by the atelier.</p>
          {options?.types && (
            <ul className="mt-8 divide-y divide-line border-y hairline">
              {options.types.map((t) => (
                <li key={t} className="py-3 font-display text-2xl">{t}</li>
              ))}
            </ul>
          )}
          <Link to="/appointments" className="btn btn-primary mt-9">Book an appointment</Link>
        </div>
      </div>
    </section>
  );
}

function StoriesSection() {
  const frames = [
    ['d9.jpg', 'Cathedral Empress Gown', 'row-span-2'],
    ['v4.jpg', 'Celestial veil', ''],
    ['a9.jpg', 'Silver Laurel half-halo', ''],
    ['p-3.webp', 'Classic Wedding Dress', 'row-span-2'],
    ['r5.jpg', 'Old Hollywood Glamour robe', ''],
    ['v10.jpg', 'Wildflower veil', ''],
  ];
  return (
    <section aria-labelledby="stories-title" className="container-atelier pb-8 pt-16 md:pt-24">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2 id="stories-title" className="text-5xl md:text-6xl">Bridal stories</h2>
        <p className="max-w-sm text-mute">An editorial look at pieces from the atelier, photographed as they are worn.</p>
      </div>
      <div className="mt-12 grid auto-rows-[11rem] grid-cols-2 gap-4 md:auto-rows-[15rem] md:grid-cols-4">
        {frames.map(([file, caption, span]) => (
          <figure key={file} className={`relative overflow-hidden ${span}`}>
            <ProductImage product={img(file)} sizes="(min-width: 768px) 25vw, 50vw" alt={caption} className="h-full w-full" />
            <figcaption className="absolute bottom-0 left-0 bg-ivory/90 px-3 py-1.5 font-display text-base italic">{caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const { data: facets } = useApi('/products/facets');
  const { data: heroMatches } = useApi('/products', { q: 'Timeless Grace' });
  const heroProduct = heroMatches?.find((p) => p.image === 'p-1.webp');

  return (
    <>
      <Hero heroProduct={heroProduct} />
      <CollectionsSection facets={facets} />
      <StyleSection />
      <FeaturedSection />
      <QuizBand />
      <LookSection />
      <ExperienceSection />
      <ConsultationSection />
      <StoriesSection />
    </>
  );
}
