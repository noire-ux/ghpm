'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Icon from '@/components/ui/Icon';
import { PrismMark } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Common';
import { useAuth } from '@/components/auth/AuthProvider';
import { api } from '@/lib/api';

export default function AppShell({ nav, children, area = 'Workspace' }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, signOut } = useAuth();

  const isActive = (href) =>
    pathname === href || (href !== '/dashboard' && href !== '/admin' && pathname.startsWith(href));
  const current = nav.find((n) => isActive(n.href));

  async function logout() {
    try {
      await api('/activity', { method: 'POST', body: { action: 'logout' } });
    } catch {}
    await signOut();
    router.replace(area === 'Admin' ? '/admin/login' : '/login');
  }

  return (
    <div className="shell">
      <aside className="rail" aria-label="Navigasi utama">
        <Link href="/" className="brand" aria-label="Beranda PRISM STUDIO">
          <PrismMark size={26} dark />
        </Link>
        <hr />
        <nav className="rail-nav">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={`rail-item ${isActive(n.href) ? 'active' : ''}`} aria-label={n.label}>
              <Icon name={n.icon} size={21} />
              <span className="tip">{n.label}</span>
            </Link>
          ))}
        </nav>
        <div className="spacer" />
        <hr />
        <button className="rail-item" onClick={logout} aria-label="Keluar">
          <Icon name="logout" size={21} />
          <span className="tip">Keluar</span>
        </button>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="title">
            <span className="pill">{area}</span>
            <h1>{current?.label || 'PRISM STUDIO'}</h1>
          </div>
          <div className="tools">
            <div className="userchip">
              <Avatar name={profile?.full_name || profile?.email} />
              <div className="meta">
                <b>{profile?.full_name || profile?.username || 'Pengguna'}</b>
                <span>{profile?.role === 'admin' ? 'Administrator' : profile?.email}</span>
              </div>
            </div>
          </div>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
