# PRISM STUDIO

Studio manajemen GitHub: buat/ubah/hapus repository, buat/edit/ganti nama/hapus file & folder, upload file/folder, **upload & extract ZIP** (satu commit), branch, riwayat commit, unduh repo sebagai ZIP — lengkap dengan **Register, Login User & Admin, Forgot/Reset Password, Home Page, Dashboard User, dan Admin Console**.

Stack: **Next.js 14 (App Router)** · **Supabase** (Auth + Postgres + RLS) · **GitHub REST API** · deploy ke **Vercel**.

---

## Struktur folder

```
prism-studio/
├─ supabase/
│  ├─ schema.sql              # tabel, trigger, RLS (jalankan di SQL Editor)
│  └─ make-admin.sql          # promosikan akun jadi admin
├─ src/
│  ├─ app/
│  │  ├─ page.js              # Home / landing
│  │  ├─ (auth)/              # login, register, forgot-password
│  │  ├─ reset-password/      # form password baru (dari email)
│  │  ├─ dashboard/           # user: beranda, repos, repo explorer, upload, settings
│  │  ├─ admin/
│  │  │  ├─ login/            # login admin
│  │  │  └─ (console)/        # ringkasan, users, logs, announcements
│  │  └─ api/                 # route handler server
│  │     ├─ github/           # connection, repos, repo, contents, branches, commits, git, download
│  │     ├─ admin/            # stats, users, logs, announcements
│  │     ├─ activity/  announcements/
│  ├─ components/             # ui/, auth/, layout/, repo/
│  ├─ lib/                    # api client, utils, uploader (ZIP), supabase, crypto, server helpers
│  └─ styles/                 # tokens, base, components, layout, pages (glassmorphism)
├─ .env.example
├─ next.config.js
└─ package.json
```

---

## 1. Siapkan Supabase

1. Buat project di <https://supabase.com>.
2. **SQL Editor → New query** → tempel seluruh isi `supabase/schema.sql` → **Run**.
3. **Project Settings → API**, salin: `Project URL`, `anon public key`, dan `service_role key`.
4. **Authentication → URL Configuration**:
   - *Site URL*: `https://NAMA-PROJECT.vercel.app`
   - *Redirect URLs*: tambahkan `https://NAMA-PROJECT.vercel.app/reset-password` dan `https://NAMA-PROJECT.vercel.app/login` (dan `http://localhost:3000/**` untuk lokal).
5. (Opsional) **Authentication → Providers → Email**: matikan *Confirm email* bila ingin langsung bisa login setelah daftar.

## 2. Jalankan lokal

```bash
npm install
cp .env.example .env.local     # isi nilainya
npm run dev                    # http://localhost:3000
```

Isi `.env.local`:

| Variabel | Keterangan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key — **rahasia, hanya server** |
| `TOKEN_ENCRYPTION_KEY` | string acak ≥ 32 karakter (`openssl rand -base64 32`) untuk mengenkripsi token GitHub |
| `NEXT_PUBLIC_SITE_URL` | (opsional) URL situs, dipakai untuk link reset password |

## 3. Jadikan akun pertama sebagai Admin

1. Daftar lewat `/register`.
2. Buka `supabase/make-admin.sql`, ganti email, jalankan di SQL Editor.
3. Login lewat `/admin/login`.

## 4. Deploy ke Vercel (vercel.app)

1. Push folder ini ke repository GitHub.
2. <https://vercel.com/new> → import repo → Framework otomatis **Next.js**.
3. Tambahkan **semua Environment Variables** di atas → **Deploy**.
4. Setelah mendapat URL `*.vercel.app`, masukkan ke *Site URL* & *Redirect URLs* Supabase (langkah 1.4).

## 5. Menghubungkan GitHub (per user)

Di **Dashboard → Pengaturan**, buat Personal Access Token (tautan siap pakai tersedia di halaman itu) dengan scope:
- `repo` — wajib
- `delete_repo` — hanya bila ingin menghapus repository

Token disimpan **terenkripsi AES-256-GCM** di tabel `github_connections` (tanpa RLS policy → hanya server yang bisa membaca) dan tidak pernah dikirim balik ke browser.

---

## Fitur

**User**: register/login, lupa & reset password, ubah profil/password · hubungkan GitHub · daftar repo (cari, filter, urutkan) · buat/ubah/arsipkan/hapus repo (konfirmasi ketik nama) · penjelajah file per branch · buat/edit/ganti nama/pindah/hapus file · buat folder · hapus folder (rekursif, satu commit) · upload file/folder · **upload & extract ZIP** · unduh repo sebagai ZIP · branch (buat/hapus/pindah) · riwayat commit · pengumuman admin.

**Admin**: ringkasan statistik + grafik pendaftaran · kelola pengguna (tambah, ubah role, tangguhkan/aktifkan, hapus) · log aktivitas dengan filter · pengumuman.

## Keamanan

- Auth oleh Supabase; seluruh API memvalidasi Bearer token & status akun di server.
- Endpoint admin memeriksa `role = 'admin'` di server (bukan hanya di UI).
- RLS aktif; user tidak bisa mengubah `role`/`status` sendiri (column-level grant).
- `SUPABASE_SERVICE_ROLE_KEY` dan `TOKEN_ENCRYPTION_KEY` hanya ada di server.

## Batasan yang perlu diketahui

- **Maks. 3 MB per file** saat upload — batas body request Vercel (4,5 MB). File lebih besar dilewati dan dilaporkan. Total ZIP bisa lebih besar karena dikirim bertahap.
- Repo yang **benar-benar kosong** tidak bisa menerima upload via Git Data API; buat repo dengan opsi *Inisialisasi README* atau buat file pertama dari UI.
- Unduh ZIP repo besar bisa dibatasi oleh batas respons/waktu fungsi Vercel.
- Git tidak menyimpan folder kosong → "Folder baru" membuat file `.gitkeep`.
