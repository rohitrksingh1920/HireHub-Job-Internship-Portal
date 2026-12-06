import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../components/useFetch';
import { Logo } from '../../components/JobCard';
import { ErrorBox, Field, PageHeader, Spinner, StatusBadge } from '../../components/ui';

const blank = { name: '', description: '', website: '', logo: '', industry: '', location: '', size: '', recruiterName: '', recruiterPhone: '' };

export default function Company() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/companies/mine');
  const [f, setF] = useState(blank); const [errs, setErrs] = useState({}); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data?.company) setF({ ...blank, ...data.company }); }, [data]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const c = data.company;
  const bind = (k) => ({ id: k, value: f[k] || '', onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    const er = {}; const url = (v) => { try { return ['http:', 'https:'].includes(new URL(v).protocol); } catch { return false; } };
    if (!f.name.trim()) er.name = 'Company name is required';
    if (f.website && !url(f.website)) er.website = 'Enter a full URL starting with https://';
    if (f.logo && !url(f.logo)) er.logo = 'Enter a full image URL starting with https://';
    setErrs(er); if (Object.keys(er).length) return;
    setBusy(true);
    try { c ? await api.put(`/companies/${c._id}`, f) : await api.post('/companies', f); toast.success(c ? 'Company updated' : 'Company created. You can now post jobs!'); reload(); }
    catch (e2) { toast.error(e2.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} noValidate>
      <PageHeader title="Company profile" subtitle="This is shown on your job listings." action={<div className="flex items-center gap-3">{c && <StatusBadge status={c.verificationStatus} />}<button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : c ? 'Save changes' : 'Create company'}</button></div>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <section className="card space-y-4 p-6">
          <Field label="Company name *" error={errs.name} htmlFor="name"><input className="input" maxLength={100} {...bind('name')} /></Field>
          <Field label="Description" htmlFor="description"><textarea rows={5} maxLength={3000} className="input" {...bind('description')} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Website" error={errs.website} htmlFor="website"><input className="input" placeholder="https://" {...bind('website')} /></Field>
            <Field label="Logo URL" error={errs.logo} htmlFor="logo"><input className="input" placeholder="https://…/logo.png" {...bind('logo')} /></Field>
            <Field label="Industry" htmlFor="industry"><input className="input" {...bind('industry')} /></Field>
            <Field label="Location" htmlFor="location"><input className="input" {...bind('location')} /></Field>
            <Field label="Company size" htmlFor="size"><select className="input" {...bind('size')}><option value="">Select…</option>{['1-10', '11-50', '51-200', '201-1000', '1000+'].map((s) => <option key={s}>{s}</option>)}</select></Field>
          </div>
          <h3 className="pt-2 text-base font-bold">Recruiter details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Recruiter name" htmlFor="recruiterName"><input className="input" {...bind('recruiterName')} /></Field>
            <Field label="Recruiter phone" htmlFor="recruiterPhone"><input className="input" {...bind('recruiterPhone')} /></Field>
          </div>
        </section>
        <aside className="card h-fit p-6 text-center"><div className="flex justify-center"><Logo company={f} size="h-20 w-20" /></div><p className="mt-3 font-display text-lg font-bold">{f.name || 'Your company'}</p><p className="text-sm text-ink-500">{[f.industry, f.location].filter(Boolean).join(' · ') || 'Preview'}</p>
          {c && <p className="mt-4 rounded-xl bg-ink-50 p-3 text-xs text-ink-500">Verification is reviewed by an admin. Verified companies get a ✓ badge on listings.</p>}</aside>
      </div>
    </form>
  );
}
