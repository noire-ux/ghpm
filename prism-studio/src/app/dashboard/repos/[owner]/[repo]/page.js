'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { downloadBlob, formatBytes, joinPath, timeAgo } from '@/lib/utils';
import Icon from '@/components/ui/Icon';
import Modal from '@/components/ui/Modal';
import { Alert, Avatar, Empty, Field } from '@/components/ui/Common';
import { useToast } from '@/components/ui/Toast';
import UploadPanel from '@/components/repo/UploadPanel';
import FileEditor, { NewFileModal } from '@/components/repo/FileEditor';
import { DeleteRepoModal, EditRepoModal } from '@/components/repo/RepoModals';

export default function RepoExplorer() {
  const { owner, repo: repoName } = useParams();
  const router = useRouter();
  const toast = useToast();

  const [repo, setRepo] = useState(null);
  const [branches, setBranches] = useState([]);
  const [branch, setBranch] = useState('');
  const [path, setPath] = useState('');
  const [entries, setEntries] = useState(null);
  const [commits, setCommits] = useState(null);
  const [tab, setTab] = useState('files');
  const [error, setError] = useState('');
  const [emptyRepo, setEmptyRepo] = useState(false);

  const [openFile, setOpenFile] = useState(null);
  const [newFile, setNewFile] = useState(false);
  const [newFolder, setNewFolder] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [delEntry, setDelEntry] = useState(null);
  const [branchModal, setBranchModal] = useState(false);
  const [busy, setBusy] = useState(false);

  /* ---------- loaders ---------- */
  const loadMeta = useCallback(async () => {
    try {
      const [{ repo: r }, { branches: b }] = await Promise.all([
        api('/github/repo', { query: { owner, repo: repoName } }),
        api('/github/branches', { query: { owner, repo: repoName } }).catch(() => ({ branches: [] })),
      ]);
      setRepo(r);
      setBranches(b);
      setBranch((cur) => cur || r.default_branch);
    } catch (err) {
      setError(err.message);
    }
  }, [owner, repoName]);

  const loadDir = useCallback(async () => {
    if (!branch) return;
    setEntries(null);
    setError('');
    try {
      const { data } = await api('/github/contents', { query: { owner, repo: repoName, path, ref: branch } });
      setEmptyRepo(false);
      const list = Array.isArray(data) ? data : [];
      list.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
      setEntries(list);
    } catch (err) {
      if (/empty/i.test(err.message) || err.status === 404 && !path) {
        setEmptyRepo(true);
        setEntries([]);
      } else {
        setError(err.message);
        setEntries([]);
      }
    }
  }, [owner, repoName, branch, path]);

  const loadCommits = useCallback(async () => {
    if (!branch) return;
    setCommits(null);
    try {
      const { commits: c } = await api('/github/commits', { query: { owner, repo: repoName, sha: branch, per_page: 40 } });
      setCommits(c);
    } catch {
      setCommits([]);
    }
  }, [owner, repoName, branch]);

  useEffect(() => { loadMeta(); }, [loadMeta]);
  useEffect(() => { loadDir(); }, [loadDir]);
  useEffect(() => { if (tab === 'commits') loadCommits(); }, [tab, loadCommits]);

  const crumbs = useMemo(() => {
    const parts = path ? path.split('/') : [];
    return parts.map((p, i) => ({ name: p, path: parts.slice(0, i + 1).join('/') }));
  }, [path]);

  const refreshAll = () => { loadDir(); loadMeta(); if (tab === 'commits') loadCommits(); };

  /* ---------- actions ---------- */
  async function downloadZip() {
    setBusy(true);
    try {
      const res = await api('/github/download', { query: { owner, repo: repoName, ref: branch }, raw: true });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Gagal mengunduh');
      downloadBlob(await res.blob(), `${repoName}-${branch}.zip`);
      toast.success('ZIP diunduh.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function createFolder(name, close) {
    const clean = name.trim().replace(/^\/+|\/+$/g, '');
    if (!clean) return;
    setBusy(true);
    try {
      await api('/github/contents', {
        method: 'PUT',
        body: { owner, repo: repoName, path: joinPath(path, clean, '.gitkeep'), content: '', branch, message: `Create folder ${joinPath(path, clean)}` },
      });
      toast.success('Folder dibuat (berisi .gitkeep).');
      close();
      loadDir();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteEntry() {
    const e = delEntry;
    setBusy(true);
    try {
      if (e.type === 'dir') {
        await api('/github/git', { method: 'POST', body: { action: 'deletePath', owner, repo: repoName, branch, path: e.path } });
      } else {
        await api('/github/contents', { method: 'DELETE', body: { owner, repo: repoName, path: e.path, sha: e.sha, branch } });
      }
      toast.success(`${e.name} dihapus.`);
      setDelEntry(null);
      loadDir();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function makeBranch(name, from, close) {
    setBusy(true);
    try {
      await api('/github/branches', { method: 'POST', body: { owner, repo: repoName, name, from } });
      toast.success(`Branch ${name} dibuat.`);
      close();
      await loadMeta();
      setBranch(name);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeBranch(name) {
    if (!window.confirm(`Hapus branch "${name}"?`)) return;
    try {
      await api('/github/branches', { method: 'DELETE', body: { owner, repo: repoName, name } });
      toast.success('Branch dihapus.');
      if (branch === name) setBranch(repo.default_branch);
      loadMeta();
    } catch (err) {
      toast.error(err.message);
    }
  }

  /* ---------- render ---------- */
  if (error && !repo) {
    return (
      <>
        <Alert type="err">{error}</Alert>
        <Link href="/dashboard/repos" className="btn" style={{ alignSelf: 'flex-start' }}><Icon name="chevL" size={16} /> Kembali</Link>
      </>
    );
  }

  return (
    <>
      <div className="repo-head glass card-pad">
        <div className="row wrap between" style={{ gap: 14 }}>
          <div className="col" style={{ gap: 6, minWidth: 0 }}>
            <div className="row wrap" style={{ gap: 10 }}>
              <Link href="/dashboard/repos" className="btn icon sm" aria-label="Kembali"><Icon name="chevL" size={16} /></Link>
              <h2 className="ellipsis" style={{ fontSize: 24 }}>
                <span className="dim">{owner} / </span>{repoName}
              </h2>
              {repo && <span className={`badge ${repo.private ? '' : 'ok'}`}>{repo.private ? 'Privat' : 'Publik'}</span>}
              {repo?.archived && <span className="badge warn">Arsip</span>}
            </div>
            <p className="sm muted">{repo?.description || 'Tanpa deskripsi.'}</p>
          </div>
          <div className="row wrap" style={{ gap: 8 }}>
            <button className="btn sm" onClick={downloadZip} disabled={busy || emptyRepo}><Icon name="download" size={15} /> ZIP</button>
            {repo && <a className="btn sm" href={repo.html_url} target="_blank" rel="noreferrer"><Icon name="github" size={15} /> GitHub</a>}
            <button className="btn sm" onClick={() => setEditOpen(true)} disabled={!repo}><Icon name="settings" size={15} /> Pengaturan</button>
            <button className="btn sm danger" onClick={() => setDeleteOpen(true)} disabled={!repo}><Icon name="trash" size={15} /> Hapus</button>
          </div>
        </div>
      </div>

      <div className="row wrap between">
        <div className="tabs">
          <button className={tab === 'files' ? 'on' : ''} onClick={() => setTab('files')}><Icon name="folder" size={15} /> File</button>
          <button className={tab === 'commits' ? 'on' : ''} onClick={() => setTab('commits')}><Icon name="commit" size={15} /> Commit</button>
          <button className={tab === 'branches' ? 'on' : ''} onClick={() => setTab('branches')}><Icon name="branch" size={15} /> Branch ({branches.length})</button>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <div className="input-icon">
            <Icon name="branch" size={16} className="icon-l" />
            <select className="select sm" style={{ paddingLeft: 38, minWidth: 160 }} value={branch} onChange={(e) => { setBranch(e.target.value); setPath(''); }} aria-label="Branch">
              {(branches.length ? branches : [{ name: branch || '…' }]).map((b) => <option key={b.name}>{b.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {error && repo && <Alert type="err">{error}</Alert>}

      {/* ================= FILES ================= */}
      {tab === 'files' && (
        <div className="glass">
          <div className="row wrap between" style={{ padding: '14px 18px', borderBottom: '1px solid var(--line)', gap: 10 }}>
            <nav className="row wrap crumbs" aria-label="Lokasi">
              <button onClick={() => setPath('')}><Icon name="home" size={15} /> {repoName}</button>
              {crumbs.map((c) => (
                <span key={c.path} className="row" style={{ gap: 6 }}>
                  <Icon name="chevR" size={13} className="dim" />
                  <button onClick={() => setPath(c.path)}>{c.name}</button>
                </span>
              ))}
            </nav>
            <div className="row wrap" style={{ gap: 8 }}>
              <button className="btn sm" onClick={() => setNewFile(true)}><Icon name="filePlus" size={15} /> File</button>
              <button className="btn sm" onClick={() => setNewFolder(true)}><Icon name="folderPlus" size={15} /> Folder</button>
              <button className="btn sm primary" onClick={() => setUploadOpen(true)}><Icon name="upload" size={15} /> Upload / ZIP</button>
            </div>
          </div>

          {entries === null ? (
            <div className="col" style={{ padding: 18 }}>{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 40 }} />)}</div>
          ) : emptyRepo ? (
            <Empty icon="repo" title="Repository masih kosong" action={<button className="btn primary" onClick={() => setNewFile(true)}><Icon name="filePlus" size={16} /> Buat README.md</button>}>
              Buat file pertama dulu (mis. README.md). Setelah itu Anda bisa upload dan extract ZIP.
            </Empty>
          ) : entries.length === 0 ? (
            <Empty icon="folder" title="Folder kosong">Tambahkan file atau upload sesuatu.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Nama</th><th>Ukuran</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
                <tbody>
                  {path && (
                    <tr>
                      <td colSpan={3}><button className="linkbtn" onClick={() => setPath(path.split('/').slice(0, -1).join('/'))}><Icon name="folder" size={17} /> ..</button></td>
                    </tr>
                  )}
                  {entries.map((e) => (
                    <tr key={e.sha + e.path}>
                      <td>
                        <button className="linkbtn" onClick={() => (e.type === 'dir' ? setPath(e.path) : setOpenFile(e))}>
                          <Icon name={e.type === 'dir' ? 'folder' : 'file'} size={17} className={e.type === 'dir' ? '' : 'dim'} />
                          <span>{e.name}</span>
                        </button>
                      </td>
                      <td className="muted sm">{e.type === 'dir' ? '—' : formatBytes(e.size)}</td>
                      <td>
                        <div className="actions">
                          {e.type === 'file' && <button className="btn icon ghost sm" onClick={() => setOpenFile(e)} aria-label="Edit"><Icon name="edit" size={16} /></button>}
                          <button className="btn icon ghost sm" onClick={() => setDelEntry(e)} aria-label="Hapus"><Icon name="trash" size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================= COMMITS ================= */}
      {tab === 'commits' && (
        <div className="glass">
          {commits === null ? (
            <div className="col" style={{ padding: 18 }}>{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 48 }} />)}</div>
          ) : commits.length === 0 ? (
            <Empty icon="commit" title="Belum ada commit" />
          ) : (
            commits.map((c) => (
              <a key={c.sha} className="commit-li" href={c.url} target="_blank" rel="noreferrer">
                <Avatar name={c.author} src={c.avatar} size="sm" />
                <span className="grow" style={{ minWidth: 0 }}>
                  <b className="ellipsis" style={{ display: 'block' }}>{c.message.split('\n')[0]}</b>
                  <small className="dim">{c.author} · {timeAgo(c.date)}</small>
                </span>
                <code className="badge mono">{c.sha.slice(0, 7)}</code>
              </a>
            ))
          )}
        </div>
      )}

      {/* ================= BRANCHES ================= */}
      {tab === 'branches' && (
        <div className="glass">
          <div className="row between" style={{ padding: '14px 18px', borderBottom: '1px solid var(--line)' }}>
            <span className="muted sm">{branches.length} branch</span>
            <button className="btn sm primary" onClick={() => setBranchModal(true)}><Icon name="plus" size={15} /> Branch baru</button>
          </div>
          {branches.map((b) => (
            <div key={b.name} className="commit-li">
              <Icon name="branch" size={18} className="dim" />
              <span className="grow row wrap" style={{ gap: 8 }}>
                <b>{b.name}</b>
                {b.name === repo?.default_branch && <span className="badge info">default</span>}
                {b.protected && <span className="badge warn">protected</span>}
                {b.name === branch && <span className="badge ok">aktif</span>}
              </span>
              <button className="btn sm" onClick={() => { setBranch(b.name); setPath(''); setTab('files'); }}>Buka</button>
              <button className="btn icon sm danger" disabled={b.name === repo?.default_branch} onClick={() => removeBranch(b.name)} aria-label="Hapus branch"><Icon name="trash" size={15} /></button>
            </div>
          ))}
        </div>
      )}

      {/* ================= MODALS ================= */}
      <FileEditor open={!!openFile} file={openFile} owner={owner} repo={repoName} branch={branch} onClose={() => setOpenFile(null)} onChanged={refreshAll} />
      <NewFileModal open={newFile} onClose={() => setNewFile(false)} owner={owner} repo={repoName} branch={branch} basePath={path} onCreated={refreshAll} />
      <FolderModal open={newFolder} onClose={() => setNewFolder(false)} onSubmit={createFolder} busy={busy} basePath={path} />
      <BranchModal open={branchModal} onClose={() => setBranchModal(false)} branches={branches} current={branch} onSubmit={makeBranch} busy={busy} />

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} width={720} title={`Upload ke ${repoName}`}>
        <UploadPanel owner={owner} repo={repoName} branch={branch} basePath={path} compact onDone={() => { refreshAll(); }} />
      </Modal>

      <Modal
        open={!!delEntry}
        onClose={() => setDelEntry(null)}
        title={delEntry?.type === 'dir' ? 'Hapus folder' : 'Hapus file'}
        footer={
          <>
            <button className="btn" onClick={() => setDelEntry(null)}>Batal</button>
            <button className="btn danger" onClick={deleteEntry} disabled={busy}>{busy ? <span className="spinner" /> : 'Hapus'}</button>
          </>
        }
      >
        <p>
          Hapus <b>{delEntry?.path}</b> dari branch <b>{branch}</b>?
          {delEntry?.type === 'dir' && ' Seluruh isi folder akan dihapus dalam satu commit.'}
        </p>
      </Modal>

      <EditRepoModal
        open={editOpen}
        repo={repo}
        branches={branches}
        onClose={() => setEditOpen(false)}
        onSaved={(updated, old) => {
          if (updated.name !== old.name || updated.owner !== old.owner) router.replace(`/dashboard/repos/${updated.owner}/${updated.name}`);
          else setRepo(updated);
        }}
      />
      <DeleteRepoModal open={deleteOpen} repo={repo} onClose={() => setDeleteOpen(false)} onDeleted={() => router.replace('/dashboard/repos')} />
    </>
  );
}

function FolderModal({ open, onClose, onSubmit, busy, basePath }) {
  const [name, setName] = useState('');
  useEffect(() => { if (open) setName(''); }, [open]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Folder baru"
      footer={
        <>
          <button className="btn" onClick={onClose}>Batal</button>
          <button className="btn primary" disabled={busy || !name.trim()} onClick={() => onSubmit(name, onClose)}>Buat folder</button>
        </>
      }
    >
      <Field label={`Nama folder ${basePath ? `(di /${basePath})` : ''}`} hint="Git tidak menyimpan folder kosong, jadi file .gitkeep ditambahkan otomatis.">
        <input className="input mono" value={name} onChange={(e) => setName(e.target.value)} placeholder="assets/images" autoFocus />
      </Field>
    </Modal>
  );
}

function BranchModal({ open, onClose, branches, current, onSubmit, busy }) {
  const [name, setName] = useState('');
  const [from, setFrom] = useState(current);
  useEffect(() => { if (open) { setName(''); setFrom(current); } }, [open, current]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Branch baru"
      footer={
        <>
          <button className="btn" onClick={onClose}>Batal</button>
          <button className="btn primary" disabled={busy || !name.trim()} onClick={() => onSubmit(name.trim(), from, onClose)}>Buat branch</button>
        </>
      }
    >
      <Field label="Nama branch"><input className="input mono" value={name} onChange={(e) => setName(e.target.value)} placeholder="fitur/login" autoFocus /></Field>
      <Field label="Dari branch">
        <select className="select" value={from} onChange={(e) => setFrom(e.target.value)}>
          {branches.map((b) => <option key={b.name}>{b.name}</option>)}
        </select>
      </Field>
    </Modal>
  );
}
