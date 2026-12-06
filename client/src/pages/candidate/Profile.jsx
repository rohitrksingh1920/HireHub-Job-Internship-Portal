import { useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useFetch } from '../../components/useFetch';
import Icon from '../../components/Icon';
import { ErrorBox, Field, PageHeader, Spinner } from '../../components/ui';

const emptyEdu = { school: '', degree: '', field: '', startYear: '', endYear: '' };
const emptyExp = { company: '', title: '', from: '', to: '', description: '' };

export default function CandidateProfile() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/profile');
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false); const [up, setUp] = useState(false);
  const [errs, setErrs] = useState({});
  const fileRef = useRef();

  useEffect(() => { if (data) { const p = data.profile; setF({ ...p, skills: p.skills.join(', '), links: { github: '', linkedin: '', portfolio: '', ...p.links } }); } }, [data]);
  if (loading || !f) return error ? <ErrorBox message={error} onRetry={reload} /> : <Spinner />;

  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const setList = (key, i, k, v) => setF((s) => ({ ...s, [key]: s[key].map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));

  const validate = () => {
    const e = {};
    const url = (v) => { if (!v) return true; try { return ['http:', 'https:'].includes(new URL(v).protocol); } catch { return false; } };
    ['github', 'linkedin', 'portfolio'].forEach((k) => { if (!url(f.links[k])) e[k] = 'Enter a full URL starting with https://'; });
    if (f.phone && !/^[+\d][\d\s\-()]{6,19}$/.test(f.phone)) e.phone = 'Enter a valid phone number';
    setErrs(e); return !Object.keys(e).length;
  };
  const save = async (ev) => {
    ev.preventDefault();
    if (!validate()) return toast.error('Please fix the highlighted fields');
    setBusy(true);
    try { await api.put('/profile', { ...f, skills: f.skills }); toast.success('Profile saved'); reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const upload = async (file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') return toast.error('Resume must be a PDF');
    if (file.size > 2 * 1024 * 1024) return toast.error('Resume must be 2MB or smaller');
    const fd = new FormData(); fd.append('resume', file);
    setUp(true);
    try { await api.upload('/profile/resume', fd); toast.success('Resume uploaded'); reload(); }
    catch (e) { toast.error(e.message); } finally { setUp(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  return (
    <form onSubmit={save} noValidate>
      <PageHeader title="Profile & resume" subtitle="Employers see this when you apply." action={<button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="text-lg font-bold">Personal details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Headline" htmlFor="hl"><input id="hl" className="input" maxLength={120} placeholder="e.g. Frontend Developer" value={f.headline} onChange={(e) => set('headline', e.target.value)} /></Field></div>
              <Field label="Phone" error={errs.phone} htmlFor="ph"><input id="ph" className="input" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
              <Field label="Location" htmlFor="lc"><input id="lc" className="input" value={f.location} onChange={(e) => set('location', e.target.value)} /></Field>
              <div className="sm:col-span-2"><Field label="About you" htmlFor="ab"><textarea id="ab" rows={4} maxLength={2000} className="input" value={f.about} onChange={(e) => set('about', e.target.value)} /></Field></div>
              <div className="sm:col-span-2"><Field label="Skills" hint="Comma separated" htmlFor="sk"><input id="sk" className="input" placeholder="React, Node.js, Figma" value={f.skills} onChange={(e) => set('skills', e.target.value)} /></Field></div>
            </div>
          </section>

          <section className="card space-y-4 p-6">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Education</h2><button type="button" className="btn-ghost text-brand-600" onClick={() => set('education', [...f.education, { ...emptyEdu }])}><Icon name="plus" className="h-4 w-4" />Add</button></div>
            {f.education.length === 0 && <p className="text-sm text-ink-500">No education added.</p>}
            {f.education.map((e, i) => (
              <div key={i} className="grid gap-3 rounded-xl bg-ink-50 p-4 sm:grid-cols-2">
                <input aria-label="School" className="input" placeholder="School / University" value={e.school} onChange={(x) => setList('education', i, 'school', x.target.value)} />
                <input aria-label="Degree" className="input" placeholder="Degree" value={e.degree} onChange={(x) => setList('education', i, 'degree', x.target.value)} />
                <input aria-label="Field" className="input" placeholder="Field of study" value={e.field} onChange={(x) => setList('education', i, 'field', x.target.value)} />
                <div className="flex gap-2"><input aria-label="Start year" className="input" type="number" placeholder="Start" value={e.startYear || ''} onChange={(x) => setList('education', i, 'startYear', x.target.value)} /><input aria-label="End year" className="input" type="number" placeholder="End" value={e.endYear || ''} onChange={(x) => setList('education', i, 'endYear', x.target.value)} />
                  <button type="button" className="btn-ghost !px-2 text-red-600" aria-label="Remove education" onClick={() => set('education', f.education.filter((_, j) => j !== i))}><Icon name="trash" className="h-4 w-4" /></button></div>
              </div>
            ))}
          </section>

          <section className="card space-y-4 p-6">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Experience</h2><button type="button" className="btn-ghost text-brand-600" onClick={() => set('experience', [...f.experience, { ...emptyExp }])}><Icon name="plus" className="h-4 w-4" />Add</button></div>
            {f.experience.length === 0 && <p className="text-sm text-ink-500">No experience added. Internships and projects count too.</p>}
            {f.experience.map((e, i) => (
              <div key={i} className="grid gap-3 rounded-xl bg-ink-50 p-4 sm:grid-cols-2">
                <input aria-label="Company" className="input" placeholder="Company" value={e.company} onChange={(x) => setList('experience', i, 'company', x.target.value)} />
                <input aria-label="Title" className="input" placeholder="Title" value={e.title} onChange={(x) => setList('experience', i, 'title', x.target.value)} />
                <input aria-label="From" className="input" placeholder="From (2024-01)" value={e.from} onChange={(x) => setList('experience', i, 'from', x.target.value)} />
                <input aria-label="To" className="input" placeholder="To (or Present)" value={e.to} onChange={(x) => setList('experience', i, 'to', x.target.value)} />
                <div className="flex gap-2 sm:col-span-2"><textarea aria-label="Description" rows={2} className="input" placeholder="What did you do?" value={e.description} onChange={(x) => setList('experience', i, 'description', x.target.value)} />
                  <button type="button" className="btn-ghost !px-2 text-red-600" aria-label="Remove experience" onClick={() => set('experience', f.experience.filter((_, j) => j !== i))}><Icon name="trash" className="h-4 w-4" /></button></div>
              </div>
            ))}
          </section>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <section className="card p-6">
            <h2 className="text-lg font-bold">Resume (PDF)</h2>
            {f.resumeUrl ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-brand-50 p-3"><Icon name="file" className="h-8 w-8 shrink-0 text-brand-600" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{f.resumeName}</p><button type="button" className="text-xs font-bold text-brand-600" onClick={() => api.openResume(f.resumeUrl).catch((e) => toast.error(e.message))}>Preview</button></div></div>
            ) : <p className="mt-3 text-sm text-ink-500">No resume yet. You need one to apply.</p>}
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" id="resume" onChange={(e) => upload(e.target.files[0])} />
            <label htmlFor="resume" className={`btn-outline mt-4 w-full cursor-pointer ${up ? 'pointer-events-none opacity-50' : ''}`}><Icon name="upload" className="h-4 w-4" />{up ? 'Uploading…' : f.resumeUrl ? 'Replace resume' : 'Upload resume'}</label>
            <p className="mt-2 text-xs text-ink-400">PDF only, max 2MB. Past applications keep the version you applied with.</p>
          </section>
          <section className="card space-y-4 p-6">
            <h2 className="text-lg font-bold">Links</h2>
            {[['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['portfolio', 'Portfolio']].map(([k, l]) => (
              <Field key={k} label={l} error={errs[k]} htmlFor={k}><input id={k} className="input" placeholder="https://" value={f.links[k]} onChange={(e) => set('links', { ...f.links, [k]: e.target.value })} /></Field>
            ))}
          </section>
        </div>
      </div>
    </form>
  );
}
