import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { initials } from '../utils/format.js';
import { SearchIcon } from './Icons.jsx';

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-white/10 text-lime-200' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
  }`;

const Navbar = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-zinc-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="TALASH home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-300 text-zinc-950 shadow-[0_0_30px_-6px] shadow-lime-300/60">
            <SearchIcon className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            TALASH<span className="text-lime-300">.</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Explore
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-xl bg-white/10" />
          ) : user ? (
            <>
              <span className="hidden items-center gap-2 text-sm text-zinc-300 sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-lime-300/15 text-xs font-bold text-lime-200">
                  {initials(user.name)}
                </span>
                {user.name.split(' ')[0]}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-lime-300 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-lime-200"
              >
                Join now
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
