import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../components/useFetch';
import { Empty, ErrorBox, Modal, PageHeader, Spinner, StatusBadge, fmtDate, initials } from '../../components/ui';

const STATUSES = ['applied', 'shortlisted', 'interview', 'rejected', 'hired'];

function Detail({ id, onClose, onChanged }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(`/applications/${id}`);
  const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  const act = async (fn, msg) => { setBusy(true); try { await fn(); if (msg) toast.success(msg); await reload(); onChanged(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  const { application: a, profile: p } = data;
  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-display text-xl font-bold">{a.candidate.name}</p><a href={`mailto:${a.candidate.email}`} className="text-brand-600">{a.candidate.email}</a>{p?.phone && <span className="text-ink-500"> · {p.phone}</span>}</div>
        <StatusBadge status={a.status} />
      </div>
      <div><p className="label">Update status</p><div className="flex flex-wrap gap-2">{STATUSES.map((s) => <button key={s} disabled={busy || a.status === s} onClick={() => act(() => api.patch(`/applications/${a._id}/status`, { status: s }), `Marked ${s}. Candidate notified.`)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize ${a.status === s ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-700 hover:bg-brand-100'}`}>{s}</button>)}</div></div>
      {a.resumeSnapshot?.file && <button className="btn-outline" onClick={() => api.openResume(a.resumeSnapshot.file).catch((e) => toast.error(e.message))}>View resume · {a.resumeSnapshot.name}</button>}
      {a.coverLetter && <div><p className="label">Cover note</p><p className="whitespace-pre-line rounded-xl bg-ink-50 p-4">{a.coverLetter}</p></div>}
      {p && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-ink-50 p-4 sm:col-span-2"><p className="font-bold">{p.headline || 'No headline'}</p><p className="mt-1 text-ink-500">{p.location}</p>{p.about && <p className="mt-2">{p.about}</p>}</div>
          <div><p className="label">Skills</p><div className="flex flex-wrap gap-1.5">{p.skills.map((s) => <span key={s} className="chip bg-brand-50 text-brand-700">{s}</span>)}{!p.skills.length && <span className="text-ink-400">None listed</span>}</div></div>
          <div><p className="label">Links</p><ul className="space-y-1">{Object.entries(p.links || {}).filter(([, v]) => v).map(([k, v]) => <li key={k}><a className="font-semibold capitalize text-brand-600" href={v} target="_blank" rel="noopener noreferrer">{k}</a></li>)}{!Object.values(p.links || {}).some(Boolean) && <li className="text-ink-400">None</li>}</ul></div>
          <div><p className="label">Education</p>{p.education.map((e, i) => <p key={i}>{e.degree} {e.field && `· ${e.field}`}<br /><span className="text-ink-500">{e.school} {e.endYear && `(${e.endYear})`}</span></p>)}{!p.education.length && <span className="text-ink-400">None</span>}</div>
          <div><p className="label">Experience</p>{p.experience.map((e, i) => <p key={i}>{e.title} <span className="text-ink-500">@ {e.company}</span></p>)}{!p.experience.length && <span className="text-ink-400">None</span>}</div>
        </div>
      )}
      <div>
        <p className="label">Private notes</p>
        <ul className="mb-3 space-y-2">{a.notes.map((n) => <li key={n._id} className="rounded-lg bg-amber-50 p-3"><p>{n.text}</p><p className="mt-1 text-xs text-ink-500">{new Date(n.createdAt).toLocaleString()}</p></li>)}{!a.notes.length && <li className="text-ink-400">No notes yet.</li>}</ul>
        <div className="flex gap-2"><input className="input" placeholder="Add a note (only you can see it)" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /><button className="btn-primary" disabled={busy || !note.trim()} onClick={() => act(async () => { await api.post(`/applications/${a._id}/notes`, { text: note }); setNote(''); }, 'Note added')}>Add</button></div>
      </div>
    </div>
  );
}

export default function Applicants() {
  const { id } = useParams();
  const [status, setStatus] = useState(''); const [open, setOpen] = useState(null);
  const { data, loading, error, reload } = useFetch(`/jobs/${id}/applications`, { status });
  return (
    <>
      <Link to="/employer/jobs" className="text-sm font-semibold text-ink-500 hover:text-brand-600">← My jobs</Link>
      <PageHeader title={data?.job?.title ? `Applicants · ${data.job.title}` : 'Applicants'} subtitle="Review profiles and resumes, then shortlist, reject or schedule interviews." />
      <div className="mb-5 flex flex-wrap gap-2">{['', ...STATUSES].map((t) => <button key={t} onClick={() => setStatus(t)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${status === t ? 'bg-ink-900 text-white' : 'bg-white text-ink-500 hover:bg-ink-100'}`}>{t || 'All'}</button>)}</div>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.applications.length === 0 ? <Empty icon="users" title="No applicants">{status ? `No ${status} applicants.` : 'Applications will appear here as candidates apply.'}</Empty> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400"><tr><th className="p-4">Candidate</th><th className="p-4">Applied</th><th className="p-4">Status</th><th className="p-4">Notes</th><th className="p-4" /></tr></thead>
            <tbody className="divide-y divide-ink-100">{data.applications.map((a) => (
              <tr key={a._id} className="hover:bg-ink-50/60">
                <td className="p-4"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{initials(a.candidate?.name)}</span><div><p className="font-bold">{a.candidate?.name}</p><p className="text-xs text-ink-500">{a.candidate?.email}</p></div></div></td>
                <td className="p-4">{fmtDate(a.appliedAt)}</td><td className="p-4"><StatusBadge status={a.status} /></td><td className="p-4">{a.notes.length}</td>
                <td className="p-4 text-right"><button className="btn-outline !py-1.5" onClick={() => setOpen(a._id)}>Review</button></td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} title="Application" wide>{open && <Detail id={open} onClose={() => setOpen(null)} onChanged={reload} />}</Modal>
    </>
  );
}
