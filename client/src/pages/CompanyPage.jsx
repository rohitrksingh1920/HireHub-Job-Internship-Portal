import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../components/useFetch';
import JobCard, { Logo } from '../components/JobCard';
import { Empty, ErrorBox, Spinner } from '../components/ui';

export default function CompanyPage() {
  const { id } = useParams();
  const { data, loading, error } = useFetch(`/companies/${id}`);
  if (loading) return <Spinner />;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorBox message={error} /></div>;
  const { company: c, jobs } = data;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <Logo company={c} size="h-20 w-20" />
        <div className="flex-1">
          <h1 className="text-3xl font-extrabold">{c.name} {c.verificationStatus === 'verified' && <span className="chip ml-2 bg-emerald-50 align-middle text-emerald-700">✓ Verified</span>}</h1>
          <p className="mt-1 text-ink-500">{[c.industry, c.location, c.size && `${c.size} employees`].filter(Boolean).join(' · ')}</p>
          {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-bold text-brand-600">{c.website}</a>}
        </div>
      </div>
      <p className="mt-6 max-w-3xl text-ink-700">{c.description}</p>
      <h2 className="mb-4 mt-10 text-2xl font-extrabold">Open positions ({jobs.length})</h2>
      {jobs.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{jobs.map((j) => <JobCard key={j._id} job={{ ...j, company: c }} />)}</div> : <Empty icon="briefcase" title="No open positions">Check back soon. <Link to="/jobs" className="font-bold text-brand-600">Browse other jobs</Link></Empty>}
    </div>
  );
}
