import { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Field, PageHeader } from '../components/ui';

export default function Settings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errs, setErrs] = useState({}); const [busy, setBusy] = useState('');

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setErrs({ name: 'Name must be at least 2 characters' });
    setErrs({}); setBusy('name');
    try { const d = await api.patch('/auth/me', { name }); setUser(d.user); toast.success('Account updated'); } catch (e2) { toast.error(e2.message); } finally { setBusy(''); }
  };
  const savePw = async (e) => {
    e.preventDefault();
    const er = {};
    if (!pw.currentPassword) er.currentPassword = 'Enter your current password';
    if (pw.newPassword.length < 8 || !/[A-Za-z]/.test(pw.newPassword) || !/\d/.test(pw.newPassword)) er.newPassword = 'Min 8 characters with a letter and a number';
    if (pw.confirm !== pw.newPassword) er.confirm = 'Passwords do not match';
    setErrs(er); if (Object.keys(er).length) return;
    setBusy('pw');
    try { await api.patch('/auth/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword }); toast.success('Password changed'); setPw({ currentPassword: '', newPassword: '', confirm: '' }); }
    catch (e2) { toast.error(e2.message); } finally { setBusy(''); }
  };
  return (
    <>
      <PageHeader title="Account settings" />
      <div className="grid max-w-4xl gap-6 md:grid-cols-2">
        <form onSubmit={saveName} className="card space-y-4 p-6" noValidate>
          <h2 className="text-lg font-bold">Account</h2>
          <Field label="Full name" error={errs.name} htmlFor="n"><input id="n" className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Email" htmlFor="e" hint="Email cannot be changed"><input id="e" className="input bg-ink-50" value={user.email} disabled /></Field>
          <Field label="Role" htmlFor="r"><input id="r" className="input bg-ink-50 capitalize" value={user.role} disabled /></Field>
          <button className="btn-primary" disabled={busy === 'name'}>Save changes</button>
        </form>
        <form onSubmit={savePw} className="card space-y-4 p-6" noValidate>
          <h2 className="text-lg font-bold">Change password</h2>
          <Field label="Current password" error={errs.currentPassword} htmlFor="cp"><input id="cp" type="password" autoComplete="current-password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
          <Field label="New password" error={errs.newPassword} htmlFor="np"><input id="np" type="password" autoComplete="new-password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
          <Field label="Confirm new password" error={errs.confirm} htmlFor="cnp"><input id="cnp" type="password" autoComplete="new-password" className="input" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
          <button className="btn-primary" disabled={busy === 'pw'}>Update password</button>
        </form>
      </div>
    </>
  );
}
