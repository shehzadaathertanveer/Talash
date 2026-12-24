import { Link } from 'react-router-dom';

const YEAR = new Date().getFullYear();

const Footer = () => (
  <footer className="border-t border-white/10 bg-zinc-950">
    <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-zinc-500 sm:flex-row sm:px-6">
      <Link to="/" className="font-display font-bold tracking-tight text-zinc-300">
        TALASH<span className="text-lime-300">.</span>
      </Link>
      <p>Search less. Find more. © {YEAR} TALASH</p>
    </div>
  </footer>
);

export default Footer;
