import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { homeFor, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Brand } from '../components/Layout';
import { Field } from '../components/ui';

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-ink-900 p-10 text-white lg:flex">
        <Brand light />
        <div><h2 className="text-4xl font-extrabold leading-tight">Your next role is <span className="text-sun">one application</span> away.</h2><p className="mt-4 max-w-md text-ink-400">Candidates build a profile and track applications. Employers publish openings and manage applicants end to end.</p></div>
        <p className="text-sm text-ink-400">Verified companies · PDF resumes · Live status updates</p>
      </div>
      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="mt-2 text-sm text-ink-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-center text-sm text-ink-500">{footer}</div>
        </div>
      </div>
    </div>
  );
}

const DEMO = [['Candidate', 'aarav@hirehub.dev'], ['Employer', 'recruiter@hirehub.dev'], ['Admin', 'admin@hirehub.dev']];

export function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate(); const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return setErr('Enter a valid email address');
    if (!f.password) return setErr('Enter your password');
    setBusy(true);
    try { const u = await login(f.email, f.password); nav(loc.state?.from || homeFor(u.role), { replace: true }); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  return (
    <Shell title="Welcome back" subtitle="Log in to continue to HireHub." footer={<>New here? <Link to="/register" className="font-bold text-brand-600">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && <div className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{err}</div>}
        <Field label="Email" htmlFor="email"><input id="email" type="email" autoComplete="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password" htmlFor="pw"><input id="pw" type="password" autoComplete="current-password" className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-brand-600">Forgot password?</Link></div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
      </form>
      {/* Demo accounts only exist after "npm run seed", so this box is shown in development only */}
      {import.meta.env.DEV && (
        <div className="mt-6 rounded-xl border border-dashed border-ink-200 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-400">Demo accounts (development only)</p>
          <div className="mt-2 flex flex-wrap gap-2">{DEMO.map(([r, e]) => <button key={r} type="button" className="chip bg-brand-50 text-brand-700 hover:bg-brand-100" onClick={() => setF({ email: e, password: 'Password123' })}>{r}</button>)}</div>
        </div>
      )}
    </Shell>
  );
}

export function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate(); const [sp] = useSearchParams();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', role: sp.get('role') === 'employer' ? 'employer' : 'candidate' });
  const [errs, setErrs] = useState({}); const [busy, setBusy] = useState(false); const [top, setTop] = useState('');
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  const validate = () => {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Enter a valid email address';
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'Min 8 characters with a letter and a number';
    if (f.confirm !== f.password) e.confirm = 'Passwords do not match';
    setErrs(e); return !Object.keys(e).length;
  };
  const submit = async (ev) => {
    ev.preventDefault(); setTop('');
    if (!validate()) return;
    setBusy(true);
    try { const u = await register({ name: f.name, email: f.email, password: f.password, role: f.role }); nav(u.role === 'employer' ? '/employer/company' : '/candidate/profile', { replace: true }); }
    catch (e2) { setTop(e2.message); } finally { setBusy(false); }
  };
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  return (
    <Shell title="Create your account" subtitle="Choose how you will use HireHub." footer={<>Already registered? <Link to="/login" className="font-bold text-brand-600">Login</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {top && <div className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{top}</div>}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-ink-100 p-1" role="radiogroup" aria-label="Account type">
          {[['candidate', 'I am looking for work'], ['employer', 'I am hiring']].map(([r, l]) => (
            <button key={r} type="button" role="radio" aria-checked={f.role === r} onClick={() => setF({ ...f, role: r })} className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${f.role === r ? 'bg-white text-brand-700 shadow-card' : 'text-ink-500'}`}>{l}</button>
          ))}
        </div>
        <Field label="Full name" error={errs.name} htmlFor="name"><input id="name" className="input" autoComplete="name" {...bind('name')} /></Field>
        <Field label="Email" error={errs.email} htmlFor="email"><input id="email" type="email" className="input" autoComplete="email" {...bind('email')} /></Field>
        <Field label="Password" error={errs.password} hint="At least 8 characters, with a letter and a number" htmlFor="pw"><input id="pw" type="password" className="input" autoComplete="new-password" {...bind('password')} /></Field>
        <Field label="Confirm password" error={errs.confirm} htmlFor="cpw"><input id="cpw" type="password" className="input" autoComplete="new-password" {...bind('confirm')} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState(''); const [res, setRes] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr('Enter a valid email address');
    setBusy(true);
    try { setRes(await api.post('/auth/forgot-password', { email })); } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  return (
    <Shell title="Forgot password" subtitle="We will generate a reset link for your account." footer={<Link to="/login" className="font-bold text-brand-600">← Back to login</Link>}>
      {res ? (
        <div className="space-y-3 rounded-xl bg-brand-50 p-5 text-sm"><p className="font-semibold">{res.message}</p>
          {/* The server never sends the reset token. In development it prints the link in the backend terminal. */}
          {import.meta.env.DEV && <p>Development mode (no email server): open the reset link printed in the backend terminal.</p>}</div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {err && <div className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{err}</div>}
          <Field label="Email" htmlFor="email"><input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const { token } = useParams(); const nav = useNavigate(); const toast = useToast();
  const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return setErr('Min 8 characters with a letter and a number');
    setBusy(true);
    try { await api.post(`/auth/reset-password/${token}`, { password: pw }); toast.success('Password reset. Please log in.'); nav('/login'); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  return (
    <Shell title="Set a new password" subtitle="Choose a strong password you have not used before." footer={<Link to="/login" className="font-bold text-brand-600">← Back to login</Link>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && <div className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{err}</div>}
        <Field label="New password" htmlFor="pw"><input id="pw" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Saving…' : 'Reset password'}</button>
      </form>
    </Shell>
  );
}
