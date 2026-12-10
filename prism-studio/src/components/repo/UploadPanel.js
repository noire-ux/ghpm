'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from '@/components/ui/Icon';
import { Alert, Field, Toggle } from '@/components/ui/Common';
import { expandZip, uploadFiles, shouldSkip, MAX_FILE_BYTES } from '@/lib/uploader';
import { formatBytes } from '@/lib/utils';

const isZip = (f) => /\.zip$/i.test(f.name);

/**
 * Panel upload: file biasa, folder, atau ZIP (otomatis di-extract).
 * Semua file diunggah sebagai SATU commit.
 */
export default function UploadPanel({ owner, repo, branch, basePath = '', onDone, compact = false }) {
  const [items, setItems] = useState([]); // [{ id, path, blob, from }]
  const [over, setOver] = useState(false);
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState(basePath);
  const [extract, setExtract] = useState(true);
  const [strip, setStrip] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ pct: 0, text: '' });
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const fileRef = useRef(null);
  const dirRef = useRef(null);

  useEffect(() => setTarget(basePath), [basePath]);
  useEffect(() => {
    try { const v = localStorage.getItem('prism:autoExtract'); if (v !== null) setExtract(v === '1'); } catch {}
  }, []);
  useEffect(() => {
    if (dirRef.current) dirRef.current.setAttribute('webkitdirectory', '');
  }, []);

  async function addFiles(fileList) {
    setError('');
    setResult(null);
    const add = [];
    for (const file of Array.from(fileList)) {
      if (isZip(file) && extract) {
        try {
          setProgress({ pct: 0, text: `Membaca ${file.name}…` });
          const entries = await expandZip(file, { stripRoot: strip });
          entries.forEach((e) => add.push({ path: e.path, blob: e.blob, from: file.name }));
        } catch {
          setError(`Gagal membaca ${file.name}. File ZIP mungkin rusak.`);
        }
      } else {
        const path = file.webkitRelativePath || file.name;
        if (!shouldSkip(path)) add.push({ path, blob: file, from: null });
      }
    }
    setProgress({ pct: 0, text: '' });
    setItems((prev) => {
      const map = new Map(prev.map((i) => [i.path, i]));
      add.forEach((a) => map.set(a.path, { ...a, id: a.path }));
      return [...map.values()];
    });
  }

  function onDrop(e) {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }

  const total = items.reduce((s, i) => s + i.blob.size, 0);
  const tooBig = items.filter((i) => i.blob.size > MAX_FILE_BYTES);

  async function start() {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const zipSource = items.find((i) => i.from);
      const res = await uploadFiles({
        owner,
        repo,
        branch,
        basePath: target.replace(/^\/+|\/+$/g, ''),
        message: message.trim() || (zipSource ? `Extract ${zipSource.from} via PRISM STUDIO` : `Upload ${items.length} file via PRISM STUDIO`),
        files: items.map((i) => ({ path: i.path, blob: i.blob })),
        kind: zipSource ? 'upload.zip' : 'upload.files',
        onProgress: (pct, text) => setProgress({ pct, text }),
      });
      setResult(res);
      setItems([]);
      setMessage('');
      onDone?.(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="col" style={{ gap: 16 }}>
      {error && <Alert type="err">{error}</Alert>}
      {result && (
        <Alert type="ok">
          <b>{result.uploaded} file</b> berhasil di-commit ke <b>{branch}</b>.
          {result.skipped.length > 0 && (
            <span> {result.skipped.length} file dilewati (melebihi 3 MB): {result.skipped.slice(0, 3).map((s) => s.path).join(', ')}{result.skipped.length > 3 ? '…' : ''}</span>
          )}
        </Alert>
      )}

      <div
        className={`dropzone ${over ? 'over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <div className="ring"><Icon name="upload" size={24} /></div>
        <b>Tarik & lepas file, folder, atau ZIP ke sini</b>
        <p className="sm muted">ZIP otomatis di-extract di browser lalu dikirim sebagai satu commit.</p>
        <div className="row wrap" style={{ justifyContent: 'center', marginTop: 6 }}>
          <button type="button" className="btn sm" onClick={() => fileRef.current?.click()}><Icon name="file" size={15} /> Pilih file / ZIP</button>
          <button type="button" className="btn sm" onClick={() => dirRef.current?.click()}><Icon name="folder" size={15} /> Pilih folder</button>
        </div>
        <input ref={fileRef} type="file" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        <input ref={dirRef} type="file" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
      </div>

      <div className={compact ? 'col' : 'grid-2'} style={compact ? { gap: 14 } : undefined}>
        <div className="row between" style={{ gap: 14 }}>
          <div><b className="sm">Extract ZIP otomatis</b><p className="xs muted">Isi ZIP dipecah jadi file terpisah.</p></div>
          <Toggle checked={extract} onChange={(v) => { setExtract(v); try { localStorage.setItem('prism:autoExtract', v ? '1' : '0'); } catch {} }} label="Extract ZIP" />
        </div>
        <div className="row between" style={{ gap: 14 }}>
          <div><b className="sm">Buang folder induk ZIP</b><p className="xs muted">Hindari folder ganda setelah extract.</p></div>
          <Toggle checked={strip} onChange={setStrip} label="Strip root" />
        </div>
      </div>

      {items.length > 0 && (
        <>
          <div className="row between">
            <span className="sm muted">{items.length} file · {formatBytes(total)}</span>
            <button type="button" className="btn ghost sm" onClick={() => setItems([])}>Kosongkan</button>
          </div>
          <div className="filelist">
            {items.slice(0, 200).map((i) => (
              <div key={i.id}>
                <Icon name={i.from ? 'zip' : 'file'} size={16} className="dim" />
                <span className="grow ellipsis mono xs">{i.path}</span>
                <span className={`xs ${i.blob.size > MAX_FILE_BYTES ? '' : 'dim'}`} style={i.blob.size > MAX_FILE_BYTES ? { color: 'var(--err)' } : undefined}>{formatBytes(i.blob.size)}</span>
                <button type="button" className="btn icon ghost sm" aria-label="Hapus dari daftar" onClick={() => setItems((p) => p.filter((x) => x.id !== i.id))}><Icon name="x" size={14} /></button>
              </div>
            ))}
            {items.length > 200 && <div className="dim xs">+{items.length - 200} file lainnya…</div>}
          </div>
          {tooBig.length > 0 && (
            <Alert type="warn">{tooBig.length} file melebihi 3 MB dan akan dilewati (batas request Vercel).</Alert>
          )}
        </>
      )}

      <div className="grid-2">
        <Field label="Folder tujuan" hint="Kosongkan untuk root repo.">
          <input className="input" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="mis. src/assets" />
        </Field>
        <Field label="Pesan commit">
          <input className="input" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Otomatis jika kosong" />
        </Field>
      </div>

      {busy && (
        <div className="col" style={{ gap: 8 }}>
          <div className="progress prism thick"><i style={{ width: `${progress.pct}%` }} /></div>
          <span className="xs muted">{progress.text}</span>
        </div>
      )}

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn primary" disabled={busy || !items.length} onClick={start}>
          {busy ? <span className="spinner" /> : <><Icon name="upload" size={16} /> Upload & commit ke {branch}</>}
        </button>
      </div>
    </div>
  );
}
