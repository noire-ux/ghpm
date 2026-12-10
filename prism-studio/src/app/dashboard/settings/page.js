'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getSupabase } from '@/lib/supabase/client';
import { formatDate, passwordScore } from '@/lib/utils';
import { useAuth } from '@/components/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import Icon from '@/components/ui/Icon';
import { Alert, Avatar, Field } from '@/components/ui/Common';
import { PasswordInput } from '@/components/auth/AuthShell';

const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo,delete_repo&description=PRISM%20STUDIO';

export default function SettingsPage() {
  const toast = useToast();
  const { profile, refreshProfile } = useAuth();

  /* ---- profil ---- */
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  useEffect(() => {
    if (profile) { setName(profile.full_name || ''); setUsername(profile.username || ''); }
  }, [profile]);

  async function saveProfile(e) {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    if (u && !/^[a-z0-9_]{3,24}$/.test(u)) return toast.error('Username 3–24 karakter: huruf kecil, angka, underscore.');
    setSavingProfile(true);
    const { error } = await getSupabase().from('profiles').update({ full_name: name.trim(), username: u || null }).eq('id', profile.id);
    setSavingProfile(false);
    if (error) return toast.error(error.code === '23505' ? 'Username sudah dipakai.' : error.message);
    await refreshProfile();
    toast.success('Profil diperbarui.');
  }

  /* ---- password ---- */
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  async function savePassword(e) {
    e.preventDefault();
    if (pw.length < 8) return toast.error('Password minimal 8 karakter.');
    if (pw !== pw2) return toast.error('Konfirmasi password tidak sama.');
    setSavingPw(true);
    const { error } = await getSupabase().auth.updateUser({ password: pw });
    setSavingPw(false);
    if (error) return toast.error(error.message);
    setPw(''); setPw2('');
    toast.success('Password berhasil diubah.');
  }

  /* ---- GitHub ---- */
  const [conn, setConn] = useState(null);
  const [token, setToken] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');

  const loadConn = () => api('/github/connection').then(setConn).catch((e) => setError(e.message));
  useEffect(() => { loadConn(); }, []);

  async function connect(e) {
    e.preventDefault();
    setConnecting(true);
    setError('');
    try {
      await api('/github/connection', { method: 'POST', body: { token } });
      setToken('');
      toast.success('GitHub berhasil terhubung.');
      await loadConn();
    } catch (err) {
      setError(err.message);
    } finally {
      setConnecting(false);
    }
  }

  async function disconnect() {
    if (!window.confirm('Putuskan koneksi GitHub? Token tersimpan akan dihapus.')) return;
    await api('/github/connection', { method: 'DELETE' });
    toast.info('Koneksi GitHub diputus.');
    loadConn();
  }

  const score = passwordScore(pw);
  const scopes = (conn?.scopes || '').split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Pengaturan</h2>
          <p>Kelola profil, keamanan, dan koneksi GitHub Anda.</p>
        </div>
      </div>

      {/* GitHub */}
      <section className="glass card-pad col" style={{ gap: 16 }}>
        <div className="row between wrap">
          <div className="row" style={{ gap: 12 }}>
            <span className="avatar"><Icon name="github" size={20} /></span>
            <div><h3 style={{ fontSize: 18 }}>Koneksi GitHub</h3><p className="sm muted">Token disimpan terenkripsi (AES-256-GCM) dan tidak pernah dikirim balik ke browser.</p></div>
          </div>
          {conn?.connected && <span className={`badge ${conn.valid === false ? 'err' : 'ok'}`}>{conn.valid === false ? 'Token tidak valid' : 'Terhubung'}</span>}
        </div>

        {error && <Alert type="err">{error}</Alert>}

        {conn?.connected && (
          <div className="row wrap between" style={{ gap: 14, padding: 14, border: '1px solid var(--line)', borderRadius: 14, background: 'rgba(0,0,0,.25)' }}>
            <div className="row" style={{ gap: 12 }}>
              <Avatar name={conn.login} src={conn.avatar} size="lg" />
              <div>
                <b>@{conn.login}</b>
                <p className="xs muted">Diperbarui {formatDate(conn.updated_at)}</p>
                <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
                  {scopes.length ? scopes.map((s) => <span key={s} className="badge mono">{s}</span>) : <span className="badge">fine-grained / tanpa scope klasik</span>}
                </div>
              </div>
            </div>
            <button className="btn danger sm" onClick={disconnect}><Icon name="x" size={15} /> Putuskan</button>
          </div>
        )}

        <form onSubmit={connect} className="col" style={{ gap: 14 }}>
          <Field label={conn?.connected ? 'Ganti token' : 'Personal Access Token'} hint="Dibutuhkan scope: repo (dan delete_repo bila ingin menghapus repository).">
            <input className="input mono" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" autoComplete="off" />
          </Field>
          <div className="row wrap">
            <button className="btn primary" disabled={connecting || token.length < 20}>{connecting ? <span className="spinner" /> : <><Icon name="key" size={16} /> {conn?.connected ? 'Perbarui token' : 'Hubungkan'}</>}</button>
            <a className="btn" href={TOKEN_URL} target="_blank" rel="noreferrer"><Icon name="external" size={15} /> Buat token di GitHub</a>
          </div>
        </form>
      </section>

      <div className="grid-2">
        {/* Profil */}
        <section className="glass card-pad col" style={{ gap: 16 }}>
          <h3 style={{ fontSize: 18 }}>Profil</h3>
          <form onSubmit={saveProfile} className="col" style={{ gap: 14 }}>
            <Field label="Email"><input className="input" value={profile?.email || ''} disabled /></Field>
            <Field label="Nama lengkap"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Username"><input className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="prism_user" /></Field>
            <div className="row between">
              <span className="badge">{profile?.role === 'admin' ? 'Administrator' : 'Pengguna'}</span>
              <button className="btn primary" disabled={savingProfile}>{savingProfile ? <span className="spinner" /> : 'Simpan profil'}</button>
            </div>
          </form>
        </section>

        {/* Password */}
        <section className="glass card-pad col" style={{ gap: 16 }}>
          <h3 style={{ fontSize: 18 }}>Keamanan</h3>
          <form onSubmit={savePassword} className="col" style={{ gap: 14 }}>
            <Field label="Password baru">
              <PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
              <div className="strength" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={i < score ? 'on' : ''} />)}</div>
            </Field>
            <Field label="Konfirmasi password"><PasswordInput value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></Field>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn primary" disabled={savingPw || !pw}>{savingPw ? <span className="spinner" /> : 'Ubah password'}</button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
