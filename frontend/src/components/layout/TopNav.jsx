import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import Button from '../ui/Button.jsx';

const linkClass = ({ isActive }) =>
  `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink hover:bg-subtle'
  }`;

export default function TopNav() {
  const { isAuthed, user, logout, status } = useAuth();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <NavLink to="/" className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand font-display font-bold text-white">⌘</span>
          <span className="font-display text-[15px] font-semibold tracking-tight">profile<span className="text-muted">/</span>analyzer</span>
        </NavLink>

        <nav className="ml-4 hidden items-center gap-1 sm:flex">
          {isAuthed && <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>}
          <NavLink to="/explore" className={linkClass}>Explore demo</NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted hover:bg-subtle hover:text-ink"
          >
            {theme === 'dark' ? '☾' : '☀'}
          </button>
          {status === 'loading' ? null : isAuthed ? (
            <>
              <span className="hidden text-sm text-muted sm:inline">{user?.name || user?.email}</span>
              <Button variant="secondary" size="sm" onClick={async () => { await logout(); nav('/'); }}>Sign out</Button>
            </>
          ) : (
            <NavLink to="/login" className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-subtle">Sign in</NavLink>
          )}
        </div>
      </div>
    </header>
  );
}
