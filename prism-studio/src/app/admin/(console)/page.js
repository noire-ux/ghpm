'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import Icon from '@/components/ui/Icon';
import { Alert, Avatar } from '@/components/ui/Common';

const CARDS = [
  ['users', 'Total pengguna', 'users'],
  ['admins', 'Administrator', 'shield'],
  ['suspended', 'Ditangguhkan', 'lock'],
  ['github_connected', 'GitHub terhubung', 'github'],
  ['activity_24h', 'Aktivitas 24 jam', 'activity'],
];

export default function AdminHome() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats').then(setData).catch((e) => setError(e.message));
  }, []);

  const max = Math.max(1, ...(data?.signups || []).map((s) => s.n));

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Ringkasan</h2>
          <p>Kondisi platform PRISM STUDIO secara keseluruhan.</p>
        </div>
        <Link href="/admin/users" className="btn primary"><Icon name="users" size={16} /> Kelola pengguna</Link>
      </div>

      {error && <Alert type="err">{error}</Alert>}

      <div className="stat-grid">
        {CARDS.map(([key, label, icon]) => (
          <div key={key} className="panel stat">
            <span className="avatar"><Icon name={icon} size={18} /></span>
            <b>{data ? data.totals[key] : '–'}</b>
            <span className="muted sm">{label}</span>
          </div>
        ))}
      </div>

      <div className="bento">
        <div className="panel hero col" style={{ gap: 16, minHeight: 280 }}>
          <div className="row between"><span className="pill">Pendaftaran 14 hari</span><span className="xs muted">per hari</span></div>
          <div className="bars" role="img" aria-label="Grafik pendaftaran 14 hari terakhir">
            {(data?.signups || Array.from({ length: 14 }, () => ({ n: 0, date: '' }))).map((s, i) => (
              <div key={i} className="bar" title={`${s.date}: ${s.n}`}>
                <span className="bar-n xs">{s.n || ''}</span>
                <i style={{ height: `${Math.max(4, (s.n / max) * 100)}%` }} />
                <span className="bar-d xs dim">{s.date ? s.date.slice(8) : ''}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel side col" style={{ gap: 12 }}>
          <span className="pill" style={{ alignSelf: 'flex-start' }}>Pengguna terbaru</span>
          {(data?.latest_users || []).map((u) => (
            <div key={u.id} className="repo-li" style={{ cursor: 'default' }}>
              <Avatar name={u.full_name || u.email} size="sm" />
              <span className="grow ellipsis"><b>{u.full_name || u.email.split('@')[0]}</b><small>{u.email} · {timeAgo(u.created_at)}</small></span>
              {u.role === 'admin' && <span className="badge info">admin</span>}
            </div>
          ))}
          {!data && [0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 44 }} />)}
          <span className="grow" />
          <Link href="/admin/users" className="btn primary block">Semua pengguna</Link>
        </div>
      </div>
    </>
  );
}
