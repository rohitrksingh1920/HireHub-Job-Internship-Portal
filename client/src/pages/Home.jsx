import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import Icon from '../components/Icon';
import JobCard from '../components/JobCard';
import { Spinner } from '../components/ui';

const CATEGORIES = [
  ['Design', 'edit'], ['Engineering', 'chart'], ['Data', 'chart'], ['Marketing', 'flag'],
];

export default function Home() {
  const nav = useNavigate();
  const [q, setQ] = useState(''); const [loc, setLoc] = useState('');
  const [featured, setFeatured] = useState(null); const [stats, setStats] = useState(null);
  const [counts, setCounts] = useState({});

  useEffect(() => {
    api.get('/jobs', { limit: 6 }).then((d) => setFeatured(d.jobs)).catch(() => setFeatured([]));
    api.get('/jobs/stats/public').then(setStats).catch(() => {});
    CATEGORIES.forEach(([c]) => api.get('/jobs', { category: c === 'Engineering' ? 'developer' : c, limit: 1 }).then((d) => setCounts((p) => ({ ...p, [c]: d.total }))).catch(() => {}));
  }, []);

  const search = (e) => { e.preventDefault(); nav(`/jobs?${new URLSearchParams({ ...(q && { q }), ...(loc && { location: loc }) })}`); };

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-ink-50">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-24">
          <div>
            <span className="chip bg-white text-brand-700 shadow-card">Jobs &amp; internships for students and early-career talent</span>
            <h1 className="mt-5 text-5xl font-extrabold leading-[1.05] sm:text-6xl">
              Discover more than <span className="relative text-brand-600">{stats ? `${stats.jobs}+` : '…'} Jobs<svg viewBox="0 0 300 12" className="absolute -bottom-2 left-0 w-full" preserveAspectRatio="none"><path d="M2 8c60-6 150-8 296-2" stroke="#ffc83d" strokeWidth="5" fill="none" strokeLinecap="round" /></svg></span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-500">Build a profile once, upload your resume, and apply to openings from verified companies — then track every application in one place.</p>
            <form onSubmit={search} className="card mt-8 flex flex-col gap-2 p-2 sm:flex-row sm:items-center" role="search">
              <label className="flex flex-1 items-center gap-2 px-3"><Icon name="search" className="h-5 w-5 text-brand-600" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title or keyword" aria-label="Job title or keyword" className="w-full bg-transparent py-3 text-sm outline-none" /></label>
              <span className="hidden h-8 w-px bg-ink-200 sm:block" />
              <label className="flex flex-1 items-center gap-2 px-3"><Icon name="pin" className="h-5 w-5 text-brand-600" /><input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Location" aria-label="Location" className="w-full bg-transparent py-3 text-sm outline-none" /></label>
              <button className="btn-primary px-6 py-3">Search my job</button>
            </form>
            <p className="mt-4 text-sm text-ink-500">Popular: {['React', 'UI Designer', 'Python', 'Intern'].map((t, i) => <Link key={t} to={`/jobs?q=${t}`} className="font-semibold text-ink-700 hover:text-brand-600">{t}{i < 3 ? ', ' : ''}</Link>)}</p>
          </div>
          <div className="relative hidden lg:block">
            <div className="card relative rotate-2 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-400">Your application</p>
              <p className="mt-1 font-display text-xl font-bold">Frontend Developer</p>
              <p className="text-sm text-ink-500">Nimbus Labs · Bengaluru</p>
              <div className="mt-5 space-y-3">
                {[['Applied', true], ['Shortlisted', true], ['Interview', false], ['Offer', false]].map(([s, done]) => (
                  <div key={s} className="flex items-center gap-3"><span className={`grid h-6 w-6 place-items-center rounded-full ${done ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-400'}`}><Icon name="check" className="h-3.5 w-3.5" /></span><span className={`text-sm font-semibold ${done ? '' : 'text-ink-400'}`}>{s}</span></div>
                ))}
              </div>
            </div>
            <div className="card absolute -bottom-12 -left-6 -rotate-3 bg-sun p-4 !border-0"><p className="font-display text-3xl font-extrabold">{stats?.internships ?? '–'}</p><p className="text-xs font-bold uppercase">Open internships</p></div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex items-end justify-between"><h2 className="text-3xl font-extrabold">Explore by <span className="text-brand-600">category</span></h2><Link to="/jobs" className="hidden text-sm font-bold text-brand-600 sm:block">Show all jobs →</Link></div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {CATEGORIES.map(([c, icon], i) => (
            <Link key={c} to={`/jobs?q=${c === 'Engineering' ? 'developer' : c}`} className={`group rounded-2xl border p-6 transition hover:-translate-y-0.5 ${i === 2 ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-200 bg-white hover:border-brand-200'}`}>
              <Icon name={icon} className={`h-8 w-8 ${i === 2 ? '' : 'text-brand-600'}`} />
              <p className="mt-8 font-display text-xl font-bold">{c}</p>
              <p className={`mt-1 flex items-center gap-2 text-sm ${i === 2 ? 'text-white/80' : 'text-ink-500'}`}>{counts[c] ?? '…'} jobs available <Icon name="arrow" className="h-4 w-4" /></p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="mb-6 flex items-end justify-between"><h2 className="text-3xl font-extrabold">Latest <span className="text-brand-600">jobs open</span></h2><Link to="/jobs" className="text-sm font-bold text-brand-600">View all →</Link></div>
        {!featured ? <Spinner /> : featured.length === 0 ? <p className="text-ink-500">No openings yet — check back soon.</p> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{featured.map((j) => <JobCard key={j._id} job={j} />)}</div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid items-center gap-6 rounded-3xl bg-brand-600 p-8 text-white sm:p-12 lg:grid-cols-[1.5fr_1fr]">
          <div><h2 className="text-3xl font-extrabold sm:text-4xl">Hiring? Start posting jobs today.</h2><p className="mt-3 max-w-lg text-white/80">Create a company profile, publish openings and manage applicants — shortlist, reject or schedule interviews with notes.</p></div>
          <div className="lg:justify-self-end"><Link to="/register?role=employer" className="btn bg-white px-6 py-3 text-brand-700 hover:bg-brand-50">Sign up as an employer</Link></div>
        </div>
      </section>
    </>
  );
}
