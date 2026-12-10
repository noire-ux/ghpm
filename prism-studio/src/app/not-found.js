import Link from 'next/link';
import Logo from '@/components/ui/Logo';

export const metadata = { title: 'Halaman tidak ditemukan' };

export default function NotFound() {
  return (
    <div className="fullloader" style={{ padding: 20 }}>
      <div className="glass" style={{ padding: 40, textAlign: 'center', maxWidth: 440 }}>
        <div style={{ display: 'grid', placeItems: 'center', marginBottom: 22 }}>
          <Logo />
        </div>
        <h1 className="prism-text" style={{ fontSize: 72 }}>404</h1>
        <p className="muted" style={{ margin: '10px 0 24px' }}>Halaman yang Anda cari tidak ada atau sudah dipindahkan.</p>
        <Link href="/" className="btn primary">Kembali ke beranda</Link>
      </div>
    </div>
  );
}
