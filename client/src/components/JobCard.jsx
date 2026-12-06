import { Link } from 'react-router-dom';
import Icon from './Icon';
import { fmtMoney, initials } from './ui';

const TONES = ['bg-brand-100 text-brand-700', 'bg-amber-100 text-amber-700', 'bg-emerald-100 text-emerald-700', 'bg-sky-100 text-sky-700', 'bg-rose-100 text-rose-700'];
export const Logo = ({ company, size = 'h-12 w-12' }) => {
  const tone = TONES[(company?.name?.length || 0) % TONES.length];
  return company?.logo
    ? <img src={company.logo} alt="" className={`${size} rounded-xl object-cover`} />
    : <span className={`${size} grid shrink-0 place-items-center rounded-xl font-display text-sm font-extrabold ${tone}`}>{initials(company?.name)}</span>;
};

export default function JobCard({ job }) {
  const typeTone = job.type === 'Internship' ? 'bg-sun/30 text-amber-800' : 'bg-brand-50 text-brand-700';
  return (
    <Link to={`/jobs/${job._id}`} className="card group flex flex-col gap-4 p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <Logo company={job.company} />
        <span className={`chip ${typeTone}`}>{job.type}</span>
      </div>
      <div>
        <h3 className="text-lg font-bold leading-snug group-hover:text-brand-600">{job.title}</h3>
        <p className="mt-0.5 text-sm text-ink-500">
          {job.company?.name}
          {job.company?.verificationStatus === 'verified' && <span title="Verified company" className="ml-1 text-brand-600">✓</span>}
        </p>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-500">
        <span className="inline-flex items-center gap-1"><Icon name="pin" className="h-4 w-4" />{job.location} · {job.workMode}</span>
        <span className="font-semibold text-ink-700">{fmtMoney(job)}</span>
      </div>
      <div className="mt-auto flex flex-wrap gap-1.5">
        {job.skills?.slice(0, 3).map((s) => <span key={s} className="chip bg-ink-100 text-ink-500">{s}</span>)}
      </div>
    </Link>
  );
}
