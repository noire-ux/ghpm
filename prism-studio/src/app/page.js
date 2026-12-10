import Link from 'next/link';
import Logo from '@/components/ui/Logo';
import Icon from '@/components/ui/Icon';

const FEATURES = [
  ['repo', 'Kelola repository', 'Buat, ubah nama, atur visibilitas, arsipkan, dan hapus repo dengan konfirmasi aman.'],
  ['zip', 'Upload & extract ZIP', 'Tarik file, folder, atau ZIP. Isi ZIP di-extract di browser lalu di-commit sekaligus.'],
  ['edit', 'Editor file bawaan', 'Buat, edit, ganti nama, pindah, dan hapus file atau folder — langsung jadi commit.'],
  ['branch', 'Branch & riwayat', 'Pindah branch, buat branch baru, hapus, dan telusuri riwayat commit.'],
  ['shield', 'Aman by design', 'Token GitHub dienkripsi AES-256-GCM di server. Login & reset password lewat Supabase Auth.'],
  ['users', 'Konsol admin', 'Kelola pengguna, role, penangguhan akun, log aktivitas, dan pengumuman.'],
];

const STEPS = [
  ['01', 'Daftar & login', 'Buat akun gratis, verifikasi email, masuk ke studio Anda.'],
  ['02', 'Hubungkan GitHub', 'Tempel Personal Access Token — disimpan terenkripsi, tidak pernah tampil lagi.'],
  ['03', 'Mulai berkarya', 'Buat repo, upload ZIP, edit file, dan commit tanpa membuka terminal.'],
];

export default function HomePage() {
  return (
    <div className="landing">
      <header className="l-nav">
        <Link href="/"><Logo size={32} /></Link>
        <nav className="row l-links">
          <a href="#fitur">Fitur</a>
          <a href="#cara-kerja">Cara kerja</a>
          <Link href="/admin/login">Admin</Link>
        </nav>
        <div className="row">
          <Link href="/login" className="btn ghost">Masuk</Link>
          <Link href="/register" className="btn primary">Daftar</Link>
        </div>
      </header>

      <section className="l-hero">
        <span className="pill dark"><Icon name="bolt" size={14} /> GitHub tanpa terminal</span>
        <h1>
          Studio untuk <span className="prism-text">mengelola GitHub</span>
          <br />dengan gaya.
        </h1>
        <p className="muted">
          PRISM STUDIO memecah kerumitan Git menjadi antarmuka yang jernih: buat repo, upload & extract ZIP, edit file,
          kelola branch — semua dalam satu dashboard glassmorphism.
        </p>
        <div className="row wrap" style={{ justifyContent: 'center' }}>
          <Link href="/register" className="btn primary lg">Mulai gratis <Icon name="chevR" size={18} /></Link>
          <Link href="/login" className="btn lg">Saya sudah punya akun</Link>
        </div>

        {/* Pratinjau dashboard (gaya bento referensi) */}
        <div className="mock glass" aria-hidden="true">
          <div className="mock-rail"><i className="c" /><b /><b /><b /><b /><span /><i className="c" /></div>
          <div className="mock-main">
            <div className="mock-hero">
              <div className="row between"><em className="p" style={{ width: 90 }} /><div className="row" style={{ gap: 6 }}><em className="p" /><em className="p" /><em className="p" /><em className="p" /></div></div>
              <svg viewBox="0 0 300 100" className="mock-art">
                <path d="M0 62 90 54" stroke="#fff" strokeWidth="2" opacity=".8" strokeLinecap="round" />
                <path d="M120 8 170 90H70z" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.7)" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M146 54 300 12" stroke="#ff8ad8" strokeWidth="2" strokeLinecap="round" />
                <path d="M150 60 300 50" stroke="#8f8cff" strokeWidth="2" strokeLinecap="round" />
                <path d="M154 66 300 88" stroke="#59d8ff" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <em className="p" style={{ width: 110 }} />
            </div>
            <div className="mock-cards"><div /><div /><div /></div>
          </div>
          <div className="mock-side">
            <em className="p" style={{ width: 70 }} />
            <div className="li"><i /><span /></div>
            <div className="li"><i /><span /></div>
            <div className="li big"><i /><span /></div>
            <div className="li"><i /><span /></div>
            <em className="p full" />
          </div>
        </div>
      </section>

      <section id="fitur" className="l-section">
        <div className="center" style={{ marginBottom: 36 }}>
          <span className="pill dark">Fitur</span>
          <h2 style={{ fontSize: 'clamp(28px,4vw,42px)', marginTop: 14 }}>Semua yang Anda butuhkan, satu tempat.</h2>
        </div>
        <div className="grid-3 l-features">
          {FEATURES.map(([icon, title, text]) => (
            <article key={title} className="glass card-pad col" style={{ gap: 12 }}>
              <span className="avatar"><Icon name={icon} size={20} /></span>
              <h3 style={{ fontSize: 19 }}>{title}</h3>
              <p className="muted sm">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="cara-kerja" className="l-section">
        <div className="center" style={{ marginBottom: 36 }}>
          <span className="pill dark">Cara kerja</span>
          <h2 style={{ fontSize: 'clamp(28px,4vw,42px)', marginTop: 14 }}>Tiga langkah menuju repo yang rapi.</h2>
        </div>
        <div className="grid-3">
          {STEPS.map(([n, title, text]) => (
            <article key={n} className="panel col" style={{ gap: 10 }}>
              <span className="prism-text" style={{ fontFamily: 'var(--font-display)', fontSize: 40, fontWeight: 700 }}>{n}</span>
              <h3 style={{ fontSize: 19 }}>{title}</h3>
              <p className="muted sm">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="l-section">
        <div className="glass l-cta">
          <h2 style={{ fontSize: 'clamp(26px,3.6vw,38px)' }}>Siap merapikan alur GitHub Anda?</h2>
          <p className="muted">Gratis untuk dicoba. Tidak perlu kartu kredit.</p>
          <Link href="/register" className="btn primary lg">Buat akun sekarang</Link>
        </div>
      </section>

      <footer className="l-foot">
        <Logo size={26} tagline="" />
        <p className="xs dim">© {new Date().getFullYear()} PRISM STUDIO. Dibuat dengan Next.js, Supabase & Vercel.</p>
      </footer>
    </div>
  );
}
