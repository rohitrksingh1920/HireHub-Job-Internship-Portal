import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../components/useFetch';
import { Logo } from '../../components/JobCard';
import { ConfirmModal, Empty, ErrorBox, PageHeader, Spinner, StatusBadge, fmtDate } from '../../components/ui';

const TABS = ['', 'applied', 'shortlisted', 'interview', 'hired', 'rejected'];
const STEPS = ['applied', 'shortlisted', 'interview', 'hired'];

export default function Applications() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch('/applications/mine', { status });
  const [target, setTarget] = useState(null); const [busy, setBusy] = useState(false);

  const withdraw = async () => {
    setBusy(true);
    try { await api.del(`/applications/${target._id}`); toast.success('Application withdrawn'); setTarget(null); reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="My applications" subtitle="Track every application and its latest status." />
      <div className="mb-5 flex flex-wrap gap-2">{TABS.map((t) => <button key={t} onClick={() => setStatus(t)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${status === t ? 'bg-ink-900 text-white' : 'bg-white text-ink-500 hover:bg-ink-100'}`}>{t || 'All'}</button>)}</div>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.applications.length === 0 ? (
        <Empty icon="briefcase" title="Nothing here yet" action={<Link to="/jobs" className="btn-primary">Find jobs</Link>}>{status ? `No ${status} applications.` : 'You have not applied to any jobs yet.'}</Empty>
      ) : (
        <div className="space-y-3">
          {data.applications.map((a) => {
            const idx = STEPS.indexOf(a.status);
            return (
              <article key={a._id} className="card flex flex-col gap-4 p-5 md:flex-row md:items-center">
                <div className="flex flex-1 items-center gap-4"><Logo company={a.job?.company} />
                  <div className="min-w-0"><Link to={`/jobs/${a.job?._id}`} className="block truncate font-display text-lg font-bold hover:text-brand-600">{a.job?.title || 'Job removed'}</Link><p className="text-sm text-ink-500">{a.job?.company?.name} · {a.job?.location} · Applied {fmtDate(a.appliedAt)}</p></div></div>
                <div className="hidden items-center gap-1 lg:flex" aria-hidden>{a.status === 'rejected' ? <span className="text-xs font-semibold text-red-600">Not selected</span> : STEPS.map((s, i) => <span key={s} className={`h-1.5 w-10 rounded-full ${i <= idx ? 'bg-brand-600' : 'bg-ink-200'}`} />)}</div>
                <div className="flex items-center gap-3"><StatusBadge status={a.status} />{a.status === 'applied' && <button className="text-sm font-semibold text-red-600 hover:underline" onClick={() => setTarget(a)}>Withdraw</button>}</div>
              </article>
            );
          })}
        </div>
      )}
      <ConfirmModal open={!!target} title="Withdraw application?" message={`Your application for "${target?.job?.title}" will be removed. You can apply again later.`} confirmLabel="Withdraw" busy={busy} onConfirm={withdraw} onClose={() => setTarget(null)} />
    </>
  );
}
