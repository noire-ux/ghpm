'use client';

import { useEffect, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal';
import { Alert, Field } from '@/components/ui/Common';
import Icon from '@/components/ui/Icon';
import { api } from '@/lib/api';
import { decodeContent, downloadBlob, formatBytes, imageMime } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

function CodeArea({ value, onChange, readOnly }) {
  const gutter = useRef(null);
  const lines = Math.max(1, value.split('\n').length);
  return (
    <div className="editor">
      <div className="gutter" ref={gutter}>{Array.from({ length: lines }, (_, i) => i + 1).join('\n')}</div>
      <textarea
        value={value}
        readOnly={readOnly}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onScroll={(e) => { if (gutter.current) gutter.current.scrollTop = e.target.scrollTop; }}
        onKeyDown={(e) => {
          if (e.key === 'Tab' && !readOnly) {
            e.preventDefault();
            const t = e.target;
            const s = t.selectionStart;
            onChange(value.slice(0, s) + '  ' + value.slice(t.selectionEnd));
            requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; });
          }
        }}
      />
    </div>
  );
}

/** Editor untuk membuka, mengedit, mengganti nama, dan menghapus file. */
export default function FileEditor({ open, onClose, owner, repo, branch, file, onChanged }) {
  const toast = useToast();
  const [state, setState] = useState({ loading: true });
  const [text, setText] = useState('');
  const [orig, setOrig] = useState('');
  const [path, setPath] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    if (!open || !file) return;
    let alive = true;
    setState({ loading: true });
    setError('');
    setConfirmDel(false);
    setPath(file.path);
    setMessage('');
    (async () => {
      try {
        const { data } = await api('/github/contents', { query: { owner, repo, path: file.path, ref: branch } });
        if (!alive) return;
        if (Array.isArray(data)) return setState({ loading: false, error: 'Path ini adalah folder.' });
        if (data.encoding !== 'base64' || (!data.content && data.size > 0)) {
          return setState({ loading: false, meta: data, tooLarge: true });
        }
        const dec = decodeContent(data.content);
        setText(dec.text);
        setOrig(dec.text);
        setState({ loading: false, meta: data, binary: dec.binary, bytes: dec.bytes });
      } catch (err) {
        if (alive) setState({ loading: false, error: err.message });
      }
    })();
    return () => { alive = false; };
  }, [open, file, owner, repo, branch]);

  const meta = state.meta;
  const dirty = text !== orig;
  const renamed = path !== file?.path;
  const mime = imageMime(file?.path);

  async function save() {
    setBusy(true);
    setError('');
    try {
      if (!renamed) {
        const res = await api('/github/contents', {
          method: 'PUT',
          body: { owner, repo, path: file.path, content: text, sha: meta.sha, branch, message: message || `Update ${file.path}` },
        });
        toast.success('File disimpan & di-commit.');
        setOrig(text);
        setState((s) => ({ ...s, meta: { ...s.meta, sha: res.content.sha } }));
      } else {
        // Ganti nama / pindah (opsional sambil mengubah isi) dalam SATU commit
        let sha = meta.sha;
        if (dirty) {
          const { blobs } = await api('/github/git', { method: 'POST', body: { action: 'blobs', owner, repo, files: [{ path, content: text, encoding: 'utf-8' }] } });
          sha = blobs[0].sha;
        }
        await api('/github/git', {
          method: 'POST',
          body: { action: 'commit', owner, repo, branch, message: message || `Rename ${file.path} → ${path}`, entries: [{ path, sha }], deletes: [file.path], kind: 'file.rename' },
        });
        toast.success('File dipindahkan.');
      }
      onChanged?.();
      if (renamed) onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await api('/github/contents', {
        method: 'DELETE',
        body: { owner, repo, path: file.path, sha: meta.sha, branch, message: message || `Delete ${file.path}` },
      });
      toast.success('File dihapus.');
      onChanged?.();
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function download() {
    if (!state.bytes) return;
    downloadBlob(new Blob([state.bytes]), file.name);
  }

  const canEdit = state.meta && !state.binary && !state.tooLarge;

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={880}
      title={file?.name || 'File'}
      footer={
        confirmDel ? (
          <>
            <span className="sm muted grow" style={{ alignSelf: 'center' }}>Hapus <b>{file?.path}</b> dari branch {branch}?</span>
            <button className="btn" onClick={() => setConfirmDel(false)}>Batal</button>
            <button className="btn danger" disabled={busy} onClick={remove}>{busy ? <span className="spinner" /> : 'Ya, hapus'}</button>
          </>
        ) : (
          <>
            <button className="btn danger" onClick={() => setConfirmDel(true)} disabled={!meta || busy}><Icon name="trash" size={16} /> Hapus</button>
            <span className="grow" />
            {state.bytes && <button className="btn" onClick={download}><Icon name="download" size={16} /> Unduh</button>}
            {canEdit && (
              <button className="btn primary" disabled={busy || (!dirty && !renamed)} onClick={save}>
                {busy ? <span className="spinner" /> : <><Icon name="save" size={16} /> Commit perubahan</>}
              </button>
            )}
          </>
        )
      }
    >
      {error && <Alert type="err">{error}</Alert>}
      {state.loading && <div className="skeleton" style={{ height: 300 }} />}
      {state.error && <Alert type="err">{state.error}</Alert>}
      {state.tooLarge && <Alert type="warn">File ({formatBytes(meta?.size)}) terlalu besar untuk dibuka di editor. Anda tetap bisa menghapusnya atau mengunduh repo sebagai ZIP.</Alert>}

      {state.meta && !state.tooLarge && (
        <>
          <div className="row wrap between">
            <span className="badge">{formatBytes(meta.size)}</span>
            <span className="badge mono">{branch}</span>
          </div>
          {state.binary ? (
            mime ? (
              <div className="glass" style={{ padding: 16, display: 'grid', placeItems: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={file.name} style={{ maxHeight: 360, borderRadius: 10 }} src={`data:${mime};base64,${meta.content.replace(/\s/g, '')}`} />
              </div>
            ) : (
              <Alert type="info">File biner — tidak dapat ditampilkan sebagai teks. Gunakan tombol Unduh.</Alert>
            )
          ) : (
            <CodeArea value={text} onChange={setText} />
          )}
          {canEdit && (
            <div className="grid-2">
              <Field label="Path (ubah untuk memindah / ganti nama)">
                <input className="input mono sm" value={path} onChange={(e) => setPath(e.target.value.replace(/^\/+/, ''))} />
              </Field>
              <Field label="Pesan commit">
                <input className="input sm" value={message} onChange={(e) => setMessage(e.target.value)} placeholder={`Update ${file?.path}`} />
              </Field>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

/** Modal untuk membuat file baru (path boleh berisi folder: src/app.js). */
export function NewFileModal({ open, onClose, owner, repo, branch, basePath, onCreated }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setName(''); setContent(''); setMessage(''); setError(''); } }, [open]);

  async function create() {
    setBusy(true);
    setError('');
    const full = [basePath, name.trim()].filter(Boolean).join('/').replace(/\/+/g, '/');
    try {
      await api('/github/contents', { method: 'PUT', body: { owner, repo, path: full, content, branch, message: message || `Create ${full}` } });
      toast.success(`${full} dibuat.`);
      onCreated?.();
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
      width={760}
      title="File baru"
      footer={
        <>
          <button className="btn" onClick={onClose}>Batal</button>
          <button className="btn primary" disabled={busy || !name.trim()} onClick={create}>
            {busy ? <span className="spinner" /> : <><Icon name="plus" size={16} /> Buat & commit</>}
          </button>
        </>
      }
    >
      {error && <Alert type="err">{error}</Alert>}
      <Field label={`Nama file ${basePath ? `(di /${basePath})` : ''}`} hint="Gunakan / untuk membuat subfolder, mis. src/index.js">
        <input className="input mono" value={name} onChange={(e) => setName(e.target.value)} placeholder="index.html" autoFocus />
      </Field>
      <CodeArea value={content} onChange={setContent} />
      <Field label="Pesan commit">
        <input className="input" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Otomatis jika kosong" />
      </Field>
    </Modal>
  );
}
