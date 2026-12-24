import { Link } from 'react-router-dom';

const NotFound = () => (
  <section className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
    <p className="font-display text-7xl font-extrabold tracking-tight text-gradient sm:text-8xl">404</p>
    <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
      This page got lost on the map
    </h1>
    <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
      The page you are looking for doesn't exist or may have been moved. Let's get you back to
      finding places nearby.
    </p>
    <Link to="/" className="btn-primary mt-8">
      Back to explore
    </Link>
  </section>
);

export default NotFound;
