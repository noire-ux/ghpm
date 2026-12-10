'use client';

import { AuthGuard } from '@/components/auth/Guards';
import AppShell from './AppShell';

const NAV = [
  { href: '/admin', label: 'Ringkasan', icon: 'dashboard' },
  { href: '/admin/users', label: 'Pengguna', icon: 'users' },
  { href: '/admin/logs', label: 'Log Aktivitas', icon: 'logs' },
  { href: '/admin/announcements', label: 'Pengumuman', icon: 'megaphone' },
  { href: '/dashboard', label: 'Workspace', icon: 'repo' },
];

export default function AdminShell({ children }) {
  return (
    <AuthGuard admin>
      <AppShell nav={NAV} area="Admin">{children}</AppShell>
    </AuthGuard>
  );
}
