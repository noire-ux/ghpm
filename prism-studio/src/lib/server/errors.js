export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export class GitHubError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

/** Ubah pesan GitHub menjadi bahasa Indonesia yang ramah. */
export function friendlyGitHub(err) {
  const msg = String(err.message || '');
  if (err.status === 401) return 'Token GitHub tidak valid atau sudah kedaluwarsa. Perbarui di Pengaturan.';
  if (err.status === 403 && /rate limit/i.test(msg)) return 'Batas request GitHub tercapai. Coba lagi beberapa saat.';
  if (err.status === 403) return `Akses ditolak GitHub: ${msg}. Pastikan token memiliki scope yang cukup (repo, delete_repo).`;
  if (err.status === 404) return 'Data tidak ditemukan di GitHub (atau token tidak punya akses).';
  if (err.status === 409 && /empty/i.test(msg)) {
    return 'Repository masih kosong. Buat file pertama (mis. README.md) lebih dulu, atau buat repo dengan opsi "Inisialisasi README".';
  }
  if (err.status === 409) return `Konflik: ${msg}. File mungkin sudah berubah — muat ulang lalu coba lagi.`;
  if (err.status === 422) {
    const detail = err.data?.errors?.map((e) => e.message || e.code).filter(Boolean).join(', ');
    return `Data ditolak GitHub: ${msg}${detail ? ` (${detail})` : ''}`;
  }
  return msg || 'Terjadi kesalahan pada GitHub.';
}
