import { Link } from 'react-router-dom';

const YEAR = new Date().getFullYear();

const Footer = () => (
  <footer className="border-t border-white/10 bg-zinc-950">
    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-center text-sm text-zinc-500 sm:flex-row sm:px-6 sm:text-left">
      <div>
        <Link to="/" className="font-display font-bold tracking-tight text-zinc-300">
          TALASH<span className="text-lime-300">.</span>
        </Link>
        <p className="mt-1 text-xs text-zinc-500">Search less. Find what's nearby.</p>
      </div>
      <p className="max-w-md text-xs leading-relaxed text-zinc-500">
        Map tiles &copy; Esri &amp; OpenStreetMap contributors · Place data from OpenStreetMap ·
        Free &amp; open, no ads, no tracking. © {YEAR} TALASH
      </p>
    </div>
  </footer>
);

export default Footer;
