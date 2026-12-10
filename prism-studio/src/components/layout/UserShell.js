'use client';

import { AuthGuard } from '@/components/auth/Guards';
import { useAuth } from '@/components/auth/AuthProvider';
import AppShell from './AppShell';

const BASE = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/dashboard/repos', label: 'Repositori', icon: 'repo' },
  { href: '/dashboard/upload', label: 'Upload & Extract', icon: 'upload' },
  { href: '/dashboard/settings', label: 'Pengaturan', icon: 'settings' },
];

function Inner({ children }) {
  const { profile } = useAuth();
  const nav = profile?.role === 'admin' ? [...BASE, { href: '/admin', label: 'Admin Console', icon: 'shield' }] : BASE;
  return <AppShell nav={nav} area="Workspace">{children}</AppShell>;
}

export default function UserShell({ children }) {
  return (
    <AuthGuard>
      <Inner>{children}</Inner>
    </AuthGuard>
  );
}
