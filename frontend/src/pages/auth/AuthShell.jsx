import ProductImage from '../../components/ui/ProductImage';

/** Split-screen frame for sign-in pages: photograph on one side, the form on the other. */
export default function AuthShell({ title, intro, image = 'p-6.webp', children }) {
  return (
    <div className="grid min-h-[calc(100vh-5rem)] lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <ProductImage product={{ image }} alt="" sizes="50vw" eager className="absolute inset-0 h-full w-full" />
        <p className="absolute bottom-8 left-8 max-w-xs font-display text-3xl italic leading-snug text-ivory [text-shadow:0_1px_18px_rgb(0_0_0/0.45)]">
          Your love story, beautifully dressed.
        </p>
      </div>
      <div className="flex items-center justify-center px-5 py-12 md:px-10">
        <div className="w-full max-w-md">
          <h1 className="text-5xl md:text-6xl">{title}</h1>
          {intro && <p className="mt-3 text-mute">{intro}</p>}
          <div className="mt-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
