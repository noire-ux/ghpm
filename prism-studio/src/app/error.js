'use client';

export default function GlobalError({ error, reset }) {
  return (
    <div className="fullloader" style={{ padding: 20 }}>
      <div className="glass" style={{ padding: 36, textAlign: 'center', maxWidth: 460 }}>
        <h2 style={{ marginBottom: 10 }}>Terjadi kesalahan</h2>
        <p className="muted" style={{ marginBottom: 22 }}>{error?.message || 'Silakan coba lagi.'}</p>
        <button className="btn primary" onClick={() => reset()}>Coba lagi</button>
      </div>
    </div>
  );
}
