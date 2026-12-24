import { Outlet } from 'react-router-dom';
import { Link } from 'react-router-dom';

const AuthLayout = () => (
  <div className="mx-auto grid min-h-[calc(100vh-11rem)] max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16 lg:py-16">
    <div className="hidden lg:block">
      <p className="eyebrow">Talash / Field notes</p>
      <p className="mt-4 font-display text-5xl leading-[1.02] font-bold tracking-tight text-ink">
        Every corner has a <em className="text-vermilion">place</em> worth finding.
      </p>
      <p className="mt-5 max-w-md text-sm leading-relaxed text-ink-soft">
        Log in to put the stalls, shops and clinics you love on the map, pull nearby places from
        OpenStreetMap and leave reviews that actually help your neighbours.
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.16em] text-ink-soft uppercase underline decoration-vermilion decoration-2 underline-offset-4 transition hover:text-ink"
      >
        Back to exploring
      </Link>
    </div>
    <div className="w-full">
      <Outlet />
    </div>
  </div>
);

export default AuthLayout;
