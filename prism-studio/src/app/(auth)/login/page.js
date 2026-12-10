'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthShell, { PasswordInput, friendlyAuthError } from '@/components/auth/AuthShell';
import { Alert } from '@/components/ui/Common';
import Icon from '@/components/ui/Icon';
import { getSupabase } from '@/lib/supabase/client';
import { api } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const sb = getSupabase();
      const { data, error: err } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (err) throw err;

      const { data: prof } = await sb.from('profiles').select('role,status').eq('id', data.user.id).maybeSingle();
      if (prof?.status === 'suspended') {
        await sb.auth.signOut();
        throw new Error('Akun Anda ditangguhkan. Hubungi admin.');
      }
      api('/activity', { method: 'POST', body: { action: 'login' } }).catch(() => {});

      const next = new URLSearchParams(window.location.search).get('next');
      const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
      router.replace(safeNext || (prof?.role === 'admin' ? '/admin' : '/dashboard'));
    } catch (err) {
      setError(friendlyAuthError(err.message));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      heading="Selamat datang kembali di studio Anda."
      sub={{ title: 'Masuk', text: 'Login untuk mengelola repository GitHub Anda.' }}
    >
      <form onSubmit={onSubmit}>
        {error && <Alert type="err">{error}</Alert>}
        <div className="field">
          <label htmlFor="email">Email</label>
          <div className="input-icon">
            <Icon name="mail" size={18} className="icon-l" />
            <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@email.com" autoComplete="email" required />
          </div>
        </div>
        <div className="field">
          <div className="row between">
            <label htmlFor="password">Password</label>
            <Link href="/forgot-password" className="xs muted" style={{ textDecoration: 'underline' }}>Lupa password?</Link>
          </div>
          <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        <button className="btn primary lg block" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Masuk'}
        </button>
      </form>
      <p className="auth-foot">
        Belum punya akun? <Link href="/register">Daftar gratis</Link>
        <br />
        <Link href="/admin/login" className="xs" style={{ opacity: 0.7, fontWeight: 500 }}>Masuk sebagai Admin →</Link>
      </p>
    </AuthShell>
  );
}
