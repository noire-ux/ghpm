'use client';

import Link from 'next/link';
import { useState } from 'react';
import AuthShell, { friendlyAuthError } from '@/components/auth/AuthShell';
import { Alert } from '@/components/ui/Common';
import Icon from '@/components/ui/Icon';
import { getSupabase } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const site = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
      const { error: err } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${site.replace(/\/$/, '')}/reset-password`,
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(friendlyAuthError(err.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      heading="Lupa password? Tenang, kami bantu."
      sub={{ title: 'Reset password', text: 'Masukkan email akun Anda. Kami kirim tautan untuk membuat password baru.' }}
    >
      {sent ? (
        <>
          <Alert type="ok" icon="mail">Jika email terdaftar, tautan reset sudah dikirim. Cek kotak masuk (dan folder spam).</Alert>
          <Link href="/login" className="btn lg block">Kembali ke login</Link>
        </>
      ) : (
        <form onSubmit={onSubmit}>
          {error && <Alert type="err">{error}</Alert>}
          <div className="field">
            <label htmlFor="email">Email</label>
            <div className="input-icon">
              <Icon name="mail" size={18} className="icon-l" />
              <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@email.com" required />
            </div>
          </div>
          <button className="btn primary lg block" disabled={busy}>
            {busy ? <span className="spinner" /> : 'Kirim tautan reset'}
          </button>
        </form>
      )}
      {!sent && <p className="auth-foot"><Link href="/login">← Kembali ke login</Link></p>}
    </AuthShell>
  );
}
