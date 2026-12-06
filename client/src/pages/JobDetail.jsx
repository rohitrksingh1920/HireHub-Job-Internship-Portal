import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../components/useFetch';
import Icon from '../components/Icon';
import { Logo } from '../components/JobCard';
import { ErrorBox, Modal, Spinner, StatusBadge, fmtDate, fmtMoney } from '../components/ui';

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/jobs/${id}`, null, [user?._id]);
  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [cover, setCover] = useState(''); const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner />;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorBox message={error} /><Link to="/jobs" className="btn-outline mt-4">Back to jobs</Link></div>;
  const { job, application } = data;
  const closed = job.status !== 'published' || new Date(job.deadline) < new Date();
  const isOwner = user?.role === 'employer' && String(job.postedBy) === String(user._id);

  const apply = async () => {
    setBusy(true);
    try { await api.post(`/jobs/${id}/apply`, { coverLetter: cover }); toast.success('Application submitted!'); setApplyOpen(false); reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const report = async () => {
    if (!reason.trim()) return toast.error('Please tell us what is wrong with this listing');
    setBusy(true);
    try { const d = await api.post(`/jobs/${id}/report`, { reason }); toast.success(d.message); setReportOpen(false); setReason(''); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  let cta;
  if (!user) cta = <Link to="/login" state={{ from: `/jobs/${id}` }} className="btn-primary w-full">Login to apply</Link>;
  else if (user.role !== 'candidate') cta = isOwner ? <Link to={`/employer/jobs/${id}/edit`} className="btn-outline w-full">Edit this job</Link> : <p className="text-center text-sm text-ink-500">Only candidates can apply.</p>;
  else if (application) cta = <div className="rounded-xl bg-brand-50 p-4 text-center"><p className="text-xs font-bold uppercase text-ink-500">You applied · {fmtDate(application.appliedAt)}</p><div className="mt-2"><StatusBadge status={application.status} /></div><Link to="/candidate/applications" className="mt-3 block text-sm font-bold text-brand-600">Track application →</Link></div>;
  else if (closed) cta = <button className="btn-primary w-full" disabled>Applications closed</button>;
  else cta = <button className="btn-primary w-full" onClick={() => setApplyOpen(true)}>Apply now</button>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link to="/jobs" className="text-sm font-semibold text-ink-500 hover:text-brand-600">← All jobs</Link>
      <div className="card mt-4 flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <Logo company={job.company} size="h-16 w-16" />
        <div className="flex-1">
          <h1 className="text-3xl font-extrabold">{job.title}</h1>
          <p className="mt-1 text-ink-500"><Link to={`/companies/${job.company._id}`} className="font-semibold text-ink-700 hover:text-brand-600">{job.company.name}</Link> · {job.location}</p>
          <div className="mt-3 flex flex-wrap gap-2"><span className="chip bg-brand-50 text-brand-700">{job.type}</span><span className="chip bg-ink-100 text-ink-500">{job.workMode}</span>{job.company.verificationStatus === 'verified' && <span className="chip bg-emerald-50 text-emerald-700">✓ Verified company</span>}{job.status === 'draft' && <span className="chip bg-ink-100 text-ink-500">Draft</span>}</div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-6"><h2 className="text-xl font-bold">About the role</h2><p className="mt-3 whitespace-pre-line text-ink-700 leading-relaxed">{job.description}</p></section>
          {job.eligibility && <section className="card p-6"><h2 className="text-xl font-bold">Eligibility</h2><p className="mt-3 text-ink-700">{job.eligibility}</p></section>}
          <section className="card p-6"><h2 className="text-xl font-bold">Skills</h2><div className="mt-3 flex flex-wrap gap-2">{job.skills.length ? job.skills.map((s) => <span key={s} className="chip bg-brand-50 text-brand-700">{s}</span>) : <span className="text-sm text-ink-500">Not specified</span>}</div></section>
          <section className="card p-6"><h2 className="text-xl font-bold">About {job.company.name}</h2><p className="mt-3 text-ink-700">{job.company.description || 'No description provided.'}</p>{job.company.website && <a href={job.company.website} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand-600"><Icon name="link" className="h-4 w-4" />{job.company.website}</a>}</section>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-4 p-6">
            <dl className="space-y-3 text-sm">
              {[['Salary / stipend', fmtMoney(job)], ['Experience', job.experienceMin ? `${job.experienceMin}+ years` : 'Freshers welcome'], ['Apply before', fmtDate(job.deadline)], ['Posted', fmtDate(job.createdAt)]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="text-ink-500">{k}</dt><dd className="text-right font-bold">{v}</dd></div>
              ))}
            </dl>
            {cta}
          </div>
          {user?.role === 'candidate' && <button className="flex w-full items-center justify-center gap-2 text-sm font-semibold text-ink-500 hover:text-red-600" onClick={() => setReportOpen(true)}><Icon name="flag" className="h-4 w-4" />Report this listing</button>}
        </aside>
      </div>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title={`Apply to ${job.title}`}>
        <p className="mb-3 text-sm text-ink-500">Your profile and current resume PDF will be shared with {job.company.name}. <Link to="/candidate/profile" className="font-bold text-brand-600">Update resume</Link></p>
        <label className="label" htmlFor="cover">Cover note (optional)</label>
        <textarea id="cover" rows={6} maxLength={3000} className="input" value={cover} onChange={(e) => setCover(e.target.value)} placeholder="Why are you a good fit?" />
        <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setApplyOpen(false)}>Cancel</button><button className="btn-primary" disabled={busy} onClick={apply}>{busy ? 'Submitting…' : 'Submit application'}</button></div>
      </Modal>
      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report listing">
        <label className="label" htmlFor="reason">What is wrong with it?</label>
        <textarea id="reason" rows={4} maxLength={500} className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Spam, misleading, asks for payment…" />
        <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setReportOpen(false)}>Cancel</button><button className="btn-danger" disabled={busy} onClick={report}>Send report</button></div>
      </Modal>
    </div>
  );
}
