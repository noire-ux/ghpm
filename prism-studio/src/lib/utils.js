export const cx = (...a) => a.filter(Boolean).join(' ');

export function timeAgo(date) {
  if (!date) return '-';
  const s = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  const units = [
    [31536000, 'tahun'],
    [2592000, 'bulan'],
    [604800, 'minggu'],
    [86400, 'hari'],
    [3600, 'jam'],
    [60, 'menit'],
  ];
  for (const [sec, label] of units) {
    if (s >= sec) return `${Math.floor(s / sec)} ${label} lalu`;
  }
  return 'baru saja';
}

export function formatDate(date) {
  if (!date) return '-';
  return new Date(date).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatBytes(n) {
  if (n === undefined || n === null) return '-';
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB'];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 10 ? 0 : 1)} ${units[i]}`;
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

export function joinPath(...parts) {
  return parts
    .filter(Boolean)
    .join('/')
    .replace(/\/+/g, '/')
    .replace(/^\/|\/$/g, '');
}

/** Decode isi file base64 dari GitHub → { text, binary, bytes } */
export function decodeContent(b64 = '') {
  const bin = atob(String(b64).replace(/\s/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { text, binary: text.includes('\u0000'), bytes };
  } catch {
    return { text: '', binary: true, bytes };
  }
}

const IMG = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
export function imageMime(path = '') {
  return IMG[path.split('.').pop().toLowerCase()] || null;
}

export function passwordScore(pw = '') {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) s++;
  return s;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const ACTION_LABEL = {
  register: 'Mendaftar akun',
  login: 'Login',
  logout: 'Logout',
  'github.connect': 'Menghubungkan GitHub',
  'github.disconnect': 'Memutus GitHub',
  'repo.create': 'Membuat repo',
  'repo.update': 'Mengubah repo',
  'repo.delete': 'Menghapus repo',
  'repo.download': 'Mengunduh ZIP',
  'file.create': 'Membuat file',
  'file.update': 'Mengedit file',
  'file.delete': 'Menghapus file',
  'folder.delete': 'Menghapus folder',
  'branch.create': 'Membuat branch',
  'branch.delete': 'Menghapus branch',
  'commit.push': 'Commit',
  'upload.files': 'Upload file',
  'upload.zip': 'Upload & extract ZIP',
  'file.rename': 'Memindah file',
  'admin.user.create': 'Admin: tambah user',
  'admin.user.update': 'Admin: ubah user',
  'admin.user.delete': 'Admin: hapus user',
  'admin.announcement.create': 'Admin: buat pengumuman',
  'admin.announcement.delete': 'Admin: hapus pengumuman',
};
export const actionLabel = (a) => ACTION_LABEL[a] || a;
