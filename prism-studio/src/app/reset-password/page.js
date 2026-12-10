'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthShell, { PasswordInput, friendlyAuthError } from '@/components/auth/AuthShell';
import { Alert } from '@/components/ui/Common';
import { getSupabase } from '@/lib/supabase/client';
import { passwordScore } from '@/lib/utils';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const score = passwordScore(password);

  useEffect(() => {
    let sb;
    try { sb = getSupabase(); } catch (e) { setError(e.message); return undefined; }

    const { data: sub } = sb.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setReady(true);
    });
    // Tautan recovery diproses otomatis (detectSessionInUrl); beri waktu sebelum dianggap kedaluwarsa
    sb.auth.getSession().then(({ data }) => data.session && setReady(true));
    const t = setTimeout(() => setExpired(true), 4000);
    return () => { clearTimeout(t); sub.subscription.unsubscribe(); };
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Password minimal 8 karakter.');
    if (password !== confirm) return setError('Konfirmasi password tidak sama.');
    setBusy(true);
    try {
      const sb = getSupabase();
      const { error: err } = await sb.auth.updateUser({ password });
      if (err) throw err;
      await sb.auth.signOut();
      setDone(true);
      setTimeout(() => router.replace('/login'), 2200);
    } catch (err) {
      setError(friendlyAuthError(err.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      heading="Buat password baru yang kuat."
      sub={{ title: 'Password baru', text: 'Pilih password baru untuk akun PRISM STUDIO Anda.' }}
    >
      {done ? (
        <Alert type="ok">Password berhasil diubah. Mengalihkan ke halaman login…</Alert>
      ) : !ready ? (
        expired ? (
          <>
            <Alert type="warn">Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.</Alert>
            <Link href="/forgot-password" className="btn primary lg block">Minta tautan baru</Link>
          </>
        ) : (
          <div className="row" style={{ justifyContent: 'center', padding: 20 }}><span className="spinner" /> <span className="muted">Memverifikasi tautan…</span></div>
        )
      ) : (
        <form onSubmit={onSubmit}>
          {error && <Alert type="err">{error}</Alert>}
          <div className="field">
            <label htmlFor="pw">Password baru</label>
            <PasswordInput id="pw" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            <div className="strength" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <i key={i} className={i < score ? 'on' : ''} />)}
            </div>
          </div>
          <div className="field">
            <label htmlFor="pw2">Konfirmasi password</label>
            <PasswordInput id="pw2" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          </div>
          <button className="btn primary lg block" disabled={busy}>
            {busy ? <span className="spinner" /> : 'Simpan password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
