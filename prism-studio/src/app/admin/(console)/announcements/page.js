'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';
import Icon from '@/components/ui/Icon';
import { Alert, Empty, Field, Toggle } from '@/components/ui/Common';

export default function AdminAnnouncements() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState({ title: '', body: '', level: 'info' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api('/admin/announcements').then((r) => setItems(r.items)).catch((e) => { setError(e.message); setItems([]); });
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/admin/announcements', { method: 'POST', body: form });
      toast.success('Pengumuman dipublikasikan.');
      setForm({ title: '', body: '', level: 'info' });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item, active) {
    await api('/admin/announcements', { method: 'PATCH', body: { id: item.id, active } }).catch((e) => toast.error(e.message));
    load();
  }

  async function remove(item) {
    if (!window.confirm('Hapus pengumuman ini?')) return;
    await api('/admin/announcements', { method: 'DELETE', query: { id: item.id } }).catch((e) => toast.error(e.message));
    load();
  }

  return (
    <>
      <div className="page-head">
        <div><h2>Pengumuman</h2><p>Pesan yang tampil di dashboard seluruh pengguna.</p></div>
      </div>
      {error && <Alert type="err">{error}</Alert>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={create} className="glass card-pad col" style={{ gap: 14 }}>
          <h3 style={{ fontSize: 18 }}>Buat pengumuman</h3>
          <Field label="Judul"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={120} /></Field>
          <Field label="Isi (opsional)"><textarea className="textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} maxLength={500} /></Field>
          <Field label="Tipe">
            <select className="select" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
              <option value="info">Info</option>
              <option value="success">Sukses</option>
              <option value="warning">Peringatan</option>
            </select>
          </Field>
          <button className="btn primary" disabled={busy || !form.title.trim()}>{busy ? <span className="spinner" /> : <><Icon name="megaphone" size={16} /> Publikasikan</>}</button>
        </form>

        <div className="glass">
          {items === null ? (
            <div className="col" style={{ padding: 18 }}>{[0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 60 }} />)}</div>
          ) : items.length === 0 ? (
            <Empty icon="megaphone" title="Belum ada pengumuman" />
          ) : (
            items.map((n) => (
              <div key={n.id} className="commit-li" style={{ alignItems: 'flex-start' }}>
                <span className={`badge ${n.level === 'warning' ? 'warn' : n.level === 'success' ? 'ok' : 'info'}`}>{n.level}</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <b style={{ display: 'block' }}>{n.title}</b>
                  {n.body && <small className="muted">{n.body}</small>}
                  <small className="dim" style={{ display: 'block' }}>{timeAgo(n.created_at)}</small>
                </span>
                <Toggle checked={n.active} onChange={(v) => toggle(n, v)} label="Aktif" />
                <button className="btn icon sm danger" onClick={() => remove(n)} aria-label="Hapus"><Icon name="trash" size={15} /></button>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
