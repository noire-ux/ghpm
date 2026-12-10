import { api } from './api';
import { joinPath } from './utils';

// Batas Vercel: body request ≤ 4.5 MB. Base64 menambah ±33%, jadi:
export const MAX_FILE_BYTES = 3 * 1024 * 1024; // per file
const MAX_BATCH_BYTES = 2.4 * 1024 * 1024; // total per request
const SKIP = [/^__MACOSX\//, /(^|\/)\.DS_Store$/, /(^|\/)Thumbs\.db$/];

export const shouldSkip = (path) => SKIP.some((r) => r.test(path));

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

/**
 * Ekstrak ZIP di browser → [{ path, blob }]
 * stripRoot: buang folder teratas bila semua isi berada di dalam satu folder.
 */
export async function expandZip(file, { stripRoot = true } = {}) {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files).filter((f) => !f.dir && !shouldSkip(f.name));

  let prefix = '';
  if (stripRoot && entries.length) {
    const firsts = new Set(entries.map((e) => e.name.split('/')[0]));
    const allNested = entries.every((e) => e.name.includes('/'));
    if (firsts.size === 1 && allNested) prefix = [...firsts][0] + '/';
  }

  const out = [];
  for (const e of entries) {
    out.push({ path: prefix ? e.name.slice(prefix.length) : e.name, blob: await e.async('blob') });
  }
  return out;
}

/**
 * Upload banyak file sebagai SATU commit.
 * files: [{ path, blob }]   (path relatif terhadap basePath)
 */
export async function uploadFiles({ owner, repo, branch, message, basePath = '', files, kind = 'upload.files', onProgress }) {
  const ok = [];
  const skipped = [];
  for (const f of files) {
    if (!f.path) continue;
    if (f.blob.size > MAX_FILE_BYTES) skipped.push({ path: f.path, reason: 'melebihi 3 MB' });
    else ok.push(f);
  }
  if (!ok.length) throw new Error('Tidak ada file yang bisa diunggah (semua melebihi 3 MB atau kosong).');

  // bagi ke batch berdasarkan ukuran
  const batches = [];
  let cur = [];
  let size = 0;
  for (const f of ok) {
    if (cur.length && size + f.blob.size > MAX_BATCH_BYTES) {
      batches.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(f);
    size += f.blob.size;
  }
  if (cur.length) batches.push(cur);

  const entries = [];
  let done = 0;
  for (const batch of batches) {
    const payload = [];
    for (const f of batch) {
      payload.push({ path: joinPath(basePath, f.path), content: await blobToBase64(f.blob), encoding: 'base64' });
    }
    const res = await api('/github/git', { method: 'POST', body: { action: 'blobs', owner, repo, files: payload } });
    entries.push(...res.blobs);
    done += batch.length;
    onProgress?.(Math.round((done / ok.length) * 90), `Mengunggah ${done}/${ok.length} file…`);
  }

  onProgress?.(95, 'Membuat commit…');
  const res = await api('/github/git', {
    method: 'POST',
    body: { action: 'commit', owner, repo, branch, message, entries, kind },
  });
  onProgress?.(100, 'Selesai');
  return { commit: res.commit, uploaded: ok.length, skipped };
}
