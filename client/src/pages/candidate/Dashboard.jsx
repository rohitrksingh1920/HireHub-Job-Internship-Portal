import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../components/useFetch';
import JobCard from '../../components/JobCard';
import { Empty, ErrorBox, PageHeader, Spinner, StatCard, StatusBadge, fmtDate } from '../../components/ui';

const ORDER = ['applied', 'shortlisted', 'interview', 'hired', 'rejected'];
const BAR = { applied: 'bg-blue-500', shortlisted: 'bg-emerald-500', interview: 'bg-amber-500', hired: 'bg-brand-600', rejected: 'bg-red-500' };

export default function CandidateDashboard() {
  const { user } = useAuth();
  const apps = useFetch('/applications/mine');
  const prof = useFetch('/profile');
  const rec = useFetch('/jobs', { limit: 3, skills: prof.data?.profile?.skills?.join(',') }, [prof.data?.profile?._id]);
  if (apps.loading || prof.loading) return <Spinner />;
  if (apps.error) return <ErrorBox message={apps.error} onRetry={apps.reload} />;
  const list = apps.data.applications;
  const count = (s) => list.filter((a) => a.status === s).length;
  const p = prof.data.profile;
  const checks = [['Headline', p.headline], ['Location', p.location], ['About', p.about], ['Skills', p.skills.length], ['Education', p.education.length], ['Resume (PDF)', p.resumeUrl]];
  const pct = Math.round((checks.filter(([, v]) => v).length / checks.length) * 100);

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(' ')[0]} 👋`} subtitle="Here is how your job search is going." action={<Link to="/jobs" className="btn-primary">Browse jobs</Link>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Applications sent" value={list.length} icon="briefcase" tone="brand" />
        <StatCard label="Shortlisted" value={count('shortlisted')} icon="check" />
        <StatCard label="Interviews" value={count('interview')} icon="users" tone="sun" />
        <StatCard label="Rejected" value={count('rejected')} icon="x" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <h2 className="text-lg font-bold">Application status</h2>
          {list.length === 0 ? <p className="mt-4 text-sm text-ink-500">No applications yet. Apply to a job to start tracking.</p> : (
            <>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-ink-100">{ORDER.map((s) => count(s) > 0 && <span key={s} className={BAR[s]} style={{ width: `${(count(s) / list.length) * 100}%` }} title={`${s}: ${count(s)}`} />)}</div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-500">{ORDER.map((s) => <span key={s} className="flex items-center gap-1.5 capitalize"><i className={`h-2 w-2 rounded-full ${BAR[s]}`} />{s} {count(s)}</span>)}</div>
              <ul className="mt-5 divide-y divide-ink-100">
                {list.slice(0, 4).map((a) => (
                  <li key={a._id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0"><Link to={`/jobs/${a.job?._id}`} className="block truncate font-semibold hover:text-brand-600">{a.job?.title || 'Removed job'}</Link><p className="text-xs text-ink-500">{a.job?.company?.name} · {fmtDate(a.appliedAt)}</p></div>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
              <Link to="/candidate/applications" className="mt-3 inline-block text-sm font-bold text-brand-600">View all →</Link>
            </>
          )}
        </section>
        <section className="card p-6">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Profile strength</h2><span className="font-display text-2xl font-extrabold text-brand-600">{pct}%</span></div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} /></div>
          <ul className="mt-4 space-y-2 text-sm">{checks.map(([l, v]) => <li key={l} className={`flex items-center gap-2 ${v ? 'text-ink-700' : 'text-ink-400'}`}><span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${v ? 'bg-emerald-100 text-emerald-700' : 'bg-ink-100'}`}>{v ? '✓' : '·'}</span>{l}</li>)}</ul>
          {pct < 100 && <Link to="/candidate/profile" className="btn-outline mt-5 w-full">Complete profile</Link>}
        </section>
      </div>

      <h2 className="mb-4 mt-8 text-xl font-bold">Recommended for you</h2>
      {rec.loading ? <Spinner /> : rec.data?.jobs?.length ? <div className="grid gap-4 md:grid-cols-3">{rec.data.jobs.map((j) => <JobCard key={j._id} job={j} />)}</div> : <Empty icon="search" title="No recommendations yet">Add skills to your profile to get matches.</Empty>}
    </>
  );
}
