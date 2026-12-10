'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { actionLabel, timeAgo } from '@/lib/utils';
import { useAuth } from '@/components/auth/AuthProvider';
import Icon from '@/components/ui/Icon';
import { Alert, Avatar, Toggle } from '@/components/ui/Common';
import ConnectBanner from '@/components/repo/ConnectBanner';
import { CreateRepoModal } from '@/components/repo/RepoModals';
import { useRouter } from 'next/navigation';

function PrismArt() {
  return (
    <svg viewBox="0 0 420 200" className="hero-art" aria-hidden="true">
      <defs>
        <linearGradient id="beam" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <path d="M0 118 150 104" stroke="url(#beam)" strokeWidth="3" strokeLinecap="round" />
      <path d="M190 22 270 168H110z" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M232 104 420 40" stroke="#ff8ad8" strokeWidth="3" strokeLinecap="round" opacity=".85" />
      <path d="M236 114 420 86" stroke="#8f8cff" strokeWidth="3" strokeLinecap="round" opacity=".85" />
      <path d="M240 124 420 132" stroke="#59d8ff" strokeWidth="3" strokeLinecap="round" opacity=".85" />
      <path d="M244 134 420 178" stroke="#80ffc0" strokeWidth="3" strokeLinecap="round" opacity=".85" />
    </svg>
  );
}

export default function DashboardHome() {
  const router = useRouter();
  const { profile } = useAuth();
  const [conn, setConn] = useState(null);
  const [repos, setRepos] = useState(null);
  const [logs, setLogs] = useState([]);
  const [news, setNews] = useState([]);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [autoExtract, setAutoExtract] = useState(true);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    try { const v = localStorage.getItem('prism:autoExtract'); if (v !== null) setAutoExtract(v === '1'); } catch {}
    api('/activity', { query: { limit: 12 } }).then((r) => setLogs(r.logs)).catch(() => {});
    api('/announcements').then((r) => setNews(r.items)).catch(() => {});
    (async () => {
      try {
        const c = await api('/github/connection');
        setConn(c);
        if (c.connected) {
          const r = await api('/github/repos', { query: { per_page: 100 } });
          setRepos(r.repos);
        } else setRepos([]);
      } catch (err) {
        setError(err.message);
        setRepos([]);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    const list = repos || [];
    return {
      total: list.length,
      pub: list.filter((r) => !r.private).length,
      priv: list.filter((r) => r.private).length,
      stars: list.reduce((s, r) => s + (r.stargazers_count || 0), 0),
    };
  }, [repos]);

  const recent = (repos || []).slice(0, 4);
  const rate = conn?.rate;
  const ratePct = rate ? Math.round((rate.remaining / rate.limit) * 100) : 0;
  const log = logs[idx];

  function toggleExtract(v) {
    setAutoExtract(v);
    try { localStorage.setItem('prism:autoExtract', v ? '1' : '0'); } catch {}
  }

  const firstName = (profile?.full_name || profile?.username || 'Kreator').split(' ')[0];

  return (
    <>
      {error && <Alert type="err">{error}</Alert>}
      {conn && !conn.connected && <ConnectBanner />}
      {conn?.connected && conn.valid === false && (
        <Alert type="warn">Token GitHub tidak valid lagi. <Link href="/dashboard/settings" style={{ textDecoration: 'underline' }}>Perbarui token</Link>.</Alert>
      )}
      {news.map((n) => (
        <Alert key={n.id} type={n.level === 'warning' ? 'warn' : n.level === 'success' ? 'ok' : 'info'} icon="megaphone">
          <b>{n.title}</b>{n.body && <span className="muted"> — {n.body}</span>}
        </Alert>
      ))}

      <section className="bento">
        {/* Panel utama */}
        <div className="panel hero col" style={{ justifyContent: 'space-between' }}>
          <div className="row between wrap">
            <span className="pill">Halo, {firstName}</span>
            <div className="row wrap" style={{ gap: 8 }}>
              <span className="pill soft">{stats.total} Repo</span>
              <span className="pill soft"><Icon name="globe" size={13} /> {stats.pub}</span>
              <span className="pill soft"><Icon name="lock" size={13} /> {stats.priv}</span>
              <span className="pill soft"><Icon name="star" size={13} /> {stats.stars}</span>
            </div>
          </div>
          <div className="hero-body">
            <div>
              <h2 style={{ fontSize: 'clamp(26px, 3.4vw, 40px)', maxWidth: 440 }}>
                Kelola semua repository dari <span className="prism-text">satu studio</span>.
              </h2>
              <p className="muted mt" style={{ maxWidth: 420 }}>Buat repo, edit file, upload & extract ZIP, atur branch — langsung ke GitHub Anda.</p>
            </div>
            <PrismArt />
          </div>
          <div className="row wrap">
            <button className="btn primary" onClick={() => setCreateOpen(true)} disabled={!conn?.connected}><Icon name="plus" size={16} /> Repo baru</button>
            <Link href="/dashboard/upload" className="btn"><Icon name="upload" size={16} /> Upload / Extract ZIP</Link>
          </div>
        </div>

        {/* Panel kanan: repo terbaru */}
        <div className="panel side col" style={{ gap: 14 }}>
          <span className="pill" style={{ alignSelf: 'flex-start' }}>Repo terbaru</span>
          {repos === null && [0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 44 }} />)}
          {repos && recent.length === 0 && <p className="sm muted">Belum ada repository{conn?.connected ? '.' : ' — hubungkan GitHub dulu.'}</p>}
          {recent.map((r, i) =>
            i === 1 ? (
              <Link key={r.id} href={`/dashboard/repos/${r.owner}/${r.name}`} className="repo-hl">
                <span className="avatar"><Icon name={r.private ? 'lock' : 'repo'} size={18} /></span>
                <span className="grow ellipsis"><b>{r.name}</b><small>{timeAgo(r.pushed_at || r.updated_at)}</small></span>
                <Icon name="chevR" size={18} />
              </Link>
            ) : (
              <Link key={r.id} href={`/dashboard/repos/${r.owner}/${r.name}`} className="repo-li">
                <span className="avatar"><Icon name={r.private ? 'lock' : 'repo'} size={17} /></span>
                <span className="grow ellipsis"><b>{r.name}</b><small>{r.language || 'Tanpa bahasa'} · {timeAgo(r.pushed_at || r.updated_at)}</small></span>
              </Link>
            )
          )}
          <span className="grow" />
          <Link href="/dashboard/repos" className="btn primary block">Lihat semua repo</Link>
        </div>

        {/* Kartu bawah 1: rate limit */}
        <div className="panel col" style={{ gap: 10 }}>
          <span className="pill" style={{ alignSelf: 'flex-start' }}>API GitHub</span>
          <div style={{ marginTop: 'auto' }}>
            <div className="row between"><b style={{ fontSize: 26 }}>{rate ? rate.remaining.toLocaleString('id-ID') : '—'}</b><span className="xs muted">sisa / {rate ? rate.limit.toLocaleString('id-ID') : '—'} req per jam</span></div>
            <div className="progress mt"><i style={{ width: `${ratePct}%` }} /></div>
            <p className="xs dim mt">{conn?.connected ? <>Terhubung sebagai <b className="muted">@{conn.login}</b></> : 'GitHub belum terhubung'}</p>
          </div>
        </div>

        {/* Kartu bawah 2: quick upload */}
        <div className="panel col" style={{ gap: 10 }}>
          <span className="pill" style={{ alignSelf: 'flex-start' }}>Quick Upload</span>
          <div className="mini-row">
            <div><b className="sm">Auto-extract ZIP</b><p className="xs muted">Pecah ZIP otomatis saat upload</p></div>
            <Toggle checked={autoExtract} onChange={toggleExtract} label="Auto extract" />
          </div>
          <Link href="/dashboard/upload" className="btn primary block" style={{ marginTop: 'auto' }}><Icon name="upload" size={16} /> Mulai upload</Link>
        </div>

        {/* Kartu bawah 3: aktivitas */}
        <div className="panel col" style={{ gap: 10 }}>
          <div className="row between"><span className="pill">Aktivitas</span><Icon name="activity" size={18} className="dim" /></div>
          {log ? (
            <div style={{ minHeight: 48 }}>
              <b className="sm">{actionLabel(log.action)}</b>
              <p className="xs muted ellipsis">{log.target || '—'}</p>
              <p className="xs dim">{timeAgo(log.created_at)}</p>
            </div>
          ) : <p className="sm muted" style={{ minHeight: 48 }}>Belum ada aktivitas.</p>}
          <div className="row between" style={{ marginTop: 'auto' }}>
            <button className="btn icon sm" onClick={() => setIdx((i) => Math.min(i + 1, logs.length - 1))} disabled={idx >= logs.length - 1} aria-label="Lebih lama"><Icon name="chevL" size={16} /></button>
            <div className="progress grow"><i style={{ width: logs.length ? `${((idx + 1) / logs.length) * 100}%` : '0%' }} /></div>
            <button className="btn icon sm" onClick={() => setIdx((i) => Math.max(i - 1, 0))} disabled={idx <= 0} aria-label="Lebih baru"><Icon name="chevR" size={16} /></button>
          </div>
        </div>
      </section>

      <CreateRepoModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={(r) => router.push(`/dashboard/repos/${r.owner}/${r.name}`)} />
    </>
  );
}
