import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../components/useFetch';
import Icon from '../../components/Icon';
import { ConfirmModal, Empty, ErrorBox, PageHeader, Spinner, StatusBadge, fmtDate } from '../../components/ui';

export default function EmployerJobs() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/jobs/mine');
  const [target, setTarget] = useState(null); const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    try { await api.del(`/jobs/${target._id}`); toast.success('Job deleted'); setTarget(null); reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const toggle = async (j) => {
    try { await api.put(`/jobs/${j._id}`, { ...j, status: j.status === 'published' ? 'closed' : 'published', deadline: j.deadline }); toast.success(j.status === 'published' ? 'Job closed' : 'Job published'); reload(); }
    catch (e) { toast.error(e.message); }
  };
  return (
    <>
      <PageHeader title="My jobs" subtitle="Manage your openings and review applicants." action={<Link to="/employer/jobs/new" className="btn-primary"><Icon name="plus" className="h-4 w-4" />Post a job</Link>} />
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.jobs.length === 0 ? <Empty icon="briefcase" title="No jobs posted" action={<Link to="/employer/jobs/new" className="btn-primary">Post your first job</Link>}>Create a company profile, then publish a job or internship.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400"><tr><th className="p-4">Title</th><th className="p-4">Type</th><th className="p-4">Status</th><th className="p-4">Deadline</th><th className="p-4">Applicants</th><th className="p-4 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-ink-100">
              {data.jobs.map((j) => (
                <tr key={j._id}>
                  <td className="p-4"><Link to={`/jobs/${j._id}`} className="font-bold hover:text-brand-600">{j.title}</Link><p className="text-xs text-ink-500">{j.location} · {j.workMode}</p></td>
                  <td className="p-4">{j.type}</td>
                  <td className="p-4"><StatusBadge status={j.status} /></td>
                  <td className="p-4">{fmtDate(j.deadline)}</td>
                  <td className="p-4"><Link to={`/employer/jobs/${j._id}/applicants`} className="chip bg-brand-50 text-brand-700 hover:bg-brand-100">{j.applicantCount} applicants</Link></td>
                  <td className="p-4"><div className="flex justify-end gap-1">
                    <button className="btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => toggle(j)}>{j.status === 'published' ? 'Close' : 'Publish'}</button>
                    <Link to={`/employer/jobs/${j._id}/edit`} className="btn-ghost !px-2.5 !py-1.5" aria-label="Edit"><Icon name="edit" className="h-4 w-4" /></Link>
                    <button className="btn-ghost !px-2.5 !py-1.5 text-red-600" aria-label="Delete" onClick={() => setTarget(j)}><Icon name="trash" className="h-4 w-4" /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmModal open={!!target} message={`"${target?.title}" and all of its applications will be permanently deleted.`} busy={busy} onConfirm={remove} onClose={() => setTarget(null)} />
    </>
  );
}
