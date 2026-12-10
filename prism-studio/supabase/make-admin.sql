-- =====================================================================
-- Jadikan sebuah akun sebagai ADMIN
-- 1) Daftar dulu lewat halaman /register di website
-- 2) Ganti email di bawah, lalu jalankan di Supabase → SQL Editor
-- =====================================================================
update public.profiles
set role = 'admin'
where email = 'admin@example.com';

-- Cek hasil:
-- select id, email, role, status from public.profiles order by created_at;
