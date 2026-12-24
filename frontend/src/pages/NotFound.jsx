import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <section className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
    <span className="grid h-12 w-12 place-items-center rounded-lg border-[1.5px] border-ink/20 bg-cream text-ink-soft">
      <Compass size={22} aria-hidden="true" />
    </span>
    <p className="mt-5 font-display text-7xl leading-none font-extrabold tracking-tight text-vermilion sm:text-8xl">
      404
    </p>
    <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
      This page got lost on the map
    </h1>
    <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
      The page you are looking for doesn&apos;t exist or may have been moved. Let&apos;s get you
      back to finding places nearby.
    </p>
    <Link to="/" className="btn-primary mt-8">
      Back to explore
    </Link>
  </section>
);

export default NotFound;
