import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useFetch } from '../components/useFetch';
import JobCard from '../components/JobCard';
import Icon from '../components/Icon';
import { Empty, ErrorBox, Pagination, Spinner } from '../components/ui';

const TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const MODES = ['On-site', 'Remote', 'Hybrid'];

const Check = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm"><input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 rounded border-ink-200 text-brand-600 focus:ring-brand-500" />{label}</label>
);

export default function Jobs() {
  const [sp, setSp] = useSearchParams();
  const get = (k) => sp.get(k) || '';
  const list = (k) => get(k).split(',').filter(Boolean);
  const [q, setQ] = useState(get('q'));
  const [loc, setLoc] = useState(get('location'));
  const [skills, setSkills] = useState(get('skills'));
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => { setQ(get('q')); setLoc(get('location')); setSkills(get('skills')); /* eslint-disable-next-line */ }, [sp.toString()]);

  const query = { q: get('q'), location: get('location'), skills: get('skills'), type: get('type'), workMode: get('workMode'), experience: get('experience'), sort: get('sort'), page: get('page') || 1, limit: 9 };
  const { data, loading, error, reload } = useFetch('/jobs', query);

  const set = (patch) => {
    const next = new URLSearchParams(sp);
    Object.entries({ page: '', ...patch }).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)));
    setSp(next);
  };
  const toggle = (key, val) => { const cur = list(key); set({ [key]: (cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val]).join(',') }); };
  const submit = (e) => { e.preventDefault(); set({ q, location: loc, skills }); };
  const activeCount = ['type', 'workMode', 'experience', 'location', 'skills'].filter((k) => get(k)).length;

  const filters = (
    <div className="space-y-6">
      <div><p className="mb-2 text-sm font-bold">Job type</p>{TYPES.map((t) => <Check key={t} label={t} checked={list('type').includes(t)} onChange={() => toggle('type', t)} />)}</div>
      <div><p className="mb-2 text-sm font-bold">Work mode</p>{MODES.map((t) => <Check key={t} label={t} checked={list('workMode').includes(t)} onChange={() => toggle('workMode', t)} />)}</div>
      <div>
        <label className="mb-2 block text-sm font-bold" htmlFor="exp">Your experience</label>
        <select id="exp" className="input" value={get('experience')} onChange={(e) => set({ experience: e.target.value })}>
          <option value="">Any</option><option value="0">Freshers (0 yrs)</option><option value="1">Up to 1 year</option><option value="2">Up to 2 years</option><option value="5">Up to 5 years</option>
        </select>
      </div>
      <div><label className="mb-2 block text-sm font-bold" htmlFor="skills">Skills</label><input id="skills" className="input" placeholder="React, Figma" value={skills} onChange={(e) => setSkills(e.target.value)} onBlur={() => set({ skills })} /></div>
      {activeCount > 0 && <button className="btn-ghost w-full" onClick={() => setSp(new URLSearchParams(get('q') ? { q: get('q') } : {}))}>Clear filters</button>}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Find your next <span className="text-brand-600">opportunity</span></h1>
      <form onSubmit={submit} className="card mt-6 flex flex-col gap-2 p-2 sm:flex-row" role="search">
        <label className="flex flex-1 items-center gap-2 px-3"><Icon name="search" className="h-5 w-5 text-brand-600" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, keyword or skill" aria-label="Keyword" className="w-full bg-transparent py-3 text-sm outline-none" /></label>
        <label className="flex flex-1 items-center gap-2 px-3 sm:border-l sm:border-ink-200"><Icon name="pin" className="h-5 w-5 text-brand-600" /><input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="City or region" aria-label="Location" className="w-full bg-transparent py-3 text-sm outline-none" /></label>
        <button className="btn-primary px-6">Search</button>
      </form>

      <div className="mt-8 grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="lg:block">
          <button className="btn-outline mb-3 w-full lg:hidden" onClick={() => setShowFilters(!showFilters)}><Icon name="filter" className="h-4 w-4" />Filters{activeCount ? ` (${activeCount})` : ''}</button>
          <div className={`card p-5 ${showFilters ? 'block' : 'hidden'} lg:block`}>{filters}</div>
        </aside>
        <section aria-live="polite">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-ink-500"><b className="text-ink-900">{data?.total ?? 0}</b> opportunities found</p>
            <select className="input !w-auto !py-2" aria-label="Sort" value={get('sort')} onChange={(e) => set({ sort: e.target.value })}><option value="">Newest</option><option value="deadline">Closing soon</option></select>
          </div>
          {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.jobs.length === 0 ? (
            <Empty icon="search" title="No matching jobs">Try removing a filter or searching a broader keyword.</Empty>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{data.jobs.map((j) => <JobCard key={j._id} job={j} />)}</div>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => { set({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
