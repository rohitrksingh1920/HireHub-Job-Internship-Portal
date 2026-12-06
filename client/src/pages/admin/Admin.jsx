import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../components/useFetch';
import { ConfirmModal, Empty, ErrorBox, PageHeader, Pagination, Spinner, StatCard, StatusBadge, fmtDate } from '../../components/ui';

export function AdminOverview() {
  const { data, loading, error, reload } = useFetch('/admin/stats');
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Admin overview" subtitle="Platform health at a glance." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total users" value={data.users} icon="users" tone="brand" />
        <StatCard label="Candidates" value={data.candidates} icon="user" />
        <StatCard label="Employers" value={data.employers} icon="building" />
        <StatCard label="Live jobs" value={data.jobs} icon="briefcase" />
        <StatCard label="Applications" value={data.applications} icon="file" />
        <StatCard label="Companies" value={data.companies} icon="building" />
        <StatCard label="Pending verification" value={data.pendingCompanies} icon="shield" tone="sun" />
        <StatCard label="Reported listings" value={data.reported} icon="flag" tone="dark" />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[['/admin/users', 'Manage users'], ['/admin/companies', 'Verify companies'], ['/admin/reports', 'Review reports']].map(([to, l]) => <Link key={to} to={to} className="card p-5 font-display text-lg font-bold hover:border-brand-200 hover:text-brand-600">{l} →</Link>)}
      </div>
    </>
  );
}

export function AdminUsers() {
  const toast = useToast();
  const [q, setQ] = useState(''); const [role, setRole] = useState(''); const [page, setPage] = useState(1); const [term, setTerm] = useState('');
  const { data, loading, error, reload } = useFetch('/admin/users', { q: term, role, page });
  const [target, setTarget] = useState(null); const [busy, setBusy] = useState(false);
  const toggle = async (u) => { try { await api.patch(`/admin/users/${u._id}/status`, { status: u.status === 'active' ? 'suspended' : 'active' }); toast.success('User updated'); reload(); } catch (e) { toast.error(e.message); } };
  const remove = async () => { setBusy(true); try { await api.del(`/admin/users/${target._id}`); toast.success('User deleted'); setTarget(null); reload(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  return (
    <>
      <PageHeader title="Users" />
      <form className="mb-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setTerm(q); }}>
        <input className="input !w-64" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
        <select className="input !w-40" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Role"><option value="">All roles</option><option value="candidate">Candidates</option><option value="employer">Employers</option><option value="admin">Admins</option></select>
        <button className="btn-primary">Search</button>
      </form>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.users.length === 0 ? <Empty icon="users" title="No users found" /> : (
        <>
          <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400"><tr><th className="p-4">Name</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4">Joined</th><th className="p-4 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-ink-100">{data.users.map((u) => (
              <tr key={u._id}><td className="p-4"><p className="font-bold">{u.name}</p><p className="text-xs text-ink-500">{u.email}</p></td><td className="p-4 capitalize">{u.role}</td><td className="p-4"><StatusBadge status={u.status} /></td><td className="p-4">{fmtDate(u.createdAt)}</td>
                <td className="p-4 text-right">{u.role !== 'admin' && <><button className="btn-ghost !py-1.5 text-xs" onClick={() => toggle(u)}>{u.status === 'active' ? 'Suspend' : 'Reactivate'}</button><button className="btn-ghost !py-1.5 text-xs text-red-600" onClick={() => setTarget(u)}>Delete</button></>}</td></tr>))}</tbody>
          </table></div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
      <ConfirmModal open={!!target} message={`Delete ${target?.name} and everything they own (profile, company, jobs, applications)? This cannot be undone.`} busy={busy} onConfirm={remove} onClose={() => setTarget(null)} />
    </>
  );
}

export function AdminCompanies() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch('/admin/companies', { status });
  const set = async (c, s) => { try { await api.patch(`/admin/companies/${c._id}/verification`, { status: s }); toast.success(`Company ${s}`); reload(); } catch (e) { toast.error(e.message); } };
  return (
    <>
      <PageHeader title="Companies" subtitle="Verify employers so candidates can trust listings." />
      <div className="mb-5 flex flex-wrap gap-2">{['', 'pending', 'verified', 'rejected'].map((t) => <button key={t} onClick={() => setStatus(t)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${status === t ? 'bg-ink-900 text-white' : 'bg-white text-ink-500 hover:bg-ink-100'}`}>{t || 'All'}</button>)}</div>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.companies.length === 0 ? <Empty icon="building" title="No companies" /> : (
        <div className="grid gap-4 md:grid-cols-2">{data.companies.map((c) => (
          <article key={c._id} className="card p-5">
            <div className="flex items-start justify-between gap-3"><div><Link to={`/companies/${c._id}`} className="font-display text-lg font-bold hover:text-brand-600">{c.name}</Link><p className="text-xs text-ink-500">{c.owner?.name} · {c.owner?.email}</p></div><StatusBadge status={c.verificationStatus} /></div>
            <p className="mt-3 line-clamp-2 text-sm text-ink-500">{c.description || 'No description.'}</p>
            <div className="mt-4 flex gap-2"><button className="btn-primary !py-1.5 text-xs" disabled={c.verificationStatus === 'verified'} onClick={() => set(c, 'verified')}>Verify</button><button className="btn-ghost !py-1.5 text-xs text-red-600" disabled={c.verificationStatus === 'rejected'} onClick={() => set(c, 'rejected')}>Reject</button></div>
          </article>))}</div>
      )}
    </>
  );
}

export function AdminReports() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/admin/reported-jobs');
  const [target, setTarget] = useState(null); const [busy, setBusy] = useState(false);
  const dismiss = async (j) => { try { await api.patch(`/admin/jobs/${j._id}/dismiss-reports`); toast.success('Reports dismissed'); reload(); } catch (e) { toast.error(e.message); } };
  const remove = async () => { setBusy(true); try { await api.patch(`/admin/jobs/${target._id}/remove`); toast.success('Listing removed. Employer notified.'); setTarget(null); reload(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  return (
    <>
      <PageHeader title="Reported listings" />
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.jobs.length === 0 ? <Empty icon="flag" title="No reported listings">Reports from candidates will show up here.</Empty> : (
        <div className="space-y-4">{data.jobs.map((j) => (
          <article key={j._id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><Link to={`/jobs/${j._id}`} className="font-display text-lg font-bold hover:text-brand-600">{j.title}</Link><p className="text-sm text-ink-500">{j.company?.name} · {j.reports.length} report(s)</p></div>
              <div className="flex gap-2"><button className="btn-ghost text-xs" onClick={() => dismiss(j)}>Dismiss</button><button className="btn-danger text-xs" onClick={() => setTarget(j)}>Remove listing</button></div></div>
            <ul className="mt-3 space-y-1.5 text-sm">{j.reports.map((r) => <li key={r._id} className="rounded-lg bg-red-50 px-3 py-2"><b>{r.user?.name || 'User'}:</b> {r.reason}</li>)}</ul>
          </article>))}</div>
      )}
      <ConfirmModal open={!!target} title="Remove listing?" confirmLabel="Remove" message={`"${target?.title}" will be taken down and the employer notified.`} busy={busy} onConfirm={remove} onClose={() => setTarget(null)} />
    </>
  );
}
