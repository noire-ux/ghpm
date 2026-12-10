'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthShell, { PasswordInput, friendlyAuthError } from '@/components/auth/AuthShell';
import { Alert } from '@/components/ui/Common';
import Icon from '@/components/ui/Icon';
import { getSupabase } from '@/lib/supabase/client';
import { passwordScore } from '@/lib/utils';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ full_name: '', username: '', email: '', password: '', confirm: '', agree: false });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const score = passwordScore(form.password);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    const username = form.username.trim().toLowerCase();
    if (username && !/^[a-z0-9_]{3,24}$/.test(username)) return setError('Username 3–24 karakter: huruf kecil, angka, atau underscore.');
    if (form.password.length < 8) return setError('Password minimal 8 karakter.');
    if (form.password !== form.confirm) return setError('Konfirmasi password tidak sama.');
    if (!form.agree) return setError('Anda harus menyetujui syarat penggunaan.');

    setBusy(true);
    try {
      const sb = getSupabase();
      const { data, error: err } = await sb.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: { full_name: form.full_name.trim(), username },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      if (err) throw err;
      if (data.session) router.replace('/dashboard');
      else setDone(true);
    } catch (err) {
      setError(friendlyAuthError(err.message));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <AuthShell heading="Satu langkah lagi menuju studio Anda." sub={{ title: 'Cek email Anda', text: `Kami mengirim tautan verifikasi ke ${form.email}.` }}>
        <Alert type="ok" icon="mail">Klik tautan di email untuk mengaktifkan akun, lalu login. Periksa folder spam bila belum masuk.</Alert>
        <Link href="/login" className="btn primary lg block">Ke halaman login</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      heading="Mulai kelola GitHub dengan gaya."
      sub={{ title: 'Buat akun', text: 'Gratis. Hubungkan GitHub Anda setelah mendaftar.' }}
    >
      <form onSubmit={onSubmit}>
        {error && <Alert type="err">{error}</Alert>}
        <div className="field">
          <label htmlFor="full_name">Nama lengkap</label>
          <div className="input-icon">
            <Icon name="user" size={18} className="icon-l" />
            <input id="full_name" className="input" value={form.full_name} onChange={set('full_name')} placeholder="Nama Anda" autoComplete="name" required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="username">Username <span className="dim">(opsional)</span></label>
          <input id="username" className="input" value={form.username} onChange={set('username')} placeholder="prism_user" autoComplete="username" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <div className="input-icon">
            <Icon name="mail" size={18} className="icon-l" />
            <input id="email" className="input" type="email" value={form.email} onChange={set('email')} placeholder="kamu@email.com" autoComplete="email" required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
          <div className="strength" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => <i key={i} className={i < score ? 'on' : ''} />)}
          </div>
        </div>
        <div className="field">
          <label htmlFor="confirm">Konfirmasi password</label>
          <PasswordInput id="confirm" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </div>
        <label className="check">
          <input type="checkbox" checked={form.agree} onChange={set('agree')} />
          <span>Saya menyetujui syarat penggunaan dan kebijakan privasi PRISM STUDIO.</span>
        </label>
        <button className="btn primary lg block" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Daftar'}
        </button>
      </form>
      <p className="auth-foot">Sudah punya akun? <Link href="/login">Masuk</Link></p>
    </AuthShell>
  );
}
