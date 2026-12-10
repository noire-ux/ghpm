'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { FullLoader, Alert } from '@/components/ui/Common';

/** Lindungi halaman: wajib login (dan role admin bila admin=true). */
export function AuthGuard({ children, admin = false }) {
  const { user, profile, loading, configError, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(admin ? '/admin/login' : '/login');
    else if (admin && profile && profile.role !== 'admin') router.replace('/dashboard');
  }, [loading, user, profile, admin, router]);

  if (configError) {
    return (
      <div className="fullloader" style={{ padding: 24 }}>
        <Alert type="err">{configError}</Alert>
      </div>
    );
  }
  if (loading || !user) return <FullLoader />;
  if (!profile) {
    return (
      <div className="fullloader">
        <div className="box">
          <FullLoaderInline />
          <button className="btn sm" onClick={signOut}>Keluar</button>
        </div>
      </div>
    );
  }
  if (admin && profile.role !== 'admin') return <FullLoader label="MENGALIHKAN" />;
  return children;
}

function FullLoaderInline() {
  return <span>MEMUAT PROFIL…</span>;
}

/** Halaman tamu (login/register): jika sudah login, alihkan ke dashboard. */
export function GuestOnly({ children }) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user && profile) router.replace(profile.role === 'admin' ? '/admin' : '/dashboard');
  }, [loading, user, profile, router]);

  if (loading) return <FullLoader />;
  return children;
}
