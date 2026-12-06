import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../components/useFetch';
import { ErrorBox, Field, PageHeader, Spinner } from '../../components/ui';

const blank = { title: '', description: '', type: 'Full-time', workMode: 'On-site', location: '', salaryMin: '', salaryMax: '', salaryNote: 'per month', skills: '', experienceMin: 0, eligibility: '', deadline: '', status: 'published' };
const day = (d) => new Date(d).toISOString().slice(0, 10);

export default function JobForm() {
  const { id } = useParams(); const nav = useNavigate(); const toast = useToast();
  const company = useFetch('/companies/mine');
  const existing = useFetch(id ? `/jobs/${id}` : '/jobs/stats/public');
  const [f, setF] = useState(blank); const [errs, setErrs] = useState({}); const [busy, setBusy] = useState(false);
  useEffect(() => { if (id && existing.data?.job) { const j = existing.data.job; setF({ ...blank, ...j, skills: j.skills.join(', '), deadline: day(j.deadline) }); } }, [id, existing.data]);

  if (company.loading || existing.loading) return <Spinner />;
  if (existing.error && id) return <ErrorBox message={existing.error} />;
  if (!company.data?.company) return <div className="card p-8 text-center"><p className="font-bold">Create your company profile first.</p><Link to="/employer/company" className="btn-primary mt-4">Go to company profile</Link></div>;
  const bind = (k) => ({ id: k, value: f[k] ?? '', onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  const submit = async (status) => {
    const er = {};
    if (!f.title.trim()) er.title = 'Title is required';
    if (!f.description.trim()) er.description = 'Description is required';
    if (!f.location.trim()) er.location = 'Location is required';
    if (!f.deadline) er.deadline = 'Choose an application deadline';
    else if (status === 'published' && new Date(f.deadline) < new Date(day(new Date()))) er.deadline = 'Deadline cannot be in the past';
    if (f.salaryMax && Number(f.salaryMax) < Number(f.salaryMin || 0)) er.salaryMax = 'Max must be greater than min';
    setErrs(er); if (Object.keys(er).length) return toast.error('Please fix the highlighted fields');
    setBusy(true);
    const body = { ...f, status };
    try {
      if (id) await api.put(`/jobs/${id}`, body); else await api.post('/jobs', body);
      toast.success(id ? 'Job updated' : status === 'draft' ? 'Draft saved' : 'Job published'); nav('/employer/jobs');
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title={id ? 'Edit job' : 'Post a job or internship'} subtitle={company.data.company.name} />
      <form onSubmit={(e) => { e.preventDefault(); submit(f.status === 'draft' || f.status === 'closed' ? f.status : 'published'); }} noValidate className="card max-w-4xl space-y-5 p-6">
        <Field label="Job title *" error={errs.title} htmlFor="title"><input className="input" maxLength={120} placeholder="e.g. Frontend Developer" {...bind('title')} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Type *" htmlFor="type"><select className="input" {...bind('type')}>{['Full-time', 'Part-time', 'Internship', 'Contract'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Work mode" htmlFor="workMode"><select className="input" {...bind('workMode')}>{['On-site', 'Remote', 'Hybrid'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Location *" error={errs.location} htmlFor="location"><input className="input" {...bind('location')} /></Field>
        </div>
        <Field label="Description *" error={errs.description} htmlFor="description"><textarea rows={7} maxLength={8000} className="input" placeholder="Responsibilities, requirements, perks…" {...bind('description')} /></Field>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Salary / stipend min (₹)" htmlFor="salaryMin"><input type="number" min="0" className="input" {...bind('salaryMin')} /></Field>
          <Field label="Max (₹)" error={errs.salaryMax} htmlFor="salaryMax"><input type="number" min="0" className="input" {...bind('salaryMax')} /></Field>
          <Field label="Period" htmlFor="salaryNote"><input className="input" placeholder="per month" {...bind('salaryNote')} /></Field>
          <Field label="Min. experience (yrs)" htmlFor="experienceMin"><input type="number" min="0" className="input" {...bind('experienceMin')} /></Field>
        </div>
        <Field label="Skills" hint="Comma separated" htmlFor="skills"><input className="input" placeholder="React, Node.js" {...bind('skills')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Eligibility" htmlFor="eligibility"><input className="input" placeholder="e.g. Final-year students" {...bind('eligibility')} /></Field>
          <Field label="Application deadline *" error={errs.deadline} htmlFor="deadline"><input type="date" className="input" {...bind('deadline')} /></Field>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 pt-5">
          <Link to="/employer/jobs" className="btn-ghost">Cancel</Link>
          {(!id || f.status === 'draft') && <button type="button" className="btn-outline" disabled={busy} onClick={() => submit('draft')}>Save as draft</button>}
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : id ? (f.status === 'draft' ? 'Publish' : 'Save changes') : 'Publish job'}</button>
        </div>
      </form>
    </>
  );
}
