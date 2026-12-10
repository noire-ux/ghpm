'use client';

import Link from 'next/link';
import Icon from '@/components/ui/Icon';

/** Ajakan menghubungkan GitHub bila belum ada token. */
export default function ConnectBanner({ compact = false }) {
  return (
    <div className="glass card-pad row wrap between" style={{ gap: 16 }}>
      <div className="row" style={{ gap: 14 }}>
        <span className="avatar lg"><Icon name="github" size={24} /></span>
        <div>
          <b>Hubungkan akun GitHub Anda</b>
          {!compact && <p className="sm muted">Tambahkan Personal Access Token agar PRISM STUDIO dapat mengelola repository Anda.</p>}
        </div>
      </div>
      <Link href="/dashboard/settings" className="btn primary"><Icon name="key" size={16} /> Hubungkan sekarang</Link>
    </div>
  );
}
