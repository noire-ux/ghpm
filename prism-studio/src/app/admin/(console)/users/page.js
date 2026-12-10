'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/components/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import Icon from '@/components/ui/Icon';
import Modal from '@/components/ui/Modal';
import { Alert, Avatar, Empty, Field } from '@/components/ui/Common';

export default function AdminUsers() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [del, setDel] = useState(null);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'user' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (search = '') => {
    try {
      const r = await api('/admin/users', { query: { q: search } });
      setUsers(r.users);
      setError('');
    } catch (e) {
      setError(e.message);
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q), 250);
    return () => clearTimeout(t);
  }, [q, load]);

  async function patch(id, body, okMsg) {
    try {
      await api('/admin/users', { method: 'PATCH', body: { id, ...body } });
      toast.success(okMsg);
      load(q);
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/admin/users', { method: 'POST', body: form });
      toast.success('Pengguna dibuat.');
      setAddOpen(false);
      setForm({ full_name: '', email: '', password: '', role: 'user' });
      load(q);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api('/admin/users', { method: 'DELETE', query: { id: del.id } });
      toast.success('Pengguna dihapus.');
      setDel(null);
      load(q);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div><h2>Pengguna</h2><p>Atur role, tangguhkan, atau hapus akun pengguna.</p></div>
        <button className="btn primary" onClick={() => setAddOpen(true)}><Icon name="plus" size={16} /> Tambah pengguna</button>
      </div>

      {error && <Alert type="err">{error}</Alert>}

      <div className="glass">
        <div style={{ padding: 16, borderBottom: '1px solid var(--line)' }}>
          <div className="input-icon" style={{ maxWidth: 380 }}>
            <Icon name="search" size={18} className="icon-l" />
            <input className="input sm" placeholder="Cari nama, email, username…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        {users === null ? (
          <div className="col" style={{ padding: 18 }}>{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 44 }} />)}</div>
        ) : users.length === 0 ? (
          <Empty icon="users" title="Tidak ada pengguna" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Pengguna</th><th>GitHub</th><th>Role</th><th>Status</th><th>Terdaftar</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
              <tbody>
                {users.map((u) => {
                  const self = u.id === me?.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="row">
                          <Avatar name={u.full_name || u.email} size="sm" />
                          <div style={{ minWidth: 0 }}>
                            <b className="sm">{u.full_name || '—'}{self && <span className="badge info" style={{ marginLeft: 8 }}>Anda</span>}</b>
                            <p className="xs muted ellipsis">{u.email}{u.username ? ` · @${u.username}` : ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="sm muted">{u.github_login ? `@${u.github_login}` : '—'}</td>
                      <td>
                        <select className="select sm" style={{ width: 110 }} value={u.role} disabled={self} onChange={(e) => patch(u.id, { role: e.target.value }, 'Role diperbarui.')} aria-label="Role">
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td><span className={`badge ${u.status === 'active' ? 'ok' : 'err'}`}>{u.status === 'active' ? 'Aktif' : 'Ditangguhkan'}</span></td>
                      <td className="xs muted">{formatDate(u.created_at)}</td>
                      <td>
                        <div className="actions">
                          <button className="btn sm" disabled={self} onClick={() => patch(u.id, { status: u.status === 'active' ? 'suspended' : 'active' }, u.status === 'active' ? 'Akun ditangguhkan.' : 'Akun diaktifkan.')}>
                            {u.status === 'active' ? 'Tangguhkan' : 'Aktifkan'}
                          </button>
                          <button className="btn icon sm danger" disabled={self} onClick={() => setDel(u)} aria-label="Hapus"><Icon name="trash" size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah pengguna"
        footer={
          <>
            <button className="btn" onClick={() => setAddOpen(false)}>Batal</button>
            <button form="add-user" className="btn primary" disabled={busy}>{busy ? <span className="spinner" /> : 'Buat akun'}</button>
          </>
        }
      >
        <form id="add-user" onSubmit={create} className="col" style={{ gap: 14 }}>
          <Field label="Nama lengkap"><input className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
          <Field label="Email"><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Password sementara" hint="Minimal 8 karakter."><input className="input" type="text" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Role">
            <select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="user">user</option>
              <option value="admin">admin</option>
            </select>
          </Field>
        </form>
      </Modal>

      <Modal
        open={!!del}
        onClose={() => setDel(null)}
        title="Hapus pengguna"
        footer={
          <>
            <button className="btn" onClick={() => setDel(null)}>Batal</button>
            <button className="btn danger" onClick={remove} disabled={busy}>{busy ? <span className="spinner" /> : 'Hapus permanen'}</button>
          </>
        }
      >
        <Alert type="warn">Akun <b>{del?.email}</b> beserta koneksi GitHub tersimpan akan dihapus permanen. Repository di GitHub tidak terpengaruh.</Alert>
      </Modal>
    </>
  );
}
