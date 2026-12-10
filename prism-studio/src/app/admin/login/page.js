'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthShell, { PasswordInput, friendlyAuthError } from '@/components/auth/AuthShell';
import { Alert } from '@/components/ui/Common';
import Icon from '@/components/ui/Icon';
import { useAuth } from '@/components/auth/AuthProvider';
import { getSupabase } from '@/lib/supabase/client';
import { api } from '@/lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Sudah login sebagai admin → langsung ke konsol
  useEffect(() => {
    if (!loading && user && profile?.role === 'admin') router.replace('/admin');
  }, [loading, user, profile, router]);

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
        throw new Error('Akun ditangguhkan.');
      }
      if (prof?.role !== 'admin') {
        await sb.auth.signOut();
        throw new Error('Akun ini bukan administrator. Gunakan halaman login pengguna.');
      }
      api('/activity', { method: 'POST', body: { action: 'login' } }).catch(() => {});
      router.replace('/admin');
    } catch (err) {
      setError(friendlyAuthError(err.message));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      admin
      heading="Konsol administrator PRISM STUDIO."
      sub={{ title: 'Admin Login', text: 'Area khusus administrator. Akses tercatat di log aktivitas.' }}
    >
      <form onSubmit={onSubmit}>
        {error && <Alert type="err">{error}</Alert>}
        <div className="field">
          <label htmlFor="email">Email admin</label>
          <div className="input-icon">
            <Icon name="shield" size={18} className="icon-l" />
            <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@email.com" autoComplete="email" required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        <button className="btn primary lg block" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Masuk ke Konsol'}
        </button>
      </form>
      <p className="auth-foot">
        <Link href="/forgot-password">Lupa password?</Link> · <Link href="/login">Login pengguna</Link>
      </p>
    </AuthShell>
  );
}
