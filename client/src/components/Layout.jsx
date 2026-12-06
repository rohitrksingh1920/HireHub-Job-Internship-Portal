import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext';
import Icon from './Icon';

export const Brand = ({ light }) => (
  <Link to="/" className="flex items-center gap-2.5">
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-sun"><svg viewBox="0 0 32 32" className="h-5 w-5"><path d="M10 9v14M22 9v14M10 16h12" stroke="#14112b" strokeWidth="3.4" strokeLinecap="round" /></svg></span>
    <span className={`font-display text-xl font-extrabold ${light ? 'text-white' : 'text-ink-900'}`}>HireHub</span>
  </Link>
);

export function PublicLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const link = ({ isActive }) => `text-sm font-semibold ${isActive ? 'text-brand-600' : 'text-ink-500 hover:text-ink-900'}`;
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-ink-200/60 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Brand />
            <nav className="hidden items-center gap-6 md:flex">
              <NavLink to="/jobs" className={link}>Find Jobs</NavLink>
              <NavLink to="/jobs?type=Internship" className={link}>Internships</NavLink>
            </nav>
          </div>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <Link to={homeFor(user.role)} className="btn-outline">Dashboard</Link>
                <button className="btn-ghost" onClick={async () => { await logout(); nav('/'); }}>Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost text-brand-600">Login</Link>
                <Link to="/register" className="btn-primary">Sign Up</Link>
              </>
            )}
          </div>
          <button className="rounded-lg p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}><Icon name={open ? 'x' : 'menu'} /></button>
        </div>
        {open && (
          <div className="flex flex-col gap-1 border-t border-ink-200/60 bg-white px-4 py-3 md:hidden" onClick={() => setOpen(false)}>
            <Link to="/jobs" className="rounded-lg px-3 py-2 font-semibold hover:bg-ink-100">Find Jobs</Link>
            <Link to="/jobs?type=Internship" className="rounded-lg px-3 py-2 font-semibold hover:bg-ink-100">Internships</Link>
            {user ? (
              <>
                <Link to={homeFor(user.role)} className="rounded-lg px-3 py-2 font-semibold hover:bg-ink-100">Dashboard</Link>
                <button className="rounded-lg px-3 py-2 text-left font-semibold hover:bg-ink-100" onClick={async () => { await logout(); nav('/'); }}>Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-lg px-3 py-2 font-semibold hover:bg-ink-100">Login</Link>
                <Link to="/register" className="btn-primary mt-1">Sign Up</Link>
              </>
            )}
          </div>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-ink-900 text-ink-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm sm:flex-row sm:px-6">
          <Brand light />
          <p>© {new Date().getFullYear()} HireHub — capstone project. Built with MongoDB, Express, React &amp; Node.</p>
        </div>
      </footer>
    </div>
  );
}

const NAVS = {
  candidate: [['/candidate', 'Dashboard', 'home', true], ['/jobs', 'Browse Jobs', 'search'], ['/candidate/applications', 'My Applications', 'briefcase'], ['/candidate/profile', 'Profile & Resume', 'user'], ['/notifications', 'Notifications', 'bell'], ['/settings', 'Settings', 'settings']],
  employer: [['/employer', 'Dashboard', 'home', true], ['/employer/company', 'Company Profile', 'building'], ['/employer/jobs', 'My Jobs', 'briefcase'], ['/employer/jobs/new', 'Post a Job', 'plus'], ['/notifications', 'Notifications', 'bell'], ['/settings', 'Settings', 'settings']],
  admin: [['/admin', 'Overview', 'chart', true], ['/admin/users', 'Users', 'users'], ['/admin/companies', 'Companies', 'building'], ['/admin/reports', 'Reported Listings', 'flag'], ['/notifications', 'Notifications', 'bell'], ['/settings', 'Settings', 'settings']],
};

export function DashLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const items = NAVS[user.role] || [];
  const item = ({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-white/10 text-white' : 'text-ink-400 hover:bg-white/5 hover:text-white'}`;
  const sidebar = (
    <div className="flex h-full flex-col gap-6 bg-ink-900 p-4">
      <div className="px-1 pt-1"><Brand light /></div>
      <p className="px-3 text-[11px] font-bold uppercase tracking-widest text-ink-400/70">{user.role}</p>
      <nav className="-mt-4 flex flex-1 flex-col gap-1" onClick={() => setOpen(false)}>
        {items.map(([to, label, icon, end]) => <NavLink key={to} to={to} end={end} className={item}><Icon name={icon} className="h-[18px] w-[18px]" />{label}</NavLink>)}
      </nav>
      <button className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-ink-400 hover:bg-white/5 hover:text-white" onClick={async () => { await logout(); nav('/'); }}>
        <Icon name="logout" className="h-[18px] w-[18px]" />Logout
      </button>
    </div>
  );
  return (
    <div className="min-h-screen bg-ink-100 lg:p-4">
      <div className="mx-auto flex min-h-screen max-w-[1500px] overflow-hidden bg-brand-50/40 lg:min-h-[calc(100vh-2rem)] lg:rounded-3xl lg:shadow-xl">
        <aside className="hidden w-64 shrink-0 lg:block">{sidebar}</aside>
        {open && <div className="fixed inset-0 z-50 flex lg:hidden"><div className="w-64">{sidebar}</div><div className="flex-1 bg-ink-900/50" onClick={() => setOpen(false)} /></div>}
        <div className="flex min-w-0 flex-1 flex-col bg-ink-50">
          <header className="flex h-16 items-center justify-between gap-3 border-b border-ink-200/70 bg-white px-4 sm:px-6">
            <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
            <Link to="/" className="hidden text-sm font-semibold text-ink-500 hover:text-brand-600 sm:block">← Public site</Link>
            <div className="ml-auto flex items-center gap-3">
              <Link to="/notifications" className="rounded-lg p-2 text-ink-500 hover:bg-ink-100" aria-label="Notifications"><Icon name="bell" /></Link>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{(user.name || '?').split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>
                <div className="hidden leading-tight sm:block"><p className="text-sm font-bold">{user.name}</p><p className="text-xs text-ink-500">{user.email}</p></div>
              </div>
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6"><Outlet /></main>
        </div>
      </div>
    </div>
  );
}
