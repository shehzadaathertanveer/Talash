import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { initials } from '../utils/format.js';

const navLinkClass = ({ isActive }) =>
  `inline-flex items-center gap-1.5 border-b-2 px-3 py-2 font-mono text-[11px] font-medium tracking-[0.14em] uppercase transition ${
    isActive
      ? 'border-vermilion text-ink'
      : 'border-transparent text-ink-soft hover:border-ink/25 hover:text-ink'
  }`;

const mobileLinkClass = ({ isActive }) =>
  `flex items-center gap-2.5 rounded-md border px-3.5 py-3 text-sm font-medium transition ${
    isActive
      ? 'border-ink bg-ink text-paper'
      : 'border-transparent text-ink-soft hover:border-ink/20 hover:bg-sand hover:text-ink'
  }`;

const BrandMark = () => (
  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-ink text-cream shadow-[2px_2px_0_0_var(--color-vermilion)]">
    <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
      <path d="M12 1.5 14.5 9.5 22.5 12 14.5 14.5 12 22.5 9.5 14.5 1.5 12 9.5 9.5Z" />
    </svg>
  </span>
);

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
    <header className="sticky top-0 z-50 border-b-[1.5px] border-ink/15 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[4.5rem]">
        <Link
          to="/"
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-2.5"
          aria-label="TALASH home — Where your Talash ends"
        >
          <BrandMark />
          <span className="flex flex-col">
            <span className="font-display text-[1.35rem] leading-none font-extrabold tracking-tight text-ink">
              TALASH<span className="text-vermilion">.</span>
            </span>
            <span className="mt-1 hidden font-mono text-[8px] leading-none font-medium tracking-[0.2em] text-ink-mute uppercase sm:block">
              Where your Talash ends
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            <Compass size={13} aria-hidden="true" /> Explore
          </NavLink>
          <NavLink to="/places/new" className={navLinkClass}>
            <Plus size={13} aria-hidden="true" /> Add place
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={navLinkClass}>
              <LayoutDashboard size={13} aria-hidden="true" /> Dashboard
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-md bg-ink/10" />
          ) : user ? (
            <>
              <span className="hidden items-center gap-2 sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full border-[1.5px] border-ink bg-cream font-mono text-[11px] font-semibold text-ink">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-28 truncate text-sm font-medium text-ink-soft lg:inline">
                  {user.name.split(' ')[0]}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-sand hover:text-ink md:inline-flex"
              >
                <LogOut size={15} aria-hidden="true" /> Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-md px-2.5 py-2 font-mono text-[11px] font-medium tracking-[0.12em] text-ink-soft uppercase transition hover:text-ink sm:px-3"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-md border-[1.5px] border-ink bg-vermilion px-3.5 py-2 text-xs font-semibold text-cream shadow-[2px_2px_0_0_var(--color-ink)] transition hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0_0_var(--color-ink)]"
              >
                Join free
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="grid h-9 w-9 place-items-center rounded-md border-[1.5px] border-ink/25 bg-cream text-ink transition hover:border-ink md:hidden"
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile / tablet menu */}
      {menuOpen && (
        <div
          id="mobile-menu"
          className="animate-fade-up border-t-[1.5px] border-ink/15 bg-cream px-4 pt-3 pb-5 md:hidden"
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
            <div className="mt-4 flex items-center justify-between gap-3 rounded-md border-[1.5px] border-ink/15 bg-paper px-3.5 py-3">
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-cream font-mono text-[11px] font-semibold text-ink">
                  {initials(user.name)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {user.name}
                  </span>
                  <span className="block truncate text-xs text-ink-mute">{user.email}</span>
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border-[1.5px] border-ink/25 px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-ink hover:text-ink"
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
