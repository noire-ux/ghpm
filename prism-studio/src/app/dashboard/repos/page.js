'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import Icon from '@/components/ui/Icon';
import { Alert, Empty } from '@/components/ui/Common';
import ConnectBanner from '@/components/repo/ConnectBanner';
import { CreateRepoModal, DeleteRepoModal, EditRepoModal } from '@/components/repo/RepoModals';

export default function ReposPage() {
  const [repos, setRepos] = useState(null);
  const [error, setError] = useState('');
  const [noGithub, setNoGithub] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('updated');
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setError('');
    setRepos(null);
    try {
      const r = await api('/github/repos', { query: { per_page: 100 } });
      setRepos(r.repos);
    } catch (err) {
      if (err.code === 'NO_GITHUB') setNoGithub(true);
      else setError(err.message);
      setRepos([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => {
    let l = repos || [];
    if (filter === 'public') l = l.filter((r) => !r.private);
    if (filter === 'private') l = l.filter((r) => r.private);
    if (filter === 'archived') l = l.filter((r) => r.archived);
    if (q.trim()) {
      const s = q.toLowerCase();
      l = l.filter((r) => r.full_name.toLowerCase().includes(s) || (r.description || '').toLowerCase().includes(s));
    }
    const by = {
      updated: (a, b) => new Date(b.pushed_at || b.updated_at) - new Date(a.pushed_at || a.updated_at),
      name: (a, b) => a.name.localeCompare(b.name),
      stars: (a, b) => b.stargazers_count - a.stargazers_count,
    }[sort];
    return [...l].sort(by);
  }, [repos, q, filter, sort]);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Repositori</h2>
          <p>Buat, ubah, dan hapus repository GitHub Anda.</p>
        </div>
        <div className="row">
          <button className="btn icon" onClick={load} aria-label="Muat ulang"><Icon name="refresh" size={18} /></button>
          <button className="btn primary" onClick={() => setCreateOpen(true)} disabled={noGithub}><Icon name="plus" size={16} /> Repo baru</button>
        </div>
      </div>

      {noGithub && <ConnectBanner />}
      {error && <Alert type="err">{error}</Alert>}

      {!noGithub && (
        <div className="glass card-pad row wrap" style={{ gap: 12 }}>
          <div className="input-icon grow" style={{ minWidth: 220 }}>
            <Icon name="search" size={18} className="icon-l" />
            <input className="input sm" placeholder="Cari repository…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="tabs">
            {[['all', 'Semua'], ['public', 'Publik'], ['private', 'Privat'], ['archived', 'Arsip']].map(([k, l]) => (
              <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
          <select className="select sm" style={{ width: 170 }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan">
            <option value="updated">Terbaru diubah</option>
            <option value="name">Nama A–Z</option>
            <option value="stars">Bintang terbanyak</option>
          </select>
        </div>
      )}

      {repos === null && (
        <div className="repo-grid">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton" style={{ height: 170, borderRadius: 22 }} />)}</div>
      )}

      {repos && !noGithub && list.length === 0 && (
        <div className="glass">
          <Empty icon="repo" title={repos.length ? 'Tidak ada hasil' : 'Belum ada repository'} action={!repos.length && <button className="btn primary" onClick={() => setCreateOpen(true)}><Icon name="plus" size={16} /> Buat repo pertama</button>}>
            {repos.length ? 'Coba ubah kata kunci atau filter.' : 'Buat repository pertama Anda sekarang.'}
          </Empty>
        </div>
      )}

      <div className="repo-grid">
        {list.map((r) => (
          <article key={r.id} className="glass repo-card">
            <div className="row between">
              <Link href={`/dashboard/repos/${r.owner}/${r.name}`} className="repo-name ellipsis" title={r.full_name}>
                <Icon name={r.private ? 'lock' : 'repo'} size={17} /> {r.name}
              </Link>
              <span className={`badge ${r.private ? '' : 'ok'}`}>{r.private ? 'Privat' : 'Publik'}</span>
            </div>
            <p className="sm muted repo-desc">{r.description || 'Tanpa deskripsi.'}</p>
            <div className="row wrap xs dim" style={{ gap: 14 }}>
              {r.language && <span className="row" style={{ gap: 5 }}><i className="dot" />{r.language}</span>}
              <span className="row" style={{ gap: 4 }}><Icon name="star" size={13} />{r.stargazers_count}</span>
              <span className="row" style={{ gap: 4 }}><Icon name="clock" size={13} />{timeAgo(r.pushed_at || r.updated_at)}</span>
              {r.archived && <span className="badge warn">Arsip</span>}
            </div>
            <div className="row repo-actions">
              <Link href={`/dashboard/repos/${r.owner}/${r.name}`} className="btn sm grow">Buka</Link>
              <button className="btn icon sm" onClick={() => setEditing(r)} aria-label="Pengaturan"><Icon name="settings" size={16} /></button>
              <a className="btn icon sm" href={r.html_url} target="_blank" rel="noreferrer" aria-label="Buka di GitHub"><Icon name="external" size={16} /></a>
              <button className="btn icon sm danger" onClick={() => setDeleting(r)} aria-label="Hapus"><Icon name="trash" size={16} /></button>
            </div>
          </article>
        ))}
      </div>

      <CreateRepoModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={load} />
      <EditRepoModal open={!!editing} repo={editing} onClose={() => setEditing(null)} onSaved={load} />
      <DeleteRepoModal open={!!deleting} repo={deleting} onClose={() => setDeleting(null)} onDeleted={load} />
    </>
  );
}
