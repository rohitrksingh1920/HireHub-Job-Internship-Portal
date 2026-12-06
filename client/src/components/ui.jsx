import { useEffect } from 'react';
import Icon from './Icon';

export const Spinner = ({ label = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-ink-500" role="status">
    <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
    <span className="text-sm font-medium">{label}</span>
  </div>
);

export const Empty = ({ icon = 'file', title, children, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-14 text-center">
    <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600"><Icon name={icon} /></span>
    <p className="font-display text-lg font-bold">{title}</p>
    {children && <p className="mt-1 max-w-sm text-sm text-ink-500">{children}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700" role="alert">
    {message} {onRetry && <button onClick={onRetry} className="ml-2 font-semibold underline">Retry</button>}
  </div>
);

const STATUS_STYLE = {
  applied: 'bg-blue-50 text-blue-700', shortlisted: 'bg-emerald-50 text-emerald-700', interview: 'bg-amber-50 text-amber-700',
  rejected: 'bg-red-50 text-red-700', hired: 'bg-brand-100 text-brand-700',
  published: 'bg-emerald-50 text-emerald-700', draft: 'bg-ink-100 text-ink-500', closed: 'bg-red-50 text-red-700', removed: 'bg-red-50 text-red-700',
  pending: 'bg-amber-50 text-amber-700', verified: 'bg-emerald-50 text-emerald-700', active: 'bg-emerald-50 text-emerald-700', suspended: 'bg-red-50 text-red-700',
};
export const StatusBadge = ({ status }) => (
  <span className={`chip capitalize ${STATUS_STYLE[status] || 'bg-ink-100 text-ink-500'}`}>{status}</span>
);

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button className="btn-ghost !px-3" disabled={page <= 1} onClick={() => onChange(page - 1)}>Prev</button>
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - nums[i - 1] > 1 && <span className="text-ink-400">…</span>}
          <button onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}
            className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold ${n === page ? 'bg-ink-900 text-white' : 'text-ink-500 hover:bg-ink-100'}`}>{n}</button>
        </span>
      ))}
      <button className="btn-ghost !px-3" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-ink-400 hover:bg-ink-100" aria-label="Close"><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, title = 'Are you sure?', message, confirmLabel = 'Delete', danger = true, busy, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-ink-500">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Cancel</button>
        <button className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</button>
      </div>
    </Modal>
  );
}

export const Field = ({ label, error, hint, children, htmlFor }) => (
  <div>
    <label className="label" htmlFor={htmlFor}>{label}</label>
    {children}
    {hint && !error && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
  </div>
);

export const StatCard = ({ label, value, icon, tone = 'white' }) => {
  const tones = { white: 'bg-white', brand: 'bg-brand-600 text-white', sun: 'bg-sun text-ink-900', dark: 'bg-ink-900 text-white' };
  return (
    <div className={`rounded-2xl border border-ink-200/70 p-5 shadow-card ${tones[tone]}`}>
      <div className="flex items-center justify-between">
        <p className={`text-xs font-bold uppercase tracking-wider ${tone === 'white' ? 'text-ink-500' : 'opacity-80'}`}>{label}</p>
        {icon && <Icon name={icon} className="h-5 w-5 opacity-70" />}
      </div>
      <p className="mt-2 font-display text-4xl font-extrabold">{value ?? '–'}</p>
    </div>
  );
};

export const PageHeader = ({ title, subtitle, action }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>{subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}</div>
    {action}
  </div>
);

export const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtMoney = (j) => {
  if (!j.salaryMin && !j.salaryMax) return 'Not disclosed';
  const f = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : n);
  return `₹${f(j.salaryMin)}${j.salaryMax ? ` – ₹${f(j.salaryMax)}` : '+'}${j.salaryNote ? ` ${j.salaryNote}` : ''}`;
};
export const initials = (n = '') => n.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
