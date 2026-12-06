import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../components/useFetch';
import { Empty, ErrorBox, PageHeader, Spinner, StatCard, StatusBadge, fmtDate } from '../../components/ui';

export default function EmployerDashboard() {
  const { user } = useAuth();
  const stats = useFetch('/employer/stats');
  const company = useFetch('/companies/mine');
  if (stats.loading || company.loading) return <Spinner />;
  if (stats.error) return <ErrorBox message={stats.error} onRetry={stats.reload} />;
  const s = stats.data; const c = company.data.company;
  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(' ')[0]}`} subtitle={c ? c.name : 'Set up your company to start hiring'} action={<Link to="/employer/jobs/new" className="btn-primary">Post a job</Link>} />
      {!c && <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun p-5"><p className="font-semibold">You need a company profile before you can post jobs.</p><Link to="/employer/company" className="btn bg-ink-900 text-white hover:bg-ink-800">Create company profile</Link></div>}
      {c && c.verificationStatus !== 'verified' && <div className="mb-6 rounded-2xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">Your company is <b>{c.verificationStatus}</b>. {c.verificationStatus === 'pending' ? 'An admin will verify it soon. You can already post jobs.' : 'Contact support.'}</div>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open roles" value={s.openRoles} icon="briefcase" tone="brand" />
        <StatCard label="Applicants" value={s.applicants} icon="users" />
        <StatCard label="Shortlisted" value={s.byStatus.shortlisted} icon="check" />
        <StatCard label="Interviews" value={s.byStatus.interview} icon="clock" tone="sun" />
      </div>
      <section className="card mt-6 p-6">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Recent applicants</h2><Link to="/employer/jobs" className="text-sm font-bold text-brand-600">Manage jobs →</Link></div>
        {s.recent.length === 0 ? <div className="mt-4"><Empty icon="users" title="No applicants yet">Publish a job and applicants will show up here.</Empty></div> : (
          <ul className="mt-3 divide-y divide-ink-100">
            {s.recent.map((a) => (
              <li key={a._id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0"><p className="truncate font-semibold">{a.candidate?.name}</p><p className="truncate text-xs text-ink-500">{a.job?.title} · {fmtDate(a.appliedAt)}</p></div>
                <div className="flex items-center gap-3"><StatusBadge status={a.status} /><Link to={`/employer/jobs/${a.job?._id}/applicants`} className="text-sm font-bold text-brand-600">Review</Link></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
