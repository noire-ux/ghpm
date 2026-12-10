'use client';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';
import { Alert, Field, Toggle } from '@/components/ui/Common';
import Icon from '@/components/ui/Icon';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

const GITIGNORES = ['', 'Node', 'Python', 'Java', 'Go', 'Rust', 'Ruby', 'PHP', 'Unity', 'Swift', 'Kotlin', 'C++'];
const LICENSES = [
  ['', 'Tanpa lisensi'],
  ['mit', 'MIT'],
  ['apache-2.0', 'Apache 2.0'],
  ['gpl-3.0', 'GPL 3.0'],
  ['bsd-3-clause', 'BSD 3-Clause'],
  ['unlicense', 'Unlicense'],
];

/* ============ BUAT REPO ============ */
export function CreateRepoModal({ open, onClose, onCreated }) {
  const toast = useToast();
  const empty = { name: '', description: '', private: true, auto_init: true, gitignore_template: '', license_template: '' };
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setF(empty); setError(''); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { repo } = await api('/github/repos', { method: 'POST', body: f });
      toast.success(`Repository ${repo.name} berhasil dibuat.`);
      onCreated?.(repo);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Repository baru"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button form="create-repo" className="btn primary" disabled={busy || !f.name}>
            {busy ? <span className="spinner" /> : <><Icon name="plus" size={16} /> Buat repo</>}
          </button>
        </>
      }
    >
      <form id="create-repo" onSubmit={submit} className="col" style={{ gap: 16 }}>
        {error && <Alert type="err">{error}</Alert>}
        <Field label="Nama repository" hint="Huruf, angka, titik, strip, underscore.">
          <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value.replace(/\s/g, '-') })} placeholder="proyek-keren" autoFocus required />
        </Field>
        <Field label="Deskripsi (opsional)">
          <input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Deskripsi singkat…" maxLength={350} />
        </Field>
        <div className="grid-2">
          <Field label=".gitignore">
            <select className="select" value={f.gitignore_template} onChange={(e) => setF({ ...f, gitignore_template: e.target.value })}>
              {GITIGNORES.map((g) => <option key={g} value={g}>{g || 'Tidak ada'}</option>)}
            </select>
          </Field>
          <Field label="Lisensi">
            <select className="select" value={f.license_template} onChange={(e) => setF({ ...f, license_template: e.target.value })}>
              {LICENSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
        </div>
        <div className="row between">
          <div><b>Privat</b><p className="xs muted">Hanya Anda & kolaborator yang bisa melihat.</p></div>
          <Toggle checked={f.private} onChange={(v) => setF({ ...f, private: v })} label="Privat" />
        </div>
        <div className="row between">
          <div><b>Inisialisasi README</b><p className="xs muted">Disarankan — repo kosong tidak bisa menerima upload.</p></div>
          <Toggle checked={f.auto_init} onChange={(v) => setF({ ...f, auto_init: v })} label="README" />
        </div>
      </form>
    </Modal>
  );
}

/* ============ EDIT REPO ============ */
export function EditRepoModal({ open, onClose, repo, branches = [], onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && repo) {
      setF({
        name: repo.name,
        description: repo.description || '',
        homepage: repo.homepage || '',
        private: repo.private,
        archived: repo.archived,
        default_branch: repo.default_branch,
      });
      setError('');
    }
  }, [open, repo]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { repo: updated } = await api('/github/repo', {
        method: 'PATCH',
        query: { owner: repo.owner, repo: repo.name },
        body: f,
      });
      toast.success('Repository diperbarui.');
      onSaved?.(updated, repo);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pengaturan repository"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button form="edit-repo" className="btn primary" disabled={busy || !f.name}>
            {busy ? <span className="spinner" /> : <><Icon name="save" size={16} /> Simpan</>}
          </button>
        </>
      }
    >
      <form id="edit-repo" onSubmit={submit} className="col" style={{ gap: 16 }}>
        {error && <Alert type="err">{error}</Alert>}
        <Field label="Nama">
          <input className="input" value={f.name || ''} onChange={(e) => setF({ ...f, name: e.target.value.replace(/\s/g, '-') })} required />
        </Field>
        <Field label="Deskripsi">
          <input className="input" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={350} />
        </Field>
        <Field label="Website / Homepage">
          <input className="input" value={f.homepage || ''} onChange={(e) => setF({ ...f, homepage: e.target.value })} placeholder="https://" />
        </Field>
        {branches.length > 0 && (
          <Field label="Default branch">
            <select className="select" value={f.default_branch || ''} onChange={(e) => setF({ ...f, default_branch: e.target.value })}>
              {branches.map((b) => <option key={b.name}>{b.name}</option>)}
            </select>
          </Field>
        )}
        <div className="row between">
          <div><b>Privat</b><p className="xs muted">Atur visibilitas repository.</p></div>
          <Toggle checked={!!f.private} onChange={(v) => setF({ ...f, private: v })} label="Privat" />
        </div>
        <div className="row between">
          <div><b>Arsipkan</b><p className="xs muted">Menjadi read-only sampai di-unarchive.</p></div>
          <Toggle checked={!!f.archived} onChange={(v) => setF({ ...f, archived: v })} label="Arsip" />
        </div>
      </form>
    </Modal>
  );
}

/* ============ HAPUS REPO ============ */
export function DeleteRepoModal({ open, onClose, repo, onDeleted }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setConfirm(''); setError(''); } }, [open]);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await api('/github/repo', { method: 'DELETE', query: { owner: repo.owner, repo: repo.name } });
      toast.success(`Repository ${repo.name} dihapus.`);
      onDeleted?.(repo);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!repo) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Hapus repository"
      footer={
        <>
          <button className="btn" onClick={onClose}>Batal</button>
          <button className="btn danger" disabled={busy || confirm !== repo.name} onClick={submit}>
            {busy ? <span className="spinner" /> : <><Icon name="trash" size={16} /> Hapus permanen</>}
          </button>
        </>
      }
    >
      {error && <Alert type="err">{error}</Alert>}
      <Alert type="warn">
        Tindakan ini <b>tidak bisa dibatalkan</b>. Seluruh kode, issue, dan riwayat commit repo{' '}
        <b>{repo.full_name}</b> akan dihapus. Token Anda harus memiliki scope <code>delete_repo</code>.
      </Alert>
      <Field label={`Ketik "${repo.name}" untuk konfirmasi`}>
        <input className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={repo.name} autoFocus />
      </Field>
    </Modal>
  );
}
