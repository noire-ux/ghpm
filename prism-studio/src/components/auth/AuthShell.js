'use client';

import Link from 'next/link';
import { useState } from 'react';
import Logo from '@/components/ui/Logo';
import Icon from '@/components/ui/Icon';

const POINTS = [
  ['repo', 'Buat, ubah, dan hapus repository dalam hitungan detik'],
  ['zip', 'Upload file & extract ZIP langsung jadi satu commit'],
  ['edit', 'Editor file, branch, dan riwayat commit di satu tempat'],
  ['shield', 'Token GitHub dienkripsi — akun dikelola Supabase Auth'],
];

export default function AuthShell({ children, heading, sub, admin = false }) {
  return (
    <div className="auth">
      <aside className="auth-aside glass">
        <Link href="/"><Logo size={34} /></Link>
        <div>
          <span className="pill dark" style={{ marginBottom: 18 }}>
            <Icon name={admin ? 'shield' : 'bolt'} size={14} /> {admin ? 'Admin Console' : 'GitHub, tanpa ribet'}
          </span>
          <h2>{heading}</h2>
          <ul>
            {POINTS.map(([icon, text]) => (
              <li key={text}>
                <i><Icon name={icon} size={15} /></i>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="xs dim">© {new Date().getFullYear()} PRISM STUDIO. Semua hak dilindungi.</p>
      </aside>

      <section className="auth-main">
        <div className="auth-card glass">
          <div>
            <h1>{sub.title}</h1>
            <p className="muted" style={{ marginTop: 8 }}>{sub.text}</p>
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}

/** Input password dengan tombol lihat/sembunyi. */
export function PasswordInput({ value, onChange, placeholder = '••••••••', autoComplete, id, required = true }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-wrap">
      <input
        id={id}
        className="input"
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        minLength={8}
      />
      <button type="button" className="btn icon ghost sm suffix" onClick={() => setShow((s) => !s)} aria-label="Tampilkan password">
        <Icon name={show ? 'eyeOff' : 'eye'} size={17} />
      </button>
    </div>
  );
}

export function friendlyAuthError(message = '') {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'Email atau password salah.';
  if (m.includes('email not confirmed')) return 'Email belum diverifikasi. Cek kotak masuk Anda.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Email ini sudah terdaftar. Silakan login.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  if (m.includes('password should be')) return 'Password terlalu lemah. Gunakan minimal 8 karakter.';
  if (m.includes('database error')) return 'Gagal membuat akun. Pastikan skema database Supabase sudah dijalankan.';
  return message || 'Terjadi kesalahan. Coba lagi.';
}
