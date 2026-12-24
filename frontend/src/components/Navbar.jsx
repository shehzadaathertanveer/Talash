import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { initials } from '../utils/format.js';

const navLinkClass = ({ isActive }) =>
  `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-white/10 text-lime-200' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
  }`;

const mobileLinkClass = ({ isActive }) =>
  `flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
    isActive
      ? 'bg-lime-300/10 text-lime-200'
      : 'text-zinc-300 hover:bg-white/5 hover:text-white'
  }`;

const Navbar = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-zinc-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to="/"
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-2.5"
          aria-label="TALASH home"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-300 text-zinc-950 shadow-[0_0_30px_-6px] shadow-lime-300/60">
            <Search size={19} strokeWidth={2.6} aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            TALASH<span className="text-lime-300">.</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            <Compass size={15} aria-hidden="true" /> Explore
          </NavLink>
          <NavLink to="/places/new" className={navLinkClass}>
            <Plus size={15} aria-hidden="true" /> Add place
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={navLinkClass}>
              <LayoutDashboard size={15} aria-hidden="true" /> Dashboard
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-xl bg-white/10" />
          ) : user ? (
            <>
              <span className="hidden items-center gap-2 text-sm text-zinc-300 sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-lime-300/15 text-xs font-bold text-lime-200">
                  {initials(user.name)}
                </span>
                <span className="max-w-28 hidden truncate lg:inline">{user.name.split(' ')[0]}</span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100 md:inline-flex"
              >
                <LogOut size={15} aria-hidden="true" /> Log out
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
                className="rounded-lg bg-lime-300 px-3.5 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-lime-200"
              >
                Join now
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/5 text-zinc-200 transition hover:bg-white/10 md:hidden"
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile / tablet menu */}
      {menuOpen && (
        <div
          id="mobile-menu"
          className="animate-fade-up border-t border-white/10 bg-zinc-950/95 px-4 pt-3 pb-5 backdrop-blur-xl md:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <NavLink to="/" end className={mobileLinkClass} onClick={closeMenu}>
              <Compass size={17} aria-hidden="true" /> Explore nearby
            </NavLink>
            <NavLink to="/places/new" className={mobileLinkClass} onClick={closeMenu}>
              <Plus size={17} aria-hidden="true" /> Add a place
            </NavLink>
            {user && (
              <NavLink to="/dashboard" className={mobileLinkClass} onClick={closeMenu}>
                <LayoutDashboard size={17} aria-hidden="true" /> My dashboard
              </NavLink>
            )}
          </nav>

          {user && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime-300/15 text-xs font-bold text-lime-200">
                  {initials(user.name)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-zinc-100">
                    {user.name}
                  </span>
                  <span className="block truncate text-xs text-zinc-500">{user.email}</span>
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                <LogOut size={14} aria-hidden="true" /> Log out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
